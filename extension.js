// Atom Power Mode — workbench.html에 캔버스 파티클 엔진을 주입/관리하는 확장
const vscode = require('vscode');
const fs = require('fs');
const path = require('path');
const injector = require('./injector');
const restart = require('./restart');

// 한국어 UI면 한글, 그 외는 영어
function t(ko, en) {
    return vscode.env.language.indexOf('ko') === 0 ? ko : en;
}

// particleShape=image 용 그림 파일을 data URL 로 읽는다(워크벤치·Claude Code 웹뷰 CSP 모두 img-src data: 허용).
// 경로가 비었거나, 못 읽거나, 1MB 를 넘거나, 그림 형식이 아니면 null → 사각형으로 튄다
const IMAGE_TYPES = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const IMAGE_MAX_BYTES = 1024 * 1024;
// 크기·개수 한도로 건너뛴 그림 { file, why: 'size'|'count'|'total', mb } — buildConfig 마다 새로 모으고, apply 뒤 알림에 쓴다
let skippedImages = [];
function imageDataUrl(file) {
    if (!file) return null;
    const mime = IMAGE_TYPES[path.extname(file).toLowerCase()];
    if (!mime) return null;
    try {
        const size = fs.statSync(file).size;
        if (size > IMAGE_MAX_BYTES) {
            skippedImages.push({ file: file, why: 'size', mb: (size / 1024 / 1024).toFixed(1) });
            return null;
        }
        return 'data:' + mime + ';base64,' + fs.readFileSync(file).toString('base64');
    } catch (e) {
        return null;
    }
}

// particleImage 가 폴더면 안의 그림 파일을 이름순으로 최대 20장, data URL 합계 4MB 까지 읽는다(주입 스크립트가 너무 커지지 않게).
// 파일이면 그 그림 하나. 읽은 그림이 없으면 null
const IMAGE_DIR_MAX_FILES = 20;
const IMAGE_DIR_MAX_CHARS = 4 * 1024 * 1024;
function imageDataUrls(target) {
    if (!target) return null;
    let files;
    try {
        files = fs.statSync(target).isDirectory()
            ? fs.readdirSync(target).sort().map(function (name) { return path.join(target, name); })
            : [target];
    } catch (e) {
        return null;
    }
    const urls = [];
    let total = 0;
    let stop = null; // 한도에 걸린 뒤 남은 그림 파일은 이유와 함께 건너뜀 목록에만 담는다
    for (const file of files) {
        if (!stop && urls.length >= IMAGE_DIR_MAX_FILES) stop = 'count';
        if (stop) {
            if (IMAGE_TYPES[path.extname(file).toLowerCase()]) skippedImages.push({ file: file, why: stop });
            continue;
        }
        const url = imageDataUrl(file);
        if (!url) continue;
        if (total + url.length > IMAGE_DIR_MAX_CHARS) {
            stop = 'total';
            skippedImages.push({ file: file, why: stop });
            continue;
        }
        total += url.length;
        urls.push(url);
    }
    return urls.length ? urls : null;
}

// 고비 연출: 새 설정(combo.milestoneEffect)을 직접 정했으면 그 값, 아니면 예전 설정 combo.milestones=false 를 끔으로 존중, 그 외는 기본값(subtle)
function milestoneEffect(c) {
    const i = c.inspect('combo.milestoneEffect') || {};
    const set = i.workspaceFolderValue !== undefined || i.workspaceValue !== undefined || i.globalValue !== undefined;
    if (!set && c.get('combo.milestones') === false) return 'off';
    return c.get('combo.milestoneEffect');
}

function buildConfig() {
    const c = vscode.workspace.getConfiguration('atomPowerMode');
    skippedImages = [];
    return {
        particleCount: c.get('particleCount'),
        particleSize: c.get('particleSize'),
        gravity: c.get('gravity'),
        maxParticles: c.get('maxParticles'),
        colorMode: c.get('colorMode'),
        particleShape: c.get('particleShape'),
        particleImage: c.get('particleShape') === 'image' ? imageDataUrls(c.get('particleImage')) : null,
        keyEffects: c.get('keyEffects'),
        shake: {
            enabled: c.get('shake.enabled'),
            intensity: c.get('shake.intensity'),
            duration: c.get('shake.duration'),
            minCombo: c.get('shake.minCombo')
        },
        combo: {
            enabled: c.get('combo.enabled'),
            timeout: c.get('combo.timeout'),
            activationThreshold: c.get('combo.activationThreshold'),
            exclamations: c.get('combo.exclamations'),
            exclamationLanguage: c.get('combo.exclamationLanguage'),
            exclamationStyle: c.get('combo.exclamationStyle'),
            milestoneEffect: milestoneEffect(c)
        }
    };
}

function readCore(ctx) {
    return fs.readFileSync(path.join(ctx.extensionPath, 'core', 'powermode-core.js'), 'utf8');
}

// Claude Code 웹뷰용: 설정을 스크립트 안에 넣는다(웹뷰는 웹뷰 다시 로드로 새 스크립트를 읽는다)
function buildJs(ctx, claude) {
    return (claude ? 'window.__APM_HOST = "claude";\n' : '') +
        'window.__APM_CONFIG = ' + JSON.stringify(buildConfig()) + ';\n' +
        'window.__APM_EXCLAMATIONS = ' + JSON.stringify(EXCLAMATIONS) + ';\n' + readCore(ctx);
}

// 워크벤치용: 스크립트에는 설정을 넣지 않고, 옆의 설정 JSON 을 캐시 없이 읽은 뒤 코어를 실행한다.
// 그래서 설정만 바뀌면 스크립트는 그대로이고 창 다시 로드로 반영된다. 설정을 못 읽으면 기본값으로 동작한다.
const WORKBENCH_JS_TAIL = '\n};\n' +
    'fetch("./' + injector.CONFIG_NAME + '", { cache: "no-store" })\n' +
    '    .then(function (r) { return r.json(); })\n' +
    '    .then(function (c) { window.__APM_CONFIG = c; }, function () { /* 기본값으로 */ })\n' +
    '    .then(function () { window.__APM_START(); });\n';
function buildWorkbench(ctx) {
    const head = 'window.__APM_EXCLAMATIONS = ' + JSON.stringify(EXCLAMATIONS) + ';\nwindow.__APM_START = function () {\n';
    return { js: head + readCore(ctx) + WORKBENCH_JS_TAIL, config: JSON.stringify(buildConfig()) };
}

// ---------- 감탄사 고르기 명령: 언어 → 말투 순서로, 고른 언어의 실제 문구를 예시로 보여 준다 ----------
const EXCLAMATIONS = require('./core/exclamations.json');
const EX_LANGS = ['ko', 'en', 'ja', 'zh'];
function exSample(style, lang, n) {
    if (lang === 'mixed') return EX_LANGS.map(function (l) { return EXCLAMATIONS[style][l][0]; }).join(' · ');
    return EXCLAMATIONS[style][lang].slice(0, n).join(' · ');
}
async function chooseExclamations() {
    const c = vscode.workspace.getConfiguration('atomPowerMode');
    const now = ' ' + t('(지금)', '(current)');
    const langs = [
        { id: 'ko', label: '한국어' }, { id: 'en', label: 'English' }, { id: 'ja', label: '日本語' },
        { id: 'zh', label: '中文' }, { id: 'mixed', label: t('섞어서', 'Mixed') }
    ].map(function (o) {
        // 언어 단계: 말투 셋의 첫 문구를 하나씩 보여 준다(섞어서는 네 언어 인싸 문구)
        o.description = (o.id === 'mixed' ? exSample('hype', 'mixed') : ['polite', 'hype', 'hip'].map(function (s) { return EXCLAMATIONS[s][o.id][0]; }).join(' · '))
            + (o.id === c.get('combo.exclamationLanguage') ? now : '');
        return o;
    });
    const lang = await vscode.window.showQuickPick(langs, { title: t('감탄사 언어 고르기', 'Choose exclamation language') });
    if (!lang) return;
    const styles = [
        { id: 'polite', label: t('점잖은', 'Polite') }, { id: 'hype', label: t('인싸', 'Hype') }, { id: 'hip', label: t('힙한', 'Hip') }
    ].map(function (o) {
        o.description = exSample(o.id, lang.id, 3) + (o.id === c.get('combo.exclamationStyle') ? now : '');
        return o;
    });
    const style = await vscode.window.showQuickPick(styles, { title: t('말투 고르기', 'Choose tone') + ' (' + lang.label + ')' });
    if (!style) return;
    // 두 값을 바꾸면 설정 변경이 두 번 오지만, 아래 onDidChangeConfiguration 의 지연 처리로 한 번만 적용된다
    await c.update('combo.exclamationLanguage', lang.id, vscode.ConfigurationTarget.Global);
    await c.update('combo.exclamationStyle', style.id, vscode.ConfigurationTarget.Global);
}

// 현재 켜져 있는 Claude Code 확장의 webview/index.js 경로(없으면 null)
function claudeIndex() {
    const ext = vscode.extensions.getExtension('anthropic.claude-code');
    return ext ? injector.claudeIndexPath(ext.extensionPath) : null;
}

// uninstall 훅이 정리할 수 있도록 appRoot와 Claude Code index.js 경로를 기록한다.
function saveState(ctx) {
    const file = injector.statePath(ctx.extensionPath);
    const json = JSON.stringify({ appRoot: vscode.env.appRoot, claudeIndex: claudeIndex() });
    try {
        if (!fs.existsSync(file) || fs.readFileSync(file, 'utf8') !== json) fs.writeFileSync(file, json, 'utf8');
    } catch (err) {
        console.error('atom-power-mode: failed to save state: ' + err.message);
    }
}

// 주입 상태를 원하는 상태로 동기화. 변경 종류('html' / 'js') 또는 false 반환.
function apply(ctx, opts) {
    opts = opts || {};
    const enabled = vscode.workspace.getConfiguration('atomPowerMode').get('enabled');
    let changed;
    try {
        const wb = enabled ? buildWorkbench(ctx) : null;
        changed = injector.sync(vscode.env.appRoot, wb ? wb.js : null, wb ? wb.config : null);
    } catch (err) {
        if (err.code === 'NOWORKBENCH') {
            vscode.window.showErrorMessage(t(
                'Atom Power Mode: workbench.html을 찾지 못했습니다 (VS Code 구조 변경?).',
                'Atom Power Mode: workbench.html not found (VS Code layout changed?).'));
        } else if (err.code === 'EPERM' || err.code === 'EACCES') {
            vscode.window.showErrorMessage(t(
                'Atom Power Mode: VS Code 설치 폴더 쓰기 권한이 없습니다. VS Code를 관리자 권한으로 한 번 실행한 뒤 "Atom Power Mode: Re-apply Injection"을 실행하세요.',
                'Atom Power Mode: no write permission to the VS Code install folder. Run VS Code as administrator once, then run "Atom Power Mode: Re-apply Injection".'));
        } else {
            vscode.window.showErrorMessage(t('Atom Power Mode 주입 실패: ', 'Atom Power Mode injection failed: ') + err.message);
        }
        return false;
    }
    const claudeChanged = applyClaude(ctx, enabled);
    if (enabled) {
        saveState(ctx);
        notifySkippedImages(ctx);
    }
    if (!changed) changed = claudeChanged ? 'claude' : false;
    if (!changed) return false;
    if (!opts.silent) promptAfterChange(enabled, changed);
    return changed;
}

// 건너뛴 그림이 있으면 경고 한 번. 지난번에 알린 목록과 같으면 다시 띄우지 않는다(설정 변경·재시작마다 반복 방지)
function notifySkippedImages(ctx) {
    const key = skippedImages.map(function (s) { return path.basename(s.file) + ':' + s.why + ':' + (s.mb || ''); }).join('|');
    if (key === ctx.globalState.get('skippedImages', '')) return;
    ctx.globalState.update('skippedImages', key);
    if (!key) return;
    const why = {
        size: function (s) { return s.mb + 'MB, ' + t('한 장당 1MB까지', 'max 1MB each'); },
        count: function () { return t('폴더에서 20장까지', 'max 20 per folder'); },
        total: function () { return t('합계 4MB까지', 'max 4MB in total'); }
    };
    const n = skippedImages.length;
    const list = skippedImages.slice(0, 5).map(function (s) { return path.basename(s.file) + ' (' + why[s.why](s) + ')'; }).join(', ') +
        (n > 5 ? t(' 외 ' + (n - 5) + '장', ' and ' + (n - 5) + ' more') : '');
    vscode.window.showWarningMessage(t(
        'Atom Power Mode: 그림 ' + n + '장을 건너뛰었습니다 — ' + list + '. 256px 정도로 줄인 PNG를 쓰거나 폴더의 그림 수를 줄이세요.',
        'Atom Power Mode: skipped ' + n + ' picture(s) — ' + list + '. Use PNGs shrunk to about 256px, or fewer pictures in the folder.'));
}

// Claude Code 입력창(웹뷰)에 붙이기/떼기. 실패해도 편집기 쪽 동작은 막지 않는다.
function applyClaude(ctx, enabled) {
    const on = enabled && vscode.workspace.getConfiguration('atomPowerMode').get('claudeCode.enabled');
    try {
        return injector.syncClaude(claudeIndex(), on ? buildJs(ctx, true) : null);
    } catch (err) {
        vscode.window.showWarningMessage(t('Atom Power Mode: Claude Code 입력창 적용 실패: ', 'Atom Power Mode: failed to patch Claude Code input: ') + err.message);
        return false;
    }
}

// workbench.html이 바뀌면 product.json 체크섬도 바뀌는데, VS Code는 product.json을 프로세스 시작 때만 읽는다.
// 창 다시 로드로는 옛 체크섬으로 검사해 "설치 손상" 경고가 뜨므로 재시작을 안내한다(버튼은 restart.js 로 종료 후 자동 재실행).
// 스크립트가 바뀐 경우(확장 업데이트)도 창 다시 로드는 스크립트를 캐시에서 다시 써서 반영되지 않으므로(1.3.0 실사용, 1.10.0 시험 확인) 재시작을 안내한다.
// 설정만 바뀐 경우('config')는 설정 JSON 을 캐시 없이 읽으므로 창 다시 로드면 된다(Claude Code 웹뷰도 함께 다시 로드된다).
function promptAfterChange(enabled, changed) {
    if (changed === 'claude') {
        // 본체는 그대로라 Claude Code 패널(웹뷰)만 다시 불러오면 된다
        const reloadWebviews = t('웹뷰 다시 로드', 'Reload Webviews');
        vscode.window.showInformationMessage(t('Claude Code 입력창에 적용하려면 웹뷰를 다시 로드하세요.', 'Reload webviews to apply to the Claude Code input.'), reloadWebviews)
            .then(function (v) {
                if (v === reloadWebviews) vscode.commands.executeCommand('workbench.action.webview.reloadWebviewAction');
            });
        return;
    }
    if (changed === 'config') {
        const reloadWindow = t('창 다시 로드', 'Reload Window');
        vscode.window.showInformationMessage(t('설정을 적용하려면 창을 다시 로드하세요.', 'Reload the window to apply the settings.'), reloadWindow)
            .then(function (v) {
                if (v === reloadWindow) vscode.commands.executeCommand('workbench.action.reloadWindow');
            });
        return;
    }
    let msg;
    if (changed === 'html') {
        msg = enabled
            ? t('Power Mode를 적용하려면 VS Code를 재시작하세요. (창 다시 로드만 하면 "설치 손상" 경고가 한 번 뜹니다)',
                'Restart VS Code to apply Power Mode. (A window reload alone shows the "installation appears to be corrupt" warning once.)')
            : t('Power Mode를 해제하려면 VS Code를 재시작하세요.', 'Restart VS Code to remove Power Mode.');
    } else {
        msg = t('설정을 적용하려면 VS Code를 재시작하세요.', 'Restart VS Code to apply the settings.');
    }
    const restartLabel = t('VS Code 재시작', 'Restart VS Code');
    vscode.window.showInformationMessage(msg, restartLabel).then(function (v) {
        if (v !== restartLabel) return;
        // 재시작 대기 프로세스를 못 띄우면 종료만 하고 직접 다시 실행하도록 안내
        if (!restart.restartVSCode()) {
            vscode.window.showWarningMessage(t('자동 재시작을 준비하지 못했습니다. VS Code를 종료한 뒤 직접 다시 실행하세요.',
                'Could not prepare an automatic restart. Quit VS Code and start it again.'));
        }
    });
}

function setEnabled(value) {
    return vscode.workspace.getConfiguration('atomPowerMode')
        .update('enabled', value, vscode.ConfigurationTarget.Global);
}

let applyTimer = null;
function activate(ctx) {
    ctx.subscriptions.push(
        vscode.commands.registerCommand('atomPowerMode.enable', function () {
            setEnabled(true).then(function () { apply(ctx); });
        }),
        vscode.commands.registerCommand('atomPowerMode.disable', function () {
            setEnabled(false).then(function () { apply(ctx); });
        }),
        vscode.commands.registerCommand('atomPowerMode.reapply', function () {
            if (!apply(ctx)) vscode.window.showInformationMessage(t('Atom Power Mode: 이미 최신 상태입니다.', 'Atom Power Mode: already up to date.'));
        }),
        vscode.commands.registerCommand('atomPowerMode.chooseExclamations', chooseExclamations),
        // 설정 여러 개가 연달아 바뀌면(감탄사 고르기 등) 재시작 안내가 겹치지 않게 잠깐 모았다가 한 번만 적용
        vscode.workspace.onDidChangeConfiguration(function (e) {
            if (!e.affectsConfiguration('atomPowerMode')) return;
            clearTimeout(applyTimer);
            applyTimer = setTimeout(function () { apply(ctx); }, 300);
        }),
        // Claude Code 업데이트로 새 버전 폴더가 생기면 다시 붙인다
        vscode.extensions.onDidChange(function () { apply(ctx); })
    );
    // 시작 시 동기화: VS Code 업데이트로 주입이 날아갔거나 설정과 어긋나면 복구
    const changed = apply(ctx, { silent: true });
    if (changed) promptAfterChange(vscode.workspace.getConfiguration('atomPowerMode').get('enabled'), changed);
}

function deactivate() { }

module.exports = { activate: activate, deactivate: deactivate };
