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

  var peer = null, conn = null, role = 'local', code = null, roomTimer = null, lobbyPeer = null, lobbySlot = 0;
  var remotes = {};          // peerId -> { x, z, yaw, name, carrying, seen }
  var statusCb = null, tickTimer = null, started = false;
  var PEER_URL = 'https://unpkg.com/peerjs@1.5.2/dist/peerjs.min.js';

  function setStatus(t) { if (statusCb) statusCb(t); }

  function loadPeer(cb) {
    if (window.Peer) return cb(null);
    /* المكتبة بقت جوه اللعبة — مش محتاجة نت. لو مش موجودة نجرب النت كخطة بديلة */
    var s = document.createElement('script');
    s.src = 'peerjs.min.js';
    s.onload = function () {
      if (window.Peer) return cb(null);
      var s2 = document.createElement('script');
      s2.src = PEER_URL;
      s2.onload = function () { cb(window.Peer ? null : new Error('مكتبة الاتصال مش موجودة')); };
      s2.onerror = function () { cb(new Error('مش قادر أحمّل مكتبة الاتصال — اتأكد من النت')); };
      document.head.appendChild(s2);
    };
    s.onerror = function () {
      var s2 = document.createElement('script');
      s2.src = PEER_URL;
      s2.onload = function () { cb(window.Peer ? null : new Error('مكتبة الاتصال مش موجودة')); };
      s2.onerror = function () { cb(new Error('مش قادر أحمّل مكتبة الاتصال — اتأكد من النت')); };
      document.head.appendChild(s2);
    };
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
    /* لو الغرفة لسه مفتوحة من شوية، نرجّع نفس الكود بدل ما نعمل غرفة جديدة */
    if (roomTimer) { clearTimeout(roomTimer); roomTimer = null; }
    if (role === 'host' && peer && code && !peer.destroyed && !peer.disconnected) {
      if (Net.onCode) Net.onCode(code);
      cb && cb('كود الغرفة: ' + code + '  —  مستني صاحبك يدخل…');
      return;
    }
    role = 'host'; Net.mode = 'host'; remotes = {};
    loadPeer(function (err) {
      if (err) { role = 'local'; Net.mode = 'local'; setStatus(err.message); return; }
      var tries = 0;
      (function makeRoom() {
        tries++;
        /* كود عشوائي مختلف كل مرة — ٤ أرقام مش متسلسلة */
        code = String(Math.floor(1000 + Math.random() * 9000));
        if (peer) { try { peer.destroy(); } catch (e) {} }
        peer = new window.Peer('matamna-' + code, { debug: 0 });
        peer.on('open', function () {
          setStatus('كود الغرفة: ' + code + '  —  مستني صاحبك يدخل…');
          if (Net.onCode) Net.onCode(code);
          try { registerLobby(); } catch (e) {}
        });
        peer.on('connection', wire);
        peer.on('error', function (e) {
          if (e && (e.type === 'unavailable-id') && tries < 12) { setTimeout(makeRoom, 150); return; }
          if (e && e.type === 'peer-unavailable') return;
          setStatus('مشكلة في الشبكة: ' + (e && e.type ? e.type : ''));
        });
      })();
    });
  };

  /* ---------- العميل ---------- */
  Net.clientJoin = function (c, cb) {
    if (role === 'host' || Net.mode === 'host') { try { Net.stop(); } catch (e) {} }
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

  /* لوبي: معرّف معروف بيقول كود الغرفة لأي حد بيدور عليها */
  function registerLobby() {
    function trySlot(n) {
      if (n > 8) return;
      if (lobbyPeer) { try { lobbyPeer.destroy(); } catch (e) {} }
      lobbyPeer = new window.Peer('matamna-lobby-' + n, { debug: 0 });
      lobbySlot = n;
      lobbyPeer.on('open', function () {
        lobbyPeer.on('connection', function (c) {
          c.on('open', function () {
            try { c.send({ k: 'lobby', code: code, name: (Net.players.local && Net.players.local.name) || 'الشيف' }); } catch (e) {}
            setTimeout(function () { try { c.close(); } catch (e) {} }, 500);
          });
        });
      });
      lobbyPeer.on('error', function (e) {
        if (e && e.type === 'unavailable-id') { setTimeout(function () { trySlot(n + 1); }, 250); }
      });
    }
    trySlot(1);
  }
  function dropLobby() {
    if (lobbyPeer) { try { lobbyPeer.destroy(); } catch (e) {} }
    lobbyPeer = null; lobbySlot = 0;
  }

  /* ---------- دخول تلقائي: بيدور على غرف مفتوحة عن طريق اللوبي ---------- */
  /* بيدور على الغرف المفتوحة ويرجع قايمة {code,name} */
  Net.scanRooms = function (cb) {
    loadPeer(function (err) {
      if (err) { cb([]); return; }
      var scanPeer = new window.Peer({ debug: 0 });
      var found = [], pending = 8, done = false;
      function finish() { if (done) return; done = true; try { scanPeer.destroy(); } catch (e) {} cb(found); }
      scanPeer.on('open', function () {
        for (var i = 1; i <= 8; i++) (function (slot) {
          var c = scanPeer.connect('matamna-lobby-' + slot, { reliable: true });
          var t = setTimeout(function () { pending--; if (!pending) finish(); try { c.close(); } catch (e) {} }, 2200);
          c.on('open', function () {});
          c.on('data', function (d) {
            if (d && d.k === 'lobby' && d.code) {
              var dup = false;
              for (var k = 0; k < found.length; k++) if (found[k].code === String(d.code)) dup = true;
              if (!dup) found.push({ code: String(d.code), name: d.name || 'الشيف' });
            }
            clearTimeout(t); pending--; try { c.close(); } catch (e) {} if (!pending) finish();
          });
          c.on('error', function () { clearTimeout(t); pending--; if (!pending) finish(); });
        })(i);
      });
      scanPeer.on('error', function (e) {
        /* فشل الاتصال بسلوت فاضي مش خطأ عام — نكمل باقي السلوتات */
        if (e && e.type === 'peer-unavailable') return;
        finish();
      });
      setTimeout(function () { if (!done) finish(); }, 6000);
    });
  };

  /* بتدور على غرفة على نفس الشبكة (جيت واي الهوت سبوت/الراوتر) */
  Net.findLanRoom = function (cb) {
    var LI = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.LanInfo;
    if (!LI || !LI.getNet) { cb(null, 'bridge'); return; }
    LI.getNet().then(function (r) {
      var gw = (r && r.gateway) || '';
      if (!gw) { cb(null, 'nogw'); return; }
      var LP = window.__LAN_PORT || 8080;
      var ctl = window.AbortController ? new AbortController() : null;
      var to = setTimeout(function () { if (ctl) ctl.abort(); }, 2500);
      fetch('http://' + gw + ':' + LP + '/ping', { cache: 'no-store', signal: ctl ? ctl.signal : undefined })
        .then(function (res) { return res.json(); })
        .then(function (j) { clearTimeout(to); cb(j && j.ok ? (gw + ':' + LP) : null, 'probe'); })
        .catch(function () { clearTimeout(to); cb(null, 'probe'); });
    }).catch(function () { cb(null, 'error'); });
  };

  Net.autoJoin = function (cb) {
    if (role === 'host' || Net.mode === 'host') { try { Net.stop(); } catch (e) {} }
    statusCb = cb;
    setStatus('بدور على غرفة على نفس الشبكة…');
    Net.findLanRoom(function (addr, why) {
      if (addr) {
        setStatus('لقيت غرفة على ' + addr + ' — بدخل…');
        Net.clientPoll(addr, (Net.players.local && Net.players.local.name) || 'الشيف');
        return;
      }
      /* مفيش شبكة أو مفيش سيرفر → ندور على غرف الكود */
      if (why === 'bridge') setStatus('مش قادر أقرا عنوان الشبكة — بدور على غرف الكود…');
      else setStatus('مفيش غرفة على الشبكة — بدور على غرف الكود…');
      tryPeerLobby(cb);
    });
  };

  function tryPeerLobby(cb) {
    statusCb = cb;
    role = 'client'; Net.mode = 'client'; remotes = {};
    loadPeer(function (err) {
      if (err) { role = 'local'; Net.mode = 'local'; setStatus(err.message); return; }
      if (peer) { try { peer.destroy(); } catch (e) {} }
      peer = new window.Peer({ debug: 0 });
      var n = 1, found = false;
      setStatus('بدور على غرفة مفتوحة…');
      peer.on('open', function () { probe(); });
      peer.on('error', function () {});
      function probe() {
        if (found) return;
        if (n > 8) {
          setStatus('مفيش غرفة مفتوحة دلوقتي — اسأل صاحبك عن الكود واكتبه');
          role = 'local'; Net.mode = 'local';
          return;
        }
        var slot = n++;
        var done = false;
        var c = peer.connect('matamna-lobby-' + slot, { reliable: true });
        var timer = setTimeout(function () { if (!done) { done = true; try { c.close(); } catch (e) {} probe(); } }, 1800);
        c.on('open', function () {
          c.on('data', function (d) {
            if (done) return;
            if (d && d.k === 'lobby' && d.code) {
              done = true; clearTimeout(timer); found = true;
              try { c.close(); } catch (e) {}
              Net.clientJoin(String(d.code), cb);
            }
          });
        });
        c.on('error', function () { if (!done) { done = true; clearTimeout(timer); probe(); } });
      }
    });
  }

  Net.stop = function () {
    if (roomTimer) { clearTimeout(roomTimer); roomTimer = null; }
    try { if (conn) conn.send({ k: 'bye' }); } catch (e) {}
    try { if (conn) conn.close(); } catch (e) {}
    try { if (peer) peer.destroy(); } catch (e) {}
    dropLobby();
    peer = null; conn = null; role = 'local'; Net.mode = 'local'; remotes = {};
  };

  Net.role = function () { return role; };
  Net.lobbySlot = function () { return lobbySlot; };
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
      '#netCard{background:#fff7ea;border:2px solid #c99a5f;border-radius:14px;padding:7px 10px;',
      'max-width:420px;width:100%;max-height:96vh;overflow:auto;box-shadow:0 10px 30px rgba(0,0,0,.4);text-align:center}',
      '#netCard .nempty{font-size:11px;line-height:1.2;color:#8a7455;padding:0 2px}',
      '#netCard h3{margin:0 0 2px;font-size:15px;line-height:1.15;color:#8a4b1e}',
      '#netStatus{font-size:11px;line-height:1.2;color:#6c5a45;margin:1px 0 3px;font-weight:700}',
      '#netCard .nbtn{display:block;width:100%;margin-top:4px;padding:5px;border:none;border-radius:10px;',
      'font-family:inherit;font-size:13px;line-height:1.15;font-weight:800;background:#f0dcbd;color:#3a2a17;',
      'border-bottom:3px solid #c9a474;cursor:pointer}',
      '#netCard .nbtn.pri{background:#e0863c;color:#fff9ef;border-bottom-color:#a85a1f}',
      '#netCard .nbtn.gho{background:transparent;border:2px solid #c9a474;font-size:12.5px;padding:5px}',
      '#netCode{font-size:26px;font-weight:900;letter-spacing:6px;color:#8a4b1e;margin:6px 0}',
      '#netCodeInput{width:100%;padding:6px;border-radius:10px;border:2px solid #d9b98d;',
      'font-family:inherit;font-size:15px;line-height:1.2;font-weight:800;text-align:center;letter-spacing:3px;',
      'background:#fffdf8;color:#2b2015;margin-top:4px}',
      '#netRow{display:flex;gap:6px}',
      '#netRow .nbtn{margin-top:6px}',
      '#netCard .netsep{font-size:10.5px;line-height:1.1;font-weight:800;color:#8a7455;margin:4px 0 1px}',
      '#netListBox{display:flex;flex-direction:column;gap:4px;margin-top:4px}',
      '#netSlots{display:flex;gap:5px}',
      '#netSlots .slotbtn{flex:1;padding:5px 2px;border-radius:10px;border:2px solid #d9b98d;background:#fffdf8;',
      'font-family:inherit;font-size:12px;font-weight:800;color:#6b4a2a;cursor:pointer}',
      '#netSlots .slotbtn.on{background:#e0863c;border-color:#a85a1f;color:#fff9ef}',
      '#netListBox button{display:flex;justify-content:space-between;align-items:center;gap:8px;',
      '  width:100%;padding:6px 10px;border-radius:10px;border:2px solid #e2c9a2;background:#fffaf0;',
      '  font-family:inherit;font-size:12.5px;font-weight:800;color:#6b4a2a;cursor:pointer}',
      '#netListBox button span{font-weight:600;font-size:11px;color:#8a7455;direction:ltr}',
      '#netHint{font-size:10.5px;color:#9a8364;margin:-2px 0 2px;text-align:right}',
      '#netAddrBox{background:#fff6e6;border:2px solid #e2c9a2;border-radius:12px;padding:6px 8px;margin:4px 0 6px;text-align:center}',
      '#netAddrLabel{font-size:10.5px;color:#8a7455;font-weight:800}',
      '#netAddr{font-size:17px;font-weight:900;color:#6b4a2a;direction:ltr;letter-spacing:.5px;margin:2px 0}',
      '#netSteps{font-size:10.5px;color:#7a5a34;line-height:1.5;text-align:right;background:#fdf3e2;border-radius:10px;padding:5px 8px;margin:0 0 4px}',
      '#netDiagBox{background:#f7f1e6;border:1px solid #e2d3ba;border-radius:10px;padding:4px 8px;margin:4px 0}',
      '#netDiagBox .drow{display:flex;justify-content:space-between;gap:8px;font-size:10.5px;color:#7a5a34;line-height:1.7}',
      '#netDiagBox .drow b{direction:ltr;font-weight:900;color:#5c4222}',
      '.netpath{font-size:12px;font-weight:900;color:#6b4a2a;text-align:right;margin:6px 0 2px}',
      '.netcond{font-size:9.5px;font-weight:700;color:#9a8364}'
    ].join('');
    document.head.appendChild(st);

    var d = document.createElement('div');
    d.id = 'netUI'; d.className = 'hidden';
    d.innerHTML = [
      '<div id="netCard">',
      '  <h3>العب مع صاحبك</h3>',
      '  <div id="netStatus">افتح غرفة الأول، وبعدها اختار المسار اللي يناسبك</div>',
      '  <button class="nbtn" id="netHostBtn" style="margin-top:4px">افتح غرفة</button>',
      '  <div class="netpath">١) على نفس الشبكة — من غير نت <span class="netcond">(هوت سبوت من تليفونك أو نفس الواي فاي)</span></div>',
      '  <div id="netAddrBox"><div id="netAddrLabel">العنوان اللي صاحبك يكتبه</div>',
      '    <div id="netAddr2" style="font-size:17px;font-weight:900;color:#6b4a2a;direction:ltr;margin:2px 0">—</div>',
      '    <button class="nbtn gho" id="netCopy" style="margin-top:4px">انسخ العنوان</button></div>',
      '  <div id="netHint">صاحبك يتصل بنفس الشبكة، ويفتح اللعبة، ويكتب العنوان ده في الخانة اللي تحت</div>',
      '  <div id="netDiagBox">',
      '    <div class="drow"><span>عنوان الجهاز</span><b id="netIp">بيتحقق…</b></div>',
      '    <div class="drow"><span>البورت</span><b id="netPort">—</b></div>',
      '    <div class="drow"><span>السيرفر المحلي</span><b id="netSrv">—</b></div>',
      '    <div class="drow"><span>حالة الاتصال</span><b id="netConn">مش متصل</b></div>',
      '  </div>',
      '  <div class="netpath">٢) بكود الغرفة — محتاج نت على التليفونين</div>',
      '  <div id="netCodeBox" style="text-align:center"><div id="netAddr" style="font-size:17px;font-weight:900;color:#6b4a2a;direction:ltr">—</div></div>',
      '  <div id="netSteps">لو مش عندك نت: استخدم العنوان اللي فوق وانتوا على نفس الشبكة</div>',
      '  <div class="netsep">صاحبك يكتب العنوان أو الكود هنا</div>',
      '  <button class="nbtn" id="netAutoBtn">دخول تلقائي — ادخل أول غرفة مفتوحة</button>',
      '  <button class="nbtn gho" id="netScanBtn">دوّر على غرف مفتوحة</button>',
      '  <div id="netFound"></div>',
      '  <input id="netCodeInput" inputmode="text" placeholder="----" dir="ltr">',
      '  <div id="netRow"><button class="nbtn" id="netJoinBtn">اتصل وادخل اللعب</button></div>',
      '  <button class="nbtn gho" id="netClose">رجوع</button>',
      '</div>'
    ].join('');
    document.body.appendChild(d);

    var $ = function (id) { return document.getElementById(id); };
    $('netClose').addEventListener('click', function () {
      d.classList.add('hidden');
      try { if (Net.stopServer) Net.stopServer(); } catch (e) {}
      /* الغرفة بتفضل مفتوحة ٤٥ ثانية كمان — لو رجع بسرعة صاحبه يلاقيها */
      try { if (Net.releaseRoom) Net.releaseRoom(45000); } catch (e) {}
    });
    /* الغرفة بتفتح لوحدها أول ما اللعب يبدأ — مفيش زرار للمضيف */
    Net.autoHost = function () {
      if (Net.mode === 'client') return;
      if (Net.mode === 'host' || (Net.role && Net.role() === 'host')) return;
      var st = function (t) { var e = document.getElementById('netStatus'); if (e) e.textContent = t; };
      var showAddr = function (u) {
        var clean = String(u || '').replace(/^https?:\/\//, '');
        var big = document.getElementById('netAddr2');
        if (big && clean) { big.textContent = clean; big.setAttribute('data-addr', clean); }

        return clean;
      };
      var copyBtn = document.getElementById('netCopy');
      if (copyBtn && !copyBtn.__wired) {
        copyBtn.__wired = true;
        copyBtn.addEventListener('click', function () {
          var c = document.getElementById('netAddr2');
          var v = (c && (c.getAttribute('data-addr') || c.textContent)) || '';
          if (!v || v === '—' || v === 'مش متاح') {
            var c2 = document.getElementById('netAddr');
            v = (c2 && (c2.getAttribute('data-addr') || c2.textContent)) || '';
          }
          v = String(v).replace('كود الغرفة: ', '').replace('عنوان مطعمك: ', '').trim();
          try {
            if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(v);
            else { var ta = document.createElement('textarea'); ta.value = v; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); document.body.removeChild(ta); }
            var st2 = document.getElementById('netStatus');
            if (st2) st2.textContent = 'اتنسخ — ابعته لصاحبك';
          } catch (e) {}
        });
      }
      if (Net.startServer) {
        Net.startServer(function (err, urls) {
          if (err) {
            /* لو السيرفر المحلي مش شغال، نفتح غرفة أونلاين بكود بدل ما نقف */
            st('السيرفر المحلي مش شغال — بفتح غرفة أونلاين بكود…');
            if (Net.hostStart) {
              Net.hostStart(function (msg) { st(msg); });
              var t = setInterval(function () {
                var big = document.getElementById('netAddr');
                if (code && big) {
                  big.textContent = 'كود الغرفة: ' + code;
                  big.setAttribute('data-addr', code);
                  st('قول لصاحبك يكتب الكود ده في الخانة اللي تحت');
                  clearInterval(t);
                }
              }, 500);
              setTimeout(function () { clearInterval(t); }, 15000);
            }
            return;
          }
          var u = (urls && urls[0]) || '';
          st(u ? 'مطعمك مفتوح للصحاب على ' + showAddr(u) : 'مطعمك مفتوح للصحاب');
        });
        return;
      }
      if (Net.hostStart) Net.hostStart(function (msg) { st(msg); });
    };

    function showList(list, blocked) {
      var box = $('netListBox');
      if (!box) return;
      box.classList.remove('hidden');
      box.innerHTML = '';
      if (!list.length) {
        var p = document.createElement('div');
        p.style.fontSize = '12px';
        p.style.color = '#8a7455';
        p.textContent = blocked
          ? 'المتصفح منع البحث التلقائي على الشبكة. اكتب الآي بي تحت (جوه التطبيق البحث بيشتغل).'
          : 'مفيش مطعم مفتوح دلوقتي على الشبكة. اتأكد إن صاحبك فاتح اللعبة وبدأ يلعب.';
        box.appendChild(p);
        return;
      }
      list.forEach(function (s2) {
        var b = document.createElement('button');
        b.type = 'button';
        var t = document.createElement('b');
        t.textContent = s2.name;
        var sp = document.createElement('span');
        sp.textContent = s2.host;
        b.appendChild(t); b.appendChild(sp);
        b.addEventListener('click', function () {
          Net.joinHost(s2.host);
          $('netStatus').textContent = 'دخلت مطعم «' + s2.name + '» — يلا نطبخ';
          if (window.MATAMNA_NET_HIDE) window.MATAMNA_NET_HIDE();
        });
        box.appendChild(b);
      });
    }
    function setTxt(id, t) { var e = document.getElementById(id); if (e) e.textContent = t; }
    function readLanIp() {
      var P = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.LanInfo;
      if (!P || !P.getIp) { setTxt('netIp', 'مش قادر أقرا عنوان الشبكة'); return; }
      try {
        P.getIp().then(function (r) {
          if (r && r.ok && r.ip) setTxt('netIp', r.ip + (r.iface ? ' (' + r.iface + ')' : ''));
          else setTxt('netIp', 'مش لاقي شبكة — شغّل الواي فاي أو الهوت سبوت');
        }).catch(function () { setTxt('netIp', 'مش قادر أقرا عنوان الشبكة'); });
      } catch (e) { setTxt('netIp', 'مش قادر أقرا عنوان الشبكة'); }
    }
    function refreshDiag() {
      setTxt('netPort', (Net.serverPort && Net.serverPort()) || '—');
      setTxt('netSrv', (Net.serverRunning && Net.serverRunning()) ? 'شغال' : 'مقفول');
      var r = Net.role && Net.role();
      var open = Net.isOpen && Net.isOpen();
      setTxt('netConn', open ? (r === 'host' ? 'فيه صاحبك معاك' : 'متصل بالمضيف') : (r === 'host' ? 'مستني صاحبك' : 'مش متصل'));
    }
    Net.refreshDiag = refreshDiag;
    setInterval(function () { try { refreshDiag(); } catch (e) {} }, 900);

    $('netAutoBtn').addEventListener('click', function () {
      $('netStatus').textContent = 'بدور على غرفة مفتوحة…';
      Net.autoJoin(function (msg) { $('netStatus').textContent = msg; });
    });
    $('netScanBtn').addEventListener('click', function () {
      var box = $('netFound');
      $('netStatus').textContent = 'بدور على غرف على نفس الشبكة…';
      if (box) box.innerHTML = '';
      Net.findLanRoom(function (addr, why) {
        if (addr) {
          $('netStatus').textContent = 'لقيت غرفة على ' + addr;
          if (box) {
            box.innerHTML = '';
            var b0 = document.createElement('button');
            b0.type = 'button'; b0.className = 'nbtn';
            b0.textContent = 'ادخل الغرفة اللي على ' + addr;
            b0.addEventListener('click', function () {
              $('netStatus').textContent = 'بدخل…';
              Net.clientPoll(addr, (Net.players.local && Net.players.local.name) || 'الشيف');
            });
            box.appendChild(b0);
          }
          return;
        }
        $('netStatus').textContent = (why === 'bridge')
          ? 'مش قادر أقرا عنوان الشبكة — استخدم الكود'
          : 'مفيش غرفة مفتوحة دلوقتي — اسأل صاحبك عن الكود';
      });
      if (false) Net.scanRooms(function (list) {
        $('netStatus').textContent = list.length ? ('لقيت ' + list.length + ' غرفة مفتوحة') : 'مفيش غرفة مفتوحة دلوقتي — اسأل صاحبك عن الكود';
        if (!box) return;
        box.innerHTML = '';
        list.forEach(function (r) {
          var b = document.createElement('button');
          b.type = 'button'; b.className = 'nbtn';
          b.textContent = 'ادخل غرفة ' + r.name + ' — ' + r.code;
          b.addEventListener('click', function () {
            $('netStatus').textContent = 'بدخل غرفة ' + r.code + '…';
            Net.clientJoin(r.code, function (msg) { $('netStatus').textContent = msg; });
          });
          box.appendChild(b);
        });
      });
    });

    $('netHostBtn').addEventListener('click', function () {
      /* السيرفر المحلي (مسار الشبكة) */
      try {
        if (Net.startServer) {
          Net.startServer(function (err, urls2) {
            var a2 = document.getElementById('netAddr2');
            var dg = document.getElementById('netDiag');
            if (err || !urls2 || !urls2.length) {
              if (a2) a2.textContent = 'مش متاح';
              if (dg) dg.textContent = 'سيرفر الشبكة المحلية مش شغال — استخدم الكود';
            } else {
              var u = String(urls2[0]).replace(/^https?:\/\//, '');
              if (a2) { a2.textContent = u; a2.setAttribute('data-addr', u); }
              if (dg) dg.textContent = 'سيرفر الشبكة شغال — سيب اللعبة مفتوحة';
            }
            try { refreshDiag(); } catch (e) {}
          });
        }
      } catch (e) {}
      /* الغرفة الأونلاين (مسار الكود) */
      Net.hostStart(function (msg) { $('netStatus').textContent = msg; });
      var hb2 = document.getElementById('netHostBtn');
      if (hb2) hb2.textContent = 'الغرفة مفتوحة';
      var iv = setInterval(function () {
        var c = Net.currentCode && Net.currentCode();
        var a = document.getElementById('netAddr');
        if (c && a) { a.textContent = 'كود الغرفة: ' + c; a.setAttribute('data-addr', c); }
      }, 400);
      setTimeout(function () { clearInterval(iv); }, 20000);
    });
    $('netJoinBtn').addEventListener('click', function () {
      var v = ($('netCodeInput').value || '').trim();
      if (!v) { $('netStatus').textContent = 'اكتب كود الغرفة (٤ أرقام)'; return; }
      if (/^\d{4}$/.test(v)) { Net.clientJoin(v, function (msg) { $('netStatus').textContent = msg; }); return; }
      if (Net.clientPoll) {
        Net.clientPoll(v, 'الشيف');
        $('netStatus').textContent = 'بحاول أدخل على ' + v + '…';
        setTimeout(function () {
          if (Net.mode === 'client') {
            $('netStatus').textContent = 'دخلت! يلا نطبخ';
            if (window.MATAMNA_NET_HIDE) window.MATAMNA_NET_HIDE();
          } else {
            $('netStatus').textContent = 'مش قادر أوصل لـ' + v + ' — اتأكد من الآي بي وإنكم على نفس الشبكة';
          }
        }, 3000);
        return;
      }
      $('netStatus').textContent = 'الطريقة دي محتاجة نسخة التطبيق';
    });
    window.MATAMNA_NET_SHOW = function () {
      d.classList.remove('hidden');
      var dg = document.getElementById('netDiag');
      if (dg) {
        var has = !!(window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.HttpServer);
        dg.textContent = has ? 'سيرفر الجهاز: جاهز' : 'سيرفر الجهاز: مش متاح في النسخة دي';
      }
      try { readLanIp(); refreshDiag(); } catch (e) {}
      var hb = document.getElementById('netHostBtn');
      if (hb) {
        var hosting = (Net.mode === 'host' || (Net.role && Net.role() === 'host'));
        hb.textContent = hosting ? 'الغرفة مفتوحة — ابعت الكود لصاحبك' : 'افتح غرفة وطلع كود';
        if (!hosting) {
          var st0 = document.getElementById('netStatus');
          if (st0) st0.textContent = 'دوس «افتح غرفة» عشان يطلع كود، أو اكتب كود صاحبك تحت';
          var ad = document.getElementById('netAddr');
          if (ad) { ad.textContent = '—'; ad.removeAttribute('data-addr'); }
        }
      }
    };
    window.MATAMNA_NET_HIDE = function () { d.classList.add('hidden'); };
    window.MATAMNA_NET_STATUS = function (t) { $('netStatus').textContent = t; };
    window.MATAMNA_NET_CODE = function (c) {
      var a = $('netAddr'); if (a && c) { a.textContent = 'كود الغرفة: ' + c; a.setAttribute('data-addr', c); }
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
    if (window.MATAMNA_NET_STATUS) window.MATAMNA_NET_STATUS('متصلين');
    if (window.MATAMNA_NET_HIDE) window.MATAMNA_NET_HIDE();
    /* الضيف يدخل اللعب على طول — المضيف بيكمّل لعبه عادي */
    if (r === 'client' && window.MATAMNA_NET_ENTER_GAME) {
      window.MATAMNA_NET_ENTER_GAME(Net.hostName || 'صاحبك');
      return;
    }
    if (r === 'host') return;
  };
  Net.onCode = function (c) { if (window.MATAMNA_NET_CODE) window.MATAMNA_NET_CODE(c); };
})();
