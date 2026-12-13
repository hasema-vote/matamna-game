/* ================= مطعمنا — النسخة الأولى ================= */
(function () {
  'use strict';
  if (window.THREE && THREE.ColorManagement) THREE.ColorManagement.legacyMode = false;

  /* ---------- الحفظ ---------- */
  /* ٣ خانات حفظ — كل خانة مطعم/عالم لوحده */
  var SLOT_COUNT = 3;

  /* ---------- شاشة التحميل: مؤشر حقيقي على خطوات فعلية ---------- */
  var LOAD = { el: document.getElementById('loader'), bar: document.getElementById('loadBar'),
               txt: document.getElementById('loadTxt'), t0: (performance && performance.now) ? performance.now() : Date.now(),
               p: 0, hidden: false };
  function loadStep(p, label) {
    LOAD.p = p;
    if (LOAD.bar) LOAD.bar.style.width = Math.round(p * 100) + '%';
    if (label && LOAD.txt) LOAD.txt.textContent = label;
  }
  function loadDone() {
    if (LOAD.hidden) return;
    LOAD.hidden = true;
    loadStep(1, 'جاهز!');
    var now = (performance && performance.now) ? performance.now() : Date.now();
    var wait = Math.max(0, 900 - (now - LOAD.t0));
    setTimeout(function () {
      if (!LOAD.el) return;
      LOAD.el.classList.add('gone');
      setTimeout(function () { if (LOAD.el && LOAD.el.parentNode) LOAD.el.parentNode.removeChild(LOAD.el); }, 400);
    }, wait);
  }
  var ACTIVE_KEY = 'matamna_active_slot';
  var TUT_KEY = 'matamna_tut_v1';
  function tutDone() { try { return localStorage.getItem(TUT_KEY) === '1'; } catch (e) { return true; } }
  function setTutDone() { try { localStorage.setItem(TUT_KEY, '1'); } catch (e) {} }
  var SETTINGS_KEY = 'matamna_settings_v1';
  function slotKey(i) { return 'matamna_slot' + (i + 1); }

  var save = { name: '', gender: 'boy', outfit: 'chef', shirt: '#f6f3ea', skin: '#d8a87a',
    hat: '#f6f3ea', shopName: '', quality: 'med', sound: 'on', musicVol: 0.45, sfxVol: 0.85, sens: 1 };
  var rest = { money: 0, day: 1, upgrades: {}, best: 0, stock: null, stars: 0, starsDays: {} };
  function freshStock() { return { meat: 2, pizza: 2, veg: 2, potato: 2 }; }
  var slots = [null, null, null];
  var activeSlot = 0;

  function loadJSON(key) {
    try { var raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : null; } catch (e) { return null; }
  }

  function loadSlot(i) {
    activeSlot = i;
    var s = slots[i];
    if (s) {
      for (var k in save) if (s[k] !== undefined) save[k] = s[k];
      rest.money = s.money || 0; rest.day = s.day || 1;
      rest.upgrades = s.upgrades || {}; rest.best = s.best || 0;
      rest.stock = (s.stock && typeof s.stock === 'object') ? s.stock : freshStock();
      rest.stars = s.stars || 0;
      rest.starsDays = (s.starsDays && typeof s.starsDays === 'object') ? s.starsDays : {};
    } else {
      save.name = ''; save.gender = 'boy'; save.outfit = 'chef';
      save.shirt = '#f6f3ea'; save.skin = '#d8a87a'; save.hat = '#f6f3ea';
      save.shopName = 'مطعم ' + (i + 1);
      rest.money = 0; rest.day = 1; rest.upgrades = {}; rest.best = 0;
      rest.stock = freshStock();
      rest.stars = 0; rest.starsDays = {};
    }
    try { localStorage.setItem(ACTIVE_KEY, JSON.stringify(i)); } catch (e) {}
  }

  function persist() {
    slots[activeSlot] = {
      created: true, name: save.name, gender: save.gender, outfit: save.outfit,
      shirt: save.shirt, skin: save.skin, hat: save.hat, shopName: save.shopName,
      money: rest.money, day: rest.day, upgrades: rest.upgrades, best: rest.best,
      stock: rest.stock || freshStock(),
      stars: rest.stars || 0, starsDays: rest.starsDays || {}
    };
    try {
      localStorage.setItem(slotKey(activeSlot), JSON.stringify(slots[activeSlot]));
      localStorage.setItem(ACTIVE_KEY, JSON.stringify(activeSlot));
    } catch (e) {}
  }
  function persistSettings() {
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify({ quality: save.quality, sound: save.sound, musicVol: save.musicVol, sfxVol: save.sfxVol, sens: save.sens })); } catch (e) {}
  }
  function persistRest() { rest.money = game.money; rest.day = game.day; persist(); }
  function resetAll() {
    try {
      for (var i = 0; i < SLOT_COUNT; i++) localStorage.removeItem(slotKey(i));
      localStorage.removeItem(SETTINGS_KEY); localStorage.removeItem(ACTIVE_KEY);
    } catch (e) {}
    location.reload();
  }
  function resetSlot() { try { localStorage.removeItem(slotKey(activeSlot)); } catch (e) {} location.reload(); }

  (function boot() {
    for (var i = 0; i < SLOT_COUNT; i++) {
      var s = loadJSON(slotKey(i));
      slots[i] = (s && s.created) ? s : null;
    }
    var a = loadJSON(ACTIVE_KEY);
    if (typeof a === 'number' && a >= 0 && a < SLOT_COUNT) activeSlot = a;
    var st = loadJSON(SETTINGS_KEY);
    if (st) { if (st.quality) save.quality = st.quality; if (st.sound) save.sound = st.sound; if (typeof st.musicVol === 'number') save.musicVol = st.musicVol; if (typeof st.sfxVol === 'number') save.sfxVol = st.sfxVol; if (typeof st.sens === 'number') save.sens = st.sens; }
    loadSlot(activeSlot);
  })();

  var SHIRTS = ['#4a86c8', '#d1495b', '#5aa469', '#e0863c', '#8e6bbf', '#e8c15a', '#3b4a5a', '#f2f2f2'];
  var SKINS  = ['#f0c9a4', '#d8a87a', '#b98356', '#8d5a3b', '#6b4029'];
  var HATS   = ['#2f6f4f', '#b0303f', '#2b3a55', '#e0863c', '#6d4c9a', '#3a3a3a'];

  /* ---------- عناصر الصفحة ---------- */
  function $(id) { return document.getElementById(id); }
  var canvas = $('c'), hudEl = $('hud'), bubblesEl = $('bubbles');
  var elMoney = $('hMoney'), elTime = $('hTime'), elServed = $('hServed');
  var elTickets = $('tickets'), elCarry = $('carry'), elCarryName = $('carryName');
  var elPrompt = $('prompt'), elJoy = $('joy'), elKnob = $('joyKnob'), elUse = $('useBtn');
  var lookZone = $('lookZone');

  /* ---------- الرسم ---------- */
  var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: false, powerPreference: 'default' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
  if ('outputEncoding' in renderer && THREE.sRGBEncoding) renderer.outputEncoding = THREE.sRGBEncoding;
  var scene = new THREE.Scene();
  scene.background = new THREE.Color(0x2a231b);
  scene.fog = new THREE.Fog(0x2a231b, 24, 46);

  var camera = new THREE.PerspectiveCamera(70, 1, 0.06, 60);
  camera.rotation.order = 'YXZ';

  var hemi = new THREE.HemisphereLight(0xfff4e0, 0x7a6248, 0.42);
  scene.add(hemi);
  var dir = new THREE.DirectionalLight(0xfff1d4, 0.56);
  dir.position.set(5, 9, 2.6);
  scene.add(dir);
  var ambient = new THREE.AmbientLight(0xfff3e2, 0.16);
  scene.add(ambient);
  var lamp = new THREE.PointLight(0xffd9a0, 0.30, 13);
  lamp.position.set(0, 2.7, -1.5);
  scene.add(lamp);
  /* لمبات معلقة دافية */
  var pendants = [];
  function addPendant(x, z, col) {
    var g = new THREE.Group();
    var cord = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.7, 4), mat(0x2c2620));
    cord.position.y = 0.35; g.add(cord);
    var shade = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.2, 10, 1, true), mat(col || 0xd9b98d));
    shade.position.y = 0.02; shade.rotation.x = Math.PI; g.add(shade);
    var bulb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshBasicMaterial({ color: 0xfff0c0 }));
    bulb.position.y = -0.05; g.add(bulb);
    g.position.set(x, 2.42, z);
    scene.add(g);
    pendants.push(g);
    return g;
  }

  function resize() {
    var w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);
  resize();

  /* ---------- مواد وأدوات ---------- */
  var matCache = {};
  function mat(color, opts) {
    var key = color + '|' + (opts ? JSON.stringify(opts) : '');
    if (!matCache[key]) {
      var p = { color: new THREE.Color(color) };
      if (opts) for (var k in opts) p[k] = opts[k];
      matCache[key] = new THREE.MeshLambertMaterial(p);
    }
    return matCache[key];
  }
  function box(w, h, d, color, x, y, z) {
    var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color));
    m.position.set(x || 0, y || 0, z || 0);
    return m;
  }
  var colliders = [];
  function addCollider(x, z, w, d, isDecor) {
    colliders.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, decor: !!isDecor });
  }
  /* هالة ظل ناعمة تحت الأجسام */
  var blobTex = (function () {
    var cv = document.createElement('canvas'); cv.width = cv.height = 64;
    var g2 = cv.getContext('2d');
    var gr = g2.createRadialGradient(32, 32, 2, 32, 32, 31);
    gr.addColorStop(0, 'rgba(0,0,0,0.55)');
    gr.addColorStop(0.55, 'rgba(0,0,0,0.22)');
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    g2.fillStyle = gr; g2.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(cv);
  })();
  function makeBlob(r, op) {
    var m2 = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2),
      new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, opacity: op || 0.5, depthWrite: false }));
    m2.rotation.x = -Math.PI / 2;
    m2.renderOrder = 1;
    return m2;
  }

  var decor = new THREE.Group();
  var decorHi = new THREE.Group();   // تفاصيل زيادة: متوسط وعالي بس

  function floorTexture() {
    var cv = document.createElement('canvas');
    cv.width = cv.height = 64;
    var g = cv.getContext('2d');
    g.fillStyle = '#d99568'; g.fillRect(0, 0, 64, 64);
    g.fillStyle = '#c9845a'; g.fillRect(0, 0, 32, 32); g.fillRect(32, 32, 32, 32);
    g.strokeStyle = 'rgba(96,58,34,.34)'; g.lineWidth = 2;
    g.strokeRect(0, 0, 64, 64);
    var t = new THREE.CanvasTexture(cv);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(7, 6);
    if ('encoding' in t && THREE.sRGBEncoding) t.encoding = THREE.sRGBEncoding;
    return t;
  }

  /* ---------- بناء المطعم ---------- */
  var ROOM = { minX: -7, maxX: 7, minZ: -6, maxZ: 6, h: 3 };
  var stoveGlow = null;
  var panMeshes = [];

  /* ---------- الترابيزات والكراسي ---------- */
  var rugMesh = null;
  var furniture = new THREE.Group();
  var TABLE_SPOTS = [[-4.6, 2.4], [0, 2.4], [4.6, 2.4], [-4.6, 4.6]];
  var tablesBuilt = 0;
  function addTable(i) {
    var p = TABLE_SPOTS[i];
    if (!p) return;
    if (window.FURN) {
      var tb = window.FURN.table(1.2, 1.2);
      tb.position.set(p[0], 0, p[1]);
      furniture.add(tb);
      var pl = window.FURN.plate(0.15);
      pl.position.set(p[0], 0.755, p[1]);
      furniture.add(pl);
      [[-0.95, 0, Math.PI / 2], [0.95, 0, -Math.PI / 2], [0, -0.95, 0], [0, 0.95, Math.PI]].forEach(function (o) {
        var ch = window.FURN.chair();
        ch.position.set(p[0] + o[0], 0, p[1] + o[1]);
        ch.rotation.y = o[2];
        furniture.add(ch);
      });
    } else {
      furniture.add(box(1.2, 0.09, 1.2, 0x7a4a2a, p[0], 0.74, p[1]));
      furniture.add(box(0.16, 0.7, 0.16, 0x5a3a24, p[0], 0.36, p[1]));
    }
    var bl = makeBlob(0.95, 0.34); bl.position.set(p[0], 0.014, p[1]); furniture.add(bl);
    addCollider(p[0], p[1], 1.2, 1.2, false);
    tablesBuilt = i + 1;
  }
  scene.add(furniture);

  /* ---------- الكمبيوتر + الميكروويف ---------- */
  var COMPUTER = { x: -6.3, z: -2.4 };
  var BOARD = { x: -3.0, z: -2.0 };
  var microMesh = null;
  function buildComputer() {
    var g = new THREE.Group();
    g.add(box(0.8, 0.06, 1.5, 0x8a5a34, COMPUTER.x, 0.78, COMPUTER.z));
    g.add(box(0.1, 0.76, 0.1, 0x6b4a30, COMPUTER.x, 0.38, COMPUTER.z - 0.6));
    g.add(box(0.1, 0.76, 0.1, 0x6b4a30, COMPUTER.x, 0.38, COMPUTER.z + 0.6));
    g.add(box(0.12, 0.34, 0.5, 0x3a3f46, COMPUTER.x + 0.18, 0.98, COMPUTER.z));
    var scr = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.3, 0.44),
      new THREE.MeshBasicMaterial({ color: 0x4fb3e0 }));
    scr.position.set(COMPUTER.x + 0.12, 0.98, COMPUTER.z);
    g.add(scr);
    g.add(box(0.22, 0.03, 0.5, 0xdcd3c2, COMPUTER.x + 0.3, 0.83, COMPUTER.z));
    var chair = box(0.42, 0.05, 0.42, 0xc2703e, COMPUTER.x + 0.95, 0.45, COMPUTER.z);
    g.add(chair);
    g.add(box(0.42, 0.32, 0.05, 0xc2703e, COMPUTER.x + 1.15, 0.62, COMPUTER.z));
    g.add(box(0.1, 0.45, 0.1, 0x6b4a30, COMPUTER.x + 0.95, 0.22, COMPUTER.z));
    scene.add(g);
    addCollider(COMPUTER.x + 0.15, COMPUTER.z, 0.9, 1.5);
  }
  function addMicrowave() {
    if (microMesh) return;
    microMesh = new THREE.Group();
    if (window.FURN) {
      var mw = window.FURN.microwave();
      mw.position.set(2.7, 0.05, -5.2);
      microMesh.add(mw);
      microMesh.add(box(1.3, 0.06, 0.8, 0x8b949c, 2.7, 0.03, -5.2));
    } else {
      microMesh.add(box(1.3, 0.86, 0.9, 0xd9d2c4, 2.7, 0.43, -5.2));
    }
    scene.add(microMesh);
    addCollider(2.7, -5.2, 1.3, 0.9);
  }

  function buildWorld() {
    scene.add(decor);
    var floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 12), new THREE.MeshLambertMaterial({ map: floorTexture() }));
    floor.rotation.x = -Math.PI / 2;
    scene.add(floor);

    var wallC = 0xf8f1e4, baseC = 0xc98b5a;
    /* السقف والحيطان مش بتعمل ظل — عشان الشمس الصناعية توصل جوه */
    var shell = [
      box(14, 0.2, 12, 0xe6d7bf, 0, 3.1, 0),
      box(14, ROOM.h, 0.3, wallC, 0, ROOM.h / 2, -6),
      box(0.3, ROOM.h, 12, wallC, -7, ROOM.h / 2, 0),
      box(0.3, ROOM.h, 12, wallC, 7, ROOM.h / 2, 0),
      box(5.8, ROOM.h, 0.3, wallC, -4.1, ROOM.h / 2, 6),
      box(5.8, ROOM.h, 0.3, wallC, 4.1, ROOM.h / 2, 6),
      box(2.4, 1.0, 0.3, wallC, 0, 2.5, 6)
    ];
    shell.forEach(function (m3) { m3.userData.noShadow = true; scene.add(m3); });
    /* شريط سُفلي على الحيطة + خط غامق فوقه = الحيطة بقت مقسومة وواضحة */
    var bandC = 0xa9c4c9, lineC = 0x6d8f95;
    var bands = [
      box(14, 1.0, 0.06, bandC, 0, 0.5, -5.84), box(14, 0.07, 0.08, lineC, 0, 1.03, -5.83),
      box(0.06, 1.0, 12, bandC, -6.84, 0.5, 0), box(0.08, 0.07, 12, lineC, -6.83, 1.03, 0),
      box(0.06, 1.0, 12, bandC, 6.84, 0.5, 0), box(0.08, 0.07, 12, lineC, 6.83, 1.03, 0),
      box(5.8, 1.0, 0.06, bandC, -4.1, 0.5, 5.84), box(5.8, 0.07, 0.08, lineC, -4.1, 1.03, 5.83),
      box(5.8, 1.0, 0.06, bandC, 4.1, 0.5, 5.84), box(5.8, 0.07, 0.08, lineC, 4.1, 1.03, 5.83)
    ];
    bands.forEach(function (m4) { m4.userData.noShadow = true; scene.add(m4); });
    /* برواز باب خشب واضح + اللي برة الباب */
    var frameC = 0x8a5a34;
    scene.add(box(0.17, 2.16, 0.44, frameC, -1.27, 1.08, 6.0));
    scene.add(box(0.17, 2.16, 0.44, frameC, 1.27, 1.08, 6.0));
    scene.add(box(2.74, 0.19, 0.44, frameC, 0, 2.12, 6.0));
    scene.add(box(2.34, 1.34, 0.12, 0x9fc4dc, 0, 1.33, 6.66));
    scene.add(box(2.34, 0.66, 0.12, 0xcfb894, 0, 0.33, 6.66));
    scene.add(box(2.34, 0.07, 0.14, 0x8a7458, 0, 0.66, 6.64));
    scene.add(box(0.3, 0.44, 0.08, 0x7d9a63, -0.92, 0.28, 6.6));
    scene.add(box(2.44, 0.1, 0.86, 0xbfae97, 0, 0.05, 6.32));
    /* لوحة اسم المطعم على العتب */
    scene.add(box(2.4, 0.72, 0.12, 0x33251a, 0, 2.6, 5.9));
    scene.add(box(14, 0.9, 0.34, baseC, 0, 0.45, -5.82));
    scene.add(box(0.34, 0.9, 12, baseC, -6.82, 0.45, 0));
    scene.add(box(0.34, 0.9, 12, baseC, 6.82, 0.45, 0));

    scene.add(box(10, 0.8, 0.7, 0xb5793f, 0, 0.4, -2.0));
    scene.add(box(10.2, 0.1, 0.86, 0xe0b47c, 0, 0.85, -2.0));
    /* حاجات على الكاونتر */
    var bellM = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.07, 10), mat(0xd9b23c));
    bellM.position.set(1.9, 0.94, -2.05); scene.add(bellM);
    var bellTop = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), mat(0xe8c85a));
    bellTop.position.set(1.9, 0.99, -2.05); scene.add(bellTop);
    scene.add(box(0.3, 0.16, 0.02, 0xf6f1e6, 2.6, 0.99, -2.1));
    scene.add(box(0.28, 0.03, 0.14, 0x8a5a34, 2.6, 0.9, -2.1));
    [[-1.2, 0.03], [-1.5, 0.05]].forEach(function (o) {
      if (window.FURN) {
        var pl2 = window.FURN.plate(0.12);
        pl2.position.set(o[0], 0.9 + o[1], -2.02);
        scene.add(pl2);
      }
    });
    var jar2 = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.18, 8), mat(0x5aa469));
    jar2.position.set(3.4, 0.99, -2.05); scene.add(jar2);
    addCollider(0, -2.0, 10.2, 0.86);
    [-3.2, 0, 3.2].forEach(function (x) {
      scene.add(box(0.5, 0.1, 0.5, 0x8a5a34, x, 0.52, -1.15));
      scene.add(box(0.12, 0.5, 0.12, 0x6b4a30, x, 0.26, -1.15));
    });

    if (window.FURN) {
      var stv = window.FURN.stove();
      stv.position.set(0, 0, -5.0);
      scene.add(stv);
      [-0.7, 0.7].forEach(function (x) {
        var pn = window.FURN.pan();
        pn.position.set(x, 0.94, -5.0);
        scene.add(pn);
        panMeshes.push(pn);
      });
    } else {
      scene.add(box(2.6, 0.95, 1.1, 0x5c6066, 0, 0.475, -5.0));
      scene.add(box(2.7, 0.08, 1.2, 0x8d7a63, 0, 0.97, -5.0));
    }
    scene.add(box(3.4, 1.3, 0.1, 0xdcd3c2, 0, 1.7, -5.88));
    scene.add(box(3.2, 0.06, 0.3, 0x9a8570, 0, 1.24, -5.78));
    [-0.9, 0.9].forEach(function (x) {
      if (window.FURN) {
        var pt = window.FURN.pot(); pt.position.set(x, 1.27, -5.78); scene.add(pt);
      }
    });
    addCollider(0, -5.0, 2.7, 1.2);
    stoveGlow = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff8a3c }));
    stoveGlow.position.set(0.7, 1.05, -4.78);
    stoveGlow.visible = false;
    scene.add(stoveGlow);

    scene.add(box(3.6, 1.0, 0.9, 0xd9d2c4, -4.6, 0.5, -5.3));
    if (window.FURN) {
      var sk = window.FURN.sink();
      sk.position.set(-4.6, 0, -5.3);
      scene.add(sk);
    }
    addCollider(-4.6, -5.3, 3.6, 0.9);
    [-5.7, -4.9, -4.1, -3.5].forEach(function (x, i) {
      var jar = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.3, 8), mat([0xd1495b, 0x5aa469, 0xe0b93c, 0x8e6bbf][i]));
      jar.position.set(x, 1.15, -5.3); scene.add(jar);
    });

    if (window.FURN) {
      var frg = window.FURN.fridge();
      frg.position.set(5.0, 0, -5.4);
      scene.add(frg);
    } else {
      scene.add(box(1.6, 1.7, 1.0, 0xdfe6ea, 5.0, 0.85, -5.4));
    }
    addCollider(5.0, -5.4, 1.6, 1.0);

    decor.add(box(0.1, 1.1, 2.2, 0x6b4a30, -6.7, 1.85, -1.6));
    for (var i = 0; i < 4; i++) {
      decor.add(box(0.04, 0.22, 0.26, 0xfff8ea, -6.62, 2.15 - i * 0.3, -1.6 + (i % 2 ? 0.3 : -0.3)));
    }

    /* سجادة منطقة الطرابيز */
    var rcv = document.createElement('canvas'); rcv.width = 256; rcv.height = 128;
    var rg = rcv.getContext('2d');
    rg.fillStyle = '#9a4f3c'; rg.fillRect(0, 0, 256, 128);
    rg.fillStyle = '#b9604a'; rg.fillRect(10, 10, 236, 108);
    rg.fillStyle = '#d9b98d'; rg.fillRect(20, 20, 216, 88);
    rg.fillStyle = '#c4724f'; rg.fillRect(30, 30, 196, 68);
    for (var ri = 0; ri < 6; ri++) {
      rg.fillStyle = ri % 2 ? '#d9b98d' : '#b9604a';
      rg.fillRect(34 + ri * 33, 34, 14, 60);
    }
    var rtex = new THREE.CanvasTexture(rcv);
    if ('encoding' in rtex && THREE.sRGBEncoding) rtex.encoding = THREE.sRGBEncoding;
    var rug = new THREE.Mesh(new THREE.PlaneGeometry(12.6, 4.6), new THREE.MeshLambertMaterial({ map: rtex }));
    rug.rotation.x = -Math.PI / 2; rug.position.set(0, 0.013, 3.3); scene.add(rug);
    rugMesh = rug;

    /* شريط خشب على الحيطة */
    scene.add(box(14, 0.09, 0.1, 0x8a5a34, 0, 1.02, -5.82));
    scene.add(box(0.1, 0.09, 12, 0x8a5a34, -6.82, 1.02, 0));
    scene.add(box(0.1, 0.09, 12, 0x8a5a34, 6.82, 1.02, 0));

    /* لوحة قائمة الأكل */
    var mv = document.createElement('canvas'); mv.width = 256; mv.height = 208;
    var mg = mv.getContext('2d');
    mg.fillStyle = '#2c2620'; mg.fillRect(0, 0, 256, 208);
    mg.strokeStyle = '#e0b47c'; mg.lineWidth = 6; mg.strokeRect(7, 7, 242, 194);
    mg.fillStyle = '#ffe9c9'; mg.textAlign = 'right'; mg.textBaseline = 'middle';
    mg.font = 'bold 26px Tahoma, Arial';
    mg.fillText('قائمة الأكل', 236, 38);
    mg.font = '20px Tahoma, Arial';
    [['برجر', 20], ['بيتزا', 24], ['شوربة', 16], ['سلطة', 14], ['بطاطس', 12]].forEach(function (d, i) {
      mg.fillStyle = '#ffe9c9'; mg.fillText(d[0], 236, 78 + i * 25);
      mg.fillStyle = '#e0b47c'; mg.fillText(d[1] + ' ج', 60, 78 + i * 25);
    });
    var mtex = new THREE.CanvasTexture(mv);
    if ('encoding' in mtex && THREE.sRGBEncoding) mtex.encoding = THREE.sRGBEncoding;
    var mboard = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.22), new THREE.MeshBasicMaterial({ map: mtex }));
    mboard.position.set(6.78, 1.9, 2.6); mboard.rotation.y = -Math.PI / 2; scene.add(mboard);
    scene.add(box(0.08, 1.3, 1.58, 0x5a3f28, 6.84, 1.9, 2.6));

    /* لمبات معلقة */
    addPendant(-3.4, 3.3, 0xd9b98d);
    addPendant(3.4, 3.3, 0xd9b98d);
    addPendant(0, -2.6, 0xc2703e);
    addPendant(0, 1.0, 0xc2703e);

    addTable(0); addTable(1); addTable(2);
    if (rest.upgrades && rest.upgrades.tables) addTable(3);
    buildComputer();
    if (window.FURN) {
      var bd = window.FURN.board();
      bd.position.set(BOARD.x, 0.9, BOARD.z);
      scene.add(bd);
    } else {
      scene.add(box(1.0, 0.07, 0.56, 0xd9b98d, BOARD.x, 0.93, BOARD.z));
    }
    scene.add(box(0.26, 0.03, 0.06, 0x9aa6ad, BOARD.x + 0.32, 0.99, BOARD.z - 0.1));
    scene.add(box(0.12, 0.05, 0.055, 0x6b4a30, BOARD.x + 0.47, 0.99, BOARD.z - 0.1));
    if (rest.upgrades && rest.upgrades.microwave) addMicrowave();

    [[-6.2, 4.6], [6.2, 4.6]].forEach(function (p) {
      var pot = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.17, 0.36, 8), mat(0xb5793f));
      pot.position.set(p[0], 0.18, p[1]); decor.add(pot);
      var leaf = new THREE.Mesh(new THREE.SphereGeometry(0.34, 8, 6), mat(0x4f8a4a));
      leaf.position.set(p[0], 0.62, p[1]); decor.add(leaf);
      addCollider(p[0], p[1], 0.5, 0.5, true);
    });
  }
  loadStep(0.15, 'بنجهّز المطبخ…');
  buildWorld();
  loadStep(0.6, 'بنجهّز الأثاث والمعدات…');

  /* ---------- تفاصيل زيادة للمطعم (متوسط وعالي) ---------- */
  function buildHiDecor() {
    scene.add(decorHi);
    /* رف على الحيطة الشمال عليه أطباق مرصوصة */
    decorHi.add(box(0.24, 0.07, 2.6, 0x8a5a34, -6.66, 1.35, 1.4));
    for (var i = 0; i < 4; i++) {
      for (var s = 0; s < 3; s++) {
        var pl = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.13, 0.03, 10), mat(0xf6f1e6));
        pl.position.set(-6.64, 1.41 + s * 0.035, 0.5 + i * 0.62);
        decorHi.add(pl);
      }
    }
    decorHi.add(box(0.24, 0.07, 2.2, 0x8a5a34, -6.66, 2.1, -1.0));
    for (var j = 0; j < 4; j++) {
      decorHi.add(box(0.18, 0.26, 0.24, [0xd1495b, 0x5aa469, 0xe0b93c, 0xb5793f][j], -6.66, 2.26, -1.85 + j * 0.56));
    }
    /* الحيطة اليمين: رفوف وبرطمانات */
    decorHi.add(box(0.24, 0.07, 2.8, 0x8a5a34, 6.66, 1.6, 0.4));
    for (var k = 0; k < 5; k++) {
      var jar = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.24, 8), mat([0xe0b93c, 0xd1495b, 0x5aa469][k % 3]));
      jar.position.set(6.64, 1.76, -0.85 + k * 0.6);
      decorHi.add(jar);
    }
    decorHi.add(box(0.24, 0.07, 2.2, 0x8a5a34, 6.66, 2.25, 1.2));
    for (var n = 0; n < 3; n++) {
      decorHi.add(box(0.2, 0.2, 0.22, 0xf6f1e6, 6.66, 2.4, 0.6 + n * 0.55));
    }
    /* ساعة على الحيطة اللي قصاد اللاعب */
    var clock = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.06, 16), mat(0xffffff));
    clock.rotation.x = Math.PI / 2;
    clock.position.set(-3.4, 2.35, -5.82);
    decorHi.add(clock);
    var ring = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.045, 6, 16), mat(0x8a5a34));
    ring.position.set(-3.4, 2.35, -5.79);
    decorHi.add(ring);
    decorHi.add(box(0.045, 0.19, 0.02, 0x33251a, -3.4, 2.42, -5.77));
    decorHi.add(box(0.14, 0.045, 0.02, 0x33251a, -3.33, 2.35, -5.77));
    /* لوحة صورة على الحيطة */
    decorHi.add(box(0.92, 0.72, 0.05, 0x8a5a34, 3.4, 2.4, -5.82));
    decorHi.add(box(0.76, 0.56, 0.03, 0x9fc4dc, 3.4, 2.4, -5.78));
    decorHi.add(box(0.5, 0.3, 0.02, 0x5aa469, 3.4, 2.26, -5.76));
    /* نبات صغير في الركن اليمين */
    var pot2 = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.13, 0.32, 8), mat(0xb5793f));
    pot2.position.set(6.6, 0.16, -4.0);
    decorHi.add(pot2);
    var leaf2 = new THREE.Mesh(new THREE.SphereGeometry(0.27, 8, 6), mat(0x4f8a4a));
    leaf2.position.set(6.6, 0.52, -4.0);
    decorHi.add(leaf2);
  }
  buildHiDecor();

  /* ---------- لوحة اسم المطعم ---------- */
  var signMesh = null;
  function refreshSign() {
    if (signMesh) {
      scene.remove(signMesh);
      try { signMesh.geometry.dispose(); signMesh.material.map.dispose(); signMesh.material.dispose(); } catch (e) {}
    }
    var cv = document.createElement('canvas');
    cv.width = 512; cv.height = 128;
    var g2 = cv.getContext('2d');
    g2.fillStyle = '#33251a'; g2.fillRect(0, 0, 512, 128);
    g2.strokeStyle = '#e0b47c'; g2.lineWidth = 8; g2.strokeRect(6, 6, 500, 116);
    g2.fillStyle = '#ffe9c9';
    g2.font = 'bold 58px "Segoe UI", Tahoma, Arial, sans-serif';
    g2.textAlign = 'center'; g2.textBaseline = 'middle';
    g2.fillText(save.shopName || 'مطعمنا', 256, 68);
    var tex = new THREE.CanvasTexture(cv);
    if ('encoding' in tex && THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
    var m = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.55), new THREE.MeshBasicMaterial({ map: tex }));
    m.position.set(0, 2.58, 5.80);
    m.rotation.y = Math.PI;
    scene.add(m);
    signMesh = m;
  }
  refreshSign();

  var cookFood = null;

  /* ---------- دراعات اللاعب (بتطلع من تحت الشاشة) ---------- */
  var hands = new THREE.Group();
  camera.add(hands);
  scene.add(camera);
  function currentOutfit() {
    for (var i = 0; i < OUTFITS.length; i++) if (OUTFITS[i].id === save.outfit) return OUTFITS[i];
    return OUTFITS[0];
  }
  function lightHex(hex, k) {
    var c = new THREE.Color(hex); c.lerp(new THREE.Color(0xffffff), k); return c.getHex();
  }
  function armMesh(side) {
    var def = currentOutfit();
    var rolled = def.sleeve === 'rolled';
    var g = new THREE.Group();
    var foreLen = 0.2;
    var skinC = lightHex(save.skin, 0.16);
    var fore = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.03, foreLen, 8), mat(skinC));
    fore.rotation.x = Math.PI / 2;
    fore.position.set(0, 0, -foreLen / 2);
    g.add(fore);
    if (!rolled) {
      var cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.06, 8), mat(lightHex(save.shirt, 0.1)));
      cuff.rotation.x = Math.PI / 2;
      cuff.position.set(0, 0, 0.03);
      g.add(cuff);
    }
    var hand = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), mat(skinC));
    hand.scale.set(0.9, 0.8, 1.15);
    hand.position.set(0, 0.004, -foreLen - 0.035);
    g.add(hand);
    var thumb = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), mat(skinC));
    thumb.position.set(side * -0.04, 0.026, -foreLen - 0.015);
    g.add(thumb);
    g.position.set(side * 0.2, -0.46, -0.58);
    g.rotation.set(0.6, side * 0.28, 0);
    g.userData.side = side;
    return g;
  }

  var armR = armMesh(1), armL = armMesh(-1);
  hands.add(armR); hands.add(armL);
  hands.visible = false;

  var heldItem = new THREE.Group();
  var heldDish = new THREE.Group();
  heldItem.add(heldDish);
  heldItem.scale.set(0.9, 0.9, 0.9);
  heldItem.rotation.x = 0.55;
  heldItem.position.set(0, -0.30, -0.80);
  heldItem.visible = false;
  camera.add(heldItem);
  function setHeld(dish, stage) {
    while (heldDish.children.length) heldDish.remove(heldDish.children[0]);
    if (!dish || !window.buildDish) return;
    var g = window.buildDish(dish, stage || 'cooked');
    g.rotation.y = 0.45;
    heldDish.add(g);
  }

  /* سكينة التقطيع */
  var knife = new THREE.Group();
  var blade = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.012, 0.2), mat(0xd8dde2));
  blade.position.set(0, 0, -0.1); knife.add(blade);
  var kh = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.11), mat(0x4a3423));
  kh.position.set(0, 0, 0.05); knife.add(kh);
  knife.position.set(0.2, -0.42, -0.62);
  knife.rotation.set(-0.45, 0.22, -0.15);
  knife.visible = false;
  camera.add(knife);

  function refreshHandColors() {
    while (hands.children.length) hands.remove(hands.children[0]);
    armR = armMesh(1); armL = armMesh(-1);
    hands.add(armR); hands.add(armL);
  }

  /* ---------- اللاعب ---------- */
  var player = { x: 0, z: -3.6, yaw: Math.PI, pitch: -0.02, bob: 0, moving: false, speed: 3.5 };
  var RADIUS = 0.34;

  var input = { jx: 0, jy: 0, kx: 0, ky: 0 };

  /* جويستيك */
  var joyActive = false, joyId = null, joyCx = 0, joyCy = 0, joyR = 44;
  function joyStart(e) {
    var r = elJoy.getBoundingClientRect();
    joyCx = r.left + r.width / 2; joyCy = r.top + r.height / 2;
    joyR = r.width * 0.36;
    joyActive = true; joyId = e.pointerId;
    try { elJoy.setPointerCapture(e.pointerId); } catch (err) {}
    joyMove(e);
  }
  function joyMove(e) {
    if (!joyActive || e.pointerId !== joyId) return;
    var dx = e.clientX - joyCx, dy = e.clientY - joyCy;
    var d = Math.sqrt(dx * dx + dy * dy);
    if (d > joyR) { dx = dx / d * joyR; dy = dy / d * joyR; d = joyR; }
    elKnob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
    input.jx = dx / joyR;
    input.jy = -dy / joyR;
  }
  function joyEnd(e) {
    if (e.pointerId !== joyId) return;
    joyActive = false; joyId = null;
    input.jx = 0; input.jy = 0;
    elKnob.style.transform = 'translate(0,0)';
  }
  elJoy.addEventListener('pointerdown', function (e) { e.preventDefault(); joyStart(e); }, { passive: false });
  elJoy.addEventListener('pointermove', function (e) { e.preventDefault(); joyMove(e); }, { passive: false });
  elJoy.addEventListener('pointerup', joyEnd);
  elJoy.addEventListener('pointercancel', joyEnd);

  /* لفّ الراس بالسحب */
  var lookActive = false, lookId = null, lastX = 0, lastY = 0, dragged = 0;
  lookZone.addEventListener('pointerdown', function (e) {
    e.preventDefault();
    lookActive = true; lookId = e.pointerId; lastX = e.clientX; lastY = e.clientY; dragged = 0;
    try { lookZone.setPointerCapture(e.pointerId); } catch (err) {}
  }, { passive: false });
  lookZone.addEventListener('pointermove', function (e) {
    if (!lookActive || e.pointerId !== lookId) return;
    e.preventDefault();
    var dx = e.clientX - lastX, dy = e.clientY - lastY;
    lastX = e.clientX; lastY = e.clientY;
    dragged += Math.abs(dx) + Math.abs(dy);
    player.yaw -= dx * 0.0052 * (save.sens || 1);
    player.pitch = Math.max(-0.85, Math.min(0.7, player.pitch - dy * 0.0042));
  }, { passive: false });
  function lookEnd(e) { if (e.pointerId === lookId) { lookActive = false; lookId = null; } }
  lookZone.addEventListener('pointerup', lookEnd);
  lookZone.addEventListener('pointercancel', lookEnd);

  /* كيبورد (للتجربة على الكمبيوتر) */
  var keys = {};
  window.addEventListener('keydown', function (e) {
    keys[e.key.toLowerCase()] = true;
    if (e.key === ' ' || e.key.toLowerCase() === 'e') { e.preventDefault(); useDown(); }
  });
  window.addEventListener('keyup', function (e) {
    keys[e.key.toLowerCase()] = false;
    if (e.key === ' ' || e.key.toLowerCase() === 'e') useUp();
  });
  // ماوس للف على الكانفس
  canvas.addEventListener('mousedown', function (e) {
    lookActive = true; lookId = 'mouse'; lastX = e.clientX; lastY = e.clientY;
  });
  window.addEventListener('mousemove', function (e) {
    if (!lookActive || lookId !== 'mouse') return;
    var dx = e.clientX - lastX, dy = e.clientY - lastY;
    lastX = e.clientX; lastY = e.clientY;
    player.yaw -= dx * 0.0045 * (save.sens || 1);
    player.pitch = Math.max(-0.85, Math.min(0.7, player.pitch - dy * 0.0035 * (save.sens || 1)));
  });
  window.addEventListener('mouseup', function () { if (lookId === 'mouse') { lookActive = false; lookId = null; } });

  function useDown() {
    useHeld = true;
    if (window.MATAMNA_NET && window.MATAMNA_NET.role() === 'client') {
      window.MATAMNA_NET.sendAct('use');
      return;
    }
    var t = nearestTarget();
    if (t && t.type === 'board' && board && !board.done) { chopping = true; return; }
    doAction();
  }
  function useUp() { useHeld = false; chopping = false; }
  elUse.addEventListener('pointerdown', function (e) { e.preventDefault(); useDown(); }, { passive: false });
  elUse.addEventListener('pointerup', function (e) { e.preventDefault(); useUp(); }, { passive: false });
  elUse.addEventListener('pointercancel', useUp);
  elUse.addEventListener('pointerleave', useUp);

  // الزبون يلف حوالين اللاعب بدل ما يخش فيه (والكاميرا متتسدش)
  function steer(c, tx, tz, speed, dt) {
    var dx = tx - c.x, dz = tz - c.z;
    var d = Math.sqrt(dx * dx + dz * dz);
    if (d < 0.06) { c.stuck = 0; c.dBest = undefined; c.through = 0; return true; }
    if (c.dBest === undefined || d < c.dBest - 0.02) { c.dBest = d; c.stuck = 0; }
    else c.stuck = (c.stuck || 0) + dt;
    if (c.stuck > 0.4) c.through = 1.4;
    if (c.through > 0) c.through -= dt;
    var ux = dx / d, uz = dz / d;
    var px = c.x - player.x, pz = c.z - player.z;
    var pd = Math.sqrt(px * px + pz * pz);
    if (pd < 1.4 && !(c.through > 0)) {
      var nx = pd > 0.001 ? px / pd : 1, nz = pd > 0.001 ? pz / pd : 0;
      if (!c.side) c.side = Math.random() < 0.5 ? 1 : -1;
      var sx = -nz * c.side, sz = nx * c.side;
      if (sx * ux + sz * uz < -0.35) { c.side = -c.side; sx = -sx; sz = -sz; }
      var w = Math.min(1, (1.4 - pd) / 0.8);
      ux = ux * (1 - w) + (nx * 0.55 + sx * 1.5) * w;
      uz = uz * (1 - w) + (nz * 0.55 + sz * 1.5) * w;
      var l = Math.sqrt(ux * ux + uz * uz) || 1;
      ux /= l; uz /= l;
    } else {
      c.side = 0;
    }
    var step = Math.min(d, speed * dt);
    c.x += ux * step;
    c.z += uz * step;
    return false;
  }
  function blocked(x, z) {
    for (var ci = 0; customers && ci < customers.length; ci++) {
      var cc = customers[ci];
      if (cc.state === 'wait_order' || cc.state === 'wait_food' || cc.state === 'eat') {
        var ddx = x - cc.x, ddz = z - cc.z;
        if (ddx * ddx + ddz * ddz < 0.40) return true;
      }
    }
    if (x < ROOM.minX + RADIUS || x > ROOM.maxX - RADIUS) return true;
    if (z < ROOM.minZ + RADIUS || z > ROOM.maxZ - RADIUS) return true;
    for (var i = 0; i < colliders.length; i++) {
      var c = colliders[i];
      if (c.decor && !decor.visible) continue;
      if (x > c.minX - RADIUS && x < c.maxX + RADIUS && z > c.minZ - RADIUS && z < c.maxZ + RADIUS) return true;
    }
    return false;
  }

  function updatePlayer(dt) {
    var kx = 0, ky = 0;
    if (keys['a'] || keys['arrowleft']) kx -= 1;
    if (keys['d'] || keys['arrowright']) kx += 1;
    if (keys['w'] || keys['arrowup']) ky += 1;
    if (keys['s'] || keys['arrowdown']) ky -= 1;
    var mx = input.jx + kx, my = input.jy + ky;
    var len = Math.sqrt(mx * mx + my * my);
    if (len > 1) { mx /= len; my /= len; len = 1; }
    player.moving = len > 0.08;

    if (!isFinite(player.x) || !isFinite(player.z)) { player.x = 0; player.z = -3.6; }
    if (player.moving) {
      var sp = player.speed * (hurtT > 0 ? 0.55 : 1) * len * dt;
      var s = Math.sin(player.yaw), c = Math.cos(player.yaw);
      // forward = (-sin, -cos), right = (cos, -sin)
      var vx = (-s * my + c * mx) * sp;
      var vz = (-c * my - s * mx) * sp;
      var nx = player.x + vx, nz = player.z + vz;
      if (!blocked(nx, player.z)) player.x = nx;
      if (!blocked(player.x, nz)) player.z = nz;
      player.bob += dt * 9.5;
    } else {
      player.bob += dt * 1.6;
    }

    var bobY = player.moving ? Math.sin(player.bob) * 0.022 : Math.sin(player.bob) * 0.006;
    camera.position.set(player.x, 1.6 + bobY, player.z);
    camera.rotation.y = player.yaw;
    camera.rotation.x = player.pitch;
    camera.rotation.z = player.moving ? Math.sin(player.bob * 0.5) * 0.008 : 0;

    hands.position.y = player.moving ? Math.sin(player.bob * 2) * 0.014 : 0;
    hands.position.x = player.moving ? Math.cos(player.bob) * 0.008 : 0;
    heldItem.position.y = -0.30 + hands.position.y;
  }

  /* ---------- الأكل ---------- */
  var DISHES = [
    { id: 'burger', name: 'برجر',   color: 0x8a5a2b, price: 20, cost: 7, ing: 'meat',   ings: ['bun', 'meat', 'cheese'] },
    { id: 'pizza',  name: 'بيتزا',  color: 0xd9822b, price: 24, cost: 9, ing: 'pizza',  ings: ['dough', 'cheese', 'tomato'] },
    { id: 'soup',   name: 'شوربة',  color: 0xd9542b, price: 16, cost: 5, ing: 'meat',   ings: ['pot', 'meat'] },
    { id: 'salad',  name: 'سلطة',   color: 0x5aa469, price: 14, cost: 4, ing: 'veg',    ings: ['lettuce', 'tomato'] },
    { id: 'fries',  name: 'بطاطس',  color: 0xe0b93c, price: 12, cost: 3, ing: 'potato', ings: ['potato', 'oil'] }
  ];
  /* أيقونات المكونات اللي تطلع على تذكرة الطلب */
  var ING_ICONS = {
    bun:     '<path d="M2.2 9.2a5.8 4.6 0 0 1 11.6 0z" fill="#d9a05b"/><rect x="2.2" y="9.3" width="11.6" height="2.6" rx="1.2" fill="#c98b4a"/>',
    meat:    '<ellipse cx="8" cy="9.1" rx="6" ry="3.5" fill="#7b4426"/><ellipse cx="8" cy="8.5" rx="4.4" ry="2.2" fill="#95582f"/>',
    cheese:  '<path d="M2 11.6 13.7 5.5v6.1z" fill="#f0c04a"/><circle cx="6.3" cy="10.1" r="0.85" fill="#dfa52c"/><circle cx="9.9" cy="8.3" r="0.85" fill="#dfa52c"/>',
    dough:   '<ellipse cx="8" cy="9.2" rx="6.1" ry="3.6" fill="#e8c98f"/><ellipse cx="8" cy="8.9" rx="4.2" ry="2.2" fill="#d1495b" opacity=".8"/>',
    tomato:  '<circle cx="8" cy="9.1" r="4.7" fill="#d1495b"/><path d="M8 3.7l2.5 1.5L8 6.4 5.5 5.2z" fill="#4e9c5c"/>',
    lettuce: '<path d="M1.9 12.1c0-5.6 3.1-8.4 6.1-8.4s6.1 2.8 6.1 8.4z" fill="#5aa469"/><path d="M4.5 12.1c0-3.4 1.7-5.5 3.5-5.5s3.5 2.1 3.5 5.5z" fill="#84c98f"/>',
    potato:  '<ellipse cx="8" cy="8.7" rx="5.5" ry="3.9" fill="#c99a5b" transform="rotate(-12 8 8.7)"/><circle cx="6.1" cy="7.8" r="0.65" fill="#a87c42"/><circle cx="9.5" cy="9.6" r="0.65" fill="#a87c42"/>',
    pot:     '<rect x="1.5" y="6.1" width="13" height="1.7" rx="0.8" fill="#b6c0cb"/><rect x="2.6" y="7.4" width="10.8" height="5.4" rx="1.4" fill="#9aa5b1"/>',
    oil:     '<path d="M8 2.3c2.4 3 3.7 4.9 3.7 6.7A3.7 3.7 0 0 1 4.3 9c0-1.8 1.3-3.7 3.7-6.7z" fill="#e0b93c"/>'
  };
  function ingIcon(id) {
    var p = ING_ICONS[id];
    if (!p) return '';
    return '<svg class="ic" viewBox="0 0 16 16" aria-hidden="true">' + p + '</svg>';
  }
  /* المكونات اللي تتشرى من الكمبيوتر */
  var INGREDIENTS = [
    { id: 'meat',   name: 'لحمة',          price: 9 },
    { id: 'pizza',  name: 'عجينة وجبنة',   price: 11 },
    { id: 'veg',    name: 'خضار',          price: 6 },
    { id: 'potato', name: 'بطاطس',         price: 5 }
  ];
  var DAY_SECONDS = 600;
  /* كل يوم بيصعب شوية: زباين أسرع، صبر أقل */
  function dayGap(day) { return Math.max(3.2, 8.5 - (day - 1) * 0.75); }
  function patienceFor(day) { return Math.max(26, 54 - (day - 1) * 3.2); }
  function customersCap(day) {
    var q = QUALITY[save.quality] || QUALITY.med;
    var n = q.maxCustomers + (day >= 3 ? 1 : 0) + ((rest.upgrades && rest.upgrades.tables) ? 1 : 0);
    return Math.min(SEATS.length, n);
  }
  /* الأطباق تتفتح بالنجوم اللي جمعتها في الأيام اللي فاتت */
  var DISH_UNLOCKS = [
    { id: 'burger', stars: 0 },
    { id: 'fries',  stars: 0 },
    { id: 'pizza',  stars: 3 },
    { id: 'soup',   stars: 6 },
    { id: 'salad',  stars: 9 }
  ];
  function dishUnlocked(id) {
    for (var i = 0; i < DISH_UNLOCKS.length; i++) {
      if (DISH_UNLOCKS[i].id === id) return (rest.stars || 0) >= DISH_UNLOCKS[i].stars;
    }
    return true;
  }
  function unlockedDishes() {
    return DISHES.filter(function (d) { return dishUnlocked(d.id); });
  }
  function nextUnlock() {
    var best = null;
    for (var i = 0; i < DISH_UNLOCKS.length; i++) {
      var u = DISH_UNLOCKS[i];
      if ((rest.stars || 0) < u.stars && (!best || u.stars < best.stars)) best = u;
    }
    if (!best) return null;
    for (var j = 0; j < DISHES.length; j++) if (DISHES[j].id === best.id) return { dish: DISHES[j], stars: best.stars };
    return null;
  }
  /* الكراسي اللي الزباين يقعدوا عليها — كل كرسي قصاد ترابيزة، والزبون يستقبل اللاعب */
  // الزبون يقعد على الكرسي اللي على جنب الترابيزة (مش في وش الكاميرا)
  var SEATS = [
    { x: -3.65, z: 2.4, rot: -Math.PI / 2, path: [[0, 5.6], [-2.9, 4.2], [-3.65, 3.5]] },
    { x: 0.95,  z: 2.4, rot: -Math.PI / 2, path: [[0, 5.6], [0.95, 3.7]] },
    { x: 5.55,  z: 2.4, rot: -Math.PI / 2, path: [[0, 5.6], [2.6, 4.0], [4.1, 3.5], [5.55, 3.3]] },
    { x: -3.65, z: 4.6, rot: -Math.PI / 2, path: [[0, 5.6], [-2.6, 5.45], [-3.4, 5.1]] }
  ];
  var CUSTOMER_SHIRTS = [0x4a86c8, 0xd1495b, 0x5aa469, 0x8e6bbf, 0xe0863c, 0x3b4a5a];
  var CUSTOMER_HATS = [0x2f6f4f, 0xb0303f, 0x2b3a55, 0x6d4c9a, 0x3a3a3a];
  var CUSTOMER_NAMES = ['أحمد', 'منى', 'سعيد', 'نور', 'كريم', 'سلمى', 'حسن', 'ليلى',
    'يوسف', 'مريم', 'طارق', 'هدى', 'عمر', 'جميلة'];
  var tagsEl = $('tags');

  var customers = [];
  var tickets = [];
  var RENT = 30;
  var UPGRADES = [
    { id: 'stove', name: 'بوتاجاز أسرع', price: 60, note: 'الأكل يستوي أسرع' },
    { id: 'microwave', name: 'ميكروويف أوسع', price: 120, note: 'تطبخ طلبين في نفس الوقت' },
    { id: 'tables', name: 'ترابيزة زيادة', price: 80, note: 'ترابيزة وزبون زيادة' }
  ];
  function cookSlots() { return (rest.upgrades && rest.upgrades.microwave) ? 2 : 1; }
  function cookDuration() { return (rest.upgrades && rest.upgrades.stove) ? COOK_DUR * 0.62 : COOK_DUR; }
  var game = { mode: 'menu', day: 1, time: DAY_SECONDS, money: 0,
    sales: 0, expenses: 0, arrivals: 0, served: 0, missed: 0, burns: 0,
    ratingSum: 0, ratingCount: 0, spawnTimer: 1.2 };

  /* ---------- صوت بسيط ---------- */
  var actx = null;
  function buzz(ms) { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {} }
  function bell() { beep(1318, 0.14); setTimeout(function () { beep(988, 0.18); }, 130); }
  var noiseBuf = null, lastCrackle = 0, lastSizzle = 0;
  function noiseBurst(dur, freq, gain, q) {
    if (save.sound !== 'on') return;
    if (window.AUDIO) { window.AUDIO.noiseRaw(dur, freq, gain, q); return; }
    try {
      if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
      if (!noiseBuf) {
        var ln = Math.floor(actx.sampleRate * 0.4);
        noiseBuf = actx.createBuffer(1, ln, actx.sampleRate);
        var dd = noiseBuf.getChannelData(0);
        for (var ni = 0; ni < ln; ni++) dd[ni] = Math.random() * 2 - 1;
      }
      var src = actx.createBufferSource(); src.buffer = noiseBuf;
      var bp = actx.createBiquadFilter(); bp.type = 'bandpass';
      bp.frequency.value = freq; bp.Q.value = q || 0.9;
      var g = actx.createGain();
      g.gain.setValueAtTime(gain || 0.05, actx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0008, actx.currentTime + dur);
      src.connect(bp); bp.connect(g); g.connect(actx.destination);
      src.start(); src.stop(actx.currentTime + dur);
    } catch (e) {}
  }
  var master = null;
  function bus() {
    if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
    if (!master) {
      master = actx.createGain();
      master.gain.value = 0.85;
      var lp = actx.createBiquadFilter();
      lp.type = 'lowpass'; lp.frequency.value = 5200; lp.Q.value = 0.4;
      master.connect(lp); lp.connect(actx.destination);
    }
    return master;
  }
  function beep(freq, dur, type) {
    if (save.sound !== 'on') return;
    if (window.AUDIO) { window.AUDIO.toneRaw(freq, dur, type); return; }
    try {
      bus();
      var t0 = actx.currentTime;
      var o = actx.createOscillator(), g = actx.createGain();
      o.type = type || 'triangle'; o.frequency.value = freq;
      // طبقة تانية أوطى بأوكتاف تحت = صوت أعمق ومليان
      var o2 = actx.createOscillator(), g2 = actx.createGain();
      o2.type = 'sine'; o2.frequency.value = freq * 0.5;
      g2.gain.setValueAtTime(0.045, t0);
      g2.gain.exponentialRampToValueAtTime(0.001, t0 + dur * 1.15);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.1, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      o.connect(g); g.connect(master);
      o2.connect(g2); g2.connect(master);
      o.start(t0); o.stop(t0 + dur + 0.02);
      o2.start(t0); o2.stop(t0 + dur * 1.2);
    } catch (e) {}
  }
  // رنة الفلوس: نغمتين معدنيين قصيرين
  function coin() {
    if (save.sound !== 'on') return;
    beep(1180, 0.09, 'square');
    setTimeout(function () { beep(1560, 0.13, 'square'); }, 70);
    setTimeout(function () { beep(790, 0.16, 'sine'); }, 150);
  }

  /* ---------- الزبون ---------- */
  function makeCustomerModel(shirt, hat) {
    var g = new THREE.Group();
    var skin = mat(0xe0b48c);
    g.add(box(0.34, 0.6, 0.28, 0x3b3b46, 0, 0.3, 0));          // رجلين
    g.add(box(0.46, 0.52, 0.32, shirt, 0, 0.86, 0));            // جسم
    g.add(box(0.12, 0.44, 0.14, shirt, -0.29, 0.88, 0));        // دراع شمال
    g.add(box(0.12, 0.44, 0.14, shirt, 0.29, 0.88, 0));         // دراع يمين
    var head = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.3, 0.3), skin);
    head.position.set(0, 1.3, 0); g.add(head);
    g.add(box(0.34, 0.1, 0.32, hat, 0, 1.46, 0));               // طاقية
    var eyeMat = mat(0x2b2015);
    [-0.08, 0.08].forEach(function (x) {
      var e = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.045, 0.02), eyeMat);
      e.position.set(x, 1.32, 0.155); g.add(e);
    });
    return g;
  }

  function makeBubble() {
    var d = document.createElement('div');
    d.className = 'bub';
    var tx = document.createElement('span'); tx.className = 'tx';
    var bar = document.createElement('div'); bar.className = 'bar';
    var fill = document.createElement('i');
    bar.appendChild(fill); d.appendChild(tx); d.appendChild(bar);
    bubblesEl.appendChild(d);
    return { el: d, tx: tx, fill: fill };
  }

  var custSeq = 0;
  function spawnCustomer() {
    var free = [];
    for (var i = 0; i < Math.min(SEATS.length, tablesBuilt); i++) {
      var used = false;
      for (var j = 0; j < customers.length; j++) if (customers[j].seat === i) used = true;
      if (!used) free.push(i);
    }
    if (!free.length) return;
    var seat = free[Math.floor(Math.random() * free.length)];
    var pool = unlockedDishes(); var dish = pool[Math.floor(Math.random() * pool.length)];
    var mesh = buildCharacter({
      gender: Math.random() < 0.5 ? 'boy' : 'girl',
      outfit: OUTFITS[Math.floor(Math.random() * OUTFITS.length)].id
    });
    mesh.position.set(0, 0, 7.2);
    scene.add(mesh);
    var bl = makeBlob(0.42, 0.4); bl.position.set(0, 0.02, 7.2); scene.add(bl);
    var b = makeBubble();
    var tagEl = document.createElement('div');
    tagEl.className = 'tag';
    tagEl.textContent = CUSTOMER_NAMES[Math.floor(Math.random() * CUSTOMER_NAMES.length)];
    tagsEl.appendChild(tagEl);
    var c = {
      id: 'c' + (++custSeq), mesh: mesh, blob: bl, seat: seat, dish: dish, state: 'walk_in',
      x: 0, z: 7.2, patience: patienceFor(game.day), maxPatience: patienceFor(game.day),
      el: b.el, tx: b.tx, fill: b.fill, tagEl: tagEl, y: 0, wp: 0, path: SEATS[seat].path
    };
    customers.push(c);
    game.arrivals++;
    if (window.AUDIO) window.AUDIO.sfx('bell'); else bell();
  }

  function addServedPlate(c) {
    if (!window.buildDish) return;
    var t = TABLE_SPOTS[c.seat] || TABLE_SPOTS[0];
    var g = window.buildDish(c.dish, 'cooked');
    g.position.set(t[0] + 0.34, 0.80, t[1]);
    scene.add(g);
    c.plate = g;
  }

  function removeCustomer(c, angry) {
    scene.remove(c.mesh);
    if (c.blob) { scene.remove(c.blob); c.blob = null; }
    if (c.plate) { scene.remove(c.plate); c.plate = null; }
    if (c.el.parentNode) c.el.parentNode.removeChild(c.el);
    if (c.tagEl && c.tagEl.parentNode) c.tagEl.parentNode.removeChild(c.tagEl);
    var i = customers.indexOf(c);
    if (i >= 0) customers.splice(i, 1);
    // شيل تذكرته لو لسه موجودة
    for (var k = tickets.length - 1; k >= 0; k--) if (tickets[k].c === c) tickets.splice(k, 1);
    if (hand && hand.ticket && hand.ticket.c === c) { hand = null; refreshCarry(); }
    if (board && board.ticket && board.ticket.c === c) { board = null; showBoardItem(null); }
    for (var q = cooks.length - 1; q >= 0; q--) if (cooks[q].ticket && cooks[q].ticket.c === c) cooks.splice(q, 1);
    if (angry) { game.missed++; if (window.AUDIO) window.AUDIO.sfx('angry'); else beep(150, 0.25, 'square'); floatEmoji(c.x, 2.05, c.z, '😡'); }
  }

  /* ---------- تذاكر الطلبات ---------- */
  var ticketBars = [];
  function ticketState(t) {
    if (t.state === 'cooked') return 'جاهز';
    if (t.state === 'cooking') return 'على النار';
    if (t.state === 'board') return 'بيتقطع';
    return 'في المطبخ';
  }
  function refreshTickets() {
    var html = '';
    for (var i = 0; i < tickets.length; i++) {
      var t = tickets[i];
      var col = ('000000' + t.dish.color.toString(16)).slice(-6);
      var icons = '';
      var list = t.dish.ings || [];
      for (var m = 0; m < list.length; m++) icons += ingIcon(list[m]);
      html += '<div class="ticket"><div class="tt"><span class="dot" style="background:#' + col + '"></span>' +
        t.dish.name + ' <span class="st">' + ticketState(t) + '</span></div>' +
        (icons ? '<div class="ings">' + icons + '</div>' : '') +
        '<div class="tbar"><i style="width:100%"></i></div></div>';
    }
    elTickets.innerHTML = html;
    ticketBars = [];
    var els = elTickets.getElementsByTagName('i');
    for (var k = 0; k < els.length; k++) ticketBars.push(els[k]);
    updateTicketBars();
  }
  function updateTicketBars() {
    for (var i = 0; i < tickets.length; i++) {
      var b = ticketBars[i], c = tickets[i].c;
      if (!b || !c) continue;
      var r = Math.max(0, Math.min(1, c.patience / c.maxPatience));
      b.style.width = (r * 100) + '%';
      b.style.background = r > 0.5 ? '#5aa469' : (r > 0.25 ? '#e0b93c' : '#d1495b');
    }
  }

  /* ---------- الإيد: مكونة واحدة بس ---------- */
  var hand = null;        // { dish, ticket, stage: raw|chopped|cooked }
  var board = null;       // { dish, ticket, chop, done }
  var chopping = false, useHeld = false;
  var boardItem = null;
  var CHOP_TIME = 1.35;

  function refreshCarry() {
    hands.visible = !!hand;
    if (hand) {
      elCarry.classList.remove('hidden');
      var lbl = hand.dish.name;
      if (hand.stage === 'raw') { var ig = ingOf(hand.dish); if (ig) lbl = ig.name; }
      if (hand.stage === 'chopped') lbl += ' — متقطع';
      if (hand.stage === 'cooked') lbl += ' — جاهز';
      elCarryName.textContent = lbl;
      heldItem.visible = true;
      if (hand.key !== hand.dish.id + '|' + hand.stage) {
        hand.key = hand.dish.id + '|' + hand.stage;
        setHeld(hand.dish, hand.stage);
      }
    } else {
      elCarry.classList.add('hidden');
      heldItem.visible = false;
    }
  }

  function showBoardItem(dish, chopped) {
    if (boardItem) { scene.remove(boardItem); boardItem = null; }
    if (!dish) return;
    var g = window.buildDish ? window.buildDish(dish, chopped ? 'chopped' : 'raw') : new THREE.Group();
    g.rotation.y = 0.6;
    g.position.set(BOARD.x, 1.0, BOARD.z);
    scene.add(g);
    boardItem = g;
  }

  var chopStage = 0;
  function updateChop(dt) {
    if (!chopping || !board || board.done) return;
    board.chop += dt / CHOP_TIME;
    var st2 = board.chop > 0.66 ? 2 : (board.chop > 0.33 ? 1 : 0);
    if (st2 !== chopStage) {
      chopStage = st2;
      showBoardItem(board.dish, st2 + 1);
      noiseBurst(0.07, 2100, 0.07, 1.4);
      beep(760, 0.03);
    }
    if (board.chop >= 1) {
      board.chop = 1; board.done = true; chopping = false;
      showBoardItem(board.dish, true);
      beep(900, 0.08);
      toast('خلص التقطيع — شيله');
      refreshTickets();
    }
  }

  /* ---------- الطبخ: حط → اقلب → شيل ---------- */
  var COOK_DUR = 2.9, READY_WINDOW = 3.2, FLIP_AT = 0.4, FLIP_END = 0.8;
  var PAN_X = [0.7, -0.7];
  var panFire = [0, 0];   // ثواني النار في كل طاسة
  var cooks = [];
  var panFood = [];
  var panFlame = [];
  for (var pi = 0; pi < 2; pi++) {
    var pf = new THREE.Group();
    pf.position.set(PAN_X[pi], 1.02, -5.0);
    pf.visible = false;
    scene.add(pf);
    panFood.push(pf);
    var fl = new THREE.Group();
    var outer = new THREE.Mesh(new THREE.ConeGeometry(0.135, 0.34, 7),
      new THREE.MeshBasicMaterial({ color: 0xff7a1e }));
    outer.position.y = 0.17; fl.add(outer);
    var inner = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.2, 6),
      new THREE.MeshBasicMaterial({ color: 0xffd54a }));
    inner.position.y = 0.10; fl.add(inner);
    var ember = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 4),
      new THREE.MeshBasicMaterial({ color: 0xffb040 }));
    ember.position.set(0.05, 0.02, 0.03); fl.add(ember);
    fl.position.set(PAN_X[pi], 1.22, -5.0);
    fl.visible = false;
    scene.add(fl);
    panFlame.push(fl);
  }

  function cookAt(slot) {
    for (var i = 0; i < cooks.length; i++) if (cooks[i].slot === slot) return cooks[i];
    return null;
  }
  function freeTicketForRaw() {
    for (var i = 0; i < tickets.length; i++) if (tickets[i].state === 'queued') return tickets[i];
    return null;
  }
  function ingOf(dish) {
    for (var i = 0; i < INGREDIENTS.length; i++) if (INGREDIENTS[i].id === dish.ing) return INGREDIENTS[i];
    return null;
  }
  function stockOf(ing) { return (rest.stock && rest.stock[ing]) || 0; }
  function totalStock() {
    var n = 0;
    for (var i = 0; i < INGREDIENTS.length; i++) n += stockOf(INGREDIENTS[i].id);
    return n;
  }

  function startCook(slot) {
    if (panFire[slot] > 0) { toast('الطاسة فيها نار — طفّيها الأول'); return; }
    if (cookAt(slot) || !hand || hand.stage !== 'chopped') return;
    var t = hand.ticket;
    if (t) t.state = 'cooking';
    cooks.push({ slot: slot, dish: hand.dish, ticket: t, t: 0, flipped: false, ready: false, burn: 0 });
    hand = null;
    panFood[slot].visible = true;
    while (panFood[slot].children.length) panFood[slot].remove(panFood[slot].children[0]);
    if (window.buildDish) panFood[slot].add(window.buildDish(hand ? hand.dish : (t ? t.dish : null), 'cooked', { plate: false }));
    panFood[slot].scale.set(1.2, 1.2, 1.2);
    beep(420, 0.08);
    refreshCarry(); refreshTickets();
  }

  var stains = [], stainMat = null, stainGeo = null;
  var floorFires = [];
  var hurtT = 0;
  function spawnFloorFire(x, z) {
    if (floorFires.length >= 3) return;
    var g = new THREE.Group();
    g.position.set(x, 0.02, z);
    function cone(r, h, col, px, py, pz) {
      var m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), new THREE.MeshBasicMaterial({ color: col }));
      m.position.set(px || 0, py || 0, pz || 0);
      g.add(m);
      return m;
    }
    cone(0.17, 0.44, 0xff7a1e, 0, 0.22, 0);
    cone(0.1, 0.28, 0xffd54a, 0, 0.14, 0);
    cone(0.13, 0.32, 0xff9a3a, 0.13, 0.16, 0.07);
    var gl = new THREE.Mesh(new THREE.CircleGeometry(0.36, 12),
      new THREE.MeshBasicMaterial({ color: 0xffb050, transparent: true, opacity: 0.32 }));
    gl.rotation.x = -Math.PI / 2; gl.position.y = 0.004; g.add(gl);
    scene.add(g);
    floorFires.push({ x: x, z: z, t: 7, mesh: g });
    beep(180, 0.2, 'sawtooth'); buzz(60);
  }
  function clearFloorFire(f) {
    scene.remove(f.mesh);
    var i = floorFires.indexOf(f);
    if (i >= 0) floorFires.splice(i, 1);
  }
  function clearFloorFires() {
    for (var i = floorFires.length - 1; i >= 0; i--) scene.remove(floorFires[i].mesh);
    floorFires.length = 0;
  }
  function hurtPlayer() {
    if (hurtT > 0) return;
    hurtT = 2.2;
    buzz(70); beep(110, 0.22, 'sawtooth');
    toast('النار حرقتك! ابعد عنها');
    var fl = document.getElementById('hurtFlash');
    if (fl) { fl.classList.add('on'); setTimeout(function () { fl.classList.remove('on'); }, 280); }
  }
  function updateFloorFires(dt) {
    if (hurtT > 0) hurtT -= dt;
    for (var i = floorFires.length - 1; i >= 0; i--) {
      var f = floorFires[i];
      f.t -= dt;
      var kk = 1 + Math.sin(performance.now() * 0.012 + i * 2) * 0.1;
      f.mesh.scale.set(kk, 1 + Math.sin(performance.now() * 0.02 + i) * 0.18, kk);
      if (f.t <= 0) {
        addStain(f.x, f.z);
        game.money = Math.max(0, game.money - 10);
        toast('النار على الأرض كلت ١٠ جنيه');
        beep(140, 0.3, 'sawtooth');
        var sx = f.x + (Math.random() - 0.5) * 1.8, sz = f.z + (Math.random() - 0.5) * 1.4;
        clearFloorFire(f);
        spawnFloorFire(sx, sz);
        continue;
      }
      var d = Math.sqrt((player.x - f.x) * (player.x - f.x) + (player.z - f.z) * (player.z - f.z));
      if (d < 0.62) hurtPlayer();
    }
  }
  function addStain(x, z) {
    if (stains.length >= 6) return;
    if (!stainGeo) stainGeo = new THREE.CircleGeometry(0.3, 10);
    if (!stainMat) stainMat = new THREE.MeshLambertMaterial({ color: 0x4a2f1c, transparent: true, opacity: 0.7 });
    var m = new THREE.Mesh(stainGeo, stainMat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.019, z);
    scene.add(m);
    stains.push({ mesh: m, x: x, z: z });
  }
  function clearStain(st) {
    scene.remove(st.mesh);
    var i = stains.indexOf(st);
    if (i >= 0) stains.splice(i, 1);
  }
  function clearStains() {
    for (var i = stains.length - 1; i >= 0; i--) scene.remove(stains[i].mesh);
    stains.length = 0;
  }
  function burnCook(c) {
    panFood[c.slot].visible = false;
    if (panFlame[c.slot]) panFlame[c.slot].visible = false;
    game.burns++;
    buzz(80);
    beep(180, 0.3, 'sawtooth');
    addStain(PAN_X[c.slot] + (Math.random() - 0.5) * 0.6, -3.75 + Math.random() * 0.5);
    panFire[c.slot] = 5;
    toast(c.flipped ? 'احترق وولّع! طفّي النار بسرعة' : 'احترق وولّع! كنت لازم تقلبه');
  }

  function updateCook(dt) {
    for (var i = cooks.length - 1; i >= 0; i--) {
      var c = cooks[i];
      var dur = cookDuration();
      if (!c.ready) {
        c.t += dt;
        var p = c.t / dur;
        if (!c.flipped && p >= FLIP_END) { burnCook(c); cooks.splice(i, 1); continue; }
        if (p >= 1) { c.ready = true; c.t = dur; beep(880, 0.12); }
        var sc = 1.15 + 0.4 * Math.min(1, p);
        panFood[c.slot].scale.set(sc, sc, sc);
      } else {
        c.burn += dt;
        if (!c.warned && c.burn > READY_WINDOW * 0.55) {
          c.warned = true;
          beep(1040, 0.07); setTimeout(function () { beep(1040, 0.07); }, 130);
          buzz(40); toast('هيحترق! شيله بسرعة');
        }
        if (c.burn >= READY_WINDOW) { burnCook(c); cooks.splice(i, 1); continue; }
      }
    }
    for (var f = 0; f < panFlame.length; f++) {
      var cc = cookAt(f);
      var on = !!(cc && cc.ready && cc.burn > 1.2) || panFire[f] > 0;
      panFlame[f].visible = on;
      if (on) {
        var big = panFire[f] > 0 ? 1.9 : 1;
        var k2 = big * (1 + Math.sin(performance.now() * 0.02) * 0.18);
        panFlame[f].scale.set(k2, big * (1 + Math.sin(performance.now() * 0.03) * 0.3), k2);
      }
    }
    for (var pf = 0; pf < panFire.length; pf++) {
      if (panFire[pf] <= 0) continue;
      panFire[pf] -= dt;
      if (panFire[pf] > 0) continue;
      panFire[pf] = 0;
      var other = -1;
      for (var q = 0; q < panFire.length; q++) if (q !== pf && panFire[q] <= 0) other = q;
      addStain(PAN_X[pf] + (Math.random() - 0.5) * 0.7, -3.7 + Math.random() * 0.5);
      if (other >= 0 && cookAt(other)) {
        panFire[other] = 5;
        toast('النار انتشرت للطاسة التانية!');
        beep(160, 0.3, 'sawtooth'); buzz(120);
      } else if (other >= 0) {
        panFire[other] = 5;
        toast('النار انتشرت!');
        beep(160, 0.3, 'sawtooth'); buzz(120);
      } else {
        game.money = Math.max(0, game.money - 15);
        toast('النار كلت ١٥ جنيه');
        beep(140, 0.35, 'sawtooth');
      }
      spawnFloorFire(PAN_X[pf] + (Math.random() - 0.5) * 0.5, -3.95);
    }
    stoveGlow.visible = cooks.length > 0 && Math.sin(performance.now() * 0.02) > -0.3;
    updateSmoke(dt);
  }

  function takeFromPan(slot) {
    var c = cookAt(slot);
    if (!c || !c.ready) return;
    var t = c.ticket;
    if (t) t.state = 'cooked';
    hand = { dish: c.dish, ticket: t, stage: 'cooked' };
    cooks.splice(cooks.indexOf(c), 1);
    panFood[slot].visible = false;
    if (panFlame[slot]) panFlame[slot].visible = false;
    refreshCarry(); refreshTickets();
    beep(700, 0.1);
  }

  /* ---------- دخان لما الأكل يقرّب يحترق ---------- */
  var smoke = [];
  for (var si = 0; si < 8; si++) {
    var sp = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 5),
      new THREE.MeshBasicMaterial({ color: 0x9a9a9a, transparent: true, opacity: 0 }));
    sp.visible = false;
    scene.add(sp);
    smoke.push({ m: sp, life: 0, slot: 0 });
  }
  var smokeTimer = 0;
  function updateSmoke(dt) {
    var burning = -1;
    for (var i = 0; i < cooks.length; i++) {
      var c = cooks[i];
      if (c.ready && c.burn > 0.6) burning = c.slot;
    }
    smokeTimer -= dt;
    if (burning >= 0 && smokeTimer <= 0) {
      smokeTimer = 0.22;
      for (var k = 0; k < smoke.length; k++) {
        if (smoke[k].life <= 0) {
          smoke[k].life = 1.1;
          smoke[k].slot = burning;
          smoke[k].m.position.set(PAN_X[burning] + (Math.random() - 0.5) * 0.12, 1.3, -5.0);
          smoke[k].m.visible = true;
          beep(220, 0.09, 'sawtooth');
          break;
        }
      }
    }
    for (var j = 0; j < smoke.length; j++) {
      var s2 = smoke[j];
      if (s2.life <= 0) continue;
      s2.life -= dt;
      s2.m.position.y += dt * 0.55;
      var op = Math.max(0, s2.life / 1.1) * 0.55;
      s2.m.material.opacity = op;
      s2.m.scale.setScalar(1 + (1.1 - s2.life) * 0.7);
      if (s2.life <= 0) s2.m.visible = false;
    }
  }

  /* ---------- أقرب حاجة صالحة للإيد ---------- */
  function dist2(x, z) { return Math.sqrt(Math.pow(player.x - x, 2) + Math.pow(player.z - z, 2)); }

  function nearestTarget() {
    var best = null, bestD = 1e9;
    function consider(t, x, z, r) {
      var d = dist2(x, z);
      if (d < r && d < bestD) { best = t; bestD = d; }
    }
    consider({ type: 'stove', slot: stoveSlot() }, 0, -4.6, 1.9);
    consider({ type: 'board' }, BOARD.x, BOARD.z, 1.9);
    consider({ type: 'fridge' }, 5.0, -4.6, 1.9);
    consider({ type: 'computer' }, COMPUTER.x, COMPUTER.z, 1.8);
    for (var i = 0; i < customers.length; i++) {
      var c = customers[i];
      if (c.state !== 'wait_order' && c.state !== 'wait_food') continue;
      consider({ type: 'customer', c: c }, c.x, c.z, 2.4);
    }
    for (var ffi = 0; ffi < floorFires.length; ffi++) {
      consider({ type: 'floorfire', f: floorFires[ffi] }, floorFires[ffi].x, floorFires[ffi].z, 1.7);
    }
    for (var si = 0; si < stains.length; si++) {
      consider({ type: 'stain', s: stains[si] }, stains[si].x, stains[si].z, 1.35);
    }
    return best;
  }

  function stoveSlot() {
    var n = cookSlots(), best = 0, bd = 1e9;
    for (var i = 0; i < n; i++) {
      var d = Math.abs(player.x - PAN_X[i]);
      if (d < bd) { bd = d; best = i; }
    }
    return best;
  }

  function promptFor(t) {
    if (!t) return '';
    if (t.type === 'stain') return 'بقعة على الأرض — دوس استخدم تنضفها';
    if (t.type === 'floorfire') return 'نار على الأرض! دوس استخدم تطفّيها';
    if (t.type === 'computer') return 'دوس استخدم تفتح الكمبيوتر';
    if (t.type === 'fridge') {
      if (hand) return 'إيدك مليانة — خلّص اللي في إيدك';
      var ft = freeTicketForRaw();
      if (!ft) return 'مفيش طلبات — خد طلب من الزبون الأول';
      var ig = ingOf(ft.dish);
      if (stockOf(ft.dish.ing) <= 0) return 'مفيش ' + (ig ? ig.name : 'مكونات') + ' — اشتري من الكمبيوتر';
      return 'دوس استخدم تاخد ' + (ig ? ig.name : 'المكونة');
    }
    if (t.type === 'board') {
      if (board && !board.done) return 'دوس وفضل دايس تقطع… ' + Math.round(board.chop * 100) + '%';
      if (board && board.done) return 'دوس استخدم تشيل اللي اتقطع';
      if (hand && hand.stage === 'raw') return 'دوس استخدم تحطه على اللوح';
      if (hand) return 'اللي في إيدك مش محتاج تقطيع';
      return 'لوح التقطيع — هات مكونة من التلاجة';
    }
    if (t.type === 'stove') {
      if (panFire[t.slot] > 0) return 'النار! دوس استخدم تطفّيها';
      var ck = cookAt(t.slot);
      if (ck) {
        if (ck.ready) return 'جاهز! دوس استخدم تشيله';
        var pp = ck.t / cookDuration();
        if (!ck.flipped && pp >= FLIP_AT) return 'اقلبها! دوس استخدم';
        return 'بيستوي… ' + Math.round(pp * 100) + '%';
      }
      if (hand && hand.stage === 'chopped') return 'دوس استخدم تحط ' + hand.dish.name + ' في الطاسة';
      if (hand) return 'لازم تقطعه على اللوح الأول';
      return 'هات مكونة متقطعة الأول';
    }
    var c = t.c;
    if (c.state === 'wait_order') return 'دوس استخدم تاخد الطلب';
    if (hand && hand.stage === 'cooked') {
      if (hand.dish.id === c.dish.id) return 'دوس استخدم تقدم الأكل';
      return 'ده مش طلبه';
    }
    return 'مستني الأكل — اطبخه الأول';
  }

  function doAction() {
    if (game.mode !== 'play') return;
    var t = nearestTarget();
    if (!t) return;
    if (t.type === 'floorfire') {
      addStain(t.f.x, t.f.z); clearFloorFire(t.f);
      toast('طفيتها'); beep(420, 0.1); buzz(30); noiseBurst(0.2, 1200, 0.06);
      return;
    }
    if (t.type === 'stain') { clearStain(t.s); beep(340, 0.08); buzz(20); return; }
    if (t.type === 'computer') { openComputer(); return; }

    if (t.type === 'fridge') {
      if (hand) { toast('إيدك مليانة'); return; }
      var ft = freeTicketForRaw();
      if (!ft) { toast('مفيش طلبات'); return; }
      var ig = ingOf(ft.dish);
      var have = stockOf(ft.dish.ing);
      if (have <= 0) {
        if (totalStock() === 0 && game.money < (ig ? ig.price : 99)) {
          rest.stock[ft.dish.ing] = 1;
          toast('صاحب المطعم جابلك ' + (ig ? ig.name : 'مكونات'));
        } else {
          toast('مفيش ' + (ig ? ig.name : 'مكونات') + ' — اشتري من الكمبيوتر');
          beep(200, 0.2, 'square');
          return;
        }
      } else rest.stock[ft.dish.ing] = have - 1;
      persist();
      hand = { dish: ft.dish, ticket: ft, stage: 'raw' };
      refreshCarry(); updateHUD();
      beep(560, 0.07);
      return;
    }

    if (t.type === 'board') {
      if (board && !board.done) return;
      if (board && board.done) {
        if (hand) { toast('إيدك مليانة'); return; }
        hand = { dish: board.dish, ticket: board.ticket, stage: 'chopped' };
        board = null;
        showBoardItem(null);
        refreshCarry();
        beep(700, 0.08);
        return;
      }
      if (hand && hand.stage === 'raw') {
        board = { dish: hand.dish, ticket: hand.ticket, chop: 0, done: false };
        chopStage = 0;
        if (hand.ticket) hand.ticket.state = 'board';
        hand = null;
        showBoardItem(board.dish, false);
        refreshCarry(); refreshTickets();
        beep(420, 0.06);
        toast('دوس وفضل دايس تقطع');
      }
      return;
    }

    if (t.type === 'stove') {
      if (panFire[t.slot] > 0) {
        panFire[t.slot] = 0;
        if (panFlame[t.slot]) panFlame[t.slot].visible = false;
        addStain(PAN_X[t.slot] + (Math.random() - 0.5) * 0.5, -3.7 + Math.random() * 0.4);
        toast('طفيتها — بس سابت بقعة');
        beep(420, 0.12); buzz(30);
        return;
      }
      var ck = cookAt(t.slot);
      if (ck) {
        if (ck.ready) { takeFromPan(t.slot); return; }
        if (!ck.flipped) {
          if (ck.t / cookDuration() >= FLIP_AT) {
            ck.flipped = true; beep(620, 0.08); toast('قلبتها');
            var pm = panMeshes[t.slot];
            if (pm) pm.userData.flip = 0.45;
            floatEmoji(camera.position.x, 1.5, camera.position.z - 0.6, '🔥');
          }
          else toast('استنى شوية… لسه مش وقت القلب');
        }
        return;
      }
      if (!hand || hand.stage !== 'chopped') { toast(hand ? 'لازم تقطعه على اللوح' : 'هات مكونة من التلاجة'); return; }
      startCook(t.slot);
      return;
    }

    var c = t.c;
    if (c.state === 'wait_order') {
      var tk = { c: c, dish: c.dish, state: 'queued' };
      tickets.push(tk);
      c.state = 'wait_food';
      c.patience = patienceFor(game.day); c.maxPatience = c.patience;
      beep(560, 0.08);
      refreshTickets();
      return;
    }
    if (c.state === 'wait_food') {
      if (!hand || hand.stage !== 'cooked') return;
      if (hand.dish.id !== c.dish.id) { toast('ده مش طلبه'); return; }
      var price = c.dish.price;
      game.money += price;
      game.sales += price;
      game.served++;
      var leftRatio = Math.max(0, c.patience / c.maxPatience);
      game.ratingSum += 0.5 + 0.5 * leftRatio;
      game.ratingCount++;
      for (var i = tickets.length - 1; i >= 0; i--) if (tickets[i].c === c) tickets.splice(i, 1);
      hand = null; refreshCarry(); refreshTickets();
      addServedPlate(c);
      floatEmoji(c.x, 2.05, c.z, leftRatio > 0.6 ? '😍' : '😊');
      if (leftRatio > 0.85) setTimeout(function () { floatEmoji(c.x, 2.2, c.z, '⭐'); }, 260);
      setMood(c.mesh, false);
      var thanks = ['تسلم إيدك!', 'شكرًا يا شيف!', 'الله ينور!', 'ريحتها تجنن!', 'أخيرًا!', 'جاي تاني أكيد'];
      sayText(c.x, c.mesh.position.y + 2.95, c.z, thanks[Math.floor(Math.random() * thanks.length)]);
      c.state = 'eat';
      c.eatT = 2.4;
      c.hopT = 0.5;
      coin();
      buzz(22);
      toast('+' + price + ' جنيه');
      updateHUD();
      persistRest();
    }
  }

  /* ---------- تحديث الزباين ---------- */
  function moveTo(c, tx, tz, speed, dt) {
    var dx = tx - c.x, dz = tz - c.z;
    var d = Math.sqrt(dx * dx + dz * dz);
    if (d < 0.04) return true;
    var step = Math.min(d, speed * dt);
    c.x += dx / d * step;
    c.z += dz / d * step;
    return false;
  }

  function setMood(mesh, sad) {
    if (!mesh || !mesh.userData) return;
    var ms = mesh.userData.mouthSmile, md = mesh.userData.mouthSad;
    if (!ms || !md) return;
    if (ms.visible === !sad) return;
    ms.visible = !sad; md.visible = sad;
  }
  function updateCustomers(dt) {
    for (var i = customers.length - 1; i >= 0; i--) {
      var c = customers[i];
      var s = SEATS[c.seat];
      if (c.state === 'walk_in') {
        var tx = s.x, tz = s.z;
        if (c.wp < s.path.length) { tx = s.path[c.wp][0]; tz = s.path[c.wp][1]; }
        var arrived = steer(c, tx, tz, 1.9, dt);
        if (arrived && c.wp < s.path.length) { c.wp++; arrived = false; }
        c.mesh.position.set(c.x, 0, c.z);
        if (c.blob) c.blob.position.set(c.x, 0.02, c.z);
        c.mesh.rotation.y = Math.atan2(s.x - c.x, s.z - c.z);
        c.mesh.visible = Math.hypot(c.x - player.x, c.z - player.z) > 1.0;
        if (arrived) {
          c.x = s.x; c.z = s.z;
          c.state = 'wait_order';
          setPose(c.mesh, 'sit');
          c.mesh.position.set(s.x, -0.21, s.z);
          c.mesh.rotation.y = s.rot;
        }
      } else if (c.state === 'wait_order' || c.state === 'wait_food') {
        var pr2 = c.patience / c.maxPatience;
        setMood(c.mesh, pr2 < 0.35);
        if (pr2 < 0.55) {
          var nn = performance.now() * 0.001;
          c.mesh.rotation.y = s.rot + Math.sin(nn * 3.4) * 0.13 * (1 - pr2);
          c.mesh.position.y = -0.21 + Math.abs(Math.sin(nn * 4.2)) * 0.012 * (1 - pr2);
        } else {
          c.mesh.rotation.y = s.rot;
          c.mesh.position.y = -0.21;
        }
        c.patience -= dt;
        if (c.patience <= 0) { removeCustomer(c, true); continue; }
      } else if (c.state === 'eat') {
        c.eatT -= dt;
        if (c.hopT > 0) {
          c.hopT -= dt;
          var hk = Math.max(0, c.hopT / 0.5);
          c.mesh.position.y = -0.21 + Math.sin((1 - hk) * Math.PI) * 0.13;
        } else c.mesh.position.y = -0.21;
        if (c.eatT <= 0) {
          c.state = 'walk_out';
          c.wp = 0;
          c.outPath = SEATS[c.seat].path.slice().reverse().concat([[0, 7.6]]);
        }
      } else if (c.state === 'walk_out') {
        var ox = 0, oz = 7.6;
        if (c.wp < c.outPath.length) { ox = c.outPath[c.wp][0]; oz = c.outPath[c.wp][1]; }
        var gone = steer(c, ox, oz, 2.2, dt);
        if (gone && c.wp < c.outPath.length) { c.wp++; gone = false; }
        c.mesh.position.set(c.x, 0, c.z);
        if (c.blob) c.blob.position.set(c.x, 0.02, c.z);
        c.mesh.rotation.y = Math.atan2(ox - c.x, oz - c.z);
        c.mesh.visible = Math.hypot(c.x - player.x, c.z - player.z) > 1.0;
        if (gone) { removeCustomer(c, false); continue; }
      }
      if (c.state === 'eat' && c.mesh.userData.arms) {
        var ep = Math.sin(performance.now() * 0.004) * 0.18;
        c.mesh.userData.arms[1].rotation.x = -1.05 + ep;
        c.mesh.userData.arms[0].rotation.x = -0.5;
      }
      var walking = (c.state === 'walk_in' || c.state === 'walk_out');
      if (walking) {
        c.phase = (c.phase || 0) + dt * 8.2;
        var sw = Math.sin(c.phase);
        var ud = c.mesh.userData;
        if (ud.legs) {
          ud.legs[0].rotation.x = sw * 0.62;
          ud.legs[1].rotation.x = -sw * 0.62;
          if (ud.legs[0].userData.knee) ud.legs[0].userData.knee.rotation.x = Math.max(0, -sw) * 0.7;
          if (ud.legs[1].userData.knee) ud.legs[1].userData.knee.rotation.x = Math.max(0, sw) * 0.7;
        }
        if (ud.arms) {
          ud.arms[0].rotation.x = -sw * 0.55;
          ud.arms[1].rotation.x = sw * 0.55;
        }
        c.mesh.position.y = Math.abs(Math.sin(c.phase)) * 0.035;
      }
      updateBubble(c);
    }
  }

  var projV = new THREE.Vector3();
  var tagV = new THREE.Vector3();

  function updateNameTag(c) {
    if (!c.tagEl) return;
    var dx = c.x - player.x, dz = c.z - player.z;
    var dist = Math.sqrt(dx * dx + dz * dz);
    if (dist > 3.0) { c.tagEl.style.display = 'none'; return; }
    var seated = (c.state === 'wait_order' || c.state === 'wait_food' || c.state === 'eat');
    tagV.set(c.x, c.mesh.position.y + (seated ? 2.42 : 2.45), c.z).project(camera);
    if (tagV.z > 1) { c.tagEl.style.display = 'none'; return; }
    c.tagEl.style.display = 'block';
    var tlx = (tagV.x * 0.5 + 0.5) * window.innerWidth;
    var tly = (-tagV.y * 0.5 + 0.5) * window.innerHeight;
    tlx = Math.max(46, Math.min(window.innerWidth - 46, tlx));
    tly = Math.max(76, Math.min(window.innerHeight - 40, tly));
    c.tagEl.style.left = tlx + 'px';
    c.tagEl.style.top = tly + 'px';
    var a = Math.max(0, Math.min(1, (3.0 - dist) / 1.1));
    c.tagEl.style.opacity = a.toFixed(2);
    c.tagEl.style.fontSize = (10 + a * 4).toFixed(0) + 'px';
  }

  function updateBubble(c) {
    updateNameTag(c);
    if (!c.el) return;
    if (c.state === 'walk_in' || c.state === 'walk_out') { c.el.style.display = 'none'; return; }
    projV.set(c.x, c.mesh.position.y + 2.0, c.z);
    projV.project(camera);
    if (projV.z > 1 || projV.z < -1) { c.el.style.display = 'none'; return; }
    c.el.style.display = 'block';
    var blx = (projV.x * 0.5 + 0.5) * window.innerWidth;
    var bly = (-projV.y * 0.5 + 0.5) * window.innerHeight;
    blx = Math.max(52, Math.min(window.innerWidth - 52, blx));
    bly = Math.max(96, Math.min(window.innerHeight - 30, bly));
    c.el.style.left = blx + 'px';
    c.el.style.top = bly + 'px';
    var pct = Math.max(0, c.patience / c.maxPatience);
    var who = c.tagEl ? (c.tagEl.textContent || '') : '';
    if (c.state === 'wait_order') {
      c.tx.textContent = who ? (who + ' عايز يطلب') : 'عايز يطلب';
    } else if (c.state === 'eat') {
      c.tx.textContent = 'لذيذ! 😋';
    } else {
      c.tx.textContent = (who ? who + ': ' : '') + 'مستني ' + c.dish.name;
    }
    c.fill.style.width = (pct * 100) + '%';
    if (pct < 0.3) c.el.classList.add('late'); else c.el.classList.remove('late');
  }

  /* ---------- واجهة اللعب ---------- */
  function updateGoal() {
    var el = $('hGoal');
    if (!el) return;
    var waiting = 0, ready = 0, pending = 0, i;
    for (i = 0; i < customers.length; i++) if (customers[i].state === 'wait_order') waiting++;
    for (i = 0; i < cooks.length; i++) if (cooks[i].ready) ready++;
    for (i = 0; i < tickets.length; i++) if (tickets[i].state === 'queued') pending++;
    var g;
    var eating = false;
    for (var ei = 0; ei < customers.length; ei++) if (customers[ei].state === 'eat') { eating = true; break; }
    if (hand && hand.stage === 'cooked') g = 'قدّم الأكل للزبون';
    else if (ready) g = 'شيل الأكل من الطاسة بسرعة';
    else if (hand && hand.stage === 'raw') g = 'قطّع المكونة على اللوح';
    else if (hand && hand.stage === 'chopped') g = 'حط المكونة في الطاسة';
    else if (board && !board.done) g = 'دوس وفضل دايس عشان تقطع';
    else if (board && board.done) g = 'شيل اللي اتقطع من اللوح';
    else if (pending) {
      var ft = freeTicketForRaw();
      if (ft && stockOf(ft.dish.ing) <= 0) g = 'اشتري مكونات من الكمبيوتر';
      else g = 'هات مكونة من التلاجة';
    } else if (waiting) g = 'روح للزبون وخد الطلب';
    else if (eating) g = 'الزبون بياكل — استنى اللي بعده';
    else g = 'استنى زبون يدخل…';
    if (el.textContent !== g) el.textContent = g;
  }

  function updateHUD() {
    elMoney.textContent = game.money;
    elServed.textContent = game.served;
    var st = $('hStock');
    if (st) st.textContent = totalStock();
    var dayEl = $('hDay');
    if (dayEl) dayEl.textContent = game.day;
    var t = Math.max(0, Math.ceil(game.time));
    var m = Math.floor(t / 60), s = t % 60;
    elTime.textContent = m + ':' + (s < 10 ? '0' + s : s);
    var pt = $('pillTime');
    if (pt) pt.classList.toggle('low', game.time <= 45);
  }

  var toastEl = null, toastTimer = 0;
  function toast(msg) {
    if (!toastEl) { toastEl = document.createElement('div'); toastEl.className = 'toast'; document.body.appendChild(toastEl); }
    toastEl.textContent = msg;
    toastEl.style.display = 'block';
    toastTimer = 1.2;
  }

  /* ---------- شاشات ---------- */
  var SCREENS = ['menu', 'slotsScreen', 'customize', 'settings', 'end', 'comp', 'tutorial'];
  function showScreen(id) {
    SCREENS.forEach(function (s) { $(s).classList.toggle('hidden', s !== id); });
  }
  function hideAllScreens() { SCREENS.forEach(function (s) { $(s).classList.add('hidden'); }); }

  function clearDay() {
    customers.slice().forEach(function (c) { removeCustomer(c, false); });
    tickets.length = 0;
    hand = null; board = null; chopping = false;
    showBoardItem(null);
    cooks.length = 0;
    for (var ci = 0; ci < panFood.length; ci++) panFood[ci].visible = false;
    for (var fi = 0; fi < panFlame.length; fi++) panFlame[fi].visible = false;
    clearStains();
    clearFloorFires();
    hurtT = 0;
    panFire[0] = 0; panFire[1] = 0;
    if (stoveGlow) stoveGlow.visible = false;
    game.time = DAY_SECONDS;
    game.sales = 0; game.expenses = 0; game.arrivals = 0; game.served = 0; game.missed = 0;
    game.burns = 0; game.ratingSum = 0; game.ratingCount = 0;
    game.spawnTimer = 0.5;
    player.x = 0; player.z = -3.6; player.yaw = Math.PI; player.pitch = -0.02;
    hideAllScreens();
    hudEl.classList.remove('hidden');
    refreshTickets(); refreshCarry(); updateHUD();
  }

  function startGame() {
    if (window.AUDIO) window.AUDIO.music('play');
    game.mode = 'play';
    game.day = rest.day || 1;
    game.money = rest.money || 0;
    refreshSign();
    clearDay();
  }

  function nextDay() {
    game.mode = 'play';
    game.day += 1;
    persistRest();
    clearDay();
  }

  function endGame() {
    if (window.AUDIO) { window.AUDIO.music('menu'); window.AUDIO.sfx('dayEnd'); }
    game.mode = 'end';
    if ($('helpBtn')) $('helpBtn').classList.add('hidden');
    if (toastEl) toastEl.style.display = 'none';
    hudEl.classList.add('hidden');
    var stillInside = 0;
    customers.forEach(function (c) {
      if (c.state === 'wait_order' || c.state === 'wait_food' || c.state === 'walk_in') stillInside++;
    });
    customers.slice().forEach(function (c) { removeCustomer(c, false); });
    game.expenses += RENT + stains.length * 6;
    var net = game.sales - game.expenses;
    $('eSales').textContent = game.sales + ' جنيه';
    $('eExpenses').textContent = game.expenses + ' جنيه';
    $('eNet').textContent = net + ' جنيه';
    $('eArrivals').textContent = game.arrivals;
    $('eServed').textContent = game.served;
    $('eMissed').textContent = game.missed;
    $('eInside').textContent = stillInside;
    var stars = 0;
    if (game.ratingCount > 0) stars = (game.ratingSum / game.ratingCount) * 5 - game.burns * 0.3;
    stars = Math.max(0, Math.min(5, stars));
    $('eRating').textContent = game.ratingCount ? (Math.round(stars * 10) / 10) + ' من 5' : '—';
    var tot = game.served + game.missed + game.burns;
    var ratio = tot > 0 ? game.served / tot : 0;
    var starsN = 0;
    if (game.served >= 1) starsN = 1;
    if (game.served >= 3 && ratio >= 0.5) starsN = 2;
    if (game.served >= 5 && ratio >= 0.75) starsN = 3;
    if ($('eStars')) {
      var sh = '';
      for (var si2 = 0; si2 < 3; si2++) sh += si2 < starsN ? '<b>★</b>' : '★';
      $('eStars').innerHTML = sh;
    }
    var beforeUnlock = nextUnlock();
    rest.stars = (rest.stars || 0) + starsN;
    rest.starsDays = rest.starsDays || {};
    var prevStars = rest.starsDays[game.day] || 0;
    if (starsN > prevStars) rest.starsDays[game.day] = starsN;
    var afterUnlock = nextUnlock();
    var unlockedNow = (beforeUnlock && afterUnlock && beforeUnlock.dish.id !== afterUnlock.dish.id) || (beforeUnlock && !afterUnlock);
    if ($('eUnlock')) {
      if (beforeUnlock && afterUnlock && beforeUnlock.dish.id !== afterUnlock.dish.id) {
        $('eUnlock').textContent = 'فتحت طبق جديد: ' + beforeUnlock.dish.name + '!';
        $('eUnlock').style.display = '';
      } else if (beforeUnlock && !afterUnlock) {
        $('eUnlock').textContent = 'فتحت طبق جديد: ' + beforeUnlock.dish.name + '! (خلصت كل الأطباق)';
        $('eUnlock').style.display = '';
      } else if (beforeUnlock) {
        $('eUnlock').textContent = 'فاضل ' + (beforeUnlock.stars - rest.stars) + ' نجمة وتفتح ' + beforeUnlock.dish.name;
        $('eUnlock').style.display = '';
      } else {
        $('eUnlock').style.display = 'none';
      }
    }
    if ($('eStarsTotal')) $('eStarsTotal').textContent = '★ ' + rest.stars;
    var line = 'يوم ' + game.day + ': مطعمك لسه صغير… جرّب تاني';
    if (game.served >= 3) line = 'يوم ' + game.day + ': شغل تمام!';
    if (game.served >= 6) line = 'يوم ' + game.day + ': شيف بجد!';
    if (game.served >= 10) line = 'يوم ' + game.day + ': المطعم بيولّع النهاردة!';
    $('endLine').textContent = line;
    if ($('eMoney2')) $('eMoney2').textContent = game.money + ' جنيه';
    renderShop();
    if (net > rest.best) rest.best = net;
    persistRest();
    showScreen('end');
    beep(520, 0.15); setTimeout(function () { beep(400, 0.25); }, 160);
  }

  /* ---------- معاينة الشخصية ---------- */
  var pvCanvas = $('pvCanvas');
  var pvRenderer = new THREE.WebGLRenderer({ canvas: pvCanvas, antialias: true, alpha: true });
  pvRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  pvRenderer.setSize(pvCanvas.width, pvCanvas.height, false);
  if ('outputEncoding' in pvRenderer && THREE.sRGBEncoding) pvRenderer.outputEncoding = THREE.sRGBEncoding;
  var pvScene = new THREE.Scene();
  pvScene.background = null;
  pvRenderer.setClearColor(0xf5e9d6, 1);
  var pvCam = new THREE.PerspectiveCamera(30, pvCanvas.width / pvCanvas.height, 0.1, 20);
  pvCam.position.set(0, 1.0, 4.15);
  pvCam.lookAt(0, 0.92, 0);
  pvScene.add(new THREE.HemisphereLight(0xffffff, 0xb0a190, 1.5));
  var pvDir = new THREE.DirectionalLight(0xfff6e8, 1.15);
  pvDir.position.set(2, 5, 6); pvScene.add(pvDir);
  var pvChar = null;
  var pvTag = document.createElement('div');
  pvTag.className = 'tag';
  document.querySelector('#customize .side').appendChild(pvTag);

  function rebuildPreview() {
    if (pvChar) pvScene.remove(pvChar);
    pvChar = buildCharacter({ gender: save.gender, outfit: save.outfit, shirt: save.shirt, skin: save.skin, hat: save.hat });
    pvScene.add(pvChar);
  }
  var pvV = new THREE.Vector3();
  function renderPreview() {
    if (!pvChar) return;
    pvRenderer.render(pvScene, pvCam);
    pvV.set(0, 2.06, 0).project(pvCam);
    var w = pvCanvas.clientWidth || 126, h = pvCanvas.clientHeight || 158;
    pvTag.textContent = save.name || 'الشيف';
    pvTag.style.left = ((pvV.x * 0.5 + 0.5) * w) + 'px';
    pvTag.style.top = Math.max(2, ((-pvV.y * 0.5 + 0.5) * h) - 14) + 'px';
  }

  /* ---------- التخصيص ---------- */
  function shirtPalette() {
    var list = SHIRTS.slice();
    OUTFITS.forEach(function (o) { if (o.shirt && list.indexOf(o.shirt) < 0) list.push(o.shirt); });
    if (list.indexOf(save.shirt) < 0) list.push(save.shirt);
    return list;
  }
  function hatPalette() {
    var list = HATS.slice();
    OUTFITS.forEach(function (o) { if (o.hat && list.indexOf(o.hat) < 0) list.push(o.hat); });
    if (list.indexOf(save.hat) < 0) list.push(save.hat);
    return list;
  }

  function buildSwatches(containerId, list, key) {
    var boxEl = $(containerId);
    boxEl.innerHTML = '';
    list.forEach(function (col) {
      var b = document.createElement('button');
      b.className = 'sw' + (save[key] === col ? ' on' : '');
      b.style.background = col;
      b.type = 'button';
      b.addEventListener('click', function () {
        save[key] = col;
        persist();
        Array.prototype.forEach.call(boxEl.children, function (x) { x.classList.remove('on'); });
        b.classList.add('on');
        rebuildPreview();
        if (key !== 'skin') refreshHandColors();
        else refreshHandColors();
      });
      boxEl.appendChild(b);
    });
  }

  function buildOutfitChips() {
    var boxEl = $('outfitChips');
    boxEl.innerHTML = '';
    OUTFITS.forEach(function (o) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = o.name;
      b.className = save.outfit === o.id ? 'on' : '';
      b.addEventListener('click', function () {
        save.outfit = o.id;
        if (o.shirt) save.shirt = o.shirt;
        if (o.hat) save.hat = o.hat;
        persist();
        buildSwatches('swShirt', shirtPalette(), 'shirt');
        buildSwatches('swHat', hatPalette(), 'hat');
        buildOutfitChips();
        rebuildPreview();
        refreshHandColors();
      });
      boxEl.appendChild(b);
    });
  }

  function paintCustomize() {
    Array.prototype.forEach.call($('genderSeg').children, function (b) {
      b.classList.toggle('on', b.dataset.g === save.gender);
    });
  }

  function openCustomize() {
    $('custName').value = save.name || '';
    if ($('shopInput')) $('shopInput').value = save.shopName || '';
    paintCustomize();
    buildSwatches('swShirt', shirtPalette(), 'shirt');
    buildSwatches('swSkin', SKINS, 'skin');
    buildSwatches('swHat', hatPalette(), 'hat');
    buildOutfitChips();
    rebuildPreview();
    showScreen('customize');
    renderPreview();
  }

  /* ---------- الجرافيك ---------- */
  var QUALITY = {
    low: { dpr: 1, shadows: false, shadowSize: 256, soft: false, decor: false, hi: false, maxCustomers: 1, lamp: false,
      rug: false, smoke: 3,
      note: 'أخف حاجة: دقة أقل، من غير ظلال ولا نباتات ولا لمبات ولا سجادة، ودخان أقل، وزبون واحد' },
    med: { dpr: 1.35, shadows: true, shadowSize: 512, soft: false, decor: true, hi: true, maxCustomers: 2, lamp: true, rug: true, smoke: 8,
      note: 'متوسط: الديكور والتفاصيل كلها وزبونين وظلال خفيفة' },
    high: { dpr: 2, shadows: true, shadowSize: 1024, soft: true, decor: true, hi: true, maxCustomers: 3, lamp: true, rug: true, smoke: 12,
      note: 'عالي: ظلال ناعمة + دقة أعلى + تفاصيل زيادة + ٣ زباين' }
  };
  var maxCustomers = 2;

  function applyQuality() {
    var q = QUALITY[save.quality] || QUALITY.med;
    var dpr = Math.min(window.devicePixelRatio || 1, q.dpr);
    renderer.setPixelRatio(dpr);
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    renderer.shadowMap.enabled = q.shadows;
    renderer.shadowMap.type = q.soft ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
    dir.castShadow = q.shadows;
    dir.shadow.bias = -0.0015;
    dir.shadow.normalBias = 0.02;
    if (q.shadows) {
      var ss = q.shadowSize || 512;
      dir.shadow.mapSize.width = ss;
      dir.shadow.mapSize.height = ss;
      dir.shadow.camera.left = -9; dir.shadow.camera.right = 9;
      dir.shadow.camera.top = 9; dir.shadow.camera.bottom = -9;
      dir.shadow.camera.near = 1; dir.shadow.camera.far = 30;
      dir.shadow.camera.updateProjectionMatrix();
    }
    decor.visible = q.decor;
    decorHi.visible = q.hi;
    if (rugMesh) rugMesh.visible = (q.rug !== false);
    if (typeof smoke !== 'undefined' && smoke) {
      for (var sk = 0; sk < smoke.length; sk++) {
        if (sk >= (q.smoke || 8)) { smoke[sk].life = 0; smoke[sk].m.visible = false; }
      }
    }
    lamp.visible = q.lamp;
    maxCustomers = customersCap(game.day);
    scene.traverse(function (o) {
      if (o.isMesh) {
        o.castShadow = q.shadows && !o.userData.noShadow;
        o.receiveShadow = q.shadows;
        if (o.material) o.material.needsUpdate = true;
      }
    });
    var note = $('qualityNote');
    if (note) note.textContent = q.note;
  }

  function paintSettings() {
    Array.prototype.forEach.call($('qualitySeg').children, function (b) {
      b.classList.toggle('on', b.dataset.q === save.quality);
    });
    Array.prototype.forEach.call($('soundSeg').children, function (b) {
      b.classList.toggle('on', b.dataset.s === save.sound);
    });
    var q = QUALITY[save.quality] || QUALITY.med;
    $('qualityNote').textContent = q.note;
  }

  /* ---------- تطوير المطعم والمكونات ---------- */
  function upgradeButton(u) {
    var owned = !!(rest.upgrades && rest.upgrades[u.id]);
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn' + (owned ? ' ghost' : '');
    b.style.marginTop = '4px';
    b.style.fontSize = '13px';
    b.style.padding = '7px';
    if (owned) b.textContent = u.name + ' — اشتريته';
    else b.textContent = u.name + ' — ' + u.price + ' جنيه';
    b.disabled = owned || game.money < u.price;
    if (b.disabled && !owned) b.style.opacity = '.55';
    b.addEventListener('click', function () {
      if (owned || game.money < u.price) return;
      game.money -= u.price;
      game.expenses += u.price;
      rest.upgrades[u.id] = 1;
      persistRest();
      if (u.id === 'microwave') addMicrowave();
      if (u.id === 'tables') addTable(3);
      applyQuality();
      renderShop(); paintComputer(); updateHUD();
      beep(820, 0.1);
    });
    return b;
  }

  function renderShop() {
    var box = $('shop');
    if (!box) return;
    box.innerHTML = '';
    UPGRADES.forEach(function (u) { box.appendChild(upgradeButton(u)); });
  }

  /* ---------- كمبيوتر المطبخ ---------- */
  function paintComputer() {
    if (!$('compIng')) return;
    $('compMoney').textContent = 'معاك ' + game.money + ' جنيه';
    var ing = $('compIng');
    ing.innerHTML = '';
    INGREDIENTS.forEach(function (g) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'btn';
      b.disabled = game.money < g.price;
      if (b.disabled) b.style.opacity = '.55';
      var t = document.createElement('span');
      t.textContent = g.name + ' — ' + g.price + ' جنيه';
      var q = document.createElement('span');
      q.className = 'qty';
      q.textContent = 'عندك ' + stockOf(g.id);
      b.appendChild(t); b.appendChild(q);
      b.addEventListener('click', function () {
        if (game.money < g.price) return;
        game.money -= g.price;
        game.expenses += g.price;
        rest.stock[g.id] = stockOf(g.id) + 1;
        persistRest();
        paintComputer(); updateHUD();
        beep(760, 0.07);
      });
      ing.appendChild(b);
    });
    var eq = $('compEq');
    eq.innerHTML = '';
    UPGRADES.forEach(function (u) { eq.appendChild(upgradeButton(u)); });
  }

  function openComputer() {
    if (game.mode !== 'play') return;
    game.mode = 'comp';
    paintComputer();
    hudEl.classList.add('hidden');
    showScreen('comp');
    beep(680, 0.08);
  }
  function closeComputer() {
    hideAllScreens();
    hudEl.classList.remove('hidden');
    game.mode = 'play';
  }

  /* ---------- خانات الحفظ ---------- */
  /* ---------- شاشة اختيار المطعم/الحفظ ---------- */
  function renderSlotList() {
    var box = $('slotList');
    if (!box) return;
    box.innerHTML = '';
    for (var i = 0; i < SLOT_COUNT; i++) {
      (function (i) {
        var sl = slots[i];
        var row = document.createElement('div');
        row.className = 'slotRow' + (sl ? ' filled' : '');
        var info = document.createElement('div');
        info.className = 'info';
        var b = document.createElement('b');
        b.textContent = 'خانة ' + (i + 1) + (sl && sl.shopName ? ' — ' + sl.shopName : '');
        var sp = document.createElement('span');
        if (sl) {
          function chip(txt) {
            var e = document.createElement('i');
            e.className = 'chip';
            e.setAttribute('dir', 'rtl');
            e.textContent = txt;
            return e;
          }
          sp.appendChild(chip('اليوم ' + (sl.day || 1)));
          sp.appendChild(chip((sl.money || 0) + ' جنيه'));
          sp.appendChild(chip('★ ' + (sl.stars || 0)));
        } else {
          sp.textContent = 'فاضية — ابدأ من الأول';
        }
        info.appendChild(b); info.appendChild(sp);
        var acts = document.createElement('div');
        acts.className = 'acts';
        var go = document.createElement('button');
        go.type = 'button';
        go.className = 'go' + (sl ? '' : ' new');
        go.textContent = sl ? 'كمّل' : 'ابدأ جديد';
        go.addEventListener('click', function () {
          loadSlot(i);
          renderSlots();
          renderSlotList();
          $('nameInput').value = save.name || '';
          if ($('shopInput')) $('shopInput').value = save.shopName || '';
          paintCustomize();
          paintShopField();
          if (!tutDone()) { openTutorial('menu'); return; }
          startFromMenu();
        });
        acts.appendChild(go);
        if (sl) {
          var del = document.createElement('button');
          del.type = 'button';
          del.className = 'del';
          del.textContent = 'امسح المطعم';
          del.addEventListener('click', function () {
            if (!window.confirm('هتمسح «' + (sl.shopName || ('مطعم ' + (i + 1))) + '» — الفلوس والنجوم والتطويرات كلها. متأكد؟')) return;
            try { localStorage.removeItem(slotKey(i)); } catch (e) {}
            slots[i] = null;
            if (activeSlot === i) loadSlot(i);
            renderSlots();
            renderSlotList();
          });
          acts.appendChild(del);
        }
        row.appendChild(info); row.appendChild(acts);
        box.appendChild(row);
      })(i);
    }
  }

  function renderSlots() {
    var box = $('slots');
    if (!box) return;
    box.innerHTML = '';
    for (var i = 0; i < SLOT_COUNT; i++) {
      (function (i) {
        var sl = slots[i];
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'slot' + (i === activeSlot ? ' on' : '');
        var t = document.createElement('b');
        var sp = document.createElement('span');
        if (sl) {
          t.textContent = sl.shopName || ('مطعم ' + (i + 1));
          sp.textContent = 'يوم ' + (sl.day || 1) + ' • ' + (sl.money || 0) + ' جنيه • ★ ' + (sl.stars || 0);
        } else {
          t.textContent = 'خانة ' + (i + 1);
          sp.textContent = 'فاضية — ابدأ';
        }
        b.appendChild(t); b.appendChild(sp);
        b.addEventListener('click', function () {
          persist();
          loadSlot(i);
          renderSlots();
          $('nameInput').value = save.name || '';
          if ($('shopInput')) $('shopInput').value = save.shopName || '';
          paintCustomize();
        });
        box.appendChild(b);
      })(i);
    }
  }

  /* ---------- ربط الأزرار ---------- */
  $('nameInput').value = save.name || '';
  var tutFrom = 'menu';
  function openTutorial(from) {
    tutFrom = from || 'menu';
    if ($('helpBtn')) $('helpBtn').classList.add('hidden');
    showScreen('tutorial');
  }
  var tutBtn = $('tutStart');
  if (tutBtn) tutBtn.addEventListener('click', function () {
    setTutDone();
    if (tutFrom === 'play') {
      hideAllScreens();
      hudEl.classList.remove('hidden');
      if ($('helpBtn')) $('helpBtn').classList.remove('hidden');
    } else {
      startFromMenu();
    }
  });
  if ($('helpBtn')) $('helpBtn').addEventListener('click', function () {
    if (game.mode === 'play') openTutorial('play');
  });

  function startFromMenu() {
    save.name = ($('nameInput').value || '').trim() || 'الشيف';
    persist();
    startGame();
    if ($('helpBtn')) $('helpBtn').classList.remove('hidden');
  }
  $('startBtn').addEventListener('click', function () {
    var v = ($('nameInput').value || '').trim();
    if (v && !shopLocked()) save.shopName = v;
    persist();
    renderSlotList();
    showScreen('slotsScreen');
  });
  /* اسم المطعم ثابت بعد ما المطعم يبدأ — التغيير محتاج مسح أو مطعم جديد */
  function shopLocked() {
    var sl = slots[activeSlot];
    if (!sl) return false;
    return (sl.day || 1) > 1 || (sl.money || 0) > 0 || (sl.stars || 0) > 0 || !!(sl.shopName);
  }
  function paintShopField() {
    var inp = $('nameInput');
    if (!inp) return;
    var locked = shopLocked();
    inp.value = save.shopName || '';
    inp.disabled = locked;
    inp.placeholder = locked ? 'اسم المطعم ثابت — امسح المطعم عشان تغيّره' : 'اكتب اسم مطعمك';
  }
  var slotsBack = $('slotsBack');
  if (slotsBack) slotsBack.addEventListener('click', function () { showScreen('menu'); });
  $('customBtn').addEventListener('click', function () {
    save.name = ($('nameInput').value || '').trim() || save.name;
    persist();
    openCustomize();
  });
  $('settingsBtn').addEventListener('click', function () { paintSettings(); showScreen('settings'); });
  $('custName').addEventListener('input', function () {
    save.name = $('custName').value.trim();
    pvTag.textContent = save.name || 'الشيف';
  });
  var custFrom = 'menu';
  $('custSave').addEventListener('click', function () {
    save.name = ($('custName').value || '').trim() || 'الشيف';
    if ($('shopInput')) save.shopName = ($('shopInput').value || '').trim() || save.shopName;
    persist();
    $('nameInput').value = save.name;
    pvTag.textContent = save.name;
    persist();
    renderSlots();
    if (custFrom === 'settings') { paintSettings(); showScreen('settings'); }
    else showScreen('menu');
    custFrom = 'menu';
  });
  $('custBack').addEventListener('click', function () {
    $('nameInput').value = save.name || '';
    if (custFrom === 'settings') { paintSettings(); showScreen('settings'); }
    else showScreen('menu');
    custFrom = 'menu';
  });
  var reCustom = $('reCustom');
  if (reCustom) reCustom.addEventListener('click', function () { custFrom = 'settings'; openCustomize(); });
  $('setBack').addEventListener('click', function () { showScreen('menu'); });
  var resetBtn = $('resetBtn');
  if (resetBtn) resetBtn.addEventListener('click', function () {
    if (window.confirm('هتمسح الخانة دي بس: الفلوس والاسم والشكل والتطويرات. متأكد؟')) resetSlot();
  });
  var resetAllBtn = $('resetAllBtn');
  if (resetAllBtn) resetAllBtn.addEventListener('click', function () {
    if (window.confirm('هتمسح التلات خانات كلهم والإعدادات. متأكد؟')) resetAll();
  });
  Array.prototype.forEach.call($('genderSeg').children, function (b) {
    b.addEventListener('click', function () {
      save.gender = b.dataset.g;
      persist();
      paintCustomize();
      rebuildPreview();
      refreshHandColors();
    });
  });
  Array.prototype.forEach.call($('qualitySeg').children, function (b) {
    b.addEventListener('click', function () {
      save.quality = b.dataset.q;
      persistSettings();
      applyQuality();
      paintSettings();
    });
  });
  Array.prototype.forEach.call($('soundSeg').children, function (b) {
    b.addEventListener('click', function () {
      save.sound = b.dataset.s;
      persistSettings();
      paintSettings();
      if (window.AUDIO) {
        window.AUDIO.setEnabled(save.sound === 'on');
        if (save.sound !== 'on') window.AUDIO.music(null);
        else window.AUDIO.music(game.mode === 'play' ? 'play' : 'menu');
      }
      if (save.sound === 'on') beep(660, 0.08);
    });
  });
  $('nextDayBtn').addEventListener('click', nextDay);
  if ($('compClose')) $('compClose').addEventListener('click', closeComputer);
  window.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && game.mode === 'comp') closeComputer();
  });
  document.addEventListener('pointerdown', function (e) {
    var t = e.target;
    while (t && t !== document.body) {
      if (t.tagName === 'BUTTON' && !t.disabled) { beep(520, 0.035); break; }
      t = t.parentNode;
    }
  }, { passive: true });
  $('menuBtn').addEventListener('click', function () { game.mode = 'menu'; if ($('helpBtn')) $('helpBtn').classList.add('hidden'); renderSlots(); paintShopField(); showScreen('menu'); });

  /* ---------- الحلقة الرئيسية ---------- */
  var clock = performance.now();
  var menuT = 0;

  /* ---------- أنيميشن ---------- */
  var chopPhase = 0, chopHit = 0;
  function updateKnife(dt) {
    var active = chopping && board && !board.done;
    knife.visible = !!active;
    if (!active) { chopPhase = 0; chopHit = 0; return; }
    chopPhase += dt * 12;
    var s2 = Math.abs(Math.sin(chopPhase));
    knife.rotation.x = -0.3 - (1 - s2) * 0.6;
    knife.position.y = -0.42 - (1 - s2) * 0.05;
    if (chopPhase - chopHit > Math.PI) {
      chopHit = chopPhase;
      beep(190 + Math.random() * 50, 0.035, 'square');
      buzz(8);
    }
  }
  function updatePans(dt) {
    for (var i = 0; i < panMeshes.length; i++) {
      var p2 = panMeshes[i];
      if (p2.userData.flip > 0) {
        p2.userData.flip -= dt;
        var k = Math.max(0, p2.userData.flip / 0.45);
        p2.rotation.x = Math.sin((1 - k) * Math.PI) * 0.9;
        if (p2.userData.flip <= 0) p2.rotation.x = 0;
      }
    }
  }
  function floatEmoji(x, y, z, txt) {
    var v = new THREE.Vector3(x, y, z).project(camera);
    if (v.z > 1) return;
    var d = document.createElement('div');
    d.className = 'emo';
    d.textContent = txt;
    d.style.left = Math.max(40, Math.min(window.innerWidth - 40, (v.x * 0.5 + 0.5) * window.innerWidth)) + 'px';
    d.style.top = Math.max(52, Math.min(window.innerHeight - 40, (-v.y * 0.5 + 0.5) * window.innerHeight)) + 'px';
    document.body.appendChild(d);
    setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 1200);
  }

  function sayText(x, y, z, txt) {
    var v = new THREE.Vector3(x, y, z).project(camera);
    if (v.z > 1) return;
    var d = document.createElement('div');
    d.className = 'say';
    d.textContent = txt;
    d.style.left = Math.max(70, Math.min(window.innerWidth - 70, (v.x * 0.5 + 0.5) * window.innerWidth)) + 'px';
    d.style.top = Math.max(64, Math.min(window.innerHeight - 60, (-v.y * 0.5 + 0.5) * window.innerHeight)) + 'px';
    document.body.appendChild(d);
    setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 1550);
  }

  function loop(now) {
    var dt = (now - clock) / 1000;
    clock = now;
    /* الموسيقى بتتظبط من هنا كل فريم — مفيش حاجة تقدر تسيبها على التراك الغلط */
    if (window.AUDIO && window.AUDIO.isUnlocked()) {
      var wantTrack = (game.mode === 'play') ? 'play' : 'menu';
      if (save.sound !== 'on' || save.musicVol <= 0) wantTrack = null;
      if (window.AUDIO.current() !== wantTrack) window.AUDIO.music(wantTrack);
    }
    if (dt > 0.06) dt = 0.06;

    if (game.mode === 'play') {
      updatePlayer(dt);
      updateCustomers(dt);
      updateCook(dt);
      updateChop(dt);
      updateKnife(dt);
      updatePans(dt);
      updateFloorFires(dt);
      if (window.MATAMNA_NET_TICK) window.MATAMNA_NET_TICK();
      var nowMs = performance.now();
      if (panFire[0] > 0 || panFire[1] > 0 || floorFires.length) {
        if (nowMs - lastCrackle > 170) { lastCrackle = nowMs; noiseBurst(0.13, 800 + Math.random() * 900, 0.05, 0.7); }
      }
      if (cooks.length && nowMs - lastSizzle > 300) { lastSizzle = nowMs; noiseBurst(0.2, 2700, 0.022, 1.2); }
      updateTicketBars();

      game.time -= dt;
      if (game.time <= 0) { game.time = 0; updateHUD(); endGame(); }
      else {
        game.spawnTimer -= dt;
        if (game.spawnTimer <= 0) {
          if (customers.length < maxCustomers) spawnCustomer();
          game.spawnTimer = dayGap(game.day) + Math.random() * 2.5;
        }
        var tgt = nearestTarget();
        var p = promptFor(tgt);
        var goalTxt = ($('hGoal') && $('hGoal').textContent) || '';
        if (p && p !== goalTxt) { elPrompt.textContent = p; elPrompt.classList.remove('hidden'); }
        else elPrompt.classList.add('hidden');
        updateGoal();
        var cw = $('cookWrap');
        if (cw) {
          if (cooks.length) {
            var c0 = cooks[0];
            var pr = Math.min(1, c0.t / cookDuration());
            cw.classList.remove('hidden');
            var fe = $('cookFill');
            fe.style.width = (pr * 100) + '%';
            fe.className = (!c0.flipped && !c0.ready && pr >= FLIP_AT) ? 'flip' : '';
          } else cw.classList.add('hidden');
        }
        updateHUD();
      }
      if (toastTimer > 0) {
        toastTimer -= dt;
        if (toastTimer <= 0 && toastEl) toastEl.style.display = 'none';
      }
    } else if (game.mode === 'menu' || game.mode === 'end') {
      menuT += dt;
      camera.position.set(0.4, 1.72, 4.7);
      camera.rotation.y = Math.sin(menuT * 0.22) * 0.18;
      camera.rotation.x = -0.04;
      camera.rotation.z = 0;
      hands.position.set(0, 0, 0);
      if (pvChar && !$('customize').classList.contains('hidden')) {
        pvChar.rotation.y = Math.sin(menuT * 1.1) * 0.5;
        renderPreview();
      }
    }

    renderer.render(scene, camera);
    /* ---------- الصوت: فتح المحرك بأول لمسة + الموسيقى + السلايدرات ---------- */
  if (window.AUDIO) {
    window.AUDIO.setMusicVol(save.musicVol);
    window.AUDIO.setSfxVol(save.sfxVol);
    window.AUDIO.setEnabled(save.sound === 'on');
    window.AUDIO.music('menu');
    var unlockOnce = function () {
      window.AUDIO.unlock();
      document.removeEventListener('pointerdown', unlockOnce);
    };
    document.addEventListener('pointerdown', unlockOnce);
    var mv = $('musicVol'), sv = $('sfxVol');
    if (mv) {
      mv.value = Math.round(save.musicVol * 100);
      mv.addEventListener('input', function () {
        save.musicVol = mv.value / 100;
        window.AUDIO.setMusicVol(save.musicVol);
        if (save.musicVol > 0 && !window.AUDIO.current()) window.AUDIO.music(game.mode === 'play' ? 'play' : 'menu');
        persistSettings();
      });
    }
    var sn = $('sensVol');
    if (sn) {
      sn.value = Math.round((save.sens || 1) * 100);
      sn.addEventListener('input', function () {
        save.sens = sn.value / 100;
        persistSettings();
      });
    }
    if (sv) {
      sv.value = Math.round(save.sfxVol * 100);
      sv.addEventListener('input', function () {
        save.sfxVol = sv.value / 100;
        window.AUDIO.setSfxVol(save.sfxVol);
        persistSettings();
      });
    }
  }
  requestAnimationFrame(loop);
  }

  applyQuality();
  paintSettings();
  loadStep(0.85, 'بنجهّز القائمة…');
  renderSlots();
  paintShopField();
  renderSlotList();
  $('nameInput').value = save.name || '';
  refreshHandColors();
  requestAnimationFrame(loop);
  requestAnimationFrame(function () { loadDone(); });
  if (window.MATAMNA_NET) {
    window.MATAMNA_NET.bind({
      getWorld: function () {
        return {
          day: game.day, time: game.time, money: game.money, sales: game.sales,
          served: game.served, missed: game.missed, burns: game.burns,
          customers: customers, tickets: tickets,
          pans: cooks.map(function (c) {
            return { slot: c.slot, dish: c.dish, t: c.t, flipped: c.flipped, ready: c.ready, burn: c.burn, fire: panFire[c.slot] || 0 };
          }),
          floorFires: floorFires, stains: stains
        };
      },
      applyWorld: applyNetWorld
    });
    /* أفعال اللاعب التاني: المضيف ينفّذها من مكانه هو */
    window.MATAMNA_NET.onRemoteAction = function (id, type, data) {
      var rp = window.MATAMNA_NET.remotes()[id];
      if (!rp) return;
      var sx = player.x, sz = player.z, sy = player.yaw;
      player.x = rp.x; player.z = rp.z; player.yaw = rp.yaw;
      try { if (type === 'chop') { chopping = !!data; } else doAction(); }
      finally { player.x = sx; player.z = sz; player.yaw = sy; }
    };
    window.MATAMNA_NET.setLocalPlayer('local', {
      x: player.x, z: player.z, yaw: player.yaw,
      name: save.name || 'الشيف', color: save.shirt, carrying: null
    });
  }
  window.MATAMNA_NET_TICK = function () {
    if (!window.MATAMNA_NET) return;
    var lp = window.MATAMNA_NET.players.local;
    if (!lp) return;
    lp.x = Math.round(player.x * 100) / 100;
    lp.z = Math.round(player.z * 100) / 100;
    lp.yaw = Math.round(player.yaw * 100) / 100;
    lp.carrying = hand ? (hand.dish.id + '|' + hand.stage) : null;
    if (window.MATAMNA_NET.role() === 'host') {
      var r2 = window.MATAMNA_NET.remotes();
      applyRemotePlayers({ guest: r2.p2 || null });
    }
  };

  /* ---------- اللعب الجماعي: رسم اللاعب التاني + تطبيق لقطة المضيف ---------- */
  var remoteChefs = {};   // id -> mesh
  function makeRemoteChef(id, info) {
    var mesh = buildCharacter({ gender: 'boy', outfit: (window.OUTFITS && window.OUTFITS[0]) ? window.OUTFITS[0].id : 'chef' });
    mesh.position.set(info.x || 0, 0, info.z || 0);
    scene.add(mesh);
    remoteChefs[id] = mesh;
    return mesh;
  }
  function applyRemotePlayers(map) {
    if (!map) return;
    for (var id in map) {
      var p = map[id];
      if (!p || p.x === undefined) {
        if (remoteChefs[id]) { scene.remove(remoteChefs[id]); delete remoteChefs[id]; }
        continue;
      }
      var m = remoteChefs[id] || makeRemoteChef(id, p);
      m.position.x = p.x; m.position.z = p.z;
      if (p.yaw !== undefined) m.rotation.y = p.yaw + Math.PI;
    }
  }
  function adoptCustomer(cs) {
    var dish = null;
    for (var i = 0; i < DISHES.length; i++) if (DISHES[i].id === cs.dish) dish = DISHES[i];
    if (!dish) return null;
    var mesh = buildCharacter({ gender: 'girl', outfit: OUTFITS[Math.floor(Math.random() * OUTFITS.length)].id });
    scene.add(mesh);
    var bl = makeBlob(0.42, 0.4); bl.position.set(cs.x, 0.02, cs.z); scene.add(bl);
    var b = makeBubble();
    var tagEl = document.createElement('div');
    tagEl.className = 'tag'; tagEl.textContent = 'زبون';
    tagsEl.appendChild(tagEl);
    var c = {
      id: cs.id, mesh: mesh, blob: bl, seat: cs.seat, dish: dish, state: cs.state,
      x: cs.x, z: cs.z, patience: cs.patience, maxPatience: cs.max || cs.patience || 30,
      el: b.el, tx: b.tx, fill: b.fill, tagEl: tagEl, y: 0, wp: 99, path: []
    };
    customers.push(c);
    return c;
(function () {
  'use strict';
  if (window.THREE && THREE.ColorManagement) THREE.ColorManagement.legacyMode = false;

  /* ---------- الحفظ ---------- */
  /* ٣ خانات حفظ — كل خانة مطعم/عالم لوحده */
  var SLOT_COUNT = 3;

  /* ---------- شاشة التحميل: مؤشر حقيقي على خطوات فعلية ---------- */
  var LOAD = { el: document.getElementById('loader'), bar: document.getElementById('loadBar'),
               txt: document.getElementById('loadTxt'), t0: (performance && performance.now) ? performance.now() : Date.now(),
               p: 0, hidden: false };
  function loadStep(p, label) {
    LOAD.p = p;
    if (LOAD.bar) LOAD.bar.style.width = Math.round(p * 100) + '%';
    if (label && LOAD.txt) LOAD.txt.textContent = label;
  }
  function loadDone() {
    if (LOAD.hidden) return;
    LOAD.hidden = true;
    loadStep(1, 'جاهز!');
    var now = (performance && performance.now) ? performance.now() : Date.now();
    var wait = Math.max(0, 900 - (now - LOAD.t0));
    setTimeout(function () {
      if (!LOAD.el) return;
      LOAD.el.classList.add('gone');
      setTimeout(function () { if (LOAD.el && LOAD.el.parentNode) LOAD.el.parentNode.removeChild(LOAD.el); }, 400);
    }, wait);
  }
  var ACTIVE_KEY = 'matamna_active_slot';
  var TUT_KEY = 'matamna_tut_v1';
  function tutDone() { try { return localStorage.getItem(TUT_KEY) === '1'; } catch (e) { return true; } }
  function setTutDone() { try { localStorage.setItem(TUT_KEY, '1'); } catch (e) {} }
  var SETTINGS_KEY = 'matamna_settings_v1';
  function slotKey(i) { return 'matamna_slot' + (i + 1); }

  var save = { name: '', gender: 'boy', outfit: 'chef', shirt: '#f6f3ea', skin: '#d8a87a',
    hat: '#f6f3ea', shopName: '', quality: 'med', sound: 'on', musicVol: 0.45, sfxVol: 0.85, sens: 1 };
  var rest = { money: 0, day: 1, upgrades: {}, best: 0, stock: null, stars: 0, starsDays: {} };
  function freshStock() { return { meat: 2, pizza: 2, veg: 2, potato: 2 }; }
  var slots = [null, null, null];
  var activeSlot = 0;

  function loadJSON(key) {
    try { var raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : null; } catch (e) { return null; }
  }

  function loadSlot(i) {
    activeSlot = i;
    var s = slots[i];
    if (s) {
      for (var k in save) if (s[k] !== undefined) save[k] = s[k];
      rest.money = s.money || 0; rest.day = s.day || 1;
      rest.upgrades = s.upgrades || {}; rest.best = s.best || 0;
      rest.stock = (s.stock && typeof s.stock === 'object') ? s.stock : freshStock();
      rest.stars = s.stars || 0;
      rest.starsDays = (s.starsDays && typeof s.starsDays === 'object') ? s.starsDays : {};
    } else {
      save.name = ''; save.gender = 'boy'; save.outfit = 'chef';
      save.shirt = '#f6f3ea'; save.skin = '#d8a87a'; save.hat = '#f6f3ea';
      save.shopName = 'مطعم ' + (i + 1);
      rest.money = 0; rest.day = 1; rest.upgrades = {}; rest.best = 0;
      rest.stock = freshStock();
      rest.stars = 0; rest.starsDays = {};
    }
    try { localStorage.setItem(ACTIVE_KEY, JSON.stringify(i)); } catch (e) {}
  }

  function persist() {
    slots[activeSlot] = {
      created: true, name: save.name, gender: save.gender, outfit: save.outfit,
      shirt: save.shirt, skin: save.skin, hat: save.hat, shopName: save.shopName,
      money: rest.money, day: rest.day, upgrades: rest.upgrades, best: rest.best,
      stock: rest.stock || freshStock(),
      stars: rest.stars || 0, starsDays: rest.starsDays || {}
    };
    try {
      localStorage.setItem(slotKey(activeSlot), JSON.stringify(slots[activeSlot]));
      localStorage.setItem(ACTIVE_KEY, JSON.stringify(activeSlot));
    } catch (e) {}
  }
  function persistSettings() {
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify({ quality: save.quality, sound: save.sound, musicVol: save.musicVol, sfxVol: save.sfxVol, sens: save.sens })); } catch (e) {}
  }
  function persistRest() { rest.money = game.money; rest.day = game.day; persist(); }
  function resetAll() {
    try {
      for (var i = 0; i < SLOT_COUNT; i++) localStorage.removeItem(slotKey(i));
      localStorage.removeItem(SETTINGS_KEY); localStorage.removeItem(ACTIVE_KEY);
    } catch (e) {}
    location.reload();
  }
  function resetSlot() { try { localStorage.removeItem(slotKey(activeSlot)); } catch (e) {} location.reload(); }

  (function boot() {
    for (var i = 0; i < SLOT_COUNT; i++) {
      var s = loadJSON(slotKey(i));
      slots[i] = (s && s.created) ? s : null;
    }
    var a = loadJSON(ACTIVE_KEY);
    if (typeof a === 'number' && a >= 0 && a < SLOT_COUNT) activeSlot = a;
    var st = loadJSON(SETTINGS_KEY);
    if (st) { if (st.quality) save.quality = st.quality; if (st.sound) save.sound = st.sound; if (typeof st.musicVol === 'number') save.musicVol = st.musicVol; if (typeof st.sfxVol === 'number') save.sfxVol = st.sfxVol; if (typeof st.sens === 'number') save.sens = st.sens; }
    loadSlot(activeSlot);
  })();

  var SHIRTS = ['#4a86c8', '#d1495b', '#5aa469', '#e0863c', '#8e6bbf', '#e8c15a', '#3b4a5a', '#f2f2f2'];
  var SKINS  = ['#f0c9a4', '#d8a87a', '#b98356', '#8d5a3b', '#6b4029'];
  var HATS   = ['#2f6f4f', '#b0303f', '#2b3a55', '#e0863c', '#6d4c9a', '#3a3a3a'];

  /* ---------- عناصر الصفحة ---------- */
  function $(id) { return document.getElementById(id); }
  var canvas = $('c'), hudEl = $('hud'), bubblesEl = $('bubbles');
  var elMoney = $('hMoney'), elTime = $('hTime'), elServed = $('hServed');
  var elTickets = $('tickets'), elCarry = $('carry'), elCarryName = $('carryName');
  var elPrompt = $('prompt'), elJoy = $('joy'), elKnob = $('joyKnob'), elUse = $('useBtn');
  var lookZone = $('lookZone');

  /* ---------- الرسم ---------- */
  var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: false, powerPreference: 'default' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
  if ('outputEncoding' in renderer && THREE.sRGBEncoding) renderer.outputEncoding = THREE.sRGBEncoding;
  var scene = new THREE.Scene();
  scene.background = new THREE.Color(0x2a231b);
  scene.fog = new THREE.Fog(0x2a231b, 24, 46);

  var camera = new THREE.PerspectiveCamera(70, 1, 0.06, 60);
  camera.rotation.order = 'YXZ';

  var hemi = new THREE.HemisphereLight(0xfff4e0, 0x7a6248, 0.42);
  scene.add(hemi);
  var dir = new THREE.DirectionalLight(0xfff1d4, 0.56);
  dir.position.set(5, 9, 2.6);
  scene.add(dir);
  var ambient = new THREE.AmbientLight(0xfff3e2, 0.16);
  scene.add(ambient);
  var lamp = new THREE.PointLight(0xffd9a0, 0.30, 13);
  lamp.position.set(0, 2.7, -1.5);
  scene.add(lamp);
  /* لمبات معلقة دافية */
  var pendants = [];
  function addPendant(x, z, col) {
    var g = new THREE.Group();
    var cord = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.7, 4), mat(0x2c2620));
    cord.position.y = 0.35; g.add(cord);
    var shade = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.2, 10, 1, true), mat(col || 0xd9b98d));
    shade.position.y = 0.02; shade.rotation.x = Math.PI; g.add(shade);
    var bulb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshBasicMaterial({ color: 0xfff0c0 }));
    bulb.position.y = -0.05; g.add(bulb);
    g.position.set(x, 2.42, z);
    scene.add(g);
    pendants.push(g);
    return g;
  }

  function resize() {
    var w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);
  resize();

  /* ---------- مواد وأدوات ---------- */
  var matCache = {};
  function mat(color, opts) {
    var key = color + '|' + (opts ? JSON.stringify(opts) : '');
    if (!matCache[key]) {
      var p = { color: new THREE.Color(color) };
      if (opts) for (var k in opts) p[k] = opts[k];
      matCache[key] = new THREE.MeshLambertMaterial(p);
    }
    return matCache[key];
  }
  function box(w, h, d, color, x, y, z) {
    var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color));
    m.position.set(x || 0, y || 0, z || 0);
    return m;
  }
  var colliders = [];
  function addCollider(x, z, w, d, isDecor) {
    colliders.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, decor: !!isDecor });
  }
  /* هالة ظل ناعمة تحت الأجسام */
  var blobTex = (function () {
    var cv = document.createElement('canvas'); cv.width = cv.height = 64;
    var g2 = cv.getContext('2d');
    var gr = g2.createRadialGradient(32, 32, 2, 32, 32, 31);
    gr.addColorStop(0, 'rgba(0,0,0,0.55)');
    gr.addColorStop(0.55, 'rgba(0,0,0,0.22)');
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    g2.fillStyle = gr; g2.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(cv);
  })();
  function makeBlob(r, op) {
    var m2 = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2),
      new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, opacity: op || 0.5, depthWrite: false }));
    m2.rotation.x = -Math.PI / 2;
    m2.renderOrder = 1;
    return m2;
  }

  var decor = new THREE.Group();
  var decorHi = new THREE.Group();   // تفاصيل زيادة: متوسط وعالي بس

  function floorTexture() {
    var cv = document.createElement('canvas');
    cv.width = cv.height = 64;
    var g = cv.getContext('2d');
    g.fillStyle = '#d99568'; g.fillRect(0, 0, 64, 64);
    g.fillStyle = '#c9845a'; g.fillRect(0, 0, 32, 32); g.fillRect(32, 32, 32, 32);
    g.strokeStyle = 'rgba(96,58,34,.34)'; g.lineWidth = 2;
    g.strokeRect(0, 0, 64, 64);
    var t = new THREE.CanvasTexture(cv);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(7, 6);
    if ('encoding' in t && THREE.sRGBEncoding) t.encoding = THREE.sRGBEncoding;
    return t;
  }

  /* ---------- بناء المطعم ---------- */
  var ROOM = { minX: -7, maxX: 7, minZ: -6, maxZ: 6, h: 3 };
  var stoveGlow = null;
  var panMeshes = [];

  /* ---------- الترابيزات والكراسي ---------- */
  var rugMesh = null;
  var furniture = new THREE.Group();
  var TABLE_SPOTS = [[-4.6, 2.4], [0, 2.4], [4.6, 2.4], [-4.6, 4.6]];
  var tablesBuilt = 0;
  function addTable(i) {
    var p = TABLE_SPOTS[i];
    if (!p) return;
    if (window.FURN) {
      var tb = window.FURN.table(1.2, 1.2);
      tb.position.set(p[0], 0, p[1]);
      furniture.add(tb);
      var pl = window.FURN.plate(0.15);
      pl.position.set(p[0], 0.755, p[1]);
      furniture.add(pl);
      [[-0.95, 0, Math.PI / 2], [0.95, 0, -Math.PI / 2], [0, -0.95, 0], [0, 0.95, Math.PI]].forEach(function (o) {
        var ch = window.FURN.chair();
        ch.position.set(p[0] + o[0], 0, p[1] + o[1]);
        ch.rotation.y = o[2];
        furniture.add(ch);
      });
    } else {
      furniture.add(box(1.2, 0.09, 1.2, 0x7a4a2a, p[0], 0.74, p[1]));
      furniture.add(box(0.16, 0.7, 0.16, 0x5a3a24, p[0], 0.36, p[1]));
    }
    var bl = makeBlob(0.95, 0.34); bl.position.set(p[0], 0.014, p[1]); furniture.add(bl);
    addCollider(p[0], p[1], 1.2, 1.2, false);
    tablesBuilt = i + 1;
  }
  scene.add(furniture);

  /* ---------- الكمبيوتر + الميكروويف ---------- */
  var COMPUTER = { x: -6.3, z: -2.4 };
  var BOARD = { x: -3.0, z: -2.0 };
  var microMesh = null;
  function buildComputer() {
    var g = new THREE.Group();
    g.add(box(0.8, 0.06, 1.5, 0x8a5a34, COMPUTER.x, 0.78, COMPUTER.z));
    g.add(box(0.1, 0.76, 0.1, 0x6b4a30, COMPUTER.x, 0.38, COMPUTER.z - 0.6));
    g.add(box(0.1, 0.76, 0.1, 0x6b4a30, COMPUTER.x, 0.38, COMPUTER.z + 0.6));
    g.add(box(0.12, 0.34, 0.5, 0x3a3f46, COMPUTER.x + 0.18, 0.98, COMPUTER.z));
    var scr = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.3, 0.44),
      new THREE.MeshBasicMaterial({ color: 0x4fb3e0 }));
    scr.position.set(COMPUTER.x + 0.12, 0.98, COMPUTER.z);
    g.add(scr);
    g.add(box(0.22, 0.03, 0.5, 0xdcd3c2, COMPUTER.x + 0.3, 0.83, COMPUTER.z));
    var chair = box(0.42, 0.05, 0.42, 0xc2703e, COMPUTER.x + 0.95, 0.45, COMPUTER.z);
    g.add(chair);
    g.add(box(0.42, 0.32, 0.05, 0xc2703e, COMPUTER.x + 1.15, 0.62, COMPUTER.z));
    g.add(box(0.1, 0.45, 0.1, 0x6b4a30, COMPUTER.x + 0.95, 0.22, COMPUTER.z));
    scene.add(g);
    addCollider(COMPUTER.x + 0.15, COMPUTER.z, 0.9, 1.5);
  }
  function addMicrowave() {
    if (microMesh) return;
    microMesh = new THREE.Group();
    if (window.FURN) {
      var mw = window.FURN.microwave();
      mw.position.set(2.7, 0.05, -5.2);
      microMesh.add(mw);
      microMesh.add(box(1.3, 0.06, 0.8, 0x8b949c, 2.7, 0.03, -5.2));
    } else {
      microMesh.add(box(1.3, 0.86, 0.9, 0xd9d2c4, 2.7, 0.43, -5.2));
    }
    scene.add(microMesh);
    addCollider(2.7, -5.2, 1.3, 0.9);
  }

  function buildWorld() {
    scene.add(decor);
    var floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 12), new THREE.MeshLambertMaterial({ map: floorTexture() }));
    floor.rotation.x = -Math.PI / 2;
    scene.add(floor);

    var wallC = 0xf8f1e4, baseC = 0xc98b5a;
    /* السقف والحيطان مش بتعمل ظل — عشان الشمس الصناعية توصل جوه */
    var shell = [
      box(14, 0.2, 12, 0xe6d7bf, 0, 3.1, 0),
      box(14, ROOM.h, 0.3, wallC, 0, ROOM.h / 2, -6),
      box(0.3, ROOM.h, 12, wallC, -7, ROOM.h / 2, 0),
      box(0.3, ROOM.h, 12, wallC, 7, ROOM.h / 2, 0),
      box(5.8, ROOM.h, 0.3, wallC, -4.1, ROOM.h / 2, 6),
      box(5.8, ROOM.h, 0.3, wallC, 4.1, ROOM.h / 2, 6),
      box(2.4, 1.0, 0.3, wallC, 0, 2.5, 6)
    ];
    shell.forEach(function (m3) { m3.userData.noShadow = true; scene.add(m3); });
    /* شريط سُفلي على الحيطة + خط غامق فوقه = الحيطة بقت مقسومة وواضحة */
    var bandC = 0xa9c4c9, lineC = 0x6d8f95;
    var bands = [
      box(14, 1.0, 0.06, bandC, 0, 0.5, -5.84), box(14, 0.07, 0.08, lineC, 0, 1.03, -5.83),
      box(0.06, 1.0, 12, bandC, -6.84, 0.5, 0), box(0.08, 0.07, 12, lineC, -6.83, 1.03, 0),
      box(0.06, 1.0, 12, bandC, 6.84, 0.5, 0), box(0.08, 0.07, 12, lineC, 6.83, 1.03, 0),
      box(5.8, 1.0, 0.06, bandC, -4.1, 0.5, 5.84), box(5.8, 0.07, 0.08, lineC, -4.1, 1.03, 5.83),
      box(5.8, 1.0, 0.06, bandC, 4.1, 0.5, 5.84), box(5.8, 0.07, 0.08, lineC, 4.1, 1.03, 5.83)
    ];
    bands.forEach(function (m4) { m4.userData.noShadow = true; scene.add(m4); });
    /* برواز باب خشب واضح + اللي برة الباب */
    var frameC = 0x8a5a34;
    scene.add(box(0.17, 2.16, 0.44, frameC, -1.27, 1.08, 6.0));
    scene.add(box(0.17, 2.16, 0.44, frameC, 1.27, 1.08, 6.0));
    scene.add(box(2.74, 0.19, 0.44, frameC, 0, 2.12, 6.0));
    scene.add(box(2.34, 1.34, 0.12, 0x9fc4dc, 0, 1.33, 6.66));
    scene.add(box(2.34, 0.66, 0.12, 0xcfb894, 0, 0.33, 6.66));
    scene.add(box(2.34, 0.07, 0.14, 0x8a7458, 0, 0.66, 6.64));
    scene.add(box(0.3, 0.44, 0.08, 0x7d9a63, -0.92, 0.28, 6.6));
    scene.add(box(2.44, 0.1, 0.86, 0xbfae97, 0, 0.05, 6.32));
    /* لوحة اسم المطعم على العتب */
    scene.add(box(2.4, 0.72, 0.12, 0x33251a, 0, 2.6, 5.9));
    scene.add(box(14, 0.9, 0.34, baseC, 0, 0.45, -5.82));
    scene.add(box(0.34, 0.9, 12, baseC, -6.82, 0.45, 0));
    scene.add(box(0.34, 0.9, 12, baseC, 6.82, 0.45, 0));

    scene.add(box(10, 0.8, 0.7, 0xb5793f, 0, 0.4, -2.0));
    scene.add(box(10.2, 0.1, 0.86, 0xe0b47c, 0, 0.85, -2.0));
    /* حاجات على الكاونتر */
    var bellM = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.07, 10), mat(0xd9b23c));
    bellM.position.set(1.9, 0.94, -2.05); scene.add(bellM);
    var bellTop = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), mat(0xe8c85a));
    bellTop.position.set(1.9, 0.99, -2.05); scene.add(bellTop);
    scene.add(box(0.3, 0.16, 0.02, 0xf6f1e6, 2.6, 0.99, -2.1));
    scene.add(box(0.28, 0.03, 0.14, 0x8a5a34, 2.6, 0.9, -2.1));
    [[-1.2, 0.03], [-1.5, 0.05]].forEach(function (o) {
      if (window.FURN) {
        var pl2 = window.FURN.plate(0.12);
        pl2.position.set(o[0], 0.9 + o[1], -2.02);
        scene.add(pl2);
      }
    });
    var jar2 = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.18, 8), mat(0x5aa469));
    jar2.position.set(3.4, 0.99, -2.05); scene.add(jar2);
    addCollider(0, -2.0, 10.2, 0.86);
    [-3.2, 0, 3.2].forEach(function (x) {
      scene.add(box(0.5, 0.1, 0.5, 0x8a5a34, x, 0.52, -1.15));
      scene.add(box(0.12, 0.5, 0.12, 0x6b4a30, x, 0.26, -1.15));
    });

    if (window.FURN) {
      var stv = window.FURN.stove();
      stv.position.set(0, 0, -5.0);
      scene.add(stv);
      [-0.7, 0.7].forEach(function (x) {
        var pn = window.FURN.pan();
        pn.position.set(x, 0.94, -5.0);
        scene.add(pn);
        panMeshes.push(pn);
      });
    } else {
      scene.add(box(2.6, 0.95, 1.1, 0x5c6066, 0, 0.475, -5.0));
      scene.add(box(2.7, 0.08, 1.2, 0x8d7a63, 0, 0.97, -5.0));
    }
    scene.add(box(3.4, 1.3, 0.1, 0xdcd3c2, 0, 1.7, -5.88));
    scene.add(box(3.2, 0.06, 0.3, 0x9a8570, 0, 1.24, -5.78));
    [-0.9, 0.9].forEach(function (x) {
      if (window.FURN) {
        var pt = window.FURN.pot(); pt.position.set(x, 1.27, -5.78); scene.add(pt);
      }
    });
    addCollider(0, -5.0, 2.7, 1.2);
    stoveGlow = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff8a3c }));
    stoveGlow.position.set(0.7, 1.05, -4.78);
    stoveGlow.visible = false;
    scene.add(stoveGlow);

    scene.add(box(3.6, 1.0, 0.9, 0xd9d2c4, -4.6, 0.5, -5.3));
    if (window.FURN) {
      var sk = window.FURN.sink();
      sk.position.set(-4.6, 0, -5.3);
      scene.add(sk);
    }
    addCollider(-4.6, -5.3, 3.6, 0.9);
    [-5.7, -4.9, -4.1, -3.5].forEach(function (x, i) {
      var jar = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.3, 8), mat([0xd1495b, 0x5aa469, 0xe0b93c, 0x8e6bbf][i]));
      jar.position.set(x, 1.15, -5.3); scene.add(jar);
    });

    if (window.FURN) {
      var frg = window.FURN.fridge();
      frg.position.set(5.0, 0, -5.4);
      scene.add(frg);
    } else {
      scene.add(box(1.6, 1.7, 1.0, 0xdfe6ea, 5.0, 0.85, -5.4));
    }
    addCollider(5.0, -5.4, 1.6, 1.0);

    decor.add(box(0.1, 1.1, 2.2, 0x6b4a30, -6.7, 1.85, -1.6));
    for (var i = 0; i < 4; i++) {
      decor.add(box(0.04, 0.22, 0.26, 0xfff8ea, -6.62, 2.15 - i * 0.3, -1.6 + (i % 2 ? 0.3 : -0.3)));
    }

    /* سجادة منطقة الطرابيز */
    var rcv = document.createElement('canvas'); rcv.width = 256; rcv.height = 128;
    var rg = rcv.getContext('2d');
    rg.fillStyle = '#9a4f3c'; rg.fillRect(0, 0, 256, 128);
    rg.fillStyle = '#b9604a'; rg.fillRect(10, 10, 236, 108);
    rg.fillStyle = '#d9b98d'; rg.fillRect(20, 20, 216, 88);
    rg.fillStyle = '#c4724f'; rg.fillRect(30, 30, 196, 68);
    for (var ri = 0; ri < 6; ri++) {
      rg.fillStyle = ri % 2 ? '#d9b98d' : '#b9604a';
      rg.fillRect(34 + ri * 33, 34, 14, 60);
    }
    var rtex = new THREE.CanvasTexture(rcv);
    if ('encoding' in rtex && THREE.sRGBEncoding) rtex.encoding = THREE.sRGBEncoding;
    var rug = new THREE.Mesh(new THREE.PlaneGeometry(12.6, 4.6), new THREE.MeshLambertMaterial({ map: rtex }));
    rug.rotation.x = -Math.PI / 2; rug.position.set(0, 0.013, 3.3); scene.add(rug);
    rugMesh = rug;

    /* شريط خشب على الحيطة */
    scene.add(box(14, 0.09, 0.1, 0x8a5a34, 0, 1.02, -5.82));
    scene.add(box(0.1, 0.09, 12, 0x8a5a34, -6.82, 1.02, 0));
    scene.add(box(0.1, 0.09, 12, 0x8a5a34, 6.82, 1.02, 0));

    /* لوحة قائمة الأكل */
    var mv = document.createElement('canvas'); mv.width = 256; mv.height = 208;
    var mg = mv.getContext('2d');
    mg.fillStyle = '#2c2620'; mg.fillRect(0, 0, 256, 208);
    mg.strokeStyle = '#e0b47c'; mg.lineWidth = 6; mg.strokeRect(7, 7, 242, 194);
    mg.fillStyle = '#ffe9c9'; mg.textAlign = 'right'; mg.textBaseline = 'middle';
    mg.font = 'bold 26px Tahoma, Arial';
    mg.fillText('قائمة الأكل', 236, 38);
    mg.font = '20px Tahoma, Arial';
    [['برجر', 20], ['بيتزا', 24], ['شوربة', 16], ['سلطة', 14], ['بطاطس', 12]].forEach(function (d, i) {
      mg.fillStyle = '#ffe9c9'; mg.fillText(d[0], 236, 78 + i * 25);
      mg.fillStyle = '#e0b47c'; mg.fillText(d[1] + ' ج', 60, 78 + i * 25);
    });
    var mtex = new THREE.CanvasTexture(mv);
    if ('encoding' in mtex && THREE.sRGBEncoding) mtex.encoding = THREE.sRGBEncoding;
    var mboard = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.22), new THREE.MeshBasicMaterial({ map: mtex }));
    mboard.position.set(6.78, 1.9, 2.6); mboard.rotation.y = -Math.PI / 2; scene.add(mboard);
    scene.add(box(0.08, 1.3, 1.58, 0x5a3f28, 6.84, 1.9, 2.6));

    /* لمبات معلقة */
    addPendant(-3.4, 3.3, 0xd9b98d);
    addPendant(3.4, 3.3, 0xd9b98d);
    addPendant(0, -2.6, 0xc2703e);
    addPendant(0, 1.0, 0xc2703e);

    addTable(0); addTable(1); addTable(2);
    if (rest.upgrades && rest.upgrades.tables) addTable(3);
    buildComputer();
    if (window.FURN) {
      var bd = window.FURN.board();
      bd.position.set(BOARD.x, 0.9, BOARD.z);
      scene.add(bd);
    } else {
      scene.add(box(1.0, 0.07, 0.56, 0xd9b98d, BOARD.x, 0.93, BOARD.z));
    }
    scene.add(box(0.26, 0.03, 0.06, 0x9aa6ad, BOARD.x + 0.32, 0.99, BOARD.z - 0.1));
    scene.add(box(0.12, 0.05, 0.055, 0x6b4a30, BOARD.x + 0.47, 0.99, BOARD.z - 0.1));
    if (rest.upgrades && rest.upgrades.microwave) addMicrowave();

    [[-6.2, 4.6], [6.2, 4.6]].forEach(function (p) {
      var pot = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.17, 0.36, 8), mat(0xb5793f));
      pot.position.set(p[0], 0.18, p[1]); decor.add(pot);
      var leaf = new THREE.Mesh(new THREE.SphereGeometry(0.34, 8, 6), mat(0x4f8a4a));
      leaf.position.set(p[0], 0.62, p[1]); decor.add(leaf);
      addCollider(p[0], p[1], 0.5, 0.5, true);
    });
  }
  loadStep(0.15, 'بنجهّز المطبخ…');
  buildWorld();
  loadStep(0.6, 'بنجهّز الأثاث والمعدات…');

  /* ---------- تفاصيل زيادة للمطعم (متوسط وعالي) ---------- */
  function buildHiDecor() {
    scene.add(decorHi);
    /* رف على الحيطة الشمال عليه أطباق مرصوصة */
    decorHi.add(box(0.24, 0.07, 2.6, 0x8a5a34, -6.66, 1.35, 1.4));
    for (var i = 0; i < 4; i++) {
      for (var s = 0; s < 3; s++) {
        var pl = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.13, 0.03, 10), mat(0xf6f1e6));
        pl.position.set(-6.64, 1.41 + s * 0.035, 0.5 + i * 0.62);
        decorHi.add(pl);
      }
    }
    decorHi.add(box(0.24, 0.07, 2.2, 0x8a5a34, -6.66, 2.1, -1.0));
    for (var j = 0; j < 4; j++) {
      decorHi.add(box(0.18, 0.26, 0.24, [0xd1495b, 0x5aa469, 0xe0b93c, 0xb5793f][j], -6.66, 2.26, -1.85 + j * 0.56));
    }
    /* الحيطة اليمين: رفوف وبرطمانات */
    decorHi.add(box(0.24, 0.07, 2.8, 0x8a5a34, 6.66, 1.6, 0.4));
    for (var k = 0; k < 5; k++) {
      var jar = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.24, 8), mat([0xe0b93c, 0xd1495b, 0x5aa469][k % 3]));
      jar.position.set(6.64, 1.76, -0.85 + k * 0.6);
      decorHi.add(jar);
    }
    decorHi.add(box(0.24, 0.07, 2.2, 0x8a5a34, 6.66, 2.25, 1.2));
    for (var n = 0; n < 3; n++) {
      decorHi.add(box(0.2, 0.2, 0.22, 0xf6f1e6, 6.66, 2.4, 0.6 + n * 0.55));
    }
    /* ساعة على الحيطة اللي قصاد اللاعب */
    var clock = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.06, 16), mat(0xffffff));
    clock.rotation.x = Math.PI / 2;
    clock.position.set(-3.4, 2.35, -5.82);
    decorHi.add(clock);
    var ring = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.045, 6, 16), mat(0x8a5a34));
    ring.position.set(-3.4, 2.35, -5.79);
    decorHi.add(ring);
    decorHi.add(box(0.045, 0.19, 0.02, 0x33251a, -3.4, 2.42, -5.77));
    decorHi.add(box(0.14, 0.045, 0.02, 0x33251a, -3.33, 2.35, -5.77));
    /* لوحة صورة على الحيطة */
    decorHi.add(box(0.92, 0.72, 0.05, 0x8a5a34, 3.4, 2.4, -5.82));
    decorHi.add(box(0.76, 0.56, 0.03, 0x9fc4dc, 3.4, 2.4, -5.78));
    decorHi.add(box(0.5, 0.3, 0.02, 0x5aa469, 3.4, 2.26, -5.76));
    /* نبات صغير في الركن اليمين */
    var pot2 = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.13, 0.32, 8), mat(0xb5793f));
    pot2.position.set(6.6, 0.16, -4.0);
    decorHi.add(pot2);
    var leaf2 = new THREE.Mesh(new THREE.SphereGeometry(0.27, 8, 6), mat(0x4f8a4a));
    leaf2.position.set(6.6, 0.52, -4.0);
    decorHi.add(leaf2);
  }
  buildHiDecor();

  /* ---------- لوحة اسم المطعم ---------- */
  var signMesh = null;
  function refreshSign() {
    if (signMesh) {
      scene.remove(signMesh);
      try { signMesh.geometry.dispose(); signMesh.material.map.dispose(); signMesh.material.dispose(); } catch (e) {}
    }
    var cv = document.createElement('canvas');
    cv.width = 512; cv.height = 128;
    var g2 = cv.getContext('2d');
    g2.fillStyle = '#33251a'; g2.fillRect(0, 0, 512, 128);
    g2.strokeStyle = '#e0b47c'; g2.lineWidth = 8; g2.strokeRect(6, 6, 500, 116);
    g2.fillStyle = '#ffe9c9';
    g2.font = 'bold 58px "Segoe UI", Tahoma, Arial, sans-serif';
    g2.textAlign = 'center'; g2.textBaseline = 'middle';
    g2.fillText(save.shopName || 'مطعمنا', 256, 68);
    var tex = new THREE.CanvasTexture(cv);
    if ('encoding' in tex && THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
    var m = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.55), new THREE.MeshBasicMaterial({ map: tex }));
    m.position.set(0, 2.58, 5.80);
    m.rotation.y = Math.PI;
    scene.add(m);
    signMesh = m;
  }
  refreshSign();

  var cookFood = null;

  /* ---------- دراعات اللاعب (بتطلع من تحت الشاشة) ---------- */
  var hands = new THREE.Group();
  camera.add(hands);
  scene.add(camera);
  function currentOutfit() {
    for (var i = 0; i < OUTFITS.length; i++) if (OUTFITS[i].id === save.outfit) return OUTFITS[i];
    return OUTFITS[0];
  }
  function lightHex(hex, k) {
    var c = new THREE.Color(hex); c.lerp(new THREE.Color(0xffffff), k); return c.getHex();
  }
  function armMesh(side) {
    var def = currentOutfit();
    var rolled = def.sleeve === 'rolled';
    var g = new THREE.Group();
    var foreLen = 0.2;
    var skinC = lightHex(save.skin, 0.16);
    var fore = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.03, foreLen, 8), mat(skinC));
    fore.rotation.x = Math.PI / 2;
    fore.position.set(0, 0, -foreLen / 2);
    g.add(fore);
    if (!rolled) {
      var cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.06, 8), mat(lightHex(save.shirt, 0.1)));
      cuff.rotation.x = Math.PI / 2;
      cuff.position.set(0, 0, 0.03);
      g.add(cuff);
    }
    var hand = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), mat(skinC));
    hand.scale.set(0.9, 0.8, 1.15);
    hand.position.set(0, 0.004, -foreLen - 0.035);
    g.add(hand);
    var thumb = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), mat(skinC));
    thumb.position.set(side * -0.04, 0.026, -foreLen - 0.015);
    g.add(thumb);
    g.position.set(side * 0.2, -0.46, -0.58);
    g.rotation.set(0.6, side * 0.28, 0);
    g.userData.side = side;
    return g;
  }

  var armR = armMesh(1), armL = armMesh(-1);
  hands.add(armR); hands.add(armL);
  hands.visible = false;

  var heldItem = new THREE.Group();
  var heldDish = new THREE.Group();
  heldItem.add(heldDish);
  heldItem.scale.set(0.9, 0.9, 0.9);
  heldItem.rotation.x = 0.55;
  heldItem.position.set(0, -0.30, -0.80);
  heldItem.visible = false;
  camera.add(heldItem);
  function setHeld(dish, stage) {
    while (heldDish.children.length) heldDish.remove(heldDish.children[0]);
    if (!dish || !window.buildDish) return;
    var g = window.buildDish(dish, stage || 'cooked');
    g.rotation.y = 0.45;
    heldDish.add(g);
  }

  /* سكينة التقطيع */
  var knife = new THREE.Group();
  var blade = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.012, 0.2), mat(0xd8dde2));
  blade.position.set(0, 0, -0.1); knife.add(blade);
  var kh = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.11), mat(0x4a3423));
  kh.position.set(0, 0, 0.05); knife.add(kh);
  knife.position.set(0.2, -0.42, -0.62);
  knife.rotation.set(-0.45, 0.22, -0.15);
  knife.visible = false;
  camera.add(knife);

  function refreshHandColors() {
    while (hands.children.length) hands.remove(hands.children[0]);
    armR = armMesh(1); armL = armMesh(-1);
    hands.add(armR); hands.add(armL);
  }

  /* ---------- اللاعب ---------- */
  var player = { x: 0, z: -3.6, yaw: Math.PI, pitch: -0.02, bob: 0, moving: false, speed: 3.5 };
  var RADIUS = 0.34;

  var input = { jx: 0, jy: 0, kx: 0, ky: 0 };

  /* جويستيك */
  var joyActive = false, joyId = null, joyCx = 0, joyCy = 0, joyR = 44;
  function joyStart(e) {
    var r = elJoy.getBoundingClientRect();
    joyCx = r.left + r.width / 2; joyCy = r.top + r.height / 2;
    joyR = r.width * 0.36;
    joyActive = true; joyId = e.pointerId;
    try { elJoy.setPointerCapture(e.pointerId); } catch (err) {}
    joyMove(e);
  }
  function joyMove(e) {
    if (!joyActive || e.pointerId !== joyId) return;
    var dx = e.clientX - joyCx, dy = e.clientY - joyCy;
    var d = Math.sqrt(dx * dx + dy * dy);
    if (d > joyR) { dx = dx / d * joyR; dy = dy / d * joyR; d = joyR; }
    elKnob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
    input.jx = dx / joyR;
    input.jy = -dy / joyR;
  }
  function joyEnd(e) {
    if (e.pointerId !== joyId) return;
    joyActive = false; joyId = null;
    input.jx = 0; input.jy = 0;
    elKnob.style.transform = 'translate(0,0)';
  }
  elJoy.addEventListener('pointerdown', function (e) { e.preventDefault(); joyStart(e); }, { passive: false });
  elJoy.addEventListener('pointermove', function (e) { e.preventDefault(); joyMove(e); }, { passive: false });
  elJoy.addEventListener('pointerup', joyEnd);
  elJoy.addEventListener('pointercancel', joyEnd);

  /* لفّ الراس بالسحب */
  var lookActive = false, lookId = null, lastX = 0, lastY = 0, dragged = 0;
  lookZone.addEventListener('pointerdown', function (e) {
    e.preventDefault();
    lookActive = true; lookId = e.pointerId; lastX = e.clientX; lastY = e.clientY; dragged = 0;
    try { lookZone.setPointerCapture(e.pointerId); } catch (err) {}
  }, { passive: false });
  lookZone.addEventListener('pointermove', function (e) {
    if (!lookActive || e.pointerId !== lookId) return;
    e.preventDefault();
    var dx = e.clientX - lastX, dy = e.clientY - lastY;
    lastX = e.clientX; lastY = e.clientY;
    dragged += Math.abs(dx) + Math.abs(dy);
    player.yaw -= dx * 0.0052 * (save.sens || 1);
    player.pitch = Math.max(-0.85, Math.min(0.7, player.pitch - dy * 0.0042));
  }, { passive: false });
  function lookEnd(e) { if (e.pointerId === lookId) { lookActive = false; lookId = null; } }
  lookZone.addEventListener('pointerup', lookEnd);
  lookZone.addEventListener('pointercancel', lookEnd);

  /* كيبورد (للتجربة على الكمبيوتر) */
  var keys = {};
  window.addEventListener('keydown', function (e) {
    keys[e.key.toLowerCase()] = true;
    if (e.key === ' ' || e.key.toLowerCase() === 'e') { e.preventDefault(); useDown(); }
  });
  window.addEventListener('keyup', function (e) {
    keys[e.key.toLowerCase()] = false;
    if (e.key === ' ' || e.key.toLowerCase() === 'e') useUp();
  });
  // ماوس للف على الكانفس
  canvas.addEventListener('mousedown', function (e) {
    lookActive = true; lookId = 'mouse'; lastX = e.clientX; lastY = e.clientY;
  });
  window.addEventListener('mousemove', function (e) {
    if (!lookActive || lookId !== 'mouse') return;
    var dx = e.clientX - lastX, dy = e.clientY - lastY;
    lastX = e.clientX; lastY = e.clientY;
    player.yaw -= dx * 0.0045 * (save.sens || 1);
    player.pitch = Math.max(-0.85, Math.min(0.7, player.pitch - dy * 0.0035 * (save.sens || 1)));
  });
  window.addEventListener('mouseup', function () { if (lookId === 'mouse') { lookActive = false; lookId = null; } });

  function useDown() {
    useHeld = true;
    if (window.MATAMNA_NET && window.MATAMNA_NET.role() === 'client') {
      window.MATAMNA_NET.sendAct('use');
      return;
    }
    var t = nearestTarget();
    if (t && t.type === 'board' && board && !board.done) { chopping = true; return; }
    doAction();
  }
  function useUp() { useHeld = false; chopping = false; }
  elUse.addEventListener('pointerdown', function (e) { e.preventDefault(); useDown(); }, { passive: false });
  elUse.addEventListener('pointerup', function (e) { e.preventDefault(); useUp(); }, { passive: false });
  elUse.addEventListener('pointercancel', useUp);
  elUse.addEventListener('pointerleave', useUp);

  // الزبون يلف حوالين اللاعب بدل ما يخش فيه (والكاميرا متتسدش)
  function steer(c, tx, tz, speed, dt) {
    var dx = tx - c.x, dz = tz - c.z;
    var d = Math.sqrt(dx * dx + dz * dz);
    if (d < 0.06) { c.stuck = 0; c.dBest = undefined; c.through = 0; return true; }
    if (c.dBest === undefined || d < c.dBest - 0.02) { c.dBest = d; c.stuck = 0; }
    else c.stuck = (c.stuck || 0) + dt;
    if (c.stuck > 0.4) c.through = 1.4;
    if (c.through > 0) c.through -= dt;
    var ux = dx / d, uz = dz / d;
    var px = c.x - player.x, pz = c.z - player.z;
    var pd = Math.sqrt(px * px + pz * pz);
    if (pd < 1.4 && !(c.through > 0)) {
      var nx = pd > 0.001 ? px / pd : 1, nz = pd > 0.001 ? pz / pd : 0;
      if (!c.side) c.side = Math.random() < 0.5 ? 1 : -1;
      var sx = -nz * c.side, sz = nx * c.side;
      if (sx * ux + sz * uz < -0.35) { c.side = -c.side; sx = -sx; sz = -sz; }
      var w = Math.min(1, (1.4 - pd) / 0.8);
      ux = ux * (1 - w) + (nx * 0.55 + sx * 1.5) * w;
      uz = uz * (1 - w) + (nz * 0.55 + sz * 1.5) * w;
      var l = Math.sqrt(ux * ux + uz * uz) || 1;
      ux /= l; uz /= l;
    } else {
      c.side = 0;
    }
    var step = Math.min(d, speed * dt);
    c.x += ux * step;
    c.z += uz * step;
    return false;
  }
  function blocked(x, z) {
    for (var ci = 0; customers && ci < customers.length; ci++) {
      var cc = customers[ci];
      if (cc.state === 'wait_order' || cc.state === 'wait_food' || cc.state === 'eat') {
        var ddx = x - cc.x, ddz = z - cc.z;
        if (ddx * ddx + ddz * ddz < 0.40) return true;
      }
    }
    if (x < ROOM.minX + RADIUS || x > ROOM.maxX - RADIUS) return true;
    if (z < ROOM.minZ + RADIUS || z > ROOM.maxZ - RADIUS) return true;
    for (var i = 0; i < colliders.length; i++) {
      var c = colliders[i];
      if (c.decor && !decor.visible) continue;
      if (x > c.minX - RADIUS && x < c.maxX + RADIUS && z > c.minZ - RADIUS && z < c.maxZ + RADIUS) return true;
    }
    return false;
  }

  function updatePlayer(dt) {
    var kx = 0, ky = 0;
    if (keys['a'] || keys['arrowleft']) kx -= 1;
    if (keys['d'] || keys['arrowright']) kx += 1;
    if (keys['w'] || keys['arrowup']) ky += 1;
    if (keys['s'] || keys['arrowdown']) ky -= 1;
    var mx = input.jx + kx, my = input.jy + ky;
    var len = Math.sqrt(mx * mx + my * my);
    if (len > 1) { mx /= len; my /= len; len = 1; }
    player.moving = len > 0.08;

    if (!isFinite(player.x) || !isFinite(player.z)) { player.x = 0; player.z = -3.6; }
    if (player.moving) {
      var sp = player.speed * (hurtT > 0 ? 0.55 : 1) * len * dt;
      var s = Math.sin(player.yaw), c = Math.cos(player.yaw);
      // forward = (-sin, -cos), right = (cos, -sin)
      var vx = (-s * my + c * mx) * sp;
      var vz = (-c * my - s * mx) * sp;
      var nx = player.x + vx, nz = player.z + vz;
      if (!blocked(nx, player.z)) player.x = nx;
      if (!blocked(player.x, nz)) player.z = nz;
      player.bob += dt * 9.5;
    } else {
      player.bob += dt * 1.6;
    }

    var bobY = player.moving ? Math.sin(player.bob) * 0.022 : Math.sin(player.bob) * 0.006;
    camera.position.set(player.x, 1.6 + bobY, player.z);
    camera.rotation.y = player.yaw;
    camera.rotation.x = player.pitch;
    camera.rotation.z = player.moving ? Math.sin(player.bob * 0.5) * 0.008 : 0;

    hands.position.y = player.moving ? Math.sin(player.bob * 2) * 0.014 : 0;
    hands.position.x = player.moving ? Math.cos(player.bob) * 0.008 : 0;
    heldItem.position.y = -0.30 + hands.position.y;
  }

  /* ---------- الأكل ---------- */
  var DISHES = [
    { id: 'burger', name: 'برجر',   color: 0x8a5a2b, price: 20, cost: 7, ing: 'meat',   ings: ['bun', 'meat', 'cheese'] },
    { id: 'pizza',  name: 'بيتزا',  color: 0xd9822b, price: 24, cost: 9, ing: 'pizza',  ings: ['dough', 'cheese', 'tomato'] },
    { id: 'soup',   name: 'شوربة',  color: 0xd9542b, price: 16, cost: 5, ing: 'meat',   ings: ['pot', 'meat'] },
    { id: 'salad',  name: 'سلطة',   color: 0x5aa469, price: 14, cost: 4, ing: 'veg',    ings: ['lettuce', 'tomato'] },
    { id: 'fries',  name: 'بطاطس',  color: 0xe0b93c, price: 12, cost: 3, ing: 'potato', ings: ['potato', 'oil'] }
  ];
  /* أيقونات المكونات اللي تطلع على تذكرة الطلب */
  var ING_ICONS = {
    bun:     '<path d="M2.2 9.2a5.8 4.6 0 0 1 11.6 0z" fill="#d9a05b"/><rect x="2.2" y="9.3" width="11.6" height="2.6" rx="1.2" fill="#c98b4a"/>',
    meat:    '<ellipse cx="8" cy="9.1" rx="6" ry="3.5" fill="#7b4426"/><ellipse cx="8" cy="8.5" rx="4.4" ry="2.2" fill="#95582f"/>',
    cheese:  '<path d="M2 11.6 13.7 5.5v6.1z" fill="#f0c04a"/><circle cx="6.3" cy="10.1" r="0.85" fill="#dfa52c"/><circle cx="9.9" cy="8.3" r="0.85" fill="#dfa52c"/>',
    dough:   '<ellipse cx="8" cy="9.2" rx="6.1" ry="3.6" fill="#e8c98f"/><ellipse cx="8" cy="8.9" rx="4.2" ry="2.2" fill="#d1495b" opacity=".8"/>',
    tomato:  '<circle cx="8" cy="9.1" r="4.7" fill="#d1495b"/><path d="M8 3.7l2.5 1.5L8 6.4 5.5 5.2z" fill="#4e9c5c"/>',
    lettuce: '<path d="M1.9 12.1c0-5.6 3.1-8.4 6.1-8.4s6.1 2.8 6.1 8.4z" fill="#5aa469"/><path d="M4.5 12.1c0-3.4 1.7-5.5 3.5-5.5s3.5 2.1 3.5 5.5z" fill="#84c98f"/>',
    potato:  '<ellipse cx="8" cy="8.7" rx="5.5" ry="3.9" fill="#c99a5b" transform="rotate(-12 8 8.7)"/><circle cx="6.1" cy="7.8" r="0.65" fill="#a87c42"/><circle cx="9.5" cy="9.6" r="0.65" fill="#a87c42"/>',
    pot:     '<rect x="1.5" y="6.1" width="13" height="1.7" rx="0.8" fill="#b6c0cb"/><rect x="2.6" y="7.4" width="10.8" height="5.4" rx="1.4" fill="#9aa5b1"/>',
    oil:     '<path d="M8 2.3c2.4 3 3.7 4.9 3.7 6.7A3.7 3.7 0 0 1 4.3 9c0-1.8 1.3-3.7 3.7-6.7z" fill="#e0b93c"/>'
  };
  function ingIcon(id) {
    var p = ING_ICONS[id];
    if (!p) return '';
    return '<svg class="ic" viewBox="0 0 16 16" aria-hidden="true">' + p + '</svg>';
  }
  /* المكونات اللي تتشرى من الكمبيوتر */
  var INGREDIENTS = [
    { id: 'meat',   name: 'لحمة',          price: 9 },
    { id: 'pizza',  name: 'عجينة وجبنة',   price: 11 },
    { id: 'veg',    name: 'خضار',          price: 6 },
    { id: 'potato', name: 'بطاطس',         price: 5 }
  ];
  var DAY_SECONDS = 600;
  /* كل يوم بيصعب شوية: زباين أسرع، صبر أقل */
  function dayGap(day) { return Math.max(3.2, 8.5 - (day - 1) * 0.75); }
  function patienceFor(day) { return Math.max(26, 54 - (day - 1) * 3.2); }
  function customersCap(day) {
    var q = QUALITY[save.quality] || QUALITY.med;
    var n = q.maxCustomers + (day >= 3 ? 1 : 0) + ((rest.upgrades && rest.upgrades.tables) ? 1 : 0);
    return Math.min(SEATS.length, n);
  }
  /* الأطباق تتفتح بالنجوم اللي جمعتها في الأيام اللي فاتت */
  var DISH_UNLOCKS = [
    { id: 'burger', stars: 0 },
    { id: 'fries',  stars: 0 },
    { id: 'pizza',  stars: 3 },
    { id: 'soup',   stars: 6 },
    { id: 'salad',  stars: 9 }
  ];
  function dishUnlocked(id) {
    for (var i = 0; i < DISH_UNLOCKS.length; i++) {
      if (DISH_UNLOCKS[i].id === id) return (rest.stars || 0) >= DISH_UNLOCKS[i].stars;
    }
    return true;
  }
  function unlockedDishes() {
    return DISHES.filter(function (d) { return dishUnlocked(d.id); });
  }
  function nextUnlock() {
    var best = null;
    for (var i = 0; i < DISH_UNLOCKS.length; i++) {
      var u = DISH_UNLOCKS[i];
      if ((rest.stars || 0) < u.stars && (!best || u.stars < best.stars)) best = u;
    }
    if (!best) return null;
    for (var j = 0; j < DISHES.length; j++) if (DISHES[j].id === best.id) return { dish: DISHES[j], stars: best.stars };
    return null;
  }
  /* الكراسي اللي الزباين يقعدوا عليها — كل كرسي قصاد ترابيزة، والزبون يستقبل اللاعب */
  // الزبون يقعد على الكرسي اللي على جنب الترابيزة (مش في وش الكاميرا)
  var SEATS = [
    { x: -3.65, z: 2.4, rot: -Math.PI / 2, path: [[0, 5.6], [-2.9, 4.2], [-3.65, 3.5]] },
    { x: 0.95,  z: 2.4, rot: -Math.PI / 2, path: [[0, 5.6], [0.95, 3.7]] },
    { x: 5.55,  z: 2.4, rot: -Math.PI / 2, path: [[0, 5.6], [2.6, 4.0], [4.1, 3.5], [5.55, 3.3]] },
    { x: -3.65, z: 4.6, rot: -Math.PI / 2, path: [[0, 5.6], [-2.6, 5.45], [-3.4, 5.1]] }
  ];
  var CUSTOMER_SHIRTS = [0x4a86c8, 0xd1495b, 0x5aa469, 0x8e6bbf, 0xe0863c, 0x3b4a5a];
  var CUSTOMER_HATS = [0x2f6f4f, 0xb0303f, 0x2b3a55, 0x6d4c9a, 0x3a3a3a];
  var CUSTOMER_NAMES = ['أحمد', 'منى', 'سعيد', 'نور', 'كريم', 'سلمى', 'حسن', 'ليلى',
    'يوسف', 'مريم', 'طارق', 'هدى', 'عمر', 'جميلة'];
  var tagsEl = $('tags');

  var customers = [];
  var tickets = [];
  var RENT = 30;
  var UPGRADES = [
    { id: 'stove', name: 'بوتاجاز أسرع', price: 60, note: 'الأكل يستوي أسرع' },
    { id: 'microwave', name: 'ميكروويف أوسع', price: 120, note: 'تطبخ طلبين في نفس الوقت' },
    { id: 'tables', name: 'ترابيزة زيادة', price: 80, note: 'ترابيزة وزبون زيادة' }
  ];
  function cookSlots() { return (rest.upgrades && rest.upgrades.microwave) ? 2 : 1; }
  function cookDuration() { return (rest.upgrades && rest.upgrades.stove) ? COOK_DUR * 0.62 : COOK_DUR; }
  var game = { mode: 'menu', day: 1, time: DAY_SECONDS, money: 0,
    sales: 0, expenses: 0, arrivals: 0, served: 0, missed: 0, burns: 0,
    ratingSum: 0, ratingCount: 0, spawnTimer: 1.2 };

  /* ---------- صوت بسيط ---------- */
  var actx = null;
  function buzz(ms) { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {} }
  function bell() { beep(1318, 0.14); setTimeout(function () { beep(988, 0.18); }, 130); }
  var noiseBuf = null, lastCrackle = 0, lastSizzle = 0;
  function noiseBurst(dur, freq, gain, q) {
    if (save.sound !== 'on') return;
    if (window.AUDIO) { window.AUDIO.noiseRaw(dur, freq, gain, q); return; }
    try {
      if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
      if (!noiseBuf) {
        var ln = Math.floor(actx.sampleRate * 0.4);
        noiseBuf = actx.createBuffer(1, ln, actx.sampleRate);
        var dd = noiseBuf.getChannelData(0);
        for (var ni = 0; ni < ln; ni++) dd[ni] = Math.random() * 2 - 1;
      }
      var src = actx.createBufferSource(); src.buffer = noiseBuf;
      var bp = actx.createBiquadFilter(); bp.type = 'bandpass';
      bp.frequency.value = freq; bp.Q.value = q || 0.9;
      var g = actx.createGain();
      g.gain.setValueAtTime(gain || 0.05, actx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0008, actx.currentTime + dur);
      src.connect(bp); bp.connect(g); g.connect(actx.destination);
      src.start(); src.stop(actx.currentTime + dur);
    } catch (e) {}
  }
  var master = null;
  function bus() {
    if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
    if (!master) {
      master = actx.createGain();
      master.gain.value = 0.85;
      var lp = actx.createBiquadFilter();
      lp.type = 'lowpass'; lp.frequency.value = 5200; lp.Q.value = 0.4;
      master.connect(lp); lp.connect(actx.destination);
    }
    return master;
  }
  function beep(freq, dur, type) {
    if (save.sound !== 'on') return;
    if (window.AUDIO) { window.AUDIO.toneRaw(freq, dur, type); return; }
    try {
      bus();
      var t0 = actx.currentTime;
      var o = actx.createOscillator(), g = actx.createGain();
      o.type = type || 'triangle'; o.frequency.value = freq;
      // طبقة تانية أوطى بأوكتاف تحت = صوت أعمق ومليان
      var o2 = actx.createOscillator(), g2 = actx.createGain();
      o2.type = 'sine'; o2.frequency.value = freq * 0.5;
      g2.gain.setValueAtTime(0.045, t0);
      g2.gain.exponentialRampToValueAtTime(0.001, t0 + dur * 1.15);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.1, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      o.connect(g); g.connect(master);
      o2.connect(g2); g2.connect(master);
      o.start(t0); o.stop(t0 + dur + 0.02);
      o2.start(t0); o2.stop(t0 + dur * 1.2);
    } catch (e) {}
  }
  // رنة الفلوس: نغمتين معدنيين قصيرين
  function coin() {
    if (save.sound !== 'on') return;
    beep(1180, 0.09, 'square');
    setTimeout(function () { beep(1560, 0.13, 'square'); }, 70);
    setTimeout(function () { beep(790, 0.16, 'sine'); }, 150);
  }

  /* ---------- الزبون ---------- */
  function makeCustomerModel(shirt, hat) {
    var g = new THREE.Group();
    var skin = mat(0xe0b48c);
    g.add(box(0.34, 0.6, 0.28, 0x3b3b46, 0, 0.3, 0));          // رجلين
    g.add(box(0.46, 0.52, 0.32, shirt, 0, 0.86, 0));            // جسم
    g.add(box(0.12, 0.44, 0.14, shirt, -0.29, 0.88, 0));        // دراع شمال
    g.add(box(0.12, 0.44, 0.14, shirt, 0.29, 0.88, 0));         // دراع يمين
    var head = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.3, 0.3), skin);
    head.position.set(0, 1.3, 0); g.add(head);
    g.add(box(0.34, 0.1, 0.32, hat, 0, 1.46, 0));               // طاقية
    var eyeMat = mat(0x2b2015);
    [-0.08, 0.08].forEach(function (x) {
      var e = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.045, 0.02), eyeMat);
      e.position.set(x, 1.32, 0.155); g.add(e);
    });
    return g;
  }

  function makeBubble() {
    var d = document.createElement('div');
    d.className = 'bub';
    var tx = document.createElement('span'); tx.className = 'tx';
    var bar = document.createElement('div'); bar.className = 'bar';
    var fill = document.createElement('i');
    bar.appendChild(fill); d.appendChild(tx); d.appendChild(bar);
    bubblesEl.appendChild(d);
    return { el: d, tx: tx, fill: fill };
  }

  var custSeq = 0;
  function spawnCustomer() {
    var free = [];
    for (var i = 0; i < Math.min(SEATS.length, tablesBuilt); i++) {
      var used = false;
      for (var j = 0; j < customers.length; j++) if (customers[j].seat === i) used = true;
      if (!used) free.push(i);
    }
    if (!free.length) return;
    var seat = free[Math.floor(Math.random() * free.length)];
    var pool = unlockedDishes(); var dish = pool[Math.floor(Math.random() * pool.length)];
    var mesh = buildCharacter({
      gender: Math.random() < 0.5 ? 'boy' : 'girl',
      outfit: OUTFITS[Math.floor(Math.random() * OUTFITS.length)].id
    });
    mesh.position.set(0, 0, 7.2);
    scene.add(mesh);
    var bl = makeBlob(0.42, 0.4); bl.position.set(0, 0.02, 7.2); scene.add(bl);
    var b = makeBubble();
    var tagEl = document.createElement('div');
    tagEl.className = 'tag';
    tagEl.textContent = CUSTOMER_NAMES[Math.floor(Math.random() * CUSTOMER_NAMES.length)];
    tagsEl.appendChild(tagEl);
    var c = {
      id: 'c' + (++custSeq), mesh: mesh, blob: bl, seat: seat, dish: dish, state: 'walk_in',
      x: 0, z: 7.2, patience: patienceFor(game.day), maxPatience: patienceFor(game.day),
      el: b.el, tx: b.tx, fill: b.fill, tagEl: tagEl, y: 0, wp: 0, path: SEATS[seat].path
    };
    customers.push(c);
    game.arrivals++;
    if (window.AUDIO) window.AUDIO.sfx('bell'); else bell();
  }

  function addServedPlate(c) {
    if (!window.buildDish) return;
    var t = TABLE_SPOTS[c.seat] || TABLE_SPOTS[0];
    var g = window.buildDish(c.dish, 'cooked');
    g.position.set(t[0] + 0.34, 0.80, t[1]);
    scene.add(g);
    c.plate = g;
  }

  function removeCustomer(c, angry) {
    scene.remove(c.mesh);
    if (c.blob) { scene.remove(c.blob); c.blob = null; }
    if (c.plate) { scene.remove(c.plate); c.plate = null; }
    if (c.el.parentNode) c.el.parentNode.removeChild(c.el);
    if (c.tagEl && c.tagEl.parentNode) c.tagEl.parentNode.removeChild(c.tagEl);
    var i = customers.indexOf(c);
    if (i >= 0) customers.splice(i, 1);
    // شيل تذكرته لو لسه موجودة
    for (var k = tickets.length - 1; k >= 0; k--) if (tickets[k].c === c) tickets.splice(k, 1);
    if (hand && hand.ticket && hand.ticket.c === c) { hand = null; refreshCarry(); }
    if (board && board.ticket && board.ticket.c === c) { board = null; showBoardItem(null); }
    for (var q = cooks.length - 1; q >= 0; q--) if (cooks[q].ticket && cooks[q].ticket.c === c) cooks.splice(q, 1);
    if (angry) { game.missed++; if (window.AUDIO) window.AUDIO.sfx('angry'); else beep(150, 0.25, 'square'); floatEmoji(c.x, 2.05, c.z, '😡'); }
  }

  /* ---------- تذاكر الطلبات ---------- */
  var ticketBars = [];
  function ticketState(t) {
    if (t.state === 'cooked') return 'جاهز';
    if (t.state === 'cooking') return 'على النار';
    if (t.state === 'board') return 'بيتقطع';
    return 'في المطبخ';
  }
  function refreshTickets() {
    var html = '';
    for (var i = 0; i < tickets.length; i++) {
      var t = tickets[i];
      var col = ('000000' + t.dish.color.toString(16)).slice(-6);
      var icons = '';
      var list = t.dish.ings || [];
      for (var m = 0; m < list.length; m++) icons += ingIcon(list[m]);
      html += '<div class="ticket"><div class="tt"><span class="dot" style="background:#' + col + '"></span>' +
        t.dish.name + ' <span class="st">' + ticketState(t) + '</span></div>' +
        (icons ? '<div class="ings">' + icons + '</div>' : '') +
        '<div class="tbar"><i style="width:100%"></i></div></div>';
    }
    elTickets.innerHTML = html;
    ticketBars = [];
    var els = elTickets.getElementsByTagName('i');
    for (var k = 0; k < els.length; k++) ticketBars.push(els[k]);
    updateTicketBars();
  }
  function updateTicketBars() {
    for (var i = 0; i < tickets.length; i++) {
      var b = ticketBars[i], c = tickets[i].c;
      if (!b || !c) continue;
      var r = Math.max(0, Math.min(1, c.patience / c.maxPatience));
      b.style.width = (r * 100) + '%';
      b.style.background = r > 0.5 ? '#5aa469' : (r > 0.25 ? '#e0b93c' : '#d1495b');
    }
  }

  /* ---------- الإيد: مكونة واحدة بس ---------- */
  var hand = null;        // { dish, ticket, stage: raw|chopped|cooked }
  var board = null;       // { dish, ticket, chop, done }
  var chopping = false, useHeld = false;
  var boardItem = null;
  var CHOP_TIME = 1.35;

  function refreshCarry() {
    hands.visible = !!hand;
    if (hand) {
      elCarry.classList.remove('hidden');
      var lbl = hand.dish.name;
      if (hand.stage === 'raw') { var ig = ingOf(hand.dish); if (ig) lbl = ig.name; }
      if (hand.stage === 'chopped') lbl += ' — متقطع';
      if (hand.stage === 'cooked') lbl += ' — جاهز';
      elCarryName.textContent = lbl;
      heldItem.visible = true;
      if (hand.key !== hand.dish.id + '|' + hand.stage) {
        hand.key = hand.dish.id + '|' + hand.stage;
        setHeld(hand.dish, hand.stage);
      }
    } else {
      elCarry.classList.add('hidden');
      heldItem.visible = false;
    }
  }

  function showBoardItem(dish, chopped) {
    if (boardItem) { scene.remove(boardItem); boardItem = null; }
    if (!dish) return;
    var g = window.buildDish ? window.buildDish(dish, chopped ? 'chopped' : 'raw') : new THREE.Group();
    g.rotation.y = 0.6;
    g.position.set(BOARD.x, 1.0, BOARD.z);
    scene.add(g);
    boardItem = g;
  }

  var chopStage = 0;
  function updateChop(dt) {
    if (!chopping || !board || board.done) return;
    board.chop += dt / CHOP_TIME;
    var st2 = board.chop > 0.66 ? 2 : (board.chop > 0.33 ? 1 : 0);
    if (st2 !== chopStage) {
      chopStage = st2;
      showBoardItem(board.dish, st2 + 1);
      noiseBurst(0.07, 2100, 0.07, 1.4);
      beep(760, 0.03);
    }
    if (board.chop >= 1) {
      board.chop = 1; board.done = true; chopping = false;
      showBoardItem(board.dish, true);
      beep(900, 0.08);
      toast('خلص التقطيع — شيله');
      refreshTickets();
    }
  }

  /* ---------- الطبخ: حط → اقلب → شيل ---------- */
  var COOK_DUR = 2.9, READY_WINDOW = 3.2, FLIP_AT = 0.4, FLIP_END = 0.8;
  var PAN_X = [0.7, -0.7];
  var panFire = [0, 0];   // ثواني النار في كل طاسة
  var cooks = [];
  var panFood = [];
  var panFlame = [];
  for (var pi = 0; pi < 2; pi++) {
    var pf = new THREE.Group();
    pf.position.set(PAN_X[pi], 1.02, -5.0);
    pf.visible = false;
    scene.add(pf);
    panFood.push(pf);
    var fl = new THREE.Group();
    var outer = new THREE.Mesh(new THREE.ConeGeometry(0.135, 0.34, 7),
      new THREE.MeshBasicMaterial({ color: 0xff7a1e }));
    outer.position.y = 0.17; fl.add(outer);
    var inner = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.2, 6),
      new THREE.MeshBasicMaterial({ color: 0xffd54a }));
    inner.position.y = 0.10; fl.add(inner);
    var ember = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 4),
      new THREE.MeshBasicMaterial({ color: 0xffb040 }));
    ember.position.set(0.05, 0.02, 0.03); fl.add(ember);
    fl.position.set(PAN_X[pi], 1.22, -5.0);
    fl.visible = false;
    scene.add(fl);
    panFlame.push(fl);
  }

  function cookAt(slot) {
    for (var i = 0; i < cooks.length; i++) if (cooks[i].slot === slot) return cooks[i];
    return null;
  }
  function freeTicketForRaw() {
    for (var i = 0; i < tickets.length; i++) if (tickets[i].state === 'queued') return tickets[i];
    return null;
  }
  function ingOf(dish) {
    for (var i = 0; i < INGREDIENTS.length; i++) if (INGREDIENTS[i].id === dish.ing) return INGREDIENTS[i];
    return null;
  }
  function stockOf(ing) { return (rest.stock && rest.stock[ing]) || 0; }
  function totalStock() {
    var n = 0;
    for (var i = 0; i < INGREDIENTS.length; i++) n += stockOf(INGREDIENTS[i].id);
    return n;
  }

  function startCook(slot) {
    if (panFire[slot] > 0) { toast('الطاسة فيها نار — طفّيها الأول'); return; }
    if (cookAt(slot) || !hand || hand.stage !== 'chopped') return;
    var t = hand.ticket;
    if (t) t.state = 'cooking';
    cooks.push({ slot: slot, dish: hand.dish, ticket: t, t: 0, flipped: false, ready: false, burn: 0 });
    hand = null;
    panFood[slot].visible = true;
    while (panFood[slot].children.length) panFood[slot].remove(panFood[slot].children[0]);
    if (window.buildDish) panFood[slot].add(window.buildDish(hand ? hand.dish : (t ? t.dish : null), 'cooked', { plate: false }));
    panFood[slot].scale.set(1.2, 1.2, 1.2);
    beep(420, 0.08);
    refreshCarry(); refreshTickets();
  }

  var stains = [], stainMat = null, stainGeo = null;
  var floorFires = [];
  var hurtT = 0;
  function spawnFloorFire(x, z) {
    if (floorFires.length >= 3) return;
    var g = new THREE.Group();
    g.position.set(x, 0.02, z);
    function cone(r, h, col, px, py, pz) {
      var m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), new THREE.MeshBasicMaterial({ color: col }));
      m.position.set(px || 0, py || 0, pz || 0);
      g.add(m);
      return m;
    }
    cone(0.17, 0.44, 0xff7a1e, 0, 0.22, 0);
    cone(0.1, 0.28, 0xffd54a, 0, 0.14, 0);
    cone(0.13, 0.32, 0xff9a3a, 0.13, 0.16, 0.07);
    var gl = new THREE.Mesh(new THREE.CircleGeometry(0.36, 12),
      new THREE.MeshBasicMaterial({ color: 0xffb050, transparent: true, opacity: 0.32 }));
    gl.rotation.x = -Math.PI / 2; gl.position.y = 0.004; g.add(gl);
    scene.add(g);
    floorFires.push({ x: x, z: z, t: 7, mesh: g });
    beep(180, 0.2, 'sawtooth'); buzz(60);
  }
  function clearFloorFire(f) {
    scene.remove(f.mesh);
    var i = floorFires.indexOf(f);
    if (i >= 0) floorFires.splice(i, 1);
  }
  function clearFloorFires() {
    for (var i = floorFires.length - 1; i >= 0; i--) scene.remove(floorFires[i].mesh);
    floorFires.length = 0;
  }
  function hurtPlayer() {
    if (hurtT > 0) return;
    hurtT = 2.2;
    buzz(70); beep(110, 0.22, 'sawtooth');
    toast('النار حرقتك! ابعد عنها');
    var fl = document.getElementById('hurtFlash');
    if (fl) { fl.classList.add('on'); setTimeout(function () { fl.classList.remove('on'); }, 280); }
  }
  function updateFloorFires(dt) {
    if (hurtT > 0) hurtT -= dt;
    for (var i = floorFires.length - 1; i >= 0; i--) {
      var f = floorFires[i];
      f.t -= dt;
      var kk = 1 + Math.sin(performance.now() * 0.012 + i * 2) * 0.1;
      f.mesh.scale.set(kk, 1 + Math.sin(performance.now() * 0.02 + i) * 0.18, kk);
      if (f.t <= 0) {
        addStain(f.x, f.z);
        game.money = Math.max(0, game.money - 10);
        toast('النار على الأرض كلت ١٠ جنيه');
        beep(140, 0.3, 'sawtooth');
        var sx = f.x + (Math.random() - 0.5) * 1.8, sz = f.z + (Math.random() - 0.5) * 1.4;
        clearFloorFire(f);
        spawnFloorFire(sx, sz);
        continue;
      }
      var d = Math.sqrt((player.x - f.x) * (player.x - f.x) + (player.z - f.z) * (player.z - f.z));
      if (d < 0.62) hurtPlayer();
    }
  }
  function addStain(x, z) {
    if (stains.length >= 6) return;
    if (!stainGeo) stainGeo = new THREE.CircleGeometry(0.3, 10);
    if (!stainMat) stainMat = new THREE.MeshLambertMaterial({ color: 0x4a2f1c, transparent: true, opacity: 0.7 });
    var m = new THREE.Mesh(stainGeo, stainMat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.019, z);
    scene.add(m);
    stains.push({ mesh: m, x: x, z: z });
  }
  function clearStain(st) {
    scene.remove(st.mesh);
    var i = stains.indexOf(st);
    if (i >= 0) stains.splice(i, 1);
  }
  function clearStains() {
    for (var i = stains.length - 1; i >= 0; i--) scene.remove(stains[i].mesh);
    stains.length = 0;
  }
  function burnCook(c) {
    panFood[c.slot].visible = false;
    if (panFlame[c.slot]) panFlame[c.slot].visible = false;
    game.burns++;
    buzz(80);
    beep(180, 0.3, 'sawtooth');
    addStain(PAN_X[c.slot] + (Math.random() - 0.5) * 0.6, -3.75 + Math.random() * 0.5);
    panFire[c.slot] = 5;
    toast(c.flipped ? 'احترق وولّع! طفّي النار بسرعة' : 'احترق وولّع! كنت لازم تقلبه');
  }

  function updateCook(dt) {
    for (var i = cooks.length - 1; i >= 0; i--) {
      var c = cooks[i];
      var dur = cookDuration();
      if (!c.ready) {
        c.t += dt;
        var p = c.t / dur;
        if (!c.flipped && p >= FLIP_END) { burnCook(c); cooks.splice(i, 1); continue; }
        if (p >= 1) { c.ready = true; c.t = dur; beep(880, 0.12); }
        var sc = 1.15 + 0.4 * Math.min(1, p);
        panFood[c.slot].scale.set(sc, sc, sc);
      } else {
        c.burn += dt;
        if (!c.warned && c.burn > READY_WINDOW * 0.55) {
          c.warned = true;
          beep(1040, 0.07); setTimeout(function () { beep(1040, 0.07); }, 130);
          buzz(40); toast('هيحترق! شيله بسرعة');
        }
        if (c.burn >= READY_WINDOW) { burnCook(c); cooks.splice(i, 1); continue; }
      }
    }
    for (var f = 0; f < panFlame.length; f++) {
      var cc = cookAt(f);
      var on = !!(cc && cc.ready && cc.burn > 1.2) || panFire[f] > 0;
      panFlame[f].visible = on;
      if (on) {
        var big = panFire[f] > 0 ? 1.9 : 1;
        var k2 = big * (1 + Math.sin(performance.now() * 0.02) * 0.18);
        panFlame[f].scale.set(k2, big * (1 + Math.sin(performance.now() * 0.03) * 0.3), k2);
      }
    }
    for (var pf = 0; pf < panFire.length; pf++) {
      if (panFire[pf] <= 0) continue;
      panFire[pf] -= dt;
      if (panFire[pf] > 0) continue;
      panFire[pf] = 0;
      var other = -1;
      for (var q = 0; q < panFire.length; q++) if (q !== pf && panFire[q] <= 0) other = q;
      addStain(PAN_X[pf] + (Math.random() - 0.5) * 0.7, -3.7 + Math.random() * 0.5);
      if (other >= 0 && cookAt(other)) {
        panFire[other] = 5;
        toast('النار انتشرت للطاسة التانية!');
        beep(160, 0.3, 'sawtooth'); buzz(120);
      } else if (other >= 0) {
        panFire[other] = 5;
        toast('النار انتشرت!');
        beep(160, 0.3, 'sawtooth'); buzz(120);
      } else {
        game.money = Math.max(0, game.money - 15);
        toast('النار كلت ١٥ جنيه');
        beep(140, 0.35, 'sawtooth');
      }
      spawnFloorFire(PAN_X[pf] + (Math.random() - 0.5) * 0.5, -3.95);
    }
    stoveGlow.visible = cooks.length > 0 && Math.sin(performance.now() * 0.02) > -0.3;
    updateSmoke(dt);
  }

  function takeFromPan(slot) {
    var c = cookAt(slot);
    if (!c || !c.ready) return;
    var t = c.ticket;
    if (t) t.state = 'cooked';
    hand = { dish: c.dish, ticket: t, stage: 'cooked' };
    cooks.splice(cooks.indexOf(c), 1);
    panFood[slot].visible = false;
    if (panFlame[slot]) panFlame[slot].visible = false;
    refreshCarry(); refreshTickets();
    beep(700, 0.1);
  }

  /* ---------- دخان لما الأكل يقرّب يحترق ---------- */
  var smoke = [];
  for (var si = 0; si < 8; si++) {
    var sp = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 5),
      new THREE.MeshBasicMaterial({ color: 0x9a9a9a, transparent: true, opacity: 0 }));
    sp.visible = false;
    scene.add(sp);
    smoke.push({ m: sp, life: 0, slot: 0 });
  }
  var smokeTimer = 0;
  function updateSmoke(dt) {
    var burning = -1;
    for (var i = 0; i < cooks.length; i++) {
      var c = cooks[i];
      if (c.ready && c.burn > 0.6) burning = c.slot;
    }
    smokeTimer -= dt;
    if (burning >= 0 && smokeTimer <= 0) {
      smokeTimer = 0.22;
      for (var k = 0; k < smoke.length; k++) {
        if (smoke[k].life <= 0) {
          smoke[k].life = 1.1;
          smoke[k].slot = burning;
          smoke[k].m.position.set(PAN_X[burning] + (Math.random() - 0.5) * 0.12, 1.3, -5.0);
          smoke[k].m.visible = true;
          beep(220, 0.09, 'sawtooth');
          break;
        }
      }
    }
    for (var j = 0; j < smoke.length; j++) {
      var s2 = smoke[j];
      if (s2.life <= 0) continue;
      s2.life -= dt;
      s2.m.position.y += dt * 0.55;
      var op = Math.max(0, s2.life / 1.1) * 0.55;
      s2.m.material.opacity = op;
      s2.m.scale.setScalar(1 + (1.1 - s2.life) * 0.7);
      if (s2.life <= 0) s2.m.visible = false;
    }
  }

  /* ---------- أقرب حاجة صالحة للإيد ---------- */
  function dist2(x, z) { return Math.sqrt(Math.pow(player.x - x, 2) + Math.pow(player.z - z, 2)); }

  function nearestTarget() {
    var best = null, bestD = 1e9;
    function consider(t, x, z, r) {
      var d = dist2(x, z);
      if (d < r && d < bestD) { best = t; bestD = d; }
    }
    consider({ type: 'stove', slot: stoveSlot() }, 0, -4.6, 1.9);
    consider({ type: 'board' }, BOARD.x, BOARD.z, 1.9);
    consider({ type: 'fridge' }, 5.0, -4.6, 1.9);
    consider({ type: 'computer' }, COMPUTER.x, COMPUTER.z, 1.8);
    for (var i = 0; i < customers.length; i++) {
      var c = customers[i];
      if (c.state !== 'wait_order' && c.state !== 'wait_food') continue;
      consider({ type: 'customer', c: c }, c.x, c.z, 2.4);
    }
    for (var ffi = 0; ffi < floorFires.length; ffi++) {
      consider({ type: 'floorfire', f: floorFires[ffi] }, floorFires[ffi].x, floorFires[ffi].z, 1.7);
    }
    for (var si = 0; si < stains.length; si++) {
      consider({ type: 'stain', s: stains[si] }, stains[si].x, stains[si].z, 1.35);
    }
    return best;
  }

  function stoveSlot() {
    var n = cookSlots(), best = 0, bd = 1e9;
    for (var i = 0; i < n; i++) {
      var d = Math.abs(player.x - PAN_X[i]);
      if (d < bd) { bd = d; best = i; }
    }
    return best;
  }

  function promptFor(t) {
    if (!t) return '';
    if (t.type === 'stain') return 'بقعة على الأرض — دوس استخدم تنضفها';
    if (t.type === 'floorfire') return 'نار على الأرض! دوس استخدم تطفّيها';
    if (t.type === 'computer') return 'دوس استخدم تفتح الكمبيوتر';
    if (t.type === 'fridge') {
      if (hand) return 'إيدك مليانة — خلّص اللي في إيدك';
      var ft = freeTicketForRaw();
      if (!ft) return 'مفيش طلبات — خد طلب من الزبون الأول';
      var ig = ingOf(ft.dish);
      if (stockOf(ft.dish.ing) <= 0) return 'مفيش ' + (ig ? ig.name : 'مكونات') + ' — اشتري من الكمبيوتر';
      return 'دوس استخدم تاخد ' + (ig ? ig.name : 'المكونة');
    }
    if (t.type === 'board') {
      if (board && !board.done) return 'دوس وفضل دايس تقطع… ' + Math.round(board.chop * 100) + '%';
      if (board && board.done) return 'دوس استخدم تشيل اللي اتقطع';
      if (hand && hand.stage === 'raw') return 'دوس استخدم تحطه على اللوح';
      if (hand) return 'اللي في إيدك مش محتاج تقطيع';
      return 'لوح التقطيع — هات مكونة من التلاجة';
    }
    if (t.type === 'stove') {
      if (panFire[t.slot] > 0) return 'النار! دوس استخدم تطفّيها';
      var ck = cookAt(t.slot);
      if (ck) {
        if (ck.ready) return 'جاهز! دوس استخدم تشيله';
        var pp = ck.t / cookDuration();
        if (!ck.flipped && pp >= FLIP_AT) return 'اقلبها! دوس استخدم';
        return 'بيستوي… ' + Math.round(pp * 100) + '%';
      }
      if (hand && hand.stage === 'chopped') return 'دوس استخدم تحط ' + hand.dish.name + ' في الطاسة';
      if (hand) return 'لازم تقطعه على اللوح الأول';
      return 'هات مكونة متقطعة الأول';
    }
    var c = t.c;
    if (c.state === 'wait_order') return 'دوس استخدم تاخد الطلب';
    if (hand && hand.stage === 'cooked') {
      if (hand.dish.id === c.dish.id) return 'دوس استخدم تقدم الأكل';
      return 'ده مش طلبه';
    }
    return 'مستني الأكل — اطبخه الأول';
  }

  function doAction() {
    if (game.mode !== 'play') return;
    var t = nearestTarget();
    if (!t) return;
    if (t.type === 'floorfire') {
      addStain(t.f.x, t.f.z); clearFloorFire(t.f);
      toast('طفيتها'); beep(420, 0.1); buzz(30); noiseBurst(0.2, 1200, 0.06);
      return;
    }
    if (t.type === 'stain') { clearStain(t.s); beep(340, 0.08); buzz(20); return; }
    if (t.type === 'computer') { openComputer(); return; }

    if (t.type === 'fridge') {
      if (hand) { toast('إيدك مليانة'); return; }
      var ft = freeTicketForRaw();
      if (!ft) { toast('مفيش طلبات'); return; }
      var ig = ingOf(ft.dish);
      var have = stockOf(ft.dish.ing);
      if (have <= 0) {
        if (totalStock() === 0 && game.money < (ig ? ig.price : 99)) {
          rest.stock[ft.dish.ing] = 1;
          toast('صاحب المطعم جابلك ' + (ig ? ig.name : 'مكونات'));
        } else {
          toast('مفيش ' + (ig ? ig.name : 'مكونات') + ' — اشتري من الكمبيوتر');
          beep(200, 0.2, 'square');
          return;
        }
      } else rest.stock[ft.dish.ing] = have - 1;
      persist();
      hand = { dish: ft.dish, ticket: ft, stage: 'raw' };
      refreshCarry(); updateHUD();
      beep(560, 0.07);
      return;
    }

    if (t.type === 'board') {
      if (board && !board.done) return;
      if (board && board.done) {
        if (hand) { toast('إيدك مليانة'); return; }
        hand = { dish: board.dish, ticket: board.ticket, stage: 'chopped' };
        board = null;
        showBoardItem(null);
        refreshCarry();
        beep(700, 0.08);
        return;
      }
      if (hand && hand.stage === 'raw') {
        board = { dish: hand.dish, ticket: hand.ticket, chop: 0, done: false };
        chopStage = 0;
        if (hand.ticket) hand.ticket.state = 'board';
        hand = null;
        showBoardItem(board.dish, false);
        refreshCarry(); refreshTickets();
        beep(420, 0.06);
        toast('دوس وفضل دايس تقطع');
      }
      return;
    }

    if (t.type === 'stove') {
      if (panFire[t.slot] > 0) {
        panFire[t.slot] = 0;
        if (panFlame[t.slot]) panFlame[t.slot].visible = false;
        addStain(PAN_X[t.slot] + (Math.random() - 0.5) * 0.5, -3.7 + Math.random() * 0.4);
        toast('طفيتها — بس سابت بقعة');
        beep(420, 0.12); buzz(30);
        return;
      }
      var ck = cookAt(t.slot);
      if (ck) {
        if (ck.ready) { takeFromPan(t.slot); return; }
        if (!ck.flipped) {
          if (ck.t / cookDuration() >= FLIP_AT) {
            ck.flipped = true; beep(620, 0.08); toast('قلبتها');
            var pm = panMeshes[t.slot];
            if (pm) pm.userData.flip = 0.45;
            floatEmoji(camera.position.x, 1.5, camera.position.z - 0.6, '🔥');
          }
          else toast('استنى شوية… لسه مش وقت القلب');
        }
        return;
      }
      if (!hand || hand.stage !== 'chopped') { toast(hand ? 'لازم تقطعه على اللوح' : 'هات مكونة من التلاجة'); return; }
      startCook(t.slot);
      return;
    }

    var c = t.c;
    if (c.state === 'wait_order') {
      var tk = { c: c, dish: c.dish, state: 'queued' };
      tickets.push(tk);
      c.state = 'wait_food';
      c.patience = patienceFor(game.day); c.maxPatience = c.patience;
      beep(560, 0.08);
      refreshTickets();
      return;
    }
    if (c.state === 'wait_food') {
      if (!hand || hand.stage !== 'cooked') return;
      if (hand.dish.id !== c.dish.id) { toast('ده مش طلبه'); return; }
      var price = c.dish.price;
      game.money += price;
      game.sales += price;
      game.served++;
      var leftRatio = Math.max(0, c.patience / c.maxPatience);
      game.ratingSum += 0.5 + 0.5 * leftRatio;
      game.ratingCount++;
      for (var i = tickets.length - 1; i >= 0; i--) if (tickets[i].c === c) tickets.splice(i, 1);
      hand = null; refreshCarry(); refreshTickets();
      addServedPlate(c);
      floatEmoji(c.x, 2.05, c.z, leftRatio > 0.6 ? '😍' : '😊');
      if (leftRatio > 0.85) setTimeout(function () { floatEmoji(c.x, 2.2, c.z, '⭐'); }, 260);
      setMood(c.mesh, false);
      var thanks = ['تسلم إيدك!', 'شكرًا يا شيف!', 'الله ينور!', 'ريحتها تجنن!', 'أخيرًا!', 'جاي تاني أكيد'];
      sayText(c.x, c.mesh.position.y + 2.95, c.z, thanks[Math.floor(Math.random() * thanks.length)]);
      c.state = 'eat';
      c.eatT = 2.4;
      c.hopT = 0.5;
      coin();
      buzz(22);
      toast('+' + price + ' جنيه');
      updateHUD();
      persistRest();
    }
  }

  /* ---------- تحديث الزباين ---------- */
  function moveTo(c, tx, tz, speed, dt) {
    var dx = tx - c.x, dz = tz - c.z;
    var d = Math.sqrt(dx * dx + dz * dz);
    if (d < 0.04) return true;
    var step = Math.min(d, speed * dt);
    c.x += dx / d * step;
    c.z += dz / d * step;
    return false;
  }

  function setMood(mesh, sad) {
    if (!mesh || !mesh.userData) return;
    var ms = mesh.userData.mouthSmile, md = mesh.userData.mouthSad;
    if (!ms || !md) return;
    if (ms.visible === !sad) return;
    ms.visible = !sad; md.visible = sad;
  }
  function updateCustomers(dt) {
    for (var i = customers.length - 1; i >= 0; i--) {
      var c = customers[i];
      var s = SEATS[c.seat];
      if (c.state === 'walk_in') {
        var tx = s.x, tz = s.z;
        if (c.wp < s.path.length) { tx = s.path[c.wp][0]; tz = s.path[c.wp][1]; }
        var arrived = steer(c, tx, tz, 1.9, dt);
        if (arrived && c.wp < s.path.length) { c.wp++; arrived = false; }
        c.mesh.position.set(c.x, 0, c.z);
        if (c.blob) c.blob.position.set(c.x, 0.02, c.z);
        c.mesh.rotation.y = Math.atan2(s.x - c.x, s.z - c.z);
        c.mesh.visible = Math.hypot(c.x - player.x, c.z - player.z) > 1.0;
        if (arrived) {
          c.x = s.x; c.z = s.z;
          c.state = 'wait_order';
          setPose(c.mesh, 'sit');
          c.mesh.position.set(s.x, -0.21, s.z);
          c.mesh.rotation.y = s.rot;
        }
      } else if (c.state === 'wait_order' || c.state === 'wait_food') {
        var pr2 = c.patience / c.maxPatience;
        setMood(c.mesh, pr2 < 0.35);
        if (pr2 < 0.55) {
          var nn = performance.now() * 0.001;
          c.mesh.rotation.y = s.rot + Math.sin(nn * 3.4) * 0.13 * (1 - pr2);
          c.mesh.position.y = -0.21 + Math.abs(Math.sin(nn * 4.2)) * 0.012 * (1 - pr2);
        } else {
          c.mesh.rotation.y = s.rot;
          c.mesh.position.y = -0.21;
        }
        c.patience -= dt;
        if (c.patience <= 0) { removeCustomer(c, true); continue; }
      } else if (c.state === 'eat') {
        c.eatT -= dt;
        if (c.hopT > 0) {
          c.hopT -= dt;
          var hk = Math.max(0, c.hopT / 0.5);
          c.mesh.position.y = -0.21 + Math.sin((1 - hk) * Math.PI) * 0.13;
        } else c.mesh.position.y = -0.21;
        if (c.eatT <= 0) {
          c.state = 'walk_out';
          c.wp = 0;
          c.outPath = SEATS[c.seat].path.slice().reverse().concat([[0, 7.6]]);
        }
      } else if (c.state === 'walk_out') {
        var ox = 0, oz = 7.6;
        if (c.wp < c.outPath.length) { ox = c.outPath[c.wp][0]; oz = c.outPath[c.wp][1]; }
        var gone = steer(c, ox, oz, 2.2, dt);
        if (gone && c.wp < c.outPath.length) { c.wp++; gone = false; }
        c.mesh.position.set(c.x, 0, c.z);
        if (c.blob) c.blob.position.set(c.x, 0.02, c.z);
        c.mesh.rotation.y = Math.atan2(ox - c.x, oz - c.z);
        c.mesh.visible = Math.hypot(c.x - player.x, c.z - player.z) > 1.0;
        if (gone) { removeCustomer(c, false); continue; }
      }
      if (c.state === 'eat' && c.mesh.userData.arms) {
        var ep = Math.sin(performance.now() * 0.004) * 0.18;
        c.mesh.userData.arms[1].rotation.x = -1.05 + ep;
        c.mesh.userData.arms[0].rotation.x = -0.5;
      }
      var walking = (c.state === 'walk_in' || c.state === 'walk_out');
      if (walking) {
        c.phase = (c.phase || 0) + dt * 8.2;
        var sw = Math.sin(c.phase);
        var ud = c.mesh.userData;
        if (ud.legs) {
          ud.legs[0].rotation.x = sw * 0.62;
          ud.legs[1].rotation.x = -sw * 0.62;
          if (ud.legs[0].userData.knee) ud.legs[0].userData.knee.rotation.x = Math.max(0, -sw) * 0.7;
          if (ud.legs[1].userData.knee) ud.legs[1].userData.knee.rotation.x = Math.max(0, sw) * 0.7;
        }
        if (ud.arms) {
          ud.arms[0].rotation.x = -sw * 0.55;
          ud.arms[1].rotation.x = sw * 0.55;
        }
        c.mesh.position.y = Math.abs(Math.sin(c.phase)) * 0.035;
      }
      updateBubble(c);
    }
  }

  var projV = new THREE.Vector3();
  var tagV = new THREE.Vector3();

  function updateNameTag(c) {
    if (!c.tagEl) return;
    var dx = c.x - player.x, dz = c.z - player.z;
    var dist = Math.sqrt(dx * dx + dz * dz);
    if (dist > 3.0) { c.tagEl.style.display = 'none'; return; }
    var seated = (c.state === 'wait_order' || c.state === 'wait_food' || c.state === 'eat');
    tagV.set(c.x, c.mesh.position.y + (seated ? 2.42 : 2.45), c.z).project(camera);
    if (tagV.z > 1) { c.tagEl.style.display = 'none'; return; }
    c.tagEl.style.display = 'block';
    var tlx = (tagV.x * 0.5 + 0.5) * window.innerWidth;
    var tly = (-tagV.y * 0.5 + 0.5) * window.innerHeight;
    tlx = Math.max(46, Math.min(window.innerWidth - 46, tlx));
    tly = Math.max(76, Math.min(window.innerHeight - 40, tly));
    c.tagEl.style.left = tlx + 'px';
    c.tagEl.style.top = tly + 'px';
    var a = Math.max(0, Math.min(1, (3.0 - dist) / 1.1));
    c.tagEl.style.opacity = a.toFixed(2);
    c.tagEl.style.fontSize = (10 + a * 4).toFixed(0) + 'px';
  }

  function updateBubble(c) {
    updateNameTag(c);
    if (!c.el) return;
    if (c.state === 'walk_in' || c.state === 'walk_out') { c.el.style.display = 'none'; return; }
    projV.set(c.x, c.mesh.position.y + 2.0, c.z);
    projV.project(camera);
    if (projV.z > 1 || projV.z < -1) { c.el.style.display = 'none'; return; }
    c.el.style.display = 'block';
    var blx = (projV.x * 0.5 + 0.5) * window.innerWidth;
    var bly = (-projV.y * 0.5 + 0.5) * window.innerHeight;
    blx = Math.max(52, Math.min(window.innerWidth - 52, blx));
    bly = Math.max(96, Math.min(window.innerHeight - 30, bly));
    c.el.style.left = blx + 'px';
    c.el.style.top = bly + 'px';
    var pct = Math.max(0, c.patience / c.maxPatience);
    var who = c.tagEl ? (c.tagEl.textContent || '') : '';
    if (c.state === 'wait_order') {
      c.tx.textContent = who ? (who + ' عايز يطلب') : 'عايز يطلب';
    } else if (c.state === 'eat') {
      c.tx.textContent = 'لذيذ! 😋';
    } else {
      c.tx.textContent = (who ? who + ': ' : '') + 'مستني ' + c.dish.name;
    }
    c.fill.style.width = (pct * 100) + '%';
    if (pct < 0.3) c.el.classList.add('late'); else c.el.classList.remove('late');
  }

  /* ---------- واجهة اللعب ---------- */
  function updateGoal() {
    var el = $('hGoal');
    if (!el) return;
    var waiting = 0, ready = 0, pending = 0, i;
    for (i = 0; i < customers.length; i++) if (customers[i].state === 'wait_order') waiting++;
    for (i = 0; i < cooks.length; i++) if (cooks[i].ready) ready++;
    for (i = 0; i < tickets.length; i++) if (tickets[i].state === 'queued') pending++;
    var g;
    var eating = false;
    for (var ei = 0; ei < customers.length; ei++) if (customers[ei].state === 'eat') { eating = true; break; }
    if (hand && hand.stage === 'cooked') g = 'قدّم الأكل للزبون';
    else if (ready) g = 'شيل الأكل من الطاسة بسرعة';
    else if (hand && hand.stage === 'raw') g = 'قطّع المكونة على اللوح';
    else if (hand && hand.stage === 'chopped') g = 'حط المكونة في الطاسة';
    else if (board && !board.done) g = 'دوس وفضل دايس عشان تقطع';
    else if (board && board.done) g = 'شيل اللي اتقطع من اللوح';
    else if (pending) {
      var ft = freeTicketForRaw();
      if (ft && stockOf(ft.dish.ing) <= 0) g = 'اشتري مكونات من الكمبيوتر';
      else g = 'هات مكونة من التلاجة';
    } else if (waiting) g = 'روح للزبون وخد الطلب';
    else if (eating) g = 'الزبون بياكل — استنى اللي بعده';
    else g = 'استنى زبون يدخل…';
    if (el.textContent !== g) el.textContent = g;
  }

  function updateHUD() {
    elMoney.textContent = game.money;
    elServed.textContent = game.served;
    var st = $('hStock');
    if (st) st.textContent = totalStock();
    var dayEl = $('hDay');
    if (dayEl) dayEl.textContent = game.day;
    var t = Math.max(0, Math.ceil(game.time));
    var m = Math.floor(t / 60), s = t % 60;
    elTime.textContent = m + ':' + (s < 10 ? '0' + s : s);
    var pt = $('pillTime');
    if (pt) pt.classList.toggle('low', game.time <= 45);
  }

  var toastEl = null, toastTimer = 0;
  function toast(msg) {
    if (!toastEl) { toastEl = document.createElement('div'); toastEl.className = 'toast'; document.body.appendChild(toastEl); }
    toastEl.textContent = msg;
    toastEl.style.display = 'block';
    toastTimer = 1.2;
  }

  /* ---------- شاشات ---------- */
  var SCREENS = ['menu', 'slotsScreen', 'customize', 'settings', 'end', 'comp', 'tutorial'];
  function showScreen(id) {
    SCREENS.forEach(function (s) { $(s).classList.toggle('hidden', s !== id); });
  }
  function hideAllScreens() { SCREENS.forEach(function (s) { $(s).classList.add('hidden'); }); }

  function clearDay() {
    customers.slice().forEach(function (c) { removeCustomer(c, false); });
    tickets.length = 0;
    hand = null; board = null; chopping = false;
    showBoardItem(null);
    cooks.length = 0;
    for (var ci = 0; ci < panFood.length; ci++) panFood[ci].visible = false;
    for (var fi = 0; fi < panFlame.length; fi++) panFlame[fi].visible = false;
    clearStains();
    clearFloorFires();
    hurtT = 0;
    panFire[0] = 0; panFire[1] = 0;
    if (stoveGlow) stoveGlow.visible = false;
    game.time = DAY_SECONDS;
    game.sales = 0; game.expenses = 0; game.arrivals = 0; game.served = 0; game.missed = 0;
    game.burns = 0; game.ratingSum = 0; game.ratingCount = 0;
    game.spawnTimer = 0.5;
    player.x = 0; player.z = -3.6; player.yaw = Math.PI; player.pitch = -0.02;
    hideAllScreens();
    hudEl.classList.remove('hidden');
    refreshTickets(); refreshCarry(); updateHUD();
  }

  function startGame() {
    if (window.AUDIO) window.AUDIO.music('play');
    game.mode = 'play';
    game.day = rest.day || 1;
    game.money = rest.money || 0;
    refreshSign();
    clearDay();
  }

  function nextDay() {
    game.mode = 'play';
    game.day += 1;
    persistRest();
    clearDay();
  }

  function endGame() {
    if (window.AUDIO) { window.AUDIO.music('menu'); window.AUDIO.sfx('dayEnd'); }
    game.mode = 'end';
    if ($('helpBtn')) $('helpBtn').classList.add('hidden');
    if (toastEl) toastEl.style.display = 'none';
    hudEl.classList.add('hidden');
    var stillInside = 0;
    customers.forEach(function (c) {
      if (c.state === 'wait_order' || c.state === 'wait_food' || c.state === 'walk_in') stillInside++;
    });
    customers.slice().forEach(function (c) { removeCustomer(c, false); });
    game.expenses += RENT + stains.length * 6;
    var net = game.sales - game.expenses;
    $('eSales').textContent = game.sales + ' جنيه';
    $('eExpenses').textContent = game.expenses + ' جنيه';
    $('eNet').textContent = net + ' جنيه';
    $('eArrivals').textContent = game.arrivals;
    $('eServed').textContent = game.served;
    $('eMissed').textContent = game.missed;
    $('eInside').textContent = stillInside;
    var stars = 0;
    if (game.ratingCount > 0) stars = (game.ratingSum / game.ratingCount) * 5 - game.burns * 0.3;
    stars = Math.max(0, Math.min(5, stars));
    $('eRating').textContent = game.ratingCount ? (Math.round(stars * 10) / 10) + ' من 5' : '—';
    var tot = game.served + game.missed + game.burns;
    var ratio = tot > 0 ? game.served / tot : 0;
    var starsN = 0;
    if (game.served >= 1) starsN = 1;
    if (game.served >= 3 && ratio >= 0.5) starsN = 2;
    if (game.served >= 5 && ratio >= 0.75) starsN = 3;
    if ($('eStars')) {
      var sh = '';
      for (var si2 = 0; si2 < 3; si2++) sh += si2 < starsN ? '<b>★</b>' : '★';
      $('eStars').innerHTML = sh;
    }
    var beforeUnlock = nextUnlock();
    rest.stars = (rest.stars || 0) + starsN;
    rest.starsDays = rest.starsDays || {};
    var prevStars = rest.starsDays[game.day] || 0;
    if (starsN > prevStars) rest.starsDays[game.day] = starsN;
    var afterUnlock = nextUnlock();
    var unlockedNow = (beforeUnlock && afterUnlock && beforeUnlock.dish.id !== afterUnlock.dish.id) || (beforeUnlock && !afterUnlock);
    if ($('eUnlock')) {
      if (beforeUnlock && afterUnlock && beforeUnlock.dish.id !== afterUnlock.dish.id) {
        $('eUnlock').textContent = 'فتحت طبق جديد: ' + beforeUnlock.dish.name + '!';
        $('eUnlock').style.display = '';
      } else if (beforeUnlock && !afterUnlock) {
        $('eUnlock').textContent = 'فتحت طبق جديد: ' + beforeUnlock.dish.name + '! (خلصت كل الأطباق)';
        $('eUnlock').style.display = '';
      } else if (beforeUnlock) {
        $('eUnlock').textContent = 'فاضل ' + (beforeUnlock.stars - rest.stars) + ' نجمة وتفتح ' + beforeUnlock.dish.name;
        $('eUnlock').style.display = '';
      } else {
        $('eUnlock').style.display = 'none';
      }
    }
    if ($('eStarsTotal')) $('eStarsTotal').textContent = '★ ' + rest.stars;
    var line = 'يوم ' + game.day + ': مطعمك لسه صغير… جرّب تاني';
    if (game.served >= 3) line = 'يوم ' + game.day + ': شغل تمام!';
    if (game.served >= 6) line = 'يوم ' + game.day + ': شيف بجد!';
    if (game.served >= 10) line = 'يوم ' + game.day + ': المطعم بيولّع النهاردة!';
    $('endLine').textContent = line;
    if ($('eMoney2')) $('eMoney2').textContent = game.money + ' جنيه';
    renderShop();
    if (net > rest.best) rest.best = net;
    persistRest();
    showScreen('end');
    beep(520, 0.15); setTimeout(function () { beep(400, 0.25); }, 160);
  }

  /* ---------- معاينة الشخصية ---------- */
  var pvCanvas = $('pvCanvas');
  var pvRenderer = new THREE.WebGLRenderer({ canvas: pvCanvas, antialias: true, alpha: true });
  pvRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  pvRenderer.setSize(pvCanvas.width, pvCanvas.height, false);
  if ('outputEncoding' in pvRenderer && THREE.sRGBEncoding) pvRenderer.outputEncoding = THREE.sRGBEncoding;
  var pvScene = new THREE.Scene();
  pvScene.background = null;
  pvRenderer.setClearColor(0xf5e9d6, 1);
  var pvCam = new THREE.PerspectiveCamera(30, pvCanvas.width / pvCanvas.height, 0.1, 20);
  pvCam.position.set(0, 1.0, 4.15);
  pvCam.lookAt(0, 0.92, 0);
  pvScene.add(new THREE.HemisphereLight(0xffffff, 0xb0a190, 1.5));
  var pvDir = new THREE.DirectionalLight(0xfff6e8, 1.15);
  pvDir.position.set(2, 5, 6); pvScene.add(pvDir);
  var pvChar = null;
  var pvTag = document.createElement('div');
  pvTag.className = 'tag';
  document.querySelector('#customize .side').appendChild(pvTag);

  function rebuildPreview() {
    if (pvChar) pvScene.remove(pvChar);
    pvChar = buildCharacter({ gender: save.gender, outfit: save.outfit, shirt: save.shirt, skin: save.skin, hat: save.hat });
    pvScene.add(pvChar);
  }
  var pvV = new THREE.Vector3();
  function renderPreview() {
    if (!pvChar) return;
    pvRenderer.render(pvScene, pvCam);
    pvV.set(0, 2.06, 0).project(pvCam);
    var w = pvCanvas.clientWidth || 126, h = pvCanvas.clientHeight || 158;
    pvTag.textContent = save.name || 'الشيف';
    pvTag.style.left = ((pvV.x * 0.5 + 0.5) * w) + 'px';
    pvTag.style.top = Math.max(2, ((-pvV.y * 0.5 + 0.5) * h) - 14) + 'px';
  }

  /* ---------- التخصيص ---------- */
  function shirtPalette() {
    var list = SHIRTS.slice();
    OUTFITS.forEach(function (o) { if (o.shirt && list.indexOf(o.shirt) < 0) list.push(o.shirt); });
    if (list.indexOf(save.shirt) < 0) list.push(save.shirt);
    return list;
  }
  function hatPalette() {
    var list = HATS.slice();
    OUTFITS.forEach(function (o) { if (o.hat && list.indexOf(o.hat) < 0) list.push(o.hat); });
    if (list.indexOf(save.hat) < 0) list.push(save.hat);
    return list;
  }

  function buildSwatches(containerId, list, key) {
    var boxEl = $(containerId);
    boxEl.innerHTML = '';
    list.forEach(function (col) {
      var b = document.createElement('button');
      b.className = 'sw' + (save[key] === col ? ' on' : '');
      b.style.background = col;
      b.type = 'button';
      b.addEventListener('click', function () {
        save[key] = col;
        persist();
        Array.prototype.forEach.call(boxEl.children, function (x) { x.classList.remove('on'); });
        b.classList.add('on');
        rebuildPreview();
        if (key !== 'skin') refreshHandColors();
        else refreshHandColors();
      });
      boxEl.appendChild(b);
    });
  }

  function buildOutfitChips() {
    var boxEl = $('outfitChips');
    boxEl.innerHTML = '';
    OUTFITS.forEach(function (o) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = o.name;
      b.className = save.outfit === o.id ? 'on' : '';
      b.addEventListener('click', function () {
        save.outfit = o.id;
        if (o.shirt) save.shirt = o.shirt;
        if (o.hat) save.hat = o.hat;
        persist();
        buildSwatches('swShirt', shirtPalette(), 'shirt');
        buildSwatches('swHat', hatPalette(), 'hat');
        buildOutfitChips();
        rebuildPreview();
        refreshHandColors();
      });
      boxEl.appendChild(b);
    });
  }

  function paintCustomize() {
    Array.prototype.forEach.call($('genderSeg').children, function (b) {
      b.classList.toggle('on', b.dataset.g === save.gender);
    });
  }

  function openCustomize() {
    $('custName').value = save.name || '';
    if ($('shopInput')) $('shopInput').value = save.shopName || '';
    paintCustomize();
    buildSwatches('swShirt', shirtPalette(), 'shirt');
    buildSwatches('swSkin', SKINS, 'skin');
    buildSwatches('swHat', hatPalette(), 'hat');
    buildOutfitChips();
    rebuildPreview();
    showScreen('customize');
    renderPreview();
  }

  /* ---------- الجرافيك ---------- */
  var QUALITY = {
    low: { dpr: 1, shadows: false, shadowSize: 256, soft: false, decor: false, hi: false, maxCustomers: 1, lamp: false,
      rug: false, smoke: 3,
      note: 'أخف حاجة: دقة أقل، من غير ظلال ولا نباتات ولا لمبات ولا سجادة، ودخان أقل، وزبون واحد' },
    med: { dpr: 1.35, shadows: true, shadowSize: 512, soft: false, decor: true, hi: true, maxCustomers: 2, lamp: true, rug: true, smoke: 8,
      note: 'متوسط: الديكور والتفاصيل كلها وزبونين وظلال خفيفة' },
    high: { dpr: 2, shadows: true, shadowSize: 1024, soft: true, decor: true, hi: true, maxCustomers: 3, lamp: true, rug: true, smoke: 12,
      note: 'عالي: ظلال ناعمة + دقة أعلى + تفاصيل زيادة + ٣ زباين' }
  };
  var maxCustomers = 2;

  function applyQuality() {
    var q = QUALITY[save.quality] || QUALITY.med;
    var dpr = Math.min(window.devicePixelRatio || 1, q.dpr);
    renderer.setPixelRatio(dpr);
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    renderer.shadowMap.enabled = q.shadows;
    renderer.shadowMap.type = q.soft ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
    dir.castShadow = q.shadows;
    dir.shadow.bias = -0.0015;
    dir.shadow.normalBias = 0.02;
    if (q.shadows) {
      var ss = q.shadowSize || 512;
      dir.shadow.mapSize.width = ss;
      dir.shadow.mapSize.height = ss;
      dir.shadow.camera.left = -9; dir.shadow.camera.right = 9;
      dir.shadow.camera.top = 9; dir.shadow.camera.bottom = -9;
      dir.shadow.camera.near = 1; dir.shadow.camera.far = 30;
      dir.shadow.camera.updateProjectionMatrix();
    }
    decor.visible = q.decor;
    decorHi.visible = q.hi;
    if (rugMesh) rugMesh.visible = (q.rug !== false);
    if (typeof smoke !== 'undefined' && smoke) {
      for (var sk = 0; sk < smoke.length; sk++) {
        if (sk >= (q.smoke || 8)) { smoke[sk].life = 0; smoke[sk].m.visible = false; }
      }
    }
    lamp.visible = q.lamp;
    maxCustomers = customersCap(game.day);
    scene.traverse(function (o) {
      if (o.isMesh) {
        o.castShadow = q.shadows && !o.userData.noShadow;
        o.receiveShadow = q.shadows;
        if (o.material) o.material.needsUpdate = true;
      }
    });
    var note = $('qualityNote');
    if (note) note.textContent = q.note;
  }

  function paintSettings() {
    Array.prototype.forEach.call($('qualitySeg').children, function (b) {
      b.classList.toggle('on', b.dataset.q === save.quality);
    });
    Array.prototype.forEach.call($('soundSeg').children, function (b) {
      b.classList.toggle('on', b.dataset.s === save.sound);
    });
    var q = QUALITY[save.quality] || QUALITY.med;
    $('qualityNote').textContent = q.note;
  }

  /* ---------- تطوير المطعم والمكونات ---------- */
  function upgradeButton(u) {
    var owned = !!(rest.upgrades && rest.upgrades[u.id]);
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn' + (owned ? ' ghost' : '');
    b.style.marginTop = '4px';
    b.style.fontSize = '13px';
    b.style.padding = '7px';
    if (owned) b.textContent = u.name + ' — اشتريته';
    else b.textContent = u.name + ' — ' + u.price + ' جنيه';
    b.disabled = owned || game.money < u.price;
    if (b.disabled && !owned) b.style.opacity = '.55';
    b.addEventListener('click', function () {
      if (owned || game.money < u.price) return;
      game.money -= u.price;
      game.expenses += u.price;
      rest.upgrades[u.id] = 1;
      persistRest();
      if (u.id === 'microwave') addMicrowave();
      if (u.id === 'tables') addTable(3);
      applyQuality();
      renderShop(); paintComputer(); updateHUD();
      beep(820, 0.1);
    });
    return b;
  }

  function renderShop() {
    var box = $('shop');
    if (!box) return;
    box.innerHTML = '';
    UPGRADES.forEach(function (u) { box.appendChild(upgradeButton(u)); });
  }

  /* ---------- كمبيوتر المطبخ ---------- */
  function paintComputer() {
    if (!$('compIng')) return;
    $('compMoney').textContent = 'معاك ' + game.money + ' جنيه';
    var ing = $('compIng');
    ing.innerHTML = '';
    INGREDIENTS.forEach(function (g) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'btn';
      b.disabled = game.money < g.price;
      if (b.disabled) b.style.opacity = '.55';
      var t = document.createElement('span');
      t.textContent = g.name + ' — ' + g.price + ' جنيه';
      var q = document.createElement('span');
      q.className = 'qty';
      q.textContent = 'عندك ' + stockOf(g.id);
      b.appendChild(t); b.appendChild(q);
      b.addEventListener('click', function () {
        if (game.money < g.price) return;
        game.money -= g.price;
        game.expenses += g.price;
        rest.stock[g.id] = stockOf(g.id) + 1;
        persistRest();
        paintComputer(); updateHUD();
        beep(760, 0.07);
      });
      ing.appendChild(b);
    });
    var eq = $('compEq');
    eq.innerHTML = '';
    UPGRADES.forEach(function (u) { eq.appendChild(upgradeButton(u)); });
  }

  function openComputer() {
    if (game.mode !== 'play') return;
    game.mode = 'comp';
    paintComputer();
    hudEl.classList.add('hidden');
    showScreen('comp');
    beep(680, 0.08);
  }
  function closeComputer() {
    hideAllScreens();
    hudEl.classList.remove('hidden');
    game.mode = 'play';
  }

  /* ---------- خانات الحفظ ---------- */
  /* ---------- شاشة اختيار المطعم/الحفظ ---------- */
  function renderSlotList() {
    var box = $('slotList');
    if (!box) return;
    box.innerHTML = '';
    for (var i = 0; i < SLOT_COUNT; i++) {
      (function (i) {
        var sl = slots[i];
        var row = document.createElement('div');
        row.className = 'slotRow' + (sl ? ' filled' : '');
        var info = document.createElement('div');
        info.className = 'info';
        var b = document.createElement('b');
        b.textContent = 'خانة ' + (i + 1) + (sl && sl.shopName ? ' — ' + sl.shopName : '');
        var sp = document.createElement('span');
        if (sl) {
          function chip(txt) {
            var e = document.createElement('i');
            e.className = 'chip';
            e.setAttribute('dir', 'rtl');
            e.textContent = txt;
            return e;
          }
          sp.appendChild(chip('اليوم ' + (sl.day || 1)));
          sp.appendChild(chip((sl.money || 0) + ' جنيه'));
          sp.appendChild(chip('★ ' + (sl.stars || 0)));
        } else {
          sp.textContent = 'فاضية — ابدأ من الأول';
        }
        info.appendChild(b); info.appendChild(sp);
        var acts = document.createElement('div');
        acts.className = 'acts';
        var go = document.createElement('button');
        go.type = 'button';
        go.className = 'go' + (sl ? '' : ' new');
        go.textContent = sl ? 'كمّل' : 'ابدأ جديد';
        go.addEventListener('click', function () {
          loadSlot(i);
          renderSlots();
          renderSlotList();
          $('nameInput').value = save.name || '';
          if ($('shopInput')) $('shopInput').value = save.shopName || '';
          paintCustomize();
          paintShopField();
          if (!tutDone()) { openTutorial('menu'); return; }
          startFromMenu();
        });
        acts.appendChild(go);
        if (sl) {
          var del = document.createElement('button');
          del.type = 'button';
          del.className = 'del';
          del.textContent = 'امسح المطعم';
          del.addEventListener('click', function () {
            if (!window.confirm('هتمسح «' + (sl.shopName || ('مطعم ' + (i + 1))) + '» — الفلوس والنجوم والتطويرات كلها. متأكد؟')) return;
            try { localStorage.removeItem(slotKey(i)); } catch (e) {}
            slots[i] = null;
            if (activeSlot === i) loadSlot(i);
            renderSlots();
            renderSlotList();
          });
          acts.appendChild(del);
        }
        row.appendChild(info); row.appendChild(acts);
        box.appendChild(row);
      })(i);
    }
  }

  function renderSlots() {
    var box = $('slots');
    if (!box) return;
    box.innerHTML = '';
    for (var i = 0; i < SLOT_COUNT; i++) {
      (function (i) {
        var sl = slots[i];
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'slot' + (i === activeSlot ? ' on' : '');
        var t = document.createElement('b');
        var sp = document.createElement('span');
        if (sl) {
          t.textContent = sl.shopName || ('مطعم ' + (i + 1));
          sp.textContent = 'يوم ' + (sl.day || 1) + ' • ' + (sl.money || 0) + ' جنيه • ★ ' + (sl.stars || 0);
        } else {
          t.textContent = 'خانة ' + (i + 1);
          sp.textContent = 'فاضية — ابدأ';
        }
        b.appendChild(t); b.appendChild(sp);
        b.addEventListener('click', function () {
          persist();
          loadSlot(i);
          renderSlots();
          $('nameInput').value = save.name || '';
          if ($('shopInput')) $('shopInput').value = save.shopName || '';
          paintCustomize();
        });
        box.appendChild(b);
      })(i);
    }
  }

  /* ---------- ربط الأزرار ---------- */
  $('nameInput').value = save.name || '';
  var tutFrom = 'menu';
  function openTutorial(from) {
    tutFrom = from || 'menu';
    if ($('helpBtn')) $('helpBtn').classList.add('hidden');
    showScreen('tutorial');
  }
  var tutBtn = $('tutStart');
  if (tutBtn) tutBtn.addEventListener('click', function () {
    setTutDone();
    if (tutFrom === 'play') {
      hideAllScreens();
      hudEl.classList.remove('hidden');
      if ($('helpBtn')) $('helpBtn').classList.remove('hidden');
    } else {
      startFromMenu();
    }
  });
  if ($('helpBtn')) $('helpBtn').addEventListener('click', function () {
    if (game.mode === 'play') openTutorial('play');
  });

  function startFromMenu() {
    save.name = ($('nameInput').value || '').trim() || 'الشيف';
    persist();
    startGame();
    if ($('helpBtn')) $('helpBtn').classList.remove('hidden');
  }
  $('startBtn').addEventListener('click', function () {
    var v = ($('nameInput').value || '').trim();
    if (v && !shopLocked()) save.shopName = v;
    persist();
    renderSlotList();
    showScreen('slotsScreen');
  });
  /* اسم المطعم ثابت بعد ما المطعم يبدأ — التغيير محتاج مسح أو مطعم جديد */
  function shopLocked() {
    var sl = slots[activeSlot];
    if (!sl) return false;
    return (sl.day || 1) > 1 || (sl.money || 0) > 0 || (sl.stars || 0) > 0 || !!(sl.shopName);
  }
  function paintShopField() {
    var inp = $('nameInput');
    if (!inp) return;
    var locked = shopLocked();
    inp.value = save.shopName || '';
    inp.disabled = locked;
    inp.placeholder = locked ? 'اسم المطعم ثابت — امسح المطعم عشان تغيّره' : 'اكتب اسم مطعمك';
  }
  var slotsBack = $('slotsBack');
  if (slotsBack) slotsBack.addEventListener('click', function () { showScreen('menu'); });
  $('customBtn').addEventListener('click', function () {
    save.name = ($('nameInput').value || '').trim() || save.name;
    persist();
    openCustomize();
  });
  $('settingsBtn').addEventListener('click', function () { paintSettings(); showScreen('settings'); });
  $('custName').addEventListener('input', function () {
    save.name = $('custName').value.trim();
    pvTag.textContent = save.name || 'الشيف';
  });
  var custFrom = 'menu';
  $('custSave').addEventListener('click', function () {
    save.name = ($('custName').value || '').trim() || 'الشيف';
    if ($('shopInput')) save.shopName = ($('shopInput').value || '').trim() || save.shopName;
    persist();
    $('nameInput').value = save.name;
    pvTag.textContent = save.name;
    persist();
    renderSlots();
    if (custFrom === 'settings') { paintSettings(); showScreen('settings'); }
    else showScreen('menu');
    custFrom = 'menu';
  });
  $('custBack').addEventListener('click', function () {
    $('nameInput').value = save.name || '';
    if (custFrom === 'settings') { paintSettings(); showScreen('settings'); }
    else showScreen('menu');
    custFrom = 'menu';
  });
  var reCustom = $('reCustom');
  if (reCustom) reCustom.addEventListener('click', function () { custFrom = 'settings'; openCustomize(); });
  $('setBack').addEventListener('click', function () { showScreen('menu'); });
  var resetBtn = $('resetBtn');
  if (resetBtn) resetBtn.addEventListener('click', function () {
    if (window.confirm('هتمسح الخانة دي بس: الفلوس والاسم والشكل والتطويرات. متأكد؟')) resetSlot();
  });
  var resetAllBtn = $('resetAllBtn');
  if (resetAllBtn) resetAllBtn.addEventListener('click', function () {
    if (window.confirm('هتمسح التلات خانات كلهم والإعدادات. متأكد؟')) resetAll();
  });
  Array.prototype.forEach.call($('genderSeg').children, function (b) {
    b.addEventListener('click', function () {
      save.gender = b.dataset.g;
      persist();
      paintCustomize();
      rebuildPreview();
      refreshHandColors();
    });
  });
  Array.prototype.forEach.call($('qualitySeg').children, function (b) {
    b.addEventListener('click', function () {
      save.quality = b.dataset.q;
      persistSettings();
      applyQuality();
      paintSettings();
    });
  });
  Array.prototype.forEach.call($('soundSeg').children, function (b) {
    b.addEventListener('click', function () {
      save.sound = b.dataset.s;
      persistSettings();
      paintSettings();
      if (window.AUDIO) {
        window.AUDIO.setEnabled(save.sound === 'on');
        if (save.sound !== 'on') window.AUDIO.music(null);
        else window.AUDIO.music(game.mode === 'play' ? 'play' : 'menu');
      }
      if (save.sound === 'on') beep(660, 0.08);
    });
  });
  $('nextDayBtn').addEventListener('click', nextDay);
  if ($('compClose')) $('compClose').addEventListener('click', closeComputer);
  window.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && game.mode === 'comp') closeComputer();
  });
  document.addEventListener('pointerdown', function (e) {
    var t = e.target;
    while (t && t !== document.body) {
      if (t.tagName === 'BUTTON' && !t.disabled) { beep(520, 0.035); break; }
      t = t.parentNode;
    }
  }, { passive: true });
  $('menuBtn').addEventListener('click', function () { game.mode = 'menu'; if ($('helpBtn')) $('helpBtn').classList.add('hidden'); renderSlots(); paintShopField(); showScreen('menu'); });

  /* ---------- الحلقة الرئيسية ---------- */
  var clock = performance.now();
  var menuT = 0;

  /* ---------- أنيميشن ---------- */
  var chopPhase = 0, chopHit = 0;
  function updateKnife(dt) {
    var active = chopping && board && !board.done;
    knife.visible = !!active;
    if (!active) { chopPhase = 0; chopHit = 0; return; }
    chopPhase += dt * 12;
    var s2 = Math.abs(Math.sin(chopPhase));
    knife.rotation.x = -0.3 - (1 - s2) * 0.6;
    knife.position.y = -0.42 - (1 - s2) * 0.05;
    if (chopPhase - chopHit > Math.PI) {
      chopHit = chopPhase;
      beep(190 + Math.random() * 50, 0.035, 'square');
      buzz(8);
    }
  }
  function updatePans(dt) {
    for (var i = 0; i < panMeshes.length; i++) {
      var p2 = panMeshes[i];
      if (p2.userData.flip > 0) {
        p2.userData.flip -= dt;
        var k = Math.max(0, p2.userData.flip / 0.45);
        p2.rotation.x = Math.sin((1 - k) * Math.PI) * 0.9;
        if (p2.userData.flip <= 0) p2.rotation.x = 0;
      }
    }
  }
  function floatEmoji(x, y, z, txt) {
    var v = new THREE.Vector3(x, y, z).project(camera);
    if (v.z > 1) return;
    var d = document.createElement('div');
    d.className = 'emo';
    d.textContent = txt;
    d.style.left = Math.max(40, Math.min(window.innerWidth - 40, (v.x * 0.5 + 0.5) * window.innerWidth)) + 'px';
    d.style.top = Math.max(52, Math.min(window.innerHeight - 40, (-v.y * 0.5 + 0.5) * window.innerHeight)) + 'px';
    document.body.appendChild(d);
    setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 1200);
  }

  function sayText(x, y, z, txt) {
    var v = new THREE.Vector3(x, y, z).project(camera);
    if (v.z > 1) return;
    var d = document.createElement('div');
    d.className = 'say';
    d.textContent = txt;
    d.style.left = Math.max(70, Math.min(window.innerWidth - 70, (v.x * 0.5 + 0.5) * window.innerWidth)) + 'px';
    d.style.top = Math.max(64, Math.min(window.innerHeight - 60, (-v.y * 0.5 + 0.5) * window.innerHeight)) + 'px';
    document.body.appendChild(d);
    setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 1550);
  }

  function loop(now) {
    var dt = (now - clock) / 1000;
    clock = now;
    /* الموسيقى بتتظبط من هنا كل فريم — مفيش حاجة تقدر تسيبها على التراك الغلط */
    if (window.AUDIO && window.AUDIO.isUnlocked()) {
      var wantTrack = (game.mode === 'play') ? 'play' : 'menu';
      if (save.sound !== 'on' || save.musicVol <= 0) wantTrack = null;
      if (window.AUDIO.current() !== wantTrack) window.AUDIO.music(wantTrack);
    }
    if (dt > 0.06) dt = 0.06;

    if (game.mode === 'play') {
      updatePlayer(dt);
      updateCustomers(dt);
      updateCook(dt);
      updateChop(dt);
      updateKnife(dt);
      updatePans(dt);
      updateFloorFires(dt);
      if (window.MATAMNA_NET_TICK) window.MATAMNA_NET_TICK();
      var nowMs = performance.now();
      if (panFire[0] > 0 || panFire[1] > 0 || floorFires.length) {
        if (nowMs - lastCrackle > 170) { lastCrackle = nowMs; noiseBurst(0.13, 800 + Math.random() * 900, 0.05, 0.7); }
      }
      if (cooks.length && nowMs - lastSizzle > 300) { lastSizzle = nowMs; noiseBurst(0.2, 2700, 0.022, 1.2); }
      updateTicketBars();

      game.time -= dt;
      if (game.time <= 0) { game.time = 0; updateHUD(); endGame(); }
      else {
        game.spawnTimer -= dt;
        if (game.spawnTimer <= 0) {
          if (customers.length < maxCustomers) spawnCustomer();
          game.spawnTimer = dayGap(game.day) + Math.random() * 2.5;
        }
        var tgt = nearestTarget();
        var p = promptFor(tgt);
        var goalTxt = ($('hGoal') && $('hGoal').textContent) || '';
        if (p && p !== goalTxt) { elPrompt.textContent = p; elPrompt.classList.remove('hidden'); }
        else elPrompt.classList.add('hidden');
        updateGoal();
        var cw = $('cookWrap');
        if (cw) {
          if (cooks.length) {
            var c0 = cooks[0];
            var pr = Math.min(1, c0.t / cookDuration());
            cw.classList.remove('hidden');
            var fe = $('cookFill');
            fe.style.width = (pr * 100) + '%';
            fe.className = (!c0.flipped && !c0.ready && pr >= FLIP_AT) ? 'flip' : '';
          } else cw.classList.add('hidden');
        }
        updateHUD();
      }
      if (toastTimer > 0) {
        toastTimer -= dt;
        if (toastTimer <= 0 && toastEl) toastEl.style.display = 'none';
      }
    } else if (game.mode === 'menu' || game.mode === 'end') {
      menuT += dt;
      camera.position.set(0.4, 1.72, 4.7);
      camera.rotation.y = Math.sin(menuT * 0.22) * 0.18;
      camera.rotation.x = -0.04;
      camera.rotation.z = 0;
      hands.position.set(0, 0, 0);
      if (pvChar && !$('customize').classList.contains('hidden')) {
        pvChar.rotation.y = Math.sin(menuT * 1.1) * 0.5;
        renderPreview();
      }
    }

    renderer.render(scene, camera);
    /* ---------- الصوت: فتح المحرك بأول لمسة + الموسيقى + السلايدرات ---------- */
  if (window.AUDIO) {
    window.AUDIO.setMusicVol(save.musicVol);
    window.AUDIO.setSfxVol(save.sfxVol);
    window.AUDIO.setEnabled(save.sound === 'on');
    window.AUDIO.music('menu');
    var unlockOnce = function () {
      window.AUDIO.unlock();
      document.removeEventListener('pointerdown', unlockOnce);
    };
    document.addEventListener('pointerdown', unlockOnce);
    var mv = $('musicVol'), sv = $('sfxVol');
    if (mv) {
      mv.value = Math.round(save.musicVol * 100);
      mv.addEventListener('input', function () {
        save.musicVol = mv.value / 100;
        window.AUDIO.setMusicVol(save.musicVol);
        if (save.musicVol > 0 && !window.AUDIO.current()) window.AUDIO.music(game.mode === 'play' ? 'play' : 'menu');
        persistSettings();
      });
    }
    var sn = $('sensVol');
    if (sn) {
      sn.value = Math.round((save.sens || 1) * 100);
      sn.addEventListener('input', function () {
        save.sens = sn.value / 100;
        persistSettings();
      });
    }
    if (sv) {
      sv.value = Math.round(save.sfxVol * 100);
      sv.addEventListener('input', function () {
        save.sfxVol = sv.value / 100;
        window.AUDIO.setSfxVol(save.sfxVol);
        persistSettings();
      });
    }
  }
  requestAnimationFrame(loop);
  }

  applyQuality();
  paintSettings();
  loadStep(0.85, 'بنجهّز القائمة…');
  renderSlots();
  paintShopField();
  renderSlotList();
  $('nameInput').value = save.name || '';
  refreshHandColors();
  requestAnimationFrame(loop);
  requestAnimationFrame(function () { loadDone(); });
  if (window.MATAMNA_NET) {
    window.MATAMNA_NET.bind({
      getWorld: function () {
        return {
          day: game.day, time: game.time, money: game.money, sales: game.sales,
          served: game.served, missed: game.missed, burns: game.burns,
          customers: customers, tickets: tickets,
          pans: cooks.map(function (c) {
            return { slot: c.slot, dish: c.dish, t: c.t, flipped: c.flipped, ready: c.ready, burn: c.burn, fire: panFire[c.slot] || 0 };
          }),
          floorFires: floorFires, stains: stains
        };
      },
      applyWorld: applyNetWorld
    });
    /* أفعال اللاعب التاني: المضيف ينفّذها من مكانه هو */
    window.MATAMNA_NET.onRemoteAction = function (id, type, data) {
      var rp = window.MATAMNA_NET.remotes()[id];
      if (!rp) return;
      var sx = player.x, sz = player.z, sy = player.yaw;
      player.x = rp.x; player.z = rp.z; player.yaw = rp.yaw;
      try { if (type === 'chop') { chopping = !!data; } else doAction(); }
      finally { player.x = sx; player.z = sz; player.yaw = sy; }
    };
    window.MATAMNA_NET.setLocalPlayer('local', {
      x: player.x, z: player.z, yaw: player.yaw,
      name: save.name || 'الشيف', color: save.shirt, carrying: null
    });
  }
  window.MATAMNA_NET_TICK = function () {
    if (!window.MATAMNA_NET) return;
    var lp = window.MATAMNA_NET.players.local;
    if (!lp) return;
    lp.x = Math.round(player.x * 100) / 100;
    lp.z = Math.round(player.z * 100) / 100;
    lp.yaw = Math.round(player.yaw * 100) / 100;
    lp.carrying = hand ? (hand.dish.id + '|' + hand.stage) : null;
    if (window.MATAMNA_NET.role() === 'host') {
      var r2 = window.MATAMNA_NET.remotes();
      applyRemotePlayers({ guest: r2.p2 || null });
    }
  };

  /* ---------- اللعب الجماعي: رسم اللاعب التاني + تطبيق لقطة المضيف ---------- */
  var remoteChefs = {};   // id -> mesh
  function makeRemoteChef(id, info) {
    var mesh = buildCharacter({ gender: 'boy', outfit: (window.OUTFITS && window.OUTFITS[0]) ? window.OUTFITS[0].id : 'chef' });
    mesh.position.set(info.x || 0, 0, info.z || 0);
    scene.add(mesh);
    remoteChefs[id] = mesh;
    return mesh;
  }
  function applyRemotePlayers(map) {
    if (!map) return;
    for (var id in map) {
      var p = map[id];
      if (!p || p.x === undefined) {
        if (remoteChefs[id]) { scene.remove(remoteChefs[id]); delete remoteChefs[id]; }
        continue;
      }
      var m = remoteChefs[id] || makeRemoteChef(id, p);
      m.position.x = p.x; m.position.z = p.z;
      if (p.yaw !== undefined) m.rotation.y = p.yaw + Math.PI;
    }
  }
  function adoptCustomer(cs) {
    var dish = null;
    for (var i = 0; i < DISHES.length; i++) if (DISHES[i].id === cs.dish) dish = DISHES[i];
    if (!dish) return null;
    var mesh = buildCharacter({ gender: 'girl', outfit: OUTFITS[Math.floor(Math.random() * OUTFITS.length)].id });
    scene.add(mesh);
    var bl = makeBlob(0.42, 0.4); bl.position.set(cs.x, 0.02, cs.z); scene.add(bl);
    var b = makeBubble();
    var tagEl = document.createElement('div');
    tagEl.className = 'tag'; tagEl.textContent = 'زبون';
    tagsEl.appendChild(tagEl);
    var c = {
      id: cs.id, mesh: mesh, blob: bl, seat: cs.seat, dish: dish, state: cs.state,
      x: cs.x, z: cs.z, patience: cs.patience, maxPatience: cs.max || cs.patience || 30,
      el: b.el, tx: b.tx, fill: b.fill, tagEl: tagEl, y: 0, wp: 99, path: []
    };
    customers.push(c);
    return c;
  }
  function applyNetWorld(s) {
    if (!s) return;
    game.day = s.day; game.time = s.time; game.money = s.money;
    game.sales = s.sales; game.served = s.served; game.missed = s.missed;
    if (s.burns !== undefined) game.burns = s.burns;
    updateHUD();
    /* الزباين */
    var alive = {};
    (s.customers || []).forEach(function (cs) {
      alive[cs.id] = true;
      var c = null;
      for (var i = 0; i < customers.length; i++) if (customers[i].id === cs.id) c = customers[i];
      if (!c) c = adoptCustomer(cs);
      if (!c) return;
      c.x = cs.x; c.z = cs.z; c.state = cs.state;
      c.patience = cs.patience; c.maxPatience = cs.max || c.maxPatience;
      c.mesh.position.set(cs.x, (cs.state === 'wait_order' || cs.state === 'wait_food' || cs.state === 'eat') ? -0.21 : 0, cs.z);
      if (c.blob) c.blob.position.set(cs.x, 0.02, cs.z);
    });
    for (var i2 = customers.length - 1; i2 >= 0; i2--) {
      if (!alive[customers[i2].id]) removeCustomer(customers[i2], false);
    }
    /* الطاسات */
    (s.pans || []).forEach(function (ps) {
      var pf = panFood[ps.slot];
      if (!pf) return;
      if (!ps.dish) { pf.visible = false; while (pf.children.length) pf.remove(pf.children[0]); return; }
      if (!pf.userData.netDish || pf.userData.netDish !== ps.dish) {
        while (pf.children.length) pf.remove(pf.children[0]);
        var d2 = null;
        for (var k = 0; k < DISHES.length; k++) if (DISHES[k].id === ps.dish) d2 = DISHES[k];
        if (d2 && window.buildDish) pf.add(window.buildDish(d2, ps.ready ? 'cooked' : 'raw', { plate: false }));
        pf.userData.netDish = ps.dish;
        pf.scale.set(1.45, 1.45, 1.45);
      }
      pf.visible = true;
      if (panFlame[ps.slot]) panFlame[ps.slot].visible = !!ps.fire;
    });
    applyRemotePlayers(s.players);
  }

  window.MATAMNA = { dishIds: function () { return DISHES.map(function (d) { return d.id; }); }, renderer: renderer, scene: scene, dir: dir, state: game, player: player, customers: customers, tickets: tickets, action: doAction, cooks: cooks, rest: rest, openComp: openComputer, closeComp: closeComputer, stains: function () { return stains; }, stainTest: function (x, z) { addStain(x, z); }, floorFires: function () { return floorFires; }, floorFireTest: function (x, z) { spawnFloorFire(x, z); }, fire: function () { return panFire.slice(); }, panTest: function (i, d) {
    var dish = DISHES[d || 0];
    cooks.push({ slot: i || 0, dish: dish, ticket: null, t: cookDuration(), flipped: true, ready: true, burn: 0 });
    panFood[i || 0].visible = true;
    while (panFood[i || 0].children.length) panFood[i || 0].remove(panFood[i || 0].children[0]);
    if (window.buildDish) panFood[i || 0].add(window.buildDish(dish, 'cooked', { plate: false }));
    panFood[i || 0].scale.set(1.45, 1.45, 1.45);
  }, fireTest: function (i) { panFire[i || 0] = 5; }, carryTest: function (i, st) { hand = { dish: DISHES[i || 0], ticket: null, stage: st || 'cooked' }; refreshCarry(); }, hand: function () { return hand; }, board: function () { return board; }, chop: function (v) { chopping = !!v; }, netApply: applyNetWorld, remoteChefs: function () { return remoteChefs; } };
})();
