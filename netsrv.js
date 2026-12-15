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
      out[guestId(ip)] = { x: g.x, z: g.z, yaw: g.yaw, name: g.name || 'الشيف' };
    });
    return out;
  }
  Net.guestPlayers = function () { return guestPlayers(Date.now()); };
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

    if (method === 'OPTIONS') {
      return P.respond({ requestId: req.requestId, status: 204, headers: CORS, bodyText: '' });
    }
    if (path === '/ping') {
      var pn = (Net.players && Net.players.local && Net.players.local.name) || '';
      pn = String(pn).trim();
      return jsonResp(req, { ok: true, name: pn ? ('مطعم ' + pn) : 'مطعم', port: port || 8080, code: Net.currentCode ? Net.currentCode() : '' });
    }
    if (path === '/state') {
      var s = Net.snapshot();
      if (s) {
        var meIp = req.remoteAddress || '';
        s.players = { host: Net.players.local };
        var gp = guestPlayers(Date.now());
        var myGid = guestIds[meIp];
        Object.keys(gp).forEach(function (k) { if (k !== myGid) s.players[k] = gp[k]; });
        s.code = Net.localCode ? Net.localCode() : '';
        /* ممنوع نرجّع للضيف مكانه هو نفسه — ده اللي كان بيحط مجسمه فوق الكاميرا */
        tickGuests(Date.now());
        var qs = String(req.path || '').split('?')[1] || '';
        var mm = /(?:^|&)since=(\d+)/.exec(qs);
        var sinceId = mm ? parseInt(mm[1], 10) : 0;
        if (notices.length) {
          s.notices = notices.filter(function (n) { return n.id > sinceId; });
        }
        s.noticeId = noticeSeq;
      }
      return jsonResp(req, { ok: true, s: s });
    }
    if (path === '/act' && method === 'POST') {
      var body = {};
      try { body = JSON.parse(req.bodyText || '{}'); } catch (e) {}
      var ip = req.remoteAddress || 'guest';
      if (body.pos) guests[ip] = { x: body.pos.x, z: body.pos.z, yaw: body.pos.yaw, name: body.pos.name, seen: Date.now() };
      if (body.type === 'buy') {
        var nm = (guests[ip] && guests[ip].name) || (body.data && body.data.name) || 'الشيف';
        pushNotice({ kind: 'buy', name: nm, text: (body.data && body.data.text) || 'حاجة' });
      }
      if (Net.onRemoteAction && body.type) Net.onRemoteAction(ip, body.type, body.data);
      return jsonResp(req, { ok: true });
    }
    if (path === '/pos' && method === 'POST') {
      var b2 = {};
      try { b2 = JSON.parse(req.bodyText || '{}'); } catch (e) {}
      var ip2 = req.remoteAddress || 'guest';
      guests[ip2] = { x: b2.x, z: b2.z, yaw: b2.yaw, name: b2.name, seen: Date.now() };
      return jsonResp(req, { ok: true });
    }
    return proxyFile(req, path);
  }

  /* ---------- تشغيل السيرفر ---------- */
  var lastErr = '';
  Net.serverError = function () { return lastErr; };
  Net.startServer = function (cb) {
    var P = plugin();
    if (!P) { lastErr = 'البلج مش موجود'; cb && cb('مفيش سيرفر محلي في النسخة دي'); return; }
    if (running) { cb && cb(null, urls); return; }
    try {
      P.addListener('request', function (req) {
        try { onRequest(req); } catch (e) {
          try { P.respond({ requestId: req.requestId, status: 500, headers: CORS, bodyText: '{}' }); } catch (e2) {}
        }
      });
      var opts = {
        android: {
          notificationTitle: 'مطعمنا',
          notificationText: 'غرفة مفتوحة لأصحابك — سيب اللعبة مفتوحة'
        }
      };
      /* بورت ثابت ٨٠٨٠ عشان «بحث» عند الضيف يلاقي الغرفة — ولو مشغول نجرب بورت حر */
      opts.port = 8080;
      function startWith(o) {
        return P.start(o).catch(function (e) {
          if (o.port) { var o2 = { android: o.android }; return P.start(o2); }
          throw e;
        });
      }
      startWith(opts).then(function (res) {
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
        urls = lan.length ? lan : [];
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
        lastErr = (e && (e.message || e.errorMessage)) ? String(e.message || e.errorMessage) : 'فشل التشغيل';
        cb && cb('مش قادر أشغّل السيرفر: ' + lastErr);
      });
    } catch (e) {
      lastErr = (e && e.message) ? String(e.message) : 'فشل التشغيل';
      cb && cb('مش قادر أشغّل السيرفر: ' + lastErr);
    }
  };

  Net.serverUrls = function () { return urls; };
  Net.serverPort = function () { return port; };
  Net.serverRunning = function () { return running; };

  /* قفل السيرفر والإشعار بتاعه */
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
    Net.mode = 'client';
    var sendPos = function () {
      var lp = Net.players.local || {};
      fetch(base + '/pos', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ x: lp.x, z: lp.z, yaw: lp.yaw, name: lp.name })
      }).catch(function () {});
    };
    /* الهارتبيت: لو المضيف بطل يرد ٦ ثواني، الضيف يرجع للقائمة برسالة */
    var lastOk = Date.now(), lost = false, joinedOnce = false, noticeSince = 0;
    setInterval(function () {
      fetch(base + '/state?since=' + noticeSince, { cache: 'no-store' }).then(function (r) { return r.json(); })
        .then(function (d) {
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
          }
        })
        .catch(function () {});
      if (!lost && Date.now() - lastOk > 20000) {
        lost = true;
        if (Net.onLost) { try { Net.onLost(); } catch (e) {} }
      }
    }, 80);
    setInterval(sendPos, 80);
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
  var SCAN_HOSTS = [];
  (function () {
    var subs = ['192.168.0.', '192.168.1.', '192.168.43.', '192.168.4.', '10.0.0.'];
    var last = [1, 2, 3, 4, 5, 100, 101, 102, 103, 104, 105, 106, 107, 108, 109, 110];
    for (var i = 0; i < subs.length; i++)
      for (var j = 0; j < last.length; j++)
        SCAN_HOSTS.push(subs[i] + last[j] + ':8080');
  })();

  function probe(host, ms) {
    return new Promise(function (resolve) {
      var done = false;
      var ctl = null;
      try { ctl = new AbortController(); } catch (e) {}
      var timer = setTimeout(function () { if (!done) { done = true; try { ctl && ctl.abort(); } catch (e) {} resolve(null); } }, ms || 900);
      fetch('http://' + host + '/ping', { cache: 'no-store', signal: ctl ? ctl.signal : undefined })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (j) {
          if (done) return; done = true; clearTimeout(timer);
          resolve(j && j.ok ? { host: host, name: j.name || 'مطعم' } : null);
        })
        .catch(function () { if (done) return; done = true; clearTimeout(timer); resolve(null); });
    });
  }

  /* بيرجع { list: [...], blocked: true/false } */
  Net.scan = function (onFound, onDone) {
    var found = [], blocked = 0, tried = 0, finished = 0;
    var total = SCAN_HOSTS.length;
    return new Promise(function (resolve) {
      SCAN_HOSTS.forEach(function (h) {
        probe(h, 1100).then(function (r) {
          finished++;
          if (r) { found.push(r); if (onFound) onFound(r); }
          if (finished === total) resolve({ list: found, blocked: blocked === total });
        });
      });
    });
  };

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
