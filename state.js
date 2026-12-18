/* ============================================================================
   state.js — طبقة الحالة المشتركة (أساس اللعب الجماعي على الواي فاي)
   ----------------------------------------------------------------------------
   الهدف: كل حاجة اللاعبين محتاجين يشوفوها في نفس الوقت (الزباين، التذاكر،
   الطاسات، النار، البقع، الفلوس، اليوم، الوقت) تتجمع في لقطة واحدة (snapshot)
   تقدر تتحول JSON وتتبعت على الشبكة. الرسم في game.js بيفضل زي ما هو،
   واللعبة المحلية شغالة عادي من غير أي سيرفر.

   اللي بيفضل في game.js (محلي للاعب نفسه): الكاميرا، الأزرار، الإعدادات، الصوت.
   اللي بيتزامن (هنا): عالم المطعم + حالة كل لاعب (مكانه، اللي في إيده).

   بروتوكول مقترح للسيرفر (WebSocket):
     hello     {v, name, color}                      → join
     welcome   {v, youId, snapshot, players}          ← من المضيف
     snapshot  {v, t, world}                          ← المضيف يبعت 10-15 مرة/ث
     action    {v, from, type, data}                  → للمضيف (take_order, cook, flip, serve, put_out...)
     leave     {v, from}

   المضيف هو اللي بيقرر (authoritative): مين طلب إيه، الأكل استوى ولا لسه،
   الفلوس، الحرق، انتشار النار. العميل بيبعت أفعال بس ويرسم اللقطة الجاية.

   اللي محتاجينه بعد كده في الـAPK:
     - سيرفر WebSocket صغير جوه التطبيق على جهاز المضيف (foreground service).
     - شاشة دخول: المضيف يطلّع IP + كود QR، والباقي يدخلوا بمسح الكود.
     - صلاحيات أندرويد: INTERNET, ACCESS_NETWORK_STATE, ACCESS_WIFI_STATE
       (+ NEARBY_WIFI_DEVICES على أندرويد 13+).
   ========================================================================== */
(function () {
  'use strict';
  var VERSION = 1;

  var hooks = null;   // game.js بيربطها بـ Net.bind({...})

  var Net = {
    version: VERSION,
    mode: 'local',        // local | host | client
    peerId: 'local',
    connected: false,
    players: {},          // id -> { x, z, yaw, name, color, carrying }

    /* game.js بيوصّل الدوال دي عشان الطبقة دي متبقاش عارفة تفاصيل الرسم */
    bind: function (h) {
      hooks = h;
    },

    setLocalPlayer: function (id, info) {
      this.peerId = id;
      this.players[id] = info;
    },

    /* لقطة كاملة للحالة المشتركة — دي اللي تتبعت على الشبكة */
    snapshot: function () {
      if (!hooks) return null;
      var w = hooks.getWorld();
      return {
        v: VERSION,
        t: Date.now(),
        day: w.day,
        time: Math.round(w.time * 10) / 10,
        money: w.money,
        sales: w.sales,
        served: w.served,
        missed: w.missed,
        burns: w.burns,
        expenses: w.expenses, arrivals: w.arrivals, tips: w.tips || 0,
        ratingSum: w.ratingSum, ratingCount: w.ratingCount,
        stars: w.stars || 0, upgrades: w.upgrades || {},
        customers: w.customers.map(function (c) {
          return {
            id: c.id, seat: c.seat, dish: c.dish.id, state: c.state,
            x: Math.round(c.x * 100) / 100, z: Math.round(c.z * 100) / 100,
            patience: Math.round(c.patience * 10) / 10, max: c.maxPatience
          };
        }),
        tickets: w.tickets.map(function (t) {
          return { cid: t.c && t.c.id, dish: t.dish.id, state: t.state };
        }),
        pans: w.pans.map(function (p) {
          return {
            slot: p.slot, dish: p.dish && p.dish.id, t: Math.round(p.t * 100) / 100,
            flipped: p.flipped, ready: p.ready, burn: Math.round(p.burn * 10) / 10,
            fire: p.fire
          };
        }),
        floorFires: w.floorFires.map(function (f) {
          return { x: Math.round(f.x * 100) / 100, z: Math.round(f.z * 100) / 100, t: Math.round(f.t * 10) / 10 };
        }),
        stains: w.stains.map(function (s) {
          return { x: Math.round(s.x * 100) / 100, z: Math.round(s.z * 100) / 100 };
        }),
        stock: w.stock, store: w.store, music: w.music, mode: w.mode,
        players: this.players
      };
    },

    /* على العميل: استقبال لقطة من المضيف. على المضيف: تطبيق فعل لاعب. */
    applySnapshot: function (s) {
      if (!s || s.v !== VERSION || !hooks) return false;
      hooks.applyWorld(s);
      return true;
    },

    /* رسالة فعل صغيرة — العميل بيبعتها للمضيف */
    action: function (type, data) {
      return {
        v: VERSION, k: 'act', from: this.peerId, type: type,
        data: data || null, at: Date.now()
      };
    },

    /* ترويسة hello عند الدخول */
    hello: function (name, color) {
      return { v: VERSION, k: 'hello', name: name, color: color };
    },

    /* للاختبار والتشخيص */
    debug: function () {
      var s = this.snapshot();
      return {
        version: VERSION, mode: this.mode, bound: !!hooks,
        bytes: s ? JSON.stringify(s).length : 0,
        customers: s ? s.customers.length : 0, pans: s ? s.pans.length : 0
      };
    }
  };

  window.MATAMNA_NET = Net;
})();
