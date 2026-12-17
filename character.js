/* ============ شخصيات مطعمنا — أطقم مدورة (low-poly) ============ */
(function () {
  'use strict';
  var _matCache = {};
  function m(col) {
    if (!_matCache[col]) _matCache[col] = new THREE.MeshLambertMaterial({ color: new THREE.Color(col) });
    return _matCache[col];
  }
  function add(parent, geo, col, x, y, z) {
    var mesh = new THREE.Mesh(geo, m(col));
    mesh.position.set(x || 0, y || 0, z || 0);
    parent.add(mesh);
    return mesh;
  }
  function bx(p, w, h, d, col, x, y, z) { return add(p, new THREE.BoxGeometry(w, h, d), col, x, y, z); }
  function cyl(p, rt, rb, h, seg, col, x, y, z) { return add(p, new THREE.CylinderGeometry(rt, rb, h, seg), col, x, y, z); }
  function sph(p, r, col, x, y, z, sx, sy, sz) {
    var me = add(p, new THREE.SphereGeometry(r, 10, 8), col, x, y, z);
    me.scale.set(sx || 1, sy || 1, sz || 1);
    return me;
  }
  function shade(hex, f) {
    var n = parseInt(String(hex).replace('#', ''), 16);
    if (isNaN(n)) return hex;
    var r = Math.max(0, Math.min(255, Math.round(((n >> 16) & 255) * f)));
    var g = Math.max(0, Math.min(255, Math.round(((n >> 8) & 255) * f)));
    var b = Math.max(0, Math.min(255, Math.round((n & 255) * f)));
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  }

  /* كل طقم بشكله مش لون بس */
  var OUTFITS = [
    { id: 'chef', name: 'شيف', shirt: '#f7f4ec', pants: '#3f4350', hat: '#f7f4ec',
      hatType: 'toque', apron: 'full', apronColor: '#8fb43a', sleeve: 'long', trim: '#e6e1d2' },
    { id: 'cook', name: 'مساعد مطبخ', shirt: '#7fb6dd', pants: '#333a46', hat: '#b0303f',
      hatType: 'bandana', apron: 'half', apronColor: '#333a46', sleeve: 'rolled' },
    { id: 'cashier', name: 'كاشير', shirt: '#efe6cc', pants: '#3f4350', hat: '#7a5aa8',
      hatType: 'flatcap', vest: '#7a5aa8', sleeve: 'long', skirt: true, skirtColor: '#7a5aa8' },
    { id: 'manager', name: 'مدير', shirt: '#31415e', pants: '#31415e', hat: null,
      hatType: 'none', tie: '#d1495b', collar: true, sleeve: 'long' },
    { id: 'delivery', name: 'توصيل', shirt: '#e58f3f', pants: '#3f4350', hat: '#e58f3f',
      hatType: 'cap', backpack: '#8a5a2b', sleeve: 'long' },
    { id: 'pizza', name: 'بيتزا', shirt: '#f7f4ec', pants: '#4a4a58', hat: '#f7f4ec',
      hatType: 'toque', apron: 'full', apronColor: '#c9542f', stripes: true, sleeve: 'rolled',
      skirt: true, skirtColor: '#c9542f' }
  ];

  function buildCharacter(o) {
    o = o || {};
    var def = OUTFITS[0];
    for (var i = 0; i < OUTFITS.length; i++) if (OUTFITS[i].id === (o.outfit || 'chef')) def = OUTFITS[i];
    var shirt = o.shirt || def.shirt;
    var hatCol = o.hat || def.hat || shirt;
    var skin = o.skin || '#e8bd93';
    var skinDark = shade(skin, 0.88);
    var girl = o.gender === 'girl';
    var HAIR = o.hair || '#3a2718';
    var g = new THREE.Group();

    var torsoR = girl ? 0.165 : 0.19;
    var torsoH = girl ? 0.5 : 0.54;
    var useSkirt = girl && def.skirt;
    var legCol = useSkirt ? skin : def.pants;

    /* ---------- رجلين مدورة ---------- */
    function legGroup(side) {
      var hip = new THREE.Group();
      hip.position.set(side * (girl ? 0.085 : 0.1), 0.72, 0);
      cyl(hip, 0.072, 0.062, 0.34, 8, legCol, 0, -0.17, 0);
      var knee = new THREE.Group();
      knee.position.set(0, -0.34, 0);
      hip.add(knee);
      cyl(knee, 0.062, 0.055, 0.3, 8, legCol, 0, -0.15, 0);
      /* جزمة */
      var shoe = bx(knee, 0.135, 0.09, 0.22, '#2f2f38', 0, -0.325, 0.035);
      shoe.geometry = new THREE.BoxGeometry(0.135, 0.09, 0.22);
      sph(knee, 0.07, '#2f2f38', 0, -0.325, 0.14, 1, 0.62, 0.9);
      hip.userData.knee = knee;
      return hip;
    }
    var legL = legGroup(-1), legR = legGroup(1);
    g.add(legL); g.add(legR);

    /* تنورة */
    if (useSkirt) {
      cyl(g, 0.24, 0.3, 0.3, 10, def.skirtColor || def.pants, 0, 0.62, 0);
    }

    /* ---------- جسم ---------- */
    cyl(g, torsoR, torsoR * 0.92, torsoH, 12, shirt, 0, 0.98, 0);
    sph(g, torsoR, shirt, 0, 0.98 + torsoH / 2 - 0.02, 0, 1, 0.55, 0.92);
    sph(g, torsoR * 0.94, shirt, 0, 0.98 - torsoH / 2 + 0.03, 0, 1, 0.5, 0.94);
    /* ياقة */
    cyl(g, 0.075, 0.085, 0.07, 8, shade(shirt, 0.93), 0, 1.26, 0);
    if (def.collar) {
      bx(g, 0.1, 0.07, 0.03, '#f2ecdd', -0.05, 1.24, 0.14).rotation.z = 0.5;
      bx(g, 0.1, 0.07, 0.03, '#f2ecdd', 0.05, 1.24, 0.14).rotation.z = -0.5;
    }
    if (def.tie) {
      bx(g, 0.055, 0.26, 0.03, def.tie, 0, 1.08, 0.175);
      bx(g, 0.08, 0.06, 0.035, def.tie, 0, 1.21, 0.175);
    }
    if (def.vest) {
      cyl(g, torsoR * 0.99, torsoR * 0.93, torsoH * 0.9, 12, def.vest, 0, 0.99, 0);
      bx(g, 0.05, torsoH * 0.7, 0.02, '#f7f4ec', 0, 0.99, torsoR * 0.98);
    }
    /* مرولة ملوّنة */
    if (def.apron === 'full') {
      var ap = cyl(g, torsoR * 0.72, torsoR * 0.9, 0.46, 10, def.apronColor, 0, 0.88, 0.055);
      ap.scale.z = 0.6;
      bx(g, 0.045, 0.34, 0.02, def.apronColor, 0, 1.06, torsoR * 0.96);
      if (def.stripes) {
        for (var s = -1; s <= 1; s++) bx(g, 0.05, 0.42, 0.02, '#f7f4ec', s * 0.1, 0.88, torsoR * 0.88);
      }
    } else if (def.apron === 'half') {
      var ap2 = cyl(g, torsoR * 0.85, torsoR * 0.95, 0.22, 10, def.apronColor, 0, 0.74, 0.04);
      ap2.scale.z = 0.65;
    }
    if (def.backpack) {
      bx(g, 0.3, 0.36, 0.16, def.backpack, 0, 1.02, -torsoR - 0.06);
      bx(g, 0.05, 0.32, 0.03, def.backpack, -0.12, 1.06, torsoR * 0.9);
      bx(g, 0.05, 0.32, 0.03, def.backpack, 0.12, 1.06, torsoR * 0.9);
    }

    /* ---------- دراعات مدورة بمفصل كتف ---------- */
    var arms = [];
    [-1, 1].forEach(function (side) {
      var arm = new THREE.Group();
      arm.position.set(side * (torsoR + 0.055), 1.19, 0);
      sph(arm, 0.075, shirt, 0, 0, 0, 1, 0.9, 1);
      if (def.sleeve === 'rolled') {
        cyl(arm, 0.062, 0.058, 0.2, 8, shirt, 0, -0.12, 0);
        cyl(arm, 0.056, 0.05, 0.2, 8, skin, 0, -0.31, 0);
        cyl(arm, 0.068, 0.068, 0.035, 8, shade(shirt, 0.94), 0, -0.22, 0);
      } else {
        cyl(arm, 0.062, 0.052, 0.42, 8, shirt, 0, -0.23, 0);
        cyl(arm, 0.058, 0.058, 0.03, 8, shade(shirt, 0.92), 0, -0.42, 0);
      }
      sph(arm, 0.062, skin, 0, -0.48, 0, 1, 0.95, 1);
      g.add(arm);
      arms.push(arm);
    });

    /* ---------- رقبة + راس مدور ---------- */
    cyl(g, 0.062, 0.07, 0.1, 8, skinDark, 0, 1.3, 0);
    var headY = 1.5, hr = 0.22;
    var head = sph(g, hr, skin, 0, headY, 0, 1, 1.04, 0.95);
    /* دقن أرفع شوية */
    sph(g, hr * 0.72, skin, 0, headY - 0.13, 0.02, 1, 0.85, 0.95);
    /* ودان */
    [-1, 1].forEach(function (s) {
      sph(g, 0.055, skin, s * hr * 0.97, headY - 0.01, -0.01, 0.6, 1, 0.9);
      sph(g, 0.03, skinDark, s * hr * 1.0, headY - 0.01, 0.0, 0.5, 1, 0.8);
    });

    /* عيون كبيرة بؤبؤ ولمعة */
    var eyeCol = o.eyes || '#3b2a1c';
    [-1, 1].forEach(function (s) {
      var ex = s * 0.075, ey = headY + 0.015, ez = 0.163;
      sph(g, 0.052, '#fdfbf4', ex, ey, ez, 1, 1.15, 0.55);
      sph(g, 0.032, eyeCol, ex + s * 0.004, ey, ez + 0.028, 1, 1.1, 0.6);
      sph(g, 0.017, '#171008', ex + s * 0.004, ey, ez + 0.04, 1, 1.1, 0.5);
      sph(g, 0.011, '#ffffff', ex + s * 0.017, ey + 0.018, ez + 0.046, 1, 1, 0.5);
      /* حاجب */
      var br = bx(g, 0.085, 0.022, 0.022, HAIR, ex, ey + 0.085, ez + 0.012);
      br.rotation.z = s * -0.14;
    });
    /* منخار */
    sph(g, 0.028, shade(skin, 1.04), 0, headY - 0.045, 0.185, 1, 0.9, 0.8);
    /* بوق */
    var mouthY = headY - 0.105, mood = o.mood || 'smile';
    var mSmile = new THREE.Group(); g.add(mSmile);
    bx(mSmile, 0.08, 0.018, 0.02, '#a8544a', 0, mouthY, 0.18);
    bx(mSmile, 0.02, 0.024, 0.02, '#a8544a', -0.044, mouthY + 0.012, 0.176);
    bx(mSmile, 0.02, 0.024, 0.02, '#a8544a', 0.044, mouthY + 0.012, 0.176);
    var mSad = new THREE.Group(); g.add(mSad);
    bx(mSad, 0.075, 0.016, 0.02, '#a8544a', 0, mouthY - 0.006, 0.178);
    bx(mSad, 0.02, 0.016, 0.02, '#a8544a', -0.042, mouthY + 0.006, 0.176);
    bx(mSad, 0.02, 0.016, 0.02, '#a8544a', 0.042, mouthY + 0.006, 0.176);
    mSad.visible = (mood === 'sad');
    mSmile.visible = !mSad.visible;
    g.userData.mouthSmile = mSmile;
    g.userData.mouthSad = mSad;
    /* خدود */
    [-1, 1].forEach(function (s) {
      sph(g, 0.045, '#e79b86', s * 0.115, headY - 0.06, 0.135, 1, 0.7, 0.35);
    });
    if (o.mustache) {
      sph(g, 0.032, HAIR, -0.032, mouthY + 0.04, 0.175, 1.3, 0.6, 0.5);
      sph(g, 0.032, HAIR, 0.032, mouthY + 0.04, 0.175, 1.3, 0.6, 0.5);
    }
    if (o.glasses) {
      [-1, 1].forEach(function (s) {
        var rim = add(g, new THREE.TorusGeometry(0.055, 0.008, 4, 10), '#3a3f46', s * 0.075, headY + 0.015, 0.19);
        rim.scale.z = 0.4;
      });
      bx(g, 0.05, 0.012, 0.015, '#3a3f46', 0, headY + 0.02, 0.19);
    }

    /* ---------- شعر ---------- */
    var style = o.hairStyle || (girl ? 'long' : 'short');
    function hairCap(ry, col) {
      var cap = add(g, new THREE.SphereGeometry(hr * 1.04, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.4), col || HAIR, 0, headY + 0.012, -0.018);
      cap.scale.set(1.02, 1.05, 1.0);
      if (ry) cap.rotation.x = ry;
      return cap;
    }
    if (style === 'bald') {
      sph(g, 0.05, HAIR, -hr * 0.95, headY - 0.04, -0.02, 0.6, 1, 1);
      sph(g, 0.05, HAIR, hr * 0.95, headY - 0.04, -0.02, 0.6, 1, 1);
    } else if (style === 'long') {
      hairCap();
      sph(g, 0.2, HAIR, 0, headY - 0.1, -0.11, 1.02, 1.3, 0.7);
      bx(g, 0.3, 0.26, 0.1, HAIR, 0, headY - 0.32, -0.16);
      sph(g, 0.06, HAIR, -0.2, headY - 0.03, -0.02, 0.7, 1.4, 0.9);
      sph(g, 0.06, HAIR, 0.2, headY - 0.03, -0.02, 0.7, 1.4, 0.9);
      bx(g, 0.08, 0.05, 0.04, o.tieColor || '#d1495b', 0.15, headY + 0.11, -0.06);
    } else if (style === 'bun') {
      hairCap();
      sph(g, 0.085, HAIR, 0, headY + 0.16, -0.17, 1, 1, 1);
      sph(g, 0.06, HAIR, -0.19, headY + 0.0, -0.03, 0.7, 1.2, 1);
      sph(g, 0.06, HAIR, 0.19, headY + 0.0, -0.03, 0.7, 1.2, 1);
    } else if (style === 'curly') {
      hairCap();
      [[-0.12, 0.13, 0.05], [0.12, 0.13, 0.05], [0, 0.16, -0.06], [-0.15, 0.06, -0.09], [0.15, 0.06, -0.09], [0, 0.1, 0.13]].forEach(function (p) {
        sph(g, 0.075, HAIR, p[0], headY + p[1], p[2]);
      });
    } else if (style === 'side') {
      hairCap();
      bx(g, 0.14, 0.045, 0.09, HAIR, -0.05, headY + 0.15, 0.09);
      sph(g, 0.06, HAIR, -0.19, headY - 0.01, -0.02, 0.7, 1.1, 1);
      sph(g, 0.06, HAIR, 0.19, headY - 0.01, -0.02, 0.7, 1.1, 1);
    } else {
      hairCap();
      sph(g, 0.055, HAIR, -0.19, headY - 0.01, -0.02, 0.7, 1.1, 1);
      sph(g, 0.055, HAIR, 0.19, headY - 0.01, -0.02, 0.7, 1.1, 1);
      bx(g, 0.2, 0.04, 0.06, HAIR, 0, headY + 0.145, 0.13);
    }

    /* ---------- طاقية ---------- */
    var t = def.hatType;
    if (t === 'toque') {
      cyl(g, hr * 0.85, hr * 0.85, 0.1, 12, shade(hatCol, 0.97), 0, headY + 0.2, 0);
      cyl(g, hr * 0.78, hr * 0.82, 0.22, 12, hatCol, 0, headY + 0.34, 0);
      sph(g, 0.13, hatCol, -0.07, headY + 0.46, 0.0);
      sph(g, 0.14, hatCol, 0.07, headY + 0.47, 0.01);
      sph(g, 0.12, hatCol, 0, headY + 0.45, -0.08);
      sph(g, 0.11, hatCol, 0, headY + 0.5, 0.08);
    } else if (t === 'bandana') {
      cyl(g, hr * 1.0, hr * 1.0, 0.09, 12, hatCol, 0, headY + 0.14, 0);
      sph(g, 0.05, hatCol, 0, headY + 0.1, -hr * 0.95);
    } else if (t === 'flatcap') {
      sph(g, hr * 1.02, hatCol, 0, headY + 0.12, -0.01, 1, 0.62, 1);
      bx(g, 0.24, 0.035, 0.14, shade(hatCol, 0.9), 0, headY + 0.1, 0.19);
    } else if (t === 'cap') {
      sph(g, hr * 1.02, hatCol, 0, headY + 0.1, 0, 1, 0.72, 1);
      bx(g, 0.2, 0.03, 0.13, shade(hatCol, 0.88), 0, headY + 0.07, 0.21);
    }

    g.userData.legs = [legL, legR];
    g.userData.arms = arms;
    g.userData.headY = headY;
    return g;
  }

  /* وضعية القعاد */
  window.setPose = function (mesh, mode) {
    if (!mesh || !mesh.userData) return;
    var legs = mesh.userData.legs;
    var sit = mode === 'sit';
    if (legs) {
      for (var i = 0; i < legs.length; i++) {
        legs[i].rotation.x = sit ? -1.45 : 0;
        if (legs[i].userData.knee) legs[i].userData.knee.rotation.x = sit ? 1.35 : 0;
      }
    }
    if (mesh.userData.arms) {
      for (var a = 0; a < mesh.userData.arms.length; a++) mesh.userData.arms[a].rotation.x = sit ? -0.5 : 0;
    }
    mesh.userData.sitOffset = sit ? -0.21 : 0;
  };

  /* ---------- مشية اللاعب: الرجلين والدراعات بيتحركوا مع بعض ---------- */
  window.animateWalk = function (mesh, phase, amount) {
    if (!mesh || !mesh.userData) return 0;
    var ud = mesh.userData;
    var k = (amount === undefined || amount === null) ? 1 : Math.max(0, Math.min(1, amount));
    var sw = Math.sin(phase) * k;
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
    ud.walkY = Math.abs(Math.sin(phase)) * 0.035 * k;
    return ud.walkY;
  };

  window.OUTFITS = OUTFITS;
  window.buildCharacter = buildCharacter;
})();
