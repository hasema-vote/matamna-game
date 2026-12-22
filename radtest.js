/* radtest.js — the shared radio, both directions, with disposable clips.
   Loads the real netsrv.js request handler, and the real MATAMNA_RADIO_ON_ADD /
   radioDownload from game.js, against small in-memory audio stand-ins. */
const fs = require('fs');
const path = require('path');
const DIR = process.argv[2] || '.';
const vm = require('vm');

const netsrvSrc = fs.readFileSync(path.join(DIR, 'netsrv.js'), 'utf8');
const gameSrc = fs.readFileSync(path.join(DIR, 'game.js'), 'utf8');

function extractFunction(src, startMarker) {
  const i = src.indexOf(startMarker);
  if (i < 0) throw new Error('marker not found: ' + startMarker);
  let j = src.indexOf('{', i), depth = 0, end = -1;
  for (let k = j; k < src.length; k++) {
    const c = src[k];
    if (c === '{') depth++;
    else if (c === '}') { depth--; if (depth === 0) { end = k + 1; break; } }
  }
  return src.slice(i, end);
}
const onAddSrc = extractFunction(gameSrc, 'window.MATAMNA_RADIO_ON_ADD = function (tracks)');
const radioDownloadSrc = extractFunction(gameSrc, 'function radioDownload(m)');

/* ---------- shims ---------- */
class Blob {
  constructor(parts, opts) {
    const bufs = [];
    for (const p of (parts || [])) {
      if (p instanceof Blob) bufs.push(Buffer.from(p._b));
      else if (p instanceof Uint8Array) bufs.push(Buffer.from(p));
      else if (p instanceof ArrayBuffer) bufs.push(Buffer.from(new Uint8Array(p)));
      else if (ArrayBuffer.isView(p)) bufs.push(Buffer.from(p.buffer, p.byteOffset, p.byteLength));
      else bufs.push(Buffer.from(String(p)));
    }
    this._b = Buffer.concat(bufs);
    this.size = this._b.length;
    this.type = (opts && opts.type) || 'application/octet-stream';
  }
  slice(a, b) { return new Blob([this._b.subarray(a, b === undefined ? this.size : b)], { type: this.type }); }
}
class FileReader {
  readAsDataURL(blob) {
    const b64 = Buffer.from(blob._b).toString('base64');
    setTimeout(() => { this.result = 'data:' + (blob.type || 'audio/mpeg') + ';base64,' + b64; this.onload && this.onload(); }, 0);
  }
  readAsArrayBuffer(blob) {
    const ab = blob._b.buffer.slice(blob._b.byteOffset, blob._b.byteOffset + blob._b.byteLength);
    setTimeout(() => { this.result = ab; this.onload && this.onload(); }, 0);
  }
}

let handler = null;
const responses = [];
const roleRef = { r: 'host' };
const hostCur = { track: null, blob: null };
const toastLog = [];
const remotePlayLog = [];
const bodyEl = { appendChild: () => {} };

const Net = {
  players: { local: { x: 0, z: -3.6, yaw: 3.14, name: 'ميزو' } },
  snapshot: () => ({ v: 1, day: 1, money: 95, mode: 'play', customers: [], tickets: [], pans: [], players: {}, stock: {}, music: hostCur.track ? { id: hostCur.track.id, name: hostCur.track.name, t: 0, playing: true, size: hostCur.blob ? hostCur.blob.size : 0 } : null }),
  localCode: () => '1234',
  onRemoteAction: () => {},
  role: () => roleRef.r,
};
Net.startServer = (cb) => {
  Promise.resolve().then(() => {
    cb && cb(null, ['http://10.0.0.2:8080']);
  });
};

const ctx = {
  console, setInterval, clearInterval, setTimeout, clearTimeout, Promise, JSON, Math, Date, String, Number, Object, Array, Error,
  Uint8Array, ArrayBuffer, Buffer,
  btoa: (s) => Buffer.from(s, 'binary').toString('base64'),
  atob: (s) => Buffer.from(s, 'base64').toString('binary'),
  Blob, FileReader,
  URL: { createObjectURL: (b) => { const u = 'blob:test/' + Math.random().toString(36).slice(2); URLS[u] = b; return u; }, revokeObjectURL: () => {} },
  document: { readyState: 'complete', hidden: false, addEventListener: () => {}, createElement: () => ({ style: {}, textContent: '', appendChild: () => {} }), getElementById: () => null, head: { appendChild: () => {} }, body: bodyEl },
  location: { search: '' },
};
const URLS = {};
ctx.window = {
  MATAMNA_NET: Net,
  Capacitor: { Plugins: { HttpServer: {
    addListener: (ev, fn) => { handler = fn; return Promise.resolve(); },
    start: () => Promise.resolve({ urls: ['http://10.0.0.2:8080'], port: 8080 }),
    respond: (o) => { responses.push(o); return Promise.resolve(); },
    stop: () => Promise.resolve(),
  } } },
  MATAMNA_NET_TOAST: (m) => toastLog.push(String(m)),
  RADIO: { repaint: () => {} },
  MATAMNA_RADIO: {
    cur: () => hostCur.track,
    blob: () => hostCur.blob,
    now: () => (hostCur.track ? { id: hostCur.track.id, name: hostCur.track.name, playing: true, t: 0, size: hostCur.blob.size } : null),
    remotePlay: (url, name) => remotePlayLog.push({ url, name }),
    remoteStop: () => {}, remoteSetPlaying: () => {}, remoteSync: () => {},
  },
};
ctx.window.window = ctx.window;
ctx.window.URL = ctx.URL;
ctx.window.document = ctx.document;
ctx.window.location = ctx.location;
ctx.URL = ctx.URL;
vm.createContext(ctx);
vm.runInContext(netsrvSrc, ctx);
vm.runInContext(onAddSrc + '\n', ctx);
vm.runInContext('function radioLine(t) { window.__radioLine = String(t || ""); }\nvar radioDl = "", radioUrl = "";\n' + radioDownloadSrc + '\nwindow.__radioDownload = radioDownload;', ctx);

/* fetch shim: everything the guest sends goes straight into the host's handler */
function callHandler(path, method, body, ip) {
  responses.length = 0;
  handler({ requestId: Math.random(), path, method: method || 'GET', bodyText: body ? JSON.stringify(body) : '', remoteAddress: ip || '10.0.0.9' });
  return responses[0] ? JSON.parse(responses[0].bodyText || '{}') : null;
}
const PUT_LOG = [];
async function callHandlerAsync(path, method, body, ip) {
  responses.length = 0;
  handler({ requestId: Math.random(), path, method: method || 'GET', bodyText: body ? JSON.stringify(body) : '', remoteAddress: ip || '10.0.0.9' });
  for (let i = 0; i < 100 && !responses[0]; i++) await new Promise((r) => setTimeout(r, 20));
  const r = responses[0] ? JSON.parse(responses[0].bodyText || '{}') : null;
  if (String(path).indexOf('/radio?') === 0) console.log('   GET ' + path + ' -> ' + JSON.stringify(r && Object.assign({}, r, { data: (r.data || '').length })));
  if (String(path).indexOf('/radio/put') === 0 && body) PUT_LOG.push({ off: body.offset, size: body.size, len: (body.data || '').length, got: r && r.got });
  return r;
}
ctx.fetch = (url, opts) => {
  const u = String(url).replace(/^http:\/\/[^/]+/, '');
  const method = (opts && opts.method) || 'GET';
  const body = opts && opts.body ? JSON.parse(opts.body) : null;
  return callHandlerAsync(u, method, body, '10.0.0.9').then((r) => ({ ok: true, json: () => Promise.resolve(r) }));
};
ctx.window.fetch = ctx.fetch;

Net.radioBase = () => 'http://10.0.0.2:8080';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const clip = (n, seed) => {
  const b = Buffer.alloc(n);
  for (let i = 0; i < n; i++) b[i] = (i * 37 + seed * 101 + (i >> 8)) & 0xff;
  return new Blob([b], { type: 'audio/mpeg' });
};
let fails = 0;
const check = (name, ok, extra) => {
  if (!ok) fails++;
  console.log((ok ? 'PASS ' : 'FAIL ') + name + (extra ? ' — ' + extra : ''));
};

(async () => {
  await new Promise((r) => Net.startServer(r));

  /* ---------- A: a guest deliberately adds a clip → the host's room list, and back ---------- */
  const clipA = clip(450000, 7);           /* 3 upload chunks, 2 download chunks */
  roleRef.r = 'client';
  ctx.window.MATAMNA_RADIO_ON_ADD([{ id: 3, name: 'clipA.mp3', blob: clipA, type: 'audio/mpeg' }]);
  await sleep(400);
  const keyA = '3|clipA.mp3';
  const hostList = ctx.window.__sharedRadio || [];
  console.log('   __sharedBlobs keys: ' + JSON.stringify(Object.keys(ctx.window.__sharedBlobs || {}).map((k) => k + ':' + (ctx.window.__sharedBlobs[k] && ctx.window.__sharedBlobs[k].size))));
  console.log('   upload chunks: ' + JSON.stringify(PUT_LOG));
  check('A1 the guest upload landed in the host room list', hostList.some((t) => t.id === keyA), JSON.stringify(hostList.map((t) => t.id)));
  const hostToast = toastLog[toastLog.length - 1] || '';
  check('A2 the host is told a track arrived', /صاحبك ضاف أغنية/.test(hostToast), hostToast);
  const st = callHandler('/state', 'GET', null, '10.0.0.10');
  const guestSees = (st && st.s && st.s.radioLib) || [];
  console.log('   guest sees: ' + JSON.stringify(guestSees));
  check('A3 another player sees the track in the shared list', guestSees.some((t) => t.id === keyA), JSON.stringify(guestSees.map((t) => t.id)));

  remotePlayLog.length = 0;
  roleRef.r = 'client';
  ctx.window.__radioDownload({ id: keyA, name: 'clipA.mp3', size: clipA.size, type: 'audio/mpeg', t: 0, playing: true });
  await sleep(900);
  const playedA = remotePlayLog[0];
  const gotA = playedA ? URLS[playedA.url] : null;
  { const raw = await callHandlerAsync('/radio?id=' + encodeURIComponent(keyA) + '&from=0&len=1000000', 'GET', null, '10.0.0.10'); console.log('   raw re-read: total=' + raw.total + ' len=' + (raw.data || '').length); }
  if (!remotePlayLog.length) console.log('   radioLine said: ' + ctx.window.__radioLine);
  check('A4 the guest gets the very clip it added back, byte for byte',
    !!(gotA && Buffer.compare(gotA._b, clipA._b) === 0),
    gotA ? gotA.size + '/' + clipA.size + ' bytes' : 'no playback');

  /* ---------- B: the host deliberately adds a clip → the guest gets that clip ---------- */
  const clipB = clip(300000, 21);
  roleRef.r = 'host';
  ctx.window.MATAMNA_RADIO_ON_ADD([{ id: 9, name: 'clipB.mp3', blob: clipB, type: 'audio/mpeg' }]);
  await sleep(100);
  const keyB = '9|clipB.mp3';
  check('B1 the host add is in the room list', (ctx.window.__sharedRadio || []).some((t) => t.id === keyB));
  /* the host is playing something else entirely — the guest must still get clipB */
  const clipC = clip(120000, 99);
  hostCur.track = { id: '1|other.mp3', name: 'other.mp3', type: 'audio/mpeg', size: clipC.size };
  hostCur.blob = clipC;
  remotePlayLog.length = 0;
  roleRef.r = 'client';
  ctx.window.__radioDownload({ id: keyB, name: 'clipB.mp3', size: clipB.size, type: 'audio/mpeg', t: 0, playing: true });
  await sleep(900);
  const playedB = remotePlayLog[0];
  const gotB = playedB ? URLS[playedB.url] : null;
  if (!remotePlayLog.length) console.log('   radioLine said: ' + ctx.window.__radioLine);
  check('B2 the guest gets the host clip it tapped, not whatever the host is playing',
    !!(gotB && Buffer.compare(gotB._b, clipB._b) === 0),
    gotB ? gotB.size + '/' + clipB.size + ' bytes' : 'no playback');

  /* ---------- C: an id nobody added is refused instead of quietly playing the wrong song ---------- */
  const r3 = callHandler('/radio?id=' + encodeURIComponent('77|nothere.mp3') + '&from=0&len=262144', 'GET', null, '10.0.0.9');
  check('C1 an unknown id comes back as notfound', r3 && r3.ok === false && r3.err === 'notfound', JSON.stringify(r3));

  /* ---------- D: the plain "what the host is playing now" pull still works ---------- */
  callHandler('/radio?from=0&len=262144', 'GET', null, '10.0.0.9');
  await sleep(200);
  const r4 = callHandler('/radio?from=0&len=262144', 'GET', null, '10.0.0.9');
  const d4 = r4 && r4.ok ? Buffer.from(r4.data, 'base64') : null;
  check('D1 the live-track pull still returns the host current track', !!(d4 && Buffer.compare(d4, clipC._b) === 0), r4 && r4.err);

  console.log(fails === 0 ? 'ALL PASS' : fails + ' FAILED');
  process.exit(fails === 0 ? 0 : 1);
})();
