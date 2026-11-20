'use strict';
// Port of Tune.cs, Grid.cs, Body.cs, Player.cs, World.cs, Actors.cs. Units: tiles and seconds. Row 0 is the bottom.

const M = {
  clamp: (v, a, b) => v < a ? a : v > b ? b : v,
  clamp01: v => v < 0 ? 0 : v > 1 ? 1 : v,
  lerp: (a, b, t) => a + (b - a) * M.clamp01(t),
  inv: (a, b, v) => a === b ? 0 : M.clamp01((v - a) / (b - a)),
  toward: (c, t, d) => Math.abs(t - c) <= d ? t : c + Math.sign(t - c) * d,
  rep: (t, l) => t - Math.floor(t / l) * l,
  fl: Math.floor,
  sign: v => v > 0 ? 1 : v < 0 ? -1 : 0,
};

const Tune = {
  SimHz: 120,
  WalkSpeed: 5.9, RunSpeed: 9.6, WalkAccel: 9, RunAccel: 13, Friction: 12, SkidDecel: 26, AirAccel: 10, AirReverse: 16,
  JumpSpeed: 16.2, RunJumpSpeed: 19.9, BigJumpScale: 1.1, RiseGravity: 28, RunRiseGravity: 34, CutGravity: 98, FallGravity: 72,
  ApexSpeed: 1.6, ApexGravityScale: .5, MaxFall: 17, FastFallScale: 1.35, FastFallMax: 23, Coyote: .12, JumpBuffer: .11,
  CornerNudge: .42, LedgeAssist: .42, LedgeMaxRise: 5, PlatformCatch: .22,
  StompBounce: 13, StompBounceHeld: 18, EnemySpeed: 1.9, EnemyGravity: 60, Invulnerable: 1.6,
  CamLookAhead: 3, CamLookSpeed: 2.2, CamFollow: 7,
};

const BK = { Coin: 0, Grow: 1, Life: 2, Brick: 3, HiddenCoin: 4, HiddenLife: 5, Shield: 6, Animal: 7 };

class Platform {
  constructor(cx, top, rangeX, rangeY, seconds, start, width) {
    this.x = this.baseX = cx; this.y = this.baseY = top; this.moveX = rangeX; this.moveY = rangeY;
    this.period = seconds; this.phase = start; this.halfW = width / 2;
    this.cloud = false; this.cloudId = 0; this.maxSink = 999;
    this.at(0); this.dx = this.dy = 0;
  }
  get Left() { return this.x - this.halfW; } get Right() { return this.x + this.halfW; } get Top() { return this.y; }
  at(time) {
    const o = Math.sin((time / this.period + this.phase) * 2 * Math.PI);
    const nx = this.baseX + o * this.moveX, ny = this.baseY + o * this.moveY;
    this.dx = nx - this.x; this.dy = ny - this.y; this.x = nx; this.y = ny;
  }
}
const simplePlat = (cx, top, horizontal) => new Platform(cx, top, horizontal ? 3 : 0, horizontal ? 0 : 3, 7, 0, 3);

class Grid {
  static parse(text) {
    const all = text.replace(/\r/g, '').replace(/\n+$/, '').split('\n');
    const rows = [], notes = [];
    for (const l of all) (l.startsWith('@') ? notes : rows).push(l);
    const g = new Grid();
    g.H = rows.length; g.W = 0;
    for (const r of rows) g.W = Math.max(g.W, r.length);
    g.MainW = g.W; g.cells = [];
    for (let c = 0; c < g.W; c++) g.cells.push(new Array(g.H).fill(' '));
    for (let r = 0; r < g.H; r++)
      for (let c = 0; c < g.W; c++) {
        const line = rows[g.H - 1 - r];
        let ch = c < line.length ? line[c] : ' ';
        const cell = { x: c + .5, y: r };
        switch (ch) {
          case 'S': g.Start = cell; ch = ' '; break;
          case 'G': g.GateX = c + .5; g.GateY = r; ch = ' '; break;
          case 'C': g.Checkpoint = cell; g.HasCheckpoint = true; ch = ' '; break;
          case 'D': g.Door = cell; g.HasDoor = true; ch = ' '; break;
          case 'E': g.RoomDoor = cell; g.HasRoomDoor = true; ch = ' '; break;
          case 'R': g.RoomStart = c; g.MainW = c; ch = 'g'; break;
          case 'B': g.BossSpot = cell; g.HasBoss = true; ch = ' '; break;
          case 'o': g.Coins.push({ x: c + .5, y: r + .5 }); ch = ' '; break;
          case 'e': case 'n': case 'y': case 'j': case 'p': case 'q': case 'm': case 'z': case 'W': case 'K': case 'N': case 'J':
            g.Enemies.push({ at: cell, kind: ch }); ch = ' '; break;
          case '~': g.Saws.push([c, r]); break;
          case '?': g.Blocks.push([c, r, BK.Coin]); break;
          case '!': g.Blocks.push([c, r, BK.Grow]); break;
          case '*': g.Blocks.push([c, r, BK.Life]); break;
          case '+': g.Blocks.push([c, r, BK.Shield]); break;
          case 'Y': g.Blocks.push([c, r, BK.Animal]); break;
          case 'b': g.Blocks.push([c, r, BK.Brick]); break;
          case 'h': g.Blocks.push([c, r, BK.HiddenCoin]); break;
          case 'H': g.Blocks.push([c, r, BK.HiddenLife]); break;
          case 'T': g.Springs.push([c, r]); ch = ' '; break;
          case '|': g.Torches.push([c, r]); ch = ' '; break;
          case 'M': g.Platforms.push(simplePlat(c + .5, r + 1, true)); ch = ' '; break;
          case 'V': g.Platforms.push(simplePlat(c + .5, r + 1, false)); ch = ' '; break;
          case 's': g.Stars.push({ x: c + .5, y: r + .5 }); ch = ' '; break;
          case 'L': g.RoomLights.push({ x: c + .5, y: r + .5 }); ch = ' '; break;
          case '1': g.Switches.push([c, r]); ch = ' '; break;
          case 'P': g.Palms.push([c, r]); ch = ' '; break;
          case 'F': g.Flags.push([c, r]); ch = ' '; break;
        }
        g.cells[c][r] = ch;
      }
    for (const n of notes) g.note(n.substring(1).split(' '));
    g.findClouds();
    return g;
  }
  constructor() {
    this.W = 0; this.H = 0; this.MainW = 0; this.RoomStart = -1;
    this.Start = { x: 0, y: 0 }; this.Door = null; this.RoomDoor = null; this.Checkpoint = null; this.BossSpot = null;
    this.HasDoor = this.HasRoomDoor = this.HasCheckpoint = this.HasBoss = false;
    this.GateX = 0; this.GateY = 0; this.Sw = 0; this.Idea = ''; this.RoomMode = '';
    this.ScrollSpeed = 0; this.Swim = false; this.Cart = false; this.Saws = [];
    this.RoomSeconds = 0; this.DarkRadius = 0; this.RoomH = 15;
    this.Winds = []; this.Storm = null; this.Shelters = []; this.EasyFlags = []; this.Palms = []; this.Flags = [];
    this.Tide = null; this.Flood = null; this.Chase = null; this.RoomPool = null;
    this.Stars = []; this.RoomLights = []; this.Switches = []; this.Coins = []; this.Enemies = []; this.Blocks = [];
    this.Springs = []; this.Torches = []; this.Platforms = []; this.Clouds = [];
  }
  get RoomCoins() { return ['coins', 'ropes', 'paint', 'pearls', 'masks', 'honey'].includes(this.RoomMode); }
  get RoomLamps() { return ['lights', 'beacons', 'sparks', 'candles'].includes(this.RoomMode); }
  get RoomStomp() { return ['stomp', 'blocks', 'bugs'].includes(this.RoomMode); }
  SwimAt(x) { return this.Swim && x < this.MainW; }
  CartAt(x) { return this.Cart && x < this.MainW; }
  findClouds() {
    for (let r = 0; r < this.H; r++)
      for (let c = 0; c < this.W; c++) {
        if (this.cells[c][r] !== 'c') continue;
        let end = c;
        while (end + 1 < this.W && this.cells[end + 1][r] === 'c') end++;
        let drop = 999;
        for (let x = c; x <= end; x++) {
          this.cells[x][r] = ' ';
          for (let y = r - 1; y >= 0; y--) if (this.Solid(x, y)) { drop = Math.min(drop, r - y); break; }
        }
        const p = new Platform((c + end + 1) / 2, r + 1, 0, 0, 1, 0, end - c + 1);
        p.cloud = true; p.cloudId = this.Clouds.length; p.maxSink = drop;
        this.Clouds.push(p); this.Platforms.push(p);
        c = end;
      }
  }
  note(a) {
    const F = i => parseFloat(a[i]);
    switch (a[0]) {
      case 'idea': this.Idea = a[1]; break;
      case 'dark': this.DarkRadius = F(1); break;
      case 'room': this.RoomMode = a[1]; this.RoomSeconds = F(2); break;
      case 'roomh': this.RoomH = F(1) | 0; break;
      case 'plat': this.Platforms.push(new Platform(F(1), F(2), F(3), F(4), F(5), F(6), F(7))); break;
      case 'wind': this.Winds.push({ x0: F(1), x1: F(2), y0: F(3), y1: F(4), push: F(5), sw: F(6) | 0, lift: 0, storm: null }); break;
      case 'storm': this.Storm = new Storm(F(1), F(2), F(3)); break;
      case 'gust': this.Winds.push({ x0: F(1), x1: F(2), y0: F(3), y1: F(4), push: F(5), lift: a.length > 6 ? F(6) : 0, storm: this.Storm, sw: -1 }); break;
      case 'needs': break;
      case 'easyflag': this.EasyFlags.push({ x: F(1) + .5, y: F(2) }); break;
      case 'shelter': this.Shelters.push({ x0: F(1), x1: F(2), y0: F(3), y1: F(4) }); break;
      case 'tide': this.Tide = new Tide(F(1), F(2), F(3), F(4), F(5)); break;
      case 'flood': this.Flood = { trigger: F(1), y0: F(2), speed: F(3), top: F(4) }; break;
      case 'chase': this.Chase = { trigger: F(1), x0: F(2), speed: F(3), end: F(4) }; break;
      case 'pool': this.RoomPool = { x0: F(1), x1: F(2), high: F(3), low: F(4) }; break;
      case 'scroll': this.ScrollSpeed = F(1); break;
      case 'swim': this.Swim = true; break;
      case 'cart': this.Cart = true; break;
    }
  }
  FlagSpots(easy) {
    const all = [];
    if (this.HasCheckpoint) all.push(this.Checkpoint);
    if (easy) all.push(...this.EasyFlags);
    all.sort((a, b) => this.MainW < 60 ? a.y - b.y : a.x - b.x);
    return all;
  }
  AtGate(h) { return h.grounded && h.x >= this.GateX - .1 && h.x < this.MainW && h.y >= this.GateY - .5; }
  Clear(c, r) { this.cells[c][r] = ' '; }
  Reveal(c, r) { this.cells[c][r] = '?'; }
  Restore(c, r, ch) { this.cells[c][r] = ch; }
  At(c, r) { return c < 0 || c >= this.W || r < 0 || r >= this.H ? ' ' : this.cells[c][r]; }
  Solid(c, r) {
    if (c < 0 || c >= this.W) return true;
    if (r < 0 || r >= this.H) return false;
    switch (this.cells[c][r]) {
      case '#': case 'g': case 'X': case '?': case '!': case '*': case '+': case 'Y': case 'b': case '{': case '}': case 'u': return true;
      case 'a': return (this.Sw & 1) === 0;
      case 'A': return (this.Sw & 1) !== 0;
      default: return false;
    }
  }
  SolidFromBelow(c, r) { const ch = this.At(c, r); return this.Solid(c, r) || ch === 'h' || ch === 'H'; }
  Climbable(c, r) { const ch = this.At(c, r); return ch === 'I' || ch === 't'; }
  LadderTop(c, r) { return this.At(c, r) === 'I' && !this.Climbable(c, r + 1) && !this.Solid(c, r + 1); }
  Hazard(c, r) { const ch = this.At(c, r); return ch === '^' || ch === 'l' || ch === '~'; }
  Spike(c, r) { return this.At(c, r) === '^'; }
  Deadly(c, r) { const ch = this.At(c, r); return ch === 'l' || ch === 'w'; }
  earth(c, r, kind) {
    if (c < 0 || c >= this.W) return true;
    if (r < 0) return true;
    return r < this.H && this.cells[c][r] === kind;
  }
  GroundTile(c, r, kind) {
    const u = this.earth(c, r + 1, kind), d = this.earth(c, r - 1, kind), l = this.earth(c - 1, r, kind), rt = this.earth(c + 1, r, kind);
    if (!l && !rt) return !u && !d ? 'block' : !u ? 'vertical_top' : !d ? 'vertical_bottom' : 'vertical_middle';
    if (!u && !d) return !l ? 'horizontal_left' : !rt ? 'horizontal_right' : 'horizontal_middle';
    const side = !l ? '_left' : !rt ? '_right' : '';
    if (!u) return 'block_top' + side;
    if (!d) return 'block_bottom' + side;
    return side === '' ? 'block_center' : 'block' + side;
  }
  Decor(ch, c, r) {
    switch (ch) {
      case ',': return 'grass';
      case '%': return 'bush';
      case 'r': return 'rock';
      case 'k': return 'cactus';
      case 'f': return 'fence';
      case '>': return 'sign_right';
      case '^': return 'spikes';
      case 'l': return this.At(c, r + 1) === 'l' ? 'lava' : 'lava_top';
      case 'w': return this.At(c, r + 1) === 'w' ? 'water' : 'water_top';
      case 'I': return this.At(c, r + 1) !== 'I' ? 'ladder_top' : this.At(c, r - 1) !== 'I' ? 'ladder_bottom' : 'ladder_middle';
      case 't': return 'rope';
      case '=': return 'rail';
      default: return null;
    }
  }
}

class Storm {
  constructor(calm, warn, blow) { this.calm = calm; this.warn = warn; this.blow = blow; }
  get Period() { return this.calm + this.warn + this.blow; }
  At(t) { const k = M.rep(t, this.Period); return k < this.calm ? 0 : k < this.calm + this.warn ? 1 : 2; } // 0 calm 1 warning 2 storm
  Left(t) { const k = M.rep(t, this.Period); return (k < this.calm ? this.calm : k < this.calm + this.warn ? this.calm + this.warn : this.Period) - k; }
}
class Tide {
  constructor(low, high, period, x0, x1) { Object.assign(this, { low, high, period, x0, x1 }); }
  At(t) {
    const k = M.rep(t, this.period) / this.period;
    const up = k < .5 ? 0 : k < .62 ? (k - .5) / .12 : k < .88 ? 1 : (1 - k) / .12;
    return M.lerp(this.low, this.high, up);
  }
}
const windBlowing = (w, t, state) => (w.sw >= 0 && (state & 1) !== w.sw) ? false : (w.storm == null || w.storm.At(t) === 2);
const windHolds = (w, x, y) => x >= w.x0 && x <= w.x1 && y >= w.y0 && y <= w.y1;

const Eps = .001;
class Body {
  constructor(o) { this.grid = null; this.x = 0; this.y = 0; this.w = 1; this.h = 1; this.vx = 0; this.vy = 0; this.grounded = false; this.on = null; Object.assign(this, o); }
  get Left() { return this.x - this.w / 2; } get Right() { return this.x + this.w / 2; } get Top() { return this.y + this.h; }
  Overlaps(o) { return this.Left < o.Right && this.Right > o.Left && this.y < o.Top && this.Top > o.y; }
  get RowLo() { return M.fl(this.y + Eps); } get RowHi() { return M.fl(this.Top - Eps); }
  get ColLo() { return M.fl(this.Left + Eps); } get ColHi() { return M.fl(this.Right - Eps); }
  MoveX(dx) {
    this.x += dx;
    if (dx === 0) return false;
    const col = M.fl(dx > 0 ? this.Right : this.Left);
    for (let r = this.RowLo; r <= this.RowHi; r++)
      if (this.grid.Solid(col, r)) {
        this.x = dx > 0 ? col - this.w / 2 - Eps : col + 1 + this.w / 2 + Eps;
        this.vx = 0;
        return true;
      }
    return false;
  }
  MoveY(dy) {
    this.y += dy; this.grounded = false; this.on = null;
    const g = this.grid;
    if (dy < 0) {
      for (const p of g.Platforms)
        if (this.y - dy >= p.Top - Tune.PlatformCatch && this.y <= p.Top && this.Right > p.Left && this.Left < p.Right) {
          this.y = p.Top; this.vy = 0; this.grounded = true; this.on = p; return;
        }
      const row = M.fl(this.y);
      if (this.LandsOnLadders && this.y - dy >= row + 1 - Eps)
        for (let c = M.fl(this.x - .3); c <= M.fl(this.x + .3); c++)
          if (g.LadderTop(c, row)) { this.y = row + 1; this.vy = 0; this.grounded = true; return; }
      for (let c = this.ColLo; c <= this.ColHi; c++)
        if (g.Solid(c, row)) { this.y = row + 1; this.vy = 0; this.grounded = true; return; }
    } else if (dy > 0) {
      const row = M.fl(this.Top);
      let hit = -1e9, hits = 0;
      for (let c = this.ColLo; c <= this.ColHi; c++) if (g.SolidFromBelow(c, row)) { hits++; hit = c; }
      if (hits > 0) this.HitHead(row, hits, hit);
    }
  }
  get LandsOnLadders() { return true; }
  HitHead(row) { this.y = row - this.h - Eps; this.vy = 0; }
}

const Pl = { ClimbSpeed: 4.5, ClimbSide: 2.5, GrabWait: .25, GlideFall: 3, SwimGravity: 11, SwimSink: 3.2, SwimStroke: 6.8, SwimSpeed: 4.4, SwimFast: 5.8, SwimAccel: 10, CartSpeed: 8.5 };

class Player extends Body {
  constructor(o) {
    super(o);
    this.big = false; this.skidding = false; this.jumping = false; this.dead = false; this.shooter = false; this.climbing = false;
    this.grabWait = 0; this.facing = 1; this.invuln = 0; this.onBump = null; this.onJump = null; this.onLand = null; this.landSpeed = 0;
    this.jumpScale = 1; this.glide = false; this.swimming = false;
    this.coyote = 0; this.buffer = 0; this.riseGravity = Tune.RiseGravity; this.fallStartVy = 0; this.wasGrounded = true;
    this.SetBig(false);
  }
  SetBig(b) { this.big = b; this.w = b ? .95 : .75; this.h = b ? 1.85 : 1.15; }
  Step(dt, p) {
    if (this.dead) { this.vy -= 40 * dt; this.y += this.vy * dt; return; }
    this.invuln = Math.max(0, this.invuln - dt);
    this.coyote -= dt; this.buffer -= dt; this.grabWait -= dt;
    if (p.jumpPressed) this.buffer = Tune.JumpBuffer;
    this.swimming = this.grid.SwimAt(this.x);
    if (this.swimming) { this.Swim(dt, p); return; }
    if (!this.climbing && this.CanGrab(p)) this.Grab(p);
    if (this.climbing) { this.Climb(dt, p); return; }
    this.Horizontal(dt, p);
    this.TryJump();
    this.Vertical(dt, p);
  }
  Swim(dt, p) {
    const max = p.run ? Pl.SwimFast : Pl.SwimSpeed;
    this.vx = M.toward(this.vx, p.x * max, Pl.SwimAccel * dt);
    if (p.x !== 0) this.facing = p.x;
    this.skidding = false; this.climbing = false; this.jumping = false;
    this.MoveX(this.vx * dt);
    if (this.buffer > 0) { this.vy = Pl.SwimStroke; this.buffer = 0; this.onJump && this.onJump(); }
    const sink = p.down ? Pl.SwimSink * 1.8 : Pl.SwimSink;
    this.vy = Math.max(this.vy - Pl.SwimGravity * (p.down ? 2 : 1) * dt, -sink);
    this.MoveY(this.vy * dt);
    this.wasGrounded = this.grounded;
  }
  Horizontal(dt, p) {
    if (this.grid.CartAt(this.x)) {
      this.vx = Pl.CartSpeed; this.facing = 1; this.skidding = false;
      if (this.MoveX(this.vx * dt) && !this.grounded) this.LedgeStep(1, Pl.CartSpeed);
      return;
    }
    const dir = p.x, max = p.run ? Tune.RunSpeed : Tune.WalkSpeed;
    let rate;
    this.skidding = false;
    if (this.grounded) {
      if (dir !== 0 && this.vx * dir < -.2) { rate = Tune.SkidDecel; this.skidding = true; }
      else if (dir === 0 || Math.abs(this.vx) > max) rate = Tune.Friction;
      else rate = p.run ? Tune.RunAccel : Tune.WalkAccel;
      if (dir !== 0) this.facing = dir;
    } else {
      if (dir === 0) rate = 0;
      else if (this.vx * dir < 0) rate = Tune.AirReverse;
      else if (Math.abs(this.vx) > max) rate = 0;
      else rate = Tune.AirAccel;
    }
    this.vx = M.toward(this.vx, dir * max, rate * dt);
    const speed = this.vx;
    if (this.MoveX(this.vx * dt) && !this.grounded && dir !== 0 && speed * dir > 0) this.LedgeStep(dir, speed);
  }
  LedgeStep(dir, speed) {
    if (this.vy > Tune.LedgeMaxRise) return;
    const g = this.grid;
    const col = M.fl(dir > 0 ? this.Right + .01 : this.Left - .01), row = this.RowLo, top = row + 1;
    if (!g.Solid(col, row) || top - this.y > Tune.LedgeAssist) return;
    const nx = this.x + dir * .08, left = nx - this.w / 2, right = nx + this.w / 2;
    for (let r = top; r <= M.fl(top + this.h - .001); r++)
      for (let c = M.fl(left + .001); c <= M.fl(right - .001); c++) if (g.Solid(c, r)) return;
    this.x = nx; this.y = top; this.vy = 0; this.vx = speed * .7;
  }
  TryJump() {
    if (this.buffer <= 0 || !(this.grounded || this.coyote > 0)) return;
    const t = M.inv(Tune.WalkSpeed, Tune.RunSpeed, Math.abs(this.vx));
    this.vy = M.lerp(Tune.JumpSpeed, Tune.RunJumpSpeed, t) * (this.big ? Tune.BigJumpScale : 1) * this.jumpScale;
    this.riseGravity = M.lerp(Tune.RiseGravity, Tune.RunRiseGravity, t);
    this.jumping = true; this.grounded = false; this.wasGrounded = false; this.buffer = 0; this.coyote = 0;
    this.onJump && this.onJump();
  }
  Vertical(dt, p) {
    let g, maxFall = Tune.MaxFall;
    if (this.vy > 0) g = this.jumping && p.jumpHeld ? this.riseGravity : (this.jumping ? Tune.CutGravity : Tune.FallGravity);
    else g = Tune.FallGravity;
    if (this.jumping && p.jumpHeld && Math.abs(this.vy) < Tune.ApexSpeed) g = this.riseGravity * Tune.ApexGravityScale;
    if (this.vy <= 0 && p.down) { g *= Tune.FastFallScale; maxFall = Tune.FastFallMax; }
    else if (this.glide && this.vy <= 0 && p.jumpHeld) maxFall = Pl.GlideFall;
    this.vy = Math.max(this.vy - g * dt, -maxFall);
    if (this.vy < 0) this.fallStartVy = this.vy;
    this.MoveY(this.vy * dt);
    if (this.grounded) {
      this.jumping = false;
      if (!this.wasGrounded && this.fallStartVy < -6) { this.landSpeed = -this.fallStartVy; this.onLand && this.onLand(); }
      this.fallStartVy = 0;
    } else if (this.wasGrounded && !this.jumping) this.coyote = Tune.Coyote;
    this.wasGrounded = this.grounded;
  }
  HitHead(row, hits, col) {
    const g = this.grid;
    if (hits === 1) {
      const leftEdge = this.Right - col <= col + 1 - this.Left;
      const clip = leftEdge ? this.Right - col : col + 1 - this.Left;
      if (clip < Tune.CornerNudge) {
        const nx = leftEdge ? col - this.w / 2 - .002 : col + 1 + this.w / 2 + .002;
        const side = M.fl(leftEdge ? nx - this.w / 2 : nx + this.w / 2);
        let free = true;
        for (let r = this.RowLo; r <= row; r++) free = free && !g.Solid(side, r);
        if (free) { this.x = nx; return; }
      }
    }
    super.HitHead(row);
    const c = M.fl(this.x);
    this.onBump && this.onBump(g.Solid(c, row) ? c : col, row);
  }
  get LandsOnLadders() { return !this.climbing; }
  get Col() { return M.fl(this.x); }
  get Holding() { return this.grid.Climbable(this.Col, M.fl(this.y - .05)) || this.grid.Climbable(this.Col, M.fl(this.y + .6)); }
  CanGrab(p) {
    const g = this.grid;
    if (this.grabWait > 0) return false;
    if (p.up && this.Holding && !(this.grounded && g.LadderTop(this.Col, M.fl(this.y - .05)) && !g.Climbable(this.Col, M.fl(this.y + .05)))) return true;
    return p.down && this.grounded && this.on == null && g.LadderTop(this.Col, M.fl(this.y - .05));
  }
  Grab(p) {
    const g = this.grid, nx = this.Col + .5;
    const lo = M.fl(this.y + .001), hi = M.fl(this.y + this.h - .001);
    for (let r = lo; r <= hi; r++)
      if (g.Solid(M.fl(nx - this.w / 2 + .001), r) || g.Solid(M.fl(nx + this.w / 2 - .001), r)) return;
    this.x = nx; this.vx = 0; this.vy = 0;
    this.climbing = true; this.jumping = false; this.grounded = false; this.on = null; this.coyote = 0;
    if (p.down && !p.up) this.y -= .06;
  }
  Climb(dt, p) {
    const g = this.grid;
    if (this.buffer > 0) {
      this.climbing = false; this.grabWait = Pl.GrabWait;
      this.vx = p.x * Tune.WalkSpeed; if (p.x !== 0) this.facing = p.x;
      this.vy = Tune.JumpSpeed * (this.big ? Tune.BigJumpScale : 1);
      this.riseGravity = Tune.RiseGravity;
      this.jumping = true; this.buffer = 0; this.wasGrounded = false;
      this.onJump && this.onJump();
      return;
    }
    if (p.x !== 0) this.facing = p.x;
    this.vx = p.x * Pl.ClimbSide;
    this.MoveX(this.vx * dt);
    if (!this.Holding) { this.climbing = false; this.vy = 0; this.wasGrounded = false; return; }
    const want = (p.up ? 1 : 0) - (p.down ? 1 : 0);
    this.vy = want * Pl.ClimbSpeed;
    if (this.vy > 0) {
      let top = M.fl(this.y - .05);
      if (!g.Climbable(this.Col, top)) top = M.fl(this.y + .6);
      while (g.Climbable(this.Col, top + 1)) top++;
      let ny = this.y + this.vy * dt;
      if (ny >= top + 1) {
        if (g.LadderTop(this.Col, top)) { this.y = top + 1; this.vy = 0; this.climbing = false; this.grounded = true; this.wasGrounded = true; return; }
        ny = top + 1;
      }
      this.MoveY(ny - this.y);
    } else if (this.vy < 0) {
      this.MoveY(this.vy * dt);
      if (this.grounded) { this.climbing = false; this.vy = 0; this.wasGrounded = true; return; }
      if (!this.Holding) { this.climbing = false; this.vy = 0; this.wasGrounded = false; return; }
    }
    this.grounded = false; this.vy = 0; this.wasGrounded = false;
  }
  Launch(speed) {
    this.vy = speed; this.climbing = false;
    this.jumping = true; this.grounded = false; this.wasGrounded = false; this.coyote = 0; this.buffer = 0;
    this.riseGravity = Tune.RiseGravity;
  }
  Stomped(held) {
    this.vy = held || this.buffer > 0 ? Tune.StompBounceHeld : Tune.StompBounce; this.climbing = false;
    this.jumping = true; this.grounded = false; this.wasGrounded = false; this.coyote = 0; this.buffer = 0;
    this.riseGravity = Tune.RiseGravity;
  }
}

const World = {
  BeltSpeed: 3, SpringSpeed: 22, CrumbleDelay: .5, CrumbleBack: 3.5, WindGroundScale: .55, CloudSink: 1.5, CloudRise: 3,
  Fresh: () => ({ t: 0, floodAt: -1, chaseAt: -1, sw: 0, cloudA: 0, cloudB: 0, sinkA: 0, sinkB: 0, onSwitch: false }),
  sinkOf(p, s) { const id = p.cloudId + 1; return Math.min(p.maxSink, id === s.cloudA ? s.sinkA : id === s.cloudB ? s.sinkB : 0); },
  placeCloud(p, s) { const ny = p.baseY - World.sinkOf(p, s); p.dx = 0; p.dy = ny - p.y; p.y = ny; },
  clouds(g, s, h, dt) {
    const on = h.on && h.on.cloud ? h.on.cloudId + 1 : 0;
    if (on !== 0) {
      if (s.cloudA !== on) {
        if (s.cloudB === on) { [s.cloudA, s.cloudB] = [s.cloudB, s.cloudA]; [s.sinkA, s.sinkB] = [s.sinkB, s.sinkA]; }
        else { s.cloudB = s.cloudA; s.sinkB = s.sinkA; s.cloudA = on; s.sinkA = 0; }
      }
      s.sinkA = Math.min(s.sinkA + World.CloudSink * dt, h.on.maxSink);
    } else if (s.cloudA !== 0) s.sinkA = Math.max(0, s.sinkA - World.CloudRise * dt);
    if (s.cloudB !== 0) { s.sinkB = Math.max(0, s.sinkB - World.CloudRise * dt); if (s.sinkB === 0) s.cloudB = 0; }
    if (on === 0 && s.cloudA !== 0 && s.sinkA === 0) { s.cloudA = s.cloudB; s.sinkA = s.sinkB; s.cloudB = 0; s.sinkB = 0; }
  },
  Step(g, s, h, dt, input) {
    s.t += dt;
    if (g.Clouds.length > 0) World.clouds(g, s, h, dt);
    for (const p of g.Platforms) {
      if (p.cloud) World.placeCloud(p, s); else if (!p.fixed) p.at(s.t);
      if (h.on === p) { h.MoveX(p.dx); h.y += p.dy; }
    }
    if (h.grounded) { const belt = World.Belt(g, h); if (belt !== 0) h.MoveX(belt * World.BeltSpeed * dt); }
    const safe = World.Sheltered(g, h.x, h.y);
    for (const w of g.Winds)
      if (windHolds(w, h.x, h.y) && windBlowing(w, s.t, s.sw) && !(safe && w.storm != null)) {
        h.MoveX(w.push * (h.grounded ? World.WindGroundScale : 1) * dt);
        if (w.lift !== 0 && !h.grounded) h.vy = Math.min(h.vy + w.lift * dt, 11);
      }
    h.Step(dt, input);
    World.triggers(g, s, h);
  },
  Sheltered(g, x, y) { for (const q of g.Shelters) if (x >= q.x0 && x <= q.x1 && y >= q.y0 && y <= q.y1) return true; return false; },
  StormPush(g, x, y) { let p = 0; for (const w of g.Winds) if (w.storm && windHolds(w, x, y)) p += w.push; return p; },
  PushNow(g, s, h) { if (!g.Storm || g.Storm.At(s.t) !== 2 || World.Sheltered(g, h.x, h.y)) return 0; return World.StormPush(g, h.x, h.y); },
  triggers(g, s, h) {
    if (g.Flood && s.floodAt < 0 && h.x >= g.Flood.trigger && h.x < g.MainW) s.floodAt = s.t;
    if (g.Chase && s.chaseAt < 0 && h.x >= g.Chase.trigger && h.x < g.MainW) s.chaseAt = s.t;
    let on = false;
    for (const [c, r] of g.Switches) on = on || (h.Left < c + .9 && h.Right > c + .1 && h.y < r + .6 && h.Top > r);
    if (on && !s.onSwitch) { s.sw ^= 1; g.Sw = s.sw; }
    s.onSwitch = on;
  },
  SpringAt(g, h) {
    if (h.vy > 0) return -1;
    for (let i = 0; i < g.Springs.length; i++) {
      const [c, r] = g.Springs[i];
      if (Math.abs(h.x - (c + .5)) < .6 && h.y < r + .6 && h.y >= r - .1) return i;
    }
    return -1;
  },
  Belt(g, h) {
    const row = M.fl(h.y - .05), c0 = M.fl(h.Left + .002), c1 = M.fl(h.Right - .002);
    for (let c = c0; c <= c1; c++) { const ch = g.At(c, row); if (ch === '{') return -1; if (ch === '}') return 1; }
    return 0;
  },
  WaterAt(g, s, x) {
    let y = -99;
    if (x < g.MainW) {
      if (g.Tide && x >= g.Tide.x0 && x <= g.Tide.x1) y = g.Tide.At(s.t);
      if (g.Flood && s.floodAt >= 0) y = Math.max(y, Math.min(g.Flood.top, g.Flood.y0 + g.Flood.speed * (s.t - s.floodAt)));
    } else if (g.RoomPool && x >= g.RoomPool.x0 && x <= g.RoomPool.x1) y = (s.sw & 1) !== 0 ? g.RoomPool.low : g.RoomPool.high;
    return y;
  },
  ChaseAt(g, s) { if (!g.Chase || s.chaseAt < 0) return -99; return Math.min(g.Chase.end, g.Chase.x0 + g.Chase.speed * (s.t - s.chaseAt)); },
  Drowned(g, s, h) { return h.y + .35 < World.WaterAt(g, s, h.x); },
  Caught(g, s, h) { return g.Chase && s.chaseAt >= 0 && h.x < g.Chase.end && h.Right < World.ChaseAt(g, s) + 1; },
};

class Enemy extends Body {
  constructor(o) {
    super(o);
    this.awake = false; this.alive = true; this.flying = false; this.state = 0; this.flat = 0; this.safe = 0; this.t = 0; this.shellT = 0;
    this.frozen = 0; this.ice = null; this.thawT = 0; this.dir = -1; this.block = null; this.asleep = false; this.scared = false;
    this.baseX = 0; this.baseY = 0; this.hop = .8;
    Object.assign(this, o);
  }
  Init() {
    this.baseX = this.x; this.baseY = this.y + 2;
    if (this.kind === 'y' || this.kind === 'W') this.y = this.baseY;
    if (this.kind === 'J') { this.baseY = this.y + .2; this.y = this.baseY; this.t = M.rep(this.x * .41, 1) * 9; }
    if (this.kind === 'm') this.t = M.rep(this.x * .618, 1) * Enemy.WormPeriod;
  }
  get wormClock() { return M.rep(this.t, Enemy.WormPeriod); }
  get Out() { return this.kind !== 'm' || (this.wormClock >= Enemy.WormOut && this.wormClock < Enemy.WormBack); }
  get Rise() {
    const k = this.wormClock;
    if (k < Enemy.WormPeek) return 0;
    if (k < Enemy.WormOut) return M.lerp(0, .35, (k - Enemy.WormPeek) / (Enemy.WormOut - Enemy.WormPeek - .15));
    if (k < Enemy.WormOut + .1) return M.lerp(.35, 1, (k - Enemy.WormOut) / .1);
    if (k < Enemy.WormBack) return 1;
    return M.lerp(1, 0, (k - Enemy.WormBack) / (Enemy.WormPeriod - Enemy.WormBack));
  }
  Step(dt, heroX) {
    this.t += dt; this.safe = Math.max(0, this.safe - dt);
    if (this.flying) { this.vy -= 40 * dt; this.x += this.vx * dt; this.y += this.vy * dt; return; }
    if (!this.alive) { this.flat -= dt; return; }
    switch (this.kind) {
      case 'm': return;
      case 'z':
        this.vy = Math.max(this.vy - Tune.EnemyGravity * dt, -Tune.MaxFall);
        if (this.scared && this.MoveX(this.dir * Enemy.MouseRun * dt)) this.dir = -this.dir;
        this.MoveY(this.vy * dt);
        return;
      case 'J': {
        const fx = this.baseX + Math.sin(this.t * .7) * 3;
        this.dir = fx > this.x ? 1 : -1; this.x = fx; this.y = this.baseY + Math.sin(this.t * 1.3) * .3; return;
      }
      case 'y': {
        const nx = this.baseX + Math.sin(this.t * .9) * 3.5;
        this.dir = nx > this.x ? 1 : -1; this.x = nx; this.y = this.baseY + Math.sin(this.t * 2.2) * .6; return;
      }
      case 'j':
        this.vy = Math.max(this.vy - 40 * dt, -Tune.MaxFall);
        if (this.grounded) {
          this.vx = 0; this.hop -= dt;
          if (this.hop <= 0) { this.hop = 1.3; this.dir = heroX < this.x ? -1 : 1; this.vx = this.dir * 4.2; this.vy = 12.5; }
        }
        if (this.MoveX(this.vx * dt)) { this.vx = -this.vx; this.dir = -this.dir; }
        this.MoveY(this.vy * dt);
        return;
    }
    let speed = Tune.EnemySpeed;
    if (this.kind === 'n') {
      if (this.state === 1) { speed = 0; this.shellT -= dt; if (this.shellT <= 0) this.state = 0; }
      else if (this.state === 2) speed = 9.5;
      else speed = 1.3;
    }
    this.vy = Math.max(this.vy - Tune.EnemyGravity * dt, -Tune.MaxFall);
    if (speed > 0 && this.MoveX(this.dir * speed * dt)) this.dir = -this.dir;
    this.MoveY(this.vy * dt);
    if (this.grounded && this.state === 0 && (this.kind === 'n' || this.kind === 'p' || this.kind === 'q')) {
      const ahead = M.fl(this.x + this.dir * (this.w / 2 + .1));
      if (!this.grid.Solid(ahead, M.fl(this.y - .1))) this.dir = -this.dir;
    }
  }
  Sprite() {
    if (this.asleep && this.alive) return { e: 'slime_normal_walk_a', p: 'slime_spike_walk_a', n: 'snail_shell', j: 'frog_rest', q: 'slime_block_rest' }[this.kind] || 'fly_rest';
    const a = M.fl(this.t * 6) % 2 === 0;
    switch (this.kind) {
      case 'e': return !this.alive && !this.flying ? 'slime_normal_flat' : a ? 'slime_normal_walk_a' : 'slime_normal_walk_b';
      case 'p': return !this.alive && !this.flying ? 'slime_spike_flat' : a ? 'slime_spike_walk_a' : 'slime_spike_walk_b';
      case 'n': return this.state > 0 || !this.alive ? 'snail_shell' : a ? 'snail_walk_a' : 'snail_walk_b';
      case 'y': return !this.alive ? 'fly_rest' : M.fl(this.t * 14) % 2 === 0 ? 'fly_a' : 'fly_b';
      case 'j': return !this.alive ? 'frog_rest' : this.grounded ? 'frog_idle' : 'frog_jump';
      case 'z': return !this.alive ? 'mouse_rest' : this.scared ? (M.fl(this.t * 12) % 2 === 0 ? 'mouse_walk_a' : 'mouse_walk_b') : 'mouse_rest';
      case 'm': return !this.alive ? 'worm_normal_rest' : this.Out ? (a ? 'worm_normal_move_a' : 'worm_normal_move_b') : 'worm_normal_rest';
      case 'J': return !this.alive ? 'fish_blue_rest' : M.fl(this.t * 5) % 2 === 0 ? 'fish_blue_swim_a' : 'fish_blue_swim_b';
      case 'q': return this.block || !this.alive ? 'slime_block_rest' : !this.grounded ? 'slime_block_jump' : a ? 'slime_block_walk_a' : 'slime_block_walk_b';
    }
    return 'slime_normal_walk_a';
  }
}
Object.assign(Enemy, { MouseRun: 6, MouseHears: 8, MouseWakes: 10, WormPeriod: 3.4, WormPeek: 1.3, WormOut: 1.8, WormBack: 3.15 });

class Boss extends Body {
  constructor(o) {
    super(o);
    this.hp = Boss.MaxHp; this.landings = 0; this.awake = false; this.alive = true; this.hurt = 0; this.wait = 1.5; this.t = 0; this.dir = -1;
    this.onLand = null; this.aimX = 0; this.jumpY = 0; this.frost = false; this.thrown = false; this.stuck = 0; this.onThrow = null;
    Object.assign(this, o);
  }
  get Warning() { return this.alive && this.awake && this.grounded && this.stuck <= 0 && this.wait > 0 && this.wait < Boss.WarnTime; }
  get Open() { return this.frost ? this.stuck > 0 : true; }
  get StuckTime() { return this.hp <= 3 ? 1 : 1.2; }
  Step(dt, heroX) {
    this.t += dt; this.hurt = Math.max(0, this.hurt - dt);
    if (!this.alive) { this.vy -= 30 * dt; this.y += this.vy * dt; return; }
    this.vy = Math.max(this.vy - 40 * dt, -22);
    const air = !this.grounded;
    if (this.MoveX(this.vx * dt)) this.vx = 0;
    this.MoveY(this.vy * dt);
    if (air && this.grounded) { this.vx = 0; this.landings++; this.onLand && this.onLand(); this.wait = this.frost ? (this.hp <= 3 ? .7 : .9) : this.hp <= 3 ? .55 : 1.05; }
    if (this.grounded && this.stuck > 0) { this.stuck -= dt; return; }
    if (this.grounded) {
      this.wait -= dt;
      if (this.wait <= 0 && this.frost && !this.thrown) {
        this.thrown = true; this.dir = heroX < this.x ? -1 : 1;
        this.onThrow && this.onThrow(this.hp <= 3 ? 2 : 1);
        this.stuck = this.StuckTime; this.wait = .45;
      } else if (this.wait <= 0) {
        this.thrown = false;
        const air2 = .9;
        this.dir = heroX < this.x ? -1 : 1;
        this.vx = M.clamp((heroX - this.x) / air2, -9, 9);
        this.vy = 18; this.grounded = false;
        this.aimX = this.x + this.vx * air2; this.jumpY = this.y;
      }
    }
  }
}
Boss.MaxHp = 8; Boss.WarnTime = .5;

class SnowBall extends Body {
  constructor(o) { super(o); this.gone = false; this.spin = 0; Object.assign(this, o); }
  Step(dt) {
    this.spin += dt;
    this.vy = Math.max(this.vy - 30 * dt, -20);
    if (this.MoveX(this.vx * dt)) this.gone = true;
    this.MoveY(this.vy * dt);
    if (this.grounded || this.y < -2) this.gone = true;
  }
}
class Pickup extends Body {
  constructor(o) { super(o); this.rise = .55; this.dir = 1; Object.assign(this, o); }
  Step(dt) {
    if (this.rise > 0) { this.rise -= dt; this.y += dt / .55; return; }
    if (this.type !== 'grow' && this.type !== 'life') return;
    this.vy = Math.max(this.vy - 40 * dt, -Tune.MaxFall);
    if (this.MoveX(this.dir * 3.2 * dt)) this.dir = -this.dir;
    this.MoveY(this.vy * dt);
  }
}
class Sevivon extends Body {
  constructor(o) { super(o); this.t = 0; this.spin = 0; this.turned = false; this.gone = false; Object.assign(this, o); }
  Step(dt) {
    this.t += dt; this.spin += dt;
    this.vy = Math.max(this.vy - 42 * dt, -14);
    if (this.MoveX(this.dir * 10.5 * dt)) { if (this.turned) this.gone = true; this.turned = true; this.dir = -this.dir; }
    this.MoveY(this.vy * dt);
    if (this.grounded) this.vy = 8.5;
    if (this.t > 2.6 || this.y < -2) this.gone = true;
  }
  Hits(b) { return this.Left - .1 < b.Right && this.Right + .1 > b.Left && this.y - .1 < b.Top && this.Top + .1 > b.y; }
}
