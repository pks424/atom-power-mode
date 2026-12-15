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
        // char(친 글자)는 1.11.0 에서 floatchar 로 바뀌었다: 예전 설정은 floatchar 로 이어 받는다
        particleShape: userCfg.particleShape === 'char' ? 'floatchar'
            : /^(square|star|heart|image|sakura|daisy|snow|firefly|meteor|floatchar|fireworks|bubble|dandelion)$/.test(userCfg.particleShape) ? userCfg.particleShape : 'square',
        shake: {
            enabled: bool(userCfg.shake && userCfg.shake.enabled, true),
            intensity: num(userCfg.shake && userCfg.shake.intensity, 3),
            duration: num(userCfg.shake && userCfg.shake.duration, 90),
            minCombo: num(userCfg.shake && userCfg.shake.minCombo, 30)
        },
        combo: {
            enabled: bool(userCfg.combo && userCfg.combo.enabled, true),
            timeout: num(userCfg.combo && userCfg.combo.timeout, 10),
            activationThreshold: num(userCfg.combo && userCfg.combo.activationThreshold, 0),
            exclamations: bool(userCfg.combo && userCfg.combo.exclamations, true),
            exclamationLanguage: userCfg.combo && userCfg.combo.exclamationLanguage,
            exclamationStyle: userCfg.combo && userCfg.combo.exclamationStyle,
            milestoneEffect: /^(full|subtle|off)$/.test(userCfg.combo && userCfg.combo.milestoneEffect) ? userCfg.combo.milestoneEffect : 'subtle',
            // character 면 큰 숫자 자리에 도트 캐릭터(core/character.js)를 그리고 숫자는 발밑에 작게
            display: userCfg.combo && userCfg.combo.display === 'character' ? 'character' : 'number',
            character: /^(cat|chubbyCat|dog|perkyDog|frog|cuteFrog|soldier|penguin|bunny)$/.test(userCfg.combo && userCfg.combo.character) ? userCfg.combo.character : 'cat'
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

    // 파티클 모양: square 는 사각형, image 는 그림, 나머지는 글자(★·♥)로 그린다
    function glyphFor(ch) {
        if (cfg.particleShape === 'image') return randomImg() ? 'IMG' : null;
        if (cfg.particleShape === 'star') return '★';
        if (cfg.particleShape === 'heart') return '♥';
        return null; // 사각형
    }

    // ---------- 그림 효과(particleShape=sakura 등, 고를 수 있는 값은 EFFECTS 의 이름) ----------
    // 효과마다 고유한 색·움직임으로 캔버스에 직접 그린다(colorMode 는 안 씀).
    // make: 키 하나(big=false)·Enter(big=true)에 낼 입자들, draw: 한 프레임 움직이고 그리기.
    // 크기는 particleSize 를 배율로 쓴다(4 일 때 1배).
    function rnd(a, b) { return a + Math.random() * (b - a); }
    function fxScale() { return cfg.particleSize / 4; }

    var EFFECTS = {
        // 끝이 살짝 갈라진 분홍 벚꽃잎이 뒤집히며 팔랑팔랑 흩날림
        sakura: {
            make: function (x, y, big) {
                var out = [], n = big ? 16 : 2;
                for (var i = 0; i < n; i++) out.push({ x: x, y: y, vx: rnd(-1.6, 1.6), vy: rnd(-2.6, -1), s: rnd(6, 9),
                    rot: rnd(0, 6), vrot: rnd(-0.08, 0.08), ph: rnd(0, 6), g: 0.045, decay: 0.98 });
                return out;
            },
            draw: function (p) {
                p.ph += 0.1; p.x += Math.sin(p.ph) * 0.9; p.rot += p.vrot;
                if (p.vy > 1.1) p.vy = 1.1;
                var k = p.s;
                ctx.translate(p.x, p.y); ctx.rotate(p.rot);
                ctx.scale(0.35 + 0.65 * Math.abs(Math.sin(p.ph * 0.7)), 1); // 뒤집히는 느낌
                var g = ctx.createLinearGradient(0, 0, 0, -k);
                g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, '#ffd3e2'); g.addColorStop(1, '#ff9fc0');
                ctx.fillStyle = g;
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.bezierCurveTo(-k * 0.7, -k * 0.3, -k * 0.55, -k, -k * 0.18, -k);
                ctx.lineTo(0, -k * 0.8); // 꽃잎 끝 갈라진 홈
                ctx.lineTo(k * 0.18, -k);
                ctx.bezierCurveTo(k * 0.55, -k, k * 0.7, -k * 0.3, 0, 0);
                ctx.fill();
            }
        },
        // 하얀 꽃잎 여러 장에 노란 중심인 데이지가 톡 튀어 나와 빙글 돌며 피어남
        daisy: {
            make: function (x, y, big) {
                var out = [], n = big ? 8 : 1;
                for (var i = 0; i < n; i++) out.push({ x: x, y: y, vx: rnd(-1.6, 1.6), vy: rnd(-3.2, -1.5), s: 1, ts: rnd(9, 14),
                    np: Math.floor(rnd(16, 21)), rot: rnd(0, 6), vrot: rnd(-0.06, 0.06), g: 0.08, decay: 0.972 });
                return out;
            },
            draw: function (p) {
                if (p.s < p.ts) p.s += (p.ts - p.s) * 0.25; // 피어나며 커짐
                p.rot += p.vrot;
                ctx.translate(p.x, p.y); ctx.rotate(p.rot);
                ctx.fillStyle = '#ffffff'; ctx.strokeStyle = 'rgba(170,180,200,0.7)'; ctx.lineWidth = 0.6;
                for (var f = 0; f < p.np; f++) {
                    ctx.rotate(Math.PI * 2 / p.np);
                    ctx.beginPath(); ctx.ellipse(0, -p.s * 0.62, p.s * 0.14, p.s * 0.42, 0, 0, 7);
                    ctx.fill(); ctx.stroke();
                }
                var g = ctx.createRadialGradient(0, 0, 0, 0, 0, p.s * 0.3);
                g.addColorStop(0, '#ffc21a'); g.addColorStop(0.75, '#f5a300'); g.addColorStop(1, '#d98400');
                ctx.fillStyle = g;
                ctx.beginPath(); ctx.arc(0, 0, p.s * 0.3, 0, 7); ctx.fill();
            }
        },
        // 육각 눈송이가 살랑살랑 흔들리며 천천히 내려옴
        snow: {
            make: function (x, y, big) {
                var out = [], n = big ? 12 : 2;
                for (var i = 0; i < n; i++) out.push({ x: x + rnd(-8, 8), y: y - 4, vx: rnd(-0.6, 0.6), vy: rnd(-1.8, -0.6), s: rnd(4, 8),
                    rot: rnd(0, 1), vrot: rnd(-0.03, 0.03), ph: rnd(0, 6), g: 0.04, decay: 0.982 });
                return out;
            },
            draw: function (p) {
                p.ph += 0.06; p.x += Math.sin(p.ph) * 0.6; p.rot += p.vrot;
                if (p.vy > 0.9) p.vy = 0.9;
                ctx.translate(p.x, p.y); ctx.rotate(p.rot);
                ctx.strokeStyle = '#e8f4ff'; ctx.lineWidth = 1.3; ctx.shadowColor = '#bfe3ff'; ctx.shadowBlur = 4;
                ctx.beginPath();
                for (var b = 0; b < 6; b++) { // 가지 6개, 가지마다 잔가지 둘
                    ctx.rotate(Math.PI / 3);
                    ctx.moveTo(0, 0); ctx.lineTo(0, -p.s);
                    ctx.moveTo(0, -p.s * 0.55); ctx.lineTo(p.s * 0.25, -p.s * 0.8);
                    ctx.moveTo(0, -p.s * 0.55); ctx.lineTo(-p.s * 0.25, -p.s * 0.8);
                }
                ctx.stroke();
            }
        },
        // 연둣빛 반딧불이가 깜빡이며 이리저리 느릿느릿 날아다님
        firefly: {
            make: function (x, y, big) {
                var out = [], n = big ? 12 : 2;
                for (var i = 0; i < n; i++) out.push({ x: x + rnd(-6, 6), y: y + rnd(-6, 6), vx: rnd(-0.6, 0.6), vy: rnd(-0.8, 0.2), s: rnd(2, 3.2),
                    ph: rnd(0, 6), decay: 0.99 });
                return out;
            },
            draw: function (p) {
                p.ph += 0.15;
                p.vx += rnd(-0.08, 0.08); p.vy += rnd(-0.08, 0.07); // 이리저리 헤맴
                p.vx *= 0.97; p.vy *= 0.97;
                var on = 0.35 + 0.65 * Math.abs(Math.sin(p.ph * 0.6)), r = p.s * 4;
                ctx.globalCompositeOperation = 'lighter';
                var g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
                g.addColorStop(0, 'rgba(230,255,140,' + on + ')');
                g.addColorStop(0.3, 'rgba(170,240,60,' + on * 0.5 + ')');
                g.addColorStop(1, 'rgba(120,200,0,0)');
                ctx.fillStyle = g;
                ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 7); ctx.fill();
            }
        },
        // 친 자리 살짝 위에서 작은 별똥별이 사선으로 쪼르르 떨어짐.
        // 방향은 늘 같고, 머리 모양(별·반짝이·동그라미·하트)·색·크기·꼬리 길이가 매번 다름
        meteor: {
            make: function (x, y, big) {
                var out = [], n = big ? 3 : 1;
                for (var i = 0; i < n; i++) {
                    var a = rnd(2.25, 2.45), v = rnd(3, 4.2);
                    out.push({ x: x + rnd(18, big ? 70 : 40), y: y - rnd(25, big ? 70 : 45), vx: Math.cos(a) * v, vy: Math.sin(a) * v,
                        s: rnd(5.5, 9), decay: rnd(0.94, 0.96), tr: [], tl: Math.floor(rnd(6, 14)),
                        hd: pick(['star', 'star', 'twinkle', 'dot', 'heart']), rot: 0, spin: rnd(-0.2, 0.2),
                        crumb: Math.random() < 0.5, c: pick(['#ffe9a8', '#ffc8dd', '#bde0fe', '#cdb4db', '#caffbf']) });
                }
                return out;
            },
            draw: function (p) {
                p.tr.push([p.x, p.y]); if (p.tr.length > p.tl) p.tr.shift();
                p.rot += p.spin;
                ctx.lineCap = 'round'; ctx.strokeStyle = p.c;
                for (var q = 1; q < p.tr.length; q++) { // 꼬리: 머리에 가까울수록 굵고 진함
                    ctx.globalAlpha = p.alpha * 0.6 * q / p.tr.length;
                    ctx.lineWidth = p.s * 0.5 * q / p.tr.length;
                    ctx.beginPath(); ctx.moveTo(p.tr[q - 1][0], p.tr[q - 1][1]); ctx.lineTo(p.tr[q][0], p.tr[q][1]); ctx.stroke();
                }
                if (p.crumb && Math.random() < 0.25) addChild({ fx: GLITTER, x: p.x, y: p.y, vx: rnd(-0.2, 0.2), vy: rnd(0, 0.3),
                    g: 0.02, alpha: 0.8, ph: rnd(0, 6), decay: 0.93 });
                ctx.globalAlpha = p.alpha; ctx.fillStyle = p.c;
                ctx.translate(p.x, p.y); ctx.rotate(p.rot);
                ctx.beginPath();
                var r = p.s;
                if (p.hd === 'dot') ctx.arc(0, 0, r * 0.6, 0, 7);
                else if (p.hd === 'heart') {
                    ctx.moveTo(0, r * 0.7);
                    ctx.bezierCurveTo(-r * 1.2, -r * 0.1, -r * 0.5, -r * 0.9, 0, -r * 0.3);
                    ctx.bezierCurveTo(r * 0.5, -r * 0.9, r * 1.2, -r * 0.1, 0, r * 0.7);
                } else { // 별(5각) 또는 반짝이(4각, 더 뾰족)
                    var pts = p.hd === 'twinkle' ? 4 : 5, inr = p.hd === 'twinkle' ? 0.3 : 0.45;
                    for (var k = 0; k < pts * 2; k++) {
                        var rr = k % 2 ? r * inr : r, an = k * Math.PI / pts - Math.PI / 2;
                        ctx.lineTo(Math.cos(an) * rr, Math.sin(an) * rr);
                    }
                    ctx.closePath();
                }
                ctx.fill();
            }
        },
        // 방금 친 글자가 크게 커지며 위로 떠올라 사라짐(색은 colorMode 를 따름). Enter 는 ↵
        floatchar: {
            make: function (x, y, big, ch, color) {
                var c = (typeof color === 'function' ? color() : color) || '#fff';
                return [{ t: ch && ch.trim() ? ch : (big ? '↵' : '·'), x: x, y: y - 6, vx: rnd(-0.4, 0.4), vy: -1.6, s: 18, vs: 0.9,
                    decay: 0.95, c: c }];
            },
            draw: function (p) {
                p.s += p.vs * fxScale(); // 커지며 떠오름
                ctx.fillStyle = p.c; ctx.shadowColor = p.c; ctx.shadowBlur = 10;
                ctx.font = 'bold ' + Math.round(p.s) + 'px "Malgun Gothic", sans-serif';
                ctx.fillText(p.t, p.x, p.y);
            }
        },
        // 폭죽이 좌우로 살짝씩 기울어 위로 슝 올라가 빵! 터짐(터지는 모양은 fwBurst). Enter 는 부채꼴로 세 발
        fireworks: {
            make: function (x, y, big) {
                var out = [], n = big ? 3 : 1;
                for (var i = 0; i < n; i++) out.push({ x: x + (big ? (i - 1) * 12 : 0), y: y,
                    vx: big ? (i - 1) * 0.9 + rnd(-0.3, 0.3) : rnd(-0.9, 0.9), vy: big ? rnd(-7.5, -6) : rnd(-5.4, -4.6),
                    g: 0.12, s: 1, decay: 1, tr: [], big: big });
                return out;
            },
            draw: function (p) {
                p.tr.push([p.x, p.y]); if (p.tr.length > 8) p.tr.shift();
                ctx.globalCompositeOperation = 'lighter';
                for (var q = 1; q < p.tr.length; q++) { // 올라가는 꼬리
                    ctx.strokeStyle = 'rgba(255,200,120,' + q / p.tr.length + ')'; ctx.lineWidth = 2 * q / p.tr.length;
                    ctx.beginPath(); ctx.moveTo(p.tr[q - 1][0], p.tr[q - 1][1]); ctx.lineTo(p.tr[q][0], p.tr[q][1]); ctx.stroke();
                }
                ctx.fillStyle = '#fff3d0'; ctx.beginPath(); ctx.arc(p.x, p.y, 1.8, 0, 7); ctx.fill();
                if (p.vy > -0.6 || p.y < 12) { fwBurst(p.x, p.y, p.big); return false; } // 꼭대기(또는 화면 위 끝)에서 터지고 사라짐
            }
        },
        // 무지갯빛 비눗방울이 둥실 떠올라 흔들리다가 톡 터짐
        bubble: {
            make: function (x, y, big) {
                var out = [], n = big ? 6 : 1;
                for (var i = 0; i < n; i++) out.push({ x: x + rnd(-6, 6), y: y, vx: rnd(-0.4, 0.4), vy: rnd(-1.4, -0.7), s: rnd(5, big ? 14 : 10),
                    ph: rnd(0, 6), life: rnd(40, 70), decay: 0.995 });
                return out;
            },
            draw: function (p) {
                p.ph += 0.08; p.x += Math.sin(p.ph) * 0.5;
                if (--p.life < 0) { p.alpha *= 0.6; p.s *= 1.08; } // 톡 터지며 퍼짐
                var g = ctx.createRadialGradient(p.x - p.s * 0.3, p.y - p.s * 0.3, p.s * 0.1, p.x, p.y, p.s);
                g.addColorStop(0, 'rgba(255,255,255,0.5)');
                g.addColorStop(0.7, 'hsla(' + (p.ph * 40 % 360) + ',90%,75%,0.12)');
                g.addColorStop(1, 'hsla(' + ((p.ph * 40 + 120) % 360) + ',90%,75%,0.6)');
                ctx.fillStyle = g;
                ctx.beginPath(); ctx.arc(p.x, p.y, p.s, 0, 7); ctx.fill();
            }
        },
        // 솜털 달린 민들레 홀씨가 바람에 날리듯 살랑살랑 떠오름. Enter 는 후~ 불어 한 무더기가 날아감
        dandelion: {
            make: function (x, y, big) {
                var out = [], n = big ? 22 : 2;
                for (var i = 0; i < n; i++) out.push({ x: x + rnd(-4, 4), y: y - 4, vx: big ? rnd(0.8, 3) : rnd(-0.3, 1),
                    vy: big ? rnd(-2.2, -0.6) : rnd(-1.2, -0.5), s: rnd(6, 10), nf: Math.floor(rnd(20, 27)), ph: rnd(0, 6), decay: 0.988 });
                return out;
            },
            draw: function (p) {
                p.ph += 0.05;
                p.vx = p.vx * 0.985 + 0.012; p.vy = Math.max(p.vy * 0.98 - 0.004, -1.3); // 오른쪽 위로 바람
                p.x += Math.sin(p.ph) * 0.4;
                var s = p.s;
                ctx.translate(p.x, p.y); ctx.rotate(Math.sin(p.ph) * 0.35 + p.vx * 0.12);
                ctx.strokeStyle = 'rgba(235,235,240,0.8)'; ctx.lineWidth = 0.7; // 줄기
                ctx.beginPath(); ctx.moveTo(0, s * 2.2); ctx.lineTo(0, 0); ctx.stroke();
                ctx.fillStyle = '#9c7a4e'; // 씨앗
                ctx.beginPath(); ctx.ellipse(0, s * 2.35, 1, 2.6, 0, 0, 7); ctx.fill();
                ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 0.5; // 솜털(아래쪽 줄기 자리만 비우고 거의 한 바퀴)
                for (var q = 0; q < p.nf; q++) {
                    var an = Math.PI / 2 + 0.55 + q / (p.nf - 1) * (Math.PI * 2 - 1.1), ln = s * (0.85 + 0.15 * Math.sin(q * 2.3));
                    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(an) * ln, Math.sin(an) * ln); ctx.stroke();
                }
                ctx.fillStyle = 'rgba(255,255,255,0.12)';
                ctx.beginPath(); ctx.arc(0, 0, s * 0.9, 0, 7); ctx.fill();
            }
        }
    };
    function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
    // 아래 셋은 다른 효과가 그리는 도중에 만드는 입자다. 고를 수 있는 효과는 아니다
    // 반짝이 가루(별똥별이 흘리고, 불꽃이 사라질 때 남김)
    var GLITTER = {
        draw: function (p) {
            p.ph += 0.5;
            ctx.globalCompositeOperation = 'lighter';
            ctx.globalAlpha = p.alpha * (0.3 + 0.7 * Math.abs(Math.sin(p.ph)));
            ctx.fillStyle = '#ffe08a';
            ctx.fillRect(p.x - 1.1, p.y - 1.1, 2.2, 2.2);
        }
    };
    // 불꽃 한 가닥: 짧은 꼬리를 달고 퍼지다가 느려짐
    var SPARK = {
        draw: function (p) {
            p.vx *= p.drag; p.vy *= p.drag;
            ctx.globalCompositeOperation = 'lighter';
            ctx.strokeStyle = p.c; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.moveTo(p.px, p.py); ctx.lineTo(p.x, p.y); ctx.stroke();
            ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, 1.6, 0, 7); ctx.fill();
            p.px = p.x - p.vx * p.tl; p.py = p.y - p.vy * p.tl;
            if (p.glit && p.alpha < 0.35) { // 사라질 즈음 반짝이 가루를 남김
                p.glit = false;
                for (var q = 0; q < 3; q++) addChild({ fx: GLITTER, x: p.x + rnd(-2, 2), y: p.y, vx: rnd(-0.2, 0.2), vy: rnd(0, 0.4), g: 0.02,
                    alpha: 1, ph: rnd(0, 6), decay: 0.965 });
            }
        }
    };
    // 터지는 순간의 번쩍임
    var FLASH = {
        draw: function (p) {
            ctx.globalCompositeOperation = 'lighter';
            var g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
            g.addColorStop(0, 'rgba(255,255,240,0.9)'); g.addColorStop(1, 'rgba(255,220,150,0)');
            ctx.fillStyle = g;
            ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
        }
    };
    // 불꽃이 터진다. 모양 3가지: 국화(동그랗게 퍼짐) · 버드나무(금빛 가지가 길게 늘어짐) · 하트
    function fwBurst(bx, by, big) {
        var kind = pick(['peony', 'willow', 'heart']), k = fxScale(), sp = (big ? 4.6 : 3.2) * k, n, i, an, v;
        function spark(vx, vy, c, g, drag, decay, tl, glit) {
            addChild({ fx: SPARK, x: bx, y: by, px: bx, py: by, vx: vx, vy: vy, c: c, g: g, drag: drag, decay: decay, tl: tl, glit: glit, alpha: 1 });
        }
        if (kind === 'heart') {
            n = big ? 36 : 26; var hc = rnd(325, 355);
            for (i = 0; i < n; i++) {
                var t = i / n * Math.PI * 2, hv = sp / 16 * 1.05;
                spark(16 * Math.pow(Math.sin(t), 3) * hv, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * hv,
                    'hsl(' + (hc + rnd(-8, 8)) + ',100%,72%)', 0.02, 0.92, 0.945, 3, false);
            }
        } else if (kind === 'willow') {
            n = big ? 36 : 22;
            for (i = 0; i < n; i++) { an = i / n * Math.PI * 2; v = sp * rnd(0.7, 1);
                spark(Math.cos(an) * v, Math.sin(an) * v, 'hsl(' + rnd(38, 48) + ',100%,' + rnd(60, 72) + '%)', 0.06, 0.95, 0.968, 6, Math.random() < 0.4); }
        } else {
            n = big ? 40 : 24; var h = rnd(0, 360);
            for (i = 0; i < n; i++) { an = i / n * Math.PI * 2; v = sp * rnd(0.85, 1.05);
                spark(Math.cos(an) * v, Math.sin(an) * v, 'hsl(' + (h + rnd(-20, 20)) + ',100%,65%)', 0.05, 0.93, 0.94, 3, Math.random() < 0.7); }
        }
        addChild({ fx: FLASH, x: bx, y: by, vx: 0, vy: 0, r: (big ? 16 : 10) * k, alpha: 1, decay: 0.7 });
    }
    // 효과 입자를 만든다. 크기 배율을 입힌다(alpha 를 안 정한 입자는 1 로 시작)
    function spawnEffect(fx, x, y, big, ch, color) {
        var k = fxScale();
        fx.make(x, y, big, ch, color).forEach(function (p) {
            p.fx = fx; if (p.alpha === undefined) p.alpha = 1; p.s *= k; if (p.ts) p.ts *= k;
            addParticle(p);
        });
        if (!rafId) rafId = requestAnimationFrame(tick);
    }
    // Backspace: 고른 효과 모양 6개가 캐럿 둘레(반지름 40~80)에서 출발해 18프레임 만에 캐럿으로 빨려 든다.
    // 불꽃놀이는 로켓 대신 불티가, 글자 떠오르기는 '·' 가 빨려 든다
    function implodeEffect(fx, x, y, color) {
        var k = fxScale();
        for (var i = 0; i < 6; i++) {
            var a = Math.random() * Math.PI * 2, r = 40 + Math.random() * 40;
            var p = fx === EFFECTS.fireworks
                ? { fx: SPARK, c: 'hsl(' + rnd(30, 50) + ',100%,70%)', drag: 1, tl: 3, glit: false, s: 1 }
                : fx.make(x, y, false, null, color)[0];
            if (!p.fx) p.fx = fx;
            p.x = x + Math.cos(a) * r; p.y = y + Math.sin(a) * r; p.px = p.x; p.py = p.y;
            p.tx = x; p.ty = y; p.left = 18;
            p.g = 0; p.alpha = 1; p.decay = 0.96; p.s *= k; if (p.ts) p.ts *= k;
            addParticle(p);
        }
        if (!rafId) rafId = requestAnimationFrame(tick);
    }
    // maxParticles 를 넘으면 오래된 것부터 버린다
    function addParticle(p) {
        if (particles.length >= cfg.maxParticles) particles.shift();
        particles.push(p);
    }
    // 그리는 도중(tick 순회 중)에 생기는 입자: 꽉 찼으면 만들지 않는다(앞 입자를 지우면 순회 순서가 꼬인다)
    function addChild(p) {
        if (particles.length < cfg.maxParticles) particles.push(p);
    }

    // 효과 입자 한 프레임: 공통 이동·흐려짐 뒤 효과별 draw.
    // 다 흐려졌거나 화면 위·아래로 나갔거나 draw 가 false 를 돌려주면(폭죽이 터짐) false
    function stepEffect(p) {
        if (p.left !== undefined) { // 빨려 드는 입자: 효과가 방향을 바꿔도 남은 프레임 안에 캐럿에 닿게 매번 다시 겨눈다
            if (p.left <= 0) return false;
            p.vx = (p.tx - p.x) / p.left; p.vy = (p.ty - p.y) / p.left; p.left--;
        }
        if (p.g) p.vy += p.g;
        p.x += p.vx; p.y += p.vy;
        p.alpha *= p.decay;
        if (p.alpha < 0.03 || p.y > canvas.height + 20 || p.y < -60) return false;
        ctx.save();
        ctx.globalAlpha = p.alpha;
        var keep = p.fx.draw(p);
        ctx.restore();
        return keep !== false;
    }

    // color: 색 문자열 또는 파티클마다 색을 돌려주는 함수, ch: 친 글자(없으면 null)
    // mode: 'firework'(Enter, 위로 크게 터짐) · 'implode'(Backspace, 캐럿으로 빨려 듦) · 없으면 보통
    function spawn(x, y, color, ch, mode) {
        // 그림 효과는 따로 그린다(Backspace 도 효과 모양으로 빨려 든다)
        var fx = EFFECTS[cfg.particleShape];
        if (fx) return mode === 'implode' ? implodeEffect(fx, x, y, color) : spawnEffect(fx, x, y, mode === 'firework', ch, color);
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
            if (p.fx) {
                if (!stepEffect(p)) particles.splice(i, 1);
                continue;
            }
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
    // 흔들림 세기 배율: 콤보가 shake.minCombo 에 닿기 전엔 0(안 흔들림), 닿으면 0.3 에서 시작해 콤보 100(minCombo 가 더 크면 그 값)에서 1.
    // 읽거나 조금 고칠 땐 화면이 가만히 있고, 몰아 칠 때만 흔들리게 한다. minCombo 0 = 예전처럼 늘 설정한 세기.
    function shakeFactor() {
        var m = cfg.shake.minCombo;
        if (m <= 0) return 1;
        if (combo < m) return 0;
        var full = Math.max(100, m);
        return full === m ? 1 : Math.min(1, 0.3 + 0.7 * (combo - m) / (full - m));
    }
    function shake(editorNode) {
        var f = shakeFactor();
        if (!cfg.shake.enabled || cfg.shake.intensity <= 0 || f <= 0) return;
        var amp = cfg.shake.intensity * f;
        var target = host.shakeTarget(editorNode);
        var start = performance.now();
        if (shakeTimer) cancelAnimationFrame(shakeTimer);
        (function step(now) {
            if (now - start >= cfg.shake.duration) {
                target.style.transform = '';
                shakeTimer = null;
                return;
            }
            var dx = (Math.random() - 0.5) * 2 * amp;
            var dy = (Math.random() - 0.5) * 2 * amp;
            target.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
            shakeTimer = requestAnimationFrame(step);
        })(start);
    }

    // ---------- combo (Atom combo mode 스타일) ----------
    var combo = 0;
    var comboResetTimer = null;
    var comboWrap = null, comboNumEl = null, comboBarEl = null;
    // 캐릭터 모드: pet 은 캐릭터, comboInfoEl 은 콤보가 끝나면 숨길 숫자 줄(캐릭터는 남아 존다). 숫자 모드는 둘 다 comboWrap 전체
    // 캐릭터는 에디터 창마다 한 마리(pets: 창별 콤보 요소 묶음)이고, 위 변수들은 지금 입력하는 창의 것을 가리킨다
    var pet = null, comboInfoEl = null, pets = [];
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

    // 콤보 요소 한 벌(숫자 또는 캐릭터 + 작은 숫자 줄)을 만들어 지금 것으로 삼는다
    function makeComboEl() {
        pet = null;
        comboWrap = document.createElement('div');
        comboWrap.className = 'atom-power-mode-combo';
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
        if (cfg.combo.display === 'character' && window.__APM_PET) {
            pet = window.__APM_PET.create(cfg.combo.character, cfg.combo.timeout > 0 ? cfg.combo.timeout : 10);
            comboWrap.style.top = '34px';
            comboWrap.style.right = '10px';
            comboWrap.style.textAlign = 'center';
            comboNumEl.style.cssText = 'display:inline-block;font-size:14px;font-weight:900;';
            label.style.cssText = 'display:inline-block;font-size:9px;letter-spacing:2px;opacity:.6;color:#fff;margin-left:3px;';
            barWrap.style.cssText = 'width:60px;height:2px;margin:3px auto 0;background:rgba(255,255,255,.15);overflow:hidden;';
            comboInfoEl = document.createElement('div');
            comboInfoEl.appendChild(comboNumEl);
            comboInfoEl.appendChild(label);
            comboInfoEl.appendChild(barWrap);
            comboWrap.appendChild(pet.canvas);
            comboWrap.appendChild(comboInfoEl);
        } else {
            comboWrap.appendChild(label);
            comboWrap.appendChild(comboNumEl);
            comboWrap.appendChild(barWrap);
            comboInfoEl = comboWrap;
        }
        return { wrap: comboWrap, num: comboNumEl, bar: comboBarEl, info: comboInfoEl, pet: pet };
    }
    function useComboEl(s) { comboWrap = s.wrap; comboNumEl = s.num; comboBarEl = s.bar; comboInfoEl = s.info; pet = s.pet; }

    function ensureComboEl(editorNode) {
        var group = host.comboParent(editorNode);
        if (cfg.combo.display !== 'character' || !window.__APM_PET) {   // 숫자 모드: 숫자 하나가 입력하는 창을 따라다닌다
            if (!comboWrap) makeComboEl();
        } else {
            // 캐릭터 모드: 에디터 창마다 한 마리. 빠른 열기·명령 팔레트처럼 어느 창에도 속하지 않는 입력칸은 지금 활성인 창의 캐릭터가 받는다
            if (group === document.body) group = document.querySelector('.editor-group-container.active') || group;
            pets = pets.filter(function (s) { return s.wrap.isConnected; });   // 닫힌 창의 캐릭터는 버린다
            var s = null;
            pets.forEach(function (p) { if (p.wrap.parentNode === group) s = p; });
            if (!s) { s = makeComboEl(); pets.push(s); }
            if (comboInfoEl && comboInfoEl !== s.info) comboInfoEl.style.display = 'none';   // 숫자 줄은 지금 입력하는 창에만
            useComboEl(s);
        }
        if (comboWrap.parentNode !== group) group.appendChild(comboWrap);
        comboWrap.style.position = group === document.body ? 'fixed' : 'absolute';
    }

    function bumpCombo(editorNode, rect, key) {
        combo++;
        if (cfg.combo.timeout > 0) {
            clearTimeout(comboResetTimer);
            comboResetTimer = setTimeout(resetCombo, cfg.combo.timeout * 1000);
        }
        if (!cfg.combo.enabled) return;
        ensureComboEl(editorNode);
        var color = comboColor();
        comboWrap.style.display = '';
        comboWrap.style.visibility = '';
        comboInfoEl.style.display = '';
        petFollowFocus();   // 키 처리는 한 프레임 늦게 돈다: 그 사이 포커스가 다른 쪽으로 넘어갔으면 숫자 줄을 다시 숨긴다
        if (pet) pet.key(key, combo, cfg.combo.milestoneEffect !== 'off' && isMilestone(combo));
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

    // 창마다 처음부터 조는 한 마리를 둔다(편집기는 에디터 창마다, Claude 패널은 패널에 하나). 지금 입력하는 창의 캐릭터는 그대로 둔다
    function spawnPets() {
        var cur = pets.filter(function (s) { return s.wrap === comboWrap; })[0];
        pets = pets.filter(function (s) { return s.wrap.isConnected; });
        // Claude 웹뷰는 채팅 입력칸이 있는 패널에만 둔다. 같은 웹뷰 코드를 쓰는 Sessions 목록(사이드바)에는 놓지 않는다
        var groups = isClaude ? (document.querySelector('[class*="inputContainer"]') ? [document.body] : []) : [].slice.call(document.querySelectorAll('.editor-group-container'));
        groups.forEach(function (g) {
            if (pets.some(function (s) { return s.wrap.parentNode === g; })) return;
            var s = makeComboEl();
            pets.push(s);
            s.info.style.display = 'none';
            s.wrap.style.position = g === document.body ? 'fixed' : 'absolute';
            g.appendChild(s.wrap);
            s.pet.draw();
        });
        if (cur) useComboEl(cur);
    }
    // 편집기 쪽 캐릭터와 Claude 패널(별도 웹뷰)의 캐릭터는 콤보를 따로 세고 서로를 모른다.
    // 캐릭터는 창마다 늘 보이고, 숫자 줄은 포커스가 있는 쪽에만 둔다. 편집기 쪽은 Claude 웹뷰가 보이는 자리와 겹치는 캐릭터만 숨긴다(Claude 를 에디터 탭으로 연 창)
    function petFollowFocus() {
        if (!cfg.combo.enabled || cfg.combo.display !== 'character' || !window.__APM_PET || !document.body) return;
        spawnPets();
        if (isClaude) { if (!document.hasFocus() && comboInfoEl) comboInfoEl.style.display = 'none'; return; }
        var a = document.activeElement;
        if (a && a.tagName === 'IFRAME' && comboInfoEl) comboInfoEl.style.display = 'none';
        // 가려진 웹뷰도 자리를 그대로 갖고 visibility 만 hidden 이다
        var webviews = [].slice.call(document.querySelectorAll('iframe')).filter(function (f) { return /claude-code/i.test(f.src) && getComputedStyle(f).visibility === 'visible'; })
            .map(function (f) { return f.getBoundingClientRect(); }).filter(function (f) { return f.width > 0 && f.height > 0; });
        pets.forEach(function (s) {
            var r = s.wrap.getBoundingClientRect();
            var hit = webviews.some(function (f) { return r.left < f.right && r.right > f.left && r.top < f.bottom && r.bottom > f.top; });
            s.wrap.style.visibility = hit ? 'hidden' : '';
        });
    }
    window.addEventListener('blur', function () { setTimeout(petFollowFocus, 0); });
    window.addEventListener('focus', petFollowFocus);
    document.addEventListener('focusin', petFollowFocus, true);
    setTimeout(petFollowFocus, 2000);   // 시작하자마자 창마다 조는 캐릭터를 놓는다(포커스가 아직 안 왔어도)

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
        if (comboInfoEl) comboInfoEl.style.display = 'none';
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
                bumpCombo(editorNode, rect, e.key);
                if (combo >= cfg.combo.activationThreshold) {
                    burst(editorNode, ch, mode);
                    shake(editorNode);
                }
            } catch (err) { /* ignore */ }
        });
    }, true);
})();
