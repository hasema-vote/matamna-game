#!/usr/bin/env python3
"""Puts the LAN scan hardening into net.js, in place, with hard checks.

Every replacement must match exactly once, and the finished file must have exactly the
sha256 that was reviewed. Anything else stops the job instead of shipping a guess.
"""
import hashlib, pathlib, sys

EXPECT_SHA = "e74e20088c7430a4f3b78d52e41bb0161c35fd20b6144f0d6b4d642647e5677d"

ANCHOR = "    $('netClose').addEventListener('click', function () {"
O1 = "  Net.findLanRooms = function (cb) {\n    var LP = window.__LAN_PORT || 8080;\n    lanInfo().then(function (r) {\n      var gw = (r && r.gateway) || '';\n      var myIp = (r && r.ip) || '';\n      var cands = [], seen = {};\n      function add(h) { if (!h || seen[h]) return; seen[h] = 1; cands.push(h); }\n      if (gw) add(gw);\n      var m = String(myIp).match(/^(\\d+\\.\\d+\\.\\d+)\\.\\d+$/);\n      if (m) for (var i = 1; i <= 254; i++) add(m[1] + '.' + i);\n      if (!cands.length) { cb([], 'nogw'); return; }\n      var found = [], idx = 0, active = 0, done = false;\n      function finish() { if (done) return; done = true; cb(found, 'ok'); }\n      /* آخر غرفة اشتغلت: بنجربها الأول عشان اللقاء يبقى سريع على واي فاي بطيء */\n      var lastRoom = '';\n      try { lastRoom = localStorage.getItem('matamna_last_room') || ''; } catch (e) {}\n      function worker() {\n        if (done) return;\n        if (idx >= cands.length) { if (!active) finish(); return; }\n        var h = cands[idx++]; active++;\n        probeName(h + ':' + LP, 1200).then(function (nm) {\n          active--;\n          if (nm) {\n            for (var z = 0; z < found.length; z++) if (found[z].addr === h + ':' + LP) return;\n            found.push({ name: nm, addr: h + ':' + LP });\n            try { localStorage.setItem('matamna_last_room', h + ':' + LP); } catch (e) {}\n          }\n          if (idx >= cands.length && !active) finish(); else worker();\n        });\n      }\n      if (lastRoom && lastRoom !== (gw + ':' + LP)) {\n        probeName(lastRoom, 1500).then(function (nm) {\n          if (nm) { found.push({ name: nm, addr: lastRoom }); finish(); }\n        });\n      }\n      for (var k = 0; k < 24; k++) worker();\n      setTimeout(finish, 16000);\n    }).catch(function (e) { cb([], e && e.message === 'bridge' ? 'bridge' : 'error'); });\n  };\n"
N1 = "  /* عناوين الجيت واي المشهورة — بنستخدمها لو الجسر مش قادر يقرا عنوان الشبكة */\n  function fallbackGateways() {\n    var out = [], seen = {};\n    function add(h) { if (!h || seen[h]) return; seen[h] = 1; out.push(h); }\n    var last = '';\n    try { last = String(localStorage.getItem('matamna_last_room') || '').replace(/:.*$/, ''); } catch (e) {}\n    add(last);\n    var gw = ['192.168.1.1', '192.168.0.1', '192.168.8.1', '192.168.4.1', '192.168.43.1',\n              '10.0.0.1', '10.0.0.138', '172.20.10.1', '192.168.137.1', '192.168.49.1'];\n    for (var i = 0; i < gw.length; i++) add(gw[i]);\n    return out;\n  }\n\n  Net.findLanRooms = function (cb) {\n    var LP = window.__LAN_PORT || 8080;\n    var lastRoom = '';\n    try { lastRoom = localStorage.getItem('matamna_last_room') || ''; } catch (e) {}\n    /* المسح نفسه: 64 عنوان في نفس الوقت عشان يخلص في ثواني على واي فاي بطيء */\n    function sweep(cands, why) {\n      var found = [], idx = 0, active = 0, done = false;\n      function finish() { if (done) return; done = true; cb(found, why); }\n      if (!cands.length) { finish(); return; }\n      function worker() {\n        if (done) return;\n        if (idx >= cands.length) { if (!active) finish(); return; }\n        var h = cands[idx++]; active++;\n        probeName(h + ':' + LP, 1200).then(function (nm) {\n          active--;\n          if (done) return;\n          if (nm) {\n            for (var z = 0; z < found.length; z++) if (found[z].addr === h + ':' + LP) return;\n            found.push({ name: nm, addr: h + ':' + LP });\n            try { localStorage.setItem('matamna_last_room', h + ':' + LP); } catch (e) {}\n          }\n          if (idx >= cands.length && !active) finish(); else worker();\n        });\n      }\n      /* آخر غرفة اشتغلت: بنجربها الأول عشان اللقاء يبقى سريع على واي فاي بطيء */\n      if (lastRoom) {\n        probeName(lastRoom, 1500).then(function (nm) {\n          if (nm && !done) { found.push({ name: nm, addr: lastRoom }); finish(); }\n        });\n      }\n      for (var k = 0; k < 64; k++) worker();\n      setTimeout(finish, 16000);\n    }\n    lanInfo().then(function (r) {\n      var gw = (r && r.gateway) || '';\n      var myIp = (r && r.ip) || '';\n      var cands = [], seen = {};\n      function add(h) { if (!h || seen[h]) return; seen[h] = 1; cands.push(h); }\n      if (gw) add(gw);\n      var m = String(myIp).match(/^(\\d+\\.\\d+\\.\\d+)\\.\\d+$/);\n      if (m) for (var i = 1; i <= 254; i++) add(m[1] + '.' + i);\n      if (!cands.length) { sweep(fallbackGateways(), 'nogw'); return; }\n      sweep(cands, 'ok');\n    }).catch(function (e) {\n      /* الجسر مش متاح أو رفض: بنجرب آخر غرفة وعناوين الجيت واي المشهورة بدل ما نرجع بلا حاجة */\n      sweep(fallbackGateways(), 'bridge');\n    });\n  };\n"
O2 = "'#netBig{font-size:21px;font-weight:900;color:#8a4b1e;direction:ltr;line-height:1.1;margin:1px 0}',"
N2 = "'#netBig{font-size:27px;font-weight:900;color:#8a4b1e;direction:ltr;line-height:1.1;margin:1px 0;letter-spacing:.5px}',"
O3 = '<div class="netBox"><div id="netBigLbl">العنوان</div><div id="netBig">—</div><div id="netPortLbl">البورت —</div></div>'
N3 = '<div class="netBox"><div id="netBigLbl">العنوان</div><div id="netBig">—</div><div id="netPortLbl">البورت —</div><button class="nbtn" id="netCopyAddr" style="margin-top:4px;font-size:11px">انسخ العنوان</button></div>'
N4 = "    var cpBtn = $('netCopyAddr');\n    if (cpBtn) cpBtn.addEventListener('click', function () {\n      var b = $('netBig');\n      var txt = String((b && (b.getAttribute('data-addr') || b.textContent)) || '').trim();\n      if (!txt || txt === '—' || txt.indexOf('كود') === 0) {\n        if (window.MATAMNA_NET_TOAST) window.MATAMNA_NET_TOAST('لسه مفيش عنوان — افتح المطعم الأول');\n        return;\n      }\n      function copied() { if (window.MATAMNA_NET_TOAST) window.MATAMNA_NET_TOAST('اتنسخ: ' + txt); }\n      function fallback() {\n        try {\n          var t = document.createElement('textarea');\n          t.value = txt; t.style.position = 'fixed'; t.style.opacity = '0';\n          document.body.appendChild(t); t.select(); document.execCommand('copy');\n          document.body.removeChild(t); copied();\n        } catch (e2) { if (window.MATAMNA_NET_TOAST) window.MATAMNA_NET_TOAST('مقدرتش أنسخ — اكتب العنوان بإيدك'); }\n      }\n      try {\n        if (navigator.clipboard && navigator.clipboard.writeText) {\n          navigator.clipboard.writeText(txt).then(copied).catch(fallback);\n          return;\n        }\n      } catch (e) {}\n      fallback();\n    });\n"

def main():
    p = pathlib.Path("net.js")
    s = p.read_text(encoding="utf-8")
    before = s

    # 1-3: straight replacements
    for old, new in ((O1, N1), (O2, N2), (O3, N3)):
        n = s.count(old)
        if n != 1:
            print("::error::expected exactly one match, found %d" % n)
            print(old[:120])
            return 1
        s = s.replace(old, new, 1)

    # 4: insert the copy-button wiring just before the close button's listener
    if s.count(ANCHOR) != 1:
        print("::error::anchor for the copy button not found exactly once")
        return 1
    s = s.replace(ANCHOR, N4 + ANCHOR, 1)

    got = hashlib.sha256(s.encode("utf-8")).hexdigest()
    print("net.js before: %s" % hashlib.sha256(before.encode("utf-8")).hexdigest())
    print("net.js after:  %s" % got)
    if got != EXPECT_SHA:
        print("::error::the result is not the reviewed file (%s)" % got)
        return 1
    p.write_text(s, encoding="utf-8")
    print("net.js is the reviewed hardening")
    return 0

if __name__ == "__main__":
    sys.exit(main())
