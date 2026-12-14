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
    role = 'host'; Net.mode = 'host'; remotes = {};
    loadPeer(function (err) {
      if (err) { role = 'local'; Net.mode = 'local'; setStatus(err.message); return; }
      var tries = 0;
      var SLOTS = [1001, 1002, 1003, 1004, 1005, 1006, 1007, 1008];
      (function makeRoom() {
        tries++;
        code = tries <= SLOTS.length ? String(SLOTS[tries - 1]) : String(Math.floor(1000 + Math.random() * 9000));
        if (peer) { try { peer.destroy(); } catch (e) {} }
        peer = new window.Peer('matamna-' + code, { debug: 0 });
        peer.on('open', function () {
          setStatus('كود الغرفة: ' + code + '  —  مستني صاحبك يدخل…');
          if (Net.onCode) Net.onCode(code);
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

  /* ---------- دخول تلقائي: بيدور على الغرف المفتوحة (1001..1008) ---------- */
  Net.autoJoin = function (cb) {
    if (role === 'host' || Net.mode === 'host') { try { Net.stop(); } catch (e) {} }
    statusCb = cb;
    if (Net.mode === 'host') { setStatus('انت عامل غرفة بالفعل — ابعت الكود لصاحبك'); return; }
    role = 'client'; Net.mode = 'client'; remotes = {};
    var SLOTS = [1001, 1002, 1003, 1004, 1005, 1006, 1007, 1008];
    loadPeer(function (err) {
      if (err) { role = 'local'; Net.mode = 'local'; setStatus(err.message); return; }
      if (peer) { try { peer.destroy(); } catch (e) {} }
      peer = new window.Peer({ debug: 0 });
      var i = 0, found = false;
      setStatus('بدور على غرفة مفتوحة…');
      function next() {
        if (found) return;
        if (i >= SLOTS.length) { setStatus('مفيش غرفة مفتوحة دلوقتي — اسأل صاحبك عن الكود واكتبه تحت'); role = 'local'; Net.mode = 'local'; return; }
        var c2 = SLOTS[i++];
        var done = false;
        var timer = setTimeout(function () { if (!done) { done = true; try { conn2.close(); } catch (e) {} next(); } }, 2200);
        var conn2 = peer.connect('matamna-' + c2, { reliable: true });
        conn2.on('open', function () {
          if (found) return;
          found = true; done = true; clearTimeout(timer);
          code = String(c2);
          wire(conn2);
        });
        conn2.on('error', function () { if (!done) { done = true; clearTimeout(timer); next(); } });
      }
      peer.on('open', function () { next(); });
      peer.on('error', function (e) { if (e && e.type !== 'peer-unavailable') setStatus('مشكلة في الشبكة: ' + (e && e.type ? e.type : '')); });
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
      '#netSteps{font-size:10.5px;color:#7a5a34;line-height:1.5;text-align:right;background:#fdf3e2;border-radius:10px;padding:5px 8px;margin:0 0 4px}'
    ].join('');
    document.head.appendChild(st);

    var d = document.createElement('div');
    d.id = 'netUI'; d.className = 'hidden';
    d.innerHTML = [
      '<div id="netCard">',
      '  <h3>العب مع صاحبك</h3>',
      '  <div id="netStatus">بنجهّز الغرفة…</div>',
      '  <div id="netAddrBox"><div id="netAddrLabel">كود الغرفة — ابعته لصاحبك</div>',
      '    <div id="netAddr">—</div>',
      '    <button class="nbtn" id="netHostBtn" style="margin-top:4px">افتح غرفة وطلع كود</button>',
      '    <button class="nbtn gho" id="netCopy" style="margin-top:4px">انسخ الكود</button></div>',
      '  <div id="netSteps">١) انت: افتح غرفة واسيب اللعبة مفتوحة<br>٢) صاحبك: يتصل بنفس شبكة الواي فاي (أو الهوت سبوت بتاعك) ويفتح اللعبة<br>٣) يكتب الكود أو العنوان اللي فوق ويدوس «اتصل» — وبيدخل يلعب معاك على طول</div>',
      '  <div class="netsep">صاحبك بيكتب الكود هنا</div>',
      '  <input id="netCodeInput" inputmode="numeric" placeholder="----" dir="ltr">',
      '  <div id="netRow"><button class="nbtn" id="netJoinBtn">اتصل وادخل اللعب</button></div>',
      '  <div id="netCodeBox" class="hidden"><div id="netCode" style="letter-spacing:0;font-size:15px">----</div></div>',
      '  <div id="netHint">لو انتوا على نفس شبكة الواي فاي: افتح «خيارات زيادة» وجرب البحث التلقائي</div>',
      '  <div id="netDiag" style="font-size:10px;color:#9a8364;text-align:right;margin:-2px 0 2px"></div>',
      '  <button class="nbtn" id="netAutoBtn">دخول تلقائي — دوّر على غرفة مفتوحة</button>',
      '  <div id="netListBox"><div class="nempty">لسه مفيش — دوس «دوّر» تحت</div></div>',
      '  <button class="nbtn gho" id="netScanBtn">دوّر على مطاعم على نفس الشبكة</button>',
      '  <button class="nbtn gho" id="netClose">رجوع</button>',
      '</div>'
    ].join('');
    document.body.appendChild(d);

    var $ = function (id) { return document.getElementById(id); };
    $('netClose').addEventListener('click', function () {
      d.classList.add('hidden');
      try { if (Net.stopServer) Net.stopServer(); } catch (e) {}
      try { if (Net.role && Net.role() === 'host' && !(Net.isOpen && Net.isOpen())) Net.stop(); } catch (e) {}
    });
    /* الغرفة بتفتح لوحدها أول ما اللعب يبدأ — مفيش زرار للمضيف */
    Net.autoHost = function () {
      if (Net.mode === 'client') return;
      if (Net.mode === 'host' || (Net.role && Net.role() === 'host')) return;
      var st = function (t) { var e = document.getElementById('netStatus'); if (e) e.textContent = t; };
      var showAddr = function (u) {
        var box = document.getElementById('netCodeBox'), c = document.getElementById('netCode');
        var clean = String(u || '').replace(/^https?:\/\//, '');
        var big = document.getElementById('netAddr');
        if (big && clean) { big.textContent = clean; big.setAttribute('data-addr', clean); }
        if (box && c && clean) {
          box.classList.remove('hidden');
          c.textContent = 'عنوان مطعمك: ' + clean;
          c.setAttribute('data-addr', clean);
          c.style.letterSpacing = '0';
          c.style.fontSize = '14px';
          c.style.direction = 'ltr';
        }
        return clean;
      };
      var copyBtn = document.getElementById('netCopy');
      if (copyBtn && !copyBtn.__wired) {
        copyBtn.__wired = true;
        copyBtn.addEventListener('click', function () {
          var c = document.getElementById('netAddr') || document.getElementById('netCode');
          var v = (c && (c.getAttribute('data-addr') || c.textContent)) || '';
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
                var box = document.getElementById('netCodeBox'), c = document.getElementById('netCode');
                var big = document.getElementById('netAddr');
                if (code && box && c) {
                  box.classList.remove('hidden');
                  c.textContent = 'كود الغرفة: ' + code;
                  if (big) { big.textContent = 'كود الغرفة: ' + code; big.setAttribute('data-addr', code); }
                  st('قول لصاحبك يكتب الكود ده في خانة الآي بي');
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
    $('netHostBtn').addEventListener('click', function () {
      if (Net.mode === 'host' || (Net.role && Net.role() === 'host')) {
        var a = document.getElementById('netAddr');
        var c = Net.currentCode && Net.currentCode();
        if (a && c) { a.textContent = 'كود الغرفة: ' + c; a.setAttribute('data-addr', c); }
        return;
      }
      Net.hostStart(function (msg) { $('netStatus').textContent = msg; });
      var hb2 = document.getElementById('netHostBtn');
      if (hb2) hb2.textContent = 'الغرفة مفتوحة — ابعت الكود لصاحبك';
      /* نكتب الكود في الصندوق الكبير مهما حصل — من المصدر نفسه */
      var iv = setInterval(function () {
        var c = Net.currentCode && Net.currentCode();
        var a = document.getElementById('netAddr');
        if (c && a) { a.textContent = 'كود الغرفة: ' + c; a.setAttribute('data-addr', c); }
      }, 400);
      setTimeout(function () { clearInterval(iv); }, 20000);
    });
    $('netAutoBtn').addEventListener('click', function () {
      /* الأول بندور على غرف اللعبة المفتوحة على النت — دي اللي بتشتغل على الموبايل */
      if (Net.autoJoin) { Net.autoJoin(function (msg) { $('netStatus').textContent = msg; }); return; }
      $('netStatus').textContent = 'الدخول التلقائي مش متاح في النسخة دي';
    });
    $('netScanBtn').addEventListener('click', function () {
      /* بحث الشبكة المحلية — بيشتغل جوه التطبيق لما سيرفر الجهاز يشتغل */
      if (!Net.scan) { $('netStatus').textContent = 'البحث على الشبكة المحلية مش متاح هنا — استخدم الدخول التلقائي'; return; }
      $('netStatus').textContent = 'بدوّر على مطاعم على نفس الشبكة…';
      Net.scan(null).then(function (res) {
        showList(res.list, res.blocked);
        if (res.list.length === 1) {
          Net.joinHost(res.list[0].host);
          $('netStatus').textContent = 'لقيت مطعم «' + res.list[0].name + '» — دخلت';
          if (window.MATAMNA_NET_HIDE) window.MATAMNA_NET_HIDE();
        } else if (res.list.length > 1) {
          $('netStatus').textContent = 'لقيت ' + res.list.length + ' مطاعم — اختار واحد';
        } else {
          $('netStatus').textContent = res.blocked ? 'المتصفح منع البحث — استخدم الدخول التلقائي بالكود' : 'مفيش مطعم على نفس الشبكة';
        }
      });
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
