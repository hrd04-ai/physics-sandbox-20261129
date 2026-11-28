"use strict";
window.TW = window.TW || {};

// Main loop, FX consumption (particles + sound), challenge bookkeeping and
// toolbar wiring.
TW.Game = {
  state: null,
  game: null,

  spawnParticles: function (state, x, y, n, colors, speed, size, life, grav) {
    for (var i = 0; i < n; i++) {
      var a = TW.rng() * 6.2832;
      var sp = speed * (0.3 + TW.rng() * 0.7);
      state.particles.push({
        x: x, y: y,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - speed * 0.25,
        life: life * (0.6 + TW.rng() * 0.7), maxLife: life,
        size: size * (0.6 + TW.rng() * 0.8),
        color: colors[Math.floor(TW.rng() * colors.length)],
        grav: grav
      });
    }
    if (state.particles.length > 500) state.particles.splice(0, state.particles.length - 500);
  },

  consumeFx: function (state, silent) {
    var sounds = 0;
    for (var i = 0; i < state.fx.length; i++) {
      var ev = state.fx[i];
      if (ev.type === "impact") {
        if (ev.mag > 130) {
          this.spawnParticles(state, ev.x, ev.y, Math.min(8, 2 + ev.mag / 90),
            ["#cbb98a", "#a98d5f"], 60, 2.4, 0.5, 300);
        }
        if (!silent && ev.mag > 150 && sounds < 5) { TW.Audio.thud(ev.mag); sounds++; }
      } else if (ev.type === "boom") {
        state.rings.push({ x: ev.x, y: ev.y, r: 12, life: 1 });
        this.spawnParticles(state, ev.x, ev.y, 34, ["#ffb347", "#e2543e", "#8a8a8a", "#ffd98a"], 340, 3.4, 0.8, 500);
        if (!silent) TW.Audio.boom();
      } else if (ev.type === "flame") {
        this.spawnParticles(state, ev.x, ev.y, 2, ["#ffb347", "#ffd98a", "#9a9a9a"], 90, 3, 0.4, -120);
      } else if (ev.type === "eggBreak") {
        this.spawnParticles(state, ev.x, ev.y, 16, ["#f7c948", "#fff3d6"], 150, 2.6, 0.7, 700);
        if (!silent) TW.Audio.pop();
      }
    }
    state.fx.length = 0;
  },

  updateParticles: function (state, dt) {
    for (var i = state.particles.length - 1; i >= 0; i--) {
      var p = state.particles[i];
      p.life -= dt;
      if (p.life <= 0) { state.particles.splice(i, 1); continue; }
      p.vy += p.grav * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.y > TW.GROUND_Y) { p.y = TW.GROUND_Y; p.vy *= -0.3; }
    }
    for (var j = state.rings.length - 1; j >= 0; j--) {
      var r = state.rings[j];
      r.r += 520 * dt;
      r.life -= dt * 2.2;
      if (r.life <= 0) state.rings.splice(j, 1);
    }
  },

  stepOnce: function (state, game, silent) {
    TW.Input.applyDrag(state);
    TW.stepWorld(state, TW.DT);
    this.consumeFx(state, silent);
    this.updateParticles(state, TW.DT);
    // Prune dead bodies and their welds.
    var anyDead = false;
    for (var i = 0; i < state.bodies.length; i++) if (state.bodies[i].dead) { anyDead = true; break; }
    if (anyDead) {
      state.bodies = state.bodies.filter(function (b) { return !b.dead; });
      state.welds = state.welds.filter(function (w) { return !w.a.dead && !w.b.dead; });
    }
    // Challenge win check.
    if (!game.won && game.challenge !== "free") {
      var ch = TW.CHALLENGES[game.challenge];
      if (ch && ch.check(state, game.chState)) {
        game.won = true;
        this.spawnParticles(state, TW.W / 2, 120, 90,
          ["#ffc857", "#e2543e", "#7ac74f", "#4fa8e0", "#e86aa8"], 300, 3.2, 1.6, 600);
        if (!silent) TW.Audio.win();
      }
    }
  },

  clearWorld: function (state, game) {
    state.bodies = [];
    state.welds = [];
    state.particles = [];
    state.rings = [];
    state.eggBroken = false;
    state.topCrate = null;
    game.won = false;
    game.chState = {};
  },

  startChallenge: function (state, game, name) {
    this.clearWorld(state, game);
    game.challenge = name;
    var ch = TW.CHALLENGES[name];
    if (ch && ch.setup) ch.setup(state);
  },

  boot: function () {
    var canvas = document.getElementById("game");
    var ctx = canvas.getContext("2d");
    var state = TW.newWorld();
    var game = { challenge: "free", won: false, chState: {} };
    this.state = state; this.game = game;

    var countEl = document.getElementById("count");
    function refreshCount() {
      var n = state.bodies.filter(function (b) { return !b.dead; }).length;
      countEl.textContent = n + " parts";
    }
    function setTool(tool) {
      TW.UI.tool = tool;
      TW.UI.weldFirst = null;
      var btns = document.querySelectorAll("#tools .tool");
      btns.forEach(function (b) { b.classList.toggle("sel", b.dataset.tool === tool); });
    }
    function setPart(part) {
      TW.UI.part = part;
      var btns = document.querySelectorAll("#parts .part");
      btns.forEach(function (b) { b.classList.toggle("sel", b.dataset.part === part); });
    }
    var hooks = {
      onCount: refreshCount,
      setTool: setTool,
      toggleSnap: function () {
        TW.UI.snap = !TW.UI.snap;
        document.getElementById("btn-snap").classList.toggle("sel", TW.UI.snap);
      },
      togglePause: function () {
        TW.UI.paused = !TW.UI.paused;
        document.getElementById("btn-pause").classList.toggle("sel", TW.UI.paused);
      },
      toggleSlow: function () {
        TW.UI.slow = !TW.UI.slow;
        document.getElementById("btn-slow").classList.toggle("sel", TW.UI.slow);
      },
      ignite: function () {
        TW.Audio.init();
        var anyOff = state.bodies.some(function (b) { return b.kind === "rocket" && !b.thrustOn; });
        state.bodies.forEach(function (b) {
          if (b.kind === "rocket") { b.thrustOn = anyOff; TW.wake(b); }
        });
        TW.Audio.click();
      },
      clear: function () {
        TW.Game.clearWorld(state, game);
        if (game.challenge !== "free") TW.Game.startChallenge(state, game, game.challenge);
        refreshCount();
      }
    };
    TW.Input.init(canvas, state, hooks);

    document.querySelectorAll("#tools .tool").forEach(function (b) {
      b.addEventListener("click", function () { TW.Audio.init(); setTool(b.dataset.tool); TW.Audio.click(); });
    });
    document.querySelectorAll("#parts .part").forEach(function (b) {
      b.addEventListener("click", function () { TW.Audio.init(); setPart(b.dataset.part); setTool("build"); TW.Audio.click(); });
    });
    document.getElementById("btn-pause").addEventListener("click", hooks.togglePause);
    document.getElementById("btn-slow").addEventListener("click", hooks.toggleSlow);
    document.getElementById("btn-ignite").addEventListener("click", hooks.ignite);
    document.getElementById("btn-clear").addEventListener("click", hooks.clear);
    document.getElementById("btn-snap").addEventListener("click", hooks.toggleSnap);
    document.getElementById("sel-gravity").addEventListener("change", function (e) {
      state.gravity = TW.GRAVITY[e.target.value];
      state.bodies.forEach(TW.wake);
    });
    document.getElementById("sel-preset").addEventListener("change", function (e) {
      if (!e.target.value) return;
      TW.Game.clearWorld(state, game);
      game.challenge = "free";
      document.getElementById("sel-challenge").value = "free";
      TW.loadPreset(state, e.target.value);
      e.target.value = "";
      refreshCount();
    });
    document.getElementById("sel-challenge").addEventListener("change", function (e) {
      TW.Game.startChallenge(state, game, e.target.value);
      refreshCount();
    });

    // Screenshot staging or the live loop.
    var shot = TW.shotParam();
    if (shot.shot) {
      TW.applyShot(state, game, shot.shot, shot.seed);
      document.getElementById("sel-challenge").value = game.challenge;
      refreshCount();
      TW.Render.draw(ctx, state, game);
      window.__shotReady = true;
      return;
    }

    TW.loadPreset(state, "cart");
    refreshCount();
    var last = performance.now(), acc = 0;
    function frame(now) {
      requestAnimationFrame(frame);
      var dtMs = Math.min(100, now - last);
      last = now;
      if (!TW.UI.paused) {
        acc += dtMs / 1000 * (TW.UI.slow ? 0.35 : 1);
        var steps = 0;
        while (acc >= TW.DT && steps < 4) {
          TW.Game.stepOnce(state, game, false);
          acc -= TW.DT;
          steps++;
        }
        if (acc >= TW.DT) acc = 0; // drop backlog instead of spiralling
        refreshCount();
      }
      TW.Render.draw(ctx, state, game);
    }
    requestAnimationFrame(frame);
  }
};

window.addEventListener("load", function () { TW.Game.boot(); });
