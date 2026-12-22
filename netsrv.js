/* ============================================================================
   netsrv.js — السيرفر المحلي جوه التطبيق (وضع اللعب مع الصحاب من غير نت)
   ----------------------------------------------------------------------------
   في نسخة الـAPK: المضيف بيشغّل سيرفر HTTP حقيقي جوه التطبيق (NanoHTTPD عن طريق
   @cantoo/capacitor-http-server). السيرفر بيخدم:
     GET  /              → ملفات اللعبة نفسها (بروكسي من أصل التطبيق)
     GET  /state         → لقطة حالة المطعم JSON
     POST /act           → فعل من لاعب تاني {type}
     GET  /ping          → {ok:true, name}
   الباقي على نفس الشبكة بيفتحوا http://<IP المضيف>:<PORT>/ في المتصفح ويلعبوا.
   مفيش نت، مفيش QR، مفيش signaling.
   ========================================================================== */
(function () {
  'use strict';
  var Net = window.MATAMNA_NET;
  if (!Net) return;

  var server = null, urls = [], port = 0, running = false;
  var guests = {};   // ip -> { x, z, yaw, name, seen }
  var radioLib = {}; // مكتبة الراديو المشتركة: id -> { name, size, type, b64 }
  var known = {};    // ip -> true (الضيوف اللي دخلوا ومخرجوش)
  var guestIds = {}; // ip -> معرّف ثابت للضيف (g1, g2, g3 …) — لحد ٤ لاعبين في الغرفة
  var guestSeq = 0;
  function guestId(ip) {
    if (!guestIds[ip]) guestIds[ip] = 'g' + (++guestSeq);
    return guestIds[ip];
  }
  /* كل الضيوف اللي ليهم مكان حديث — المضيف بيرسمهم كلهم */
  function guestPlayers(now) {
    var out = {};
    Object.keys(guests).forEach(function (ip) {
      var g = guests[ip];
      if (now - (g.seen || 0) > 6000) return;
      out[guestId(ip)] = { x: g.x, z: g.z, yaw: g.yaw, hy: g.hy, name: g.name || 'الشيف', look: g.look || null, carrying: g.carrying || null };
    });
    return out;
  }
  Net.guestPlayers = function () { return guestPlayers(Date.now()); };
  /* أقل/آخر تأخير بلّغ عنه الضيوف (مللي) */
  Net.guestRtt = function () {
    var best = 0;
    Object.keys(guests).forEach(function (ip) {
      var g = guests[ip];
      if (!g || Date.now() - (g.seen || 0) > 6000) return;
      if (g.rtt && (!best || g.rtt < best)) best = g.rtt;
    });
    return best;
  };
  var notices = [];  // { id, kind:'join'|'leave'|'buy', name, text }
  var noticeSeq = 0;
  /* كل لاعب بيقرا من مكانه (since) — عشان الإشعار يوصل للكل مش للمضيف بس */
  function pushNotice(n) {
    n.id = ++noticeSeq; notices.push(n);
    if (notices.length > 60) notices.splice(0, notices.length - 60);
  }

  /* إشعارات الدخول والخروج: مين دخل، مين خرج (مفيش رد ٦ ثواني)، ومين اشترى */
  function tickGuests(now) {
    Object.keys(guests).forEach(function (ip) {
      var g = guests[ip];
      if (!known[ip]) { known[ip] = true; pushNotice({ kind: 'join', name: g.name || 'الشيف' }); }
      if (now - (g.seen || 0) > 6000) {
        if (known[ip]) { pushNotice({ kind: 'leave', name: g.name || 'الشيف' }); delete known[ip]; }
        delete guests[ip];
      }
    });
  }
  Net.tickGuests = tickGuests;
  /* قبل كده الدالة دي مكانت بتتنادى من أي مكان — الضيف الغايب ماكانش بيتشال
     ولا إشعار «خرج» بيطلع، وكان بيفضل واقف على الباب للأبد. دلوقتي ليها ساعة خاصة بيها. */
  if (!Net.__guestTimer) {
    Net.__guestTimer = setInterval(function () { try { tickGuests(Date.now()); } catch (e) {} }, 1000);
  }
  Net.notices = notices;
  var CORS = {
    'access-control-allow-origin': '*',
    'access-control-allow-headers': 'content-type',
    'access-control-allow-methods': 'GET,POST,OPTIONS'
  };

  function plugin() {
    try {
      if (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.HttpServer) {
        return window.Capacitor.Plugins.HttpServer;
      }
    } catch (e) {}
    return null;
  }
  Net.hasServer = function () { return !!plugin(); };

  /* ---------- بروكسي ملفات اللعبة ---------- */
  function mimeOf(p) {
    if (/\.html?$/.test(p)) return 'text/html; charset=utf-8';
    if (/\.js$/.test(p)) return 'application/javascript; charset=utf-8';
    if (/\.json$/.test(p)) return 'application/json; charset=utf-8';
    if (/\.css$/.test(p)) return 'text/css; charset=utf-8';
    if (/\.png$/.test(p)) return 'image/png';
    if (/\.jpe?g$/.test(p)) return 'image/jpeg';
    if (/\.svg$/.test(p)) return 'image/svg+xml';
    return 'application/octet-stream';
  }

  function jsonResp(req, obj, status) {
    var P = plugin();
    return P.respond({
      requestId: req.requestId,
      status: status || 200,
      headers: Object.assign({ 'content-type': 'application/json; charset=utf-8' }, CORS),
      bodyText: JSON.stringify(obj)
    });
  }

  function proxyFile(req, path) {
    var P = plugin();
    var clean = path === '/' ? '/index.html' : path;
    if (clean.indexOf('..') >= 0) return jsonResp(req, { ok: false }, 400);
    return fetch(clean, { cache: 'no-store' }).then(function (r) {
      if (!r.ok) throw new Error('404');
      return r.text();
    }).then(function (txt) {
      return P.respond({
        requestId: req.requestId,
        status: 200,
        headers: Object.assign({ 'content-type': mimeOf(clean) }, CORS),
        bodyText: txt
      });
    }).catch(function () {
      return jsonResp(req, { ok: false, error: 'not found' }, 404);
    });
  }

  function onRequest(req) {
    var P = plugin();
    if (!P) return;
    var path = (req.path || '/').split('?')[0];
    var method = (req.method || 'GET').toUpperCase();
    /* تشخيص: هل الـWebView في الخلفية وقت الطلب؟ (تسجيل بس، مش بيغيّر أي حاجة) */
    try {
      Net.reqLog = Net.reqLog || [];
      Net.reqLog.push({ t: Date.now(), path: path, hidden: !!document.hidden });
      if (Net.reqLog.length > 200) Net.reqLog.splice(0, Net.reqLog.length - 200);
    } catch (e) {}

    if (method === 'OPTIONS') {
      return P.respond({ requestId: req.requestId, status: 204, headers: CORS, bodyText: '' });
    }

      /* ---------- الراديو: بنبعت الأغنية نفسها للضيف على أجزاء ---------- */
      /* /radio/put مش طلب تشغيل — ده رفع أغنية، وله فرعه لوحده تحت */
      if (req.path && req.path.indexOf('/radio') === 0 && path !== '/radio/put') {
        var qid = '';
        try { var qi = String(req.path).indexOf('id='); if (qi >= 0) { qid = String(req.path).slice(qi + 3).split('&')[0]; qid = decodeURIComponent(qid); } } catch (eq) {}
        if (qid && window.__sharedBlobs && window.__sharedBlobs[qid]) {
          var bb = window.__sharedBlobs[qid];
          var from2 = 0, len2 = 262144;
          try {
            var qs2 = String(req.path).split('?')[1] || '';
            var mf = /(?:^|&)from=(\d+)/.exec(qs2); if (mf) from2 = parseInt(mf[1], 10);
            var ml = /(?:^|&)len=(\d+)/.exec(qs2); if (ml) len2 = parseInt(ml[1], 10);
          } catch (e2) {}
          var end2 = Math.min(bb.size, from2 + len2);
          var fr2 = new FileReader();
          fr2.onload = function () {
            var d2 = String(fr2.result || '').split(',')[1] || '';
            try { jsonResp(req, { ok: true, from: from2, total: bb.size, type: bb.type || 'audio/mpeg', id: qid, data: d2 }); } catch (e3) {}
          };
          fr2.readAsDataURL(bb.slice(from2, end2));
          return;
        }
        if (qid) {
          /* الأغنية اللي ضافها الضيف: بتتخدم من المكتبة المشتركة بالمعرّف نفسه */
          var le = radioLib[qid];
          if (le && le.bin) {
            var f4 = 0, l4 = 262144;
            try {
              var q4 = String(req.path).split('?')[1] || '';
              var mf4 = /(?:^|&)from=(\d+)/.exec(q4); if (mf4) f4 = parseInt(mf4[1], 10);
              var ml4 = /(?:^|&)len=(\d+)/.exec(q4); if (ml4) l4 = parseInt(ml4[1], 10);
            } catch (e4) {}
            var e4b = Math.min(le.bin.length, f4 + l4), s4 = '';
            for (var bj4 = f4; bj4 < e4b; bj4 += 8192) s4 += le.bin.slice(bj4, Math.min(e4b, bj4 + 8192));
            return jsonResp(req, { ok: true, from: f4, total: le.bin.length, type: le.type || 'audio/mpeg', id: qid, data: btoa(s4) });
          }
          /* مش في المكتبة؟ لو هي نفس أغنية المضيف الشغالة نكمل زي الأول، غير كده نقول مش موجودة */
          var curT4 = (window.MATAMNA_RADIO && window.MATAMNA_RADIO.cur) ? window.MATAMNA_RADIO.cur() : null;
          if (!curT4 || String(curT4.id) !== String(qid)) return jsonResp(req, { ok: false, err: 'notfound', id: qid });
        }
        var rq = String(req.path).split('?')[1] || '';
        var mFrom = /(?:^|&)from=(\d+)/.exec(rq), mLen = /(?:^|&)len=(\d+)/.exec(rq);
        var from = mFrom ? parseInt(mFrom[1], 10) : 0;
        var len = mLen ? parseInt(mLen[1], 10) : 262144;
        var tr = (window.MATAMNA_RADIO && window.MATAMNA_RADIO.cur) ? window.MATAMNA_RADIO.cur() : null;
        var bl = (window.MATAMNA_RADIO && window.MATAMNA_RADIO.blob) ? window.MATAMNA_RADIO.blob() : null;
        if (!tr || !bl) return jsonResp(req, { ok: false, err: 'no-track' });
        if (!window.__radioBuf || window.__radioBufId !== tr.id) {
          window.__radioBufId = tr.id; window.__radioBuf = null;
          var fr = new FileReader();
          fr.onload = function () { window.__radioBuf = fr.result; };
          fr.readAsArrayBuffer(bl);
          return jsonResp(req, { ok: false, err: 'warming', size: bl.size, id: tr.id });
        }
        var total = window.__radioBuf.byteLength;
        var end = Math.min(total, from + len);
        var part = new Uint8Array(window.__radioBuf, from, end - from);
        var s = '';
        for (var bi = 0; bi < part.length; bi += 8192) s += String.fromCharCode.apply(null, part.subarray(bi, Math.min(part.length, bi + 8192)));
        return jsonResp(req, { ok: true, from: from, total: total, type: tr.type, id: tr.id, data: btoa(s) });
      }
    if (path === '/radio/put' && method === 'POST') {
      var rb = {};
      try { rb = JSON.parse(req.bodyText || '{}'); } catch (e) {}
      if (!rb.id) return jsonResp(req, { ok: false, err: 'noid' });
      var ent = radioLib[rb.id] || (radioLib[rb.id] = { name: rb.name || 'أغنية', size: rb.size || 0, type: rb.type || 'audio/mpeg', parts: {}, got: 0 });
      if (rb.data) {
        /* كل جزء بيتفك لوحده: لو لزقنا نصوص base64 على بعض، علامة = في النص بتقطع الفك */
        var binChunk = '';
        try { binChunk = atob(rb.data); } catch (eDc) { binChunk = ''; }
        ent.parts[rb.offset || 0] = binChunk;
        ent.got += binChunk.length;
        if (!ent.size || ent.got >= ent.size) {
          var keys = Object.keys(ent.parts).map(Number).sort(function (a, b) { return a - b; });
          var all = '';
          for (var ki = 0; ki < keys.length; ki++) all += ent.parts[keys[ki]];
          ent.bin = all; ent.parts = null; ent.got = all.length;
          /* المضيف يشوف أغنية الضيف في راديوه هو كمان */
          try {
            window.__sharedRadio = window.__sharedRadio || [];
            var dupH = false;
            for (var ih = 0; ih < window.__sharedRadio.length; ih++) if (window.__sharedRadio[ih].id === rb.id) dupH = true;
            if (!dupH) {
              window.__sharedRadio.push({ id: rb.id, name: ent.name || 'أغنية', size: ent.size || all.length, type: ent.type || 'audio/mpeg', fromGuest: true });
              try { if (window.RADIO && window.RADIO.repaint) window.RADIO.repaint(); } catch (eRp) {}
              try { if (window.MATAMNA_NET_TOAST) window.MATAMNA_NET_TOAST('صاحبك ضاف أغنية للراديو المشترك: ' + (ent.name || 'أغنية')); } catch (eT2) {}
            }
          } catch (eM) {}
        }
      }
      return jsonResp(req, { ok: true, got: ent.got, size: ent.size });
    }
    if (path === '/ping') {
      var pn = (Net.players && Net.players.local && Net.players.local.name) || '';
      pn = String(pn).trim();
      return jsonResp(req, { ok: true, name: pn ? ('مطعم ' + pn) : 'مطعم', port: port || 8080, code: Net.currentCode ? Net.currentCode() : '' });
    }
    if (path === '/state') {
      return jsonResp(req, { ok: true, s: snapshotFor(req) });
    }
    if (path === '/act' && method === 'POST') {
      var body = {};
      try { body = JSON.parse(req.bodyText || '{}'); } catch (e) {}
      var ip = req.remoteAddress || 'guest';
      if (body.pos) guests[ip] = { x: body.pos.x, z: body.pos.z, yaw: body.pos.yaw, hy: body.pos.hy, name: body.pos.name, look: body.pos.look || null, seen: Date.now() };
      if (body.type === 'buy') {
        var nm = (guests[ip] && guests[ip].name) || (body.data && body.data.name) || 'الشيف';
        pushNotice({ kind: 'buy', name: nm, text: (body.data && body.data.text) || 'حاجة' });
      }
      if (Net.onRemoteAction && body.type) Net.onRemoteAction(guestId(ip), body.type, body.data);
      return jsonResp(req, { ok: true });
    }
    if (path === '/pos' && method === 'POST') {
      var b2 = {};
      try { b2 = JSON.parse(req.bodyText || '{}'); } catch (e) {}
      var ip2 = req.remoteAddress || 'guest';
      guests[ip2] = { x: b2.x, z: b2.z, yaw: b2.yaw, hy: b2.hy, name: b2.name, look: b2.look || null, carrying: b2.carrying || null, seen: Date.now(), rtt: b2.rtt || 0 };
      /* الرد نفسه فيه اللقطة — الضيف مش محتاج طلب تاني (نص اللفة) */
      return jsonResp(req, { ok: true, s: snapshotFor(req) });
    }
    return proxyFile(req, path);
  }

  /* لقطة كاملة لضيف معيّن: من غير ما يشوف مكانه هو نفسه */
  function snapshotFor(req) {
    var s = Net.snapshot();
    if (!s) return null;
    var lib = (s.radioLib || []).slice();
    Object.keys(radioLib).forEach(function (id) {
      var e = radioLib[id];
      if (!e || (!e.b64 && !e.bin)) return;
      var found = false;
      for (var i = 0; i < lib.length; i++) if (lib[i].id === id) found = true;
      if (!found) lib.push({ id: id, name: e.name, size: e.size, type: e.type });
    });
    s.radioLib = lib;
    var meIp = req.remoteAddress || '';
    s.players = { host: Net.players.local };
    var gp = guestPlayers(Date.now());
    var myGid = guestIds[meIp];
    Object.keys(gp).forEach(function (k) { if (k !== myGid) s.players[k] = gp[k]; });
    s.code = Net.localCode ? Net.localCode() : '';
    var qs = String(req.path || '').split('?')[1] || '';
    var mm = /(?:^|&)since=(\d+)/.exec(qs);
    var sinceId = mm ? parseInt(mm[1], 10) : 0;
    if (notices.length) s.notices = notices.filter(function (n) { return n.id > sinceId; });
    s.noticeId = noticeSeq;
    return s;
  }

  /* ---------- تشغيل السيرفر ---------- */
  var lastErr = '';
  Net.serverError = function () { return lastErr; };
  Net.startServer = function (cb) {
    var P = plugin();
    if (!P) {
      lastErr = window.Capacitor ? 'السيرفر مش متسجل في النسخة' : 'مش متاح في المتصفح';
      cb && cb('السيرفر مش شغال: ' + lastErr);
      return;
    }
    if (running) { cb && cb(null, urls); return; }
    try {
      P.addListener('request', function (req) {
        try { onRequest(req); } catch (e) {
          try { P.respond({ requestId: req.requestId, status: 500, headers: CORS, bodyText: '{}' }); } catch (e2) {}
        }
      });
      var baseOpts = {
        android: {
          notificationTitle: 'مطعمنا',
          notificationText: 'غرفة مفتوحة لأصحابك — سيب اللعبة مفتوحة'
        }
      };
      /* بنجرب ٨٠٨٠ الأول (عشان البحث يلاقيها) وبعدها بورتات تانية */
      var PORTS = [8080, 8081, 8082, 0];
      var pi = 0;
      function startWith() {
        var o = { android: baseOpts.android };
        if (PORTS[pi]) o.port = PORTS[pi];
        pi++;
        return P.start(o).catch(function (e) {
          if (pi < PORTS.length) return startWith();
          throw e;
        });
      }
      function why(e) {
        var m = String((e && (e.message || e.errorMessage || e.error)) || e || '');
        if (/already|in use|EADDRINUSE|bind/i.test(m)) return 'البورت مشغول — قفل أي تطبيق تاني وارجع';
        if (/permission|denied/i.test(m)) return 'مفيش صلاحية للسيرفر';
        if (/not implemented|not available|missing/i.test(m)) return 'السيرفر مش متسجل في النسخة';
        return m ? ('السبب: ' + m.slice(0, 60)) : 'الاستماع فشل';
      }
      startWith().then(function (res) {
        running = true;
        var raw = (res && (res.urls || (res.url ? [res.url] : []))) || [];
        port = (res && res.port) || 0;
        try { if (port) window.__LAN_PORT = port; } catch (e) {}
        /* بنختار عنوان الشبكة الحقيقي: 192.168.x / 10.x / 172.16-31.x، ونستبعد localhost */
        function isLan(u) {
          var m = String(u || '').match(/https?:\/\/(\d+\.\d+\.\d+\.\d+)/);
          if (!m) return false;
          var ip = m[1];
          if (/^127\./.test(ip) || ip === '0.0.0.0') return false;
          return /^192\.168\./.test(ip) || /^10\./.test(ip) || /^172\.(1[6-9]|2\d|3[01])\./.test(ip);
        }
        var lan = raw.filter(isLan);
        /* لو العنوان مش من النطاقات المتعارف عليها، منقولش "مفيش شبكة" — نعرض العنوان الحقيقي */
        var usable = raw.filter(function (u) {
          var m2 = String(u || '').match(/https?:\/\/(\d+\.\d+\.\d+\.\d+)/);
          if (!m2) return false;
          var ip2 = m2[1];
          return !/^127\./.test(ip2) && ip2 !== '0.0.0.0';
        });
        urls = lan.length ? lan : usable;
        if (!urls.length) {
          /* مفيش شبكة → نقولها بصراحة بدل ما نعرض عنوان غلط */
          cb && cb('الجهاز مش على شبكة واي فاي ولا هوت سبوت — استخدم كود الغرفة الأونلاين', []);
          return;
        }
        if (Net.onServerUp) Net.onServerUp(urls, port);
        cb && cb(null, urls);
      }).then(function (res) {
        lastErr = '';
        return res;
      }).catch(function (e) {
        lastErr = why(e);
        cb && cb('السيرفر مش شغال: ' + lastErr);
      });
    } catch (e) {
      lastErr = why(e);
      cb && cb('السيرفر مش شغال: ' + lastErr);
    }
  };

  Net.serverUrls = function () { return urls; };
  Net.serverPort = function () { return port; };
  Net.serverRunning = function () { return running; };

  /* قفل السيرفر والإشعار بتاعه */
  Net.stopPoll = function () {
    if (Net.pollTimer) { try { clearInterval(Net.pollTimer); } catch (e) {} Net.pollTimer = null; }
  };
  Net.stopServer = function () {
    var P = plugin();
    if (!P || !running) return;
    try {
      if (P.stop) P.stop();
      else if (P.stopServer) P.stopServer();
    } catch (e) {}
    running = false; urls = []; port = 0;
  };

  /* ---------- العميل: بيدخل على IP المضيف ---------- */
  Net.clientPoll = function (host, name) {
    var base = host.indexOf('http') === 0 ? host : ('http://' + host);
    base = base.replace(/\/+$/, '');
    /* عنوان من غير بورت معناه البورت الافتراضي بتاع اللعبة، مش 80 */
    if (!/^https?:\/\/[^\/]+:\d+/.test(base)) {
      base = base.replace(/^(https?:\/\/[^\/]+)$/, '$1:' + (window.__LAN_PORT || 8080));
    }
    Net.mode = 'client';
    Net.radioBase = function () { return base; };
    var lastOk = Date.now(), lost = false, joinedOnce = false, noticeSince = 0, busy = false;
    var nullSince = 0, warned = false;
    Net.lastRtt = 0;
    function handle(d) {
      lastOk = Date.now();
      if (d && d.s) {
        if (!joinedOnce) {
          joinedOnce = true;
          var hn = (d.s.players && d.s.players.host && d.s.players.host.name) || 'صاحبك';
          if (Net.onJoinHost) { try { Net.onJoinHost(hn); } catch (e) {} }
        }
        Net.applySnapshot(d.s);
        if (d.s.notices && d.s.notices.length && Net.onNotice) {
          d.s.notices.forEach(function (n) { try { Net.onNotice(n); } catch (e) {} });
        }
        if (d.s.noticeId) noticeSince = d.s.noticeId;
      } else {
        /* رد سليم بس مفيش عالم لسه — المضيف لسه بيفتح اللعب */
        if (!nullSince) nullSince = Date.now();
        else if (!warned && Date.now() - nullSince > 4000) {
          warned = true;
          if (Net.onWaiting) { try { Net.onWaiting(); } catch (e) {} }
        }
      }
    }
    /* لفة واحدة: نبعت مكاننا ونستقبل اللقطة في نفس الرد */
    function tick() {
      if (busy) return;
      busy = true;
      var lp = Net.players.local || {};
      var t0 = (window.performance && performance.now) ? performance.now() : Date.now();
      fetch(base + '/pos?since=' + noticeSince, {
        method: 'POST', headers: { 'content-type': 'application/json' }, cache: 'no-store',
        body: JSON.stringify({ x: lp.x, z: lp.z, yaw: lp.yaw, hy: lp.hy, name: lp.name, carrying: lp.carrying, look: lp.look || null, rtt: Net.lastRtt })
      }).then(function (r) { return r.json(); })
        .then(function (d) {
          var t1 = (window.performance && performance.now) ? performance.now() : Date.now();
          Net.lastRtt = Math.round(t1 - t0);
          handle(d);
        })
        .catch(function () {})
        .then(function () { busy = false; });
      /* المضيف سكت؟ الضيف يمشي في ٦ ثواني — مش ٢٠ زي الأول */
      if (!lost && Date.now() - lastOk > 6000) {
        lost = true;
        try { Net.stopPoll(); } catch (e) {}
        if (Net.onLost) { try { Net.onLost(); } catch (e) {} }
      }
    }
    if (Net.pollTimer) { try { clearInterval(Net.pollTimer); } catch (e) {} }
    Net.pollTimer = setInterval(tick, 60);
    tick();
    Net.rtt = function () { return Net.lastRtt || 0; };
    Net.sendAct = function (type, data) {
      fetch(base + '/act', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ type: type, data: data || null })
      }).catch(function () {});
    };
    return base;
  };

  /* ---------- اكتشاف السيرفرات على الشبكة المحلية ----------
     بنجرب أشهر عناوين الراوتر/الهوت سبوت على بورت اللعبة.
     في المتصفح ممكن المتصفح يمنع الطلبات دي (HTTPS → HTTP)، فبنسجل كده
     وبنقول للمستخدم يستخدم الإدخال اليدوي. جوه التطبيق غالبًا بيشتغل. */
  Net.joinHost = function (host) { return Net.clientPoll(host, 'الشيف'); };

  /* لو اللعبة اتفتحت من رابط المضيف، نبقى عميل تلقائي */
  Net.autoJoinFromUrl = function () {
    var m = /[?&]h=([^&]+)/.exec(location.search || '');
    if (!m) return false;
    var host = decodeURIComponent(m[1]);
    Net.clientPoll(host);
    return true;
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { Net.autoJoinFromUrl(); });
  else Net.autoJoinFromUrl();
})();
