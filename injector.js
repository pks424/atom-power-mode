// workbench.html 주입/제거 + product.json 체크섬 동기화.
// vscode API에 의존하지 않는다 — 확장 본체(extension.js)와 uninstall 훅(uninstall.js)이 함께 쓴다.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const START = '<!-- !! ATOM-POWER-MODE-START !! -->';
const END = '<!-- !! ATOM-POWER-MODE-END !! -->';
// CSP(script-src 'self', unsafe-inline 없음)가 적용된 최신 workbench에서도 동작하도록
// 인라인 스크립트가 아니라 workbench.html 옆에 놓는 외부 파일을 참조한다.
const JS_NAME = 'atom-power-mode.js';
// 설정은 스크립트와 따로 이 JSON 에 쓴다. 창 다시 로드는 스크립트를 캐시에서 다시 쓰지만(디스크 변경이 안 보임),
// 스크립트가 fetch(cache: 'no-store') 로 읽는 JSON 은 매번 디스크에서 읽으므로 설정 변경이 다시 로드만으로 반영된다.
const CONFIG_NAME = 'atom-power-mode.json';
// 블록 한 줄 전체(앞 들여쓰기·뒤 개행 포함). 1.0.3 이하의 여러 줄 블록도 함께 매칭된다.
const BLOCK_RE = /[\t ]*<!-- !! ATOM-POWER-MODE-START !! -->[\s\S]*?<!-- !! ATOM-POWER-MODE-END !! -->[\t ]*\r?\n?/;

function workbenchPath(appRoot) {
    const base = path.join(appRoot, 'out', 'vs', 'code');
    const candidates = [
        'electron-browser/workbench/workbench.html',
        'electron-sandbox/workbench/workbench.html',
        'electron-browser/workbench/workbench.esm.html',
        'electron-sandbox/workbench/workbench.esm.html'
    ].map(function (p) { return path.join(base, p.replace(/\//g, path.sep)); });
    return candidates.find(fs.existsSync);
}

function stripBlock(html) {
    return html.replace(BLOCK_RE, '');
}

// </head> 줄 앞에 같은 들여쓰기·같은 개행 문자로 한 줄을 끼워 넣는다.
// 기존 내용은 한 바이트도 건드리지 않으므로 stripBlock 하면 원본과 바이트 단위로 같아진다.
function injectBlock(html) {
    const at = html.indexOf('</head>');
    if (at < 0) return html;
    const eol = html.indexOf('\r\n') >= 0 ? '\r\n' : '\n';
    const lineStart = html.lastIndexOf('\n', at) + 1;
    const before = html.slice(lineStart, at);
    const ownLine = /^[\t ]*$/.test(before);
    const insertAt = ownLine ? lineStart : at;
    const line = (ownLine ? before : '') + START + '<script src="./' + JS_NAME + '"></script>' + END + eol;
    return html.slice(0, insertAt) + line + html.slice(insertAt);
}

// VSCode는 시작 시 product.json의 checksums와 핵심 파일 해시를 비교해 "설치가 손상된 것 같습니다" 경고를 띄운다.
// workbench.html의 현재 해시(sha256 base64, '=' 제거)로 해당 값만 문자열 치환해 경고를 없앤다.
// 주입 해제 시 html이 원본으로 돌아가므로 같은 계산으로 원래 해시가 복원된다.
function syncChecksum(appRoot, file) {
    const productFile = path.join(appRoot, 'product.json');
    const key = path.relative(path.join(appRoot, 'out'), file).replace(/\\/g, '/');
    const text = fs.readFileSync(productFile, 'utf8');
    const current = (JSON.parse(text).checksums || {})[key];
    if (!current) return;
    const actual = crypto.createHash('sha256').update(fs.readFileSync(file)).digest('base64').replace(/=+$/, '');
    if (current === actual) return;
    fs.writeFileSync(productFile, text.replace('"' + current + '"', '"' + actual + '"'), 'utf8');
}

// 주입 상태를 원하는 상태로 동기화. 쓰기 실패 시 예외를 그대로 던진다.
// js: 주입할 스크립트 내용, null이면 제거. config: 스크립트가 읽을 설정 JSON 문자열(js 가 null 이면 무시하고 지움).
// 반환: 'html'(workbench.html이 바뀜 → 체크섬도 바뀜, 재시작) / 'js'(스크립트가 바뀜, 재시작) / 'config'(설정만 바뀜, 창 다시 로드) / false(변경 없음)
function sync(appRoot, js, config) {
    const file = workbenchPath(appRoot);
    if (!file) throw Object.assign(new Error('workbench.html not found'), { code: 'NOWORKBENCH' });
    const jsFile = path.join(path.dirname(file), JS_NAME);
    const configFile = path.join(path.dirname(file), CONFIG_NAME);
    const original = fs.readFileSync(file, 'utf8');
    let html = stripBlock(original);
    if (js !== null) html = injectBlock(html);

    let changed = false;
    if (js !== null && config != null) {
        const currentConfig = fs.existsSync(configFile) ? fs.readFileSync(configFile, 'utf8') : null;
        if (currentConfig !== config) {
            fs.writeFileSync(configFile, config, 'utf8');
            changed = 'config';
        }
    } else if (fs.existsSync(configFile)) {
        fs.unlinkSync(configFile);
        changed = 'config';
    }
    if (js !== null) {
        const currentJs = fs.existsSync(jsFile) ? fs.readFileSync(jsFile, 'utf8') : null;
        if (currentJs !== js) {
            fs.writeFileSync(jsFile, js, 'utf8');
            changed = 'js';
        }
    } else if (fs.existsSync(jsFile)) {
        fs.unlinkSync(jsFile);
        changed = 'js';
    }
    if (html !== original) {
        fs.writeFileSync(file, html, 'utf8');
        changed = 'html';
    }
    syncChecksum(appRoot, file);
    return changed;
}

// ---------- Claude Code 웹뷰(webview/index.js) ----------
// Claude Code 패널은 출처가 다른 웹뷰라 workbench 주입이 닿지 않는다.
// 웹뷰가 nonce 로 불러오는 webview/index.js 끝에 표식 블록을 덧붙이고, 해제 시 그 블록만 정확히 떼어 원본 바이트로 되돌린다.
const CC_START = '/* !! ATOM-POWER-MODE-CLAUDE-START !! */';
const CC_END = '/* !! ATOM-POWER-MODE-CLAUDE-END !! */';
const CC_LEAD = '\n;\n';
const CC_TAIL = '\n';

function claudeIndexPath(extensionPath) {
    return path.join(extensionPath, 'webview', 'index.js');
}

function stripClaude(src) {
    const s = src.indexOf(CC_START);
    if (s < 0) return src;
    const e = src.indexOf(CC_END, s);
    if (e < 0 || src.indexOf(CC_START, s + 1) >= 0) throw new Error('Claude Code index.js: atom-power-mode markers are broken');
    const from = src.slice(s - CC_LEAD.length, s) === CC_LEAD ? s - CC_LEAD.length : s;
    let to = e + CC_END.length;
    if (src.startsWith(CC_TAIL, to)) to += CC_TAIL.length;
    return src.slice(0, from) + src.slice(to);
}

// 같은 파일을 고치는 claude-code-chat-colors 확장과 같은 잠금 폴더를 써서, 동시에 써서 한쪽 변경이 사라지는 일을 막는다.
function withLock(file, fn) {
    const lock = file + '.claude-chat-colors.lock';
    const deadline = Date.now() + 3000;
    const pause = new Int32Array(new SharedArrayBuffer(4));
    for (;;) {
        try { fs.mkdirSync(lock); break; } catch (e) {
            if (e.code !== 'EEXIST') throw e;
            // 비정상 종료로 남은 잠금(10초 넘음)은 치운다
            try { if (Date.now() - fs.statSync(lock).mtimeMs > 10000) { fs.rmdirSync(lock); continue; } } catch (_) { /* 다른 쪽이 방금 풀었음 */ }
            if (Date.now() >= deadline) throw new Error('Claude Code index.js is locked by another window');
            Atomics.wait(pause, 0, 0, 35);
        }
    }
    try { return fn(); } finally { try { fs.rmdirSync(lock); } catch (_) { /* 원래 오류를 가리지 않음 */ } }
}

// js: 덧붙일 스크립트, null 이면 제거. 반환: 파일이 바뀌었는지
function syncClaude(file, js) {
    if (!file || !fs.existsSync(file)) return false;
    return withLock(file, function () {
        const original = fs.readFileSync(file, 'utf8');
        const block = js === null ? null : CC_LEAD + CC_START + '\n' + js.trim() + '\n' + CC_END + CC_TAIL;
        // 같은 블록이 이미 있으면 위치가 끝이 아니어도 그대로 둔다.
        // chat-colors 확장도 시작할 때마다 자기 블록을 끝으로 옮기므로, 끝으로 다시 옮기면 서로 번갈아 고쳐 쓰고 매번 다시 로드 안내가 뜬다.
        if (block !== null && original.indexOf(block) >= 0 && original.indexOf(CC_START) === original.lastIndexOf(CC_START)) return false;
        const base = stripClaude(original);
        const next = js === null ? base : base + block;
        if (next === original) return false;
        const tmp = file + '.' + process.pid + '.apm.tmp';
        fs.writeFileSync(tmp, next, 'utf8');
        fs.renameSync(tmp, file);
        return true;
    });
}

// uninstall 훅에는 vscode API가 없어 appRoot를 알 수 없으므로, 주입 시 확장 폴더 밖(~/.vscode)에 기록해 둔다.
function statePath(extensionPath) {
    return path.join(extensionPath, '..', '..', 'atom-power-mode.json');
}

module.exports = {
    START: START, END: END, JS_NAME: JS_NAME, CONFIG_NAME: CONFIG_NAME,
    workbenchPath: workbenchPath, stripBlock: stripBlock, injectBlock: injectBlock,
    syncChecksum: syncChecksum, sync: sync, statePath: statePath,
    claudeIndexPath: claudeIndexPath, stripClaude: stripClaude, syncClaude: syncClaude
};
