/* ============ أثاث وأجهزة المطعم — مطعمنا ============ */
(function () {
  'use strict';
  var _c = {};
  function m(col) {
    if (!_c[col]) _c[col] = new THREE.MeshLambertMaterial({ color: new THREE.Color(col) });
    return _c[col];
  }
  function add(p, geo, col, x, y, z) {
    var me = new THREE.Mesh(geo, m(col));
    me.position.set(x || 0, y || 0, z || 0);
    p.add(me);
    return me;
  }
  function bx(p, w, h, d, col, x, y, z) { return add(p, new THREE.BoxGeometry(w, h, d), col, x, y, z); }
  function cy(p, rt, rb, h, seg, col, x, y, z) { return add(p, new THREE.CylinderGeometry(rt, rb, h, seg), col, x, y, z); }
  function sph(p, r, col, x, y, z, sx, sy, sz) {
    var me = add(p, new THREE.SphereGeometry(r, 10, 8), col, x, y, z);
    me.scale.set(sx || 1, sy || 1, sz || 1);
    return me;
  }
  function tor(p, r, t, col, x, y, z) {
    var me = add(p, new THREE.TorusGeometry(r, t, 6, 14), col, x, y, z);
    return me;
  }

  var STEEL = '#b9c2c9', STEEL_D = '#8b949c', DARK = '#3a3f46', BLACK = '#22262b';

  /* ---------- بوتاجاز احترافي ---------- */
  function stove() {
    var g = new THREE.Group();
    bx(g, 2.6, 0.86, 1.06, STEEL, 0, 0.43, 0);
    bx(g, 2.62, 0.06, 1.1, '#5c6066', 0, 0.88, 0);
    /* باب الفرن */
    bx(g, 2.2, 0.6, 0.06, '#4d525a', 0, 0.42, 0.54);
    bx(g, 1.5, 0.34, 0.03, '#2a2e33', 0, 0.46, 0.57);
    bx(g, 1.5, 0.06, 0.04, '#6f767e', 0, 0.6, 0.575);
    /* مقبض */
    var hb = cy(g, 0.028, 0.028, 2.0, 8, '#d8dde2', 0, 0.72, 0.6);
    hb.rotation.z = Math.PI / 2;
    bx(g, 0.06, 0.1, 0.06, '#d8dde2', -1.0, 0.68, 0.58);
    bx(g, 0.06, 0.1, 0.06, '#d8dde2', 1.0, 0.68, 0.58);
    /* زراير */
    for (var k = -3; k <= 3; k++) {
      cy(g, 0.045, 0.045, 0.04, 10, '#e8e2d2', k * 0.32, 0.8, 0.545).rotation.x = Math.PI / 2;
    }
    /* عيون + شبكة */
    [-0.7, 0.7].forEach(function (x) {
      cy(g, 0.3, 0.3, 0.02, 14, BLACK, x, 0.92, 0);
      cy(g, 0.16, 0.16, 0.03, 12, '#4a4f56', x, 0.93, 0);
      for (var b = 0; b < 4; b++) {
        var bar = bx(g, 0.58, 0.022, 0.03, '#2c3035', x, 0.945, 0);
        bar.rotation.y = b * Math.PI / 4;
      }
    });
    /* شفاط فوق */
    bx(g, 2.4, 0.1, 0.9, '#9aa3ab', 0, 1.85, 0);
    bx(g, 1.9, 0.42, 0.62, '#aeb7bf', 0, 1.66, 0);
    return g;
  }

  /* ---------- تلاجة ---------- */
  function fridge() {
    var g = new THREE.Group();
    bx(g, 1.6, 1.72, 1.0, '#e9eef1', 0, 0.86, 0);
    bx(g, 1.62, 0.03, 1.02, '#cfd7dc', 0, 1.3, 0);      // فاصل الفريزر
    bx(g, 1.56, 0.02, 0.02, '#cfd7dc', 0, 1.3, 0.51);
    /* مقابض */
    var h1 = cy(g, 0.025, 0.025, 0.5, 8, '#9aa3ab', 0.62, 1.52, 0.53); h1.rotation.x = 0;
    var h2 = cy(g, 0.025, 0.025, 0.9, 8, '#9aa3ab', 0.62, 0.86, 0.53);
    bx(g, 0.06, 0.06, 0.05, '#9aa3ab', 0.62, 1.76, 0.52);
    /* مؤشر حرارة + مغناطيس */
    bx(g, 0.18, 0.1, 0.02, '#3a3f46', -0.5, 1.52, 0.52);
    bx(g, 0.12, 0.14, 0.015, '#d1495b', -0.2, 1.0, 0.52);
    bx(g, 0.1, 0.1, 0.015, '#e0b93c', -0.35, 0.86, 0.52);
    /* قاعدة */
    bx(g, 1.5, 0.06, 0.9, '#b8c0c6', 0, 0.03, 0);
    return g;
  }

  /* ---------- ميكروويف ---------- */
  function microwave() {
    var g = new THREE.Group();
    bx(g, 1.15, 0.62, 0.66, '#e2e8ec', 0, 0.31, 0);
    bx(g, 0.78, 0.46, 0.04, '#2f353b', -0.14, 0.33, 0.34);
    bx(g, 0.66, 0.34, 0.02, '#5a646d', -0.14, 0.33, 0.36);
    var hd = bx(g, 0.05, 0.4, 0.05, '#9aa3ab', 0.3, 0.33, 0.36);
    hd.rotation.z = 0;
    bx(g, 0.26, 0.5, 0.03, '#c9d1d6', 0.42, 0.31, 0.345);
    for (var i = 0; i < 3; i++) bx(g, 0.16, 0.04, 0.02, '#6f767e', 0.42, 0.45 - i * 0.1, 0.36);
    return g;
  }

  /* ---------- حوض ---------- */
  function sink() {
    var g = new THREE.Group();
    bx(g, 1.8, 0.12, 0.9, '#cfd7dc', 0, 0.92, 0);
    bx(g, 1.0, 0.16, 0.6, '#8b949c', -0.25, 0.9, 0);
    bx(g, 0.9, 0.1, 0.5, '#6f767e', -0.25, 0.88, 0);
    var pipe = cy(g, 0.035, 0.035, 0.3, 8, STEEL, 0.55, 1.05, -0.1);
    var spout = cy(g, 0.03, 0.03, 0.34, 8, STEEL, 0.4, 1.2, -0.1);
    spout.rotation.z = Math.PI / 2;
    sph(g, 0.045, STEEL, 0.24, 1.2, -0.1);
    cy(g, 0.05, 0.05, 0.06, 8, '#d1495b', 0.55, 0.93, -0.1);
    return g;
  }

  /* ---------- ترابيزة ---------- */
  function table(w, d) {
    var g = new THREE.Group();
    var W = w || 1.2, D = d || 1.2;
    cy(g, W * 0.52, W * 0.52, 0.06, 16, '#7a4a2a', 0, 0.75, 0).scale.z = D / W;
    bx(g, W, 0.05, D, '#8a5a34', 0, 0.72, 0);
    cy(g, 0.06, 0.07, 0.7, 8, '#5a3a24', 0, 0.36, 0);
    cy(g, W * 0.3, W * 0.3, 0.05, 12, '#5a3a24', 0, 0.05, 0).scale.z = D / W;
    return g;
  }

  /* ---------- كرسي ---------- */
  function chair() {
    var g = new THREE.Group();
    bx(g, 0.44, 0.06, 0.44, '#c2703e', 0, 0.45, 0);
    bx(g, 0.42, 0.34, 0.06, '#c2703e', 0, 0.64, -0.19);
    bx(g, 0.36, 0.1, 0.04, '#d98452', 0, 0.72, -0.19);
    [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]].forEach(function (p) {
      cy(g, 0.025, 0.03, 0.44, 6, '#6b4a30', p[0], 0.22, p[1]);
    });
    return g;
  }

  /* ---------- لوح تقطيع ---------- */
  function board() {
    var g = new THREE.Group();
    bx(g, 1.0, 0.06, 0.56, '#d9b98d', 0, 0.03, 0);
    bx(g, 1.02, 0.02, 0.58, '#c9a678', 0, 0.06, 0);
    return g;
  }

  /* ---------- طاسة ---------- */
  function pan() {
    var g = new THREE.Group();
    cy(g, 0.34, 0.26, 0.16, 16, '#59616b', 0, 0.08, 0);
    cy(g, 0.285, 0.285, 0.02, 16, '#3f464e', 0, 0.045, 0);
    tor(g, 0.335, 0.02, '#8b949c', 0, 0.155, 0).rotation.x = Math.PI / 2;
    var h = bx(g, 0.05, 0.045, 0.34, BLACK, 0, 0.1, 0.44);
    h.rotation.x = 0.08;
    return g;
  }

  /* ---------- حلة ---------- */
  function pot() {
    var g = new THREE.Group();
    cy(g, 0.24, 0.22, 0.3, 14, '#b9c2c9', 0, 0.15, 0);
    cy(g, 0.25, 0.24, 0.04, 14, '#8b949c', 0, 0.31, 0);
    sph(g, 0.04, '#5a3a24', 0, 0.35, 0);
    [-1, 1].forEach(function (s) {
      var hh = cy(g, 0.018, 0.018, 0.14, 6, '#8b949c', s * 0.26, 0.24, 0);
      hh.rotation.x = Math.PI / 2;
    });
    return g;
  }

  /* ---------- طبق / كوب ---------- */
  function plate(r) {
    var g = new THREE.Group();
    var R = r || 0.15;
    cy(g, R, R * 0.85, 0.02, 16, '#fdf8ee', 0, 0.01, 0);
    cy(g, R * 0.82, R * 0.82, 0.012, 16, '#f2ebdc', 0, 0.025, 0);
    return g;
  }
  function cup() {
    var g = new THREE.Group();
    cy(g, 0.05, 0.042, 0.09, 10, '#fdf8ee', 0, 0.045, 0);
    tor(g, 0.032, 0.01, '#fdf8ee', 0.06, 0.05, 0);
    return g;
  }

  window.FURN = {
    stove: stove, fridge: fridge, microwave: microwave, sink: sink,
    table: table, chair: chair, board: board, pan: pan, pot: pot,
    plate: plate, cup: cup
  };
})();
