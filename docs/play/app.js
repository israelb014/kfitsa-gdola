'use strict';
// Input, touch buttons, HUD, save, menus, map and the main loop (port of App.cs, AppMap.cs, GameInput.cs, Touch.cs, Save.cs).

const $ = s => document.querySelector(s);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };

// ---------------- input ----------------
const Input = {
  keys: {}, edges: {}, touch: false, tb: {}, tbEdge: {}, padPrev: {},
  empty: () => ({ x: 0, up: false, down: false, run: false, runPressed: false, throwPressed: false, jumpHeld: false, jumpPressed: false }),
  init() {
    addEventListener('keydown', e => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
      if (!this.keys[e.code]) this.edges[e.code] = true;
      this.keys[e.code] = true;
      Sound.init(); Sound.resume();
    });
    addEventListener('keyup', e => { this.keys[e.code] = false; });
    addEventListener('blur', () => { this.keys = {}; });
    addEventListener('touchstart', () => { if (!this.touch) { this.touch = true; document.body.classList.add('touch'); } Sound.init(); Sound.resume(); }, { passive: true });
    addEventListener('pointerdown', () => { Sound.init(); Sound.resume(); });
  },
  k(...codes) { return codes.some(c => this.keys[c]); },
  e(...codes) { let r = false; for (const c of codes) if (this.edges[c]) { r = true; this.edges[c] = false; } return r; },
  gp() {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (const p of pads) if (p && p.connected) return p;
    return null;
  },
  gpState() {
    const p = this.gp(), s = {};
    if (!p) return s;
    const b = i => p.buttons[i] && p.buttons[i].pressed;
    s.left = b(14) || p.axes[0] < -.5; s.right = b(15) || p.axes[0] > .5; s.up = b(12) || p.axes[1] < -.5; s.down = b(13) || p.axes[1] > .5;
    s.jump = b(0); s.run = b(2) || b(1); s.start = b(9); s.back = b(1);
    return s;
  },
  gpEdge(s, name) { const was = this.padPrev[name]; this.padPrev[name] = !!s[name]; return !!s[name] && !was; },
  read() {
    const p = this.empty(), t = this.tb, g = this.gpState();
    if (this.k('ArrowLeft', 'KeyA') || t.left || g.left) p.x -= 1;
    if (this.k('ArrowRight', 'KeyD') || t.right || g.right) p.x += 1;
    p.down = this.k('ArrowDown', 'KeyS') || !!t.down || !!g.down;
    p.up = this.k('ArrowUp', 'KeyW') || !!t.up || !!g.up;
    p.run = this.k('ShiftLeft', 'ShiftRight', 'KeyX') || !!t.run || !!g.run;
    p.runPressed = this.e('ShiftLeft', 'ShiftRight', 'KeyX') || this.te('run') || this.gpEdge(g, 'run');
    p.throwPressed = this.te('thr');
    p.jumpHeld = this.k('Space', 'KeyZ') || !!t.jump || !!g.jump;
    p.jumpPressed = this.e('Space', 'KeyZ') || this.te('jump') || this.gpEdge(g, 'jump');
    return p;
  },
  te(n) { const r = !!this.tbEdge[n]; this.tbEdge[n] = false; return r; },
  menu() {
    const g = this.gpState();
    return {
      dx: (this.e('ArrowRight', 'KeyD') || this.gpEdge(g, 'right') ? 1 : 0) - (this.e('ArrowLeft', 'KeyA') || this.gpEdge(g, 'left') ? 1 : 0),
      dy: (this.e('ArrowUp', 'KeyW') || this.gpEdge(g, 'up') ? 1 : 0) - (this.e('ArrowDown', 'KeyS') || this.gpEdge(g, 'down') ? 1 : 0),
      ok: this.e('Enter', 'Space', 'NumpadEnter') || this.gpEdge(g, 'jump'),
      back: this.e('Escape', 'Backspace') || this.gpEdge(g, 'back'),
    };
  },
  pausePressed() { const g = this.gpState(); return this.e('Escape', 'KeyP') || this.gpEdge(g, 'start'); },
  clearEdges() { this.edges = {}; this.tbEdge = {}; },
  buzz(ms) { if (this.touch && App.save && App.save.haptics && navigator.vibrate) try { navigator.vibrate(ms); } catch (e) {} },
};

// ---------------- icons (inline SVG) ----------------
const ICON = {
  left: '<svg viewBox="0 0 48 48"><path d="M30 10 16 24l14 14" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  right: '<svg viewBox="0 0 48 48"><path d="M18 10l14 14-14 14" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  up: '<svg viewBox="0 0 48 48"><path d="M10 30 24 16l14 14" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  down: '<svg viewBox="0 0 48 48"><path d="M10 18l14 14 14-14" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  jump: '<svg viewBox="0 0 48 48"><path d="M10 26 24 12l14 14M10 38l14-14 14 14" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  run: '<svg viewBox="0 0 48 48"><path d="M10 12l12 12-12 12M26 12l12 12-12 12" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  thr: '<svg viewBox="0 0 48 48"><path d="M24 6v8M12 18h24l-12 24z" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"/><path d="M17 24h14" stroke="currentColor" stroke-width="3.5" stroke-linecap="round"/></svg>',
  pause: '<svg viewBox="0 0 48 48"><rect x="13" y="11" width="7" height="26" rx="2.5" fill="currentColor"/><rect x="28" y="11" width="7" height="26" rx="2.5" fill="currentColor"/></svg>',
  play: '<svg viewBox="0 0 48 48"><path d="M16 10v28l22-14z" fill="currentColor"/></svg>',
  back: '<svg viewBox="0 0 48 48"><path d="M20 12l12 12-12 12" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  full: '<svg viewBox="0 0 48 48"><path d="M8 18V8h10M30 8h10v10M40 30v10H30M18 40H8V30" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  star: '<svg viewBox="0 0 24 24"><path d="M12 2.5l2.9 6 6.6.8-4.9 4.6 1.3 6.5L12 17.2 6.1 20.4l1.3-6.5L2.5 9.3l6.6-.8z" fill="currentColor"/></svg>',
};

// ---------------- touch buttons ----------------
const TouchUi = {
  btn: {}, vis: { door: false, climb: false, thr: false }, active: false,
  init() {
    const root = $('#touch');
    for (const [n, side] of [['left', 'L'], ['right', 'L'], ['down', 'L'], ['up', 'L'], ['jump', 'R'], ['run', 'R'], ['thr', 'R']]) {
      const b = el('div', 'tbtn tb-' + n, ICON[n === 'down' ? 'down' : n]);
      b.dataset.side = side; root.appendChild(b); this.btn[n] = b;
      if (n === 'down' || n === 'up' || n === 'thr') b.classList.add('hidden');
    }
    const pause = el('button', 'pausebtn', ICON.pause);
    pause.addEventListener('pointerdown', e => { e.stopPropagation(); App.Pause(); });
    root.appendChild(pause);
    const touches = new Map();
    const update = () => {
      const pressed = {};
      const W = innerWidth;
      for (const [, p] of touches) {
        const side = p.x < W / 2 ? 'L' : 'R';
        let best = null, bd = 1e9;
        const cand = [];
        for (const [n, b] of Object.entries(this.btn)) {
          if (b.dataset.side !== side || b.classList.contains('hidden')) continue;
          const r = b.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
          const d = Math.hypot(p.x - cx, p.y - cy);
          cand.push({ n, d, cx, cy, r: r.width / 2 });
          if (d < bd) { bd = d; best = n; }
        }
        if (!best || bd > 260) continue;
        pressed[best] = true;
        // between jump and run one finger presses both
        const j = cand.find(c => c.n === 'jump'), r = cand.find(c => c.n === 'run');
        if (j && r && (best === 'jump' || best === 'run')) {
          const mx = (j.cx + r.cx) / 2, my = (j.cy + r.cy) / 2;
          if (Math.hypot(p.x - mx, p.y - my) < Math.hypot(j.cx - r.cx, j.cy - r.cy) * .22) { pressed.jump = true; pressed.run = true; }
        }
      }
      for (const n of Object.keys(this.btn)) {
        const was = !!Input.tb[n];
        if (pressed[n] && !was) Input.tbEdge[n] = true;
        Input.tb[n] = !!pressed[n];
        this.btn[n].classList.toggle('on', !!pressed[n]);
      }
    };
    const layer = $('#touchlayer');
    const down = e => { e.preventDefault(); for (const t of e.changedTouches) touches.set(t.identifier, { x: t.clientX, y: t.clientY }); update(); };
    const up = e => { e.preventDefault(); for (const t of e.changedTouches) touches.delete(t.identifier); update(); };
    layer.addEventListener('touchstart', down, { passive: false });
    layer.addEventListener('touchmove', down, { passive: false });
    layer.addEventListener('touchend', up, { passive: false });
    layer.addEventListener('touchcancel', up, { passive: false });
    this.reset = () => { touches.clear(); update(); };
  },
  show(v) {
    if (v.door !== this.vis.door) this.btn.down.classList.toggle('hidden', !v.door);
    if (v.climb !== this.vis.climb) this.btn.up.classList.toggle('hidden', !v.climb);
    if (v.thr !== this.vis.thr) this.btn.thr.classList.toggle('hidden', !v.thr);
    this.vis = Object.assign({}, v);
  },
  setActive(on) { this.active = on; document.body.classList.toggle('playing', on); if (!on && this.reset) this.reset(); },
};

// ---------------- HUD ----------------
const Hud = {
  last: {},
  init() {
    const h = $('#hud');
    h.innerHTML = `
      <div class="hud-top">
        <div class="hud-right">
          <div class="hud-score" id="h-score"></div>
          <div class="hud-clock" id="h-clock"></div>
        </div>
        <div class="hud-chip"><img src="art/ui_coin.png" alt=""><span id="h-coins"></span></div>
        <div class="hud-chip"><img src="art/ui_heart.png" alt=""><span id="h-lives"></span></div>
        <div class="hud-stars" id="h-stars"></div>
        <div class="hud-spacer"></div>
        <div class="hud-power" id="h-power"></div>
      </div>
      <div class="hud-timer" id="h-timer"></div>
      <div class="hud-storm hidden" id="h-storm"><svg viewBox="0 0 60 60"><circle cx="30" cy="30" r="25" class="ring-bg"/><circle cx="30" cy="30" r="25" class="ring" id="h-ring"/></svg><img src="art/storm_icon.png" alt=""><div class="storm-arrow" id="h-arrow"><img src="art/storm_arrow.png" alt=""></div></div>
      <div class="hud-boss hidden" id="h-boss"><div class="boss-name" id="h-bossname"></div><div class="boss-bar"><div class="boss-fill" id="h-bossfill"></div></div></div>
      <div class="hud-bosstitle" id="h-bosstitle"><div class="bt-name" id="h-btname"></div><div class="bt-sub" id="h-btsub"></div></div>
      <div class="hud-banner" id="h-banner"></div>
      <div class="hud-hint" id="h-hint"></div>
      <div class="fade" id="h-fade"></div>`;
    const forms = ['hero_s_stand', 'hero_b_stand', 'sevivon', 'sevivon_frost'];
    const pw = $('#h-power');
    forms.forEach((f, i) => { const im = el('img'); im.src = 'art/' + f + '.png'; im.dataset.i = i; pw.appendChild(im); });
    const sh = el('img', 'shield'); sh.src = 'art/bubble.png'; sh.id = 'h-shield'; pw.appendChild(sh);
    this.hintT = 0;
  },
  set(id, v) { if (this.last[id] !== v) { this.last[id] = v; $('#' + id).textContent = v; } },
  Show(on) { $('#hud').classList.toggle('hidden', !on); if (!on) { this.Banner(''); this.Fade(0); this.Hint(0, ''); this.BossTitle(null, null, 0); this.StormShow(0, 0, 0, false); } },
  Stats(score, coins, lives) { this.set('h-score', 'ניקוד ' + String(score).padStart(6, '0')); this.set('h-coins', '×' + coins); this.set('h-lives', '×' + lives); },
  Clock(s) { this.set('h-clock', s < 0 ? '' : 'זמן ' + timeText(s)); },
  Stars(bits, count) {
    const k = bits + '/' + count;
    if (this.last.stars === k) return; this.last.stars = k;
    $('#h-stars').innerHTML = Array.from({ length: count }, (_, i) => `<img src="art/${(bits >> i & 1) ? 'ui_star' : 'ui_star_empty'}.png" alt="">`).join('');
  },
  Power(p) { document.querySelectorAll('#h-power img[data-i]').forEach(im => im.classList.toggle('on', +im.dataset.i === p)); },
  Shield(on) { if (this.last.shield !== on) { this.last.shield = on; $('#h-shield').classList.toggle('on', on); } },
  Timer(s) { this.set('h-timer', s < 0 ? '' : String(Math.ceil(s))); },
  Banner(s) { $('#h-banner').textContent = s; $('#h-banner').classList.toggle('on', !!s); },
  Hint(sec, text) { this.hintT = sec; this.set('h-hint', sec > 0 ? text : ''); },
  tick(dt) { if (this.hintT > 0) { this.hintT -= dt; if (this.hintT <= 0) this.set('h-hint', ''); } },
  Fade(a) { $('#h-fade').style.opacity = a; },
  BossBar(f, name) {
    $('#h-boss').classList.toggle('hidden', f < 0);
    if (f >= 0) { $('#h-bossname').textContent = name || ''; $('#h-bossfill').style.width = (f * 100) + '%'; }
  },
  BossTitle(name, sub, alpha) {
    const b = $('#h-bosstitle');
    b.style.opacity = alpha;
    if (name) { $('#h-btname').textContent = name; $('#h-btsub').textContent = sub || ''; }
  },
  StormShow(w, left, side, safe) {
    const k = w + '|' + Math.round(left * 40) + '|' + Math.sign(side) + '|' + safe;
    if (this.last.storm === k) return; this.last.storm = k;
    const s = $('#h-storm');
    s.classList.toggle('hidden', w === 0);
    s.classList.toggle('warn', w === 1); s.classList.toggle('blow', w === 2); s.classList.toggle('safe', !!safe);
    $('#h-ring').style.strokeDashoffset = (157 * (1 - left)).toFixed(1);
    $('#h-arrow').style.transform = side < 0 ? 'scaleX(-1)' : '';
  },
};

// ---------------- save ----------------
const KEY = 'kfitsa-gdola-web-1';
function loadSave() {
  const fresh = { unlocked: 0, best: [], stars: [], found: [], bestTime: [], scores: [], music: .7, sfx: .8, difficulty: 0, helper: true, haptics: true };
  let s = fresh;
  try { const t = localStorage.getItem(KEY); if (t) s = Object.assign(fresh, JSON.parse(t)); } catch (e) {}
  s.write = function () { try { const c = Object.assign({}, this); delete c.write; delete c.addScore; localStorage.setItem(KEY, JSON.stringify(c)); } catch (e) {} };
  s.addScore = function (score, reached) {
    if (score <= 0) return -1;
    const d = new Date();
    this.scores.push({ score, reached, date: d.getDate() + '/' + (d.getMonth() + 1) + '/' + d.getFullYear() });
    this.scores.sort((a, b) => b.score - a.score);
    this.scores = this.scores.slice(0, 8);
    this.write();
    return this.scores.findIndex(r => r.score === score && r.reached === reached);
  };
  return s;
}

// ---------------- the app ----------------
const App = {
  screen: 'loading', save: null, run: null, menu: null, mapCursor: 0, mapFrom: -1,
  get Easy() { return this.save.difficulty === 1; },
  NewRun() { this.run = { score: 0, coins: 0, lives: this.Easy ? 6 : 3, power: 0, secrets: 0, shield: false }; },

  // ---- menus ----
  Menu(title, items, back, extra, opts) {
    opts = opts || {};
    const s = $('#screen');
    s.innerHTML = ''; s.className = 'screen on' + (opts.cls ? ' ' + opts.cls : '');
    const card = el('div', 'card');
    if (opts.hero) { const im = el('img', 'hero-pic'); im.src = 'art/' + opts.hero + '.png'; card.appendChild(im); }
    if (title) card.appendChild(el('h1', '', title));
    if (extra) for (const line of extra) card.appendChild(typeof line === 'string' ? el('p', '', line) : line);
    const list = el('div', 'menu');
    const btns = items.map((it, i) => {
      const b = el('button', 'mi' + (it.cls ? ' ' + it.cls : '') + (it.label === 'חזרה' ? ' back' : ''), it.html || it.label);
      b.addEventListener('click', () => { Sound.init(); Sound.resume(); Sound.Play('select'); it.act(); });
      b.addEventListener('pointerenter', () => this.focus(i));
      list.appendChild(b);
      return b;
    });
    card.appendChild(list);
    s.appendChild(card);
    this.menu = { btns, i: 0, back, items };
    this.focus(0);
  },
  focus(i) { const m = this.menu; if (!m || !m.btns.length) return; m.i = (i + m.btns.length) % m.btns.length; m.btns.forEach((b, k) => b.classList.toggle('focus', k === m.i)); },
  menuTick() {
    const m = this.menu; if (!m) return;
    const k = Input.menu();
    if (k.dy) this.focus(m.i - k.dy);
    if (k.dx && m.items[m.i] && m.items[m.i].side) { m.items[m.i].side(k.dx); }
    if (k.ok && m.btns[m.i]) m.btns[m.i].click();
    if (k.back && m.back) { Sound.Play('select'); m.back(); }
  },
  clear() { $('#screen').className = 'screen'; $('#screen').innerHTML = ''; this.menu = null; },

  Title() {
    this.screen = 'title'; Hud.Show(false); TouchUi.setActive(false); this.game.Unload();
    Sound.Music('m_title');
    const items = [];
    if (this.save.unlocked > 0) items.push({ label: 'המשך משחק', act: () => { this.NewRun(); this.Map(); } });
    items.push({ label: 'משחק חדש', act: () => this.Difficulty(this.save.unlocked > 0) });
    items.push({ label: 'שיאים', act: () => this.Scores(() => this.Title()) });
    items.push({ label: 'הגדרות', act: () => this.Settings(() => this.Title()) });
    items.push({ label: 'קרדיטים', act: () => this.Credits() });
    this.Menu(null, items, null, null, { cls: 'title' });
    // v2.10: the logo drawn in code, and the hero on the grassy ledge of the painted landscape
    const s = $('#screen');
    s.appendChild(el('h1', 'logo', 'קפיצה גדולה'));
    const hero = el('div', 'title-hero', '<img src="art/hero_b_cheer1.png" alt=""><div class="hero-name">' + HERO_NAME + '</div>');
    s.appendChild(hero);
    this.placeTitleHero();
  },
  // The ledge sits at (215, 640) of the 1344x756 picture, which covers the screen
  placeTitleHero() {
    const h = document.querySelector('.title-hero'); if (!h) return;
    const k = Math.max(innerWidth / 1344, innerHeight / 756), x0 = (innerWidth - 1344 * k) / 2, y0 = (innerHeight - 756 * k) / 2;
    h.style.left = Math.max(x0 + 215 * k, innerHeight * .16) + 'px'; h.style.top = (y0 + 646 * k) + 'px';
  },
  Difficulty(wipe) {
    const start = lvl => {
      this.save.difficulty = lvl;
      if (wipe) { this.save.unlocked = 0; this.save.best = []; this.save.stars = []; this.save.found = []; this.save.bestTime = []; this.mapCursor = 0; }
      this.save.write(); this.NewRun(); this.Intro();
    };
    this.Menu('בחרו קושי', [{ label: 'רגיל', act: () => start(0) }, { label: 'קל', act: () => start(1) }, { label: 'חזרה', act: () => this.Title() }], () => this.Title(),
      ['רגיל: 3 חיים והאתגר המלא', 'קל: 6 חיים, פחות אויבים ואיטיים יותר, ועוד דגלי ביקורת', wipe ? 'שימו לב: משחק חדש מוחק את ההתקדמות' : 'אפשר לשנות בכל רגע בהגדרות']);
  },
  Intro() {
    this.Menu(HERO_NAME, [{ label: 'יוצאים לדרך', act: () => { this.mapCursor = 0; this.Map(); } }], () => this.Map(),
      ['הכירו את ' + HERO_NAME + '!', 'קפיצה אחר קפיצה, עד ענק הכפור'], { hero: 'hero_b_cheer1' });
  },
  Scores(back) {
    const rows = this.save.scores;
    const t = el('div', 'scores', rows.length ? rows.map((r, i) => `<div class="row"><b>${i + 1}</b><span>${r.score}</span><span>${r.reached}</span><span class="d">${r.date}</span></div>`).join('') : '<p>עוד אין שיאים</p>');
    this.Menu('שיאים', [{ label: 'חזרה', act: back }], back, [t]);
  },
  Credits() {
    const back = () => this.Title();
    this.Menu('קרדיטים', [{ label: 'חזרה', act: back }], back,
      ['גרפיקה: Kenney (CC0)', 'מוזיקה: Juhani Junkala ואחרים מ-OpenGameArt (CC0)', 'גופן: Rubik (OFL)', 'גרסת דפדפן של קפיצה גדולה']);
  },
  Settings(back) {
    const s = this.save;
    const pct = v => Math.round(v * 100) + '%';
    const build = () => {
      const items = [
        { html: `מוזיקה <b>${pct(s.music)}</b>`, act: () => step('music', .1), side: d => step('music', d * .1) },
        { html: `צלילים <b>${pct(s.sfx)}</b>`, act: () => step('sfx', .1), side: d => step('sfx', d * .1) },
        { html: `קושי <b>${s.difficulty ? 'קל' : 'רגיל'}</b>`, act: () => { s.difficulty = 1 - s.difficulty; s.write(); re(); } },
        { html: `קופסת עזרה <b>${s.helper ? 'פועלת' : 'כבויה'}</b>`, act: () => { s.helper = !s.helper; s.write(); re(); } },
        { html: `מסך מלא`, act: () => toggleFull() },
        { label: 'חזרה', act: back },
      ];
      return items;
    };
    const step = (k, d) => {
      let v = Math.round((s[k] + d) * 10) / 10;
      if (v > 1.001) v = 0; if (v < 0) v = 1;
      s[k] = v; s.write(); Sound.setVolumes(s.music, s.sfx); re();
    };
    const re = () => { const i = this.menu ? this.menu.i : 0; this.Menu('הגדרות', build(), back, null); this.focus(i); };
    re(); this.focus(0);
  },
  Pause() {
    if (this.screen !== 'playing') return;
    this.screen = 'paused'; this.game.paused = true; Sound.Duck(true); TouchUi.setActive(false);
    const resume = () => { this.clear(); this.screen = 'playing'; this.game.paused = false; Sound.Duck(false); TouchUi.setActive(true); Input.clearEdges(); };
    this.Menu('הפסקה', [
      { label: 'המשך', act: resume },
      { label: 'הגדרות', act: () => this.Settings(() => { this.screen = 'playing'; this.Pause.call(this); }) },
      { label: 'חזרה למפה', act: () => { Sound.Duck(false); this.game.Unload(); Hud.Show(false); this.run.power = 0; this.run.shield = false; this.Map(); } },
    ], resume, null, { cls: 'dim' });
  },
  Enter(level) {
    this.clear(); Hud.Show(true); this.screen = 'playing'; TouchUi.setActive(true); Input.clearEdges();
    this.game.StartLevel(level, false);
  },
  LevelDone() {
    const g = this.game, i = g.levelIndex, s = this.save;
    s.best[i] = Math.max(s.best[i] || 0, Math.max(1, this.run.score));
    g.Unload(); Hud.Show(false); TouchUi.setActive(false);
    if (LEVELS[i].after != null) { s.write(); this.mapCursor = i; this.mapFrom = -1; this.Map(); return; }
    const bonus = LEVELS.findIndex(d => d.after === i);
    const first = (s.unlocked <= i);
    s.unlocked = Math.max(s.unlocked, Math.min(i + 1, STORY - 1));
    s.write();
    if (i === STORY - 1) { this.Ending(); return; }
    this.mapCursor = Math.min(i + 1, STORY - 1);
    this.mapFrom = i;
    this.mapNote = first && bonus >= 0 ? 'נפתח שלב בונוס: ' + LEVELS[bonus].name + '!  הוא מחכה ליד השלב במפה' : '';
    if (LEVELS[i].boss) { this.WorldCleared(i); return; }
    this.Map();
  },
  WorldCleared(b) {
    this.screen = 'menu'; Sound.Music('m_ending');
    this.Menu(LEVELS[b].name + ' הובס!', [{ label: 'ממשיכים במסע', act: () => this.Map() }], () => this.Map(),
      ['הדרך לעולם ' + (LEVELS[b].world + 1) + ' נפתחה', 'ניקוד: ' + this.run.score], { hero: 'hero_b_cheer2' });
  },
  Ending() {
    this.screen = 'menu'; Sound.Music('m_ending');
    const rank = this.save.addScore(this.run.score, 'המשחק הושלם');
    const lines = [LEVELS[STORY - 1].name + ' הובס והדרך הביתה פתוחה', `ניקוד סופי: ${this.run.score}    סודות שנמצאו: ${this.run.secrets}`];
    if (rank >= 0) lines.push(`מקום ${rank + 1} בטבלת השיאים!`);
    this.Menu('ניצחת!', [{ label: 'לשיאים', act: () => this.Scores(() => this.Title()) }], () => this.Title(), lines, { hero: 'hero_b_cheer1' });
    this.NewRun();
  },
  GameOver() {
    this.game.Unload(); Hud.Show(false); TouchUi.setActive(false); this.screen = 'menu';
    Sound.Music(null); Sound.Play('gameover');
    const rank = this.save.addScore(this.run.score, 'עד שלב ' + levelCode(LEVELS[this.mapCursor]));
    const lines = ['ניקוד: ' + this.run.score];
    if (rank >= 0) lines.push(`מקום ${rank + 1} בטבלת השיאים!`);
    const back = () => { this.NewRun(); this.Map(); };
    this.Menu('המשחק נגמר', [{ label: 'חזרה למפה', act: back }], back, lines, { cls: 'dim' });
  },

  // ---- the map ----
  stops() {
    // story stops along a wave in a 16:9 box, bonus stops above their parent
    const pts = [];
    for (let i = 0; i < STORY; i++) {
      const k = i / (STORY - 1);
      pts.push({ i, x: .07 + k * .86, y: .64 + Math.sin(k * Math.PI * 2.2) * .1 });
    }
    for (let i = STORY; i < LEVELS.length; i++) { const p = pts[LEVELS[i].after]; pts.push({ i, x: p.x, y: p.y - .27, bonus: true }); }
    return pts;
  },
  bonusOpen(i) { return LEVELS[i].after != null && (this.save.best[LEVELS[i].after] || 0) > 0; },
  open(i) { return LEVELS[i].after != null ? this.bonusOpen(i) : i <= this.save.unlocked; },
  Map() {
    this.screen = 'map'; Hud.Show(false); TouchUi.setActive(false);
    if (!this.run) this.NewRun();
    this.mapCursor = Math.min(this.mapCursor, LEVELS.length - 1);
    if (!this.open(this.mapCursor)) this.mapCursor = this.save.unlocked;
    Sound.Music('m_map');
    this.walk = this.mapFrom >= 0 ? { from: this.mapFrom, to: this.mapCursor, t: 0 } : null;
    this.mapFrom = -1;
    const s = $('#screen');
    s.className = 'screen on map'; s.innerHTML = '';
    const top = el('div', 'map-top');
    const back = el('button', 'iconbtn', ICON.back); back.title = 'חזרה'; back.onclick = () => { Sound.Play('select'); this.Title(); };
    top.appendChild(back);
    top.appendChild(el('h2', '', 'מפת המסע'));
    const info = el('div', 'map-info'); info.id = 'map-info'; top.appendChild(info);
    s.appendChild(top);
    const bottom = el('div', 'map-bottom');
    const play = el('button', 'playbtn', ICON.play + '<span>שחק</span>'); play.onclick = () => { Sound.init(); Sound.Play('select'); this.mapPlay(); };
    bottom.appendChild(el('div', 'map-hint', Input.touch ? 'הקישו על שלב כדי לבחור' : 'בוחרים בחצים  ·  משחקים ב-Enter'));
    bottom.appendChild(play);
    s.appendChild(bottom);
    if (this.mapNote) { const n = el('div', 'map-note', this.mapNote); s.appendChild(n); setTimeout(() => n.remove(), 6000); this.mapNote = ''; }
    this.menu = null;
    this.mapInfo();
  },
  mapInfo() {
    const i = this.mapCursor, d = LEVELS[i], s = this.save;
    const t = s.bestTime[i] ? '  ·  שיא ' + timeText(s.bestTime[i] / 10) : '';
    $('#map-info').innerHTML = `<b>שלב ${levelCode(d)}</b> ${d.name}<span class="sub">${t}</span>`;
  },
  mapPlay() { if (this.walk) return; if (this.open(this.mapCursor)) this.Enter(this.mapCursor); },
  mapMove(to) {
    if (to < 0 || to >= LEVELS.length || !this.open(to) || this.walk) return;
    if (to === this.mapCursor) return;
    this.walk = { from: this.mapCursor, to, t: 0 }; this.mapCursor = to; Sound.Play('select'); this.mapInfo();
  },
  mapTick(dt) {
    const k = Input.menu();
    const c = this.mapCursor, d = LEVELS[c];
    if (k.back) { this.Title(); return; }
    if (k.ok) { this.mapPlay(); return; }
    if (d.after != null) { if (k.dy < 0) this.mapMove(d.after); else if (k.dx) this.mapMove(d.after + k.dx); }
    else {
      if (k.dx) this.mapMove(c + k.dx);
      if (k.dy > 0) { const b = LEVELS.findIndex(q => q.after === c); if (b >= 0) this.mapMove(b); }
    }
    this.drawMap(dt);
  },
  mapRect() {
    const W = View.W, H = View.H;
    let w = W * .94, h = w * 9 / 16;
    if (h > H * .78) { h = H * .78; w = h * 16 / 9; }
    return { x: (W - w) / 2, y: H * .5 - h / 2 + H * .04, w, h };
  },
  mapClick(px, py) {
    if (this.screen !== 'map') return;
    const R = this.mapRect(), dpr = View.dpr;
    px *= dpr; py *= dpr;
    let best = -1, bd = 1e9;
    for (const p of this.stops()) {
      const x = R.x + p.x * R.w, y = R.y + p.y * R.h, d = Math.hypot(px - x, py - y);
      if (d < bd) { bd = d; best = p.i; }
    }
    if (best < 0 || bd > Math.max(R.w * .05, 34 * dpr)) return;
    if (best === this.mapCursor && !this.walk) this.mapPlay(); else this.mapMove(best);
  },
  // v2.10: the map's look. Same stops, path and logic; each world stands on its own painted sky, blending into the next.
  mapPatches(P, pos, W, H) {
    const key = W + 'x' + H;
    if (this._patches && this._patches.key === key) return this._patches.cv;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const c = cv.getContext('2d');
    const story = P.filter(p => !p.bonus), worlds = [...new Set(story.map(p => LEVELS[p.i].world))], B = W * .07;
    worlds.forEach((w, k) => {
      const st = story.filter(p => LEVELS[p.i].world === w), first = pos(st[0])[0], last = pos(st[st.length - 1])[0];
      const prev = k > 0 ? story.filter(p => LEVELS[p.i].world === worlds[k - 1]).slice(-1)[0] : null;
      const next = k < worlds.length - 1 ? story.find(p => LEVELS[p.i].world === worlds[k + 1]) : null;
      const x0 = prev ? (pos(prev)[0] + first) / 2 - B / 2 : 0, x1 = next ? (last + pos(next)[0]) / 2 + B / 2 : W;
      const im = Art.get('bg_' + LEVELS[st[0].i].sky); if (!im || !im.width) return;
      const bw = Math.ceil(x1 - x0), sc = Math.max(bw / im.width, H / im.height), sw = bw / sc, sh = H / sc;
      const t = document.createElement('canvas'); t.width = bw; t.height = H;
      const tc = t.getContext('2d');
      tc.drawImage(im, (im.width - sw) / 2, (im.height - sh) / 2, sw, sh, 0, 0, bw, H);
      if (prev) {
        tc.globalCompositeOperation = 'destination-in';
        const g = tc.createLinearGradient(0, 0, B, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,1)');
        tc.fillStyle = g; tc.fillRect(0, 0, bw, H);
      }
      c.drawImage(t, x0, 0);
    });
    this._patches = { key, cv };
    return cv;
  },
  drawMap(dt) {
    const ctx = View.ctx, W = View.W, H = View.H, R = this.mapRect(), s = this.save, now = performance.now() / 1000;
    const P = this.stops(), pos = p => [R.x + p.x * R.w, R.y + p.y * R.h];
    const u = Math.max(R.w / 100, 8.5 * View.dpr);
    ctx.drawImage(this.mapPatches(P, pos, W, H), 0, 0);
    const img = n => Art.get(n), draw = (n, x, y, w, h, a) => { const im = img(n); if (!im || !im.width) return; if (a != null) ctx.globalAlpha = a; ctx.drawImage(im, x - w / 2, y - h / 2, w, h); ctx.globalAlpha = 1; };
    // the path: stepping stones along the same curve, lit as far as it is open
    const story = P.filter(p => !p.bonus), step = u * 2.7;
    for (let k = 1; k < story.length; k++) {
      const [ax, ay] = pos(story[k - 1]), [bx, by] = pos(story[k]), cx = ax + (bx - ax) * .5, cy = ay;
      let len = 0, px = ax, py = ay; const pts = [];
      for (let q = 1; q <= 40; q++) { const t = q / 40, x = (1 - t) * (1 - t) * ax + 2 * (1 - t) * t * cx + t * t * bx, y = (1 - t) * (1 - t) * ay + 2 * (1 - t) * t * cy + t * t * by; len += Math.hypot(x - px, y - py); px = x; py = y; pts.push([x, y, len]); }
      const lit = k <= s.unlocked;
      for (let d = step; d < len - step * .6; d += step) {
        if (d < u * 3.4 || d > len - u * 3.4) continue;      // room around each stop
        const p = pts.find(q => q[2] >= d);
        draw('ui_path_dot', p[0], p[1] + u * .6, u * 2.5, u * 1.75, lit ? 1 : .45);
      }
    }
    for (const p of P.filter(p => p.bonus)) {
      if (!this.bonusOpen(p.i)) continue;
      const [x, y] = pos(p), [px, py] = pos(P[LEVELS[p.i].after]);
      for (let k = 1; k <= 3; k++) draw('ui_path_dot', px + (x - px) * k / 4, py + (y - py) * k / 4, u * 2, u * 1.4, .95);
    }
    // the stops: painted stones; a ring around the chosen one, a flag on the finished ones, stars under each
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    for (const p of P) {
      const d = LEVELS[p.i], open = this.open(p.i);
      if (p.bonus && !open) continue;
      const [x, y] = pos(p);
      const w = u * (d.boss ? 8.4 : p.bonus ? 5.6 : 7.4), h = w * 175 / 210;
      if (p.i === this.mapCursor) { const beat = Math.sin(now * 4), rs = w * 1.22 * (1 + .06 * beat); draw('ui_select_ring', x, y + h * .02, rs, rs, .75 + .25 * beat); }
      draw(!open ? 'ui_node_locked' : d.boss ? 'ui_node_boss' : 'ui_node', x, y + h * .12, w, h);
      if (p.bonus) draw('block_strong_coin', x, y - h * .12, w * .34, w * .34);
      if (open && (s.best[p.i] || 0) > 0 && !d.boss && !p.bonus) draw('ui_flag', x - w * .36, y - h * .3, u * 2.6, u * 2.8);
      const label = p.bonus ? 'בונוס' : d.boss ? 'בוס' : d.world + '-' + d.stage, fs = u * (p.bonus ? 1.7 : 2.1);
      ctx.font = `900 ${fs}px Rubik, sans-serif`; ctx.lineWidth = fs * .22; ctx.strokeStyle = '#0d1630'; ctx.fillStyle = '#fff';
      ctx.strokeText(label, x, y + h * .62); ctx.fillText(label, x, y + h * .62);
      if (open) {
        const got = s.stars[p.i] || 0, ss = u * (p.bonus ? 1.7 : 2.1);
        for (let k = 0; k < 3; k++) draw((got >> k & 1) ? 'ui_star' : 'ui_star_empty', x + (k - 1) * ss * 1.05, y + h * .62 + fs * .6 + ss * .55 + (k === 1 ? ss * .12 : 0), ss, ss);
      }
    }
    // the hero, walking to the stop
    let hx, hy, flip = false, walking = false;
    if (this.walk) {
      this.walk.t += dt * 1.6;
      const a = pos(P[this.walk.from]), b = pos(P[this.walk.to]), k = Math.min(1, this.walk.t);
      hx = a[0] + (b[0] - a[0]) * k; hy = a[1] + (b[1] - a[1]) * k - Math.sin(k * Math.PI) * u * 2;
      flip = b[0] < a[0]; walking = true;
      if (this.walk.t >= 1) this.walk = null;
    } else [hx, hy] = pos(P[this.mapCursor]);
    const pose = walking ? (Math.floor(performance.now() / 140) % 2 ? 'walk1' : 'walk2') : 'stand';
    const form = this.run && this.run.power ? 'b' : 's';
    const im = Art.get(`hero_${form}_${pose}`);
    if (im && im.width) {
      const hh = u * (form === 'b' ? 7 : 5.2), ww = hh * im.width / im.height;
      ctx.save(); ctx.translate(hx, hy - u * 1.2); if (flip) ctx.scale(-1, 1);
      ctx.drawImage(im, -ww / 2, -hh, ww, hh); ctx.restore();
    }
  },

  // ---- loop ----
  async start() {
    this.save = loadSave();
    Sound.setVolumes(this.save.music, this.save.sfx);
    Input.init(); TouchUi.init(); Hud.init();
    this.hud = Hud; this.touchUi = TouchUi;
    this.game = new Game(this);
    const cv = $('#cv');
    View.ctx = cv.getContext('2d');
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      View.dpr = dpr;
      cv.width = Math.round(innerWidth * dpr); cv.height = Math.round(innerHeight * dpr);
      View.W = cv.width; View.H = cv.height; View.S = View.H / 15; View.halfW = View.W / View.S / 2;
      View.ctx.imageSmoothingEnabled = true;
      if (this.game.grid) this.game.SetCamBounds();
    };
    addEventListener('resize', () => { resize(); this.placeTitleHero(); }); resize();
    cv.addEventListener('click', e => this.mapClick(e.clientX, e.clientY));
    document.addEventListener('visibilitychange', () => { if (document.hidden) { this.Pause(); if (Sound.music) Sound.music.pause(); } else if (Sound.music && Sound.musicName) Sound.music.play().catch(() => {}); });
    const bar = $('#loadbar');
    const names = await (await fetch('art/list.json')).json();
    const files = ['w1l1', 'w1l2', 'w1l3', 'w2l1', 'w2l2', 'w2l3', 'boss', 'w3l1', 'w3l2', 'w3l3', 'boss2', 'b1', 'b2', 'b3'];
    const texts = await Promise.all(files.map(f => fetch('levels/' + f + '.txt').then(r => r.text())));
    files.forEach((f, i) => this.game.levelTexts[f] = texts[i]);
    await Art.load(names, p => bar.style.width = (p * 100) + '%');
    try { await document.fonts.load('800 40px Rubik'); } catch (e) {}
    $('#loading').classList.add('done');
    const go = el('button', 'startbtn', ICON.play + '<span>לחצו כדי להתחיל</span>');
    $('#loading').appendChild(go);
    const begin = () => { Sound.init(); Sound.resume(); $('#loading').remove(); removeEventListener('keydown', key); this.Title(); };
    const key = e => { if (e.code === 'Enter' || e.code === 'Space') begin(); };
    go.onclick = begin; addEventListener('keydown', key);
    this.screen = 'press';
    let last = performance.now();
    const frame = now => {
      const dt = Math.min(.1, (now - last) / 1000); last = now;
      Hud.tick(dt);
      if (this.screen === 'playing') {
        if (Input.pausePressed()) this.Pause();
        else this.game.Update(dt);
      } else if (this.screen === 'map') this.mapTick(dt);
      else {
        if (this.screen === 'paused' && this.game.grid) { /* keep the last frame */ }
        else this.drawBackdrop();
        this.menuTick();
      }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  },
  // v2.10: the painted title landscape behind every menu, covering the screen; dimmed a little except on the title screen
  drawBackdrop() {
    const ctx = View.ctx, W = View.W, H = View.H;
    const bg = Art.get('title_bg');
    if (!bg || !bg.width) { ctx.fillStyle = '#7ec8f0'; ctx.fillRect(0, 0, W, H); return; }
    const k = Math.max(W / bg.width, H / bg.height);
    ctx.drawImage(bg, (W - bg.width * k) / 2, (H - bg.height * k) / 2, bg.width * k, bg.height * k);
    if (this.screen === 'title') return;
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(8,16,40,.12)'); g.addColorStop(1, 'rgba(8,16,40,.42)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  },
};

function toggleFull() {
  try {
    if (!document.fullscreenElement) (document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen).call(document.documentElement);
    else document.exitFullscreen();
  } catch (e) {}
}

addEventListener('load', () => App.start());
