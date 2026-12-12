/* ============ شخصيات مطعمنا — أطقم low-poly ============ */
(function () {
  'use strict';
  var _matCache = {};
  function m(col) {
    if (!_matCache[col]) _matCache[col] = new THREE.MeshLambertMaterial({ color: new THREE.Color(col) });
    return _matCache[col];
  }
  function bx(w, h, d, col, x, y, z) {
    var mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m(col));
    mesh.position.set(x || 0, y || 0, z || 0);
    return mesh;
  }
  function cyl(rt, rb, h, seg, col, x, y, z) {
    var mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m(col));
    mesh.position.set(x || 0, y || 0, z || 0);
    return mesh;
  }

  /* كل طقم: شكل مختلف مش لون بس */
  var OUTFITS = [
    { id: 'chef', name: 'شيف', shirt: '#f6f3ea', pants: '#3c3c47', hat: '#f6f3ea',
      hatType: 'toque', apron: 'full', apronColor: '#4a4a58', sleeve: 'long', trim: '#c9c4b4' },
    { id: 'cook', name: 'مساعد مطبخ', shirt: '#4a86c8', pants: '#2f3540', hat: '#b0303f',
      hatType: 'bandana', apron: 'half', apronColor: '#2f3540', sleeve: 'rolled' },
    { id: 'cashier', name: 'كاشير', shirt: '#e9dfc6', pants: '#3b3b46', hat: '#6d4c9a',
      hatType: 'flatcap', vest: '#6d4c9a', sleeve: 'long', skirt: true, skirtColor: '#6d4c9a' },
    { id: 'manager', name: 'مدير', shirt: '#2b3a55', pants: '#2b3a55', hat: null,
      hatType: 'none', tie: '#d1495b', collar: true, sleeve: 'long' },
    { id: 'delivery', name: 'توصيل', shirt: '#e0863c', pants: '#3b3b46', hat: '#e0863c',
      hatType: 'cap', backpack: '#8a5a2b', sleeve: 'long' },
    { id: 'pizza', name: 'بيتزا', shirt: '#f6f3ea', pants: '#4a4a58', hat: '#f6f3ea',
      hatType: 'flatcap', apron: 'full', apronColor: '#b0303f', stripes: true, sleeve: 'rolled',
      skirt: true, skirtColor: '#b0303f' }
  ];

  function buildCharacter(o) {
    o = o || {};
    var def = null;
    for (var i = 0; i < OUTFITS.length; i++) if (OUTFITS[i].id === (o.outfit || 'chef')) def = OUTFITS[i];
    if (!def) def = OUTFITS[0];
    var shirt = o.shirt || def.shirt;
    var hatCol = o.hat || def.hat || shirt;
    var skin = o.skin || '#e0b48c';
    var girl = o.gender === 'girl';
    var g = new THREE.Group();

    var torsoW = girl ? 0.42 : 0.54;
    var torsoH = girl ? 0.56 : 0.6;
    var useSkirt = girl && def.skirt;

    /* رجلين + جزمة */
    var legX = girl ? 0.1 : 0.12;
    var legCol = useSkirt ? skin : def.pants;
    g.add(bx(0.14, 0.6, 0.19, legCol, -legX, 0.36, 0));
    g.add(bx(0.14, 0.6, 0.19, legCol, legX, 0.36, 0));
    g.add(bx(0.17, 0.09, 0.26, '#2b2b33', -legX, 0.05, 0.03));
    g.add(bx(0.17, 0.09, 0.26, '#2b2b33', legX, 0.05, 0.03));

    /* تنورة (للبنت) */
    if (useSkirt) {
      var skc = def.skirtColor || def.pants;
      g.add(bx(0.5, 0.16, 0.34, skc, 0, 0.62, 0));
      g.add(bx(0.58, 0.16, 0.4, skc, 0, 0.5, 0));
    }

    /* جسم */
    var torso = bx(torsoW, torsoH, 0.3, shirt, 0, 0.95, 0);
    g.add(torso);

    /* فيست */
    if (def.vest) {
      g.add(bx(torsoW * 0.86, torsoH * 0.86, 0.33, def.vest, 0, 0.95, 0.0));
      g.add(bx(0.07, torsoH * 0.8, 0.02, '#f6f3ea', 0, 0.95, 0.17));
    }
    /* ياقة + كرافة */
    if (def.collar) g.add(bx(0.2, 0.1, 0.32, '#e9e4d6', 0, 1.24, 0));
    if (def.tie) {
      g.add(bx(0.09, 0.3, 0.03, def.tie, 0, 1.05, 0.17));
      g.add(bx(0.12, 0.08, 0.035, def.tie, 0, 1.2, 0.17));
    }
    /* أزرار الشيف */
    if (def.trim) {
      g.add(bx(0.02, torsoH * 0.8, 0.02, def.trim, -0.1, 0.95, 0.16));
      g.add(bx(0.02, torsoH * 0.8, 0.02, def.trim, 0.1, 0.95, 0.16));
    }

    /* مرولة */
    if (def.apron === 'full') {
      g.add(bx(torsoW * 0.82, 0.56, 0.04, def.apronColor, 0, 0.86, 0.16));
      g.add(bx(0.05, 0.5, 0.03, def.apronColor, 0, 1.16, 0.15));
      if (def.stripes) {
        for (var s = -1; s <= 1; s++) g.add(bx(0.06, 0.54, 0.045, '#f6f3ea', s * 0.14, 0.86, 0.163));
      }
    } else if (def.apron === 'half') {
      g.add(bx(torsoW * 0.9, 0.3, 0.04, def.apronColor, 0, 0.66, 0.16));
    }

    /* شنطة ظهر */
    if (def.backpack) {
      g.add(bx(0.34, 0.4, 0.18, def.backpack, 0, 1.0, -0.24));
      g.add(bx(0.06, 0.36, 0.03, def.backpack, -0.12, 1.05, 0.16));
      g.add(bx(0.06, 0.36, 0.03, def.backpack, 0.12, 1.05, 0.16));
    }

    /* دراعات */
    var armX = torsoW / 2 + 0.08;
    [-1, 1].forEach(function (side) {
      if (def.sleeve === 'rolled') {
        g.add(bx(0.13, 0.26, 0.15, shirt, side * armX, 1.06, 0));
        g.add(bx(0.12, 0.24, 0.14, skin, side * armX, 0.81, 0));
        g.add(bx(0.15, 0.05, 0.17, shirt, side * armX, 0.93, 0));
      } else {
        g.add(bx(0.13, 0.5, 0.15, shirt, side * armX, 0.92, 0));
      }
      g.add(bx(0.12, 0.12, 0.13, skin, side * armX, 0.64, 0));
    });

    /* رقبة + راس */
    g.add(bx(0.14, 0.08, 0.14, skin, 0, 1.3, 0));
    var head = bx(0.36, 0.34, 0.34, skin, 0, 1.47, 0);
    g.add(head);
    g.add(bx(0.3, 0.24, 0.02, '#f4cdaa', 0, 1.45, 0.171));
    g.add(bx(0.07, 0.07, 0.02, '#ffffff', -0.075, 1.49, 0.178));
    g.add(bx(0.07, 0.07, 0.02, '#ffffff', 0.075, 1.49, 0.178));
    g.add(bx(0.035, 0.035, 0.02, '#2b2015', -0.075, 1.49, 0.182));
    g.add(bx(0.035, 0.035, 0.02, '#2b2015', 0.075, 1.49, 0.182));
    g.add(bx(0.09, 0.025, 0.02, '#a85a4a', 0, 1.4, 0.178));
    g.add(bx(0.16, 0.05, 0.02, '#3a2a20', 0, 1.6, 0.16));

    /* شعر */
    var HAIR = '#2b2015';
    if (girl) {
      g.add(bx(0.44, 0.56, 0.16, HAIR, 0, 1.32, -0.17));      // شعر طويل ورا
      g.add(bx(0.43, 0.11, 0.4, HAIR, 0, 1.7, -0.01));        // فوق
      g.add(bx(0.4, 0.07, 0.06, HAIR, 0, 1.64, 0.17));        // غرة
      g.add(bx(0.09, 0.52, 0.15, HAIR, -0.225, 1.36, 0));     // خصلة شمال
      g.add(bx(0.09, 0.52, 0.15, HAIR, 0.225, 1.36, 0));      // خصلة يمين
      g.add(bx(0.17, 0.42, 0.15, HAIR, 0, 1.26, -0.3));       // ديل
      g.add(bx(0.1, 0.1, 0.1, '#d1495b', 0.16, 1.6, -0.14));  // توكة
    } else {
      g.add(bx(0.4, 0.1, 0.39, HAIR, 0, 1.68, -0.01));
      g.add(bx(0.4, 0.18, 0.08, HAIR, 0, 1.56, -0.16));
      g.add(bx(0.05, 0.12, 0.1, HAIR, -0.19, 1.52, 0));
      g.add(bx(0.05, 0.12, 0.1, HAIR, 0.19, 1.52, 0));
    }

    /* غطاء راس */
    var t = def.hatType;
    if (t === 'toque') {
      g.add(bx(0.36, 0.09, 0.35, hatCol, 0, 1.66, 0));
      g.add(cyl(0.16, 0.15, 0.3, 10, hatCol, 0, 1.85, 0));
    } else if (t === 'bandana') {
      g.add(bx(0.37, 0.1, 0.36, hatCol, 0, 1.64, 0));
      g.add(bx(0.1, 0.14, 0.1, hatCol, 0, 1.56, -0.19));
    } else if (t === 'flatcap') {
      g.add(bx(0.38, 0.09, 0.37, hatCol, 0, 1.65, -0.01));
      g.add(bx(0.34, 0.05, 0.16, hatCol, 0, 1.63, 0.24));
    } else if (t === 'cap') {
      g.add(bx(0.38, 0.12, 0.37, hatCol, 0, 1.66, 0));
      g.add(bx(0.3, 0.04, 0.2, hatCol, 0, 1.62, 0.25));
    }
    return g;
  }

  window.OUTFITS = OUTFITS;
  window.buildCharacter = buildCharacter;
})();
