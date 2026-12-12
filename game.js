/* ================= مطعمنا — النسخة الأولى ================= */
(function () {
  'use strict';

  /* ---------- الحفظ ---------- */
  /* ٣ خانات حفظ — كل خانة مطعم/عالم لوحده */
  var SLOT_COUNT = 3;
  var ACTIVE_KEY = 'matamna_active_slot';
  var SETTINGS_KEY = 'matamna_settings_v1';
  function slotKey(i) { return 'matamna_slot' + (i + 1); }

  var save = { name: '', gender: 'boy', outfit: 'chef', shirt: '#f6f3ea', skin: '#d8a87a',
    hat: '#f6f3ea', shopName: '', quality: 'med', sound: 'on' };
  var rest = { money: 0, day: 1, upgrades: {}, best: 0 };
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
    } else {
      save.name = ''; save.gender = 'boy'; save.outfit = 'chef';
      save.shirt = '#f6f3ea'; save.skin = '#d8a87a'; save.hat = '#f6f3ea';
      save.shopName = 'مطعم ' + (i + 1);
      rest.money = 0; rest.day = 1; rest.upgrades = {}; rest.best = 0;
    }
    try { localStorage.setItem(ACTIVE_KEY, JSON.stringify(i)); } catch (e) {}
  }

  function persist() {
    slots[activeSlot] = {
      created: true, name: save.name, gender: save.gender, outfit: save.outfit,
      shirt: save.shirt, skin: save.skin, hat: save.hat, shopName: save.shopName,
      money: rest.money, day: rest.day, upgrades: rest.upgrades, best: rest.best
    };
    try {
      localStorage.setItem(slotKey(activeSlot), JSON.stringify(slots[activeSlot]));
      localStorage.setItem(ACTIVE_KEY, JSON.stringify(activeSlot));
    } catch (e) {}
  }
  function persistSettings() {
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify({ quality: save.quality, sound: save.sound })); } catch (e) {}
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
    if (st) { if (st.quality) save.quality = st.quality; if (st.sound) save.sound = st.sound; }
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

  var hemi = new THREE.HemisphereLight(0xffeed4, 0x5a4a3a, 0.62);
  scene.add(hemi);
  var dir = new THREE.DirectionalLight(0xfff0d0, 0.26);
  dir.position.set(5, 9, 6);
  scene.add(dir);
  var lamp = new THREE.PointLight(0xffd9a0, 0.3, 14);
  scene.add(new THREE.AmbientLight(0xfff6e8, 0.4));
  lamp.position.set(0, 2.7, 0);
  scene.add(lamp);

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
  var decor = new THREE.Group();

  function floorTexture() {
    var cv = document.createElement('canvas');
    cv.width = cv.height = 64;
    var g = cv.getContext('2d');
    g.fillStyle = '#e7d6bd'; g.fillRect(0, 0, 64, 64);
    g.fillStyle = '#dcc9ad'; g.fillRect(0, 0, 32, 32); g.fillRect(32, 32, 32, 32);
    g.strokeStyle = 'rgba(140,110,80,.28)'; g.lineWidth = 2;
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

  function buildWorld() {
    scene.add(decor);
    var floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 12), new THREE.MeshLambertMaterial({ map: floorTexture() }));
    floor.rotation.x = -Math.PI / 2;
    scene.add(floor);

    var wallC = 0xf2e6d2, baseC = 0xc98b5a;
    scene.add(box(14, 0.2, 12, 0xf2e8d6, 0, 3.1, 0));
    scene.add(box(14, ROOM.h, 0.3, wallC, 0, ROOM.h / 2, -6));
    scene.add(box(0.3, ROOM.h, 12, wallC, -7, ROOM.h / 2, 0));
    scene.add(box(0.3, ROOM.h, 12, wallC, 7, ROOM.h / 2, 0));
    scene.add(box(5.8, ROOM.h, 0.3, wallC, -4.1, ROOM.h / 2, 6));
    scene.add(box(5.8, ROOM.h, 0.3, wallC, 4.1, ROOM.h / 2, 6));
    scene.add(box(2.4, 1.0, 0.3, wallC, 0, 2.5, 6));
    scene.add(box(2.4, 0.35, 0.4, 0x6b4a30, 0, 1.1, 6));
    scene.add(box(14, 0.9, 0.34, baseC, 0, 0.45, -5.82));
    scene.add(box(0.34, 0.9, 12, baseC, -6.82, 0.45, 0));
    scene.add(box(0.34, 0.9, 12, baseC, 6.82, 0.45, 0));

    scene.add(box(10, 0.8, 0.7, 0xb5793f, 0, 0.4, -2.0));
    scene.add(box(10.2, 0.1, 0.86, 0xe0b47c, 0, 0.85, -2.0));
    addCollider(0, -2.0, 10.2, 0.86);
    [-3.2, 0, 3.2].forEach(function (x) {
      scene.add(box(0.5, 0.1, 0.5, 0x8a5a34, x, 0.52, -1.15));
      scene.add(box(0.12, 0.5, 0.12, 0x6b4a30, x, 0.26, -1.15));
    });

    scene.add(box(2.6, 0.95, 1.1, 0x6d747c, 0, 0.475, -5.0));
    scene.add(box(2.7, 0.08, 1.2, 0x8b9299, 0, 0.97, -5.0));
    scene.add(box(3.4, 1.3, 0.1, 0xdcd3c2, 0, 1.7, -5.88));
    scene.add(box(3.6, 0.5, 0.9, 0x7a8189, 0, 2.45, -5.5));
    [-0.9, 0.9].forEach(function (x) {
      var j = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.22, 8), mat(0xe0b93c));
      j.position.set(x, 1.35, -5.78); scene.add(j);
    });
    scene.add(box(3.2, 0.06, 0.3, 0x9a8570, 0, 1.24, -5.78));
    addCollider(0, -5.0, 2.7, 1.2);
    [-0.7, 0.7].forEach(function (x) {
      var pan = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.28, 0.16, 10), mat(0x2c3035));
      pan.position.set(x, 1.09, -5.0); scene.add(pan);
    });
    stoveGlow = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff8a3c }));
    stoveGlow.position.set(0.7, 1.06, -4.86);
    stoveGlow.visible = false;
    scene.add(stoveGlow);

    scene.add(box(3.6, 1.0, 0.9, 0xd9d2c4, -4.6, 0.5, -5.3));
    addCollider(-4.6, -5.3, 3.6, 0.9);
    [-5.7, -4.9, -4.1, -3.5].forEach(function (x, i) {
      var jar = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.3, 8), mat([0xd1495b, 0x5aa469, 0xe0b93c, 0x8e6bbf][i]));
      jar.position.set(x, 1.15, -5.3); scene.add(jar);
    });

    scene.add(box(1.6, 1.7, 1.0, 0xdfe6ea, 5.0, 0.85, -5.4));
    scene.add(box(1.5, 0.06, 0.06, 0x9aa6ad, 5.0, 1.1, -4.88));
    addCollider(5.0, -5.4, 1.6, 1.0);

    decor.add(box(0.1, 1.1, 2.2, 0x6b4a30, -6.7, 1.85, -1.6));
    for (var i = 0; i < 4; i++) {
      decor.add(box(0.04, 0.22, 0.26, 0xfff8ea, -6.62, 2.15 - i * 0.3, -1.6 + (i % 2 ? 0.3 : -0.3)));
    }

    [[-4.6, 1.8], [0, 3.6], [4.6, 1.8]].forEach(function (p) {
      decor.add(box(1.2, 0.09, 1.2, 0x8a5a34, p[0], 0.74, p[1]));
      decor.add(box(0.16, 0.7, 0.16, 0x6b4a30, p[0], 0.36, p[1]));
      addCollider(p[0], p[1], 1.2, 1.2, true);
      [[-0.95, 0], [0.95, 0], [0, -0.95], [0, 0.95]].forEach(function (o) {
        decor.add(box(0.44, 0.06, 0.44, 0xc2703e, p[0] + o[0], 0.45, p[1] + o[1]));
        decor.add(box(0.1, 0.45, 0.1, 0x6b4a30, p[0] + o[0], 0.22, p[1] + o[1]));
      });
    });

    [[-6.2, 4.6], [6.2, 4.6]].forEach(function (p) {
      var pot = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.17, 0.36, 8), mat(0xb5793f));
      pot.position.set(p[0], 0.18, p[1]); decor.add(pot);
      var leaf = new THREE.Mesh(new THREE.SphereGeometry(0.34, 8, 6), mat(0x4f8a4a));
      leaf.position.set(p[0], 0.62, p[1]); decor.add(leaf);
      addCollider(p[0], p[1], 0.5, 0.5, true);
    });
  }
  buildWorld();

  var cookFood = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), mat(0x8a5a2b));
  cookFood.visible = false;
  cookFood.position.set(0.7, 1.17, -5.0);
  scene.add(cookFood);

  /* ---------- إيدين اللاعب ---------- */
  var hands = new THREE.Group();
  camera.add(hands);
  scene.add(camera);
  function currentOutfit() {
    for (var i = 0; i < OUTFITS.length; i++) if (OUTFITS[i].id === save.outfit) return OUTFITS[i];
    return OUTFITS[0];
  }
  function armMesh(side) {
    var def = currentOutfit();
    var rolled = def.sleeve === 'rolled';
    var g = new THREE.Group();
    var sleeveLen = rolled ? 0.2 : 0.42;
    var sleeve = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, sleeveLen), mat(save.shirt));
    sleeve.position.set(0, 0, 0.08 - sleeveLen / 2);
    g.add(sleeve);
    if (rolled) {
      var fore = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.26), mat(save.skin));
      fore.position.set(0, 0, -0.2);
      g.add(fore);
    }
    var fist = new THREE.Mesh(new THREE.SphereGeometry(0.062, 8, 6), mat(save.skin));
    fist.position.set(0, 0, -0.36); g.add(fist);
    g.position.set(side * 0.3, -0.42, -0.62);
    g.rotation.set(0.5, side * 0.3, side * -0.2);
    g.userData.side = side;
    return g;
  }
  var armR = armMesh(1), armL = armMesh(-1);
  hands.add(armR); hands.add(armL);
  hands.visible = false;

  var heldItem = new THREE.Group();
  var plate = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.085, 0.025, 10), mat(0xf6f1e6));
  heldItem.add(plate);
  var heldFood = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), mat(0x8a5a2b));
  heldFood.position.y = 0.055; heldItem.add(heldFood);
  heldItem.position.set(0.2, -0.13, -0.72);
  heldItem.visible = false;
  camera.add(heldItem);

  function refreshHandColors() {
    while (hands.children.length) hands.remove(hands.children[0]);
    armR = armMesh(1); armL = armMesh(-1);
    hands.add(armR); hands.add(armL);
  }

  /* ---------- اللاعب ---------- */
  var player = { x: 0, z: -3.6, yaw: Math.PI, pitch: -0.02, bob: 0, moving: false, speed: 3.1 };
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
    player.yaw -= dx * 0.0052;
    player.pitch = Math.max(-0.85, Math.min(0.7, player.pitch - dy * 0.0042));
  }, { passive: false });
  function lookEnd(e) { if (e.pointerId === lookId) { lookActive = false; lookId = null; } }
  lookZone.addEventListener('pointerup', lookEnd);
  lookZone.addEventListener('pointercancel', lookEnd);

  /* كيبورد (للتجربة على الكمبيوتر) */
  var keys = {};
  window.addEventListener('keydown', function (e) {
    keys[e.key.toLowerCase()] = true;
    if (e.key === ' ' || e.key.toLowerCase() === 'e') { e.preventDefault(); doAction(); }
  });
  window.addEventListener('keyup', function (e) { keys[e.key.toLowerCase()] = false; });
  // ماوس للف على الكانفس
  canvas.addEventListener('mousedown', function (e) {
    lookActive = true; lookId = 'mouse'; lastX = e.clientX; lastY = e.clientY;
  });
  window.addEventListener('mousemove', function (e) {
    if (!lookActive || lookId !== 'mouse') return;
    var dx = e.clientX - lastX, dy = e.clientY - lastY;
    lastX = e.clientX; lastY = e.clientY;
    player.yaw -= dx * 0.0045;
    player.pitch = Math.max(-0.85, Math.min(0.7, player.pitch - dy * 0.0035));
  });
  window.addEventListener('mouseup', function () { if (lookId === 'mouse') { lookActive = false; lookId = null; } });

  elUse.addEventListener('pointerdown', function (e) { e.preventDefault(); doAction(); }, { passive: false });

  function blocked(x, z) {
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
      var sp = player.speed * len * dt;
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
    heldItem.position.y = -0.13 + hands.position.y;
  }

  /* ---------- الأكل ---------- */
  var DISHES = [
    { id: 'burger', name: 'برجر',   color: 0x8a5a2b, price: 20, cost: 7 },
    { id: 'pizza',  name: 'بيتزا',  color: 0xd9822b, price: 24, cost: 9 },
    { id: 'soup',   name: 'شوربة',  color: 0xd9542b, price: 16, cost: 5 },
    { id: 'salad',  name: 'سلطة',   color: 0x5aa469, price: 14, cost: 4 },
    { id: 'fries',  name: 'بطاطس',  color: 0xe0b93c, price: 12, cost: 3 }
  ];
  var DAY_SECONDS = 600;
  var SEATS = [{ x: -3.2, z: -1.45 }, { x: 0, z: -1.45 }, { x: 3.2, z: -1.45 }];
  var CUSTOMER_SHIRTS = [0x4a86c8, 0xd1495b, 0x5aa469, 0x8e6bbf, 0xe0863c, 0x3b4a5a];
  var CUSTOMER_HATS = [0x2f6f4f, 0xb0303f, 0x2b3a55, 0x6d4c9a, 0x3a3a3a];
  var CUSTOMER_NAMES = ['أحمد', 'منى', 'سعيد', 'نور', 'كريم', 'سلمى', 'حسن', 'ليلى',
    'يوسف', 'مريم', 'طارق', 'هدى', 'عمر', 'جميلة'];
  var tagsEl = $('tags');

  var customers = [];
  var tickets = [];
  var carrying = null;   // { dish, ticket }
  var cook = null;       // { dish, ticket, t, dur, ready, burn }
  var RENT = 30;
  var UPGRADES = [
    { id: 'stove', name: 'بوتاجاز أسرع', price: 60 },
    { id: 'tables', name: 'ترابيزة زيادة', price: 80 }
  ];
  function cookDuration() { return (rest.upgrades && rest.upgrades.stove) ? COOK_DUR * 0.62 : COOK_DUR; }
  var game = { mode: 'menu', day: 1, time: DAY_SECONDS, money: 0,
    sales: 0, expenses: 0, arrivals: 0, served: 0, missed: 0, burns: 0,
    ratingSum: 0, ratingCount: 0, spawnTimer: 1.2 };

  /* ---------- صوت بسيط ---------- */
  var actx = null;
  function beep(freq, dur, type) {
    if (save.sound !== 'on') return;
    try {
      if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
      var o = actx.createOscillator(), g = actx.createGain();
      o.type = type || 'sine'; o.frequency.value = freq;
      g.gain.setValueAtTime(0.09, actx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, actx.currentTime + dur);
      o.connect(g); g.connect(actx.destination);
      o.start(); o.stop(actx.currentTime + dur);
    } catch (e) {}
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

  function spawnCustomer() {
    var free = [];
    for (var i = 0; i < SEATS.length; i++) {
      var used = false;
      for (var j = 0; j < customers.length; j++) if (customers[j].seat === i) used = true;
      if (!used) free.push(i);
    }
    if (!free.length) return;
    var seat = free[Math.floor(Math.random() * free.length)];
    var dish = DISHES[Math.floor(Math.random() * DISHES.length)];
    var mesh = buildCharacter({
      gender: Math.random() < 0.5 ? 'boy' : 'girl',
      outfit: OUTFITS[Math.floor(Math.random() * OUTFITS.length)].id
    });
    mesh.position.set(0, 0, 7.2);
    scene.add(mesh);
    var b = makeBubble();
    var tagEl = document.createElement('div');
    tagEl.className = 'tag';
    tagEl.textContent = CUSTOMER_NAMES[Math.floor(Math.random() * CUSTOMER_NAMES.length)];
    tagsEl.appendChild(tagEl);
    var c = {
      mesh: mesh, seat: seat, dish: dish, state: 'walk_in',
      x: 0, z: 7.2, patience: 46, maxPatience: 46,
      el: b.el, tx: b.tx, fill: b.fill, tagEl: tagEl, y: 0
    };
    customers.push(c);
    game.arrivals++;
  }

  function removeCustomer(c, angry) {
    scene.remove(c.mesh);
    if (c.el.parentNode) c.el.parentNode.removeChild(c.el);
    if (c.tagEl && c.tagEl.parentNode) c.tagEl.parentNode.removeChild(c.tagEl);
    var i = customers.indexOf(c);
    if (i >= 0) customers.splice(i, 1);
    // شيل تذكرته لو لسه موجودة
    for (var k = tickets.length - 1; k >= 0; k--) if (tickets[k].c === c) tickets.splice(k, 1);
    if (carrying && carrying.ticket && carrying.ticket.c === c) { carrying = null; refreshCarry(); }
    if (cook && cook.ticket && cook.ticket.c === c) cook = null;
    if (angry) { game.missed++; beep(150, 0.25, 'square'); }
  }

  /* ---------- تذاكر الطلبات ---------- */
  function refreshTickets() {
    var html = '';
    for (var i = 0; i < tickets.length; i++) {
      var t = tickets[i];
      var st = t.cooked ? (t.carried ? 'شايلها' : 'مستوية') : 'في المطبخ';
      html += '<div class="ticket"><span class="dot" style="background:#' +
        ('000000' + t.dish.color.toString(16)).slice(-6) + '"></span>' + t.dish.name +
        ' <span class="st">' + st + '</span></div>';
    }
    elTickets.innerHTML = html;
  }

  function refreshCarry() {
    hands.visible = !!carrying;
    if (carrying) {
      elCarry.classList.remove('hidden');
      elCarryName.textContent = carrying.dish.name;
      heldItem.visible = true;
      heldFood.material = mat(carrying.dish.color);
    } else {
      elCarry.classList.add('hidden');
      heldItem.visible = false;
    }
  }

  /* ---------- الطبخ ---------- */
  var COOK_DUR = 2.3, READY_WINDOW = 3.0;

  function startCook() {
    var t = null;
    for (var i = 0; i < tickets.length; i++) if (!tickets[i].cooked) { t = tickets[i]; break; }
    if (!t) return;
    cook = { dish: t.dish, ticket: t, t: 0, ready: false, burn: 0 };
    game.expenses += t.dish.cost;
    persistRest();
    cookFood.visible = true;
    cookFood.material = mat(t.dish.color);
    stoveGlow.visible = true;
    beep(420, 0.08);
  }

  function updateCook(dt) {
    if (!cook) { stoveGlow.visible = false; cookFood.visible = false; return; }
    stoveGlow.visible = Math.sin(performance.now() * 0.02) > -0.3;
    var prog = cook.t / cookDuration();
    cookFood.position.set(0.7, 1.17, -5.0);
    var sc = 0.45 + 0.55 * Math.min(1, prog);
    cookFood.scale.set(sc, sc * 0.8, sc);
    if (!cook.ready) {
      cook.t += dt;
      if (cook.t >= cookDuration()) { cook.ready = true; cook.t = cookDuration(); beep(880, 0.12); }
    } else {
      cook.burn += dt;
      if (cook.burn >= READY_WINDOW) {
        cook.ticket.cooked = false;
        game.burns++;
        cook = null;
        stoveGlow.visible = false;
        cookFood.visible = false;
        beep(180, 0.3, 'sawtooth');
        toast('احترق! جرّبه تاني');
      }
    }
  }

  function takeFromPan() {
    if (!cook || !cook.ready) return;
    var t = cook.ticket;
    t.cooked = true; t.carried = true;
    carrying = { dish: cook.dish, ticket: t };
    cook = null;
    stoveGlow.visible = false;
    cookFood.visible = false;
    refreshCarry(); refreshTickets();
    beep(700, 0.1);
  }

  /* ---------- وش بيلف في إيده ---------- */
  function facing(x, z) {
    var fx = -Math.sin(player.yaw), fz = -Math.cos(player.yaw);
    var dx = x - player.x, dz = z - player.z;
    var d = Math.sqrt(dx * dx + dz * dz) || 1;
    return (fx * dx + fz * dz) / d > 0.15;
  }

  function nearestTarget() {
    // البوتاجاز
    var ds = Math.sqrt(Math.pow(player.x - 0, 2) + Math.pow(player.z - (-4.5), 2));
    var best = null, bestD = 999;
    if (ds < 1.6 && facing(0, -4.9)) { best = { type: 'stove' }; bestD = ds; }
    for (var i = 0; i < customers.length; i++) {
      var c = customers[i];
      if (c.state !== 'wait_order' && c.state !== 'wait_food') continue;
      var d = Math.sqrt(Math.pow(player.x - c.x, 2) + Math.pow(player.z - c.z, 2));
      if (d < 2.2 && d < bestD && facing(c.x, c.z)) { best = { type: 'customer', c: c }; bestD = d; }
    }
    return best;
  }

  function promptFor(t) {
    if (!t) return '';
    if (t.type === 'stove') {
      if (cook) {
        if (cook.ready) return 'جاهز! دوس استخدم تشيله';
        return 'بيطبخ… ' + Math.round(cook.t / cookDuration() * 100) + '%';
      }
      for (var i = 0; i < tickets.length; i++) if (!tickets[i].cooked) return 'دوس استخدم تطبخ';
      return 'مفيش طلبات — خد طلب من الزبون الأول';
    }
    var c = t.c;
    if (c.state === 'wait_order') return 'دوس استخدم تاخد الطلب';
    if (carrying) {
      if (carrying.dish.id === c.dish.id) return 'دوس استخدم تقدم الأكل';
      return 'ده مش طلبه';
    }
    return 'مستني الأكل — اطبخه الأول';
  }

  function doAction() {
    if (game.mode !== 'play') return;
    var t = nearestTarget();
    if (!t) return;
    if (t.type === 'stove') {
      if (cook) { if (cook.ready) takeFromPan(); return; }
      startCook();
      return;
    }
    var c = t.c;
    if (c.state === 'wait_order') {
      var tk = { c: c, dish: c.dish, cooked: false, carried: false };
      tickets.push(tk);
      c.state = 'wait_food';
      c.patience = 52; c.maxPatience = 52;
      beep(560, 0.08);
      refreshTickets();
      return;
    }
    if (c.state === 'wait_food') {
      if (!carrying) return;
      if (carrying.dish.id !== c.dish.id) { toast('ده مش طلبه'); return; }
      var price = c.dish.price;
      game.money += price;
      game.sales += price;
      game.served++;
      var leftRatio = Math.max(0, c.patience / c.maxPatience);
      game.ratingSum += 0.5 + 0.5 * leftRatio;
      game.ratingCount++;
      for (var i = tickets.length - 1; i >= 0; i--) if (tickets[i].c === c) tickets.splice(i, 1);
      carrying = null; refreshCarry(); refreshTickets();
      c.state = 'walk_out';
      beep(760, 0.1); setTimeout(function () { beep(980, 0.12); }, 90);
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

  function updateCustomers(dt) {
    for (var i = customers.length - 1; i >= 0; i--) {
      var c = customers[i];
      var s = SEATS[c.seat];
      if (c.state === 'walk_in') {
        var arrived = moveTo(c, s.x, s.z, 1.9, dt);
        c.mesh.position.set(c.x, 0, c.z);
        c.mesh.rotation.y = Math.PI;
        if (arrived) {
          c.x = s.x; c.z = s.z;
          c.state = 'wait_order';
          c.mesh.position.y = 0;
        }
      } else if (c.state === 'wait_order' || c.state === 'wait_food') {
        c.patience -= dt;
        if (c.patience <= 0) { removeCustomer(c, true); continue; }
      } else if (c.state === 'walk_out') {
        var gone = moveTo(c, 0, 7.6, 2.2, dt);
        c.mesh.position.set(c.x, 0, c.z);
        c.mesh.rotation.y = 0;
        if (gone) { removeCustomer(c, false); continue; }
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
    tagV.set(c.x, c.mesh.position.y + 2.45, c.z).project(camera);
    if (tagV.z > 1) { c.tagEl.style.display = 'none'; return; }
    c.tagEl.style.display = 'block';
    c.tagEl.style.left = ((tagV.x * 0.5 + 0.5) * window.innerWidth) + 'px';
    c.tagEl.style.top = ((-tagV.y * 0.5 + 0.5) * window.innerHeight) + 'px';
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
    c.el.style.left = ((projV.x * 0.5 + 0.5) * window.innerWidth) + 'px';
    c.el.style.top = ((-projV.y * 0.5 + 0.5) * window.innerHeight) + 'px';
    var pct = Math.max(0, c.patience / c.maxPatience);
    if (c.state === 'wait_order') {
      c.tx.textContent = 'عايز يطلب';
    } else {
      c.tx.textContent = 'مستني: ' + c.dish.name;
    }
    c.fill.style.width = (pct * 100) + '%';
    if (pct < 0.3) c.el.classList.add('late'); else c.el.classList.remove('late');
  }

  /* ---------- واجهة اللعب ---------- */
  function updateHUD() {
    elMoney.textContent = game.money;
    elServed.textContent = game.served;
    var dayEl = $('hDay');
    if (dayEl) dayEl.textContent = game.day;
    var t = Math.max(0, Math.ceil(game.time));
    var m = Math.floor(t / 60), s = t % 60;
    elTime.textContent = m + ':' + (s < 10 ? '0' + s : s);
  }

  var toastEl = null, toastTimer = 0;
  function toast(msg) {
    if (!toastEl) { toastEl = document.createElement('div'); toastEl.className = 'toast'; document.body.appendChild(toastEl); }
    toastEl.textContent = msg;
    toastEl.style.display = 'block';
    toastTimer = 1.2;
  }

  /* ---------- شاشات ---------- */
  var SCREENS = ['menu', 'customize', 'settings', 'end'];
  function showScreen(id) {
    SCREENS.forEach(function (s) { $(s).classList.toggle('hidden', s !== id); });
  }
  function hideAllScreens() { SCREENS.forEach(function (s) { $(s).classList.add('hidden'); }); }

  function clearDay() {
    customers.slice().forEach(function (c) { removeCustomer(c, false); });
    tickets.length = 0;
    carrying = null; cook = null;
    if (stoveGlow) stoveGlow.visible = false;
    if (cookFood) cookFood.visible = false;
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
    game.mode = 'play';
    game.day = rest.day || 1;
    game.money = rest.money || 0;
    clearDay();
  }

  function nextDay() {
    game.mode = 'play';
    game.day += 1;
    persistRest();
    clearDay();
  }

  function endGame() {
    game.mode = 'end';
    if (toastEl) toastEl.style.display = 'none';
    hudEl.classList.add('hidden');
    var stillInside = 0;
    customers.forEach(function (c) {
      if (c.state === 'wait_order' || c.state === 'wait_food' || c.state === 'walk_in') stillInside++;
    });
    customers.slice().forEach(function (c) { removeCustomer(c, false); });
    game.expenses += RENT;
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
  var pvRenderer = new THREE.WebGLRenderer({ canvas: pvCanvas, antialias: true });
  pvRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  pvRenderer.setSize(pvCanvas.width, pvCanvas.height, false);
  if ('outputEncoding' in pvRenderer && THREE.sRGBEncoding) pvRenderer.outputEncoding = THREE.sRGBEncoding;
  var pvScene = new THREE.Scene();
  pvScene.background = new THREE.Color(0xefe2cd);
  var pvCam = new THREE.PerspectiveCamera(30, pvCanvas.width / pvCanvas.height, 0.1, 20);
  pvCam.position.set(0, 1.02, 4.7);
  pvCam.lookAt(0, 0.98, 0);
  pvScene.add(new THREE.HemisphereLight(0xffffff, 0x9a8a76, 1.15));
  var pvDir = new THREE.DirectionalLight(0xfff4e2, 0.85);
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
    low: { dpr: 1, shadows: false, decor: true, maxCustomers: 1, lamp: false,
      note: 'أخف حاجة: دقة أقل، من غير ظلال، وزبون واحد' },
    med: { dpr: 1.35, shadows: false, decor: true, maxCustomers: 2, lamp: true,
      note: 'متوسط: الديكور كله وزبونين، من غير ظلال' },
    high: { dpr: 2, shadows: true, decor: true, maxCustomers: 3, lamp: true,
      note: 'عالي: ظلال + دقة أعلى + ٣ زباين' }
  };
  var maxCustomers = 2;

  function applyQuality() {
    var q = QUALITY[save.quality] || QUALITY.med;
    var dpr = Math.min(window.devicePixelRatio || 1, q.dpr);
    renderer.setPixelRatio(dpr);
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    renderer.shadowMap.enabled = q.shadows;
    renderer.shadowMap.type = THREE.BasicShadowMap;
    dir.castShadow = q.shadows;
    dir.shadow.bias = -0.0025;
    if (q.shadows) {
      dir.shadow.mapSize.width = 512;
      dir.shadow.mapSize.height = 512;
      dir.shadow.camera.left = -9; dir.shadow.camera.right = 9;
      dir.shadow.camera.top = 9; dir.shadow.camera.bottom = -9;
      dir.shadow.camera.near = 1; dir.shadow.camera.far = 30;
      dir.shadow.camera.updateProjectionMatrix();
    }
    decor.visible = q.decor;
    lamp.visible = q.lamp;
    maxCustomers = Math.min(3, q.maxCustomers + ((rest.upgrades && rest.upgrades.tables) ? 1 : 0));
    scene.traverse(function (o) {
      if (o.isMesh) {
        o.castShadow = q.shadows;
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

  /* ---------- تطوير المطعم ---------- */
  function renderShop() {
    var box = $('shop');
    if (!box) return;
    box.innerHTML = '';
    UPGRADES.forEach(function (u) {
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
        rest.upgrades[u.id] = 1;
        persistRest();
        if ($('eMoney2')) $('eMoney2').textContent = game.money + ' جنيه';
        applyQuality();
        renderShop();
        beep(820, 0.1);
      });
      box.appendChild(b);
    });
  }

  /* ---------- خانات الحفظ ---------- */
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
          sp.textContent = 'يوم ' + (sl.day || 1) + ' • ' + (sl.money || 0) + ' جنيه';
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
  $('startBtn').addEventListener('click', function () {
    save.name = ($('nameInput').value || '').trim() || 'الشيف';
    persist();
    startGame();
  });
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
  $('custSave').addEventListener('click', function () {
    save.name = ($('custName').value || '').trim() || 'الشيف';
    if ($('shopInput')) save.shopName = ($('shopInput').value || '').trim() || save.shopName;
    persist();
    $('nameInput').value = save.name;
    pvTag.textContent = save.name;
    persist();
    renderSlots();
    showScreen('menu');
  });
  $('custBack').addEventListener('click', function () {
    $('nameInput').value = save.name || '';
    showScreen('menu');
  });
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
      if (save.sound === 'on') beep(660, 0.08);
    });
  });
  $('nextDayBtn').addEventListener('click', nextDay);
  $('menuBtn').addEventListener('click', function () { game.mode = 'menu'; renderSlots(); showScreen('menu'); });

  /* ---------- الحلقة الرئيسية ---------- */
  var clock = performance.now();
  var menuT = 0;

  function loop(now) {
    var dt = (now - clock) / 1000;
    clock = now;
    if (dt > 0.06) dt = 0.06;

    if (game.mode === 'play') {
      updatePlayer(dt);
      updateCustomers(dt);
      updateCook(dt);

      game.time -= dt;
      if (game.time <= 0) { game.time = 0; updateHUD(); endGame(); }
      else {
        game.spawnTimer -= dt;
        if (game.spawnTimer <= 0) {
          if (customers.length < maxCustomers) spawnCustomer();
          game.spawnTimer = 7 + Math.random() * 4;
        }
        var tgt = nearestTarget();
        var p = promptFor(tgt);
        if (p) { elPrompt.textContent = p; elPrompt.classList.remove('hidden'); }
        else elPrompt.classList.add('hidden');
        updateHUD();
      }
      if (toastTimer > 0) {
        toastTimer -= dt;
        if (toastTimer <= 0 && toastEl) toastEl.style.display = 'none';
      }
    } else {
      menuT += dt;
      camera.position.set(0, 1.68, 3.0);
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
    requestAnimationFrame(loop);
  }

  applyQuality();
  paintSettings();
  renderSlots();
  $('nameInput').value = save.name || '';
  refreshHandColors();
  requestAnimationFrame(loop);
  window.MATAMNA = { state: game, player: player, customers: customers, tickets: tickets, action: doAction };
})();
