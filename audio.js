/* ============================================================================
   audio.js — موسيقى ومؤثرات متولّدة بالكود (بدون أي ملفات صوت)
   ----------------------------------------------------------------------------
   ليه كود مش ملفات؟ عشان التطبيق يفضل خفيف (صفر ميجا صوت) ويشتغل أوفلاين
   تمامًا، وفي نفس الوقت الصوت يبقى غني: أكوردات + باص + ميلودي + إيقاع،
   مش نغمة واحدة مكررة. الموسيقى بتتغيّر بين القائمة واللعب.
   ========================================================================== */
(function () {
  'use strict';
  var ctx = null, master = null, musGain = null, sfxGain = null, pausedByBg = false;
  var mVol = 0.45, sVol = 0.85;
  var enabled = true, unlocked = false;
  var timer = null, step = 0, nextT = 0, track = null, trackName = null;

  function ensure() {
    if (ctx) return ctx;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0.9;
    var comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -18; comp.ratio.value = 6;
    master.connect(comp); comp.connect(ctx.destination);
    musGain = ctx.createGain(); musGain.gain.value = mVol; musGain.connect(master);
    sfxGain = ctx.createGain(); sfxGain.gain.value = sVol; sfxGain.connect(master);
    return ctx;
  }

  function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  function tone(dest, freq, t, dur, type, gain, attack) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'triangle';
    o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + (attack || 0.008));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest);
    o.start(t); o.stop(t + dur + 0.03);
  }

  var noiseBuf = null;
  function getNoise() {
    if (noiseBuf) return noiseBuf;
    var len = Math.floor(ctx.sampleRate * 0.5);
    noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    var d = noiseBuf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return noiseBuf;
  }
  function noiseHit(dest, t, dur, gain, freq, q) {
    var src = ctx.createBufferSource(); src.buffer = getNoise();
    var bp = ctx.createBiquadFilter(); bp.type = 'bandpass';
    bp.frequency.value = freq; bp.Q.value = q || 1;
    var g = ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(bp); bp.connect(g); g.connect(dest);
    src.start(t); src.stop(t + dur + 0.02);
  }

  /* ---------- الموسيقى ---------- */
  var TRACKS = {
    menu: {
      bpm: 74, swing: 0.055, hats: 0.16, kick: 0,
      chords: [[57, 60, 64, 67], [53, 57, 60, 64], [48, 52, 55, 59], [55, 59, 62, 65]],
      bass: [45, 41, 36, 43],
      mel: [76, 0, 79, 0, 81, 0, 79, 76, 72, 0, 74, 0, 76, 0, 72, 0]
    },
    play: {
      bpm: 112, swing: 0.02, hats: 0.5, kick: 1,
      chords: [[48, 51, 55, 58], [44, 48, 51, 55], [51, 55, 58, 62], [46, 50, 53, 57]],
      bass: [36, 44, 39, 46],
      mel: [72, 0, 75, 79, 0, 77, 75, 0, 74, 0, 70, 74, 0, 72, 0, 67]
    }
  };

  function scheduleStep(s, t) {
    var tr = track;
    var beat = 60 / tr.bpm;
    var stepDur = beat / 2;                       // مدة الخطوة = ثُمن
    var swingOff = (s % 2 === 1) ? stepDur * tr.swing : 0;
    var tt = t + swingOff;
    var bar = Math.floor(s / 4) % tr.chords.length;
    var chord = tr.chords[bar];

    /* باد (أكورد ناعم) أول كل بار */
    if (s % 4 === 0) {
      for (var i = 0; i < chord.length; i++) {
        tone(musGain, hz(chord[i]), tt, stepDur * 3.4, 'sine', 0.055, 0.09);
      }
    }
    /* باص */
    if (s % 2 === 0) {
      tone(musGain, hz(tr.bass[bar]), tt, stepDur * 1.7, 'triangle', 0.11, 0.01);
    }
    /* ميلودي */
    var n = tr.mel[s % 16];
    if (n) tone(musGain, hz(n), tt, stepDur * 1.5, 'triangle', 0.075, 0.015);
    /* إيقاع */
    if (tr.kick && (s % 4 === 0)) {
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(140, tt);
      o.frequency.exponentialRampToValueAtTime(48, tt + 0.13);
      g.gain.setValueAtTime(0.14, tt);
      g.gain.exponentialRampToValueAtTime(0.0001, tt + 0.17);
      o.connect(g); g.connect(musGain); o.start(tt); o.stop(tt + 0.2);
    }
    if (tr.hats && (s % 2 === 1)) {
      noiseHit(musGain, tt, 0.045, tr.hats * 0.08, 7200, 1.4);
    }
  }

  function tick() {
    if (!ctx || !track) return;
    var lookahead = 0.22;
    while (nextT < ctx.currentTime + lookahead) {
      scheduleStep(step, nextT);
      step++;
      nextT += (60 / track.bpm) / 2;
    }
  }

  var A = {
    /* لازم يتنادى بعد أول لمسة من المستخدم (قواعد المتصفح) */
    unlock: function () {
      if (!ensure()) return;
      if (ctx.state === 'suspended') ctx.resume();
      unlocked = true;
      if (trackName && !timer) { nextT = ctx.currentTime + 0.08; step = 0; timer = setInterval(tick, 60); }
    },
    isUnlocked: function () { return unlocked; },
    music: function (name) {
      trackName = name;
      if (!name) { track = null; if (timer) { clearInterval(timer); timer = null; } return; }
      if (!ensure()) return;
      track = TRACKS[name] || TRACKS.menu;
      step = 0;
      if (timer) { clearInterval(timer); timer = null; }
      if (unlocked) { nextT = ctx.currentTime + 0.08; timer = setInterval(tick, 60); }
    },
    current: function () { return trackName; },
    setMusicVol: function (v) { mVol = v; if (musGain) musGain.gain.value = enabled ? v : 0; },
    setSfxVol: function (v) { sVol = v; if (sfxGain) sfxGain.gain.value = enabled ? v : 0; },
    setEnabled: function (on) {
      enabled = !!on;
      if (musGain) musGain.gain.value = enabled ? mVol : 0;
      if (sfxGain) sfxGain.gain.value = enabled ? sVol : 0;
    },
    sfxGain: function () { return sfxGain; },
    /* وقف كل الصوت لما اللاعب يطلع من اللعبة، وارجع شغّله لو كان شغال */
    pauseForBackground: function () {
      pausedByBg = !!(trackName && timer);
      if (timer) { clearInterval(timer); timer = null; }
      try { if (ctx && ctx.state === 'running') ctx.suspend(); } catch (e) {}
    },
    resumeFromBackground: function () {
      try { if (ctx && ctx.state === 'suspended') { var pr = ctx.resume(); if (pr && pr.catch) pr.catch(function () {}); } } catch (e) {}
      if (pausedByBg && trackName && !timer) {
        pausedByBg = false;
        nextT = (ctx ? ctx.currentTime : 0) + 0.08;
        step = 0;
        timer = setInterval(tick, 60);
      }
      pausedByBg = false;
    },
    /* نفس النغمات القديمة بس على ماستر الصوت الجديد (عشان سلايدر المؤثرات يتحكم فيها) */
    toneRaw: function (freq, dur, type) {
      if (!ensure() || ctx.state === 'suspended') return;
      var t = ctx.currentTime + 0.001;
      tone(sfxGain, freq, t, dur, type || 'triangle', 0.11, 0.006);
      tone(sfxGain, freq * 0.5, t, dur * 1.1, 'sine', 0.045, 0.006);
    },
    noiseRaw: function (dur, freq, gain, q) {
      if (!ensure() || ctx.state === 'suspended') return;
      noiseHit(sfxGain, ctx.currentTime + 0.001, dur, gain || 0.05, freq || 2400, q || 0.9);
    },
    ctx: function () { return ctx; },

    /* ---------- المؤثرات ---------- */
    sfx: function (name) {
      if (!ensure() || ctx.state === 'suspended') return;
      var t = ctx.currentTime + 0.001;
      var d = sfxGain;
      switch (name) {
        case 'chop':                                     // سكينة على اللوح
          noiseHit(d, t, 0.07, 0.30, 1800, 2.2);
          tone(d, 190, t, 0.06, 'square', 0.10);
          break;
        case 'sizzle':                                   // قلي
          noiseHit(d, t, 0.30, 0.10, 3400, 0.7);
          break;
        case 'flip':                                     // قلب
          tone(d, 520, t, 0.09, 'triangle', 0.14);
          noiseHit(d, t + 0.02, 0.10, 0.14, 2400, 1.1);
          break;
        case 'serve':                                    // تقديم + فلوس
          tone(d, 1180, t, 0.09, 'square', 0.09);
          tone(d, 1560, t + 0.07, 0.13, 'square', 0.08);
          tone(d, 790, t + 0.15, 0.16, 'sine', 0.11);
          break;
        case 'bell':                                     // جرس الباب
          tone(d, 1318, t, 0.16, 'sine', 0.13);
          tone(d, 988, t + 0.13, 0.22, 'sine', 0.11);
          break;
        case 'angry':                                    // زبون مش راضي
          tone(d, 300, t, 0.16, 'sawtooth', 0.11);
          tone(d, 190, t + 0.10, 0.24, 'sawtooth', 0.10);
          break;
        case 'fire':                                     // نار
          noiseHit(d, t, 0.35, 0.13, 900, 0.5);
          tone(d, 120, t, 0.3, 'sawtooth', 0.07);
          break;
        case 'hiss':                                     // طفاية
          noiseHit(d, t, 0.42, 0.16, 5200, 0.5);
          break;
        case 'coin':
          tone(d, 1400, t, 0.07, 'square', 0.07);
          tone(d, 1900, t + 0.06, 0.10, 'square', 0.06);
          break;
        case 'click':
          tone(d, 660, t, 0.05, 'triangle', 0.07);
          break;
        case 'dayEnd':                                   // نهاية اليوم — فانفير قصير
          [0, 4, 7, 12].forEach(function (semi, i) {
            tone(d, hz(72 + semi), t + i * 0.12, 0.30, 'triangle', 0.10);
          });
          break;
        case 'burn':                                     // تحذير حريق
          tone(d, 880, t, 0.10, 'square', 0.10);
          tone(d, 880, t + 0.16, 0.10, 'square', 0.10);
          break;
      }
    }
  };

  /* ---------- المتابعة التلقائية: الموسيقى تتبع حالة اللعبة ---------- */
  setInterval(function () {
    if (!unlocked) return;
    var M = window.MATAMNA;
    if (!M || !M.state) return;
    var want = (M.state.mode === 'play') ? 'play' : 'menu';
    if (trackName !== want) A.music(want);
  }, 700);

  window.AUDIO = A;
})();
