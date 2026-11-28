"use strict";
window.TW = window.TW || {};

// Tumbleworks world constants. Canvas is 1280x594; the floor top sits at GROUND_Y.
TW.W = 1280;
TW.H = 594;
TW.GROUND_Y = 540;
TW.DT = 1 / 60;
TW.MAX_BODIES = 140;

TW.GRAVITY = { earth: 1500, moon: 420, zero: 0 };

// Part catalog: size in px, density scales mass, restitution = bounciness,
// friction = grip. gravityScale lets balloons float and rockets feel light.
TW.PARTS = {
  crate:   { shape: "box",    w: 44,  h: 44,  density: 1.0, restitution: 0.12, friction: 0.65, label: "Crate" },
  plank:   { shape: "box",    w: 150, h: 18,  density: 0.8, restitution: 0.10, friction: 0.60, label: "Plank" },
  girder:  { shape: "box",    w: 210, h: 22,  density: 2.0, restitution: 0.05, friction: 0.50, label: "Girder" },
  ball:    { shape: "circle", r: 18,          density: 0.7, restitution: 0.78, friction: 0.35, label: "Ball" },
  wheel:   { shape: "circle", r: 24,          density: 1.1, restitution: 0.25, friction: 0.95, label: "Wheel" },
  stone:   { shape: "box",    w: 58,  h: 40,  density: 2.6, restitution: 0.04, friction: 0.85, label: "Stone" },
  tnt:     { shape: "box",    w: 42,  h: 42,  density: 1.2, restitution: 0.10, friction: 0.60, label: "TNT", explosive: true },
  rocket:  { shape: "box",    w: 26,  h: 66,  density: 0.9, restitution: 0.15, friction: 0.45, label: "Rocket", thrust: 2600 },
  balloon: { shape: "circle", r: 22,          density: 0.15, restitution: 0.55, friction: 0.20, label: "Balloon", gravityScale: -0.55 },
  egg:     { shape: "circle", r: 14,          density: 0.5, restitution: 0.20, friction: 0.40, label: "Egg", fragile: true }
};
TW.PART_ORDER = ["crate", "plank", "girder", "ball", "wheel", "stone", "tnt", "rocket", "balloon", "egg"];

// Impact approach speed (px/s) above which TNT detonates / an egg cracks.
TW.TNT_TRIGGER = 330;
TW.EGG_BREAK = 265;
TW.BLAST_RADIUS = 190;
TW.BLAST_POWER = 950;
