import json
import mimetypes
import os
import re
from datetime import datetime
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlparse

ROOT = Path(__file__).resolve().parent
DATA_FILE = ROOT / "data" / "user.json"
ANNOUNCEMENT_FILE = ROOT / "data" / "announcements.json"
CART_FILE = ROOT / "data" / "cart.json"
PORT = int(os.environ.get("PORT", "20049"))
ROLES = {"管理员", "编辑", "普通用户"}


def read_users():
    if not DATA_FILE.exists():
        return []
    text = DATA_FILE.read_text(encoding="utf-8")
    users = json.loads(text or "[]")
    return users if isinstance(users, list) else []


def normalize_user(user):
    username = str(user.get("username", "")).strip()
    return {
        "id": int(user.get("id")),
        "username": username,
        "password": str(user.get("password", "")),
        "phone": str(user.get("phone", "")).strip(),
        "role": str(user.get("role", "普通用户")).strip() or "普通用户",
        "avatar": str(user.get("avatar") or (username[:1].upper() if username else "U")),
    }


def write_users(users):
    normalized = [normalize_user(user) for user in users]
    DATA_FILE.write_text(json.dumps(normalized, ensure_ascii=False, indent=4) + "\n", encoding="utf-8")
    return normalized


def next_user_id(users):
    return max([int(user.get("id", 0) or 0) for user in users] + [0]) + 1


def validate_user(user, users, original_id=None):
    try:
        user_id = int(user.get("id"))
    except Exception:
        return "ID 必须是大于 0 的整数"
    username = str(user.get("username", "")).strip()
    password = str(user.get("password", ""))
    phone = str(user.get("phone", "")).strip()
    role = str(user.get("role", "普通用户")).strip()

    if user_id <= 0:
        return "ID 必须是大于 0 的整数"
    if len(username) < 3 or len(username) > 20:
        return "用户名长度需为 3-20 个字符"
    if not re.fullmatch(r"1\d{10}", phone):
        return "请输入正确的11位手机号"
    if len(password) < 6 or len(password) > 20:
        return "密码长度需为 6-20 个字符"
    if role not in ROLES:
        return "角色只能是管理员、编辑或普通用户"

    for existing in users:
        if original_id is not None and int(existing.get("id", 0)) == int(original_id):
            continue
        if int(existing.get("id", 0)) == user_id or existing.get("username") == username or existing.get("phone") == phone:
            return "ID、用户名或手机号已存在"
    return ""


def now_text():
    return datetime.now().strftime("%Y-%m-%d %H:%M:%S")


def ensure_announcement_file():
    if ANNOUNCEMENT_FILE.exists():
        return
    seed = [
        {
            "id": "ANN001",
            "title": "系统公告",
            "content": "欢迎来到在线书城，后台发布的系统公告会展示在这里。",
            "level": "normal",
            "status": "published",
            "createdAt": "2026-07-01 00:00:00",
            "updatedAt": "2026-07-01 00:00:00",
        }
    ]
    ANNOUNCEMENT_FILE.write_text(json.dumps(seed, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def read_announcements():
    ensure_announcement_file()
    text = ANNOUNCEMENT_FILE.read_text(encoding="utf-8")
    announcements = json.loads(text or "[]")
    return announcements if isinstance(announcements, list) else []


def normalize_announcement(item):
    created_at = str(item.get("createdAt") or now_text())
    return {
        "id": str(item.get("id") or f"ANN{int(datetime.now().timestamp() * 1000)}"),
        "title": str(item.get("title", "")).strip(),
        "content": str(item.get("content", "")).strip(),
        "level": "important" if item.get("level") == "important" else "normal",
        "status": "draft" if item.get("status") == "draft" else "published",
        "createdAt": created_at,
        "updatedAt": str(item.get("updatedAt") or created_at),
    }


def write_announcements(announcements):
    normalized = [normalize_announcement(item) for item in announcements]
    ANNOUNCEMENT_FILE.write_text(json.dumps(normalized, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return normalized


def ensure_cart_file():
    if CART_FILE.exists():
        return
    CART_FILE.write_text(
        json.dumps({"items": [], "count": 0, "total": 0, "updatedAt": ""}, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )


def read_cart():
    ensure_cart_file()
    text = CART_FILE.read_text(encoding="utf-8")
    cart = json.loads(text or "{}")
    return cart if isinstance(cart, dict) else {"items": [], "count": 0, "total": 0, "updatedAt": ""}


def write_cart(cart):
    items = []
    for item in cart.get("items", []) if isinstance(cart.get("items"), list) else []:
        try:
            book_id = int(item.get("id"))
        except Exception:
            continue
        name = str(item.get("name", "")).strip()
        if not name:
            continue
        qty = max(1, int(item.get("qty") or 1))
        price = float(item.get("price") or 0)
        items.append(
            {
                "id": book_id,
                "name": name,
                "author": str(item.get("author", "")).strip(),
                "price": price,
                "coverClass": str(item.get("coverClass") or "book-cover-color-0"),
                "qty": qty,
            }
        )
    saved = {
        "items": items,
        "count": sum(item["qty"] for item in items),
        "total": round(sum(item["price"] * item["qty"] for item in items), 2),
        "updatedAt": str(cart.get("updatedAt") or now_text()),
    }
    CART_FILE.write_text(json.dumps(saved, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return saved


def validate_announcement(item):
    title = str(item.get("title", "")).strip()
    content = str(item.get("content", "")).strip()
    level = item.get("level")
    status = item.get("status")
    if not title or len(title) > 60:
        return "公告标题需为 1-60 个字符"
    if not content or len(content) > 1000:
        return "公告内容需为 1-1000 个字符"
    if level and level not in {"normal", "important"}:
        return "公告级别不正确"
    if status and status not in {"published", "draft"}:
        return "公告状态不正确"
    return ""


class Handler(SimpleHTTPRequestHandler):
    server_version = "OOBMSLocalServer/1.0"

    def translate_path(self, path):
        path = unquote(path.split("?", 1)[0].split("#", 1)[0])
        safe = Path(path.lstrip("/"))
        full = (ROOT / safe).resolve()
        if not str(full).startswith(str(ROOT)):
            return str(ROOT / "index.html")
        return str(full)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def send_json(self, status, data):
        body = json.dumps(data, ensure_ascii=False, indent=2).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def read_json_body(self):
        length = int(self.headers.get("Content-Length", "0") or "0")
        if length <= 0:
            return {}
        raw = self.rfile.read(length).decode("utf-8")
        return json.loads(raw or "{}")

    def do_GET(self):
        parsed = urlparse(self.path)
        if parsed.path == "/":
            self.send_response(302)
            self.send_header("Location", "/shop/index.html")
            self.end_headers()
            return
        if self.path.startswith("/api/"):
            return self.handle_api_get()
        return super().do_GET()

    def do_POST(self):
        if self.path.startswith("/api/"):
            return self.handle_api_post()
        return self.send_json(404, {"error": "Not found"})

    def do_PUT(self):
        if self.path.startswith("/api/"):
            return self.handle_api_put()
        return self.send_json(404, {"error": "Not found"})

    def do_DELETE(self):
        if self.path.startswith("/api/"):
            return self.handle_api_delete()
        return self.send_json(404, {"error": "Not found"})

    def handle_api_get(self):
        path = urlparse(self.path).path
        if path == "/api/cart":
            return self.send_json(200, read_cart())
        if path == "/api/announcements":
            return self.send_json(200, read_announcements())
        if path == "/api/users":
            return self.send_json(200, read_users())
        if path == "/api/users/next-id":
            return self.send_json(200, {"id": next_user_id(read_users())})
        return self.send_json(404, {"error": "API 不存在"})

    def handle_api_post(self):
        path = urlparse(self.path).path
        if path == "/api/cart":
            try:
                return self.send_json(200, write_cart(self.read_json_body()))
            except Exception as exc:
                return self.send_json(500, {"error": str(exc)})
        if path == "/api/announcements":
            try:
                announcements = read_announcements()
                body = self.read_json_body()
                error = validate_announcement(body)
                if error:
                    return self.send_json(400, {"error": error})
                time = now_text()
                announcement = normalize_announcement(
                    {
                        **body,
                        "id": f"ANN{int(datetime.now().timestamp() * 1000)}",
                        "createdAt": time,
                        "updatedAt": time,
                    }
                )
                announcements.insert(0, announcement)
                write_announcements(announcements)
                return self.send_json(201, announcement)
            except Exception as exc:
                return self.send_json(500, {"error": str(exc)})

        if path != "/api/users":
            return self.send_json(404, {"error": "API 不存在"})
        try:
            users = read_users()
            body = self.read_json_body()
            if not body.get("id"):
                body["id"] = next_user_id(users)
            if not body.get("role"):
                body["role"] = "普通用户"
            if not body.get("avatar") and body.get("username"):
                body["avatar"] = str(body["username"])[0].upper()
            error = validate_user(body, users)
            if error:
                return self.send_json(400, {"error": error})
            user = normalize_user(body)
            users.append(user)
            write_users(users)
            return self.send_json(201, user)
        except Exception as exc:
            return self.send_json(500, {"error": str(exc)})

    def handle_api_put(self):
        path = urlparse(self.path).path
        announcement_match = re.fullmatch(r"/api/announcements/([^/]+)", path)
        if announcement_match:
            announcement_id = unquote(announcement_match.group(1))
            try:
                announcements = read_announcements()
                idx = next((i for i, item in enumerate(announcements) if str(item.get("id")) == announcement_id), -1)
                if idx < 0:
                    return self.send_json(404, {"error": "未找到该公告"})
                body = self.read_json_body()
                error = validate_announcement(body)
                if error:
                    return self.send_json(400, {"error": error})
                announcements[idx] = normalize_announcement(
                    {
                        **announcements[idx],
                        **body,
                        "id": announcements[idx].get("id"),
                        "createdAt": announcements[idx].get("createdAt"),
                        "updatedAt": now_text(),
                    }
                )
                write_announcements(announcements)
                return self.send_json(200, announcements[idx])
            except Exception as exc:
                return self.send_json(500, {"error": str(exc)})

        match = re.fullmatch(r"/api/users/(\d+)", path)
        if not match:
            return self.send_json(404, {"error": "API 不存在"})
        original_id = int(match.group(1))
        try:
            users = read_users()
            idx = next((i for i, user in enumerate(users) if int(user.get("id", 0)) == original_id), -1)
            if idx < 0:
                return self.send_json(404, {"error": "未找到该用户"})
            body = self.read_json_body()
            error = validate_user(body, users, original_id)
            if error:
                return self.send_json(400, {"error": error})
            admin_count = sum(1 for user in users if user.get("role") == "管理员")
            if users[idx].get("role") == "管理员" and body.get("role") != "管理员" and admin_count <= 1:
                return self.send_json(400, {"error": "至少需要保留一个管理员"})
            users[idx] = normalize_user(body)
            write_users(users)
            return self.send_json(200, users[idx])
        except Exception as exc:
            return self.send_json(500, {"error": str(exc)})

    def handle_api_delete(self):
        path = urlparse(self.path).path
        announcement_match = re.fullmatch(r"/api/announcements/([^/]+)", path)
        if announcement_match:
            announcement_id = unquote(announcement_match.group(1))
            announcements = read_announcements()
            next_announcements = [item for item in announcements if str(item.get("id")) != announcement_id]
            if len(next_announcements) == len(announcements):
                return self.send_json(404, {"error": "未找到该公告"})
            write_announcements(next_announcements)
            return self.send_json(200, {"ok": True})

        match = re.fullmatch(r"/api/users/(\d+)", path)
        if not match:
            return self.send_json(404, {"error": "API 不存在"})
        user_id = int(match.group(1))
        users = read_users()
        target = next((user for user in users if int(user.get("id", 0)) == user_id), None)
        if not target:
            return self.send_json(404, {"error": "未找到该用户"})
        if target.get("role") == "管理员" and sum(1 for user in users if user.get("role") == "管理员") <= 1:
            return self.send_json(400, {"error": "至少需要保留一个管理员"})
        write_users([user for user in users if int(user.get("id", 0)) != user_id])
        return self.send_json(200, {"ok": True})


if __name__ == "__main__":
    mimetypes.add_type("application/javascript; charset=utf-8", ".js")
    os.chdir(ROOT)
    httpd = ThreadingHTTPServer(("0.0.0.0", PORT), Handler)
    print(f"oobms_server running at http://localhost:{PORT}/")
    print(f"User JSON API writes to {DATA_FILE}")
    print(f"Announcement JSON API writes to {ANNOUNCEMENT_FILE}")
    print(f"Cart JSON API writes to {CART_FILE}")
    httpd.serve_forever()
