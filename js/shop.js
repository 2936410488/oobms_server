/**
 * 在线书城 - 前台商城 JavaScript
 * 功能：购物车管理、图书数据加载、搜索/筛选、结算
 */

// ========== 购物车管理（localStorage + data/cart.json） ==========
var CartManager = {
    /** 同步购物车数据到后端 data/cart.json */
    syncToData: function (cart) {
        if (!window.fetch) return;
        var payload = {
            items: cart || [],
            count: 0,
            total: 0,
            updatedAt: new Date().toLocaleString()
        };
        $.each(payload.items, function (i, item) {
            payload.count += Number(item.qty) || 0;
            payload.total += (Number(item.price) || 0) * (Number(item.qty) || 0);
        });
        fetch('/api/cart', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        }).catch(function () {
            // 静态文件方式打开页面时无法写入 data/，保留 localStorage 作为后备。
        });
    },

    /** 获取购物车数据 */
    getCart: function () {
        var cart = localStorage.getItem('shopCart');
        return cart ? JSON.parse(cart) : [];
    },

    /** 保存购物车 */
    saveCart: function (cart) {
        localStorage.setItem('shopCart', JSON.stringify(cart));
        CartManager.syncToData(cart);
        CartManager.updateBadge();
    },

    /** 添加图书到购物车 */
    add: function (book, qty) {
        qty = qty || 1;
        var cart = CartManager.getCart();
        var existing = null;
        $.each(cart, function (i, item) {
            if (item.id === book.id) {
                existing = item;
                return false;
            }
        });
        if (existing) {
            existing.qty += qty;
        } else {
            cart.push({
                id: book.id,
                name: book.name,
                author: book.author,
                price: book.price,
                coverClass: book.coverClass || 'book-cover-color-0',
                qty: qty
            });
        }
        CartManager.saveCart(cart);
        return true;
    },

    /** 更新数量 */
    updateQty: function (bookId, qty) {
        var cart = CartManager.getCart();
        if (qty < 1) return false;
        $.each(cart, function (i, item) {
            if (item.id === bookId) {
                item.qty = qty;
                return false;
            }
        });
        CartManager.saveCart(cart);
        return true;
    },

    /** 删除购物车项 */
    remove: function (bookId) {
        var cart = CartManager.getCart();
        cart = $.grep(cart, function (item) { return item.id !== bookId; });
        CartManager.saveCart(cart);
        return cart;
    },

    /** 清空购物车 */
    clear: function () {
        localStorage.removeItem('shopCart');
        CartManager.syncToData([]);
        CartManager.updateBadge();
    },

    /** 获取购物车数量 */
    getCount: function () {
        var cart = CartManager.getCart();
        var count = 0;
        $.each(cart, function (i, item) { count += item.qty; });
        return count;
    },

    /** 计算总价 */
    getTotal: function () {
        var cart = CartManager.getCart();
        var total = 0;
        $.each(cart, function (i, item) { total += item.price * item.qty; });
        return total;
    },

    /** 更新角标 */
    updateBadge: function () {
        var count = CartManager.getCount();
        $('.cart-badge').text(count);
        if (count > 0) {
            $('.cart-badge').show();
        } else {
            $('.cart-badge').hide();
        }
    }
};

// ========== 图书数据 ==========
var BookStore = {
    /** 缓存 */
    _books: null,

    /** 加载所有图书（优先使用管理员维护的数据） */
    load: function (callback) {
        if (BookStore._books) {
            if (callback) callback(BookStore._books);
            return;
        }
        // 数据版本校验（与 book-list.html 同步）
        var DATA_VERSION = 4;
        var cachedVer = localStorage.getItem('bookDataVersion');
        if (cachedVer != DATA_VERSION) {
            localStorage.removeItem('adminBooks');
            localStorage.setItem('bookDataVersion', DATA_VERSION);
        }
        // 先检查 localStorage 中管理员维护的图书数据
        var adminData = localStorage.getItem('adminBooks');
        if (adminData) {
            try {
                BookStore._books = JSON.parse(adminData);
                if (callback) callback(BookStore._books);
                return;
            } catch(e) {}
        }
        // 后备：从 books.json 加载
        $.ajax({
            url: '../data/books.json',
            type: 'GET',
            dataType: 'json',
            success: function (books) {
                BookStore._books = books;
                if (callback) callback(books);
            },
            error: function () {
                console.error('无法加载图书数据');
                if (callback) callback([]);
            }
        });
    },

    /** 获取所有分类 */
    getCategories: function () {
        if (!BookStore._books) return [];
        var cats = [];
        $.each(BookStore._books, function (i, book) {
            if ($.inArray(book.category, cats) === -1) {
                cats.push(book.category);
            }
        });
        return cats;
    },

    /** 根据ID查找图书 */
    getById: function (id) {
        if (!BookStore._books) return null;
        var found = null;
        $.each(BookStore._books, function (i, book) {
            if (book.id === id) {
                found = book;
                return false;
            }
        });
        return found;
    },

    /** 搜索图书 */
    search: function (keyword, category) {
        if (!BookStore._books) return [];
        var results = BookStore._books;
        if (category && category !== '全部') {
            results = $.grep(results, function (b) { return b.category === category; });
        }
        if (keyword && $.trim(keyword) !== '') {
            var kw = keyword.trim().toLowerCase();
            results = $.grep(results, function (b) {
                return b.name.toLowerCase().indexOf(kw) > -1
                    || b.author.toLowerCase().indexOf(kw) > -1;
            });
        }
        return results;
    },

    /** 获取封面颜色类名 */
    getCoverClass: function (bookId) {
        return 'book-cover-color-' + ((bookId % 5));
    },

    /** 获取封面 emoji */
    getCoverEmoji: function (category) {
        var map = {
            '科幻': '🚀',
            '小说': '📖',
            '编程': '💻',
            '历史': '🏛️',
            '文学': '📝',
            '哲学': '🧠',
            '经济': '📊',
            '其他': '📚'
        };
        return map[category] || '📚';
    }
};

// ========== 渲染图书卡片 ==========
function renderBookCard(book) {
    var coverHtml = '';
    if (book.cover) {
        coverHtml = '<img class="book-cover-img" src="' + book.cover + '" alt="' + book.name + '" onerror="this.style.display=\'none\';this.nextSibling.style.display=\'flex\'" />'
            + '<div class="book-cover book-cover-fallback" style="display:none;">' + BookStore.getCoverEmoji(book.category) + '</div>';
    } else {
        var coverClass = BookStore.getCoverClass(book.id);
        coverHtml = '<div class="book-cover ' + coverClass + '">' + BookStore.getCoverEmoji(book.category) + '</div>';
    }
    return '<div class="book-card" onclick="goToDetail(' + book.id + ')">'
        + '<div class="book-cover-wrapper">' + coverHtml + '</div>'
        + '<div class="book-info">'
        + '<div class="book-name">' + book.name + '</div>'
        + '<div class="book-author">' + book.author + '</div>'
        + '<div class="book-meta">'
        + '<span class="book-price">' + book.price.toFixed(2) + '</span>'
        + '<span class="book-stock">库存 ' + book.stock + '</span>'
        + '</div>'
        + '<button class="add-cart-btn" onclick="event.stopPropagation(); quickAddCart(' + book.id + ')">加入购物车</button>'
        + '</div>'
        + '</div>';
}

// ========== 跳转到详情页 ==========
function goToDetail(bookId) {
    window.location.href = 'book-detail.html?id=' + bookId;
}

// ========== 分页控件 ==========
/**
 * 渲染分页控件（使用 data-page 属性 + 事件委托）
 * @param {number} current - 当前页码（从1开始）
 * @param {number} total   - 总页数
 */
function renderPagination(current, total) {
    if (total <= 1) return '';
    var html = '<div class="pagination">';
    html += '<button class="page-btn page-prev" data-page="' + (current - 1) + '"' + (current <= 1 ? ' disabled' : '') + '>&#10094;</button>';
    var start = Math.max(1, current - 2);
    var end = Math.min(total, current + 2);
    if (start > 1) {
        html += '<button class="page-btn" data-page="1">1</button>';
        if (start > 2) html += '<span class="page-info">...</span>';
    }
    for (var i = start; i <= end; i++) {
        html += '<button class="page-btn' + (i === current ? ' active' : '') + '" data-page="' + i + '">' + i + '</button>';
    }
    if (end < total) {
        if (end < total - 1) html += '<span class="page-info">...</span>';
        html += '<button class="page-btn" data-page="' + total + '">' + total + '</button>';
    }
    html += '<button class="page-btn page-next" data-page="' + (current + 1) + '"' + (current >= total ? ' disabled' : '') + '>&#10095;</button>';
    html += '</div>';
    return html;
}

// 全局分页点击委托（由各页面自己的切换函数设置）
var pageClickHandler = null;
$(document).on('click', '.pagination .page-btn:not(.active):not(:disabled)', function () {
    var page = parseInt($(this).data('page'));
    if (page > 0 && pageClickHandler) pageClickHandler(page);
});

// ========== 快速加入购物车 ==========
function quickAddCart(bookId) {
    if (!requireLogin()) return;
    var book = BookStore.getById(parseInt(bookId));
    if (!book) return;
    CartManager.add(book);
    showNotification('已将《' + book.name + '》加入购物车', 'success');
}

// ========== 登录检查 ==========
function requireLogin() {
    var user = sessionStorage.getItem('currentUser');
    if (!user) {
        var currentUrl = encodeURIComponent(window.location.href);
        window.location.href = '../login.html?redirect=' + currentUrl;
        return false;
    }
    return true;
}

// ========== 通知提示 ==========
function showNotification(msg, type) {
    type = type || 'success';
    // 移除旧通知
    $('.notification').remove();
    var $note = $('<div class="notification ' + type + '">' + msg + '</div>');
    $('body').append($note);
    setTimeout(function () { $note.addClass('show'); }, 10);
    setTimeout(function () {
        $note.removeClass('show');
        setTimeout(function () { $note.remove(); }, 400);
    }, 2500);
}

// ========== 列表视图卡片渲染 ==========
function renderBookCardList(book) {
    var coverHtml = '';
    if (book.cover) {
        coverHtml = '<img class="list-cover-img" src="' + book.cover + '" alt="' + book.name + '" onerror="this.style.display=\'none\';this.nextSibling.style.display=\'flex\'" />'
            + '<div class="list-cover book-cover-fallback" style="display:none;">' + BookStore.getCoverEmoji(book.category) + '</div>';
    } else {
        var coverClass = BookStore.getCoverClass(book.id);
        coverHtml = '<div class="list-cover ' + coverClass + '">' + BookStore.getCoverEmoji(book.category) + '</div>';
    }
    return '<div class="book-list-item" onclick="goToDetail(' + book.id + ')">'
        + '<div class="list-cover-wrapper">' + coverHtml + '</div>'
        + '<div class="list-info">'
        + '<div class="list-name">' + book.name + '</div>'
        + '<div class="list-author">' + book.author + '</div>'
        + '</div>'
        + '<div class="list-stock">库存 ' + book.stock + '</div>'
        + '<div class="list-price">' + book.price.toFixed(2) + '</div>'
        + '<button class="list-action-btn" onclick="event.stopPropagation(); quickAddCart(' + book.id + ')">加入购物车</button>'
        + '</div>';
}

// ========== 排序函数 ==========
function sortBooks(books, sortKey) {
    if (!sortKey || sortKey === 'default') return books;
    var sorted = books.slice(); // 浅拷贝
    var parts = sortKey.split('-');
    var field = parts[0];
    var order = parts[1] || 'asc'; // asc / desc
    sorted.sort(function (a, b) {
        var valA, valB;
        if (field === 'price') {
            valA = a.price;
            valB = b.price;
        } else if (field === 'name') {
            valA = (a.name || '').toLowerCase();
            valB = (b.name || '').toLowerCase();
            return order === 'asc' ? (valA > valB ? 1 : -1) : (valA < valB ? 1 : -1);
        } else if (field === 'id') {
            valA = a.id || 0;
            valB = b.id || 0;
        } else if (field === 'stock') {
            valA = a.stock || 0;
            valB = b.stock || 0;
        } else {
            return 0;
        }
        return order === 'asc' ? (valA - valB) : (valB - valA);
    });
    return sorted;
}
