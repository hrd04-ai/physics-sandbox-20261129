"use strict";
window.TW = window.TW || {};

// Preset scenes: one click builds something worth wrecking.
TW.PRESETS = {
  tower: function (state) {
    var x = 640, gy = TW.GROUND_Y;
    for (var i = 0; i < 6; i++) TW.addBody(state, "crate", x, gy - 22 - i * 45, 0);
    TW.addBody(state, "plank", x, gy - 22 - 6 * 45 - 9, 0);
    TW.addBody(state, "ball", x, gy - 22 - 6 * 45 - 36, 0);
    TW.addBody(state, "tnt", x - 90, gy - 21, 0);
    TW.addBody(state, "tnt", x + 90, gy - 21, 0);
  },
  cart: function (state) {
    var gy = TW.GROUND_Y;
    // Ramp: stone blocks stepping up, a girder laid across them, welded solid.
    var s1 = TW.addBody(state, "stone", 300, gy - 20, 0);
    var s2 = TW.addBody(state, "stone", 300, gy - 61, 0);
    var s3 = TW.addBody(state, "stone", 470, gy - 20, 0);
    var ramp = TW.addBody(state, "girder", 390, gy - 92, -0.32);
    TW.weldBodies(state, ramp, s2); TW.weldBodies(state, ramp, s3);
    TW.weldBodies(state, s1, s2);
    // Cart: plank bed on two wheels, crate cargo, rocket at the back.
    var bed = TW.addBody(state, "plank", 760, gy - 58, 0);
    var w1 = TW.addBody(state, "wheel", 715, gy - 24, 0);
    var w2 = TW.addBody(state, "wheel", 805, gy - 24, 0);
    var cargo = TW.addBody(state, "crate", 760, gy - 89, 0);
    var rocket = TW.addBody(state, "rocket", 688, gy - 80, Math.PI / 2);
    TW.weldBodies(state, bed, w1); TW.weldBodies(state, bed, w2);
    TW.weldBodies(state, bed, cargo); TW.weldBodies(state, bed, rocket);
    // A couple of loose balls to chase.
    TW.addBody(state, "ball", 980, gy - 18, 0);
    TW.addBody(state, "ball", 1030, gy - 18, 0);
  },
  pyramid: function (state) {
    var gy = TW.GROUND_Y, cx = 640;
    var rows = [4, 3, 2, 1];
    for (var r = 0; r < rows.length; r++) {
      var n = rows[r];
      for (var i = 0; i < n; i++) {
        var x = cx + (i - (n - 1) / 2) * 46;
        TW.addBody(state, "crate", x, gy - 22 - r * 45, 0);
      }
    }
    TW.addBody(state, "egg", cx, gy - 22 - 4 * 45 - 8, 0);
    TW.addBody(state, "tnt", cx - 170, gy - 21, 0);
    TW.addBody(state, "balloon", cx + 180, gy - 120, 0);
  },
  bridge: function (state) {
    var gy = TW.GROUND_Y;
    var p1 = TW.addBody(state, "stone", 420, gy - 20, 0);
    var p2 = TW.addBody(state, "stone", 420, gy - 61, 0);
    var p3 = TW.addBody(state, "stone", 860, gy - 20, 0);
    var p4 = TW.addBody(state, "stone", 860, gy - 61, 0);
    var deck = TW.addBody(state, "girder", 640, gy - 92, 0);
    var deck2 = TW.addBody(state, "plank", 640, gy - 112, 0);
    TW.weldBodies(state, p1, p2); TW.weldBodies(state, p3, p4);
    TW.weldBodies(state, deck, p2); TW.weldBodies(state, deck, p4);
    TW.weldBodies(state, deck, deck2);
    TW.addBody(state, "crate", 600, gy - 143, 0);
    TW.addBody(state, "crate", 680, gy - 143, 0);
    TW.addBody(state, "wheel", 640, gy - 24, 0);
  }
};

TW.loadPreset = function (state, name) {
  if (TW.PRESETS[name]) TW.PRESETS[name](state);
};
