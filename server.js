const http = require('http');
const fs = require('fs');
const path = require('path');
const { URL } = require('url');

const ROOT = __dirname;
const DATA_FILE = path.join(ROOT, 'data', 'user.json');
const ANNOUNCEMENT_FILE = path.join(ROOT, 'data', 'announcements.json');
const CART_FILE = path.join(ROOT, 'data', 'cart.json');
const PORT = Number(process.env.PORT || 20049);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml; charset=utf-8',
  '.mp3': 'audio/mpeg',
  '.map': 'application/json; charset=utf-8'
};

function send(res, status, data, type) {
  const body = typeof data === 'string' ? data : JSON.stringify(data, null, 2);
  res.writeHead(status, {
    'Content-Type': type || 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(body);
}

function readUsers() {
  const text = fs.readFileSync(DATA_FILE, 'utf8');
  const users = JSON.parse(text || '[]');
  return Array.isArray(users) ? users : [];
}

function writeUsers(users) {
  const normalized = users.map((user) => ({
    id: Number(user.id),
    username: String(user.username || '').trim(),
    password: String(user.password || ''),
    phone: String(user.phone || '').trim(),
    role: String(user.role || '普通用户').trim(),
    avatar: String(user.avatar || (user.username || 'U').charAt(0).toUpperCase())
  }));
  fs.writeFileSync(DATA_FILE, JSON.stringify(normalized, null, 4) + '\n', 'utf8');
  return normalized;
}

function nowText() {
  return new Date().toLocaleString('zh-CN', { hour12: false }).replace(/\//g, '-');
}

function ensureAnnouncementFile() {
  if (fs.existsSync(ANNOUNCEMENT_FILE)) return;
  const seed = [
    {
      id: 'ANN001',
      title: '系统公告',
      content: '欢迎来到在线书城，后台发布的系统公告会展示在这里。',
      level: 'normal',
      status: 'published',
      createdAt: '2026-07-01 00:00:00',
      updatedAt: '2026-07-01 00:00:00'
    }
  ];
  fs.writeFileSync(ANNOUNCEMENT_FILE, JSON.stringify(seed, null, 2) + '\n', 'utf8');
}

function readAnnouncements() {
  ensureAnnouncementFile();
  const text = fs.readFileSync(ANNOUNCEMENT_FILE, 'utf8');
  const announcements = JSON.parse(text || '[]');
  return Array.isArray(announcements) ? announcements : [];
}

function normalizeAnnouncement(input, existing) {
  const time = nowText();
  return {
    id: existing && existing.id ? String(existing.id) : String(input.id || `ANN${Date.now()}`),
    title: String(input.title || '').trim(),
    content: String(input.content || '').trim(),
    level: input.level === 'important' ? 'important' : 'normal',
    status: input.status === 'draft' ? 'draft' : 'published',
    createdAt: existing && existing.createdAt ? existing.createdAt : time,
    updatedAt: time
  };
}

function validateAnnouncement(input) {
  const title = String(input.title || '').trim();
  const content = String(input.content || '').trim();
  if (!title || title.length > 60) return '公告标题需为 1-60 个字符';
  if (!content || content.length > 1000) return '公告内容需为 1-1000 个字符';
  if (input.level && !['normal', 'important'].includes(input.level)) return '公告级别不正确';
  if (input.status && !['published', 'draft'].includes(input.status)) return '公告状态不正确';
  return '';
}

function writeAnnouncements(announcements) {
  const normalized = announcements.map((item) => ({
    id: String(item.id || `ANN${Date.now()}`),
    title: String(item.title || '').trim(),
    content: String(item.content || '').trim(),
    level: item.level === 'important' ? 'important' : 'normal',
    status: item.status === 'draft' ? 'draft' : 'published',
    createdAt: String(item.createdAt || nowText()),
    updatedAt: String(item.updatedAt || item.createdAt || nowText())
  }));
  fs.writeFileSync(ANNOUNCEMENT_FILE, JSON.stringify(normalized, null, 2) + '\n', 'utf8');
  return normalized;
}

function ensureCartFile() {
  if (fs.existsSync(CART_FILE)) return;
  fs.writeFileSync(CART_FILE, JSON.stringify({ items: [], count: 0, total: 0, updatedAt: '' }, null, 2) + '\n', 'utf8');
}

function readCart() {
  ensureCartFile();
  const text = fs.readFileSync(CART_FILE, 'utf8');
  const cart = JSON.parse(text || '{}');
  return cart && typeof cart === 'object' ? cart : { items: [], count: 0, total: 0, updatedAt: '' };
}

function writeCart(input) {
  const items = Array.isArray(input.items) ? input.items.map((item) => ({
    id: Number(item.id),
    name: String(item.name || '').trim(),
    author: String(item.author || '').trim(),
    price: Number(item.price) || 0,
    coverClass: String(item.coverClass || 'book-cover-color-0'),
    qty: Math.max(1, Number(item.qty) || 1)
  })).filter((item) => Number.isFinite(item.id) && item.name) : [];

  const cart = {
    items,
    count: items.reduce((sum, item) => sum + item.qty, 0),
    total: Number(items.reduce((sum, item) => sum + item.price * item.qty, 0).toFixed(2)),
    updatedAt: String(input.updatedAt || nowText())
  };
  fs.writeFileSync(CART_FILE, JSON.stringify(cart, null, 2) + '\n', 'utf8');
  return cart;
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1024 * 1024) {
        req.destroy();
        reject(new Error('请求体过大'));
      }
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch (error) {
        reject(new Error('JSON 格式错误'));
      }
    });
    req.on('error', reject);
  });
}

function validateUser(input, users, originalId) {
  const id = Number(input.id);
  const username = String(input.username || '').trim();
  const password = String(input.password || '');
  const phone = String(input.phone || '').trim();
  const role = String(input.role || '普通用户').trim();
  const roles = ['管理员', '编辑', '普通用户'];

  if (!Number.isInteger(id) || id <= 0) return 'ID 必须是大于 0 的整数';
  if (!username || username.length < 3 || username.length > 20) return '用户名长度需为 3-20 个字符';
  if (!/^1\d{10}$/.test(phone)) return '请输入正确的11位手机号';
  if (!password || password.length < 6 || password.length > 20) return '密码长度需为 6-20 个字符';
  if (!roles.includes(role)) return '角色只能是管理员、编辑或普通用户';

  const duplicate = users.find((user) => {
    if (originalId != null && Number(user.id) === Number(originalId)) return false;
    return Number(user.id) === id || user.username === username || user.phone === phone;
  });
  if (duplicate) return 'ID、用户名或手机号已存在';
  return '';
}

function nextUserId(users) {
  return users.reduce((max, user) => Math.max(max, Number(user.id) || 0), 0) + 1;
}

function serveStatic(req, res, pathname) {
  let safePath = decodeURIComponent(pathname);
  if (safePath === '/') {
    res.writeHead(302, {
      Location: '/shop/index.html',
      'Cache-Control': 'no-store'
    });
    res.end();
    return;
  }
  const filePath = path.normalize(path.join(ROOT, safePath));
  if (!filePath.startsWith(ROOT)) {
    send(res, 403, 'Forbidden', 'text/plain; charset=utf-8');
    return;
  }
  fs.stat(filePath, (err, stat) => {
    if (err || !stat.isFile()) {
      send(res, 404, 'Not found', 'text/plain; charset=utf-8');
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Cache-Control': ext === '.html' || ext === '.json' ? 'no-store' : 'public, max-age=3600'
    });
    fs.createReadStream(filePath).pipe(res);
  });
}

async function handleApi(req, res, pathname) {
  try {
    if (pathname === '/api/cart' && req.method === 'GET') {
      send(res, 200, readCart());
      return;
    }

    if (pathname === '/api/cart' && req.method === 'POST') {
      const body = await readBody(req);
      send(res, 200, writeCart(body));
      return;
    }

    if (pathname === '/api/announcements' && req.method === 'GET') {
      send(res, 200, readAnnouncements());
      return;
    }

    if (pathname === '/api/announcements' && req.method === 'POST') {
      const announcements = readAnnouncements();
      const body = await readBody(req);
      const error = validateAnnouncement(body);
      if (error) return send(res, 400, { error });
      const announcement = normalizeAnnouncement(body);
      announcements.unshift(announcement);
      writeAnnouncements(announcements);
      send(res, 201, announcement);
      return;
    }

    const announcementMatch = pathname.match(/^\/api\/announcements\/([^/]+)$/);
    if (announcementMatch && req.method === 'PUT') {
      const id = decodeURIComponent(announcementMatch[1]);
      const announcements = readAnnouncements();
      const index = announcements.findIndex((item) => String(item.id) === id);
      if (index === -1) return send(res, 404, { error: '未找到该公告' });
      const body = await readBody(req);
      const error = validateAnnouncement(body);
      if (error) return send(res, 400, { error });
      announcements[index] = normalizeAnnouncement(body, announcements[index]);
      writeAnnouncements(announcements);
      send(res, 200, announcements[index]);
      return;
    }

    if (announcementMatch && req.method === 'DELETE') {
      const id = decodeURIComponent(announcementMatch[1]);
      const announcements = readAnnouncements();
      const nextAnnouncements = announcements.filter((item) => String(item.id) !== id);
      if (nextAnnouncements.length === announcements.length) {
        return send(res, 404, { error: '未找到该公告' });
      }
      writeAnnouncements(nextAnnouncements);
      send(res, 200, { ok: true });
      return;
    }

    if (pathname === '/api/users' && req.method === 'GET') {
      send(res, 200, readUsers());
      return;
    }

    if (pathname === '/api/users/next-id' && req.method === 'GET') {
      send(res, 200, { id: nextUserId(readUsers()) });
      return;
    }

    if (pathname === '/api/users' && req.method === 'POST') {
      const users = readUsers();
      const body = await readBody(req);
      const user = {
        id: body.id || nextUserId(users),
        username: body.username,
        password: body.password,
        phone: body.phone,
        role: body.role || '普通用户',
        avatar: body.avatar || String(body.username || 'U').charAt(0).toUpperCase()
      };
      const error = validateUser(user, users, null);
      if (error) return send(res, 400, { error });
      users.push(user);
      writeUsers(users);
      send(res, 201, user);
      return;
    }

    const match = pathname.match(/^\/api\/users\/(\d+)$/);
    if (match && req.method === 'PUT') {
      const originalId = Number(match[1]);
      const users = readUsers();
      const index = users.findIndex((user) => Number(user.id) === originalId);
      if (index === -1) return send(res, 404, { error: '未找到该用户' });
      const body = await readBody(req);
      const nextUser = {
        id: body.id,
        username: body.username,
        password: body.password,
        phone: body.phone,
        role: body.role,
        avatar: body.avatar || String(body.username || 'U').charAt(0).toUpperCase()
      };
      const error = validateUser(nextUser, users, originalId);
      if (error) return send(res, 400, { error });

      const adminCount = users.filter((user) => user.role === '管理员').length;
      if (users[index].role === '管理员' && nextUser.role !== '管理员' && adminCount <= 1) {
        return send(res, 400, { error: '至少需要保留一个管理员' });
      }

      users[index] = nextUser;
      writeUsers(users);
      send(res, 200, nextUser);
      return;
    }

    if (match && req.method === 'DELETE') {
      const id = Number(match[1]);
      const users = readUsers();
      const user = users.find((item) => Number(item.id) === id);
      if (!user) return send(res, 404, { error: '未找到该用户' });
      if (user.role === '管理员' && users.filter((item) => item.role === '管理员').length <= 1) {
        return send(res, 400, { error: '至少需要保留一个管理员' });
      }
      const nextUsers = users.filter((item) => Number(item.id) !== id);
      writeUsers(nextUsers);
      send(res, 200, { ok: true });
      return;
    }

    send(res, 404, { error: 'API 不存在' });
  } catch (error) {
    send(res, 500, { error: error.message || '服务器错误' });
  }
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const pathname = url.pathname;
  if (pathname.startsWith('/api/')) {
    handleApi(req, res, pathname);
    return;
  }
  serveStatic(req, res, pathname);
});

server.listen(PORT, () => {
  console.log(`oobms_server running at http://localhost:${PORT}/`);
  console.log(`User JSON API writes to ${DATA_FILE}`);
});
