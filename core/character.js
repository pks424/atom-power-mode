// Atom Power Mode 콤보 캐릭터: 콤보 숫자 자리에 도트 고양이를 그린다(combo.display = character).
// 코어(powermode-core.js)보다 먼저 실려 window.__APM_PET 만 남기고, 코어가 create() 로 불러 쓴다.
// 그림은 문자열 행이다: 한 글자가 한 칸, '.' 은 빈칸, 글자는 PAL 의 색. 머리(head) 아래에 몸(body)을 이어 그린다.
(function () {
    'use strict';
    if (window.__APM_PET) return;

    var W = 18;                    // 그림 폭(칸)
    var LINE = '#2e2e38';          // 외곽선 색
    var SQ_ROWS = [2, 3];          // 몸을 누르거나 늘일 때 빼거나 복제하는 몸 행
    var PAL = { g: '#a9a9b7', d: '#7c7c8c', l: '#d6d6e0', p: '#f4a6b8', e: '#1e1e26', n: '#f08aa2', m: '#4a4a58', k: '#7c7c8c', q: '#c4c4d0' };

    var CATS = {
        // 마른 고양이: 네모 머리·세로 막대 눈·가는 몸·S자 꼬리
        cat: {
            head: [
                '...g......g.......',
                '...gg....gg.......',
                '...gpg..gpg.......',
                '...gggggggg.......',
                '...ggeggegg.......',
                '...ggeggegg.......',
                '...gggnnggg.......',
                '....gggggg........'],
            body: {
                sit: [
                    '.....gggg.........',
                    '....gggggg........',
                    '....gggggg...ggd..',
                    '....gggggg...g....',
                    '....gggggg....g...',
                    '...ggkgkggg...d...',
                    '...ggkgkggg..gg...',
                    '...ggkgkggggg.....']
            },
            face: {
                blink: [[4, 5, 'g'], [4, 8, 'g'], [5, 4, 'm'], [5, 5, 'm'], [5, 8, 'm'], [5, 9, 'm']]
            }
        },
        // 통통 고양이: 아래로 갈수록 퍼지는 서양배 모양, 점 눈·볼터치·말려 올라간 줄무늬 꼬리
        chubbyCat: {
            head: [
                '...g......g.......',
                '...gp....pg.......',
                '...gggggggg.......',
                '..gggggggggg......',
                '..gggggggggg......',
                '..ggeggggegg......',
                '..gpggnnggpg......',
                '..gggggggggg......'],
            body: {
                sit: [
                    '.gggggggggggg.....',
                    '.gggggggggggg..dd.',
                    'gggggggggggggg..g.',
                    'gggggggggggggg..d.',
                    'gggggggggggggg.gg.',
                    'ggggggggggggggdd..',
                    '.ggggkgggkgggg....']
            },
            face: {
                blink: [[5, 3, 'm'], [5, 4, 'm'], [5, 9, 'm'], [5, 10, 'm']]
            }
        }
    };

    // 고양이 한 장을 칸 지도(cells: "x,y" → 색)에 그린다. 발바닥 행이 y=-1, 가운데가 x=0.
    // p.sq: 몸 눌림(-)/늘림(+) 행 수 · dir: 보는 방향(꼬리가 반대쪽에 오게 좌우를 뒤집음). 머리 오른쪽 위 칸을 돌려준다(Zzz 자리)
    function drawCat(cells, ch, p, face, frame, dir, air) {
        var rows = ch.head.concat(ch.body[frame] || ch.body.sit).map(function (r) { return r.split(''); });
        (ch.face[face] || []).forEach(function (q) { if (rows[q[0]]) rows[q[0]][q[1]] = q[2]; });
        var hn = ch.head.length, sq = Math.max(-SQ_ROWS.length, Math.min(3, Math.round(p.sq))), i;
        if (sq < 0) SQ_ROWS.slice(0, -sq).sort(function (a, b) { return b - a; }).forEach(function (r) { rows.splice(hn + r, 1); });
        for (i = 0; i < sq; i++) rows.splice(hn + SQ_ROWS[0], 0, rows[hn + SQ_ROWS[0]].slice());
        var H = rows.length, x0 = -W / 2, sx = Math.round(p.sx), lift = Math.round(air), flip = dir === 1, keys = [];
        for (var r = 0; r < H; r++) {
            var y = -1 - (H - 1 - r) - lift;
            for (i = 0; i < W; i++) {
                var v = rows[r][flip ? W - 1 - i : i];
                if (!v || v === '.') continue;
                var k = (x0 + i + sx) + ',' + y;
                cells.set(k, PAL[v]);
                keys.push(k);
            }
        }
        var add = [];   // 4방향 외곽선
        keys.forEach(function (k) {
            var xy = k.split(',').map(Number);
            [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
                var kk = (xy[0] + d[0]) + ',' + (xy[1] + d[1]);
                if (!cells.has(kk)) add.push(kk);
            });
        });
        add.forEach(function (k) { cells.set(k, LINE); });
        return { x: x0 + W - 4 + sx, y: -H + 1 - lift };
    }

    var GW = 40, GH = 40, S = 3, OX = 16;   // 무대 크기(칸), 한 칸(px), 고양이 가운데가 오는 칸
    var SIT = { sx: 0, sq: 0 }, SLEEP = { sx: 0, sq: -1 };

    // id: cat | chubbyCat · idleSec: 이 시간 동안 입력이 없으면 존다
    function create(id, idleSec) {
        var ch = CATS[id] || CATS.cat;
        var canvas = document.createElement('canvas');
        canvas.style.cssText = 'display:block;margin:0 auto;width:' + (GW * S) + 'px;height:' + (GH * S) + 'px;';
        var g = canvas.getContext('2d'), dpr = 0;
        var active = false, idleTimer = null, raf = 0, last = 0;
        var cur = { sx: 0, sq: 0 }, dir = 1;

        function px(x, y, w, h, color) {
            var X = Math.round(x * dpr), Y = Math.round(y * dpr);
            g.fillStyle = color;
            g.fillRect(X, Y, Math.round((x + w) * dpr) - X, Math.round((y + h) * dpr) - Y);
        }

        function render(t) {
            var d = window.devicePixelRatio || 1;
            if (d !== dpr) { dpr = d; canvas.width = Math.round(GW * S * d); canvas.height = Math.round(GH * S * d); }
            var face = !active || t % 3.8 < 0.13 ? 'blink' : null;   // 졸면 눈 감기, 깨어 있으면 가끔 깜빡
            var cells = new Map();
            var head = drawCat(cells, ch, cur, face, 'sit', dir, 0);
            var ox = OX * S, oy = (GH - 3) * S;   // 칸 (0,0) 의 화면 위치: 바닥 그림자 자리
            g.clearRect(0, 0, canvas.width, canvas.height);
            g.globalAlpha = active ? 1 : 0.55;
            var hw = W / 2 - 1;
            px(ox + (Math.round(cur.sx) - hw) * S, oy, hw * 2 * S, S, 'rgba(0,0,0,0.35)');
            cells.forEach(function (v, k) { var xy = k.split(','); px(ox + (+xy[0]) * S, oy + (+xy[1]) * S, S, S, v); });
            if (!active) {   // Zzz
                g.fillStyle = '#9cdcfe';
                g.font = 'bold ' + Math.round(4 * S * dpr) + 'px Consolas,monospace';
                for (var i = 0; i < 3; i++) {
                    var ph = (t / 1.2 + i / 3) % 1;
                    g.globalAlpha = 0.55 * (1 - ph);
                    g.fillText(i === 2 ? 'Z' : 'z', (ox + (head.x + 5 + ph * 4) * S) * dpr, (oy + (head.y - ph * 8) * S) * dpr);
                }
            }
            g.globalAlpha = 1;
        }

        function frame(now) {
            raf = 0;
            var dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000)), f = Math.min(1, dt * 6), tp = active ? SIT : SLEEP, settled = true;
            last = now;
            for (var k in tp) {
                cur[k] += (tp[k] - cur[k]) * f;
                if (Math.abs(tp[k] - cur[k]) > 0.02) settled = false;
            }
            render(now / 1000);
            // 깨어 있는 동안만 계속 그린다. 졸면 자세가 가라앉을 때까지만 그리고 멈춘다(CPU 를 쓰지 않게)
            if (active || !settled) raf = requestAnimationFrame(frame);
        }
        function run() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }

        // 키 하나마다 코어가 부른다. k: 누른 키 · combo: 지금 콤보 · milestone: 고비(50·100…)인지
        function key(k, combo, milestone) {
            active = true;
            clearTimeout(idleTimer);
            idleTimer = setTimeout(function () { active = false; run(); }, idleSec * 1000);
            run();
        }

        return { canvas: canvas, key: key };
    }

    window.__APM_PET = { create: create };
})();
