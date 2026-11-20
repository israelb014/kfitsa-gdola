'use strict';
// Images, drawing and sound. 72 pixels = 1 tile, as in Art.cs.

const PPU = 72;
const Art = {
  img: {}, tinted: {},
  names: [],
  load(names, onProgress) {
    this.names = names;
    let done = 0;
    return Promise.all(names.map(n => new Promise(res => {
      const im = new Image();
      im.onload = im.onerror = () => { done++; onProgress && onProgress(done / names.length); res(); };
      im.src = 'art/' + n + '.png';
      this.img[n] = im;
    })));
  },
  get(n) { return this.img[n]; },
  // A sprite multiplied by a colour, kept for reuse
  tint(n, color) {
    const key = n + '|' + color;
    let c = this.tinted[key];
    if (c) return c;
    const im = this.img[n];
    if (!im || !im.width) return im;
    c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
    const x = c.getContext('2d');
    x.drawImage(im, 0, 0);
    x.globalCompositeOperation = 'multiply'; x.fillStyle = color; x.fillRect(0, 0, c.width, c.height);
    x.globalCompositeOperation = 'destination-in'; x.drawImage(im, 0, 0);
    return this.tinted[key] = c;
  },
};

// The view: world units in, screen pixels out. y goes up in the world.
const View = {
  ctx: null, S: 48, W: 0, H: 0, left: 0, top: 0, halfW: 10, halfH: 7.5,
  setCam(camX, camY) { this.left = camX - this.halfW; this.top = camY + this.halfH; },
  sx(x) { return Math.round((x - this.left) * this.S); },
  sy(y) { return Math.round((this.top - y) * this.S); },
  // pivot: [px, py] as fractions of the picture, from its bottom left
  sprite(n, x, y, piv, o) {
    let im = Art.img[n];
    if (!im || !im.width) return;
    o = o || {};
    if (o.tint) im = Art.tint(n, o.tint);
    const sc = o.scale || 1, sxs = (o.sx || 1) * sc, sys = (o.sy || 1) * sc;
    const w = im.width / PPU * sxs, h = im.height / PPU * sys;
    const ctx = this.ctx;
    if (!o.rot && !o.flip && !o.flipY && o.alpha == null) {
      const x0 = this.sx(x - piv[0] * w), x1 = this.sx(x - piv[0] * w + w);
      const y0 = this.sy(y - piv[1] * h + h), y1 = this.sy(y - piv[1] * h);
      if (x1 < 0 || x0 > this.W || y1 < 0 || y0 > this.H) return;
      ctx.drawImage(im, x0, y0, x1 - x0, y1 - y0);
      return;
    }
    const px = (x - this.left) * this.S, py = (this.top - y) * this.S;
    if (px < -w * this.S * 2 || px > this.W + w * this.S * 2 || py < -h * this.S * 2 || py > this.H + h * this.S * 2) return;
    ctx.save();
    if (o.alpha != null) ctx.globalAlpha = Math.max(0, Math.min(1, o.alpha));
    ctx.translate(px, py);
    if (o.rot) ctx.rotate(-o.rot * Math.PI / 180);
    ctx.scale(o.flip ? -1 : 1, o.flipY ? -1 : 1);
    ctx.drawImage(im, -piv[0] * w * this.S, -(1 - piv[1]) * h * this.S, w * this.S, h * this.S);
    ctx.restore();
  },
  tile(n, c, r, o) { this.sprite(n, c, r, [0, 0], o); },
  center(n, x, y, o) { this.sprite(n, x, y, [.5, .5], o); },
  feet(n, x, y, o) { this.sprite(n, x, y, [.5, 0], o); },
  rect(x, y, w, h, color, alpha) {
    const ctx = this.ctx;
    ctx.globalAlpha = alpha == null ? 1 : alpha; ctx.fillStyle = color;
    const x0 = this.sx(x), x1 = this.sx(x + w), y0 = this.sy(y + h), y1 = this.sy(y);
    ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
    ctx.globalAlpha = 1;
  },
};

const Sound = {
  ac: null, buf: {}, music: null, musicName: null, musicVol: .7, sfxVol: .8, wind: null, windName: null, windGain: null, ducked: false,
  sfxNames: ['brick', 'bump', 'coin', 'disappear', 'freeze', 'gameover', 'gem', 'hurt', 'jump-high', 'jump', 'lose', 'magic', 'pop', 'power', 'select', 'shatter', 'shrink', 'spring', 'stomp', 'throw', 'win', 'wind_rise', 'wind_storm'],
  init() {
    if (this.ac) return;
    try { this.ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    for (const n of this.sfxNames)
      fetch('audio/' + n + '.mp3').then(r => r.arrayBuffer()).then(b => this.ac.decodeAudioData(b, d => this.buf[n] = d, () => {})).catch(() => {});
    this.music = new Audio(); this.music.loop = true; this.music.preload = 'auto';
    if (this.musicName) { const n = this.musicName; this.musicName = null; this.Music(n); }
  },
  resume() { if (this.ac && this.ac.state === 'suspended') this.ac.resume(); },
  Play(n, vol = 1, pitch = 1) {
    if (!this.ac || !this.buf[n] || this.sfxVol <= 0) return;
    const s = this.ac.createBufferSource(); s.buffer = this.buf[n]; s.playbackRate.value = pitch;
    const g = this.ac.createGain(); g.gain.value = vol * this.sfxVol;
    s.connect(g).connect(this.ac.destination); s.start();
  },
  Music(n) {
    if (!this.music) { this.musicName = n; return; }
    if (n === this.musicName) return;
    this.musicName = n;
    if (!n) { this.music.pause(); return; }
    this.music.src = 'audio/' + n + '.mp3';
    this.music.volume = this.musicVol * .6 * (this.ducked ? .35 : 1);
    this.music.currentTime = 0;
    const p = this.music.play(); if (p) p.catch(() => {});
  },
  Duck(on) { this.ducked = on; if (this.music) this.music.volume = this.musicVol * .6 * (on ? .35 : 1); },
  setVolumes(m, s) { this.musicVol = m; this.sfxVol = s; if (this.music) this.music.volume = m * .6 * (this.ducked ? .35 : 1); },
  Wind(n, vol, dt) {
    if (!this.ac) return;
    if (n && n !== this.windName && this.buf[n]) {
      this.WindStop();
      this.windName = n;
      const s = this.ac.createBufferSource(); s.buffer = this.buf[n]; s.loop = n === 'wind_storm';
      const g = this.ac.createGain(); g.gain.value = 0;
      s.connect(g).connect(this.ac.destination); s.start();
      this.wind = s; this.windGain = g;
    }
    if (this.windGain) {
      const v = this.windGain.gain.value;
      const goal = vol * this.sfxVol;
      this.windGain.gain.value = Math.abs(goal - v) < dt * 3 ? goal : v + Math.sign(goal - v) * dt * 3;
      if (!n && this.windGain.gain.value <= 0) this.WindStop();
    }
  },
  WindStop() { if (this.wind) { try { this.wind.stop(); } catch (e) {} } this.wind = null; this.windGain = null; this.windName = null; },
};
