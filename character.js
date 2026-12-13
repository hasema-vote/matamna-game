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
      g.add(bx(0.05, 0.34, 0.03, def.apronColor, 0, 1.03, 0.15));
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

    /* دراعات بمفصل كتف عشان تتحرك */
    var armX = torsoW / 2 + 0.08;
    var arms = [];
    [-1, 1].forEach(function (side) {
      var arm = new THREE.Group();
      arm.position.set(side * armX, 1.18, 0);
      if (def.sleeve === 'rolled') {
        arm.add(bx(0.13, 0.26, 0.15, shirt, 0, -0.12, 0));
        arm.add(bx(0.12, 0.24, 0.14, skin, 0, -0.37, 0));
        arm.add(bx(0.15, 0.05, 0.17, shirt, 0, -0.25, 0));
      } else {
        arm.add(bx(0.13, 0.5, 0.15, shirt, 0, -0.26, 0));
        arm.add(bx(0.135, 0.05, 0.155, shade(shirt, 0.9), 0, -0.49, 0));
      }
      arm.add(bx(0.12, 0.12, 0.13, skin, 0, -0.54, 0));
      g.add(arm);
      arms.push(arm);
    });

    /* ---------- رقبة + راس + وش ---------- */
    var HY = 1.47;                                          // مركز الراس
    var eyeCol = o.eyes || '#3a2416';
    var HAIR = o.hair || '#2b2015';
    var style = o.hairStyle || (girl ? 'long' : 'short');
    var mood = o.mood || 'smile';

    g.add(bx(0.14, 0.1, 0.14, skinDark, 0, 1.29, 0));        // رقبة
    /* الراس: صندوق رئيسي + دقن أضيق + جبهة عشان تبان مدورة مش مكعب */
    g.add(bx(0.36, 0.30, 0.34, skin, 0, HY, 0));
    g.add(bx(0.30, 0.09, 0.30, skin, 0, HY - 0.19, 0.012));
    g.add(bx(0.34, 0.06, 0.33, skin, 0, HY + 0.16, 0));
    g.add(bx(0.16, 0.03, 0.2, shade(skin, 1.05), 0, HY + 0.186, 0.06));

    /* ودان */
    [-1, 1].forEach(function (s) {
      g.add(bx(0.05, 0.11, 0.09, skin, s * 0.195, HY - 0.02, 0));
      g.add(bx(0.02, 0.06, 0.05, skinDark, s * 0.216, HY - 0.02, 0.006));
    });

    /* عيون: بياض + قزحية + بؤبؤ + لمعة + جفن */
    [-0.082, 0.082].forEach(function (x) {
      var sd = x < 0 ? -1 : 1;
      g.add(bx(0.095, 0.075, 0.02, '#fdfaf3', x, HY + 0.025, 0.168));
      g.add(bx(0.05, 0.055, 0.022, eyeCol, x + sd * 0.004, HY + 0.02, 0.176));
      g.add(bx(0.026, 0.03, 0.02, '#1a120b', x + sd * 0.004, HY + 0.018, 0.181));
      g.add(bx(0.015, 0.015, 0.02, '#ffffff', x + sd * 0.019, HY + 0.038, 0.183));
      g.add(bx(0.1, 0.016, 0.022, shade(skin, 0.7), x, HY + 0.069, 0.169));
    });
    /* حواجب */
    [-1, 1].forEach(function (s) {
      var br = bx(0.1, 0.024, 0.022, HAIR, s * 0.082, HY + 0.1, 0.168);
      br.rotation.z = s * -0.12;
      g.add(br);
    });

    /* منخار */
    g.add(bx(0.07, 0.075, 0.06, shade(skin, 1.03), 0, HY - 0.045, 0.172));
    g.add(bx(0.076, 0.022, 0.05, skinDark, 0, HY - 0.078, 0.176));

    /* بوق */
    var mcol = '#a8544a';
    if (mood === 'sad') {
      g.add(bx(0.1, 0.02, 0.018, mcol, 0, HY - 0.142, 0.172));
      g.add(bx(0.026, 0.02, 0.018, mcol, -0.055, HY - 0.13, 0.172));
      g.add(bx(0.026, 0.02, 0.018, mcol, 0.055, HY - 0.13, 0.172));
    } else {
      g.add(bx(0.105, 0.024, 0.018, mcol, 0, HY - 0.145, 0.172));
      g.add(bx(0.026, 0.032, 0.018, mcol, -0.058, HY - 0.132, 0.172));
      g.add(bx(0.026, 0.032, 0.018, mcol, 0.058, HY - 0.132, 0.172));
      g.add(bx(0.07, 0.012, 0.016, shade('#a8544a', 1.3), 0, HY - 0.158, 0.171));
    }
    /* خدود */
    [-1, 1].forEach(function (s) {
      g.add(bx(0.055, 0.035, 0.012, '#e79b86', s * 0.128, HY - 0.075, 0.169));
    });
    /* شنب */
    if (o.mustache) {
      g.add(bx(0.13, 0.028, 0.02, HAIR, 0, HY - 0.1, 0.173));
      g.add(bx(0.03, 0.02, 0.02, HAIR, -0.068, HY - 0.108, 0.173));
      g.add(bx(0.03, 0.02, 0.02, HAIR, 0.068, HY - 0.108, 0.173));
    }
    /* نضارة */
    if (o.glasses) {
      [-1, 1].forEach(function (s) {
        g.add(bx(0.115, 0.012, 0.02, '#3a3f46', s * 0.082, HY + 0.062, 0.172));
        g.add(bx(0.115, 0.012, 0.02, '#3a3f46', s * 0.082, HY - 0.012, 0.172));
        g.add(bx(0.012, 0.078, 0.02, '#3a3f46', s * 0.024, HY + 0.025, 0.172));
        g.add(bx(0.012, 0.078, 0.02, '#3a3f46', s * 0.14, HY + 0.025, 0.172));
      });
      g.add(bx(0.05, 0.012, 0.02, '#3a3f46', 0, HY + 0.03, 0.172));
    }

    /* شعر — أشكال مختلفة */
    if (style === 'bald') {
      g.add(bx(0.05, 0.09, 0.09, HAIR, -0.185, HY - 0.05, 0));
      g.add(bx(0.05, 0.09, 0.09, HAIR, 0.185, HY - 0.05, 0));
    } else if (style === 'long' || (girl && style === 'short')) {
      g.add(bx(0.42, 0.44, 0.15, HAIR, 0, 1.38, -0.17));      // شعر طويل ورا
      g.add(bx(0.43, 0.11, 0.4, HAIR, 0, 1.7, -0.01));        // فوق
      g.add(bx(0.36, 0.06, 0.05, HAIR, 0, 1.645, 0.16));      // غرة
      g.add(bx(0.09, 0.52, 0.15, HAIR, -0.225, 1.36, 0));     // خصلة شمال
      g.add(bx(0.09, 0.52, 0.15, HAIR, 0.225, 1.36, 0));      // خصلة يمين
      g.add(bx(0.17, 0.42, 0.15, HAIR, 0, 1.26, -0.3));       // ديل
      g.add(bx(0.1, 0.1, 0.1, o.tieColor || '#d1495b', 0.16, 1.6, -0.14));
    } else if (style === 'bun') {
      g.add(bx(0.4, 0.1, 0.38, HAIR, 0, 1.69, -0.01));
      g.add(bx(0.34, 0.06, 0.06, HAIR, 0, 1.645, 0.155));
      g.add(bx(0.16, 0.16, 0.16, HAIR, 0, 1.72, -0.26));
      g.add(bx(0.06, 0.2, 0.12, HAIR, -0.2, 1.55, -0.06));
      g.add(bx(0.06, 0.2, 0.12, HAIR, 0.2, 1.55, -0.06));
    } else if (style === 'curly') {
      g.add(bx(0.42, 0.1, 0.4, HAIR, 0, 1.69, -0.01));
      [[-0.14, 1.75, 0.06], [0.14, 1.75, 0.06], [0, 1.77, -0.08], [-0.16, 1.72, -0.14], [0.16, 1.72, -0.14], [0, 1.74, 0.12]].forEach(function (p) {
        g.add(bx(0.13, 0.13, 0.13, HAIR, p[0], p[1], p[2]));
      });
      g.add(bx(0.06, 0.14, 0.12, HAIR, -0.2, 1.56, -0.03));
      g.add(bx(0.06, 0.14, 0.12, HAIR, 0.2, 1.56, -0.03));
    } else if (style === 'side') {
      g.add(bx(0.36, 0.1, 0.34, HAIR, 0, 1.685, -0.01));
      g.add(bx(0.2, 0.05, 0.06, HAIR, -0.06, 1.645, 0.16));
      g.add(bx(0.05, 0.09, 0.09, HAIR, -0.18, 1.56, 0.02));
      g.add(bx(0.05, 0.09, 0.09, HAIR, 0.18, 1.56, 0.02));
      g.add(bx(0.35, 0.13, 0.1, HAIR, 0, 1.58, -0.145));
    } else {
      g.add(bx(0.37, 0.1, 0.35, HAIR, 0, 1.685, -0.01));
      g.add(bx(0.35, 0.05, 0.05, HAIR, 0, 1.648, 0.155));
      g.add(bx(0.05, 0.1, 0.09, HAIR, -0.185, 1.55, 0));
      g.add(bx(0.05, 0.1, 0.09, HAIR, 0.185, 1.55, 0));
      g.add(bx(0.35, 0.15, 0.1, HAIR, 0, 1.575, -0.145));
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
    g.userData.arms = arms;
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
    if (mesh.userData.arms) {
      for (var a = 0; a < mesh.userData.arms.length; a++) mesh.userData.arms[a].rotation.x = sit ? -0.55 : 0;
    }
    mesh.userData.sitOffset = sit ? -0.21 : 0;
  };

  window.OUTFITS = OUTFITS;
  window.buildCharacter = buildCharacter;
})();
