"use strict";
window.TW = window.TW || {};

// Small seeded RNG (mulberry32) so screenshot staging is reproducible.
TW.makeRng = function (seed) {
  var a = (seed >>> 0) || 1;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    var t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
TW.rng = TW.makeRng(1);
TW.rand = function (lo, hi) { return lo + TW.rng() * (hi - lo); };
TW.clamp = function (v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); };
