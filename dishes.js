/* ============ أطباق ومكونات ٣د — مطعمنا ============ */
(function () {
  'use strict';
  var _c = {};
  function m(col) {
    if (!_c[col]) _c[col] = new THREE.MeshLambertMaterial({ color: new THREE.Color(col) });
    return _c[col];
  }
  function add(g, geo, col, x, y, z) {
    var me = new THREE.Mesh(geo, m(col));
    me.position.set(x || 0, y || 0, z || 0);
    g.add(me);
    return me;
  }
  function bx(g, w, h, d, col, x, y, z) { return add(g, new THREE.BoxGeometry(w, h, d), col, x, y, z); }
  function cy(g, rt, rb, h, seg, col, x, y, z) { return add(g, new THREE.CylinderGeometry(rt, rb, h, seg), col, x, y, z); }
  function sp(g, r, col, x, y, z, sy) {
    var me = add(g, new THREE.SphereGeometry(r, 8, 6), col, x, y, z);
    if (sy) me.scale.y = sy;
    return me;
  }

  /* طبق */
  function plate(g) {
    cy(g, 0.165, 0.145, 0.022, 16, '#fdf8ee', 0, 0.011, 0);
    cy(g, 0.135, 0.135, 0.012, 16, '#f2ebdc', 0, 0.028, 0);
  }

  function burger(g) {
    cy(g, 0.105, 0.095, 0.045, 12, '#d9a05b', 0, 0.06, 0);          // نص كوز تحت
    cy(g, 0.115, 0.115, 0.05, 12, '#6b3a1e', 0, 0.108, 0);          // لحمة
    var ch = bx(g, 0.19, 0.012, 0.19, '#f0c04a', 0, 0.138, 0);
    ch.rotation.y = 0.5;
    bx(g, 0.2, 0.018, 0.2, '#5aa469', 0, 0.152, 0).rotation.y = -0.3;
    cy(g, 0.09, 0.09, 0.012, 10, '#d1495b', 0.01, 0.164, 0.01);
    var top = add(g, new THREE.SphereGeometry(0.108, 12, 7, 0, Math.PI * 2, 0, Math.PI / 2), '#e0a95e', 0, 0.175, 0);
    top.scale.y = 0.85;
    [[-0.03, 0.045], [0.04, 0.02], [0.01, -0.04], [-0.05, -0.01], [0.055, -0.045]].forEach(function (p) {
      bx(g, 0.022, 0.008, 0.014, '#fdf3d8', p[0], 0.238, p[1]);
    });
  }

  function pizza(g) {
    cy(g, 0.15, 0.145, 0.02, 14, '#e8c98f', 0, 0.032, 0);           // عجين
    cy(g, 0.128, 0.128, 0.008, 14, '#c0392b', 0, 0.045, 0);         // صلصة
    cy(g, 0.122, 0.122, 0.008, 14, '#f0c04a', 0, 0.052, 0);         // جبنة
    [[0.06, 0.05], [-0.055, 0.06], [0.0, -0.07], [0.075, -0.04], [-0.07, -0.03], [0.0, 0.0]].forEach(function (p) {
      cy(g, 0.026, 0.026, 0.01, 8, '#b0303f', p[0], 0.06, p[1]);
    });
    var crust = add(g, new THREE.TorusGeometry(0.142, 0.022, 6, 16), '#d9a05b', 0, 0.042, 0);
    crust.rotation.x = Math.PI / 2;
  }

  function soup(g) {
    cy(g, 0.14, 0.1, 0.095, 14, '#fdf8ee', 0, 0.055, 0);
    cy(g, 0.128, 0.128, 0.01, 14, '#f2ebdc', 0, 0.1, 0);
    cy(g, 0.115, 0.115, 0.012, 14, '#d9542b', 0, 0.107, 0);
    [[0.04, 0.02], [-0.045, -0.03], [0.0, 0.05]].forEach(function (p) {
      bx(g, 0.035, 0.014, 0.035, '#e0b93c', p[0], 0.115, p[1]);
    });
    sp(g, 0.022, '#5aa469', -0.02, 0.118, -0.02);
    var h = bx(g, 0.14, 0.02, 0.03, '#e8e2d2', 0.15, 0.09, 0);       // مقبض
    h.rotation.z = 0.25;
  }

  function salad(g) {
    cy(g, 0.145, 0.1, 0.09, 14, '#fdf8ee', 0, 0.05, 0);
    cy(g, 0.132, 0.132, 0.008, 14, '#eef2e4', 0, 0.096, 0);
    [[-0.05, 0.03, 0.05], [0.05, 0.02, 0.04], [0.0, -0.03, 0.055], [-0.02, 0.06, 0.045], [0.06, -0.05, 0.05]].forEach(function (p, i) {
      sp(g, p[2], i % 2 ? '#84c98f' : '#5aa469', p[0], 0.11 + (i % 3) * 0.012, p[1], 0.7);
    });
    [[0.03, 0.06], [-0.06, -0.02], [0.01, 0.0]].forEach(function (p) {
      sp(g, 0.022, '#d1495b', p[0], 0.128, p[1], 0.85);
    });
  }

  function fries(g) {
    bx(g, 0.2, 0.07, 0.13, '#d1495b', 0, 0.045, 0);                  // علبة
    bx(g, 0.17, 0.012, 0.1, '#e8b03c', 0, 0.075, 0);
    var n = 9;
    for (var i = 0; i < n; i++) {
      var f = bx(g, 0.022, 0.13, 0.022, i % 3 ? '#e0b93c' : '#eecb5c',
        -0.07 + (i % 5) * 0.035, 0.13, -0.03 + Math.floor(i / 5) * 0.045);
      f.rotation.z = (i % 3 - 1) * 0.18;
      f.rotation.x = ((i + 1) % 3 - 1) * 0.14;
    }
  }

  /* مكونات خام */
  function rawIng(g, ing) {
    if (ing === 'meat') {
      cy(g, 0.1, 0.095, 0.035, 12, '#a8402f', 0, 0.02, 0);
      cy(g, 0.09, 0.09, 0.008, 12, '#c25a48', 0, 0.04, 0);
      sp(g, 0.02, '#e8b0a0', 0.03, 0.045, 0.02);
    } else if (ing === 'pizza' || ing === 'dough') {
      cy(g, 0.13, 0.125, 0.022, 12, '#e8c98f', 0, 0.015, 0);
      cy(g, 0.08, 0.08, 0.01, 12, '#c0392b', 0, 0.028, 0);
      bx(g, 0.1, 0.012, 0.1, '#f0c04a', 0, 0.036, 0).rotation.y = 0.4;
    } else if (ing === 'veg') {
      sp(g, 0.085, '#5aa469', 0, 0.075, 0, 0.8);
      sp(g, 0.05, '#84c98f', -0.06, 0.07, 0.03);
      sp(g, 0.045, '#d1495b', 0.06, 0.06, 0.02);
    } else {
      [[-0.05, 0.03], [0.05, 0.0], [0.0, -0.05]].forEach(function (p) {
        var p2 = sp(g, 0.045, '#c99a5b', p[0], 0.04, p[1]);
        p2.scale.set(1.3, 0.9, 1);
      });
    }
  }

  /* مكون مقطع لقطع صغيرة */
  function chopped(g, dish) {
    var col = dish && dish.color ? dish.color : 0xd9a05b;
    var cols = ['#d9a05b', '#6b3a1e', '#5aa469', '#f0c04a'];
    for (var i = 0; i < 9; i++) {
      var b = bx(g, 0.05, 0.022, 0.05, i % 3 === 0 ? cols[i % cols.length] : col,
        -0.11 + (i % 3) * 0.075, 0.012 + (i % 2) * 0.012, -0.09 + Math.floor(i / 3) * 0.07);
      b.rotation.y = (i * 0.7) % 1.5;
    }
  }

  var BUILD = { burger: burger, pizza: pizza, soup: soup, salad: salad, fries: fries };

  /* dish: كائن فيه id/color/ing — stage: 'raw' | 'chopped' | 'cooked' */
  window.buildDish = function (dish, stage, opts) {
    var g = new THREE.Group();
    if (!dish) return g;
    if (stage === 'raw') {
      rawIng(g, dish.ing);
    } else if (stage === 'chopped') {
      chopped(g, dish);
    } else {
      if (!opts || opts.plate !== false) plate(g);
      var f = BUILD[dish.id] || burger;
      var inner = new THREE.Group();
      f(inner);
      if (opts && opts.plate !== false) inner.position.y = 0.03;
      g.add(inner);
    }
    return g;
  };
})();
