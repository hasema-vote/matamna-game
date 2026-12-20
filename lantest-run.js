const fs = require('fs');
const vm = require('vm');
const src = fs.readFileSync('netsrv.js', 'utf8');
let handler = null; const responses = [];
const Net = {
  players: { local: { x: 0, z: -3.6, yaw: 3.14, name: 'ميزو', look: null } },
  snapshot: () => ({ v: 1, day: 1, time: 300, money: 95, mode: 'play', customers: [], tickets: [], pans: [], floorFires: [], stains: [], players: {}, stock: {}, store: {}, music: null }),
  localCode: () => '1234',
  onRemoteAction: (id, t, d) => { console.log('ACTION', id, t); },
};
const ctx = {
  console, setInterval, clearInterval, setTimeout, clearTimeout, JSON, Math, Date, Promise, String, Number, Object, Array, btoa, fetch: () => Promise.reject(new Error('no fetch')),
  window: { MATAMNA_NET: Net, Capacitor: { Plugins: { HttpServer: {
    addListener: (ev, fn) => { handler = fn; return Promise.resolve(); },
    start: () => Promise.resolve({ urls: ['http://10.0.0.2:8080'], port: 8080 }),
    respond: (o) => { responses.push(o); return Promise.resolve(); },
    stop: () => Promise.resolve(),
  } } } },
  document: { readyState: 'complete', addEventListener: () => {}, createElement: () => ({ style: {} }), head: { appendChild: () => {} } },
  location: { search: '' },
};
ctx.window.window = ctx.window;
vm.createContext(ctx);
vm.runInContext(src, ctx);

function req(path, method, body, ip) {
  responses.length = 0;
  handler({ requestId: Math.random(), path, method, bodyText: body ? JSON.stringify(body) : '', remoteAddress: ip });
  return responses[0] ? JSON.parse(responses[0].bodyText || '{}') : null;
}
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  await new Promise(r => Net.startServer((err, urls) => { console.log('server', err || urls); r(); }));
  const r1 = req('/pos', 'POST', { x: 1.5, z: -3.6, yaw: 3.1, hy: 3.1, name: 'زيون', look: { gender: 'boy', outfit: 'chef' }, carrying: 'pizza|raw', rtt: 20 }, '10.0.0.9');
  console.log('after first /pos: snapshot?', !!r1.s, 'notices', (r1.s && r1.s.notices || []).map(n => n.kind));
  console.log('guestPlayers', Object.keys(Net.guestPlayers()), JSON.stringify(Net.guestPlayers()));
  const r2 = req('/state', 'GET', null, '10.0.0.10');
  console.log('state notices for other ip:', (r2.s && r2.s.notices || []).map(n => n.kind));
  await sleep(1500);
  const r3 = req('/state', 'GET', null, '10.0.0.10');
  console.log('after 1.5s still present:', Object.keys(Net.guestPlayers()).length, 'notices', (r3.s.notices || []).map(n => n.kind));
  await sleep(6500);
  console.log('after 8s present:', Object.keys(Net.guestPlayers()).length);
  const r4 = req('/state', 'GET', null, '10.0.0.10');
  console.log('notices now:', (r4.s.notices || []).map(n => n.kind + ':' + n.name));
  process.exit(0);
})();
