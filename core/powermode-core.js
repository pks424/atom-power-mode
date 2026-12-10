// Atom "activate-power-mode" port for VSCode workbench.
// Injected by the atom-power-mode extension. Config comes from window.__APM_CONFIG.
// 기본은 모든 곳이 무지개, colorMode=syntax 면 코드 편집기만 친 글자의 문법 색으로 튄다.
// window.__APM_HOST === 'claude' 이면 Claude Code 웹뷰(입력창·세션 검색)용으로 동작한다.
(function () {
    'use strict';
    if (window.__atomPowerMode) return;
    window.__atomPowerMode = true;

    var userCfg = window.__APM_CONFIG || {};
    var cfg = {
        particleCount: num(userCfg.particleCount, 12),
        particleSize: num(userCfg.particleSize, 3.5),
        gravity: num(userCfg.gravity, 0.12),
        maxParticles: num(userCfg.maxParticles, 500),
        colorMode: userCfg.colorMode === 'syntax' ? 'syntax' : 'rainbow',
        keyEffects: bool(userCfg.keyEffects, true),
        particleShape: /^(square|star|heart|char|image)$/.test(userCfg.particleShape) ? userCfg.particleShape : 'square',
        shake: {
            enabled: bool(userCfg.shake && userCfg.shake.enabled, true),
            intensity: num(userCfg.shake && userCfg.shake.intensity, 3),
            duration: num(userCfg.shake && userCfg.shake.duration, 90)
        },
        combo: {
            enabled: bool(userCfg.combo && userCfg.combo.enabled, true),
            timeout: num(userCfg.combo && userCfg.combo.timeout, 10),
            activationThreshold: num(userCfg.combo && userCfg.combo.activationThreshold, 0),
            exclamations: bool(userCfg.combo && userCfg.combo.exclamations, true),
            exclamationLanguage: userCfg.combo && userCfg.combo.exclamationLanguage,
            exclamationStyle: userCfg.combo && userCfg.combo.exclamationStyle,
            milestoneEffect: /^(full|subtle|off)$/.test(userCfg.combo && userCfg.combo.milestoneEffect) ? userCfg.combo.milestoneEffect : 'subtle'
        }
    };
    function num(v, d) { return typeof v === 'number' && isFinite(v) ? v : d; }
    function bool(v, d) { return typeof v === 'boolean' ? v : d; }

    var ALPHA_DECAY = 0.94;

    // ---------- particles ----------
    var canvas = null, ctx = null, rafId = null;
    var particles = [];

    function ensureCanvas() {
        if (canvas) return;
        canvas = document.createElement('canvas');
        canvas.id = 'atom-power-mode-canvas';
        canvas.style.cssText =
            'position:fixed;top:0;left:0;width:100vw;height:100vh;' +
            'pointer-events:none;z-index:2147483646;';
        document.body.appendChild(canvas);
        ctx = canvas.getContext('2d');
        resize();
        window.addEventListener('resize', resize);
    }

    function resize() {
        if (!canvas) return;
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
    }

    // particleShape=image: 사용자가 고른 그림들(확장이 data URL 배열로 넘겨줌, 예전 형식인 문자열 하나도 받음).
    // 파티클마다 다 읽힌 그림 중 하나를 무작위로 고르고, 하나도 못 읽으면 사각형으로 튄다
    var particleImgs = [];
    if (cfg.particleShape === 'image') {
        [].concat(userCfg.particleImage || []).forEach(function (src) {
            if (typeof src !== 'string' || !src) return;
            var img = new Image();
            img.src = src;
            particleImgs.push(img);
        });
    }
    function randomImg() {
        var ready = particleImgs.filter(function (img) { return img.complete && img.naturalWidth; });
        return ready.length ? ready[Math.floor(Math.random() * ready.length)] : null;
    }

    // 파티클 모양: square 는 사각형, image 는 그림, 나머지는 글자(★·♥·친 글자)로 그린다
    function glyphFor(ch) {
        if (cfg.particleShape === 'image') return randomImg() ? 'IMG' : null;
        if (cfg.particleShape === 'star') return '★';
        if (cfg.particleShape === 'heart') return '♥';
        if (cfg.particleShape === 'char' && ch && ch.trim()) return ch;
        return null; // 사각형
    }

    // color: 색 문자열 또는 파티클마다 색을 돌려주는 함수, ch: 친 글자(없으면 null)
    // mode: 'firework'(Enter, 위로 크게 터짐) · 'implode'(Backspace, 캐럿으로 빨려 듦) · 없으면 보통
    function spawn(x, y, color, ch, mode) {
        var glyph = glyphFor(ch);
        var isImg = glyph === 'IMG';
        var base = cfg.particleCount * (mode === 'firework' ? 3 : 1);
        // 그림은 크고 눈에 띄어서 여러 장이면 겹쳐 어지럽다: 키 하나에 1장, Enter 폭죽만 3장
        var count = isImg ? (mode === 'firework' ? 3 : 1)
            : Math.max(1, Math.round(base * (0.5 + Math.random())));
        for (var i = 0; i < count; i++) {
            if (particles.length >= cfg.maxParticles) particles.shift();
            var p = {
                x: x, y: y,
                vx: (Math.random() < 0.5 ? -1 : 1) * (0.6 + Math.random() * 2.2),
                vy: -(1.2 + Math.random() * 2.6),
                size: cfg.particleSize * (0.6 + Math.random() * 0.8),
                alpha: 1,
                glyph: glyph,
                rot: (Math.random() - 0.5) * 0.6,
                spin: (Math.random() - 0.5) * 0.12,
                color: typeof color === 'function' ? color() : color
            };
            if (mode === 'firework') {
                p.vx = (Math.random() - 0.5) * 8;
                p.vy = -(4 + Math.random() * 5);
            } else if (mode === 'implode') {
                // 캐럿 둘레 원 위에서 출발해 18프레임 만에 캐럿에 닿는다(중력 없음)
                var a = Math.random() * Math.PI * 2, r = 40 + Math.random() * 40;
                p.x = x + Math.cos(a) * r;
                p.y = y + Math.sin(a) * r;
                p.vx = (x - p.x) / 18;
                p.vy = (y - p.y) / 18;
                p.noGravity = true;
            }
            if (isImg) {
                p.img = randomImg();
                // 얼굴을 알아볼 수 있게 옆으로 덜 튀고 거의 돌지 않는다
                if (mode !== 'implode') p.vx *= 0.5; // 빨려 들기는 캐럿에 정확히 모여야 해서 그대로
                p.rot *= 0.5;
                p.spin *= 0.25;
            }
            particles.push(p);
        }
        if (!rafId) rafId = requestAnimationFrame(tick);
    }

    function tick() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        for (var i = particles.length - 1; i >= 0; i--) {
            var p = particles[i];
            if (!p.noGravity) p.vy += cfg.gravity;
            p.x += p.vx;
            p.y += p.vy;
            p.alpha *= ALPHA_DECAY;
            if (p.alpha < 0.04 || p.y > canvas.height) {
                particles.splice(i, 1);
                continue;
            }
            ctx.globalAlpha = p.alpha;
            ctx.fillStyle = p.color;
            if (p.glyph === 'IMG') {
                // 긴 변을 파티클 크기의 8배에 맞추고 비율은 유지, 빙글빙글 돈다
                var img = p.img, w = p.size * 8, k = w / Math.max(img.naturalWidth, img.naturalHeight);
                p.rot += p.spin;
                ctx.save();
                ctx.translate(p.x, p.y);
                ctx.rotate(p.rot);
                ctx.drawImage(img, -img.naturalWidth * k / 2, -img.naturalHeight * k / 2,
                    img.naturalWidth * k, img.naturalHeight * k);
                ctx.restore();
            } else if (p.glyph) {
                ctx.font = 'bold ' + Math.round(p.size * 4) + 'px "Segoe UI Symbol","Malgun Gothic",sans-serif';
                ctx.fillText(p.glyph, p.x, p.y);
            } else {
                ctx.fillRect(Math.round(p.x - p.size / 2), Math.round(p.y - p.size / 2), p.size, p.size);
            }
        }
        ctx.globalAlpha = 1;
        rafId = particles.length ? requestAnimationFrame(tick) : null;
    }

    // ---------- screen shake ----------
    var shakeTimer = null;
    function shake(editorNode) {
        if (!cfg.shake.enabled || cfg.shake.intensity <= 0) return;
        var target = host.shakeTarget(editorNode);
        var start = performance.now();
        if (shakeTimer) cancelAnimationFrame(shakeTimer);
        (function step(now) {
            if (now - start >= cfg.shake.duration) {
                target.style.transform = '';
                shakeTimer = null;
                return;
            }
            var dx = (Math.random() - 0.5) * 2 * cfg.shake.intensity;
            var dy = (Math.random() - 0.5) * 2 * cfg.shake.intensity;
            target.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
            shakeTimer = requestAnimationFrame(step);
        })(start);
    }

    // ---------- combo (Atom combo mode 스타일) ----------
    var combo = 0;
    var comboResetTimer = null;
    var comboWrap = null, comboNumEl = null, comboBarEl = null;
    // 콤보 감탄사: 말투(combo.exclamationStyle) × 언어(combo.exclamationLanguage) 로 고르고, mixed 는 그 말투의 네 언어를 섞는다
    // 문구 목록은 core/exclamations.json 에 있고 확장이 window.__APM_EXCLAMATIONS 로 넘겨준다(고르기 명령과 같은 목록)
    var EXCLAMATION_SETS = window.__APM_EXCLAMATIONS || { hype: { en: ['Super!'] } };
    var STYLE_SET = EXCLAMATION_SETS[cfg.combo.exclamationStyle] || EXCLAMATION_SETS.hype;
    var EXCLAMATIONS = cfg.combo.exclamationLanguage === 'mixed'
        ? [].concat(STYLE_SET.en, STYLE_SET.ko, STYLE_SET.ja, STYLE_SET.zh)
        : (STYLE_SET[cfg.combo.exclamationLanguage] || STYLE_SET.en);

    function comboColor() {
        // 콤보가 쌓일수록 파랑(200) → 빨강(0)으로 달아오름
        var hue = Math.max(0, 200 - combo * 2);
        return 'hsl(' + hue + ',85%,60%)';
    }

    function ensureComboEl(editorNode) {
        var group = host.comboParent(editorNode);
        if (!comboWrap) {
            comboWrap = document.createElement('div');
            comboWrap.id = 'atom-power-mode-combo';
            comboWrap.style.cssText =
                'position:absolute;top:44px;right:24px;z-index:2147483647;' +
                'pointer-events:none;text-align:right;user-select:none;' +
                'font-family:Consolas,\'Segoe UI\',monospace;';
            var label = document.createElement('div');
            label.textContent = 'COMBO';
            label.style.cssText = 'font-size:11px;letter-spacing:4px;opacity:.65;color:#fff;';
            comboNumEl = document.createElement('div');
            comboNumEl.style.cssText = 'font-size:52px;font-weight:900;line-height:1;';
            var barWrap = document.createElement('div');
            barWrap.style.cssText = 'width:110px;height:3px;margin-top:6px;margin-left:auto;' +
                'background:rgba(255,255,255,.15);border-radius:2px;overflow:hidden;';
            comboBarEl = document.createElement('div');
            comboBarEl.style.cssText = 'height:100%;width:100%;';
            barWrap.appendChild(comboBarEl);
            comboWrap.appendChild(label);
            comboWrap.appendChild(comboNumEl);
            comboWrap.appendChild(barWrap);
        }
        if (comboWrap.parentNode !== group) group.appendChild(comboWrap);
        comboWrap.style.position = group === document.body ? 'fixed' : 'absolute';
    }

    function bumpCombo(editorNode, rect) {
        combo++;
        if (cfg.combo.timeout > 0) {
            clearTimeout(comboResetTimer);
            comboResetTimer = setTimeout(resetCombo, cfg.combo.timeout * 1000);
        }
        if (!cfg.combo.enabled) return;
        ensureComboEl(editorNode);
        var color = comboColor();
        comboWrap.style.display = '';
        comboNumEl.textContent = combo;
        comboNumEl.style.color = color;
        comboNumEl.style.textShadow = '0 0 12px ' + color;
        comboNumEl.animate(
            [{ transform: 'scale(1.35)' }, { transform: 'scale(1)' }],
            { duration: 110, easing: 'ease-out' });
        if (comboBarEl) {
            comboBarEl.style.background = color;
            if (cfg.combo.timeout > 0) {
                comboBarEl.animate(
                    [{ width: '100%' }, { width: '0%' }],
                    { duration: cfg.combo.timeout * 1000, fill: 'forwards' });
            }
        }
        if (cfg.combo.milestoneEffect !== 'off' && isMilestone(combo)) {
            // 고비에서는 작은 감탄사 대신 고비 연출: full 은 화면 가운데 크게, subtle 은 콤보 숫자 아래 작게
            if (cfg.combo.milestoneEffect === 'full') milestone(color); else milestoneSubtle(color);
        } else if (cfg.combo.exclamations && combo % 10 === 0 && rect) {
            exclaim(rect, color);
        }
    }

    // ---------- 콤보 고비 연출: 50·100·200·500·1000, 그 뒤로 1000 단위 ----------
    function isMilestone(n) {
        return n === 50 || n === 100 || n === 200 || n === 500 || (n >= 1000 && n % 1000 === 0);
    }

    function milestone(color) {
        // 화면 테두리 번쩍
        var flash = document.createElement('div');
        flash.style.cssText = 'position:fixed;inset:0;z-index:2147483646;pointer-events:none;' +
            'box-shadow:inset 0 0 60px 12px ' + color + ';';
        document.body.appendChild(flash);
        flash.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 700, easing: 'ease-out' })
            .onfinish = function () { flash.remove(); };
        // 화면 가운데 큰 글씨: "100 COMBO!" + 감탄사
        var big = document.createElement('div');
        big.style.cssText = 'position:fixed;left:50%;top:40%;z-index:2147483647;pointer-events:none;' +
            'text-align:center;font-weight:900;font-style:italic;white-space:nowrap;' +
            'font-family:Consolas,"Segoe UI","Malgun Gothic","Yu Gothic","Microsoft YaHei",monospace;' +
            'color:' + color + ';text-shadow:0 0 18px ' + color + ',0 0 4px #000;';
        var num = document.createElement('div');
        num.style.fontSize = '64px';
        num.textContent = combo + ' COMBO!';
        var word = document.createElement('div');
        word.style.fontSize = '32px';
        word.textContent = cfg.combo.exclamations ? EXCLAMATIONS[Math.floor(Math.random() * EXCLAMATIONS.length)] : '';
        big.appendChild(num);
        big.appendChild(word);
        document.body.appendChild(big);
        big.animate(
            [
                { transform: 'translate(-50%,-50%) scale(0.3)', opacity: 0 },
                { transform: 'translate(-50%,-50%) scale(1.15)', opacity: 1, offset: 0.2 },
                { transform: 'translate(-50%,-50%) scale(1)', opacity: 1, offset: 0.7 },
                { transform: 'translate(-50%,-60%) scale(1.05)', opacity: 0 }
            ],
            { duration: 1400, easing: 'ease-out' }
        ).onfinish = function () { big.remove(); };
    }

    // 작은 고비 연출: 번쩍임 없이 콤보 숫자 바로 아래에 "N COMBO!"와 감탄사를 0.8초 띄워 코드를 가리지 않는다
    function milestoneSubtle(color) {
        var r = comboWrap.getBoundingClientRect();
        var el = document.createElement('div');
        el.style.cssText = 'position:fixed;top:' + (r.bottom + 8) + 'px;right:' + (window.innerWidth - r.right) + 'px;' +
            'z-index:2147483647;pointer-events:none;text-align:right;font-weight:900;font-style:italic;white-space:nowrap;' +
            'font-family:Consolas,"Segoe UI","Malgun Gothic","Yu Gothic","Microsoft YaHei",monospace;' +
            'color:' + color + ';text-shadow:0 0 8px ' + color + ';';
        var num = document.createElement('div');
        num.style.fontSize = '24px';
        num.textContent = combo + ' COMBO!';
        var word = document.createElement('div');
        word.style.fontSize = '14px';
        word.textContent = cfg.combo.exclamations ? EXCLAMATIONS[Math.floor(Math.random() * EXCLAMATIONS.length)] : '';
        el.appendChild(num);
        el.appendChild(word);
        document.body.appendChild(el);
        el.animate(
            [
                { transform: 'translateX(20px)', opacity: 0 },
                { transform: 'translateX(0)', opacity: 1, offset: 0.2 },
                { transform: 'translateX(0)', opacity: 1, offset: 0.75 },
                { transform: 'translateY(-10px)', opacity: 0 }
            ],
            { duration: 800, easing: 'ease-out' }
        ).onfinish = function () { el.remove(); };
    }

    function resetCombo() {
        combo = 0;
        if (comboWrap) comboWrap.style.display = 'none';
    }

    function exclaim(rect, color) {
        var word = EXCLAMATIONS[Math.floor(Math.random() * EXCLAMATIONS.length)];
        var el = document.createElement('div');
        el.textContent = word;
        el.style.cssText =
            'position:fixed;left:' + (rect.left + 12) + 'px;top:' + (rect.top - 8) + 'px;' +
            'z-index:2147483647;pointer-events:none;font-weight:900;font-size:20px;' +
            'font-family:Consolas,\'Segoe UI\',\'Malgun Gothic\',\'Yu Gothic\',\'Microsoft YaHei\',monospace;font-style:italic;' +
            'color:' + color + ';text-shadow:0 0 8px ' + color + ';';
        document.body.appendChild(el);
        el.animate(
            [
                { transform: 'translateY(0) rotate(-4deg)', opacity: 1 },
                { transform: 'translateY(-70px) rotate(4deg)', opacity: 0 }
            ],
            { duration: 900, easing: 'ease-out' }
        ).onfinish = function () { el.remove(); };
    }

    // ---------- input hook ----------
    function colorAt(rect) {
        var el = document.elementFromPoint(
            Math.max(rect.left - 4, 0),
            rect.top + rect.height / 2
        );
        if (el && el.closest('.view-line')) {
            var c = getComputedStyle(el).color;
            if (c && c !== 'rgba(0, 0, 0, 0)') return c;
        }
        return 'hsl(' + Math.floor(Math.random() * 360) + ',80%,65%)';
    }

    function cursorRect(editorNode) {
        var cur = editorNode.querySelector('.cursors-layer .cursor');
        if (!cur) return null;
        var rect = cur.getBoundingClientRect();
        if (!rect.width && !rect.height) return null;
        return rect;
    }

    // ---------- 무지개 색 ----------
    var rainbowHue = 0;
    // 한 번 튈 때 파티클마다 색상환 전체(360도)에서 색을 고른다. 시작점은 누를 때마다 조금씩 돌린다
    function nextRainbow() {
        rainbowHue = (rainbowHue + 17) % 360;
        var base = rainbowHue;
        return function () { return 'hsl(' + Math.floor(base + Math.random() * 360) % 360 + ',90%,62%)'; };
    }

    // ---------- 일반 입력칸(input / textarea / contenteditable) 캐럿 좌표 ----------
    // 입력 요소 왼쪽 위 첫 줄 위치(캐럿을 못 구할 때 대신 씀)
    function boxRect(node) {
        var e = node.getBoundingClientRect(), cs = getComputedStyle(node);
        return {
            left: e.left + (parseFloat(cs.paddingLeft) || 0),
            top: e.top + (parseFloat(cs.paddingTop) || 0),
            width: 0,
            height: parseFloat(cs.lineHeight) || (parseFloat(cs.fontSize) || 13) * 1.4
        };
    }

    // input / textarea: 캐럿 앞 글자 폭을 같은 글꼴로 재서 좌표를 구한다.
    // textarea 는 줄바꿈 문자 기준 줄 수로 높이를 잡는다(자동 줄바꿈은 반영 못 함). 결과는 입력칸 안으로 자른다.
    var measureCtx = null;
    function textCaretRect(node) {
        var r = boxRect(node), e = node.getBoundingClientRect(), cs = getComputedStyle(node);
        var pos = node.selectionEnd;
        if (typeof pos !== 'number') return r;
        if (!measureCtx) measureCtx = document.createElement('canvas').getContext('2d');
        measureCtx.font = cs.font;
        var lines = node.value.slice(0, pos).split('\n');
        var x = r.left + measureCtx.measureText(lines[lines.length - 1]).width - node.scrollLeft;
        r.left = Math.min(Math.max(x, e.left), e.right);
        if (node.tagName === 'INPUT') {
            r.top = e.top + (e.height - r.height) / 2;
        } else {
            r.top = Math.min(Math.max(r.top + (lines.length - 1) * r.height - node.scrollTop, e.top), e.bottom - r.height);
        }
        return r;
    }

    function editableCaretRect(node) {
        var sel = window.getSelection();
        if (sel && sel.rangeCount && node.contains(sel.focusNode)) {
            var r = sel.getRangeAt(0).cloneRange();
            r.collapse(false);
            var rects = r.getClientRects();
            var rect = rects.length ? rects[rects.length - 1] : r.getBoundingClientRect();
            if (rect && (rect.width || rect.height)) return rect;
            // 줄 끝·빈 텍스트 등에서 접힌 범위가 0 크기면 바로 앞 글자의 오른쪽 끝을 쓴다
            var c = r.startContainer, o = r.startOffset;
            // 캐럿이 요소 경계(텍스트 노드 바로 뒤)에 있으면 그 텍스트 노드의 끝으로 바꿔 잰다
            if (c.nodeType === 1 && o > 0 && c.childNodes[o - 1] && c.childNodes[o - 1].nodeType === 3) {
                c = c.childNodes[o - 1];
                o = c.length;
            }
            if (c.nodeType === 3 && o > 0) {
                r.setStart(c, o - 1);
                var b = r.getBoundingClientRect();
                if (b.height) return { left: b.right, top: b.top, width: 0, height: b.height };
            }
        }
        return boxRect(node);
    }

    // ---------- 입력 대상별 동작 ----------
    var isClaude = window.__APM_HOST === 'claude';

    // 코드 편집기(monaco): 무지개(colorMode=syntax 면 문법 색)
    var editorHost = {
        match: function (t) {
            if (isClaude || !t.classList) return null;
            if (!(t.classList.contains('inputarea') || t.classList.contains('native-edit-context'))) return null;
            return t.closest('.monaco-editor');
        },
        caret: cursorRect,
        color: function (rect) { return cfg.colorMode === 'rainbow' ? nextRainbow() : colorAt(rect); },
        shakeTarget: function (n) { return n.closest('.editor-group-container') || n; },
        comboParent: function (n) { return n.closest('.editor-group-container') || document.body; }
    };

    // 일반 입력칸: Claude 입력창·세션 검색, 명령 팔레트·검색·찾기 등. 문법 색이 없어 무지개.
    // 체크박스 같은 다른 input 과 monaco 내부 입력 요소는 제외
    var inputHost = {
        match: function (t) {
            if (t.classList && (t.classList.contains('inputarea') || t.classList.contains('native-edit-context'))) return null;
            if (t.isContentEditable || t.tagName === 'TEXTAREA') return t;
            if (t.tagName === 'INPUT' && /^(text|search|)$/.test(t.type || '')) return t;
            return null;
        },
        caret: function (n) { return n.isContentEditable ? editableCaretRect(n) : textCaretRect(n); },
        color: function () { return nextRainbow(); },
        shakeTarget: function (n) {
            return n.closest(isClaude ? '[class*="inputContainer"]' : '.monaco-inputbox, .quick-input-box') || n.parentElement || n;
        },
        comboParent: function () { return document.body; }
    };

    var host = editorHost; // 지금 입력 중인 대상의 동작(shake·combo 가 참조)

    function burst(editorNode, ch, mode) {
        var rect = host.caret(editorNode);
        if (!rect) return;
        ensureCanvas();
        spawn(rect.left + rect.width / 2, rect.top + rect.height * 0.7, host.color(rect), ch, mode);
    }

    // Ctrl+S: 편집기 가운데에 "SAVED!" 도장. 저장 자체는 막지 않는다(preventDefault 없음)
    function stamp(editorNode) {
        var box = (editorNode.closest('.editor-group-container') || editorNode).getBoundingClientRect();
        var el = document.createElement('div');
        el.textContent = 'SAVED!';
        el.style.cssText = 'position:fixed;left:' + (box.left + box.width / 2) + 'px;top:' + (box.top + box.height / 2) + 'px;' +
            'z-index:2147483647;pointer-events:none;font:900 48px Consolas,"Segoe UI",monospace;letter-spacing:4px;' +
            'color:#ff4d4d;border:5px solid #ff4d4d;border-radius:10px;padding:4px 18px;' +
            'text-shadow:0 0 10px #ff4d4d;box-shadow:0 0 14px #ff4d4d;';
        document.body.appendChild(el);
        el.animate(
            [
                { transform: 'translate(-50%,-50%) rotate(-12deg) scale(3)', opacity: 0 },
                { transform: 'translate(-50%,-50%) rotate(-12deg) scale(0.95)', opacity: 1, offset: 0.15 },
                { transform: 'translate(-50%,-50%) rotate(-12deg) scale(1)', opacity: 1, offset: 0.75 },
                { transform: 'translate(-50%,-50%) rotate(-12deg) scale(1)', opacity: 0 }
            ],
            { duration: 1100, easing: 'ease-out' }
        ).onfinish = function () { el.remove(); };
        shake(editorNode);
    }

    // 한글 등 IME 입력은 keydown 에 글자가 없으니(Process) 조합 중인 마지막 글자를 기억해 둔다
    var lastComposed = null;
    function rememberComposed(e) { if (e.data) lastComposed = e.data.slice(-1); }
    document.addEventListener('compositionupdate', rememberComposed, true);
    document.addEventListener('compositionend', rememberComposed, true);

    document.addEventListener('keydown', function (e) {
        var t = e.target;
        if (!t) return;
        var h = editorHost, editorNode = h.match(t);
        if (!editorNode) { h = inputHost; editorNode = h.match(t); }
        if (!editorNode) return;
        if (cfg.keyEffects && (e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && (e.key === 's' || e.key === 'S') && h === editorHost) {
            host = h;
            stamp(editorNode);
            return;
        }
        if (e.ctrlKey || e.metaKey || e.altKey) return; // 단축키 제외
        if (e.key.length !== 1 && e.key !== 'Enter' && e.key !== 'Backspace'
            && e.key !== 'Delete' && e.key !== 'Tab' && e.key !== 'Process') return; // Process = IME(한글)
        var ch = e.key.length === 1 ? e.key : null;
        var mode = !cfg.keyEffects ? null : e.key === 'Enter' ? 'firework' : e.key === 'Backspace' ? 'implode' : null;
        // 커서가 이동한 뒤 좌표를 잡도록 다음 프레임에 처리
        requestAnimationFrame(function () {
            try {
                if (e.key === 'Process') ch = lastComposed;
                host = h;
                var rect = host.caret(editorNode);
                bumpCombo(editorNode, rect);
                if (combo >= cfg.combo.activationThreshold) {
                    burst(editorNode, ch, mode);
                    shake(editorNode);
                }
            } catch (err) { /* ignore */ }
        });
    }, true);
})();
