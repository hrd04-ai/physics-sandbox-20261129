"use strict";
window.TW = window.TW || {};

// --- Rigid-body-lite 2D physics: boxes and circles with rotation, impulse
// contacts, friction, welds (PBD projection), explosions and sleeping. ---

TW.nextBodyId = 1;

TW.createBody = function (kind, x, y, angle) {
  var spec = TW.PARTS[kind];
  var b = {
    id: TW.nextBodyId++, kind: kind, shape: spec.shape,
    x: x, y: y, vx: 0, vy: 0, angle: angle || 0, av: 0,
    hw: 0, hh: 0, r: 0,
    rest: spec.restitution, fric: spec.friction,
    gravScale: spec.gravityScale !== undefined ? spec.gravityScale : 1,
    thrust: spec.thrust || 0, thrustOn: false,
    explosive: !!spec.explosive, fragile: !!spec.fragile,
    sleeping: false, sleepT: 0, dead: false,
    seed: (TW.nextBodyId * 2654435761 % 1000) / 1000
  };
  var area;
  if (spec.shape === "box") {
    b.hw = spec.w / 2; b.hh = spec.h / 2;
    area = spec.w * spec.h;
    b.mass = Math.max(0.05, spec.density * area / 1000);
    b.inertia = b.mass * (spec.w * spec.w + spec.h * spec.h) / 12;
  } else {
    b.r = spec.r;
    area = Math.PI * spec.r * spec.r;
    b.mass = Math.max(0.05, spec.density * area / 1000);
    b.inertia = 0.5 * b.mass * spec.r * spec.r;
  }
  b.invMass = 1 / b.mass;
  b.invInertia = 1 / b.inertia;
  return b;
};

TW.bodyRadius = function (b) {
  return b.shape === "circle" ? b.r : Math.sqrt(b.hw * b.hw + b.hh * b.hh);
};

// World-space corners of a box body, in order.
TW.boxCorners = function (b) {
  var c = Math.cos(b.angle), s = Math.sin(b.angle);
  var pts = [];
  var local = [[-b.hw, -b.hh], [b.hw, -b.hh], [b.hw, b.hh], [-b.hw, b.hh]];
  for (var i = 0; i < 4; i++) {
    pts.push({
      x: b.x + local[i][0] * c - local[i][1] * s,
      y: b.y + local[i][0] * s + local[i][1] * c
    });
  }
  return pts;
};

TW.localToWorld = function (b, lx, ly) {
  var c = Math.cos(b.angle), s = Math.sin(b.angle);
  return { x: b.x + lx * c - ly * s, y: b.y + lx * s + ly * c };
};
TW.worldToLocal = function (b, wx, wy) {
  var c = Math.cos(b.angle), s = Math.sin(b.angle);
  var dx = wx - b.x, dy = wy - b.y;
  return { x: dx * c + dy * s, y: -dx * s + dy * c };
};

function velAt(b, px, py) {
  var rx = px - b.x, ry = py - b.y;
  return { x: b.vx - b.av * ry, y: b.vy + b.av * rx, rx: rx, ry: ry };
}

function applyImpulse(b, jx, jy, px, py) {
  b.vx += jx * b.invMass;
  b.vy += jy * b.invMass;
  var rx = px - b.x, ry = py - b.y;
  b.av += (rx * jy - ry * jx) * b.invInertia;
}

// Resolve one contact. a may be null for static ground/walls (then b is the body
// and n points from the static surface into b).
function resolveContact(state, a, b, nx, ny, depth, px, py) {
  var invMa = a ? a.invMass : 0, invMb = b.invMass;
  var invIa = a ? a.invInertia : 0, invIb = b.invInertia;
  var va = a ? velAt(a, px, py) : { x: 0, y: 0, rx: 0, ry: 0 };
  var vb = velAt(b, px, py);
  var rvx = vb.x - va.x, rvy = vb.y - va.y;
  var vn = rvx * nx + rvy * ny;
  var impact = -vn; // approach speed, for triggers and sound

  if (vn < 0) {
    var e = Math.min(a ? a.rest : 0.1, b.rest);
    if (vn > -50) e = 0; // resting contact: no bounce
    var raCn = va.rx * ny - va.ry * nx;
    var rbCn = vb.rx * ny - vb.ry * nx;
    var denom = invMa + invMb + invIa * raCn * raCn + invIb * rbCn * rbCn;
    if (denom > 0) {
      var jn = -(1 + e) * vn / denom;
      if (a) applyImpulse(a, -jn * nx, -jn * ny, px, py);
      applyImpulse(b, jn * nx, jn * ny, px, py);
      // Friction along the tangent.
      var tx = -ny, ty = nx;
      var va2 = a ? velAt(a, px, py) : { x: 0, y: 0, rx: 0, ry: 0 };
      var vb2 = velAt(b, px, py);
      var vt = (vb2.x - va2.x) * tx + (vb2.y - va2.y) * ty;
      var raCt = va2.rx * ty - va2.ry * tx;
      var rbCt = vb2.rx * ty - vb2.ry * tx;
      var denomT = invMa + invMb + invIa * raCt * raCt + invIb * rbCt * rbCt;
      if (denomT > 0) {
        var mu = Math.sqrt((a ? a.fric : 0.7) * b.fric);
        var jt = TW.clamp(-vt / denomT, -mu * jn, mu * jn);
        if (a) applyImpulse(a, -jt * tx, -jt * ty, px, py);
        applyImpulse(b, jt * tx, jt * ty, px, py);
      }
    }
  }
  // Positional correction (linear only) so stacks do not sink.
  var totalInv = invMa + invMb;
  if (totalInv > 0 && depth > 0.01) {
    var corr = (depth - 0.01) * 0.85 / totalInv;
    if (a) { a.x -= nx * corr * invMa; a.y -= ny * corr * invMa; }
    b.x += nx * corr * invMb; b.y += ny * corr * invMb;
  }
  if (impact > 40) {
    state.fx.push({ type: "impact", x: px, y: py, mag: impact, a: a, b: b });
    if (a && a.sleeping && impact > 60) TW.wake(a);
    if (b.sleeping && impact > 60) TW.wake(b);
  }
  return impact;
}

TW.wake = function (b) { b.sleeping = false; b.sleepT = 0; };

// --- Narrowphase: each returns {nx, ny, depth, px, py} or null. Normal points from A to B. ---

function collideCircleCircle(a, b) {
  var dx = b.x - a.x, dy = b.y - a.y;
  var rr = a.r + b.r;
  var d2 = dx * dx + dy * dy;
  if (d2 >= rr * rr) return null;
  var d = Math.sqrt(d2) || 0.001;
  var nx = dx / d, ny = dy / d;
  return { nx: nx, ny: ny, depth: rr - d, px: a.x + nx * a.r, py: a.y + ny * a.r };
}

function collideCircleBox(circle, box, flip) {
  var local = TW.worldToLocal(box, circle.x, circle.y);
  var cx = TW.clamp(local.x, -box.hw, box.hw);
  var cy = TW.clamp(local.y, -box.hh, box.hh);
  var dx = local.x - cx, dy = local.y - cy;
  var d2 = dx * dx + dy * dy;
  var nx, ny, depth, px, py;
  if (d2 > 0.0001) {
    if (d2 >= circle.r * circle.r) return null;
    var d = Math.sqrt(d2);
    var lnx = dx / d, lny = dy / d;
    var c = Math.cos(box.angle), s = Math.sin(box.angle);
    nx = lnx * c - lny * s; ny = lnx * s + lny * c;
    depth = circle.r - d;
    var wp = TW.localToWorld(box, cx, cy);
    px = wp.x; py = wp.y;
  } else {
    // Circle center inside the box: push out along the shallowest face.
    var penX = box.hw - Math.abs(local.x), penY = box.hh - Math.abs(local.y);
    var lnx2, lny2;
    if (penX < penY) { lnx2 = local.x >= 0 ? 1 : -1; lny2 = 0; depth = penX + circle.r; }
    else { lnx2 = 0; lny2 = local.y >= 0 ? 1 : -1; depth = penY + circle.r; }
    var c2 = Math.cos(box.angle), s2 = Math.sin(box.angle);
    nx = lnx2 * c2 - lny2 * s2; ny = lnx2 * s2 + lny2 * c2;
    px = circle.x; py = circle.y;
  }
  // Normal currently points from box to circle; orient from A to B.
  if (flip) { nx = -nx; ny = -ny; }
  return { nx: nx, ny: ny, depth: depth, px: px, py: py };
}

function projectBox(corners, ax, ay) {
  var min = Infinity, max = -Infinity;
  for (var i = 0; i < 4; i++) {
    var p = corners[i].x * ax + corners[i].y * ay;
    if (p < min) min = p;
    if (p > max) max = p;
  }
  return [min, max];
}

function collideBoxBox(a, b) {
  var ca = TW.boxCorners(a), cb = TW.boxCorners(b);
  var axes = [];
  var bodies = [a, b];
  for (var k = 0; k < 2; k++) {
    var c = Math.cos(bodies[k].angle), s = Math.sin(bodies[k].angle);
    axes.push([c, s]); axes.push([-s, c]);
  }
  var bestDepth = Infinity, bestNx = 0, bestNy = 0;
  for (var i = 0; i < 4; i++) {
    var ax = axes[i][0], ay = axes[i][1];
    var pa = projectBox(ca, ax, ay), pb = projectBox(cb, ax, ay);
    var overlap = Math.min(pa[1], pb[1]) - Math.max(pa[0], pb[0]);
    if (overlap <= 0) return null;
    if (overlap < bestDepth) { bestDepth = overlap; bestNx = ax; bestNy = ay; }
  }
  // Orient the normal from A to B.
  var dx = b.x - a.x, dy = b.y - a.y;
  if (dx * bestNx + dy * bestNy < 0) { bestNx = -bestNx; bestNy = -bestNy; }
  // Contact point: deepest corner of B into A (and vice versa), averaged.
  var px = 0, py = 0, count = 0;
  var j, l;
  for (j = 0; j < 4; j++) {
    l = TW.worldToLocal(a, cb[j].x, cb[j].y);
    if (Math.abs(l.x) <= a.hw && Math.abs(l.y) <= a.hh) { px += cb[j].x; py += cb[j].y; count++; }
  }
  for (j = 0; j < 4; j++) {
    l = TW.worldToLocal(b, ca[j].x, ca[j].y);
    if (Math.abs(l.x) <= b.hw && Math.abs(l.y) <= b.hh) { px += ca[j].x; py += ca[j].y; count++; }
  }
  if (count === 0) { px = (a.x + b.x) / 2; py = (a.y + b.y) / 2; }
  else { px /= count; py /= count; }
  return { nx: bestNx, ny: bestNy, depth: bestDepth, px: px, py: py };
}

function collide(a, b) {
  if (a.shape === "circle" && b.shape === "circle") return collideCircleCircle(a, b);
  if (a.shape === "circle" && b.shape === "box") return collideCircleBox(a, b, true);
  if (a.shape === "box" && b.shape === "circle") return collideCircleBox(b, a, false);
  return collideBoxBox(a, b);
}

// Ground and side walls as static contacts.
function collideStatic(state, b) {
  var gy = TW.GROUND_Y;
  if (b.shape === "circle") {
    if (b.y + b.r > gy) resolveContact(state, null, b, 0, -1, b.y + b.r - gy, b.x, gy);
    if (b.x - b.r < 0) resolveContact(state, null, b, 1, 0, b.r - b.x, 0, b.y);
    if (b.x + b.r > TW.W) resolveContact(state, null, b, -1, 0, b.x + b.r - TW.W, TW.W, b.y);
  } else {
    var corners = TW.boxCorners(b);
    for (var i = 0; i < 4; i++) {
      var p = corners[i];
      if (p.y > gy) resolveContact(state, null, b, 0, -1, p.y - gy, p.x, gy);
      if (p.x < 0) resolveContact(state, null, b, 1, 0, -p.x, 0, p.y);
      if (p.x > TW.W) resolveContact(state, null, b, -1, 0, p.x - TW.W, TW.W, p.y);
    }
  }
}

// Welds: keep two local anchor points coincident and the relative angle fixed.
function solveWelds(state) {
  for (var iter = 0; iter < 3; iter++) {
    for (var i = 0; i < state.welds.length; i++) {
      var w = state.welds[i];
      if (w.a.dead || w.b.dead) continue;
      var pa = TW.localToWorld(w.a, w.ax, w.ay);
      var pb = TW.localToWorld(w.b, w.bx, w.by);
      var ex = pb.x - pa.x, ey = pb.y - pa.y;
      var totalInv = w.a.invMass + w.b.invMass;
      if (totalInv > 0) {
        var k = 0.9 / totalInv;
        w.a.x += ex * k * w.a.invMass; w.a.y += ey * k * w.a.invMass;
        w.b.x -= ex * k * w.b.invMass; w.b.y -= ey * k * w.b.invMass;
      }
      var dAng = (w.b.angle - w.a.angle) - w.restDiff;
      while (dAng > Math.PI) dAng -= 2 * Math.PI;
      while (dAng < -Math.PI) dAng += 2 * Math.PI;
      var totalInvI = w.a.invInertia + w.b.invInertia;
      if (totalInvI > 0) {
        var ka = 0.5 * dAng / totalInvI;
        w.a.angle += ka * w.a.invInertia;
        w.b.angle -= ka * w.b.invInertia;
      }
      // Match velocities at the anchor so the pair moves as one.
      var va = velAt(w.a, pa.x, pa.y), vb = velAt(w.b, pb.x, pb.y);
      var rvx = (vb.x - va.x) * 0.5, rvy = (vb.y - va.y) * 0.5;
      w.a.vx += rvx * (w.a.invMass / totalInv) * 2 * 0.5;
      w.a.vy += rvy * (w.a.invMass / totalInv) * 2 * 0.5;
      w.b.vx -= rvx * (w.b.invMass / totalInv) * 2 * 0.5;
      w.b.vy -= rvy * (w.b.invMass / totalInv) * 2 * 0.5;
    }
  }
}

TW.explode = function (state, x, y, power, radius) {
  state.fx.push({ type: "boom", x: x, y: y });
  state.shake = Math.min(14, state.shake + 9);
  for (var i = 0; i < state.bodies.length; i++) {
    var b = state.bodies[i];
    if (b.dead) continue;
    var dx = b.x - x, dy = b.y - y;
    var d = Math.sqrt(dx * dx + dy * dy) || 1;
    if (d > radius + TW.bodyRadius(b)) continue;
    var fall = Math.max(0, 1 - d / radius);
    var nx = dx / d, ny = dy / d - 0.35; // slight upward bias: things fly, not just slide
    var nl = Math.sqrt(nx * nx + ny * ny) || 1;
    nx /= nl; ny /= nl;
    var dv = power * fall / b.mass;
    b.vx += nx * dv; b.vy += ny * dv;
    b.av += (b.seed - 0.5) * 14 * fall;
    TW.wake(b);
  }
};

TW.stepWorld = function (state, dt) {
  var sub = 2, sdt = dt / sub;
  for (var s = 0; s < sub; s++) {
    var i, j, b;
    for (i = 0; i < state.bodies.length; i++) {
      b = state.bodies[i];
      if (b.dead || b.sleeping) continue;
      b.vy += state.gravity * b.gravScale * sdt;
      if (b.thrustOn && b.thrust > 0) {
        var tx = Math.sin(b.angle), ty = -Math.cos(b.angle);
        b.vx += tx * b.thrust * b.invMass * sdt * 10;
        b.vy += ty * b.thrust * b.invMass * sdt * 10;
        if (s === 0) state.fx.push({ type: "flame", x: b.x - tx * b.hh, y: b.y - ty * b.hh, dx: -tx, dy: -ty });
      }
      b.vx *= 0.999; b.vy *= 0.999; b.av *= 0.995;
      b.x += b.vx * sdt; b.y += b.vy * sdt; b.angle += b.av * sdt;
    }
    // Pairwise contacts (n is small; broadphase by bounding radius).
    for (i = 0; i < state.bodies.length; i++) {
      var a = state.bodies[i];
      if (a.dead) continue;
      for (j = i + 1; j < state.bodies.length; j++) {
        var bb = state.bodies[j];
        if (bb.dead) continue;
        if (a.sleeping && bb.sleeping) continue;
        var dx = bb.x - a.x, dy = bb.y - a.y;
        var rr = TW.bodyRadius(a) + TW.bodyRadius(bb);
        if (dx * dx + dy * dy > rr * rr) continue;
        var c = collide(a, bb);
        if (c) resolveContact(state, a, bb, c.nx, c.ny, c.depth, c.px, c.py);
      }
    }
    for (i = 0; i < state.bodies.length; i++) {
      b = state.bodies[i];
      if (!b.dead && !b.sleeping) collideStatic(state, b);
    }
    solveWelds(state);
  }
  // Sleeping, TNT and egg triggers run once per full step.
  for (var k = 0; k < state.bodies.length; k++) {
    var body = state.bodies[k];
    if (body.dead || body.sleeping) continue;
    var sp2 = body.vx * body.vx + body.vy * body.vy;
    if (sp2 < 100 && Math.abs(body.av) < 0.09 && !body.thrustOn) {
      body.sleepT += dt;
      if (body.sleepT > 0.45) { body.sleeping = true; body.vx = 0; body.vy = 0; body.av = 0; }
    } else body.sleepT = 0;
    if (body.y > TW.H + 400) body.dead = true; // safety net, should not happen
  }
  // Consume impact events for explosive / fragile triggers.
  for (var e = 0; e < state.fx.length; e++) {
    var ev = state.fx[e];
    if (ev.type !== "impact") continue;
    var pair = [ev.a, ev.b];
    for (var p = 0; p < 2; p++) {
      var t = pair[p];
      if (!t || t.dead) continue;
      if (t.explosive && ev.mag > TW.TNT_TRIGGER) {
        t.dead = true;
        TW.explode(state, t.x, t.y, TW.BLAST_POWER, TW.BLAST_RADIUS);
      } else if (t.fragile && ev.mag > TW.EGG_BREAK) {
        t.dead = true;
        state.fx.push({ type: "eggBreak", x: t.x, y: t.y });
        state.eggBroken = true;
      }
    }
  }
  state.time += dt;
  state.shake *= 0.88;
  if (state.shake < 0.1) state.shake = 0;
};

TW.newWorld = function () {
  return {
    bodies: [], welds: [], fx: [], particles: [], rings: [],
    gravity: TW.GRAVITY.earth, time: 0, shake: 0, eggBroken: false
  };
};

TW.addBody = function (state, kind, x, y, angle) {
  if (state.bodies.filter(function (b) { return !b.dead; }).length >= TW.MAX_BODIES) return null;
  var b = TW.createBody(kind, x, y, angle);
  state.bodies.push(b);
  return b;
};

TW.weldBodies = function (state, a, b) {
  var mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
  var la = TW.worldToLocal(a, mx, my), lb = TW.worldToLocal(b, mx, my);
  state.welds.push({ a: a, b: b, ax: la.x, ay: la.y, bx: lb.x, by: lb.y, restDiff: b.angle - a.angle });
  TW.wake(a); TW.wake(b);
};

TW.bodyAt = function (state, x, y) {
  for (var i = state.bodies.length - 1; i >= 0; i--) {
    var b = state.bodies[i];
    if (b.dead) continue;
    if (b.shape === "circle") {
      var dx = x - b.x, dy = y - b.y;
      if (dx * dx + dy * dy <= b.r * b.r) return b;
    } else {
      var l = TW.worldToLocal(b, x, y);
      if (Math.abs(l.x) <= b.hw && Math.abs(l.y) <= b.hh) return b;
    }
  }
  return null;
};
