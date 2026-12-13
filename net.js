/* ============================================================================
   net.js — اللعب مع صاحبك (غرفة بكود)
   ----------------------------------------------------------------------------
   المضيف بيعمل غرفة ويطلعله كود ٤ أرقام، وصاحبه بيكتب الكود ويدخل.
   الاتصال نفسه مباشر بين الجهازين (WebRTC) — السيرفر المجاني بيستخدم
   لحظة المطابقة بس. اللعبة على المضيف هي اللي بتحسب (authoritative):
   الفلوس، الوقت، الزباين، الأكل. العميل بيبعت أفعال ويرسم اللقطة الجاية.
   ========================================================================== */
(function () {
  'use strict';
  var Net = window.MATAMNA_NET;
  if (!Net) return;

  var peer = null, conn = null, role = 'local', code = null;
  var remotes = {};          // peerId -> { x, z, yaw, name, carrying, seen }
  var statusCb = null, tickTimer = null, started = false;
  var PEER_URL = 'https://unpkg.com/peerjs@1.5.2/dist/peerjs.min.js';

  function setStatus(t) { if (statusCb) statusCb(t); }

  function loadPeer(cb) {
    if (window.Peer) return cb(null);
    var s = document.createElement('script');
    s.src = PEER_URL;
    s.onload = function () { cb(window.Peer ? null : new Error('مكتبة الاتصال مش موجودة')); };
    s.onerror = function () { cb(new Error('مش قادر أحمّل مكتبة الاتصال — اتأكد من النت')); };
    document.head.appendChild(s);
  }

  function localInfo() {
    var lp = Net.players.local || {};
    return { name: lp.name || 'الشيف', color: lp.color || '#e0863c' };
  }

  function pushSnapshot() {
    if (!conn || !conn.open) return;
    var s = Net.snapshot();
    if (!s) return;
    s.players = { host: Net.players.local, guest: remotes.p2 || null };
    try { conn.send({ k: 'world', s: s }); } catch (e) {}
  }

  function pushPos() {
    if (!conn || !conn.open) return;
    var lp = Net.players.local;
    if (!lp) return;
    try { conn.send({ k: 'pos', x: lp.x, z: lp.z, yaw: lp.yaw, carrying: lp.carrying, name: lp.name }); } catch (e) {}
  }

  function onData(d) {
    if (!d || !d.k) return;
    if (d.k === 'pos') {
      remotes.p2 = { x: d.x, z: d.z, yaw: d.yaw, name: d.name, carrying: d.carrying, seen: Date.now() };
      if (Net.onRemotePos) Net.onRemotePos('p2', remotes.p2);
    } else if (d.k === 'act') {
      if (Net.onRemoteAction) Net.onRemoteAction(d.from || 'peer', d.type, d.data);
    } else if (d.k === 'world') {
      if (Net.applySnapshot) Net.applySnapshot(d.s);
    } else if (d.k === 'hello') {
      if (Net.onPeerJoin) Net.onPeerJoin(d.name);
    } else if (d.k === 'bye') {
      remotes = {};
      if (Net.onPeerLeave) Net.onPeerLeave();
    }
  }

  function wire(c) {
    conn = c;
    c.on('open', function () {
      setStatus('متصلين! يلا نطبخ');
      if (role === 'client') { c.send({ k: 'hello' }); }
      if (Net.onConnect) Net.onConnect(role);
    });
    c.on('data', onData);
    c.on('close', function () {
      conn = null;
      if (Net.onPeerLeave) Net.onPeerLeave();
      setStatus('صاحبك خرج من اللعبة');
    });
    c.on('error', function () { setStatus('حصلت مشكلة في الاتصال'); });
  }

  /* ---------- المضيف ---------- */
  Net.hostStart = function (cb) {
    statusCb = cb;
    role = 'host'; Net.mode = 'host'; remotes = {};
    loadPeer(function (err) {
      if (err) { role = 'local'; Net.mode = 'local'; setStatus(err.message); return; }
      var tries = 0;
      (function makeRoom() {
        tries++;
        code = String(Math.floor(1000 + Math.random() * 9000));
        if (peer) { try { peer.destroy(); } catch (e) {} }
        peer = new window.Peer('matamna-' + code, { debug: 0 });
        peer.on('open', function () {
          setStatus('كود الغرفة: ' + code + '  —  مستني صاحبك يدخل…');
          if (Net.onCode) Net.onCode(code);
        });
        peer.on('connection', wire);
        peer.on('error', function (e) {
          if (e && (e.type === 'unavailable-id') && tries < 4) { setTimeout(makeRoom, 200); return; }
          if (e && e.type === 'peer-unavailable') return;
          setStatus('مشكلة في الشبكة: ' + (e && e.type ? e.type : ''));
        });
      })();
    });
  };

  /* ---------- العميل ---------- */
  Net.clientJoin = function (c, cb) {
    statusCb = cb;
    code = String(c || '').replace(/[^0-9]/g, '');
    if (code.length < 4) { setStatus('الكود ٤ أرقام'); return; }
    role = 'client'; Net.mode = 'client'; remotes = {};
    loadPeer(function (err) {
      if (err) { role = 'local'; Net.mode = 'local'; setStatus(err.message); return; }
      if (peer) { try { peer.destroy(); } catch (e) {} }
      peer = new window.Peer({ debug: 0 });
      setStatus('بندور على الغرفة…');
      peer.on('open', function () {
        var c2 = peer.connect('matamna-' + code, { reliable: true });
        wire(c2);
        setTimeout(function () { if (!conn || !conn.open) setStatus('مفيش غرفة بالكود ده — اتأكد منه'); }, 8000);
      });
      peer.on('error', function (e) {
        if (e && e.type === 'peer-unavailable') setStatus('مفيش غرفة بالكود ده');
        else setStatus('مشكلة في الشبكة: ' + (e && e.type ? e.type : ''));
      });
    });
  };

  Net.stop = function () {
    try { if (conn) conn.send({ k: 'bye' }); } catch (e) {}
    try { if (conn) conn.close(); } catch (e) {}
    try { if (peer) peer.destroy(); } catch (e) {}
    peer = null; conn = null; role = 'local'; Net.mode = 'local'; remotes = {};
  };

  Net.role = function () { return role; };
  Net.currentCode = function () { return code; };
  Net.isOpen = function () { return !!(conn && conn.open); };
  Net.remotes = function () { return remotes; };
  Net.sendAct = function (type, data) {
    if (role === 'client' && conn && conn.open) {
      try { conn.send({ k: 'act', from: Net.peerId, type: type, data: data || null }); } catch (e) {}
    }
  };

  /* ---------- نبضة الشبكة (١٠ مرة/ث) ---------- */
  function startTicker() {
    if (tickTimer) return;
    tickTimer = setInterval(function () {
      if (role === 'host') pushSnapshot();
      else if (role === 'client') pushPos();
    }, 100);
  }
  startTicker();

  /* ---------- الواجهة ---------- */
  function buildUI() {
    if (document.getElementById('netUI')) return;
    var st = document.createElement('style');
    st.textContent = [
      '#netUI{position:fixed;inset:0;z-index:35;display:flex;align-items:center;justify-content:center;',
      'background:rgba(18,14,10,.55);padding:10px}',
      '#netUI.hidden{display:none}',
      '#netCard{background:#fff7ea;border:2px solid #c99a5f;border-radius:16px;padding:12px 14px;',
      'max-width:420px;width:100%;box-shadow:0 10px 30px rgba(0,0,0,.4);text-align:center}',
      '#netCard h3{margin:0 0 6px;font-size:18px;color:#8a4b1e}',
      '#netStatus{font-size:13px;color:#6c5a45;margin:4px 0 8px;min-height:18px;font-weight:700}',
      '#netCard .nbtn{display:block;width:100%;margin-top:7px;padding:10px;border:none;border-radius:12px;',
      'font-family:inherit;font-size:15px;font-weight:800;background:#f0dcbd;color:#3a2a17;',
      'border-bottom:3px solid #c9a474;cursor:pointer}',
      '#netCard .nbtn.pri{background:#e0863c;color:#fff9ef;border-bottom-color:#a85a1f}',
      '#netCard .nbtn.gho{background:transparent;border:2px solid #c9a474;font-size:13px;padding:7px}',
      '#netCode{font-size:26px;font-weight:900;letter-spacing:6px;color:#8a4b1e;margin:6px 0}',
      '#netCodeInput{width:100%;padding:10px;border-radius:12px;border:2px solid #d9b98d;',
      'font-family:inherit;font-size:20px;font-weight:800;text-align:center;letter-spacing:8px;',
      'background:#fffdf8;color:#2b2015;margin-top:6px}',
      '#netRow{display:flex;gap:6px}',
      '#netRow .nbtn{margin-top:6px}'
    ].join('');
    document.head.appendChild(st);

    var d = document.createElement('div');
    d.id = 'netUI'; d.className = 'hidden';
    d.innerHTML = [
      '<div id="netCard">',
      '  <h3>العب مع صاحبك</h3>',
      '  <div id="netStatus">اعمل غرفة وادّي الكود لصاحبك، أو اكتب الكود اللي هو أداهولك</div>',
      '  <button class="nbtn pri" id="netHostBtn">اعمل غرفة</button>',
      '  <div id="netCodeBox" class="hidden"><div id="netCode">----</div></div>',
      '  <input id="netCodeInput" inputmode="text" placeholder="IP المضيف (مثال 192.168.43.1:8080)">',
      '  <div id="netRow"><button class="nbtn" id="netJoinBtn">انضم</button></div>',
      '  <button class="nbtn gho" id="netClose">رجوع</button>',
      '</div>'
    ].join('');
    document.body.appendChild(d);

    var $ = function (id) { return document.getElementById(id); };
    $('netClose').addEventListener('click', function () { d.classList.add('hidden'); });
    $('netHostBtn').addEventListener('click', function () {
      if (Net.startServer) {
        $('netStatus').textContent = 'بشغّل السيرفر…';
        Net.startServer(function (err, urls) {
          if (err) { $('netStatus').textContent = err; return; }
          var u = (urls && urls[0]) || '';
          var box = $('netCodeBox');
          if (box) box.classList.remove('hidden');
          $('netCode').textContent = u.replace(/^https?:\/\//, '');
          $('netStatus').textContent = 'السيرفر شغال — صاحبك يفتح العنوان ده في المتصفح على نفس الشبكة، أو يكتبه هنا ويضغط انضم';
        });
        return;
      }
      Net.hostStart(function (msg) { $('netStatus').textContent = msg; });
    });
    $('netJoinBtn').addEventListener('click', function () {
      var v = ($('netCodeInput').value || '').trim();
      if (!v) { $('netStatus').textContent = 'اكتب IP المضيف'; return; }
      if (/^\d{4}$/.test(v)) { Net.clientJoin(v, function (msg) { $('netStatus').textContent = msg; }); return; }
      if (Net.clientPoll) {
        Net.clientPoll(v, 'الشيف');
        $('netStatus').textContent = 'بحاول أدخل على ' + v + '…';
        setTimeout(function () { if (Net.mode === 'client') $('netStatus').textContent = 'دخلت! يلا نطبخ'; }, 2500);
        return;
      }
      $('netStatus').textContent = 'الطريقة دي محتاجة نسخة التطبيق';
    });
    window.MATAMNA_NET_SHOW = function () { d.classList.remove('hidden'); };
    window.MATAMNA_NET_HIDE = function () { d.classList.add('hidden'); };
    window.MATAMNA_NET_STATUS = function (t) { $('netStatus').textContent = t; };
    window.MATAMNA_NET_CODE = function (c) {
      var b = $('netCodeBox'); if (b) { b.classList.remove('hidden'); $('netCode').textContent = c; }
    };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', buildUI);
  else buildUI();

  /* الزرار بيفضل مقفول لحد ما وضع الـ LAN يخلص — بنعرض اللوحة للاختبار بس */
  document.addEventListener('DOMContentLoaded', function () {
    var fb = document.getElementById('friendsBtn');
    if (!fb) return;
    fb.disabled = false;
    fb.classList.remove('locked');
    var soon = fb.querySelector('.soon');
    if (soon && soon.parentNode) soon.parentNode.removeChild(soon);
    fb.addEventListener('click', function (e) {
      if (fb.disabled) { e.preventDefault(); return; }
      e.preventDefault();
      if (window.MATAMNA_NET_SHOW) window.MATAMNA_NET_SHOW();
    });
  });
  window.MATAMNA_NET_ENABLE = function () {
    var fb = document.getElementById('friendsBtn');
    if (!fb) return;
    fb.disabled = false;
    fb.classList.remove('locked');
    var soon = fb.querySelector('.soon');
    if (soon && soon.parentNode) soon.parentNode.removeChild(soon);
  };

  /* أول ما الاتصال يقوم: اقفل الشاشة وابدأ اللعب */
  Net.onConnect = function (r) {
    if (window.MATAMNA_NET_HIDE) window.MATAMNA_NET_HIDE();
    if (window.MATAMNA_NET_STATUS) window.MATAMNA_NET_STATUS('متصلين');
    var b = document.getElementById('startBtn');
    var tut = document.getElementById('tutorial');
    if (tut && !tut.classList.contains('hidden')) document.getElementById('tutStart').click();
    else if (b && document.getElementById('menu') && !document.getElementById('menu').classList.contains('hidden')) b.click();
  };
  Net.onCode = function (c) { if (window.MATAMNA_NET_CODE) window.MATAMNA_NET_CODE(c); };
})();
