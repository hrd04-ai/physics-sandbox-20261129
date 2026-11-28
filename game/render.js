"use strict";
window.TW = window.TW || {};

// Canvas renderer: workshop backdrop, material-rich parts, particles,
// shockwaves, ghost preview and challenge banners.
TW.Render = {
  draw: function (ctx, state, game) {
    var W = TW.W, H = TW.H, gy = TW.GROUND_Y;
    ctx.save();
    if (state.shake > 0) {
      ctx.translate((TW.rng() - 0.5) * state.shake, (TW.rng() - 0.5) * state.shake);
    }
    // Backdrop: warm workshop wall with a pegboard dot grid.
    var grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, "#2e2114");
    grad.addColorStop(0.7, "#3d2c19");
    grad.addColorStop(1, "#241a0e");
    ctx.fillStyle = grad;
    ctx.fillRect(-20, -20, W + 40, H + 40);
    ctx.fillStyle = "rgba(0,0,0,0.18)";
    for (var gx = 20; gx < W; gx += 40) {
      for (var gy2 = 20; gy2 < gy; gy2 += 40) {
        ctx.beginPath(); ctx.arc(gx, gy2, 2.2, 0, 6.2832); ctx.fill();
      }
    }
    // Warm lamp glow over the yard.
    var glow = ctx.createRadialGradient(W / 2, 60, 60, W / 2, 60, 760);
    glow.addColorStop(0, "rgba(255,190,90,0.20)");
    glow.addColorStop(1, "rgba(255,190,90,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, gy);
    // Back-wall shelves with stored crates and barrels (silhouettes).
    ctx.fillStyle = "rgba(0,0,0,0.22)";
    var shelves = [[70, 150, 300], [880, 120, 330], [180, 300, 240]];
    for (var si = 0; si < shelves.length; si++) {
      var shx = shelves[si][0], shy = shelves[si][1], shw = shelves[si][2];
      ctx.fillRect(shx, shy, shw, 8);
      var bx = shx + 8;
      var kinds = [46, 34, 52, 30, 44, 38];
      for (var bi = 0; bi < kinds.length && bx < shx + shw - 30; bi++) {
        var bw = kinds[(bi + si * 2) % kinds.length];
        var bh = 26 + ((bi * 13 + si * 7) % 18);
        ctx.fillRect(bx, shy - bh, bw, bh);
        bx += bw + 7;
      }
    }
    // Height ruler on the left wall.
    ctx.fillStyle = "rgba(243,233,215,0.5)";
    ctx.font = "10px sans-serif";
    for (var hy = gy; hy > 40; hy -= 50) {
      ctx.fillRect(0, hy, hy % 100 === gy % 100 ? 16 : 9, 1.5);
      if ((gy - hy) % 100 === 0 && hy < gy) ctx.fillText(((gy - hy) / 50) + "m", 19, hy + 3);
    }
    // Floor: dark slab with a hazard stripe along its top edge.
    ctx.fillStyle = "#17110a";
    ctx.fillRect(-20, gy, W + 40, H - gy + 20);
    ctx.fillStyle = "#c98f2e";
    ctx.fillRect(-20, gy, W + 40, 4);
    ctx.save();
    ctx.beginPath(); ctx.rect(-20, gy + 4, W + 40, 10); ctx.clip();
    ctx.fillStyle = "#2a2013";
    for (var sx = -20; sx < W + 40; sx += 28) {
      ctx.beginPath();
      ctx.moveTo(sx, gy + 14); ctx.lineTo(sx + 14, gy + 4); ctx.lineTo(sx + 28, gy + 4); ctx.lineTo(sx + 14, gy + 14);
      ctx.fill();
    }
    ctx.restore();

    this.drawChallenge(ctx, state, game);
    this.drawShadows(ctx, state);
    for (var i = 0; i < state.bodies.length; i++) {
      var b = state.bodies[i];
      if (!b.dead) this.drawBody(ctx, b);
    }
    this.drawWelds(ctx, state);
    this.drawParticles(ctx, state);
    this.drawGhost(ctx, state);
    ctx.restore();
    this.drawBanner(ctx, state, game);
  },

  drawChallenge: function (ctx, state, game) {
    var ch = TW.CHALLENGES[game.challenge];
    if (!ch) return;
    if (ch.lineY) {
      ctx.save();
      ctx.strokeStyle = "rgba(255,200,87,0.85)";
      ctx.lineWidth = 2;
      ctx.setLineDash([12, 8]);
      ctx.beginPath(); ctx.moveTo(30, ch.lineY); ctx.lineTo(TW.W - 30, ch.lineY); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "#ffc857";
      ctx.font = "bold 13px sans-serif";
      ctx.fillText(game.challenge === "stack" ? "STACK ABOVE THIS LINE" : "TOP CRATE MUST FALL BELOW THIS LINE", 36, ch.lineY - 8);
      ctx.restore();
    }
    if (ch.hoop) {
      var h = ch.hoop;
      ctx.save();
      ctx.strokeStyle = "#e2543e"; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(h.x, h.y); ctx.lineTo(h.x + h.w, h.y); ctx.stroke();
      ctx.strokeStyle = "rgba(243,233,215,0.75)"; ctx.lineWidth = 1.5;
      for (var i = 0; i <= 4; i++) {
        var nx = h.x + (h.w / 4) * i;
        ctx.beginPath(); ctx.moveTo(nx, h.y); ctx.lineTo(h.x + h.w / 2 + (nx - h.x - h.w / 2) * 0.55, h.y + 34); ctx.stroke();
      }
      ctx.fillStyle = "#ffc857";
      ctx.font = "bold 13px sans-serif";
      ctx.fillText("HOOP", h.x + 34, h.y - 10);
      ctx.restore();
    }
  },

  drawShadows: function (ctx, state) {
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    for (var i = 0; i < state.bodies.length; i++) {
      var b = state.bodies[i];
      if (b.dead) continue;
      var hgt = TW.GROUND_Y - b.y;
      var wdt = (b.shape === "circle" ? b.r : Math.max(b.hw, b.hh)) * 1.7;
      var alpha = TW.clamp(0.4 - hgt / 1600, 0.06, 0.4);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.ellipse(b.x, TW.GROUND_Y + 7, wdt, 6, 0, 0, 6.2832);
      ctx.fill();
      ctx.restore();
    }
  },

  drawBody: function (ctx, b) {
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(b.angle);
    var kind = b.kind;
    if (kind === "crate") this.drawCrate(ctx, b);
    else if (kind === "plank") this.drawPlank(ctx, b, "#c99a5b", "#a87c42");
    else if (kind === "girder") this.drawGirder(ctx, b);
    else if (kind === "stone") this.drawStone(ctx, b);
    else if (kind === "tnt") this.drawTnt(ctx, b);
    else if (kind === "rocket") this.drawRocket(ctx, b);
    else if (kind === "ball") this.drawBall(ctx, b);
    else if (kind === "wheel") this.drawWheel(ctx, b);
    else if (kind === "balloon") this.drawBalloon(ctx, b);
    else if (kind === "egg") this.drawEgg(ctx, b);
    ctx.restore();
    if (TW.UI.weldFirst === b) {
      ctx.save();
      ctx.strokeStyle = "#ffc857"; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(b.x, b.y, TW.bodyRadius(b) + 6, 0, 6.2832); ctx.stroke();
      ctx.restore();
    }
  },

  woodBase: function (ctx, b, fill, dark) {
    ctx.fillStyle = fill;
    ctx.fillRect(-b.hw, -b.hh, b.hw * 2, b.hh * 2);
    ctx.strokeStyle = dark; ctx.lineWidth = 3;
    ctx.strokeRect(-b.hw + 1.5, -b.hh + 1.5, b.hw * 2 - 3, b.hh * 2 - 3);
    // Grain lines, seeded per body so they do not shimmer.
    ctx.strokeStyle = "rgba(90,58,24,0.35)"; ctx.lineWidth = 1.2;
    for (var i = 0; i < 3; i++) {
      var gy = -b.hh + (i + 1) * (b.hh * 2 / 4) + Math.sin(b.seed * 40 + i * 7) * 3;
      ctx.beginPath();
      ctx.moveTo(-b.hw + 4, gy);
      ctx.bezierCurveTo(-b.hw / 3, gy + 2.5, b.hw / 3, gy - 2.5, b.hw - 4, gy + 1);
      ctx.stroke();
    }
  },

  drawCrate: function (ctx, b) {
    this.woodBase(ctx, b, "#b07a3f", "#7a4d12");
    ctx.strokeStyle = "#7a4d12"; ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-b.hw + 3, -b.hh + 3); ctx.lineTo(b.hw - 3, b.hh - 3);
    ctx.moveTo(b.hw - 3, -b.hh + 3); ctx.lineTo(-b.hw + 3, b.hh - 3);
    ctx.stroke();
    ctx.fillStyle = "#5d3c14";
    var nx = [-b.hw + 6, b.hw - 6], ny = [-b.hh + 6, b.hh - 6];
    for (var i = 0; i < 2; i++) for (var j = 0; j < 2; j++) {
      ctx.beginPath(); ctx.arc(nx[i], ny[j], 2, 0, 6.2832); ctx.fill();
    }
  },

  drawPlank: function (ctx, b, fill, dark) {
    this.woodBase(ctx, b, fill, dark);
    ctx.fillStyle = "#5d3c14";
    ctx.beginPath(); ctx.arc(-b.hw + 8, 0, 2, 0, 6.2832); ctx.fill();
    ctx.beginPath(); ctx.arc(b.hw - 8, 0, 2, 0, 6.2832); ctx.fill();
  },

  drawGirder: function (ctx, b) {
    ctx.fillStyle = "#7d8894";
    ctx.fillRect(-b.hw, -b.hh, b.hw * 2, b.hh * 2);
    ctx.fillStyle = "#98a3ae";
    ctx.fillRect(-b.hw, -b.hh, b.hw * 2, 5);
    ctx.fillRect(-b.hw, b.hh - 5, b.hw * 2, 5);
    ctx.fillStyle = "#5d666f";
    for (var x = -b.hw + 14; x < b.hw - 6; x += 26) {
      ctx.beginPath(); ctx.arc(x, 0, 3, 0, 6.2832); ctx.fill();
    }
    ctx.strokeStyle = "#454d55"; ctx.lineWidth = 2;
    ctx.strokeRect(-b.hw + 1, -b.hh + 1, b.hw * 2 - 2, b.hh * 2 - 2);
  },

  drawStone: function (ctx, b) {
    ctx.fillStyle = "#8b8f94";
    ctx.fillRect(-b.hw, -b.hh, b.hw * 2, b.hh * 2);
    ctx.fillStyle = "#a3a8ad";
    ctx.fillRect(-b.hw, -b.hh, b.hw * 2, 6);
    ctx.strokeStyle = "#5c6064"; ctx.lineWidth = 2.5;
    ctx.strokeRect(-b.hw + 1, -b.hh + 1, b.hw * 2 - 2, b.hh * 2 - 2);
    ctx.fillStyle = "rgba(70,74,78,0.55)";
    for (var i = 0; i < 7; i++) {
      var sx = Math.sin(b.seed * 90 + i * 31) * (b.hw - 8);
      var sy = Math.cos(b.seed * 70 + i * 47) * (b.hh - 7);
      ctx.beginPath(); ctx.arc(sx, sy, 1.8, 0, 6.2832); ctx.fill();
    }
  },

  drawTnt: function (ctx, b) {
    ctx.fillStyle = "#c22f2f";
    ctx.fillRect(-b.hw, -b.hh, b.hw * 2, b.hh * 2);
    ctx.fillStyle = "#8f1f1f";
    ctx.fillRect(-b.hw, -b.hh, b.hw * 2, 7);
    ctx.fillRect(-b.hw, b.hh - 7, b.hw * 2, 7);
    ctx.strokeStyle = "#6e1414"; ctx.lineWidth = 2.5;
    ctx.strokeRect(-b.hw + 1, -b.hh + 1, b.hw * 2 - 2, b.hh * 2 - 2);
    ctx.fillStyle = "#fff3d6";
    ctx.font = "900 15px sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("TNT", 0, 1);
    ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
  },

  drawRocket: function (ctx, b) {
    // Nose cone.
    ctx.fillStyle = "#e2543e";
    ctx.beginPath();
    ctx.moveTo(-b.hw, -b.hh + 16); ctx.lineTo(0, -b.hh); ctx.lineTo(b.hw, -b.hh + 16);
    ctx.closePath(); ctx.fill();
    // Body.
    var g = ctx.createLinearGradient(-b.hw, 0, b.hw, 0);
    g.addColorStop(0, "#aeb6bf"); g.addColorStop(0.5, "#eef1f4"); g.addColorStop(1, "#98a3ae");
    ctx.fillStyle = g;
    ctx.fillRect(-b.hw, -b.hh + 16, b.hw * 2, b.hh * 2 - 22);
    // Window.
    ctx.fillStyle = "#3e6e8e";
    ctx.beginPath(); ctx.arc(0, -b.hh + 30, 6, 0, 6.2832); ctx.fill();
    ctx.strokeStyle = "#5d666f"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, -b.hh + 30, 6, 0, 6.2832); ctx.stroke();
    // Fins.
    ctx.fillStyle = "#e2543e";
    ctx.beginPath();
    ctx.moveTo(-b.hw, b.hh - 6); ctx.lineTo(-b.hw - 9, b.hh); ctx.lineTo(-b.hw, b.hh);
    ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(b.hw, b.hh - 6); ctx.lineTo(b.hw + 9, b.hh); ctx.lineTo(b.hw, b.hh);
    ctx.closePath(); ctx.fill();
    // Flame when thrusting.
    if (b.thrustOn) {
      var fl = 16 + Math.sin(performance.now() / 30) * 5;
      var fg = ctx.createLinearGradient(0, b.hh, 0, b.hh + fl + 14);
      fg.addColorStop(0, "#fff3b0"); fg.addColorStop(0.5, "#ffb347"); fg.addColorStop(1, "rgba(226,84,62,0)");
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.moveTo(-7, b.hh); ctx.lineTo(0, b.hh + fl + 14); ctx.lineTo(7, b.hh);
      ctx.closePath(); ctx.fill();
    }
  },

  drawBall: function (ctx, b) {
    var g = ctx.createRadialGradient(-b.r * 0.35, -b.r * 0.35, b.r * 0.2, 0, 0, b.r);
    g.addColorStop(0, "#ff9d7a"); g.addColorStop(0.6, "#e2543e"); g.addColorStop(1, "#a8321f");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, b.r, 0, 6.2832); ctx.fill();
    ctx.strokeStyle = "rgba(255,243,214,0.85)"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, b.r * 0.62, 0.4, 2.4); ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.5)";
    ctx.beginPath(); ctx.arc(-b.r * 0.35, -b.r * 0.4, b.r * 0.18, 0, 6.2832); ctx.fill();
  },

  drawWheel: function (ctx, b) {
    ctx.fillStyle = "#2b2b30";
    ctx.beginPath(); ctx.arc(0, 0, b.r, 0, 6.2832); ctx.fill();
    ctx.strokeStyle = "#45454d"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, b.r - 2, 0, 6.2832); ctx.stroke();
    ctx.strokeStyle = "#8b8f94"; ctx.lineWidth = 3.5;
    for (var i = 0; i < 5; i++) {
      var a = (i / 5) * 6.2832;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * (b.r - 5), Math.sin(a) * (b.r - 5));
      ctx.stroke();
    }
    ctx.fillStyle = "#c98f2e";
    ctx.beginPath(); ctx.arc(0, 0, 5.5, 0, 6.2832); ctx.fill();
  },

  drawBalloon: function (ctx, b) {
    ctx.strokeStyle = "rgba(243,233,215,0.7)"; ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, b.r * 0.95);
    ctx.quadraticCurveTo(6, b.r + 12, -3, b.r + 24);
    ctx.stroke();
    var g = ctx.createRadialGradient(-7, -8, 4, 0, 0, b.r + 4);
    g.addColorStop(0, "#ffb3d1"); g.addColorStop(0.6, "#e86aa8"); g.addColorStop(1, "#c2437f");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(0, 0, b.r * 0.88, b.r * 1.05, 0, 0, 6.2832); ctx.fill();
    ctx.fillStyle = "#c2437f";
    ctx.beginPath();
    ctx.moveTo(-4, b.r * 1.0); ctx.lineTo(4, b.r * 1.0); ctx.lineTo(0, b.r * 1.16);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.55)";
    ctx.beginPath(); ctx.ellipse(-7, -8, 4.5, 7, -0.4, 0, 6.2832); ctx.fill();
  },

  drawEgg: function (ctx, b) {
    var g = ctx.createRadialGradient(-4, -5, 3, 0, 0, b.r + 2);
    g.addColorStop(0, "#fffdf6"); g.addColorStop(1, "#e3d9c4");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(0, 0, b.r * 0.82, b.r * 1.05, 0, 0, 6.2832); ctx.fill();
    ctx.fillStyle = "rgba(170,140,90,0.5)";
    ctx.beginPath(); ctx.arc(4, 3, 1.6, 0, 6.2832); ctx.fill();
    ctx.beginPath(); ctx.arc(-5, 6, 1.3, 0, 6.2832); ctx.fill();
  },

  drawWelds: function (ctx, state) {
    ctx.fillStyle = "#ffc857";
    ctx.strokeStyle = "#7a4d12"; ctx.lineWidth = 1.5;
    for (var i = 0; i < state.welds.length; i++) {
      var w = state.welds[i];
      if (w.a.dead || w.b.dead) continue;
      var p = TW.localToWorld(w.a, w.ax, w.ay);
      ctx.beginPath(); ctx.arc(p.x, p.y, 4.5, 0, 6.2832); ctx.fill(); ctx.stroke();
    }
  },

  drawParticles: function (ctx, state) {
    for (var i = 0; i < state.particles.length; i++) {
      var p = state.particles[i];
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, 6.2832); ctx.fill();
      ctx.restore();
    }
    for (var j = 0; j < state.rings.length; j++) {
      var r = state.rings[j];
      ctx.save();
      ctx.globalAlpha = Math.max(0, r.life) * 0.7;
      ctx.strokeStyle = "#ffd98a"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, 6.2832); ctx.stroke();
      ctx.restore();
    }
  },

  drawGhost: function (ctx, state) {
    var ui = TW.UI;
    if (ui.tool !== "build" || !ui.mouse.inside || ui.mouse.down) return;
    var spec = TW.PARTS[ui.part];
    var ghost = TW.createBody(ui.part, ui.mouse.x, Math.min(ui.mouse.y, TW.GROUND_Y - 12), ui.angle);
    ctx.save();
    ctx.globalAlpha = 0.5;
    this.drawBody(ctx, ghost);
    ctx.restore();
    void spec; void state;
  },

  drawBanner: function (ctx, state, game) {
    var ch = TW.CHALLENGES[game.challenge];
    ctx.save();
    if (game.won) {
      ctx.fillStyle = "rgba(20,16,12,0.82)";
      ctx.fillRect(TW.W / 2 - 260, 70, 520, 92);
      ctx.strokeStyle = "#ffc857"; ctx.lineWidth = 3;
      ctx.strokeRect(TW.W / 2 - 260, 70, 520, 92);
      ctx.fillStyle = "#ffc857";
      ctx.font = "900 34px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("🏆 CHALLENGE COMPLETE!", TW.W / 2, 112);
      ctx.fillStyle = "#f3e9d7";
      ctx.font = "15px sans-serif";
      ctx.fillText(ch.title + " — nice building! Pick another challenge or keep wrecking.", TW.W / 2, 140);
      ctx.textAlign = "left";
    } else if (game.challenge !== "free") {
      ctx.fillStyle = "rgba(20,16,12,0.72)";
      ctx.fillRect(14, 10, 470, 46);
      ctx.strokeStyle = "#c98f2e"; ctx.lineWidth = 2;
      ctx.strokeRect(14, 10, 470, 46);
      ctx.fillStyle = "#ffc857";
      ctx.font = "900 16px sans-serif";
      ctx.fillText("🎯 " + ch.title, 26, 30);
      ctx.fillStyle = "#f3e9d7";
      ctx.font = "12px sans-serif";
      ctx.fillText(ch.goal, 26, 48);
    }
    if (TW.UI.paused) {
      ctx.fillStyle = "rgba(20,16,12,0.75)";
      ctx.fillRect(TW.W - 130, 10, 116, 30);
      ctx.fillStyle = "#ffc857";
      ctx.font = "900 15px sans-serif";
      ctx.fillText("⏸ PAUSED", TW.W - 112, 30);
    } else if (TW.UI.slow) {
      ctx.fillStyle = "rgba(20,16,12,0.75)";
      ctx.fillRect(TW.W - 130, 10, 116, 30);
      ctx.fillStyle = "#ffc857";
      ctx.font = "900 15px sans-serif";
      ctx.fillText("🐌 SLOW-MO", TW.W - 112, 30);
    }
    ctx.restore();
    void state;
  }
};
