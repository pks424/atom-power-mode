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
                    '...ggkgkggggg.....'],
                groom: [
                    '.....gggg.........',
                    '....gqgggg........',
                    '....gggggg...ggd..',
                    '....gggggg...g....',
                    '....gggggg....g...',
                    '...ggkgkggg...d...',
                    '...ggkgkggg..gg...',
                    '...ggkgkggggg.....'],
                jump: [
                    '.....gggg.........',
                    '....gggggg........',
                    '....gggggg...ggd..',
                    '....gggggg...g....',
                    '....gggggg....g...',
                    '...ggkgkggg...d...',
                    '...ggkgkggg..gg...',
                    '...gg....gg.......',
                    '..gg......gg......']
            },
            face: {
                blink: [[4, 5, 'g'], [4, 8, 'g'], [5, 4, 'm'], [5, 5, 'm'], [5, 8, 'm'], [5, 9, 'm']],
                happy: [[5, 5, 'g'], [5, 8, 'g'], [4, 5, 'm'], [5, 4, 'm'], [5, 6, 'm'], [4, 8, 'm'], [5, 7, 'm'], [5, 9, 'm'], [7, 6, 'n'], [7, 7, 'n']],
                oops: [[3, 5, 'e'], [3, 8, 'e'], [7, 6, 'm'], [7, 7, 'm']]
            },
            // 또아리 낮잠: 머리까지 한 장으로 그린 통그림. 머리를 앞에 내려놓고 등을 둥글게 말아 줄무늬 꼬리가 몸 아래를 감싼다
            full: {
                nap: [
                    '..g..g............',
                    '..gpgpg....gggg...',
                    '.gggggggg.gggggg..',
                    '.gggggggggggggggg.',
                    '.gmmgmmggggggggggg',
                    'ddgggnggggggggggg.',
                    '.dgggggggggggggggd',
                    '..dgddgddgddgddgd.',
                    '...ddgddgddgddg...']
            },
            fullBreath: 3,                                  // 숨쉬기: 통그림의 이 행(등)을 복제해 1칸 부푼다
            wag: [[10, 15, '.'], [9, 15, 'd']],             // 꼬리 끝이 위로 살랑
            lick: [[[6, 4, 'q'], [6, 5, 'q'], [7, 4, 'q'], [7, 5, 'q'], [7, 6, 'n']],          // 혀 내밀고 핥기
                [[4, 4, 'q'], [4, 5, 'q'], [5, 4, 'q'], [5, 5, 'q'], [6, 5, 'q'], [7, 5, 'q']]]  // 발을 올려 얼굴 닦기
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
                    '.ggggkgggkgggg....'],
                groom: [
                    '.gggqgggggggg.....',
                    '.gggggggggggg..dd.',
                    'gggggggggggggg..g.',
                    'gggggggggggggg..d.',
                    'gggggggggggggg.gg.',
                    'ggggggggggggggdd..',
                    '.ggggkgggkgggg....'],
                jump: [
                    '.gggggggggggg.....',
                    '.gggggggggggg..dd.',
                    'gggggggggggggg..g.',
                    'gggggggggggggg..d.',
                    'gggggggggggggg.gg.',
                    'ggggggggggggggdd..',
                    '.gggg.ggg.gggg....',
                    '.ggg..ggg..ggg....']
            },
            face: {
                blink: [[5, 3, 'm'], [5, 4, 'm'], [5, 9, 'm'], [5, 10, 'm']],
                happy: [[5, 4, 'g'], [5, 9, 'g'], [4, 4, 'm'], [5, 3, 'm'], [5, 5, 'm'], [4, 9, 'm'], [5, 8, 'm'], [5, 10, 'm'], [6, 6, 'n'], [6, 7, 'n']],
                oops: [[4, 4, 'e'], [4, 9, 'e'], [6, 6, 'g'], [6, 7, 'g'], [7, 6, 'm'], [7, 7, 'm']]
            },
            full: {
                nap: [
                    '..g...g...........',
                    '.gpg.gpg...gggg...',
                    '.gggggggg.gggggg..',
                    'ggggggggggggggggg.',
                    'gmmgggmmgggggggggg',
                    'ddggnnggggggggggg.',
                    '.dgggggggggggggggd',
                    '..dgddgddgddgddgd.',
                    '...ddgddgddgddg...']
            },
            fullBreath: 3,
            wag: [[9, 15, '.'], [8, 16, 'd']],
            lick: [[[6, 4, 'q'], [6, 5, 'q'], [7, 4, 'q'], [7, 5, 'q'], [6, 6, 'n'], [6, 7, 'g']],
                [[4, 3, 'q'], [4, 4, 'q'], [5, 3, 'q'], [5, 4, 'q'], [6, 4, 'q'], [6, 5, 'q'], [7, 4, 'q'], [7, 5, 'q']]]
        }
    };

    // ---------- 자세와 안무 ----------
    // 자세: f = 그림(sit/groom/jump/nap) · face = 표정 · sq = 몸 눌림(-)/늘림(+) 행 수
    var AP = {
        sit: { f: 'sit', sq: 0 }, content: { f: 'sit', face: 'blink', sq: 0 },
        crouch: { f: 'sit', sq: -2 }, land: { f: 'sit', sq: -2 }, hop: { f: 'jump', sq: 1 },
        happy: { f: 'sit', face: 'happy', sq: 1 }, bow: { f: 'sit', face: 'blink', sq: -2 }, oops: { f: 'sit', face: 'oops', sq: 1 },
        groom: { f: 'groom', face: 'blink', sq: 0 }, nap: { f: 'nap', face: 'blink', sq: 0 }, sleep: { f: 'sit', face: 'blink', sq: -1 }
    };
    // 구간: [자세, 박자 수, 이징, 점프 높이(칸), 보는 방향(1 / -1, 없으면 그대로)]
    // 고양이는 걸어 다니지 않고 제자리에서 논다. 정면 그림이라 몸을 기울이면 고개를 흔드는 것처럼 보여 기울이지 않는다
    function pounce(dir) {   // 웅크려 노려보며 꼬리 끝만 빠르게 살랑 → 3칸 낮게 덮치기
        return [['crouch', .6, 'io', 0, dir], ['crouch', .72, 'hold'], ['hop', .55, 'io', 3, dir], ['land', .25, 'snap'], ['sit', .4, 'io']];
    }
    var STRETCH = [['bow', 1, 'back'], ['bow', .8, 'hold'], ['sit', .5, 'io']];   // 기지개
    var ROUTINE = [   // 콤보 0~29 · 30~59 · 60~99 · 100~ 에 따라 바뀌는 안무
        [['sit', 1.5, 'io', 0, 1], ['groom', 3, 'hold'], ['sit', 1, 'io'], ['sit', 1.5, 'snap', 0, -1], ['nap', 4, 'io'], ['sit', .8, 'io'], ['content', 1.2, 'hold']],
        [].concat([['groom', 2.5, 'hold'], ['sit', .8, 'io', 0, 1]], STRETCH, [['content', 1, 'hold'], ['sit', 1, 'snap', 0, -1], ['content', 1, 'hold']]),
        [].concat([['groom', 1.5, 'hold'], ['sit', .4, 'io']], STRETCH, pounce(1), [['content', 1, 'hold']]),
        [].concat(pounce(1), [['happy', .6, 'back']], pounce(-1), [['happy', .8, 'back'], ['happy', .4, 'hold']])
    ];
    var ONE = {   // 키에 따라 끼어드는 단발 동작(박자 0.5초 고정)
        Enter: pounce(null),
        Backspace: [['oops', .35, 'back', 1.5], ['oops', .3, 'hold'], ['sit', .5, 'io']],
        bow: [['bow', 1, 'back'], ['bow', .8, 'hold'], ['happy', .6, 'back'], ['sit', .4, 'io']]   // 고비(50·100…) 꾸벅 인사
    };
    var EASE = {
        io: function (t) { return t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; },
        snap: function (t) { var u = Math.min(1, t / 0.3); return 1 - Math.pow(1 - u, 3); },
        back: function (t) { var c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
        hold: function () { return 1; }
    };

    // 고양이 한 장을 칸 지도(cells: "x,y" → 색)에 그린다. 발바닥 행이 y=-1, 가운데가 x=0.
    // sq: 몸 눌림(-)/늘림(+) 행 수 · dir: 보는 방향(꼬리가 반대쪽에 오게 좌우를 뒤집음) · extra: 꼬리·혀처럼 시간에 따라 덧그리는 칸
    // air: 뛰어오른 높이(칸). 머리 오른쪽 위 칸을 돌려준다(Zzz·땀방울 자리)
    function drawCat(cells, ch, sq, face, frame, dir, extra, air) {
        var full = ch.full && ch.full[frame];   // 통그림은 머리 붙이기·표정·덧그림 없이 숨쉬기(등 1칸)만
        var rows = (full || ch.head.concat(ch.body[frame] || ch.body.sit)).map(function (r) { return r.split(''); });
        var ov = function (list) { (list || []).forEach(function (q) { if (rows[q[0]]) rows[q[0]][q[1]] = q[2]; }); };
        var hn = ch.head.length, i;
        sq = Math.max(-SQ_ROWS.length, Math.min(3, Math.round(sq)));
        if (full) {
            if (sq > 0) rows.splice(ch.fullBreath, 0, rows[ch.fullBreath].slice());
        } else {
            ov(ch.face[face]);
            ov(extra);
            if (sq < 0) SQ_ROWS.slice(0, -sq).sort(function (a, b) { return b - a; }).forEach(function (r) { rows.splice(hn + r, 1); });
            for (i = 0; i < sq; i++) rows.splice(hn + SQ_ROWS[0], 0, rows[hn + SQ_ROWS[0]].slice());
        }
        var H = rows.length, x0 = -W / 2, lift = Math.round(air), flip = dir === 1, keys = [];
        for (var r = 0; r < H; r++) {
            var y = -1 - (H - 1 - r) - lift;
            for (i = 0; i < W; i++) {
                var v = rows[r][flip ? W - 1 - i : i];
                if (!v || v === '.') continue;
                var k = (x0 + i) + ',' + y;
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
        return { x: x0 + W - 4, y: -H + 1 - lift };
    }

    var GW = 40, GH = 40, S = 3, OX = 16;   // 무대 크기(칸), 한 칸(px), 고양이 가운데가 오는 칸
    var HEART = ['pp.pp', 'ppppp', '.ppp.', '..p..'], HEART_C = '#f59ab0', SWEAT_C = '#7cc7ff', ZZZ_C = '#9cdcfe';
    var WAG_T = 0.7, SWEAT_T = 0.6;   // 꼬리 살랑 주기(초) · 땀방울이 흘러내리는 시간(초)

    // id: cat | chubbyCat · idleSec: 이 시간 동안 입력이 없으면 존다
    function create(id, idleSec) {
        var ch = CATS[id] || CATS.cat;
        var canvas = document.createElement('canvas');
        canvas.style.cssText = 'display:block;margin:0 auto;width:' + (GW * S) + 'px;height:' + (GH * S) + 'px;';
        var g = canvas.getContext('2d'), dpr = 0;
        var active = false, idleTimer = null, raf = 0, last = 0, combo = 0;
        // 춤 상태: lv 안무 단계 · idx 안무 안 위치 · seg 지금 구간 · one 단발 동작 중 · queue 단발 동작의 남은 구간
        // t 구간 진행(0~1) · sq/from 몸 눌림과 구간 시작값 · air/airFrom 뛴 높이 · tp 목표 자세 · E 태엽(치는 동안 감기고 저절로 풀린다)
        var st = { lv: 0, idx: -1, seg: null, one: false, queue: null, t: 0, sq: 0, from: 0, air: 0, airFrom: 0, tp: null, dir: 1, E: 0, sweat: 0 };
        var keyTimes = [], hearts = [];

        function px(x, y, w, h, color) {
            var X = Math.round(x * dpr), Y = Math.round(y * dpr);
            g.fillStyle = color;
            g.fillRect(X, Y, Math.round((x + w) * dpr) - X, Math.round((y + h) * dpr) - Y);
        }

        function level() { return combo < 30 ? 0 : combo < 60 ? 1 : combo < 100 ? 2 : 3; }
        function beatDur() {   // 최근 2초 타자 속도로 박자를 정한다(빠를수록 짧게)
            var now = performance.now();
            while (keyTimes.length && now - keyTimes[0] > 2000) keyTimes.shift();
            return Math.max(0.34, Math.min(0.62, 0.62 - 0.045 * keyTimes.length / 2));
        }
        function startSeg(seg) {
            st.seg = seg; st.t = 0; st.from = st.sq; st.airFrom = st.air;
            st.tp = AP[seg[0]];
            if (seg[4] === 1 || seg[4] === -1) st.dir = seg[4];
        }
        function heartBurst(n) {
            for (var i = 0; i < n; i++) hearts.push({ x: (Math.random() - 0.5) * 16, y: -18, vx: (Math.random() - 0.5) * 12, vy: -6 - Math.random() * 4, life: 1.2 + Math.random() * 0.6 });
        }
        function nextSeg() {
            if (st.queue && st.queue.length) { st.one = true; startSeg(st.queue.shift()); return; }
            st.one = false; st.queue = null;
            if (st.E <= 0 || !active) { st.seg = null; return; }   // 태엽이 다 풀리면 앉아서 기다린다
            var lv = level();
            if (lv !== st.lv) { st.lv = lv; st.idx = -1; }
            var list = ROUTINE[st.lv];
            st.idx = (st.idx + 1) % list.length;
            startSeg(list[st.idx]);
            if (st.lv === 3 && list[st.idx][0] === 'happy' && list[st.idx][2] === 'back') heartBurst(5);
        }
        function playOne(list) { st.queue = list.slice(1); st.one = true; startSeg(list[0]); }

        // 한 프레임 진행. 반환값: 아직 움직이는 중인지(멈춰 있으면 그리기를 쉰다)
        function update(dt) {
            st.E = Math.max(0, st.E - dt * 0.9);
            if (st.sweat > 0) st.sweat = Math.max(0, st.sweat - dt);
            hearts = hearts.filter(function (h) { h.x += h.vx * dt; h.y += h.vy * dt; h.life -= dt; return h.life > 0; });
            if (st.seg) {
                var seg = st.seg;
                st.t = Math.min(1, st.t + dt / (seg[1] * (st.one ? 0.5 : beatDur())));
                st.sq = st.from + (st.tp.sq - st.from) * EASE[seg[2]](st.t);
                st.air = (seg[3] || 0) * 4 * st.t * (1 - st.t) + st.airFrom * Math.pow(1 - st.t, 2);
                if (st.t >= 1) nextSeg();
                return true;
            }
            var to = (active ? AP.sit : AP.sleep).sq;
            st.sq += (to - st.sq) * Math.min(1, dt * 6);
            st.air = 0;
            return active || Math.abs(to - st.sq) > 0.02 || hearts.length > 0 || st.sweat > 0;
        }

        function render(t) {
            var d = window.devicePixelRatio || 1;
            if (d !== dpr) { dpr = d; canvas.width = Math.round(GW * S * d); canvas.height = Math.round(GH * S * d); }
            var ap = st.seg ? st.tp : (active ? AP.sit : AP.sleep);
            var face = ap.face || (t % 3.8 < 0.13 ? 'blink' : null);   // 표정이 없으면 가끔 깜빡
            var extra = [], sq = st.sq;
            var crouch = st.seg && st.seg[0] === 'crouch';   // 웅크려 노려볼 땐 꼬리 끝만 빠르게
            if (active && ap.f !== 'nap' && ap.f !== 'groom' && Math.floor(t / (crouch ? 0.15 : WAG_T)) % 2) extra = extra.concat(ch.wag);
            if (ap.f === 'groom') extra = extra.concat(ch.lick[Math.floor(t / 0.3) % 2]);
            if (ap.f === 'nap') sq = Math.floor(t / 1.2) % 2;   // 또아리: 천천히 숨쉬기
            var cells = new Map();
            var head = drawCat(cells, ch, sq, face, ap.f, st.dir, extra, st.air);
            var ox = OX * S, oy = (GH - 3) * S;   // 칸 (0,0) 의 화면 위치: 바닥 그림자 자리
            g.clearRect(0, 0, canvas.width, canvas.height);
            g.globalAlpha = active ? 1 : 0.55;
            var hw = Math.max(2, W / 2 - 1 - st.air * 0.4);   // 높이 뛸수록 그림자가 작아진다
            px(ox - hw * S, oy, hw * 2 * S, S, 'rgba(0,0,0,0.35)');
            cells.forEach(function (v, k) { var xy = k.split(','); px(ox + (+xy[0]) * S, oy + (+xy[1]) * S, S, S, v); });
            if (st.sweat > 0) {   // 땀방울(Backspace)
                var fy = (SWEAT_T - st.sweat) / SWEAT_T * 2.2;
                px(ox + (head.x + 4) * S, oy + (head.y + 1 + fy) * S, S, S, SWEAT_C);
                px(ox + (head.x + 3.5) * S, oy + (head.y + 2 + fy) * S, 2 * S, S, SWEAT_C);
            }
            if (!active || ap.f === 'nap') {   // Zzz
                g.fillStyle = ZZZ_C;
                g.font = 'bold ' + Math.round(4 * S * dpr) + 'px Consolas,monospace';
                for (var i = 0; i < 3; i++) {
                    var ph = (t / 1.2 + i / 3) % 1;
                    g.globalAlpha = 0.55 * (1 - ph);
                    g.fillText(i === 2 ? 'Z' : 'z', (ox + (head.x + 5 + ph * 4) * S) * dpr, (oy + (head.y - ph * 8) * S) * dpr);
                }
            }
            hearts.forEach(function (h) {
                g.globalAlpha = Math.min(1, h.life / 0.6);
                var hs = S * 0.8;
                HEART.forEach(function (r, j) {
                    for (var c = 0; c < r.length; c++) if (r[c] === 'p') px(ox + h.x * S + c * hs, oy + h.y * S + j * hs, hs, hs, HEART_C);
                });
            });
            g.globalAlpha = 1;
        }

        function frame(now) {
            raf = 0;
            var dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
            last = now;
            var moving = update(dt);
            render(now / 1000);
            // 움직이는 동안만 계속 그린다. 졸아서 자세가 가라앉으면 멈춘다(CPU 를 쓰지 않게)
            if (moving) raf = requestAnimationFrame(frame);
        }
        function run() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }

        // 키 하나마다 코어가 부른다. k: 누른 키 · n: 지금 콤보 · milestone: 고비(50·100…)인지
        function key(k, n, milestone) {
            active = true;
            combo = n || 0;
            keyTimes.push(performance.now());
            st.E = Math.min(1.6, st.E + 0.35);   // 태엽 감기
            clearTimeout(idleTimer);
            idleTimer = setTimeout(function () { active = false; st.lv = 0; st.idx = -1; run(); }, idleSec * 1000);   // 졸고 나면 안무를 처음부터
            if (milestone) { playOne(ONE.bow); heartBurst(10); }
            else if (k === 'Backspace') { playOne(ONE.Backspace); st.sweat = SWEAT_T; }
            else if (k === 'Enter') playOne(ONE.Enter);
            else if (!st.seg) nextSeg();
            run();
        }

        return { canvas: canvas, key: key };
    }

    window.__APM_PET = { create: create };
})();
