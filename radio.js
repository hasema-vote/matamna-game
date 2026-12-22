/* ============================================================================
   radio.js — راديو المطعم: ملفات صوت من موبايل اللاعب، محفوظة في IndexedDB
   - قائمة تشغيل + اللي بعده / اللي قبله / إعادة
   - مستوى صوت خاص بالراديو
   - صوت مكاني: بيعلّى لما تقرب من الراديو ويوطى لما تبعد (THREE.PositionalAudio)
   ========================================================================== */
(function () {
  'use strict';
  var DB = 'matamna_radio', STORE = 'tracks';
  var db = null, files = [], cur = -1, repeat = false, vol = 0.8;
  /* الصوت والتكرار بيتحفظوا — يفضلوا زي ما اللاعب ظبطهم */
  try {
    var sv = parseFloat(localStorage.getItem('matamna_radio_vol'));
    if (!isNaN(sv) && sv >= 0 && sv <= 1) vol = sv;
    repeat = localStorage.getItem('matamna_radio_repeat') === '1';
  } catch (e) {}
  function savePrefs() {
    try {
      localStorage.setItem('matamna_radio_vol', String(vol));
      localStorage.setItem('matamna_radio_repeat', repeat ? '1' : '0');
    } catch (e) {}
  }
  var audioEl = null, pAudio = null, listener = null, meshRef = null, ready = false, lastErr = '';

  function $(id) { return document.getElementById(id); }

  function openDB(cb) {
    var r;
    try { r = indexedDB.open(DB, 1); } catch (e) { cb && cb(e); return; }
    r.onupgradeneeded = function (e) {
      var d = e.target.result;
      if (!d.objectStoreNames.contains(STORE)) d.createObjectStore(STORE, { keyPath: 'id', autoIncrement: true });
    };
    r.onsuccess = function (e) { db = e.target.result; cb && cb(null); };
    r.onerror = function (e) { lastErr = 'db-open:' + ((e && e.target && e.target.error && e.target.error.name) || '?'); cb && cb('err'); };
  }

  function loadAll(cb) {
    if (!db) { cb && cb(); return; }
    var q = db.transaction(STORE, 'readonly').objectStore(STORE).getAll();
    q.onsuccess = function () {
      files = (q.result || []).map(function (r) {
        if (!r.url) { try { r.url = URL.createObjectURL(r.blob); } catch (e) {} }
        return r;
      });
      cb && cb();
    };
    q.onerror = function () { cb && cb(); };
  }

  function addFiles(list, cb) {
    if (!db) { lastErr = 'db-closed'; cb && cb(0); return; }
    if (!list || !list.length) { cb && cb(0); return; }
    /* بنقبل أي ملف اللاعب يختاره — مفيش فلترة على النوع ولا الامتداد */
    var arr = [];
    Array.prototype.forEach.call(list, function (f) { if (f) arr.push(f); });
    if (!arr.length) { lastErr = 'empty'; cb && cb(0); return; }
    var blobs = [], pending = arr.length, failed = 0;
    function done() {
      if (--pending > 0) return;
      if (!blobs.length) { lastErr = 'read'; cb && cb(0); return; }
      var tx = db.transaction(STORE, 'readwrite'), st = tx.objectStore(STORE), n = 0;
      blobs.forEach(function (b) { try { st.add(b); n++; } catch (e) { failed++; } });
      tx.oncomplete = function () { loadAll(function () { paint(); cb && cb(n); }); };
      tx.onerror = function (e) { lastErr = 'tx:' + ((e && e.target && e.target.error && e.target.error.name) || '?'); cb && cb(0); };
      tx.onabort = function (e) { lastErr = 'abort:' + ((e && e.target && e.target.error && e.target.error.name) || '?'); cb && cb(0); };
    }
    arr.forEach(function (f) {
      var fr = new FileReader();
      fr.onload = function () {
        try {
          var tp = (f.type && f.type.indexOf('audio') === 0) ? f.type : 'audio/mpeg';
          blobs.push({ name: f.name || 'أغنية', type: tp, blob: new Blob([fr.result], { type: tp }), raw: fr.result });
        } catch (e) { failed++; }
        done();
      };
      fr.onerror = function () { failed++; lastErr = 'read'; done(); };
      try { fr.readAsArrayBuffer(f); } catch (e) { failed++; lastErr = 'read'; done(); }
    });
  }

  function removeAt(i) {
    var f = files[i];
    if (!f || !db) return;
    var tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).delete(f.id);
    tx.oncomplete = function () {
      if (f.url) { try { URL.revokeObjectURL(f.url); } catch (e) {} }
      loadAll(paint);
    };
  }

  function paint() {
    var curEl = $('radioNow');
    if (curEl) {
      var f = files[cur];
      curEl.textContent = f ? ('شغّال: ' + f.name) : (files.length ? 'اختار أغنية من القايمة' : 'مفيش أغاني — ضيف من موبايلك');
    }
    var rep = $('radioRepeat');
    if (rep) rep.classList.toggle('on', repeat);
    var pl = $('radioList');
    if (pl) {
      pl.innerHTML = '';
      if (!files.length) {
        var e = document.createElement('div');
        e.className = 'rEmpty';
        e.textContent = 'مفيش أغاني لسه — دوس «ضيف أغنية»';
        pl.appendChild(e);
      }
      files.forEach(function (f, i) {
        var row = document.createElement('div');
        row.className = 'rRow' + (i === cur ? ' on' : '');
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'rPlay'; b.textContent = (i === cur ? '⏸ ' : '▶ ') + f.name;
        b.addEventListener('click', function () { if (i === cur) toggle(); else playAt(i); });
        var del = document.createElement('button');
        del.type = 'button'; del.className = 'rDel'; del.textContent = '✕';
        del.addEventListener('click', function () { removeAt(i); });
        row.appendChild(b); row.appendChild(del);
        pl.appendChild(row);
      });
    }
    if (pl && window.__radioLib) {
      var have = {};
      files.forEach(function (f) { have[String(f.id) + '|' + (f.name || '')] = 1; });
      (window.__radioLib || []).forEach(function (t) {
        if (!t || !t.id || have[t.id]) return;
        var row = document.createElement('div');
        row.className = 'rRow';
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'rPlay'; b.textContent = '▶ ' + (t.name || 'أغنية') + ' · من صاحبك';
        b.addEventListener('click', function () {
          if (window.MATAMNA_RADIO_PLAY_SHARED) window.MATAMNA_RADIO_PLAY_SHARED(t.id, t.name, t.size, t.type);
        });
        row.appendChild(b);
        pl.appendChild(row);
      });
    }
    if (pl && window.__sharedRadio) {
      var have2 = {};
      files.forEach(function (f) { have2[String(f.id) + '|' + (f.name || '')] = 1; });
      (window.__radioLib || []).forEach(function (t) { if (t && t.id) have2[t.id] = 1; });
      (window.__sharedRadio || []).forEach(function (t) {
        if (!t || !t.id || have2[t.id]) return;
        var row2 = document.createElement('div');
        row2.className = 'rRow';
        var b2 = document.createElement('button');
        b2.type = 'button'; b2.className = 'rPlay';
        b2.textContent = '▶ ' + (t.name || 'أغنية') + (t.fromGuest ? ' · من صاحبك' : ' · في الغرفة');
        b2.addEventListener('click', function () {
          if (window.MATAMNA_RADIO_PLAY_SHARED) window.MATAMNA_RADIO_PLAY_SHARED(t.id, t.name, t.size, t.type);
        });
        row2.appendChild(b2);
        pl.appendChild(row2);
      });
    }
    var vv = $('radioVolVal');
    if (vv) vv.textContent = Math.round(vol * 100) + '%';
    var vs = $('radioVol');
    if (vs && Math.abs(parseFloat(vs.value) / 100 - vol) > 0.001) vs.value = Math.round(vol * 100);
  }

  var triedFallback = {};
  function setNowText(t) { var e = $('radioNow'); if (e) e.textContent = t; }
  function playAt(i) {
    if (!files.length) return;
    cur = (i + files.length) % files.length;
    var f = files[cur];
    if (!audioEl || !f || !f.url) return;
    try {
      audioEl.src = f.url;
      audioEl.currentTime = 0;
      var pr = audioEl.play();
      if (pr && pr.catch) pr.catch(function () {});
    } catch (e) {}
    applyVol();
    paint();
  }
  /* لو الملف مش بيتفك على الجهاز: نجرب نعيد بناءه كـmp3 او mp4 مرة واحدة */
  function retryAsMime(f, mime) {
    try {
      var blob = new Blob([f.raw || f.blob], { type: mime });
      if (f.url) { try { URL.revokeObjectURL(f.url); } catch (e) {} }
      f.url = URL.createObjectURL(blob);
      f.type = mime;
      audioEl.src = f.url;
      audioEl.currentTime = 0;
      var pr = audioEl.play();
      if (pr && pr.catch) pr.catch(function () {});
      return true;
    } catch (e) { return false; }
  }

  function toggle() {
    if (!audioEl) return;
    if (audioEl.paused) {
      if (cur < 0) { playAt(0); return; }
      var pr = audioEl.play();
      if (pr && pr.catch) pr.catch(function () {});
    } else {
      audioEl.pause();
    }
    paint();
  }

  function next() { if (files.length) playAt(cur + 1); }
  function prev() { if (files.length) playAt(cur - 1); }

  function applyVol() {
    if (pAudio) { try { pAudio.setVolume(vol); } catch (e) {} }
    if (audioEl) { try { audioEl.volume = 1; } catch (e) {} }
    savePrefs();
  }

  /* ربط الراديو بالمشهد: مجسم + صوت مكاني */
  function attach(scene, camera, mesh) {
    meshRef = mesh;
    try {
      listener = new THREE.AudioListener();
      camera.add(listener);
      audioEl = document.createElement('audio');
      audioEl.preload = 'auto';
      audioEl.crossOrigin = 'anonymous';
      audioEl.addEventListener('error', function () {
        var f = files[cur];
        if (!f) return;
        var key = f.id || f.name;
        if (!triedFallback[key + '1']) {
          triedFallback[key + '1'] = true;
          if (retryAsMime(f, 'audio/mpeg')) { setNowText('بحاول أشغّل: ' + f.name); return; }
        }
        if (!triedFallback[key + '2']) {
          triedFallback[key + '2'] = true;
          if (retryAsMime(f, 'audio/mp4')) { setNowText('بحاول أشغّل: ' + f.name); return; }
        }
        setNowText('الملف «' + f.name + '» مش بيتشغل على الجهاز ده — جرّب ملف تاني');
      });
      audioEl.addEventListener('ended', function () {
        if (repeat) { try { audioEl.currentTime = 0; audioEl.play(); } catch (e) {} }
        else next();
        paint();
      });
      pAudio = new THREE.PositionalAudio(listener);
      pAudio.setMediaElementSource(audioEl);
      pAudio.setRefDistance(1.6);
      pAudio.setRolloffFactor(1.4);
      pAudio.setDistanceModel('exponential');
      pAudio.setVolume(vol);
      mesh.add(pAudio);
    } catch (e) { /* من غير صوت مكاني — نشغل عادي */ }
    ready = true;
    openDB(function () { loadAll(paint); });
  }

  function openUI() {
    paint();
    var inp = $('radioFile');
    if (inp && !inp.__bound) {
      inp.__bound = true;
      inp.addEventListener('change', function () {
        addFiles(inp.files, function (n) {
          inp.value = '';
          try { if (n && window.MATAMNA_RADIO_ON_ADD) window.MATAMNA_RADIO_ON_ADD(files.slice(-n)); } catch (eA) {}
          try { if (n && window.MATAMNA_NET && window.MATAMNA_NET.role && window.MATAMNA_NET.role() !== 'local') setNowText('الأغنية دي هتتبعت لصاحبك عشان تسمعوها سوا'); } catch (eB) {}
          var now = $('radioNow');
          if (!n && now) {
            now.textContent = (lastErr === 'empty')
              ? 'اختار ملف الأول'
              : 'مش قادر أضيف الملف — جرّب ملف تاني أو فضّي مساحة على الموبايل';
          }
        });
      });
    }
    var b;
    if ((b = $('radioPlayBtn')) && !b.__bound) { b.__bound = true; b.addEventListener('click', toggle); }
    if ((b = $('radioNext')) && !b.__bound) { b.__bound = true; b.addEventListener('click', next); }
    if ((b = $('radioPrev')) && !b.__bound) { b.__bound = true; b.addEventListener('click', prev); }
    if ((b = $('radioRepeat')) && !b.__bound) { b.__bound = true; b.addEventListener('click', function () { repeat = !repeat; savePrefs(); paint(); }); }
    if ((b = $('radioAdd')) && !b.__bound) {
      b.__bound = true;
      b.addEventListener('click', function () { var f = $('radioFile'); if (f) f.click(); });
    }
    var vs = $('radioVol');
    if (vs && !vs.__bound) {
      vs.__bound = true;
      vs.addEventListener('input', function () { vol = Math.max(0, Math.min(1, parseFloat(vs.value) / 100)); applyVol(); paint(); });
    }
  }

  var pausedByBg = false;
  function pauseForBackground() {
    pausedByBg = !!(audioEl && !audioEl.paused);
    if (audioEl && !audioEl.paused) { try { audioEl.pause(); } catch (e) {} }
  }
  function resumeFromBackground() {
    if (pausedByBg && audioEl) {
      try { var pr = audioEl.play(); if (pr && pr.catch) pr.catch(function () {}); } catch (e) {}
    }
    pausedByBg = false;
  }
  window.RADIO = { attach: attach, openUI: openUI, play: toggle, next: next, prev: prev,
    pauseForBackground: pauseForBackground, resumeFromBackground: resumeFromBackground,
    isPlaying: function () { return !!(audioEl && !audioEl.paused); },
    volume: function (v) { if (v !== undefined) { vol = v; applyVol(); } return vol; },
    count: function () { return files.length; },
    debug: function () { return { db: !!db, files: files.length, err: lastErr, ready: ready }; } };


  /* ---------- الراديو عبر الشبكة: الأغنية نفسها بتتنقل للطرف التاني ---------- */
  var remoteMode = false, remoteName = '';
  function curTrack() {
    var f = files[cur];
    if (!f || !audioEl) return null;
    return {
      id: String(f.id || 0) + '|' + (f.name || ''),
      name: f.name || 'أغنية',
      type: f.type || 'audio/mpeg',
      size: f.blob ? f.blob.size : 0,
      t: Math.round((audioEl.currentTime || 0) * 10) / 10,
      playing: !audioEl.paused
    };
  }
  function curBlob() { var f = files[cur]; return f ? f.blob : null; }
  function remotePlay(url, name, t, playing) {
    if (!audioEl) return false;
    remoteMode = true; remoteName = name || 'أغنية';
    try {
      if (audioEl.src !== url) audioEl.src = url;
      audioEl.currentTime = Math.max(0, t || 0);
      if (playing) { var pr = audioEl.play(); if (pr && pr.catch) pr.catch(function () {}); }
      else audioEl.pause();
      setNowText('من صاحبك: ' + remoteName);
      return true;
    } catch (e) { return false; }
  }
  function remoteSetPlaying(on) {
    if (!audioEl || !remoteMode) return;
    try {
      if (on) { var pr = audioEl.play(); if (pr && pr.catch) pr.catch(function () {}); }
      else audioEl.pause();
    } catch (e) {}
  }
  function remoteSync(t, playing) {
    if (!audioEl || !remoteMode || !playing) return;
    var d = Math.abs((audioEl.currentTime || 0) - (t || 0));
    if (d > 1.2) { try { audioEl.currentTime = t; } catch (e) {} }
  }
  function remoteStop() {
    if (!audioEl || !remoteMode) return;
    remoteMode = false;
    try { audioEl.pause(); audioEl.removeAttribute('src'); } catch (e) {}
    setNowText('');
  }

  window.MATAMNA_RADIO = {
    now: function () { var t = curTrack(); return t ? { id: t.id, name: t.name, playing: t.playing, t: t.t, size: t.size } : null; },
    cur: curTrack, blob: curBlob,
    remotePlay: remotePlay, remoteSetPlaying: remoteSetPlaying, remoteSync: remoteSync, remoteStop: remoteStop,
    list: function () { return files.map(function (f) { return { id: String(f.id) + '|' + (f.name || ''), name: f.name || 'أغنية', size: f.blob ? f.blob.size : 0, type: f.type || 'audio/mpeg' }; }); },
    repaint: function () { try { paint(); } catch (e) {} }
  };
})();
