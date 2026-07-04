/* ============================================================
   Monet Global Palette
   全站莫奈调色盘：预设 -> 一次性应用 -> localStorage 持久化
   ============================================================ */
(function () {
    if (window.__monetPaletteLoaded) return;
    window.__monetPaletteLoaded = true;

    var STORAGE_KEY = 'monetPaletteState';
    var STYLE_ID = 'monetPaletteStyle';
    var PANEL_ID = 'monetPalettePanel';

    var VAR_NAMES = [
        '--bg', '--surface', '--surface-strong', '--text', '--text-secondary', '--text-muted',
        '--border', '--border-hover', '--border-light', '--accent', '--accent-strong',
        '--accent-glow', '--accent-glow-strong', '--header-bg', '--price', '--success',
        '--clr-bg', '--clr-header', '--clr-sidebar', '--clr-sidebar-hover', '--clr-sidebar-text',
        '--clr-sidebar-text-hover', '--clr-sidebar-active-bg', '--clr-surface', '--clr-surface-strong',
        '--clr-text', '--clr-text-secondary', '--clr-text-muted', '--clr-border', '--clr-border-light',
        '--clr-primary', '--clr-primary-hover', '--clr-primary-glow', '--clr-accent', '--clr-accent-hover',
        '--clr-success', '--clr-danger', '--clr-warning',
        '--bg-deep', '--bg-glass', '--bg-glass-strong', '--bg-input', '--border-glass',
        '--border-glass-hover', '--accent-gold', '--accent-gold-strong', '--accent-gold-glow',
        '--accent-blue', '--text-primary', '--danger'
    ];

    var PRESETS = {
        cool: {
            name: '睡莲冷雾',
            bg: '#07131f',
            surface: '#102b3d',
            surfaceStrong: '#163a52',
            header: '#081a2a',
            sidebar: '#0a1725',
            text: '#edf7f6',
            muted: '#9fb9c6',
            border: '#9fd7e5',
            primary: '#78c7d8',
            primaryStrong: '#b9e6ef',
            accent: '#a7b8ff',
            accentStrong: '#7f94f2',
            danger: '#f08ca3',
            warning: '#f4d58d',
            success: '#8bd8bd'
        },
        warm: {
            name: '日出暖橘',
            bg: '#1c100d',
            surface: '#3a2118',
            surfaceStrong: '#55301e',
            header: '#26130e',
            sidebar: '#1b0f0b',
            text: '#fff4e6',
            muted: '#d8bca4',
            border: '#f3b982',
            primary: '#f0a15f',
            primaryStrong: '#ffd39a',
            accent: '#d97863',
            accentStrong: '#ff9f89',
            danger: '#ff7d91',
            warning: '#f7c86c',
            success: '#9dd49a'
        }
    };

    var DEFAULT_DRAFT = {
        name: '自定义',
        bg: '#070a14',
        surface: '#16203a',
        surfaceStrong: '#243454',
        header: '#090d1b',
        sidebar: '#0a0f21',
        text: '#efedeb',
        muted: '#b4aea5',
        border: '#fff8f0',
        primary: '#dca54e',
        primaryStrong: '#e8b84b',
        accent: '#0891b2',
        accentStrong: '#0e7490',
        danger: '#f87171',
        warning: '#fbbf24',
        success: '#34d399'
    };

    function hexToRgb(hex) {
        var value = String(hex || '').replace('#', '').trim();
        if (value.length === 3) {
            value = value.split('').map(function (c) { return c + c; }).join('');
        }
        var num = parseInt(value, 16);
        if (Number.isNaN(num)) return { r: 255, g: 255, b: 255 };
        return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
    }

    function rgba(hex, alpha) {
        var rgb = hexToRgb(hex);
        return 'rgba(' + rgb.r + ', ' + rgb.g + ', ' + rgb.b + ', ' + alpha + ')';
    }

    function withOpacity(hex, opacity) {
        return rgba(hex, opacity);
    }

    function buildVars(palette) {
        var p = Object.assign({}, DEFAULT_DRAFT, palette || {});
        var textSecondary = withOpacity(p.text, 0.72);
        var textMuted = withOpacity(p.muted, 0.68);
        return {
            '--bg': p.bg,
            '--surface': withOpacity(p.surface, 0.68),
            '--surface-strong': withOpacity(p.surfaceStrong, 0.88),
            '--text': p.text,
            '--text-secondary': textSecondary,
            '--text-muted': textMuted,
            '--border': withOpacity(p.border, 0.12),
            '--border-hover': withOpacity(p.border, 0.22),
            '--border-light': withOpacity(p.border, 0.06),
            '--accent': p.primary,
            '--accent-strong': p.primaryStrong,
            '--accent-glow': withOpacity(p.primary, 0.14),
            '--accent-glow-strong': withOpacity(p.primary, 0.28),
            '--header-bg': withOpacity(p.header, 0.82),
            '--price': p.danger,
            '--success': p.success,

            '--clr-bg': p.bg,
            '--clr-header': withOpacity(p.header, 0.76),
            '--clr-sidebar': withOpacity(p.sidebar, 0.88),
            '--clr-sidebar-hover': withOpacity(p.surface, 0.22),
            '--clr-sidebar-text': textMuted,
            '--clr-sidebar-text-hover': p.text,
            '--clr-sidebar-active-bg': withOpacity(p.primary, 0.13),
            '--clr-surface': withOpacity(p.surface, 0.66),
            '--clr-surface-strong': withOpacity(p.surfaceStrong, 0.86),
            '--clr-text': p.text,
            '--clr-text-secondary': textSecondary,
            '--clr-text-muted': textMuted,
            '--clr-border': withOpacity(p.border, 0.12),
            '--clr-border-light': withOpacity(p.border, 0.06),
            '--clr-primary': p.primary,
            '--clr-primary-hover': p.primaryStrong,
            '--clr-primary-glow': withOpacity(p.primary, 0.18),
            '--clr-accent': p.accent,
            '--clr-accent-hover': p.accentStrong,
            '--clr-success': p.success,
            '--clr-danger': p.danger,
            '--clr-warning': p.warning,

            '--bg-deep': p.bg,
            '--bg-glass': withOpacity(p.surface, 0.18),
            '--bg-glass-strong': withOpacity(p.surfaceStrong, 0.24),
            '--bg-input': withOpacity(p.surface, 0.2),
            '--border-glass': withOpacity(p.border, 0.16),
            '--border-glass-hover': withOpacity(p.border, 0.26),
            '--accent-gold': p.primary,
            '--accent-gold-strong': p.primaryStrong,
            '--accent-gold-glow': withOpacity(p.primary, 0.22),
            '--accent-blue': p.accent,
            '--text-primary': p.text,
            '--danger': p.danger
        };
    }

    function getSavedPalette() {
        try {
            var saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
            return saved && saved.values ? saved.values : null;
        } catch (e) {
            return null;
        }
    }

    function setVarsOnElement(element, vars) {
        if (!element) return;
        Object.keys(vars).forEach(function (key) {
            element.style.setProperty(key, vars[key]);
        });
    }

    function clearVarsOnElement(element) {
        if (!element) return;
        VAR_NAMES.forEach(function (key) {
            element.style.removeProperty(key);
        });
    }

    function applyToDocument(doc, palette) {
        if (!doc) return;
        var vars = buildVars(palette);
        setVarsOnElement(doc.documentElement, vars);
        if (doc.body) setVarsOnElement(doc.body, vars);
    }

    function clearDocument(doc) {
        if (!doc) return;
        clearVarsOnElement(doc.documentElement);
        if (doc.body) clearVarsOnElement(doc.body);
    }

    function forEachSameOriginFrame(callback) {
        if (window.top !== window.self) return;
        Array.prototype.forEach.call(document.querySelectorAll('iframe'), function (frame) {
            try {
                if (frame.contentDocument) callback(frame.contentDocument, frame);
            } catch (e) {}
        });
    }

    function applyEverywhere(palette) {
        applyToDocument(document, palette);
        forEachSameOriginFrame(function (doc) { applyToDocument(doc, palette); });
    }

    function clearEverywhere() {
        clearDocument(document);
        forEachSameOriginFrame(function (doc) { clearDocument(doc); });
    }

    function applySavedPalette() {
        var saved = getSavedPalette();
        if (saved) applyToDocument(document, saved);
    }

    function savePalette(values) {
        var payload = {
            values: values,
            savedAt: new Date().toISOString()
        };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
        applyEverywhere(values);
    }

    function resetPalette() {
        localStorage.removeItem(STORAGE_KEY);
        clearEverywhere();
    }

    function injectPanelStyles() {
        if (document.getElementById(STYLE_ID)) return;
        var style = document.createElement('style');
        style.id = STYLE_ID;
        style.textContent = ''
            + '.monet-palette-trigger{position:fixed;right:24px;bottom:24px;z-index:12000;width:52px;height:52px;padding:0;aspect-ratio:1/1;display:inline-flex;align-items:center;justify-content:center;border:1px solid rgba(255,255,255,.2);border-radius:50%;background:linear-gradient(135deg,rgba(28,32,52,.92),rgba(58,42,72,.9));color:#fff;font:700 22px/1 "PingFang SC","Microsoft YaHei",system-ui,sans-serif;box-shadow:0 16px 44px rgba(0,0,0,.34),inset 0 1px 0 rgba(255,255,255,.18);backdrop-filter:blur(18px);cursor:pointer;transition:transform .25s ease,box-shadow .25s ease;}'
            + '.monet-palette-trigger:hover{transform:translateY(-2px);box-shadow:0 20px 54px rgba(0,0,0,.42),0 0 28px rgba(120,199,216,.2);}'
            + '.monet-palette-panel{position:fixed;right:24px;bottom:80px;width:min(360px,calc(100vw - 32px));z-index:12001;border:1px solid rgba(255,255,255,.22);border-radius:24px;background:radial-gradient(circle at 18% 0%,rgba(185,230,239,.22),transparent 36%),radial-gradient(circle at 92% 8%,rgba(255,211,154,.2),transparent 34%),linear-gradient(145deg,rgba(15,18,34,.96),rgba(35,24,47,.94));color:#f8fbff;box-shadow:0 24px 80px rgba(0,0,0,.42),inset 0 1px 0 rgba(255,255,255,.16);backdrop-filter:blur(24px);font-family:"PingFang SC","Microsoft YaHei",system-ui,sans-serif;overflow:hidden;transform-origin:bottom right;}'
            + '.monet-palette-panel[hidden]{display:none!important;}'
            + '.monet-palette-head{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;padding:20px 20px 12px;}'
            + '.monet-palette-title{margin:0;font-size:18px;font-weight:800;letter-spacing:.04em;}'
            + '.monet-palette-desc{margin:6px 0 0;color:rgba(248,251,255,.68);font-size:12px;line-height:1.6;}'
            + '.monet-palette-close{width:30px;height:30px;border:0;border-radius:50%;background:rgba(255,255,255,.1);color:#fff;font-size:18px;cursor:pointer;}'
            + '.monet-palette-body{padding:0 20px 20px;}'
            + '.monet-preset-row{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:10px 0 16px;}'
            + '.monet-preset{border:1px solid rgba(255,255,255,.14);border-radius:16px;padding:12px;background:rgba(255,255,255,.07);color:#fff;cursor:pointer;text-align:left;transition:transform .2s ease,border-color .2s ease,background .2s ease;}'
            + '.monet-preset:hover{transform:translateY(-1px);border-color:rgba(255,255,255,.3);background:rgba(255,255,255,.1);}'
            + '.monet-preset strong{display:block;margin-bottom:8px;font-size:13px;}'
            + '.monet-preset span{display:flex;gap:4px;}'
            + '.monet-dot{width:18px;height:18px;border-radius:50%;box-shadow:inset 0 0 0 1px rgba(255,255,255,.28);}'
            + '.monet-fields{display:grid;grid-template-columns:1fr 1fr;gap:10px;}'
            + '.monet-field{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:9px 10px;border:1px solid rgba(255,255,255,.12);border-radius:14px;background:rgba(255,255,255,.055);font-size:12px;color:rgba(248,251,255,.82);}'
            + '.monet-field input{width:38px;height:28px;padding:0;border:0;border-radius:8px;background:transparent;cursor:pointer;}'
            + '.monet-actions{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:16px;}'
            + '.monet-action{border:0;border-radius:14px;padding:11px 12px;font-weight:800;cursor:pointer;letter-spacing:.03em;}'
            + '.monet-apply{background:linear-gradient(135deg,#78c7d8,#ffd39a);color:#111827;}'
            + '.monet-reset{background:rgba(255,255,255,.08);color:#fff;border:1px solid rgba(255,255,255,.16);}'
            + '.monet-note{margin:12px 0 0;color:rgba(248,251,255,.55);font-size:11px;line-height:1.5;}'
            + '@media(max-width:520px){.monet-palette-trigger{right:16px;bottom:16px}.monet-palette-panel{right:16px;bottom:70px}.monet-fields{grid-template-columns:1fr}}';
        document.head.appendChild(style);
    }

    function buildPaletteFromInputs(panel) {
        var values = Object.assign({}, DEFAULT_DRAFT);
        Array.prototype.forEach.call(panel.querySelectorAll('[data-monet-field]'), function (input) {
            values[input.getAttribute('data-monet-field')] = input.value;
        });
        values.name = '自定义';
        return values;
    }

    function fillInputs(panel, palette) {
        var p = Object.assign({}, DEFAULT_DRAFT, palette || {});
        Array.prototype.forEach.call(panel.querySelectorAll('[data-monet-field]'), function (input) {
            input.value = p[input.getAttribute('data-monet-field')] || DEFAULT_DRAFT[input.getAttribute('data-monet-field')];
        });
    }

    function swatches(preset) {
        return [preset.bg, preset.surface, preset.primary, preset.accent, preset.primaryStrong]
            .map(function (color) { return '<i class="monet-dot" style="background:' + color + '"></i>'; })
            .join('');
    }

    function createPanel() {
        if (document.getElementById(PANEL_ID)) return;
        injectPanelStyles();

        var trigger = document.createElement('button');
        trigger.className = 'monet-palette-trigger';
        trigger.type = 'button';
        trigger.setAttribute('aria-label', '打开莫奈调色盘');
        trigger.title = '莫奈调色盘';
        trigger.innerHTML = '<span aria-hidden="true">🎨</span>';

        var panel = document.createElement('section');
        panel.className = 'monet-palette-panel';
        panel.id = PANEL_ID;
        panel.hidden = true;
        panel.innerHTML = ''
            + '<div class="monet-palette-head">'
            + '  <div><h2 class="monet-palette-title">莫奈调色盘</h2><p class="monet-palette-desc">先选预设或微调颜色，再一次性应用到全局。</p></div>'
            + '  <button class="monet-palette-close" type="button" aria-label="关闭莫奈调色盘">×</button>'
            + '</div>'
            + '<div class="monet-palette-body">'
            + '  <div class="monet-preset-row">'
            + '    <button class="monet-preset" type="button" data-preset="cool"><strong>冷色调 · 睡莲</strong><span>' + swatches(PRESETS.cool) + '</span></button>'
            + '    <button class="monet-preset" type="button" data-preset="warm"><strong>暖色调 · 日出</strong><span>' + swatches(PRESETS.warm) + '</span></button>'
            + '  </div>'
            + '  <div class="monet-fields">'
            + '    <label class="monet-field">背景<input type="color" data-monet-field="bg"></label>'
            + '    <label class="monet-field">玻璃面<input type="color" data-monet-field="surface"></label>'
            + '    <label class="monet-field">强玻璃<input type="color" data-monet-field="surfaceStrong"></label>'
            + '    <label class="monet-field">标题栏<input type="color" data-monet-field="header"></label>'
            + '    <label class="monet-field">主强调<input type="color" data-monet-field="primary"></label>'
            + '    <label class="monet-field">亮强调<input type="color" data-monet-field="primaryStrong"></label>'
            + '    <label class="monet-field">辅色<input type="color" data-monet-field="accent"></label>'
            + '    <label class="monet-field">文字<input type="color" data-monet-field="text"></label>'
            + '  </div>'
            + '  <div class="monet-actions">'
            + '    <button class="monet-action monet-apply" type="button">应用到全局</button>'
            + '    <button class="monet-action monet-reset" type="button">恢复默认</button>'
            + '  </div>'
            + '  <p class="monet-note">设置会保存到浏览器 localStorage，刷新后仍保持；恢复默认会清除这份全局调色。</p>'
            + '</div>';

        document.body.appendChild(trigger);
        document.body.appendChild(panel);

        fillInputs(panel, getSavedPalette() || DEFAULT_DRAFT);

        trigger.addEventListener('click', function () {
            panel.hidden = !panel.hidden;
        });
        panel.querySelector('.monet-palette-close').addEventListener('click', function () {
            panel.hidden = true;
        });
        panel.querySelector('[data-preset="cool"]').addEventListener('click', function () {
            fillInputs(panel, PRESETS.cool);
        });
        panel.querySelector('[data-preset="warm"]').addEventListener('click', function () {
            fillInputs(panel, PRESETS.warm);
        });
        panel.querySelector('.monet-apply').addEventListener('click', function () {
            savePalette(buildPaletteFromInputs(panel));
            panel.hidden = true;
        });
        panel.querySelector('.monet-reset').addEventListener('click', function () {
            resetPalette();
            fillInputs(panel, DEFAULT_DRAFT);
            panel.hidden = true;
        });
    }

    function hookFrameLoads() {
        if (window.top !== window.self) return;
        Array.prototype.forEach.call(document.querySelectorAll('iframe'), function (frame) {
            frame.addEventListener('load', function () {
                var saved = getSavedPalette();
                if (!saved) return;
                try { applyToDocument(frame.contentDocument, saved); } catch (e) {}
            });
        });
    }

    window.MonetPalette = {
        apply: savePalette,
        reset: resetPalette,
        presets: PRESETS
    };

    applySavedPalette();

    window.addEventListener('storage', function (e) {
        if (e.key !== STORAGE_KEY) return;
        var saved = getSavedPalette();
        if (saved) applyToDocument(document, saved);
        else clearDocument(document);
    });

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', function () {
            applySavedPalette();
            if (window.top === window.self) createPanel();
            hookFrameLoads();
        });
    } else {
        applySavedPalette();
        if (window.top === window.self) createPanel();
        hookFrameLoads();
    }
})();
