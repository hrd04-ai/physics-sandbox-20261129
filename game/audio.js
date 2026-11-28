"use strict";
window.TW = window.TW || {};

// Tiny WebAudio synth: thuds, booms, clicks and a win jingle. No audio files.
TW.Audio = {
  ctx: null,
  init: function () {
    if (this.ctx) return;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    } catch (e) { this.ctx = null; }
  },
  noise: function (dur, gain, freq) {
    if (!this.ctx) return;
    var ctx = this.ctx, t = ctx.currentTime;
    var len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    var buf = ctx.createBuffer(1, len, ctx.sampleRate);
    var data = buf.getChannelData(0);
    for (var i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var src = ctx.createBufferSource(); src.buffer = buf;
    var f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = freq;
    var g = ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(f); f.connect(g); g.connect(ctx.destination);
    src.start(t);
  },
  tone: function (freq, dur, gain, type, slideTo) {
    if (!this.ctx) return;
    var ctx = this.ctx, t = ctx.currentTime;
    var o = ctx.createOscillator(); o.type = type || "sine";
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    var g = ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(ctx.destination);
    o.start(t); o.stop(t + dur + 0.02);
  },
  thud: function (mag) {
    var g = Math.min(0.5, mag / 900);
    if (g > 0.03) this.noise(0.09, g, 500 + mag * 0.6);
  },
  boom: function () {
    this.noise(0.5, 0.7, 900);
    this.tone(90, 0.45, 0.5, "sine", 35);
  },
  pop: function () { this.tone(700, 0.08, 0.2, "square", 180); },
  click: function () { this.tone(1200, 0.04, 0.08, "square"); },
  place: function () { this.tone(320, 0.07, 0.15, "triangle", 210); },
  win: function () {
    var self = this;
    [523, 659, 784, 1047].forEach(function (f, i) {
      setTimeout(function () { self.tone(f, 0.16, 0.18, "triangle"); }, i * 110);
    });
  }
};
