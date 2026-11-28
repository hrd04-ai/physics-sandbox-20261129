"use strict";
window.TW = window.TW || {};

// Challenges: small goals on top of free play. Each has a setup that seeds the
// scene, a per-frame check, and a banner line drawn by the renderer.
TW.CHALLENGES = {
  free: {
    title: "Free play",
    goal: "Build anything. Wreck everything.",
    setup: function () {},
    check: function () { return false; }
  },
  stack: {
    title: "Stack Master",
    goal: "Stack crates above the dashed line and keep them there for 2 seconds.",
    lineY: 190,
    setup: function (state) {
      for (var i = 0; i < 3; i++) TW.addBody(state, "crate", 640, TW.GROUND_Y - 22 - i * 45, 0);
    },
    check: function (state, ch) {
      var top = Infinity;
      for (var i = 0; i < state.bodies.length; i++) {
        var b = state.bodies[i];
        if (!b.dead && b.kind === "crate") top = Math.min(top, b.y - b.hh);
      }
      if (top < this.lineY) {
        ch.holdT = (ch.holdT || 0) + TW.DT;
        return ch.holdT >= 2;
      }
      ch.holdT = 0;
      return false;
    }
  },
  basket: {
    title: "Basket Shot",
    goal: "Get a ball into the hoop on the right. Throw it, launch it, blast it in!",
    hoop: { x: 1090, y: 300, w: 110, h: 26 },
    setup: function (state) {
      var post = TW.addBody(state, "girder", 1145, TW.GROUND_Y - 105, Math.PI / 2);
      post.sleeping = true; // scenery post; physics wakes it only on hard hits
      TW.addBody(state, "ball", 300, TW.GROUND_Y - 18, 0);
      TW.addBody(state, "ball", 350, TW.GROUND_Y - 18, 0);
      TW.addBody(state, "crate", 560, TW.GROUND_Y - 22, 0);
      TW.addBody(state, "crate", 560, TW.GROUND_Y - 67, 0);
      TW.addBody(state, "plank", 560, TW.GROUND_Y - 98, -0.5);
    },
    check: function (state) {
      var h = this.hoop;
      for (var i = 0; i < state.bodies.length; i++) {
        var b = state.bodies[i];
        if (b.dead || b.kind !== "ball") continue;
        if (b.x > h.x && b.x < h.x + h.w && b.y > h.y - 30 && b.y < h.y + h.h) {
          if (Math.abs(b.vx) < 420 && b.vy > -60) return true;
        }
      }
      return false;
    }
  },
  demolition: {
    title: "Demolition",
    goal: "Bring the tower down: get its top crate below the dashed line.",
    lineY: 330,
    setup: function (state) {
      TW.PRESETS.tower(state);
      // Remember the topmost crate: that is the one that must fall.
      var top = null;
      for (var i = 0; i < state.bodies.length; i++) {
        var b = state.bodies[i];
        if (b.kind === "crate" && (!top || b.y < top.y)) top = b;
      }
      state.topCrate = top;
    },
    check: function (state) {
      var t = state.topCrate;
      if (!t || t.dead) return false;
      return t.y - t.hh > this.lineY;
    }
  }
};
