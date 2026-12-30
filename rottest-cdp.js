/*
 * Evaluate JS inside a running Android WebView over the Chrome DevTools Protocol.
 * Tries every devtools socket on the device (the one owned by --pid first), so a
 * force-stopped and relaunched app still answers even if an old socket lingers.
 *
 *   node rottest-cdp.js --serial emulator-5554 --expr "document.title"
 *   node rottest-cdp.js --serial emulator-5554 --pid 1234 --expr-file /tmp/probe.js
 */
const { execFileSync } = require('child_process');
const fs = require('fs');

const args = process.argv.slice(2);
function opt(name, def) {
  const i = args.indexOf('--' + name);
  return i >= 0 ? args[i + 1] : def;
}

const serial = opt('serial', 'emulator-5554');
const expr = opt('expr-file') ? fs.readFileSync(opt('expr-file'), 'utf8') : opt('expr');
const wantPid = String(opt('pid', '') || '').trim();
const waitS = Number(opt('wait-s', 0)) || 60;
if (!expr) { console.error('missing --expr'); process.exit(2); }

const ADB = process.env.ADB || 'adb';
function adb(...a) {
  return execFileSync(ADB, ['-s', serial, ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
}

async function sockets() {
  let out = '';
  for (const cmd of ['cat /proc/net/unix', 'su 0 cat /proc/net/unix']) {
    try { out = adb('shell', cmd); } catch (e) { out = ''; }
    if (/webview_devtools_remote_\d+/.test(out)) break;
  }
  const all = out.match(/webview_devtools_remote_\d+/g) || [];
  const uniq = [...new Set(all)];
  const mine = wantPid ? uniq.filter(s => s.endsWith('_' + wantPid)) : [];
  return [...mine, ...uniq.filter(s => !mine.includes(s))];
}

async function evalOn(sock, port) {
  try { adb('forward', '--remove', 'tcp:' + port); } catch (e) {}
  adb('forward', 'tcp:' + port, 'localabstract:' + sock);
  let targets = null;
  for (let i = 0; i < 8; i++) {
    try {
      const r = await fetch('http://127.0.0.1:' + port + '/json');
      targets = await r.json();
      if (Array.isArray(targets) && targets.length) break;
    } catch (e) {}
    await new Promise(r => setTimeout(r, 400));
  }
  if (!Array.isArray(targets) || !targets.length) return { err: 'no targets on ' + sock };
  const page = targets.find(t => t.type === 'page' && /localhost|capacitor|index\.html/i.test(t.url || '')) ||
               targets.find(t => t.type === 'page') || targets[0];
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  const res = await new Promise((resolve) => {
    const timer = setTimeout(() => resolve({ err: 'cdp timeout on ' + sock }), 15000);
    ws.onopen = () => ws.send(JSON.stringify({
      id: 1, method: 'Runtime.evaluate',
      params: { expression: expr, awaitPromise: true, returnByValue: true, allowUnsafeEvalBlockedByCSP: true }
    }));
    ws.onmessage = ev => {
      const msg = JSON.parse(ev.data);
      if (msg.id !== 1) return;
      clearTimeout(timer);
      if (msg.result && msg.result.exceptionDetails) {
        resolve({ err: 'eval threw: ' + String((msg.result.exceptionDetails.exception || {}).description || msg.result.exceptionDetails.text).slice(0, 160) });
      } else {
        resolve({ value: msg.result && msg.result.result ? msg.result.result.value : null });
      }
      try { ws.close(); } catch (e) {}
    };
    ws.onerror = () => { clearTimeout(timer); resolve({ err: 'ws error on ' + sock }); };
  });
  try { adb('forward', '--remove', 'tcp:' + port); } catch (e) {}
  return res;
}

(async () => {
  const port = 9000 + (Number(serial.replace(/\D/g, '')) % 100);
  const deadline = Date.now() + waitS * 1000;
  let lastErr = 'no webview devtools socket on ' + serial;
  while (Date.now() < deadline) {
    let list = [];
    try { list = await sockets(); } catch (e) { lastErr = 'adb(' + ADB + ') failed: ' + String(e && e.message || e).slice(0, 160); }
    for (const sock of list) {
      const r = await evalOn(sock, port);
      if (!('err' in r)) { console.log(JSON.stringify(r.value)); return; }
      lastErr = r.err;
    }
    if (!list.length) lastErr = 'no webview devtools socket on ' + serial + ' (adb ok)';
    await new Promise(r => setTimeout(r, 1500));
  }
  console.error(lastErr);
  process.exit(3);
})().catch(e => { console.error(String(e && e.message || e)); process.exit(5); });
