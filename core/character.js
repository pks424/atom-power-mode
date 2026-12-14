// Atom Power Mode 콤보 캐릭터: 콤보 숫자 자리에 도트 동물을 그린다(combo.display = character).
// 코어(powermode-core.js)보다 먼저 실려 window.__APM_PET 만 남기고, 코어가 create() 로 불러 쓴다.
// 그림은 문자열 행이다: 한 글자가 한 칸, '.' 은 빈칸, 글자는 캐릭터 팔레트(pal)의 색. 머리(head) 아래에 몸(body)을 이어 그린다.
(function () {
    'use strict';
    if (window.__APM_PET) return;

    var TAU = Math.PI * 2;
    var CAT_PAL = { g: '#a9a9b7', d: '#7c7c8c', l: '#d6d6e0', p: '#f4a6b8', e: '#1e1e26', n: '#f08aa2', m: '#4a4a58', k: '#7c7c8c', q: '#c4c4d0' };

    // 캐릭터: w 그림 폭(칸) · pal 색 · line 외곽선 색 · tail 그림에서 꼬리가 있는 쪽(1 = 오른쪽, 0 = 꼬리 없음: 보는 방향으로 뒤집지 않음)
    // jump 점프 높이 배율 · sqRows 몸을 누르거나(-) 늘일 때(+) 빼거나 복제하는 몸 행 · wag/wagT 꼬리 덧그림과 주기(초)
    // bg/backSwap/backMarks 뒷모습(회전 중): backSwap 의 글자를 bg 로 칠하고 backMarks 를 덧그린다
    // gw/ox 무대 폭(칸)과 캐릭터 가운데가 오는 칸(없으면 40/16: 제자리에서 노는 고양이)
    // R 콤보 단계별 안무 · one 키에 따라 끼어드는 단발 동작
    var CHARS = {
        // 마른 고양이: 네모 머리·세로 막대 눈·가는 몸·S자 꼬리
        cat: {
            w: 18, pal: CAT_PAL, line: '#2e2e38', tail: 1, jump: 1, sqRows: [2, 3], wagT: 0.7,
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
            w: 18, pal: CAT_PAL, line: '#2e2e38', tail: 1, jump: 1, sqRows: [2, 3], wagT: 0.7,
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
        },
        // 강아지: 둥근 큰 머리·크림색 처진 귀·반짝 눈·빨간 목걸이. 좌우로 총총 오가고 꼬리를 붕붕, 제자리에서 꼬리 쫓아 빙글
        dog: {
            w: 16, gw: 50, ox: 25, bg: 'w', tail: 1, jump: 1.1, line: '#4a3426', sqRows: [2, 1], wagT: 0.12,
            pal: { w: '#fbf8f2', s: '#ddd5c8', o: '#f0c48a', O: '#c98f52', p: '#f7a8bb', e: '#2a1c18', h: '#ffffff', n: '#2a1c18', t: '#f07c95', m: '#5a2a24', r: '#e04848', y: '#f2c94c' },
            head: [
                '.....wwwwww.....',
                '...wwwwwwwwww...',
                '..wwwwwwwwwwww..',
                '.oowwwwwwwwwwoo.',
                'ooowhewwwwhewooo',
                'oooweewwwweewooo',
                '.oopwwwnnwwwpoo.',
                '..owwwmwwmwwwo..',
                '...wwwwmmwwww...',
                '....rrryyrrr....'],
            body: {
                sit: [
                    '...wwwwwwwwww.oo',
                    '..wwwwwwwwwwwwo.',
                    '..wwwwwwwwwwww..',
                    '..wwwswwwwswww..',
                    '...www....www...'],
                walkA: [
                    '...wwwwwwwwww.oo',
                    '..wwwwwwwwwwwwo.',
                    '..wwwwwwwwwwww..',
                    '..wwwwwwwwwwww..',
                    '..www.....www...'],
                walkB: [
                    '...wwwwwwwwww.oo',
                    '..wwwwwwwwwwwwo.',
                    '..wwwwwwwwwwww..',
                    '..wwwwwwwwwwww..',
                    '...www.....www..'],
                jump: [
                    '...wwwwwwwwww.oo',
                    '..wwwwwwwwwwwwo.',
                    '..wwwwwwwwwwww..',
                    '..ww.......ww...',
                    '.ww.........ww..']
            },
            face: {
                blink: [[4, 4, 'w'], [4, 5, 'w'], [4, 10, 'w'], [4, 11, 'w'], [5, 4, 'm'], [5, 5, 'm'], [5, 10, 'm'], [5, 11, 'm']],
                happy: [[4, 4, 'm'], [4, 5, 'w'], [5, 4, 'w'], [5, 5, 'm'], [5, 3, 'm'], [4, 10, 'w'], [4, 11, 'm'], [5, 10, 'm'], [5, 11, 'w'], [5, 12, 'm'], [8, 7, 't'], [8, 8, 't']],
                oops: [[4, 4, 'm'], [4, 5, 'w'], [5, 4, 'w'], [5, 5, 'm'], [6, 4, 'm'], [4, 11, 'm'], [4, 10, 'w'], [5, 11, 'w'], [5, 10, 'm'], [6, 11, 'm']]
            },
            backSwap: 'ehnpmt', backMarks: [[1, 7, 'o'], [1, 8, 'o'], [2, 6, 'o'], [2, 7, 'o'], [2, 8, 'o'], [2, 9, 'o']],
            wag: [[10, 15, '.'], [11, 15, 'o']],   // 꼬리 붕붕
            pant: [[8, 7, 't'], [8, 8, 't'], [9, 7, 't'], [9, 8, 't']]                    // 헥헥(평소엔 입을 다물고 있다가 혀를 내민다)
        },
        // 쫑긋 강아지: 세운 세모 귀·흰 주둥이·파란 목걸이의 주황 강아지. 안무는 강아지와 같다
        perkyDog: {
            w: 16, gw: 50, ox: 25, bg: 'o', tail: 1, jump: 1.1, line: '#3a2418', sqRows: [2, 1], wagT: 0.12,
            pal: { o: '#e8954a', O: '#b8662a', w: '#fff6ea', p: '#f7a8bb', e: '#2a1c18', h: '#ffffff', n: '#2a1c18', t: '#f07c95', m: '#5a2a24', r: '#3f8fe0', y: '#f2c94c' },
            head: [
                '..o..........o..',
                '..oo........oo..',
                '.opoo......oopo.',
                '.oppooooooooppo.',
                '.ooowoooooowooo.',
                '.oooheooooheooo.',
                '.oooeewwwweeooo.',
                '.owpwwwnnwwwpwo.',
                '..wwwwmwwmwwww..',
                '...wwwwmmwwww...',
                '....rrryyrrr....'],
            body: {
                sit: [
                    '...oowwwwwwoo.oo',
                    '..ooowwwwwwoooo.',
                    '..ooowwwwwwooo..',
                    '..oooowwwwoooo..',
                    '...www....www...'],
                walkA: [
                    '...oowwwwwwoo.oo',
                    '..ooowwwwwwoooo.',
                    '..ooowwwwwwooo..',
                    '..oooowwwwoooo..',
                    '..www.....www...'],
                walkB: [
                    '...oowwwwwwoo.oo',
                    '..ooowwwwwwoooo.',
                    '..ooowwwwwwooo..',
                    '..oooowwwwoooo..',
                    '...www.....www..'],
                jump: [
                    '...oowwwwwwoo.oo',
                    '..ooowwwwwwoooo.',
                    '..ooowwwwwwooo..',
                    '..oo.......oo...',
                    '.ww.........ww..']
            },
            face: {
                blink: [[5, 4, 'o'], [5, 5, 'o'], [5, 10, 'o'], [5, 11, 'o'], [6, 4, 'm'], [6, 5, 'm'], [6, 10, 'm'], [6, 11, 'm']],
                happy: [[5, 4, 'm'], [5, 5, 'o'], [6, 4, 'o'], [6, 5, 'm'], [6, 3, 'm'], [5, 10, 'o'], [5, 11, 'm'], [6, 10, 'm'], [6, 11, 'o'], [6, 12, 'm'], [9, 7, 't'], [9, 8, 't']],
                oops: [[5, 4, 'm'], [5, 5, 'o'], [6, 4, 'o'], [6, 5, 'm'], [7, 4, 'm'], [5, 11, 'm'], [5, 10, 'o'], [6, 11, 'o'], [6, 10, 'm'], [7, 11, 'm']]
            },
            backSwap: 'ehnpmtw', backMarks: [],
            wag: [[11, 15, '.'], [12, 15, 'o']],
            pant: [[9, 7, 't'], [9, 8, 't'], [10, 7, 't'], [10, 8, 't']]
        },
        // 개구리: 큰 눈·볼터치·연두 배. 꼬리가 없어 보는 방향으로 뒤집지 않는다. 좌우로 콩콩 뛰어다니고 높이 뛴다
        frog: {
            w: 18, gw: 50, ox: 25, bg: 'g', tail: 0, jump: 1.3, line: '#0e4d22', sqRows: [1, 3],
            pal: { g: '#4cc35a', d: '#2f9a3e', b: '#b4e06a', w: '#ffffff', e: '#3a2418', p: '#f7b6c8', r: '#e5383b', k: '#1f7a32' },
            head: [
                '...ggg......ggg...',
                '..ggggg....ggggg..',
                '..gweggggggggweg..',
                '..geeggggggggeeg..',
                '.ggpggggggggggpgg.',
                '.ggggrggggggrgggg.',
                '.gggggrrrrrrggggg.'],
            body: {
                sit: [
                    '.gggggbbbbbbggggg.',
                    '.ggggbbbbbbbbgggg.',
                    'ggkggbbbbbbbbggkgg',
                    'ggkggbbbbbbbbggkgg',
                    'ggggkggbbbbggkgggg'],
                jump: [
                    '.gggggbbbbbbggggg.',
                    '.ggggbbbbbbbbgggg.',
                    '.ggggbbbbbbbbgggg.',
                    '..ggggbbbbbbgggg..',
                    '..gg..g....g..gg..',
                    '.gg............gg.',
                    'gg..............gg']
            },
            face: {
                blink: [[2, 3, 'g'], [2, 4, 'g'], [2, 13, 'g'], [2, 14, 'g'], [3, 3, 'k'], [3, 4, 'k'], [3, 13, 'k'], [3, 14, 'k']],
                happy: [[2, 3, 'g'], [2, 4, 'k'], [3, 3, 'k'], [3, 4, 'g'], [3, 5, 'k'], [2, 13, 'k'], [2, 14, 'g'], [3, 12, 'k'], [3, 13, 'g'], [3, 14, 'k']],
                oops: [[1, 3, 'w'], [1, 4, 'e'], [1, 13, 'w'], [1, 14, 'e'], [2, 3, 'e'], [2, 13, 'e'],
                    [5, 5, 'g'], [5, 12, 'g'], [6, 6, 'g'], [6, 7, 'g'], [6, 10, 'g'], [6, 11, 'g'], [5, 8, 'r'], [5, 9, 'r']]
            },
            backSwap: 'ewprbk', backMarks: [[4, 5, 'd'], [4, 12, 'd'], [5, 8, 'd'], [5, 9, 'd'], [8, 6, 'd'], [8, 11, 'd']]   // 등 무늬
        },
        // 말랑 개구리: 흰자 없는 까만 눈에 반짝이·볼터치·작은 미소·크림 배·몽글한 발. 안무는 개구리와 같다
        cuteFrog: {
            w: 18, gw: 50, ox: 25, bg: 'g', tail: 0, jump: 1.3, line: '#3f8a4d', sqRows: [1, 3],
            pal: { g: '#86d98f', d: '#63bd70', b: '#fff4c8', e: '#2d2a33', h: '#ffffff', p: '#ffb3c4', m: '#4a3030', l: '#3fa34d', k: '#8a5a2b' },
            head: [
                '...ggg......ggg...',
                '..ggggg....ggggg..',
                '..gheeg....gheeg..',
                '.ggeeeggggggeeegg.',
                '.ggppggggggggppgg.',
                '.ggggggmggmgggggg.',
                '..ggggggmmgggggg..'],
            body: {
                sit: [
                    '.gggggbbbbbbggggg.',
                    'gggggbbbbbbbbggggg',
                    'gggggbbbbbbbbggggg',
                    'gggdgbbbbbbbbgdggg',
                    '.ggggggbbbbgggggg.',
                    '.gggg.gggggg.gggg.'],
                jump: [
                    '.gggggbbbbbbggggg.',
                    'gggggbbbbbbbbggggg',
                    '.ggggbbbbbbbbgggg.',
                    '..gggbbbbbbbbggg..',
                    '...gggggggggggg...',
                    '..ggg........ggg..',
                    '.ggg..........ggg.']
            },
            face: {
                blink: [[2, 3, 'g'], [2, 4, 'g'], [2, 5, 'g'], [2, 12, 'g'], [2, 13, 'g'], [2, 14, 'g']],
                happy: [[2, 3, 'g'], [2, 4, 'e'], [2, 5, 'g'], [3, 3, 'e'], [3, 4, 'g'], [3, 5, 'e'], [2, 12, 'g'], [2, 13, 'e'], [2, 14, 'g'], [3, 12, 'e'], [3, 13, 'g'], [3, 14, 'e']],
                oops: [[2, 3, 'e'], [2, 5, 'h'], [2, 12, 'e'], [2, 14, 'h'], [5, 7, 'g'], [5, 10, 'g'], [5, 8, 'm'], [5, 9, 'm']]
            },
            backSwap: 'ehpmb', backMarks: []
        }
    };

    // ---------- 자세와 안무 ----------
    // 자세: f = 그림(sit/groom/jump/nap/walk) · face = 표정 · sq = 몸 눌림(-)/늘림(+) 행 수
    // sx = 좌우 위치(칸) · lean = 기울기 · dir = 보는 방향(1 / -1). sx·dir 이 null 이면 그대로 둔다
    function pose(o) {
        var p = { f: 'sit', face: null, sq: 0, lean: 0, sx: null, dir: null };
        for (var k in o) p[k] = o[k];
        return p;
    }
    var AP = {
        sit: pose({ sx: 0 }), content: pose({ face: 'blink' }),
        crouch: pose({ sq: -2 }), land: pose({ sq: -2 }), step: pose({ sq: 1 }), hop: pose({ f: 'jump', sq: 1 }),
        happy: pose({ face: 'happy', sq: 1 }), bow: pose({ face: 'blink', sq: -2 }), oops: pose({ face: 'oops', sq: 1 }),
        trot: pose({ f: 'walk' }), chase: pose({ f: 'walk', face: 'happy' }),
        groom: pose({ f: 'groom', face: 'blink' }), nap: pose({ f: 'nap', face: 'blink' }), sleep: pose({ face: 'blink', sq: -1, sx: 0 })
    };
    var MOVE = ['sq', 'sx', 'lean'];   // 구간마다 목표 자세로 이징하며 옮겨 가는 값
    // 구간: [자세, 박자 수, 이징, 점프 높이(칸), 회전 수, 이 구간만의 덮어쓰기 { sx, dir, lean }]

    // 고양이: 걸어 다니지 않고 제자리에서 논다. 정면 그림이라 몸을 기울이면 고개를 흔드는 것처럼 보여 기울이지 않는다
    function pounce(dir) {   // 웅크려 노려보며 꼬리 끝만 빠르게 살랑 → 3칸 낮게 덮치기
        return [['crouch', .6, 'io', 0, 0, { dir: dir }], ['crouch', .72, 'hold'], ['hop', .55, 'io', 3, 0, { dir: dir }], ['land', .25, 'snap'], ['sit', .4, 'io', 0, 0, { sx: null }]];
    }
    var STRETCH = [['bow', 1, 'back'], ['bow', .8, 'hold'], ['sit', .5, 'io', 0, 0, { sx: null }]];   // 기지개
    var CAT_R = [   // 콤보 0~29 · 30~59 · 60~99 · 100~ 에 따라 바뀌는 안무
        [['sit', 1.5, 'io', 0, 0, { dir: 1 }], ['groom', 3, 'hold'], ['sit', 1, 'io'], ['sit', 1.5, 'snap', 0, 0, { dir: -1 }], ['nap', 4, 'io'], ['sit', .8, 'io'], ['content', 1.2, 'hold']],
        [].concat([['groom', 2.5, 'hold'], ['sit', .8, 'io', 0, 0, { dir: 1 }]], STRETCH, [['content', 1, 'hold'], ['sit', 1, 'snap', 0, 0, { dir: -1 }], ['content', 1, 'hold']]),
        [].concat([['groom', 1.5, 'hold'], ['sit', .4, 'io']], STRETCH, pounce(1), [['content', 1, 'hold']]),
        [].concat(pounce(1), [['happy', .6, 'back']], pounce(-1), [['happy', .8, 'back'], ['happy', .4, 'hold']])
    ];
    var ONE = {   // 키에 따라 끼어드는 단발 동작(박자 0.5초 고정)
        Enter: [['crouch', .4, 'snap'], ['hop', 1, 'io', 10], ['land', .4, 'snap'], ['sit', .4, 'io', 0, 0, { sx: null }]],
        Backspace: [['oops', .35, 'back', 1.5], ['oops', .3, 'hold'], ['sit', .5, 'io', 0, 0, { sx: null }]],
        bow: [['bow', 1, 'back'], ['bow', .8, 'hold'], ['happy', .6, 'back'], ['sit', .4, 'io', 0, 0, { sx: null }]]   // 고비(50·100…) 꾸벅 인사
    };
    var CAT_ONE = { Enter: pounce(null), Backspace: ONE.Backspace, bow: ONE.bow };
    CHARS.cat.R = CHARS.chubbyCat.R = CAT_R;
    CHARS.cat.one = CHARS.chubbyCat.one = CAT_ONE;

    // 개구리: 좌우로 콩콩 오간다. 걸음마다 [뛰어 딛기, 착지] 두 박자. o.h 걸음 높이 · o.wob 걸음마다 좌우로 번갈아 기울기
    function hopWalk(from, to, stepW, o) {
        o = o || {};
        var out = [], dir = to > from ? 1 : -1;
        for (var x = from + dir * stepW, i = 0; dir > 0 ? x <= to : x >= to; x += dir * stepW, i++) {
            var wob = o.wob ? (i % 2 ? -o.wob : o.wob) : dir;
            out.push(['step', .5, 'io', o.h || 2, 0, { sx: x, dir: dir, lean: wob }]);
            out.push(['land', .25, 'snap', 0, 0, { lean: 0 }]);
        }
        return out;
    }
    CHARS.frog.R = [
        [].concat(hopWalk(0, 12, 4), [['sit', .4, 'snap', 0, 0, { sx: 12, dir: -1 }]], hopWalk(12, -12, 4),
            [['sit', .4, 'snap', 0, 0, { sx: -12, dir: 1 }]], hopWalk(-12, 0, 4), [['happy', .6, 'back', 0, 0, { sx: 0 }], ['sit', .4, 'snap']]),
        [].concat(hopWalk(0, 12, 4, { h: 3, wob: 2 }), [['crouch', .4, 'snap'], ['hop', .8, 'io', 7, 0, { sx: 12, dir: -1 }], ['land', .4, 'snap']],
            hopWalk(12, -12, 4, { h: 3, wob: 2 }), [['crouch', .4, 'snap'], ['hop', .8, 'io', 7, 0, { sx: -12, dir: 1 }], ['land', .4, 'snap']],
            hopWalk(-12, 0, 4, { h: 3, wob: 2 }), [['happy', .6, 'back', 0, 0, { sx: 0 }]]),
        [].concat(hopWalk(0, 12, 6, { h: 3 }), [['crouch', .4, 'snap'], ['hop', .9, 'io', 8, 1, { sx: 12, dir: -1 }], ['land', .4, 'snap']],
            hopWalk(12, -12, 6, { h: 3 }), [['crouch', .4, 'snap'], ['hop', .9, 'io', 8, 1, { sx: -12, dir: 1 }], ['land', .4, 'snap']],
            hopWalk(-12, 0, 6, { h: 3 }), [['happy', .6, 'back', 0, 0, { sx: 0 }]]),
        [['crouch', .4, 'snap'], ['hop', .9, 'io', 9, 1, { sx: 12, dir: -1 }], ['land', .4, 'snap'],
            ['crouch', .3, 'snap'], ['hop', 1, 'io', 10, 1, { sx: -12, dir: 1 }], ['land', .4, 'snap'],
            ['crouch', .3, 'snap'], ['hop', 1.1, 'io', 11, 2, { sx: 0 }], ['land', .5, 'snap'], ['happy', .8, 'back'], ['happy', .4, 'hold']]
    ];
    CHARS.frog.one = ONE;
    CHARS.cuteFrog.R = CHARS.frog.R;
    CHARS.cuteFrog.one = ONE;

    // 강아지: 빠른 발걸음으로 총총(한 걸음 b 박자, 1칸씩 통통), 앞으로 기울여 달린다
    function trot(from, to, stepW, b) {
        var out = [], dir = to > from ? 1 : -1;
        for (var x = from + dir * stepW; dir > 0 ? x <= to : x >= to; x += dir * stepW) out.push(['trot', b, 'lin', 1, 0, { sx: x, dir: dir, lean: dir }]);
        out.push(['trot', b, 'lin', 0, 0, { lean: 0 }]);
        return out;
    }
    CHARS.dog.R = [
        [].concat(trot(0, 12, 3, .35), [['sit', .8, 'snap', 0, 0, { sx: 12, dir: -1 }]], trot(12, -12, 3, .35), [['sit', .8, 'snap', 0, 0, { sx: -12, dir: 1 }]],
            trot(-12, 0, 3, .35), [['chase', 1.2, 'io', 0, 1], ['sit', .6, 'snap']]),
        [].concat(trot(0, 12, 4, .28), [['chase', 1.4, 'io', 0, 2]], trot(12, -12, 4, .28), [['chase', 1.4, 'io', 0, 2]], trot(-12, 0, 4, .28), [['happy', .6, 'back', 0, 0, { sx: 0 }]]),
        [].concat(trot(0, 12, 4, .25), [['crouch', .3, 'snap'], ['hop', .8, 'io', 6, 1, { sx: 12, dir: -1 }], ['land', .3, 'snap']],
            trot(12, -12, 4, .25), [['crouch', .3, 'snap'], ['hop', .8, 'io', 6, 1, { sx: -12, dir: 1 }], ['land', .3, 'snap']],
            trot(-12, 0, 4, .25), [['chase', 1.4, 'io', 0, 2], ['happy', .6, 'back']]),
        [['crouch', .3, 'snap'], ['hop', 1, 'io', 9, 2, { sx: 10, dir: 1 }], ['land', .3, 'snap'], ['chase', 1.2, 'io', 0, 2],
            ['crouch', .3, 'snap'], ['hop', 1, 'io', 9, 2, { sx: -10, dir: -1 }], ['land', .3, 'snap'], ['chase', 1.2, 'io', 0, 2],
            ['hop', 1, 'io', 10, 2, { sx: 0 }], ['land', .4, 'snap'], ['happy', .8, 'back'], ['happy', .4, 'hold']]
    ];
    CHARS.dog.one = { Enter: [['chase', 1.4, 'io', 0, 2], ['sit', .4, 'io', 0, 0, { sx: null }]], Backspace: ONE.Backspace, bow: ONE.bow };   // Enter: 꼬리 쫓아 두 바퀴
    CHARS.perkyDog.R = CHARS.dog.R;
    CHARS.perkyDog.one = CHARS.dog.one;

    var EASE = {
        lin: function (t) { return t; },
        io: function (t) { return t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; },
        out: function (t) { return 1 - Math.pow(1 - t, 3); },
        snap: function (t) { var u = Math.min(1, t / 0.3); return 1 - Math.pow(1 - u, 3); },
        back: function (t) { var c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
        hold: function () { return 1; }
    };

    // 캐릭터 한 장을 칸 지도(cells: "x,y" → 색)에 그린다. 발바닥 행이 y=-1, 무대 가운데가 x=0.
    // p: { sq 몸 눌림(-)/늘림(+) 행 수, sx 좌우 위치, lean 기울기 } · spin: 회전각(가로를 cos 로 눌러 그리고, 뒷면은 얼굴을 지운다)
    // dir: 보는 방향(꼬리가 가는 쪽 뒤에 오게 좌우를 뒤집음) · extra: 꼬리·혀처럼 시간에 따라 덧그리는 칸
    // air: 뛰어오른 높이(칸). 머리 오른쪽 위 칸을 돌려준다(Zzz·땀방울 자리)
    function drawAnimal(cells, ch, p, spin, air, face, frame, dir, extra) {
        var full = ch.full && ch.full[frame];   // 통그림은 머리 붙이기·표정·덧그림 없이 숨쉬기(등 1칸)만
        var rows = (full || ch.head.concat(ch.body[frame] || ch.body.sit)).map(function (r) { return r.split(''); });
        var ov = function (list) { (list || []).forEach(function (q) { if (rows[q[0]]) rows[q[0]][q[1]] = q[2]; }); };
        var c = Math.cos(spin), back = c < 0, i;
        if (back) {
            rows = rows.map(function (r) { return r.map(function (v) { return ch.backSwap.indexOf(v) >= 0 ? ch.bg : v; }); });
            ov(ch.backMarks);
        } else if (!full) ov(ch.face[face]);
        if (!full) ov(extra);
        var hn = ch.head.length, sq = Math.max(-ch.sqRows.length, Math.min(3, Math.round(p.sq)));
        if (full) {
            if (sq > 0) rows.splice(ch.fullBreath, 0, rows[ch.fullBreath].slice());
        } else {
            if (sq < 0) ch.sqRows.slice(0, -sq).sort(function (a, b) { return b - a; }).forEach(function (r) { rows.splice(hn + r, 1); });
            for (i = 0; i < sq; i++) rows.splice(hn + ch.sqRows[0], 0, rows[hn + ch.sqRows[0]].slice());
        }
        var W = ch.w, nw = Math.max(2, Math.round(W * Math.abs(c))), H = rows.length, x0 = -Math.round(nw / 2), sx = Math.round(p.sx);
        var flip = (ch.tail !== 0 && dir === ch.tail) !== back, lift = Math.round(air), keys = [];
        for (var r = 0; r < H; r++) {
            var fb = H - 1 - r, shift = Math.round(p.lean * fb / H), y = -1 - fb - lift;
            for (i = 0; i < nw; i++) {
                var sc = Math.floor((i + 0.5) / nw * W);
                var v = rows[r][flip ? W - 1 - sc : sc];
                if (!v || v === '.') continue;
                var k = (x0 + i + sx + shift) + ',' + y;
                cells.set(k, ch.pal[v]);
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
        add.forEach(function (k) { cells.set(k, ch.line); });
        return { x: x0 + nw - 4 + sx, y: -H + 1 - lift };
    }

    var GH = 40, S = 3;   // 무대 높이(칸), 한 칸(px)
    var HEART = ['pp.pp', 'ppppp', '.ppp.', '..p..'], HEART_C = '#f59ab0', SWEAT_C = '#7cc7ff', ZZZ_C = '#9cdcfe';
    var SWEAT_T = 0.6;   // 땀방울이 흘러내리는 시간(초)

    // id: CHARS 의 키 · idleSec: 이 시간 동안 입력이 없으면 존다
    function create(id, idleSec) {
        var ch = CHARS[id] || CHARS.cat, GW = ch.gw || 40, OX = ch.ox || 16;
        var canvas = document.createElement('canvas');
        canvas.style.cssText = 'display:block;margin:0 auto;width:' + (GW * S) + 'px;height:' + (GH * S) + 'px;';
        var g = canvas.getContext('2d'), dpr = 0;
        var active = false, idleTimer = null, raf = 0, last = 0, combo = 0;
        // 춤 상태: lv 안무 단계 · idx 안무 안 위치 · seg 지금 구간 · one 단발 동작 중 · queue 단발 동작의 남은 구간
        // t 구간 진행(0~1) · sq/sx/lean 지금 자세 값과 from 구간 시작값 · tp 목표 자세 · air/airFrom 뛴 높이
        // spin 회전각(spinFrom → spinTo) · E 태엽(치는 동안 감기고 저절로 풀린다)
        var st = { lv: 0, idx: -1, seg: null, one: false, queue: null, t: 0, sq: 0, sx: 0, lean: 0, from: {}, tp: null,
            air: 0, airFrom: 0, spin: 0, spinFrom: 0, spinTo: 0, dir: 1, E: 0, sweat: 0 };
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
            var tp = {}, base = AP[seg[0]], o = seg[5] || {}, k;
            for (k in base) tp[k] = base[k];
            for (k in o) tp[k] = o[k];
            st.seg = seg; st.t = 0; st.tp = tp; st.airFrom = st.air;
            MOVE.forEach(function (m) { st.from[m] = st[m]; });
            if (tp.dir === 1 || tp.dir === -1) st.dir = tp.dir;
            st.spinFrom = st.spin;   // 도중에 끊긴 회전도 앞쪽으로 마저 돈다
            st.spinTo = Math.ceil(st.spin / TAU - 1e-3) * TAU + (seg[4] || 0) * TAU;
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
            var list = ch.R[st.lv];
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
                var e = EASE[seg[2]](st.t);
                MOVE.forEach(function (m) {
                    var to = st.tp[m] == null ? st.from[m] : st.tp[m];
                    st[m] = st.from[m] + (to - st.from[m]) * e;
                });
                st.air = (seg[3] || 0) * ch.jump * 4 * st.t * (1 - st.t) + st.airFrom * Math.pow(1 - st.t, 2);
                st.spin = st.spinFrom + (st.spinTo - st.spinFrom) * EASE.out(st.t);
                if (st.t >= 1) nextSeg();
                return true;
            }
            var rest = active ? AP.sit : AP.sleep, f = Math.min(1, dt * 6), settled = true;
            MOVE.forEach(function (m) {   // 앉거나 졸면서 가운데로 돌아온다
                var to = rest[m] == null ? st[m] : rest[m];
                st[m] += (to - st[m]) * f;
                if (Math.abs(to - st[m]) > 0.02) settled = false;
            });
            st.air = 0;
            return active || !settled || hearts.length > 0 || st.sweat > 0;
        }

        function render(t) {
            var d = window.devicePixelRatio || 1;
            if (d !== dpr) { dpr = d; canvas.width = Math.round(GW * S * d); canvas.height = Math.round(GH * S * d); }
            var ap = st.seg ? st.tp : (active ? AP.sit : AP.sleep);
            var face = ap.face || (t % 3.8 < 0.13 ? 'blink' : null);   // 표정이 없으면 가끔 깜빡
            var extra = [], p = { sq: st.sq, sx: st.sx, lean: st.lean }, frame = ap.f;
            var crouch = st.seg && st.seg[0] === 'crouch';   // 웅크려 노려볼 땐 꼬리 끝만 빠르게
            if (active && ch.wag && ap.f !== 'nap' && ap.f !== 'groom' && Math.floor(t / (crouch ? Math.min(ch.wagT, 0.15) : ch.wagT)) % 2) extra = extra.concat(ch.wag);
            if (ap.f === 'groom' && ch.lick) extra = extra.concat(ch.lick[Math.floor(t / 0.3) % 2]);
            if (active && ch.pant && !ap.face && Math.floor(t / 0.25) % 2) extra = extra.concat(ch.pant);   // 헥헥
            if (frame === 'walk') {   // 걸음: 2칸 움직일 때마다 발을 바꿔 디딘다. 제자리 빙글은 시간으로
                var ph = Math.floor(Math.abs(st.sx) / 2) + (st.seg && st.seg[0] === 'chase' ? Math.floor(t / 0.12) : 0);
                frame = ph % 2 ? 'walkA' : 'walkB';
            }
            if (ap.f === 'nap') p.sq = Math.floor(t / 1.2) % 2;   // 또아리: 천천히 숨쉬기
            var cells = new Map();
            var head = drawAnimal(cells, ch, p, st.spin, st.air, face, frame, st.dir, extra);
            var ox = OX * S, oy = (GH - 3) * S;   // 칸 (0,0) 의 화면 위치: 바닥 그림자 자리
            g.clearRect(0, 0, canvas.width, canvas.height);
            g.globalAlpha = active ? 1 : 0.55;
            var hw = Math.max(2, ch.w / 2 - 1 - st.air * 0.4), cx = Math.round(st.sx);   // 높이 뛸수록 그림자가 작아진다
            px(ox + (cx - hw) * S, oy, hw * 2 * S, S, 'rgba(0,0,0,0.35)');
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
                    var zp = (t / 1.2 + i / 3) % 1;
                    g.globalAlpha = 0.55 * (1 - zp);
                    g.fillText(i === 2 ? 'Z' : 'z', (ox + (head.x + 5 + zp * 4) * S) * dpr, (oy + (head.y - zp * 8) * S) * dpr);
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
            if (milestone) { playOne(ch.one.bow); heartBurst(10); }
            else if (k === 'Backspace') { playOne(ch.one.Backspace); st.sweat = SWEAT_T; }
            else if (k === 'Enter') playOne(ch.one.Enter);
            else if (!st.seg) nextSeg();
            run();
        }

        return { canvas: canvas, key: key, draw: run };   // draw: 키 없이 지금 자세(처음엔 조는 모습)를 그린다
    }

    window.__APM_PET = { create: create };
})();
