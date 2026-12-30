// Atom Power Mode 콤보 캐릭터: 콤보 숫자 자리에 도트 동물을 그린다(combo.display = character).
// 코어(powermode-core.js)보다 먼저 실려 window.__APM_PET 만 남기고, 코어가 create() 로 불러 쓴다.
// 그림은 문자열 행이다: 한 글자가 한 칸, '.' 은 빈칸, 글자는 캐릭터 팔레트(pal)의 색. 머리(head) 아래에 몸(body)을 이어 그린다.
(function () {
    'use strict';
    if (window.__APM_PET) return;

    var TAU = Math.PI * 2;
    var CAT_PAL = { g: '#a9a9b7', d: '#7c7c8c', l: '#d6d6e0', p: '#f4a6b8', e: '#1e1e26', n: '#f08aa2', m: '#4a4a58', k: '#7c7c8c', q: '#c4c4d0', o: '#2e2e38' };   // o: 몸 위에 겹친 앞다리 둘레 선
    // 치즈냥: s 줄무늬 · c 가슴·주둥이 크림 · d 오른쪽 그늘
    var CHEESE_PAL = { g: '#f4a55c', d: '#e0853f', s: '#d2662a', c: '#fde6cc', p: '#f39bb0', e: '#2a2238', n: '#e8708a', m: '#2a2238', k: '#2a2238', q: '#fde6cc', o: '#2a2238' };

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
            // 그루밍 장면(GROOM_SEQ 순서로 넘긴다). lift: 든 앞다리를 바닥에서 지운다 · arm: 앞다리 칸 · paw: 2x2 발의 왼쪽 위
            // dy: 고개를 숙인 행 수 · open: 눈을 뜬 채 · ov: 마지막에 덧그리는 칸(혀·눌린 귀). 좌표는 그림 전체 기준 [행, 열]
            groom: {
                lift: [[13, 3, '.'], [14, 3, '.'], [15, 3, '.']],
                raise: { open: 1, arm: [[12, 3], [11, 3], [10, 2], [9, 2], [8, 2]], paw: [6, 1] },
                lick: { dy: 1, arm: [[12, 4], [11, 4]], paw: [9, 5], ov: [[8, 6, 'n'], [8, 7, 'n']] },
                up: { arm: [[12, 4], [11, 4]], paw: [9, 5] },
                ear: { arm: [[12, 3], [11, 3], [10, 2], [10, 3], [9, 2], [9, 3], [8, 2], [8, 3], [7, 2], [6, 2], [5, 2], [4, 2], [3, 2]], paw: [1, 2], ov: [[0, 3, '.']] },
                brow: { arm: [[12, 3], [11, 3], [10, 2], [10, 3], [9, 2], [9, 3], [8, 2], [8, 3], [7, 3], [6, 3], [5, 3]], paw: [3, 3] },
                cheek: { arm: [[12, 3], [11, 3], [10, 3], [10, 4], [9, 3], [9, 4], [8, 3], [8, 4]], paw: [6, 3] }
            }
        },
        // 통통 치즈냥: 몸과 한 덩어리인 넓은 머리·삼각 귀, 이마 세 줄·볼·옆구리 줄무늬, 가슴 크림 V, 고리 무늬 꼬리
        chubbyCat: {
            w: 18, pal: CHEESE_PAL, line: '#2a2238', tail: 1, jump: 1, sqRows: [2, 3], wagT: 0.7,
            head: [
                '..g........g......',
                '..gpg....gpg......',
                '..ggsgssgsgg......',
                '.gggsgssgsggd.....',
                '.ssggggggggsd.....',
                '.sggeggggeggd.....',
                '.ggpggnnggpgd.....',
                '.ggggggggggdd.....'],
            body: {
                sit: [
                    '.sggccccccggsd....',
                    'gsgggccccgggsd.ss.',
                    'ssggggccggggss..g.',
                    'gggggggggggggd..s.',
                    'ssggggggggggss.gg.',
                    'gggggggggggggdss..',
                    '.ggggkgggkgggd....'],
                jump: [
                    '.sggccccccggsd....',
                    'gsgggccccgggsd.ss.',
                    'ssggggccggggss..g.',
                    'gggggggggggggd..s.',
                    'ssggggggggggss.gg.',
                    'gggggggggggggdss..',
                    '.gggg.ggg.gggd....',
                    '.ggg..ggg..ggd....']
            },
            face: {
                blink: [[5, 3, 'm'], [5, 4, 'm'], [5, 9, 'm'], [5, 10, 'm']],
                happy: [[5, 4, 'g'], [5, 9, 'g'], [4, 4, 'm'], [5, 3, 'm'], [5, 5, 'm'], [4, 9, 'm'], [5, 8, 'm'], [5, 10, 'm'], [6, 6, 'n'], [6, 7, 'n']],
                oops: [[4, 4, 'e'], [4, 9, 'e'], [6, 6, 'g'], [6, 7, 'g'], [7, 6, 'm'], [7, 7, 'm']]
            },
            full: {
                nap: [
                    '..g...g...........',
                    '.gpg.gpg..gggggg..',
                    '.gggssggg.gsgsgsgg',
                    'gggggggggggsgsgsgg',
                    'smmgggmmsggggggggd',
                    'gggcnncgggggggggd.',
                    '.gccccgggggggggggd',
                    '..dgddgddgddgddgd.',
                    '...ddgddgddgddg...']
            },
            fullBreath: 3,
            wag: [[9, 15, '.'], [8, 16, 's']],
            groom: {   // 그루밍 장면: 마른 고양이와 같은 뜻
                lift: [[14, 2, '.'], [14, 3, '.'], [14, 4, '.']],
                raise: { open: 1, arm: [[11, 1], [10, 1], [9, 1], [8, 1], [7, 1]], paw: [5, 0] },
                lick: { dy: 1, arm: [[12, 5], [11, 5]], paw: [9, 6], ov: [[8, 6, 'n'], [8, 7, 'n']] },
                up: { arm: [[12, 5], [11, 5]], paw: [9, 6] },
                ear: { arm: [[12, 1], [11, 1], [10, 1], [10, 2], [9, 1], [9, 2], [8, 1], [8, 2], [7, 1], [6, 1], [5, 1], [4, 1], [3, 1]], paw: [1, 2], ov: [[0, 2, '.']] },
                brow: { arm: [[12, 1], [11, 1], [10, 1], [10, 2], [9, 1], [9, 2], [8, 1], [8, 2], [7, 2], [6, 2], [5, 2]], paw: [3, 2] },
                cheek: { arm: [[12, 2], [11, 2], [10, 2], [10, 3], [9, 2], [9, 3], [8, 2], [8, 3]], paw: [6, 2] }
            }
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
        },
        // 호두까기 병정: 깃털 꽂은 검은 원통 모자·흰 턱수염·빨간 제복·흰 바지의 나무 인형. 등의 태엽 열쇠가 돌고, happy 표정은 경례다
        soldier: {
            w: 14, gw: 50, ox: 25, bg: 'k', tail: 1, jump: 1, line: '#0e0a0a', sqRows: [6, 7], wagT: 0.22,
            pal: { f: '#e04848', k: '#33334d', y: '#e8c15a', u: '#e8c15a', s: '#f6d2b0', e: '#111111', p: '#f29a9a', c: '#f4f4f4', m: '#7a5040', r: '#d23a3a', w: '#ffffff', b: '#ececec', n: '#3b3545', q: '#d4a83a', h: '#5a3a22' },
            head: [
                '........f.....',
                '.......ff.....',
                '....kkkkkk....',
                '....kkkkkk....',
                '....kkkkkk....',
                '....yyyyyy....',
                '....sesses....',
                '....pssssp....',
                '....cccccc....',
                '.....cccc.....'],
            body: {
                sit: [
                    '...yrrrrrry...',
                    '...rrruurrr.qq',
                    '...rrrrrrrrqq.',
                    '...rrruurrr.qq',
                    '...wbbbbbbw...',
                    '....bbbbbb....',
                    '....bb..bb....',
                    '....bb..bb....',
                    '....nn..nn....',
                    '...nnn..nnn...'],
                jump: [
                    '..wyrrrrrryw..',
                    '....rruurr..qq',
                    '....rrrrrrqqq.',
                    '....rruurr..qq',
                    '....bbbbbb....',
                    '....bbbbbb....',
                    '...bb....bb...',
                    '..bb......bb..',
                    '.nn........nn.',
                    'nnn........nnn'],
                walkA: [
                    '...yrrrrrry...',
                    '...rrruurrr.qq',
                    '...rrrrrrrrqq.',
                    '...rrruurrw.qq',
                    '...wbbbbbb....',
                    '....bbbbbb....',
                    '....nn..bb....',
                    '...nnn..bb....',
                    '........nn....',
                    '........nnn...'],
                walkB: [
                    '...yrrrrrry...',
                    '...rrruurrr.qq',
                    '...rrrrrrrrqq.',
                    '...wrruurrr.qq',
                    '....bbbbbbw...',
                    '....bbbbbb....',
                    '....bb..nn....',
                    '....bb..nnn...',
                    '....nn........',
                    '...nnn........']
            },
            face: {
                blink: [[6, 5, 'm'], [6, 8, 'm']],
                happy: [[11, 10, '.'], [12, 10, '.'], [13, 10, '.'], [14, 10, '.'], [9, 10, 'r'], [9, 11, 'r'], [8, 11, 'r'], [7, 11, 'r'], [6, 11, 'r'], [6, 10, 'r'], [5, 10, 'w'], [4, 10, 'w']],
                oops: [[8, 6, 'e'], [8, 7, 'e'], [7, 4, 's'], [7, 9, 's']]
            },
            backSwap: '', backMarks: [[6, 4, 'h'], [6, 5, 'h'], [6, 6, 'h'], [6, 7, 'h'], [6, 8, 'h'], [6, 9, 'h'], [7, 4, 'h'], [7, 5, 'h'], [7, 6, 'h'], [7, 7, 'h'], [7, 8, 'h'], [7, 9, 'h'], [8, 4, 'h'], [8, 5, 'h'], [8, 6, 'h'], [8, 7, 'h'], [8, 8, 'h'], [8, 9, 'h'], [9, 5, 'h'], [9, 6, 'h'], [9, 7, 'h'], [9, 8, 'h'], [11, 6, 'r'], [11, 7, 'r'], [13, 6, 'r'], [13, 7, 'r']],   // 뒤통수 머리칼·등의 빨간 끈
            wag: [[11, 12, '.'], [11, 13, '.'], [13, 12, '.'], [13, 13, '.'], [12, 13, 'q']]   // 등의 태엽 열쇠가 돈다(옆면↔앞면)
        },
        // 꼬마 펭귄: 진회색 머리·등, 하트 모양 흰 얼굴, 까만 점 눈·볼터치, 주황 부리·발, 빨간 목도리(끝이 바람에 펄럭)
        penguin: {
            w: 16, gw: 50, ox: 25, bg: 'k', tail: 1, jump: 1.1, line: '#161a24', sqRows: [3, 4], wagT: 0.3,
            pal: { k: '#3d4356', d: '#2a2f3d', w: '#f7f9fc', e: '#1e1e26', p: '#ffb3c4', b: '#ffa53a', o: '#ffa53a', r: '#e0474f', g: '#9aa0b0' },
            head: [
                '.....kkkkkk.....',
                '...kkkkkkkkkk...',
                '..kkkwwkkwwkkk..',
                '..kkwwwwwwwwkk..',
                '.kkwwewwwwewwkk.',
                '.kkwpwwbbwwpwkk.',
                '.kkkwwwwwwwwkkk.'],
            body: {
                sit: [
                    '..krrrrrrrrrrk..',
                    '.kkwwwwwwrrwwkk.',
                    'dkkwwwwwwrrwwkkd',
                    'dkwwwwwwwwwwwwkd',
                    '.kwwwwwwwwwwwwk.',
                    '..kwwwwwwwwwwk..',
                    '...oooo..oooo...'],
                walkA: [
                    '..krrrrrrrrrrk..',
                    'dkkwwwwwwrrwwkk.',
                    'dkkwwwwwwrrwwkkd',
                    '.kwwwwwwwwwwwwkd',
                    '.kwwwwwwwwwwwwk.',
                    '..kwwwwwwwwwwk..',
                    '..oooo.....oo...'],
                walkB: [
                    '..krrrrrrrrrrk..',
                    '.kkwwwwwwrrwwkkd',
                    'dkkwwwwwwrrwwkkd',
                    'dkwwwwwwwwwwwwk.',
                    '.kwwwwwwwwwwwwk.',
                    '..kwwwwwwwwwwk..',
                    '...oo.....oooo..'],
                jump: [
                    'd.krrrrrrrrrrk.d',
                    'dkkwwwwwwrrwwkkd',
                    '.kkwwwwwwrrwwkk.',
                    '.kwwwwwwwwwwwwk.',
                    '.kwwwwwwwwwwwwk.',
                    '..kwwwwwwwwwwk..',
                    '....oo....oo....']
            },
            face: {
                blink: [[4, 5, 'g'], [4, 10, 'g']],
                happy: [[3, 5, 'e'], [4, 4, 'e'], [4, 5, 'w'], [4, 6, 'e'], [3, 10, 'e'], [4, 9, 'e'], [4, 10, 'w'], [4, 11, 'e']],
                oops: [[6, 7, 'b'], [6, 8, 'b'], [5, 4, 'w'], [5, 11, 'w']]
            },
            wag: [[8, 9, 'w'], [8, 10, 'w'], [9, 9, 'w'], [9, 10, 'w'], [7, 14, 'r'], [7, 15, 'r'], [8, 15, 'r']],   // 목도리 끝이 옆으로 날림
            backSwap: 'webpg', backMarks: []
        },
        // 솜뭉치 토끼: 짧은 귀(안쪽 분홍)·큰 머리·까만 점 눈·볼터치·작은 몸·동글 꼬리. 깡총 걸을 때 뒤쪽 귀가 꿈틀
        bunny: {
            w: 14, gw: 50, ox: 25, bg: 'w', tail: 1, jump: 1.3, line: '#2a2a33', sqRows: [1, 2], wagT: 0.45,
            pal: { w: '#ffffff', s: '#e4e0ec', p: '#ffadc0', e: '#2d2a33', m: '#b25a6a' },
            head: [
                '...ww....ww...',
                '..wppw..wppw..',
                '..wppw..wppw..',
                '..wwwwwwwwww..',
                '.wwwwwwwwwwww.',
                '.wwewwwwwweww.',
                '.wpwwmwwmwwpw.',
                '.wwwwwmmwwwww.',
                '..wwwwwwwwww..'],
            body: {
                sit: [
                    '..wwwwwwwwww..',
                    '.wwwwwwwwwwwss',
                    '.wwwwwwwwwwwss',
                    '..wwwwwwwwww..',
                    '..wwww..wwww..'],
                jump: [
                    '..wwwwwwwwww..',
                    '.wwwwwwwwwwwss',
                    '..wwwwwwwwwwss',
                    '.www......www.',
                    'ww..........ww']
            },
            face: {
                blink: [[5, 3, 's'], [5, 10, 's']],
                happy: [[4, 3, 'e'], [5, 2, 'e'], [5, 3, 'w'], [5, 4, 'e'], [4, 10, 'e'], [5, 9, 'e'], [5, 10, 'w'], [5, 11, 'e']],
                oops: [[6, 5, 'w'], [6, 8, 'w'], [7, 6, 'e'], [7, 7, 'e'], [6, 2, 'w'], [6, 11, 'w']]
            },
            wag: [[0, 9, '.'], [0, 10, '.'], [1, 12, 'w']],   // 뒤쪽 귀 끝이 꿈틀
            backSwap: 'epm', backMarks: []
        },
        // 아기 티라노: 큰 머리·짧은 팔·크림색 배·주황 등 돌기. 옆모습이라 빙글 돌 때 얼굴을 지우지 않는다(backSwap 없음)
        // breath: 'fire' 표정일 때 입(at: 행, 열) 앞에 붙는 불 그림. 작은 불 → 중간 → 큰 불 두 장을 번갈아
        rex: {
            w: 22, gw: 50, ox: 25, tail: 1, jump: 1, line: '#173a2c', sqRows: [3, 4], wagT: 0.35,
            pal: { g: '#5fc46b', d: '#3f9e58', l: '#8fe08c', c: '#fff0c2', y: '#ecd592', o: '#ff9d42', e: '#1c2430', h: '#ffffff', p: '#ff9fa8', m: '#2b5f42', r: '#c7353f', t: '#ffffff', n: '#2f7d48' },
            head: [
                '....gllllggg..........',
                '..gglllgggggoo........',
                '.gggggggggggg.........',
                '.ggggheeggggggoo......',
                'gngggeeeggggggo.......',
                'gggggeeegggggg........',
                'gggggggggppgggoo......',
                'mmmmmmmmgppgggo.......',
                '.tcctccggggggg........'],
            body: {
                sit: [
                    '..ccccgggggggo........',
                    '.....ccgggggggo.......',
                    '..ggggcccggggggo...dg.',
                    '..g..ccccgggggggo..gg.',
                    '.....ccccggggggggggg..',
                    '.....yccccgggggggggd..',
                    '......yccggggggggd....',
                    '......gggg.dgggg......',
                    '.....ggggg.ggggg......'],
                walkA: [
                    '..ccccgggggggo........',
                    '.....ccgggggggo.......',
                    '..ggggcccggggggo...dg.',
                    '..g..ccccgggggggo..gg.',
                    '.....ccccggggggggggg..',
                    '.....yccccgggggggggd..',
                    '.....gyccggggggggd....',
                    '....gggg....dgggg.....',
                    '...gggg.......ddd.....'],
                walkB: [
                    '..ccccgggggggo........',
                    '.....ccgggggggo.......',
                    '..ggggcccggggggo..dg..',
                    '..g..ccccgggggggo.gg..',
                    '.....ccccggggggggggg..',
                    '.....yccccgggggggggd..',
                    '......yccggggggggd....',
                    '.......ddggggg........',
                    '.......dggggg.........'],
                jump: [
                    '..ccccgggggggo........',
                    '.g...ccgggggggo.......',
                    '..ggggcccggggggo...dg.',
                    '.....ccccgggggggo..gg.',
                    '.....ccccggggggggggg..',
                    '.....yccccggggggggd...',
                    '....ggyccggggggggd....',
                    '...ggg......dgggg.....',
                    '...gg.........ggg.....']
            },
            face: {
                blink: [[3, 5, 'g'], [3, 6, 'g'], [3, 7, 'g'], [4, 5, 'g'], [4, 6, 'g'], [4, 7, 'g'], [5, 5, 'e'], [5, 6, 'e'], [5, 7, 'e']],
                happy: [[3, 5, 'g'], [3, 6, 'e'], [3, 7, 'g'], [4, 5, 'e'], [4, 6, 'g'], [4, 7, 'e'], [5, 5, 'g'], [5, 6, 'g'], [5, 7, 'g'], [8, 1, 'r'], [8, 2, 'r'], [8, 3, 'r'], [8, 4, 'r'], [8, 5, 'r'], [8, 6, 'r']],
                oops: [[7, 0, 'g'], [7, 1, 'g'], [7, 2, 'm'], [7, 3, 'm'], [7, 4, 'g'], [7, 5, 'g'], [7, 6, 'g'], [7, 7, 'g'], [8, 1, 'g'], [8, 2, 'm'], [8, 3, 'm'], [8, 4, 'g'], [8, 5, 'c'], [8, 6, 'c']],
                puff: [[5, 9, 'p'], [5, 10, 'p'], [6, 8, 'p'], [6, 11, 'p'], [7, 8, 'p'], [7, 11, 'p'], [8, 9, 'p'], [8, 10, 'p'], [3, 5, 'g'], [3, 6, 'g'], [3, 7, 'g'], [4, 5, 'g'], [4, 6, 'g'], [4, 7, 'g'], [5, 5, 'e'], [5, 6, 'e'], [5, 7, 'e'], [8, 1, 'c'], [8, 4, 'c']],
                fire: [[7, 0, 't'], [7, 1, 'r'], [7, 2, 't'], [7, 3, 'r'], [7, 4, 'r'], [7, 5, 'r'], [7, 6, 'r'], [8, 0, 'r'], [8, 1, 'r'], [8, 2, 'r'], [8, 3, 'r'], [8, 4, 'r'], [8, 5, 'r'], [9, 1, 'c'], [9, 0, 'c'], [3, 5, 'g'], [3, 6, 'g'], [4, 5, 'g'], [4, 6, 'e']]
            },
            wag: [[11, 19, '.'], [11, 20, '.'], [12, 19, '.'], [12, 20, '.'], [13, 20, 'g'], [14, 20, 'g']],
            backSwap: '', backMarks: [],
            breath: {
                at: [8, 0], pal: { r: '#f2482f', o: '#ff8a2b', y: '#ffd23f', w: '#fff6c9' },
                art: [
                    ['.r..', 'royy', '.roo'],
                    ['...r....', '.rrooo..', 'rrooyyy.', 'rooyyyww', '.rrooyy.', '...rr...'],
                    ['..r...rr......', '....rrroo.....', '.rrrrooooyy...', 'r.rrooyyyyyyy.', '.rrooyyyywwwww', 'rrrooyyyyyyww.', '..rrroooyyy...', '.r..rrrooo....', '......rr......'],
                    ['......r.......', '.r..rrrro.....', '...rrooooyy...', '.rrrooyyyyyyy.', 'rrooyyyywwwwww', '.rrrooyyyyyww.', 'r..rrooooyy...', '....rrrroo....', '..r...r.......']]
            }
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
        puff: pose({ face: 'puff', sq: -1 }), fire: pose({ face: 'fire' }),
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
        [['sit', 1.5, 'io', 0, 0, { dir: 1 }], ['groom', 5, 'hold'], ['sit', 1, 'io'], ['sit', 1.5, 'snap', 0, 0, { dir: -1 }], ['nap', 4, 'io'], ['sit', .8, 'io'], ['content', 1.2, 'hold']],
        [].concat([['groom', 4, 'hold'], ['sit', .8, 'io', 0, 0, { dir: 1 }]], STRETCH, [['content', 1, 'hold'], ['sit', 1, 'snap', 0, 0, { dir: -1 }], ['content', 1, 'hold']]),
        [].concat([['groom', 2.5, 'hold'], ['sit', .4, 'io']], STRETCH, pounce(1), [['content', 1, 'hold']]),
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

    // 호두까기 병정: 2칸씩 딱딱 끊어 통통 행진(걸음마다 다리를 바꿔 딛는다), 끝에서 차렷·경례·빙글. happy 표정이 경례다
    function march(from, to, pose, b) {
        var out = [], dir = to > from ? 1 : -1;
        for (var x = from + dir * 2; dir > 0 ? x <= to : x >= to; x += dir * 2) out.push([pose || 'trot', b || .5, 'snap', 1, 0, { sx: x, dir: dir, lean: 0 }]);
        return out;
    }
    function attention(x) {   // 차렷 → 경례 → 제자리 한 바퀴(뒤로 돌아)
        return [['step', .5, 'snap', 0, 0, { sx: x }], ['happy', 1.2, 'snap'], ['step', .4, 'snap'], ['step', .9, 'io', 0, 1]];
    }
    function vault(x, h, n) {   // 웅크렸다 다리 쫙 벌리고 뛰며 n 바퀴
        return [['crouch', .35, 'snap'], ['hop', .9, 'io', h, n, { sx: x }], ['land', .35, 'snap']];
    }
    var SOLDIER_R = [
        [].concat(march(0, 12), attention(12), march(12, -12), attention(-12), march(-12, 0), [['happy', 1, 'snap', 0, 0, { sx: 0 }], ['step', .5, 'snap']]),
        [].concat(march(0, 12, 'trot', .4), [['happy', .8, 'snap']], march(12, -12, 'chase', .4), vault(-12, 4, 0), march(-12, 0, 'trot', .4), [['happy', .8, 'snap'], ['step', .4, 'snap']]),
        [].concat(march(0, 12, 'trot', .35), vault(12, 7, 1), [['happy', .7, 'snap']], march(12, -12, 'chase', .35), vault(-12, 7, 1), [['happy', .7, 'snap']], march(-12, 0, 'trot', .35)),
        [].concat(vault(12, 9, 1), [['happy', .6, 'back']], vault(-12, 10, 1), [['happy', .6, 'back']], vault(0, 11, 2), [['happy', .8, 'back'], ['happy', .4, 'hold']])
    ];
    var SOLDIER_ONE = { Enter: vault(null, 10, 1).concat([['happy', .8, 'snap'], ['sit', .4, 'io', 0, 0, { sx: null }]]), Backspace: ONE.Backspace, bow: ONE.bow };   // Enter: 높이 빙글 뛰고 경례
    CHARS.soldier.R = SOLDIER_R;
    CHARS.soldier.one = SOLDIER_ONE;

    // 펭귄: 뒤뚱뒤뚱 오간다(걸음마다 발을 바꿔 디디며 몸이 통 들린다). 콤보가 오르면 빨리 걷고, 끝에서 날개를 펴고 뛴다.
    // lean 은 몸을 돌리지 않고 위쪽만 옆으로 미는 값이라, 걸음마다 좌우로 번갈아 주면 몸통이 S 자로 꿈틀거려 쓰지 않는다
    function waddle(from, to, b) {
        var out = [], dir = to > from ? 1 : -1;
        for (var x = from + dir * 2; dir > 0 ? x <= to : x >= to; x += dir * 2) out.push(['trot', b, 'io', 1, 0, { sx: x, dir: dir }]);
        out.push(['sit', b, 'io', 0, 0, { sx: to }]);
        return out;
    }
    function flap(x, h, n, dir) { return [['crouch', .3, 'snap'], ['hop', .8, 'io', h, n, { sx: x, dir: dir }], ['land', .3, 'snap']]; }   // 날개 펴고 뛰기
    var PENG_R = [
        [].concat(waddle(0, 12, .45), [['content', .8, 'hold', 0, 0, { dir: -1 }]], waddle(12, -12, .45), [['content', .8, 'hold', 0, 0, { dir: 1 }]],
            waddle(-12, 0, .45), [['happy', 1, 'io'], ['sit', .4, 'snap']]),
        [].concat(waddle(0, 12, .32), flap(12, 4, 0, -1), waddle(12, -12, .32), flap(-12, 4, 0, 1), waddle(-12, 0, .32), [['happy', .8, 'io']]),
        [].concat(waddle(0, 12, .26), flap(12, 7, 1, -1), waddle(12, -12, .26), flap(-12, 7, 1, 1), waddle(-12, 0, .26), [['happy', .8, 'io']]),
        [].concat(waddle(0, 12, .22), flap(12, 9, 1, -1), waddle(12, -12, .22), flap(-12, 9, 1, 1),
            [['crouch', .3, 'snap'], ['hop', 1.1, 'io', 11, 2, { sx: 0 }], ['land', .5, 'snap'], ['happy', .8, 'back'], ['happy', .4, 'hold']])
    ];
    CHARS.penguin.R = PENG_R;
    CHARS.penguin.one = { Enter: [].concat(flap(null, 10, 1), [['happy', .8, 'io'], ['sit', .4, 'io', 0, 0, { sx: null }]]), Backspace: ONE.Backspace, bow: ONE.bow };   // Enter: 날개 펴고 높이 빙글
    // 토끼: 개구리처럼 콩콩(깡총) 오간다
    CHARS.bunny.R = CHARS.frog.R;
    CHARS.bunny.one = ONE;

    // 아기 티라노: 쿵쿵 오가다가 숨을 들이쉬고 불을 뿜는다. 불은 무대 안에 들어오게 가운데나 끝에서 안쪽을 보고 뿜는다
    function stomp(from, to, b) {
        var out = [], dir = to > from ? 1 : -1;
        for (var x = from + dir * 2; dir > 0 ? x <= to : x >= to; x += dir * 2) out.push(['trot', b, 'io', 1, 0, { sx: x, dir: dir }]);
        return out;
    }
    function breathe(x, dir, b) { return [['puff', .9, 'io', 0, 0, { sx: x, dir: dir }], ['fire', b, 'snap'], ['happy', .7, 'back']]; }
    CHARS.rex.R = [
        [].concat(stomp(0, 12, .45), [['sit', .6, 'snap', 0, 0, { sx: 12, dir: -1 }], ['happy', .8, 'back']], stomp(12, -12, .45), breathe(-12, 1, 1.6), stomp(-12, 0, .45)),
        [].concat(stomp(0, 12, .34), breathe(12, -1, 1.8), stomp(12, -12, .34), breathe(-12, 1, 1.8), stomp(-12, 0, .34)),
        [].concat(stomp(0, 12, .27), vault(12, 6, 1), breathe(12, -1, 2.2), stomp(12, -12, .27), vault(-12, 6, 1), breathe(-12, 1, 2.2), stomp(-12, 0, .27)),
        [].concat(vault(12, 8, 1), breathe(12, -1, 2.4), vault(-12, 9, 1), breathe(-12, 1, 2.4), vault(0, 10, 2), [['happy', .8, 'back'], ['happy', .4, 'hold']])
    ];
    CHARS.rex.one = {   // Enter: 가운데로 콩 뛰어 불 뿜기 · 고비: 꾸벅 대신 큰 불
        Enter: [['hop', .6, 'io', 3, 0, { sx: 0 }], ['puff', .5, 'snap'], ['fire', 2, 'snap'], ['sit', .4, 'io', 0, 0, { sx: null }]],
        Backspace: ONE.Backspace,
        bow: [['hop', .8, 'io', 7, 1, { sx: 0 }], ['puff', .8, 'snap'], ['fire', 3.6, 'snap'], ['happy', .8, 'back'], ['sit', .4, 'io', 0, 0, { sx: null }]]
    };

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
    function drawAnimal(cells, ch, p, spin, air, face, frame, dir, extra, flame) {
        var full = Array.isArray(frame) ? frame : ch.full && ch.full[frame];   // 그루밍 장면(배열)과 통그림은 머리 붙이기·표정·덧그림 없이 숨쉬기(등 1칸)만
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
        (c > .9 && flame || []).forEach(function (row, j) {   // 불(도는 동안에는 쉰다): 외곽선 없이 입 앞 칸에 붙인다(그림은 왼쪽을 보고 있어 왼쪽으로 뻗는다)
            var y = -1 - (H - 1 - ch.breath.at[0]) - lift + j - Math.floor(flame.length / 2);
            for (i = 0; i < row.length; i++) {
                var fc = ch.breath.at[1] - row.length + i;
                if (row[i] !== '.') cells.set((x0 + sx + (flip ? W - 1 - fc : fc)) + ',' + y, ch.breath.pal[row[i]]);
            }
        });
        return { x: x0 + nw - 4 + sx, y: -H + 1 - lift };
    }

    // 그루밍: 앞발 들기 → 고개 숙여 핥기 ×3 → 그 발로 귀 뒤·이마·볼 쓸기 ×2. [장면, 초] 를 차례로(끝나면 처음부터)
    var GROOM_SEQ = [['raise', .35], ['lick', .16], ['up', .16], ['lick', .16], ['up', .16], ['lick', .16], ['up', .16],
        ['ear', .14], ['brow', .12], ['cheek', .18], ['ear', .14], ['brow', .12], ['cheek', .18]];
    var GROOM_T = GROOM_SEQ.reduce(function (a, s) { return a + s[1]; }, 0);
    // 그루밍 시작 후 gt 초의 장면을 한 장 그림(행 문자열)으로 만든다. 고개 숙이기·감은 눈·앞다리(둘레 선)·혀까지 그려 넣는다
    function groomRows(ch, gt) {
        var gm = ch.groom, t = gt % GROOM_T, i = 0;
        while (t >= GROOM_SEQ[i][1]) t -= GROOM_SEQ[i++][1];
        var sc = gm[GROOM_SEQ[i][0]], dy = sc.dy || 0, rows = [];
        for (i = 0; i < dy; i++) rows.push(new Array(ch.w + 1).join('.'));
        rows = rows.concat(ch.head, ch.body.sit.slice(dy)).map(function (r) { return r.split(''); });
        var put = function (list, oy) { (list || []).forEach(function (q) { if (rows[q[0] + oy]) rows[q[0] + oy][q[1]] = q[2]; }); };
        put(gm.lift, 0);
        if (!sc.open) put(ch.face.blink, dy);
        var p = sc.paw, limb = sc.arm.concat([[p[0], p[1]], [p[0], p[1] + 1], [p[0] + 1, p[1]], [p[0] + 1, p[1] + 1]]), on = {};
        limb.forEach(function (q) { on[q] = 1; });
        limb.forEach(function (q) {   // 앞다리 둘레의 몸·얼굴 칸에 선을 긋는다(빈칸 쪽은 원래 외곽선이 그린다)
            [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
                var r = q[0] + d[0], c = q[1] + d[1];
                if (!on[[r, c]] && rows[r] && rows[r][c] && rows[r][c] !== '.') rows[r][c] = 'o';
            });
        });
        limb.forEach(function (q) { rows[q[0]][q[1]] = q[0] === p[0] && q[1] - p[1] >= 0 && q[1] - p[1] <= 1 ? 'q' : 'g'; });   // 발 윗줄만 밝게
        put(sc.ov, 0);
        return rows.map(function (r) { return r.join(''); });
    }

    // 불 뿜는 구간의 진행(0~1)에 맞는 불 그림: 커졌다가 일렁이고 끝에서 사그라든다
    function flameArt(ch, p, t) {
        return ch.breath.art[p < .06 || p > .94 ? 0 : p < .14 || p > .86 ? 1 : 2 + Math.floor(t / 0.09) % 2];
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
            air: 0, airFrom: 0, gt: 0, spin: 0, spinFrom: 0, spinTo: 0, dir: 1, E: 0, sweat: 0 };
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
            st.seg = seg; st.t = 0; st.gt = 0; st.tp = tp; st.airFrom = st.air;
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
                st.gt += dt;   // 구간 시작 후 흐른 초(그루밍 장면 고르기)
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
            if (active && ch.pant && !ap.face && Math.floor(t / 0.25) % 2) extra = extra.concat(ch.pant);   // 헥헥
            if (frame === 'walk') {   // 걸음: 2칸 움직일 때마다 발을 바꿔 디딘다. 제자리 빙글은 시간으로
                var ph = Math.floor(Math.abs(st.sx) / 2) + (st.seg && st.seg[0] === 'chase' ? Math.floor(t / 0.12) : 0);
                frame = ph % 2 ? 'walkA' : 'walkB';
            }
            if (ap.f === 'nap') p.sq = Math.floor(t / 1.2) % 2;   // 또아리: 천천히 숨쉬기
            if (ap.f === 'groom' && ch.groom) frame = groomRows(ch, st.gt);
            var cells = new Map();
            var head = drawAnimal(cells, ch, p, st.spin, st.air, face, frame, st.dir, extra, ap.face === 'fire' ? flameArt(ch, st.t, t) : null);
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

    window.__APM_PET = { create: create, ids: Object.keys(CHARS) };   // ids: 랜덤(combo.character random)이 고를 목록
})();
