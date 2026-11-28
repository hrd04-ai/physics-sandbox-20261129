"use strict";
window.TW = window.TW || {};

// Mouse + keyboard tools: build (place parts), drag (grab & throw), weld,
// blast and erase. UI state lives on TW.UI so the renderer can draw the ghost
// preview and highlights.
TW.UI = {
  tool: "build", part: "crate", angle: 0, snap: true,
  mouse: { x: 640, y: 300, inside: false, down: false },
  dragBody: null, dragDX: 0, dragDY: 0,
  weldFirst: null, paused: false, slow: false
};

TW.Input = {
  init: function (canvas, state, hooks) {
    var ui = TW.UI;
    function pos(e) {
      var r = canvas.getBoundingClientRect();
      return {
        x: (e.clientX - r.left) * (TW.W / r.width),
        y: (e.clientY - r.top) * (TW.H / r.height)
      };
    }
    function snapped(p) {
      if (!ui.snap) return p;
      var g = 10;
      return { x: Math.round(p.x / g) * g, y: Math.round(p.y / g) * g };
    }
    canvas.addEventListener("mousemove", function (e) {
      var p = pos(e);
      ui.mouse.x = p.x; ui.mouse.y = p.y; ui.mouse.inside = true;
    });
    canvas.addEventListener("mouseleave", function () { ui.mouse.inside = false; });
    canvas.addEventListener("mousedown", function (e) {
      TW.Audio.init();
      var p = pos(e);
      ui.mouse.down = true;
      if (ui.tool === "build") {
        var s = snapped(p);
        var b = TW.addBody(state, ui.part, s.x, Math.min(s.y, TW.GROUND_Y - 12), ui.angle);
        if (b) { TW.Audio.place(); hooks.onCount(); }
      } else if (ui.tool === "drag") {
        var hit = TW.bodyAt(state, p.x, p.y);
        if (hit) {
          ui.dragBody = hit;
          ui.dragDX = hit.x - p.x; ui.dragDY = hit.y - p.y;
          TW.wake(hit);
        }
      } else if (ui.tool === "weld") {
        var w = TW.bodyAt(state, p.x, p.y);
        if (w) {
          if (!ui.weldFirst) { ui.weldFirst = w; TW.Audio.click(); }
          else if (w !== ui.weldFirst) {
            TW.weldBodies(state, ui.weldFirst, w);
            ui.weldFirst = null;
            TW.Audio.place();
          }
        } else ui.weldFirst = null;
      } else if (ui.tool === "blast") {
        TW.explode(state, p.x, p.y, TW.BLAST_POWER * 0.85, TW.BLAST_RADIUS);
        TW.Audio.boom();
      } else if (ui.tool === "erase") {
        var er = TW.bodyAt(state, p.x, p.y);
        if (er) {
          er.dead = true;
          state.welds = state.welds.filter(function (wd) { return wd.a !== er && wd.b !== er; });
          TW.Audio.pop();
          hooks.onCount();
        }
      }
    });
    window.addEventListener("mouseup", function () {
      ui.mouse.down = false;
      ui.dragBody = null;
    });
    canvas.addEventListener("wheel", function (e) {
      e.preventDefault();
      ui.angle += (e.deltaY > 0 ? 1 : -1) * Math.PI / 12;
    }, { passive: false });
    window.addEventListener("keydown", function (e) {
      var k = e.key.toLowerCase();
      if (k === "1") hooks.setTool("build");
      else if (k === "2") hooks.setTool("drag");
      else if (k === "3") hooks.setTool("weld");
      else if (k === "4") hooks.setTool("blast");
      else if (k === "5") hooks.setTool("erase");
      else if (k === "r") ui.angle += (e.shiftKey ? -1 : 1) * Math.PI / 12;
      else if (k === "g") hooks.toggleSnap();
      else if (k === "p") hooks.togglePause();
      else if (k === "t") hooks.toggleSlow();
      else if (k === "f") hooks.ignite();
      else if (k === "c") hooks.clear();
      else if (k === "escape") ui.weldFirst = null;
    });
  },
  // Drag spring, applied once per physics step by the main loop.
  applyDrag: function (state) {
    var ui = TW.UI, b = ui.dragBody;
    if (!b || b.dead) return;
    var tx = ui.mouse.x + ui.dragDX, ty = ui.mouse.y + ui.dragDY;
    var k = 14;
    b.vx += (tx - b.x) * k * TW.DT * 10;
    b.vy += (ty - b.y) * k * TW.DT * 10;
    var sp = Math.sqrt(b.vx * b.vx + b.vy * b.vy);
    if (sp > 1400) { b.vx *= 1400 / sp; b.vy *= 1400 / sp; }
    b.av *= 0.9;
    TW.wake(b);
  }
};
