/*
 * Evaluate JS inside a running Android WebView over the Chrome DevTools Protocol.
 * No npm dependencies: uses node's built-in fetch and WebSocket, and the adb CLI.
 *
 *   node cdp.js --serial emulator-5554 --expr "localStorage.getItem('k')"
 *   node cdp.js --serial emulator-5554 --expr-file /tmp/probe.js
 *
 * Prints the evaluated value as JSON on stdout. Exits non-zero on failure.
 */
const { execFileSync } = require('child_process');
const fs = require('fs');

const args = process.argv.slice(2);
function opt(name, def) {
  const i = args.indexOf('--' + name);
  return i >= 0 ? args[i + 1] : def;
}

const serial = opt('serial', 'emulator-5554');
const ADB = process.env.ADB || 'adb';
const expr = opt('expr-file') ? fs.readFileSync(opt('expr-file'), 'utf8') : opt('expr');
const fwdPort = Number(opt('port', 0)) || 9000 + (Number(serial.replace(/\D/g, '')) % 100);
const waitS = Number(opt('wait-s', 0)) || 60;   // how long to wait for the webview devtools socket
const wantPid = String(opt('pid', '') || '').trim();  // prefer the socket owned by this process
if (!expr) { console.error('missing --expr'); process.exit(2); }

function adb(...a) {
  return execFileSync(ADB, ['-s', serial, ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
}

(async () => {
  let sock = '';
  let lastErr = '';
  let lastList = '';
  for (let i = 0; i < Math.ceil(waitS / 1.5); i++) {
    try {
      const out = adb('shell', 'cat /proc/net/unix');
      let m = out.match(/webview_devtools_remote_\d+/g);
      if (m && wantPid) { const exact = m.filter(x => x.endsWith('_' + wantPid)); if (exact.length) m = exact; }
      const d = out.split('\n').filter(l => /devtools|webview/i.test(l));
      lastList = d.slice(0, 6).join(' | ').slice(0, 400);
      if (m && m.length) { sock = m[m.length - 1]; break; }
    } catch (e) { lastErr = 'adb(' + ADB + ') failed: ' + String(e && e.message || e).slice(0, 200); }
    await new Promise(r => setTimeout(r, 1500));
  }
  if (!sock) {
    console.error('no webview devtools socket on ' + serial + ' | adbErr=' + (lastErr || 'none') + ' | listing=' + (lastList || 'empty'));
    process.exit(3);
  }

  try { adb('forward', '--remove', 'tcp:' + fwdPort); } catch (e) {}
  adb('forward', 'tcp:' + fwdPort, 'localabstract:' + sock);

  let targets = null;
  for (let i = 0; i < 20; i++) {
    try {
      const r = await fetch('http://127.0.0.1:' + fwdPort + '/json');
      targets = await r.json();
      if (Array.isArray(targets) && targets.length) break;
    } catch (e) {}
    await new Promise(r => setTimeout(r, 700));
  }
  if (!Array.isArray(targets) || !targets.length) { console.error('no devtools targets'); process.exit(4); }
  const page = targets.find(t => t.type === 'page' && /localhost|capacitor|index\.html/i.test(t.url || '')) ||
               targets.find(t => t.type === 'page') || targets[0];

  const ws = new WebSocket(page.webSocketDebuggerUrl);
  const result = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('cdp timeout')), 30000);
    ws.onopen = () => ws.send(JSON.stringify({
      id: 1,
      method: 'Runtime.evaluate',
      params: { expression: expr, awaitPromise: true, returnByValue: true, allowUnsafeEvalBlockedByCSP: true }
    }));
    ws.onmessage = ev => {
      const msg = JSON.parse(ev.data);
      if (msg.id !== 1) return;
      clearTimeout(timer);
      if (msg.result && msg.result.exceptionDetails) {
        resolve({ __error: (msg.result.exceptionDetails.exception || {}).description || msg.result.exceptionDetails.text });
      } else {
        resolve(msg.result && msg.result.result ? msg.result.result.value : null);
      }
      try { ws.close(); } catch (e) {}
    };
    ws.onerror = e => { clearTimeout(timer); reject(new Error('ws error')); };
  });
  console.log(JSON.stringify(result));
  try { adb('forward', '--remove', 'tcp:' + fwdPort); } catch (e) {}
})().catch(e => { console.error(String(e && e.message || e)); process.exit(5); });
