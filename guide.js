/* 黑厂员工图鉴 —— 仅提供 window.openGuide(roster, level)，无外部依赖 */
(function () {
    'use strict';

    var STYLE_ID = 'heichang-guide-style';
    var TITLE = '黑厂员工图鉴';

    function ensureStyle() {
        if (document.getElementById(STYLE_ID)) return;
        var css = ''
            + '.hc-guide-dialog{' 
            + 'position:fixed;inset:0;margin:auto;padding:0;border:0;width:min(94vw,820px);'
            + 'max-height:90vh;max-height:90dvh;background:#14161a;color:#f2f0e6;'
            + 'font-family:system-ui,-apple-system,"Segoe UI","Microsoft YaHei",sans-serif;'
            + 'border:2px solid #f2c200;box-shadow:0 0 0 3px #0b0c0e,0 18px 50px rgba(0,0,0,.75);'
            + 'overflow:hidden;box-sizing:border-box;'
            + '}'
            + '.hc-guide-dialog::backdrop{background:rgba(4,5,7,.82);}'
            + '.hc-guide-dialog *{box-sizing:border-box;}'
            + '.hc-guide-shell{display:flex;flex-direction:column;max-height:inherit;height:100%;'
            + 'background:repeating-linear-gradient(-45deg,#17191e 0 14px,#14161a 14px 28px);}'
            + '.hc-guide-head{flex:0 0 auto;display:flex;align-items:center;gap:12px;'
            + 'padding:14px 16px;background:linear-gradient(180deg,#1d2026,#121418);'
            + 'border-bottom:2px solid #f2c200;position:relative;}'
            + '.hc-guide-head::before{content:"";position:absolute;left:0;top:0;bottom:0;width:6px;'
            + 'background:repeating-linear-gradient(45deg,#f2c200 0 6px,#14161a 6px 12px);}'
            + '.hc-guide-titles{flex:1 1 auto;min-width:0;padding-left:8px;}'
            + '.hc-guide-title{margin:0;font-size:clamp(18px,4.2vw,26px);line-height:1.2;letter-spacing:.08em;'
            + 'color:#f2c200;font-weight:800;word-break:break-word;}'
            + '.hc-guide-sub{margin:4px 0 0;font-size:13px;line-height:1.3;color:#aeb6c2;letter-spacing:.06em;}'
            + '.hc-guide-level{flex:0 0 auto;padding:5px 10px;border:1px solid #f2c200;color:#14161a;'
            + 'background:#f2c200;font-size:13px;font-weight:700;white-space:nowrap;letter-spacing:.04em;}'
            + '.hc-guide-close{flex:0 0 auto;width:38px;height:38px;padding:0;cursor:pointer;'
            + 'background:#23262d;color:#f2f0e6;border:1px solid #59606c;font-size:22px;line-height:1;'
            + 'font-weight:700;display:flex;align-items:center;justify-content:center;}'
            + '.hc-guide-close:hover,.hc-guide-close:focus-visible{background:#f2c200;color:#14161a;'
            + 'border-color:#f2c200;outline:2px solid #f2f0e6;outline-offset:2px;}'
            + '.hc-guide-body{flex:1 1 auto;min-height:0;overflow-y:auto;overflow-x:hidden;'
            + 'padding:12px;display:flex;flex-direction:column;gap:10px;overscroll-behavior:contain;'
            + '-webkit-overflow-scrolling:touch;}'
            + '.hc-guide-row{flex-shrink:0;display:flex;align-items:center;gap:12px;padding:10px 12px;'
            + 'background:#1b1e24;border:1px solid #2e333c;border-left:4px solid #f2c200;'
            + 'box-shadow:inset 0 0 0 1px #101216;}'
            + '.hc-guide-stage-box{flex:0 0 auto;width:84px;height:84px;display:flex;align-items:center;'
            + 'justify-content:center;overflow:hidden;background:'
            + 'repeating-conic-gradient(#232730 0 25%,#1a1d23 0 50%) 0 0/16px 16px;'
            + 'border:1px solid #3a404b;}'
            + '.hc-guide-stage-box > *{max-width:100%;max-height:100%;}'
            + '.hc-guide-stage-box canvas{display:block;max-width:100%;max-height:100%;object-fit:contain;}'
            + '.hc-guide-info{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:5px;}'
            + '.hc-guide-name{font-size:16px;line-height:1.3;font-weight:700;color:#f2f0e6;'
            + 'word-break:break-word;overflow-wrap:anywhere;}'
            + '.hc-guide-description{font-size:14px;color:#ffda86;line-height:1.5;overflow-wrap:anywhere;}'
            + '.hc-guide-meta{display:flex;flex-wrap:wrap;gap:4px 10px;font-size:13px;line-height:1.45;'
            + 'word-break:break-word;overflow-wrap:anywhere;}'
            + '.hc-guide-key{color:#8f98a6;margin-right:4px;}'
            + '.hc-guide-first{color:#f2c200;font-weight:700;}'
            + '.hc-guide-loot{color:#d8dce3;min-width:0;}'
            + '@media (max-width:420px){'
            + '.hc-guide-head{gap:8px;padding:10px;}'
            + '.hc-guide-level{font-size:12px;padding:4px 7px;}'
            + '.hc-guide-close{width:34px;height:34px;font-size:20px;}'
            + '.hc-guide-body{padding:8px;gap:8px;}'
            + '.hc-guide-row{gap:10px;padding:8px;}'
            + '.hc-guide-stage-box{width:64px;height:64px;}'
            + '.hc-guide-name{font-size:15px;}'
            + '.hc-guide-meta{font-size:12px;}'
            + '}';
        var style = document.createElement('style');
        style.id = STYLE_ID;
        style.textContent = css;
        (document.head || document.documentElement).appendChild(style);
    }

    function text(value, fallback) {
        if (value === null || value === undefined || value === '') return fallback;
        return String(value);
    }

    function buildRow(item) {
        item = item || {};
        var row = document.createElement('div');
        row.className = 'hc-guide-row';

        var stageBox = document.createElement('div');
        stageBox.className = 'hc-guide-stage-box';
        if (item.canvas && item.canvas.nodeType === 1) {
            stageBox.appendChild(item.canvas); // 直接挂载已有动态画布，不重建
        }

        var info = document.createElement('div');
        info.className = 'hc-guide-info';

        var name = document.createElement('div');
        name.className = 'hc-guide-name';
        name.textContent = text(item.name, '未知员工');

        var meta = document.createElement('div');
        meta.className = 'hc-guide-meta';

        var first = document.createElement('span');
        first.className = 'hc-guide-first';
        var firstKey = document.createElement('span');
        firstKey.className = 'hc-guide-key';
        firstKey.textContent = '首次出现';
        first.appendChild(firstKey);
        first.appendChild(document.createTextNode('第 ' + text(item.stage, '?') + ' 关'));

        var loot = document.createElement('span');
        loot.className = 'hc-guide-loot';
        var lootKey = document.createElement('span');
        lootKey.className = 'hc-guide-key';
        lootKey.textContent = '掉落';
        loot.appendChild(lootKey);
        loot.appendChild(document.createTextNode(text(item.loot, '无记录')));

        meta.appendChild(first);
        meta.appendChild(loot);
        info.appendChild(name);
        if (item.description) {
            var description = document.createElement('div');
            description.className = 'hc-guide-description';
            description.textContent = item.description;
            info.appendChild(description);
        }
        info.appendChild(meta);

        row.appendChild(stageBox);
        row.appendChild(info);
        return row;
    }

    function openGuide(roster, level) {
        ensureStyle();

        var previous = document.getElementById('hc-guide-dialog');
        if (previous && previous.parentNode) previous.parentNode.removeChild(previous);

        var dialog = document.createElement('dialog');
        dialog.id = 'hc-guide-dialog';
        dialog.className = 'hc-guide-dialog';
        dialog.setAttribute('aria-label', TITLE);

        var shell = document.createElement('div');
        shell.className = 'hc-guide-shell';

        var head = document.createElement('div');
        head.className = 'hc-guide-head';

        var titles = document.createElement('div');
        titles.className = 'hc-guide-titles';
        var title = document.createElement('h2');
        title.className = 'hc-guide-title';
        title.textContent = TITLE;
        var sub = document.createElement('p');
        sub.className = 'hc-guide-sub';
        sub.textContent = '按首次登场顺序 · 共 ' + (roster ? roster.length : 0) + ' 名';
        titles.appendChild(title);
        titles.appendChild(sub);

        var levelTag = document.createElement('span');
        levelTag.className = 'hc-guide-level';
        levelTag.textContent = '本关 ' + text(level, '?');

        var closeBtn = document.createElement('button');
        closeBtn.type = 'button';
        closeBtn.className = 'hc-guide-close';
        closeBtn.setAttribute('aria-label', '关闭图鉴');
        closeBtn.textContent = '×';

        head.appendChild(titles);
        head.appendChild(levelTag);
        head.appendChild(closeBtn);

        var body = document.createElement('div');
        body.className = 'hc-guide-body';
        var list = Array.isArray(roster) ? roster : [];
        for (var i = 0; i < list.length; i++) body.appendChild(buildRow(list[i]));

        shell.appendChild(head);
        shell.appendChild(body);
        dialog.appendChild(shell);

        // 阻止指针与键盘事件冒泡到外部（按钮点击仍正常触发）
        var stop = function (e) { e.stopPropagation(); };
        var pointerEvents = ['pointerdown', 'pointerup', 'pointermove', 'mousedown', 'mouseup',
            'click', 'dblclick', 'touchstart', 'touchend', 'touchmove', 'wheel', 'contextmenu'];
        for (var p = 0; p < pointerEvents.length; p++) dialog.addEventListener(pointerEvents[p], stop);
        dialog.addEventListener('keydown', stop);
        dialog.addEventListener('keyup', stop);
        dialog.addEventListener('keypress', stop);

        var closed = false;
        function cleanup() {
            if (closed) return;
            closed = true;
            document.removeEventListener('keydown', onKey, true);
            if (dialog.parentNode) dialog.parentNode.removeChild(dialog);
        }
        function onKey(e) {
            e.stopPropagation();
            if (e.key === 'Escape' || e.key === 'Esc' || e.keyCode === 27) {
                e.preventDefault();
                if (dialog.open) dialog.close(); else cleanup();
            }
        }
        dialog.addEventListener('close', cleanup);
        closeBtn.addEventListener('click', function () {
            if (dialog.open) dialog.close(); else cleanup();
        });
        dialog.addEventListener('cancel', function (e) {
            e.preventDefault();
            e.stopPropagation();
            if (dialog.open) dialog.close(); else cleanup();
        });

        document.body.appendChild(dialog);
        if (typeof dialog.showModal === 'function') dialog.showModal();
        else dialog.setAttribute('open', '');
        document.addEventListener('keydown', onKey, true);
        try { closeBtn.focus(); } catch (err) {}

        return dialog;
    }

    window.openGuide = openGuide;
})();
