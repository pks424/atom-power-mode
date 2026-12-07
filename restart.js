// VS Code 재시작. 확장 API 에는 앱 재시작 명령이 없어서,
// VS Code 와 떨어진 대기 프로세스를 먼저 띄우고 → VS Code 를 종료 → 메인 프로세스가 끝나면 대기 프로세스가 CLI 로 다시 띄운다.
// 저장 안 한 파일 때문에 종료가 취소되면 대기 프로세스는 60초 뒤 아무것도 하지 않고 끝난다.
const vscode = require('vscode');
const cp = require('child_process');
const fs = require('fs');
const path = require('path');

// 대기 프로세스 본문: argv[1]=VS Code 메인 PID, argv[2]=CLI 경로
const WAITER = [
    'var pid = +process.argv[1], cli = process.argv[2], cp = require("child_process");',
    'var deadline = Date.now() + 60000;',
    'function alive() { try { process.kill(pid, 0); return true; } catch (e) { return e.code === "EPERM"; } }',
    'function relaunch() {',
    '  var env = {};',
    '  Object.keys(process.env).forEach(function (k) { if (!/^(VSCODE_|ELECTRON_)/i.test(k)) env[k] = process.env[k]; });',
    '  var opts = { detached: true, stdio: "ignore", env: env, windowsHide: true };',
    '  var child = process.platform === "win32" ? cp.spawn(process.env.ComSpec || "cmd.exe", ["/d", "/c", "\\"" + cli + "\\""], Object.assign(opts, { windowsVerbatimArguments: true })) : cp.spawn(cli, [], opts);',
    '  child.unref();',
    '}',
    '(function poll() {',
    '  if (!alive()) return setTimeout(relaunch, 800);',
    '  if (Date.now() > deadline) return;',
    '  setTimeout(poll, 300);',
    '})();'
].join('\n');

// VS Code 명령줄 실행 파일(code / code.cmd, Insiders 는 code-insiders) 경로. 못 찾으면 null
function cliPath() {
    const appRoot = vscode.env.appRoot;
    let name = 'code';
    try { name = JSON.parse(fs.readFileSync(path.join(appRoot, 'product.json'), 'utf8')).applicationName || name; } catch (_) { /* 기본값 */ }
    if (process.platform === 'win32') name += '.cmd';
    const candidates = [
        path.join(appRoot, '..', '..', '..', 'bin', name), // Windows 버전 폴더 구조(…\Microsoft VS Code\<해시>\resources\app)
        path.join(appRoot, '..', '..', 'bin', name),       // Windows 예전 구조·Linux
        path.join(appRoot, 'bin', name)                     // macOS(…/Contents/Resources/app/bin/code)
    ];
    return candidates.find(function (p) { return fs.existsSync(p); }) || null;
}

// 재시작을 시도한다. 대기 프로세스를 못 띄우면 false(호출한 쪽이 종료만 안내).
function restartVSCode() {
    const cli = cliPath();
    if (!cli) return false;
    try {
        const env = Object.assign({}, process.env, { ELECTRON_RUN_AS_NODE: '1' });
        // 확장 호스트의 부모가 VS Code 메인 프로세스다
        const child = cp.spawn(process.execPath, ['-e', WAITER, String(process.ppid), cli],
            { detached: true, stdio: 'ignore', env: env, windowsHide: true });
        child.unref();
    } catch (err) {
        console.error('atom-power-mode: restart helper failed: ' + err.message);
        return false;
    }
    vscode.commands.executeCommand('workbench.action.quit');
    return true;
}

module.exports = { restartVSCode: restartVSCode, cliPath: cliPath };
