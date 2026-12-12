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
  /* تغميق/تفتيح لون */
  function shade(hex, f) {
    var n = parseInt(String(hex).replace('#', ''), 16);
    if (isNaN(n)) return hex;
    var r = Math.max(0, Math.min(255, Math.round(((n >> 16) & 255) * f)));
    var g = Math.max(0, Math.min(255, Math.round(((n >> 8) & 255) * f)));
    var b = Math.max(0, Math.min(255, Math.round((n & 255) * f)));
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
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
    var skinDark = shade(skin, 0.86);
    var girl = o.gender === 'girl';
    var g = new THREE.Group();

    var torsoW = girl ? 0.42 : 0.54;
    var torsoH = girl ? 0.56 : 0.6;
    var useSkirt = girl && def.skirt;

    /* ---------- رجلين (مفصلين عشان الزبون يقعد) ---------- */
    var hipY = 0.66;
    var legX = girl ? 0.1 : 0.12;
    var legCol = useSkirt ? skin : def.pants;
    function legGroup(side) {
      var hip = new THREE.Group();
      hip.position.set(side * legX, hipY, 0);
      hip.add(bx(0.145, 0.32, 0.19, legCol, 0, -0.16, 0));
      var knee = new THREE.Group();
      knee.position.set(0, -0.32, 0);
      hip.add(knee);
      knee.add(bx(0.13, 0.3, 0.17, legCol, 0, -0.15, 0));
      knee.add(bx(0.16, 0.09, 0.25, '#2b2b33', 0, -0.31, 0.035));
      hip.userData.knee = knee;
      return hip;
    }
    var legL = legGroup(-1), legR = legGroup(1);
    g.add(legL); g.add(legR);

    /* تنورة (للبنت) */
    if (useSkirt) {
      var skc = def.skirtColor || def.pants;
      g.add(bx(0.5, 0.16, 0.34, skc, 0, 0.62, 0));
      g.add(bx(0.58, 0.16, 0.4, skc, 0, 0.5, 0));
    }

    /* جسم */
    g.add(bx(torsoW, torsoH, 0.3, shirt, 0, 0.95, 0));
    g.add(bx(torsoW * 0.94, 0.1, 0.31, shade(shirt, 0.9), 0, 0.66, 0)); // حزام الجسم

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
        g.add(bx(0.135, 0.05, 0.155, shade(shirt, 0.9), side * armX, 0.69, 0));
      }
      g.add(bx(0.12, 0.12, 0.13, skin, side * armX, 0.64, 0));
    });

    /* ---------- رقبة + راس + وش ---------- */
    g.add(bx(0.13, 0.09, 0.13, skinDark, 0, 1.29, 0));
    g.add(bx(0.34, 0.31, 0.32, skin, 0, 1.47, 0));            // الراس
    g.add(bx(0.33, 0.09, 0.31, skin, 0, 1.6, -0.01));         // قمة الراس
    g.add(bx(0.05, 0.1, 0.08, skinDark, -0.185, 1.46, 0));    // ودن
    g.add(bx(0.05, 0.1, 0.08, skinDark, 0.185, 1.46, 0));     // ودن
    /* عيون */
    [-0.075, 0.075].forEach(function (x) {
      g.add(bx(0.08, 0.062, 0.014, '#fdfaf3', x, 1.495, 0.162));
      g.add(bx(0.038, 0.05, 0.02, '#2b2015', x + (x < 0 ? 0.006 : -0.006), 1.492, 0.168));
      g.add(bx(0.09, 0.019, 0.014, shade(skin, 0.5), x, 1.548, 0.161));  // حاجب
    });
    /* منخار */
    g.add(bx(0.055, 0.07, 0.05, skinDark, 0, 1.435, 0.168));
    /* بوق (ابتسامة) */
    g.add(bx(0.1, 0.022, 0.016, '#a8544a', 0, 1.385, 0.164));
    g.add(bx(0.022, 0.026, 0.016, '#a8544a', -0.052, 1.396, 0.164));
    g.add(bx(0.022, 0.026, 0.016, '#a8544a', 0.052, 1.396, 0.164));

    /* شعر */
    var HAIR = o.hair || '#2b2015';
    if (girl) {
      g.add(bx(0.44, 0.56, 0.16, HAIR, 0, 1.32, -0.17));      // شعر طويل ورا
      g.add(bx(0.43, 0.11, 0.4, HAIR, 0, 1.7, -0.01));        // فوق
      g.add(bx(0.36, 0.06, 0.05, HAIR, 0, 1.645, 0.16));      // غرة
      g.add(bx(0.09, 0.52, 0.15, HAIR, -0.225, 1.36, 0));     // خصلة شمال
      g.add(bx(0.09, 0.52, 0.15, HAIR, 0.225, 1.36, 0));      // خصلة يمين
      g.add(bx(0.17, 0.42, 0.15, HAIR, 0, 1.26, -0.3));       // ديل
      g.add(bx(0.1, 0.1, 0.1, '#d1495b', 0.16, 1.6, -0.14));  // توكة
    } else {
      g.add(bx(0.35, 0.1, 0.33, HAIR, 0, 1.665, -0.01));      // فوق
      g.add(bx(0.35, 0.16, 0.1, HAIR, 0, 1.575, -0.145));     // ورا
      g.add(bx(0.05, 0.1, 0.09, HAIR, -0.175, 1.54, 0));      // جنب
      g.add(bx(0.05, 0.1, 0.09, HAIR, 0.175, 1.54, 0));       // جنب
      g.add(bx(0.34, 0.05, 0.04, HAIR, 0, 1.635, 0.15));      // غرة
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

    g.userData.legs = [legL, legR];
    return g;
  }

  /* وضعية القعاد — الزبون يقعد على الكرسي */
  window.setPose = function (mesh, mode) {
    var legs = mesh && mesh.userData && mesh.userData.legs;
    if (!legs) return;
    var sit = mode === 'sit';
    for (var i = 0; i < legs.length; i++) {
      legs[i].rotation.x = sit ? -1.45 : 0;
      if (legs[i].userData.knee) legs[i].userData.knee.rotation.x = sit ? 1.32 : 0;
    }
    mesh.userData.sitOffset = sit ? -0.21 : 0;
  };

  window.OUTFITS = OUTFITS;
  window.buildCharacter = buildCharacter;
})();
