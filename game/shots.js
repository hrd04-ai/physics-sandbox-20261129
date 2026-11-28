"use strict";
window.TW = window.TW || {};

// Deterministic screenshot staging: ?shot=cover|build|collapse|challenge&seed=1
// builds a scene, steps the physics a fixed number of ticks, renders one
// frame and flags window.__shotReady for the screenshot tool.
TW.shotParam = function () {
  try {
    var q = new URLSearchParams(window.location.search);
    return { shot: q.get("shot") || "", seed: parseInt(q.get("seed") || "1", 10) || 1 };
  } catch (e) { return { shot: "", seed: 1 }; }
};

TW.applyShot = function (state, game, shot, seed) {
  TW.rng = TW.makeRng(seed);
  var gy = TW.GROUND_Y;
  var i;
  if (shot === "cover") {
    game.challenge = "free";
    TW.PRESETS.cart(state);
    // Ignite the cart's rocket and let it charge across the yard.
    for (i = 0; i < state.bodies.length; i++) {
      if (state.bodies[i].kind === "rocket") state.bodies[i].thrustOn = true;
    }
    for (i = 0; i < 27; i++) TW.Game.stepOnce(state, game, true);
  } else if (shot === "build") {
    game.challenge = "free";
    // A half-built tower with the next plank hovering as the ghost preview.
    for (i = 0; i < 4; i++) TW.addBody(state, "crate", 560, gy - 22 - i * 45, 0);
    TW.addBody(state, "crate", 640, gy - 22, 0);
    TW.addBody(state, "crate", 640, gy - 67, 0);
    TW.addBody(state, "stone", 470, gy - 20, 0);
    TW.addBody(state, "ball", 760, gy - 18, 0);
    TW.addBody(state, "wheel", 820, gy - 24, 0);
    TW.addBody(state, "tnt", 900, gy - 21, 0);
    for (i = 0; i < 24; i++) TW.Game.stepOnce(state, game, true);
    TW.UI.tool = "build";
    TW.UI.part = "plank";
    TW.UI.angle = 0;
    TW.UI.mouse.x = 600; TW.UI.mouse.y = gy - 22 - 4 * 45 - 30;
    TW.UI.mouse.inside = true; TW.UI.mouse.down = false;
  } else if (shot === "collapse") {
    game.challenge = "free";
    TW.PRESETS.tower(state);
    for (i = 0; i < 25; i++) TW.Game.stepOnce(state, game, true);
    TW.explode(state, 640, gy - 40, TW.BLAST_POWER * 1.25, TW.BLAST_RADIUS);
    for (i = 0; i < 17; i++) TW.Game.stepOnce(state, game, true);
  } else if (shot === "challenge") {
    game.challenge = "basket";
    TW.CHALLENGES.basket.setup(state);
    // Lob the first ball toward the hoop and freeze it mid-arc.
    for (i = 0; i < state.bodies.length; i++) {
      var b = state.bodies[i];
      if (b.kind === "ball" && b.x < 400) { b.vx = 560; b.vy = -640; break; }
    }
    for (i = 0; i < 26; i++) TW.Game.stepOnce(state, game, true);
  }
};
