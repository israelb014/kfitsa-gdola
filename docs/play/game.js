'use strict';
// Port of Game.cs, Mechanics.cs, GameBonus.cs, GameRide.cs, GameHelp.cs and StormView.cs.

const LEVELS = [
  { file: 'w1l1', name: 'כר הקפיצים', terrain: 'grass', sky: 'hills', music: 'm_world1', world: 1, stage: 1, tip: '', roomTip: 'אספו את כל המטבעות לפני שהזמן נגמר' },
  { file: 'w1l2', name: 'יער המעליות', terrain: 'grass', sky: 'trees', music: 'm_world1', world: 1, stage: 2, tip: 'פלטפורמות נעות: חכו לרגע הנכון', roomTip: 'מרוץ! הגיעו לכוכב לפני שהזמן נגמר' },
  { file: 'w1l3', name: 'מעלה ההר', terrain: 'dirt', sky: 'hills', music: 'm_world1', world: 1, stage: 3, tip: 'מטפסים למעלה. אבנים עם סימן אזהרה מתמוטטות', roomTip: 'יש כאן דרך נסתרת' },
  { file: 'w2l1', name: 'סופת החול', terrain: 'sand', sky: 'desert', music: 'm_world2', world: 2, stage: 1, tip: 'שמיים כתומים? סופה בדרך. רוצו למחסה עם המגן הירוק', roomTip: 'המתג הופך את כיוון הרוח' },
  { file: 'w2l2', name: 'ערוץ השיטפון', terrain: 'sand', sky: 'dusk', music: 'm_world2', world: 2, stage: 2, tip: 'המים עולים ויורדים. עלו למקום גבוה בזמן', roomTip: 'המתג מרוקן את הבריכה ומחליף את הקוביות' },
  { file: 'w2l3', name: 'מצודת הלילה', terrain: 'stone', sky: 'night', music: 'm_world2', world: 2, stage: 3, tip: 'חשוך כאן. לפידים ומסועים מראים את הדרך', roomTip: 'הדליקו את שלושת הלפידים' },
  { file: 'boss', name: "מלך הג'לי", terrain: 'stone', sky: 'ember', music: 'm_world2', bossMusic: 'm_boss', bossTitle: "שליט הג'לי", world: 2, stage: 4, boss: true, tip: 'המלך רודף אחריכם! רוצו!', roomTip: "הביסו את כל הג'לי לפני שהזמן נגמר" },
  { file: 'w3l1', name: 'מגדל הסולמות', terrain: 'snow', sky: 'snow', music: 'm_world3', world: 3, stage: 1, tip: 'חץ למעלה מטפס בסולם ובחבל, וקפיצה עוזבת', roomTip: 'מרוץ טיפוס! הגיעו לכוכב לפני שהזמן נגמר' },
  { file: 'w3l2', name: 'ענני השלג', terrain: 'snow', sky: 'snow', music: 'm_world3', world: 3, stage: 2, tip: 'ענן שלג שוקע כשעומדים עליו. אל תתעכבו', roomTip: "דרכו על כל הג'לי-בלוקים והכוכב יופיע" },
  { file: 'w3l3', name: 'שביל השקט', terrain: 'snow', sky: 'snow', music: 'm_world3', world: 3, stage: 3, tip: 'עכבר ששומע ריצה מעיר את כולם. לידו הולכים לאט, או דורכים עליו', roomTip: 'הכוכב מעבר לעכבר. הולכים, לא רצים' },
  { file: 'boss2', name: 'ענק הכפור', terrain: 'snow', sky: 'snow', music: 'm_world3', bossMusic: 'm_boss2', bossTitle: 'שומר הפסגות', world: 3, stage: 4, boss: true, tip: 'הענק זורק קוביות שלג ואז נתקע לרגע. זה הזמן לקפוץ עליו', roomTip: 'אספו את כל המטבעות שעל החבלים לפני שהזמן נגמר' },
  { file: 'b1', name: 'המסך לא מחכה', terrain: 'grass', sky: 'trees', music: 'm_bonus', world: 11, stage: 1, after: 2, tip: 'המסך זז לבד, והקצה שלו דוחף. אל תישארו מאחור', roomTip: 'ספרינט! עלו על המדפים לכוכב לפני שהזמן נגמר' },
  { file: 'b2', name: 'מתחת לים', terrain: 'sand', sky: 'sea', music: 'm_bonus', world: 12, stage: 1, after: 4, tip: 'שוחים! כל קפיצה היא תנועת שחייה, וחץ למטה צולל', roomTip: 'אספו את כל המטבעות לפני שהזמן נגמר' },
  { file: 'b3', name: 'מסילת המכרה', terrain: 'stone', sky: 'mine', music: 'm_bonus', world: 13, stage: 1, after: 8, tip: 'העגלה נוסעת לבד. קופצים מעל בורות ומסורים', roomTip: 'הדליקו את שלוש המנורות' },
];
const STORY = 11;
const levelCode = d => d.after != null ? 'בונוס' : d.boss ? 'בוס' : d.world + '-' + d.stage;
const HERO_NAME = 'צוקי ציקי';
const ANIMALS = ['ram', 'camel', 'penguin', 'bird'];
const ANIMAL_NAMES = ['צמרי הכבש', 'גמלי הגמל', 'פינגי הפינגווין', 'נוצי הציפור'];
const ANIMAL_TIPS = ['בריצה הוא נוגח ומעיף אויבים', 'הולך על קוצים בלי פגע, וקופץ גבוה יותר', 'בריצה מחליק על הבטן ושובר קרח', 'מחזיקים קפיצה באוויר, והוא דואה לאט'];
const SEAT = [.62 * 106 / 72, .56 * 115 / 72, .68 * 112 / 72, .64 * 109 / 72];
const Phase = { Intro: 0, Play: 1, Door: 2, Dying: 3, Won: 4, BossIntro: 5 };
const HalfH = 7.5;
const rnd = (a, b) => a + Math.random() * (b - a);

class Game {
  constructor(app) {
    this.app = app; this.grid = null; this.paused = false; this.levelTexts = {};
    this.flagAt = -1; this.gotStars = 0; this.deathXs = []; this.deathLevel = -999; this.hits = 0; this.deaths = 0;
    this.acc = 0; this.simT = 0; this.pad = Input.empty(); this.latched = { jump: false, run: false, thr: false };
  }
  get Def() { return LEVELS[this.levelIndex]; }
  get Easy() { return this.app.save.difficulty === 1; }
  get HalfW() { return View.halfW; }
  get CamLeft() { return this.camX - this.HalfW; }
  get Pace() { return this.Easy ? .7 : 1; }
  get SavedStars() { return this.app.save.stars[this.levelIndex] || 0; }
  set SavedStars(v) { this.app.save.stars[this.levelIndex] = v; }
  get run() { return this.app.run; }
  get hud() { return this.app.hud; }

  StartLevel(index, keepCheckpoint) {
    if (!keepCheckpoint) { this.flagAt = -1; this.gotStars = 0; }
    if (!keepCheckpoint || index !== this.deathLevel) { this.deathXs = []; this.deathLevel = index; }
    this.levelIndex = index;
    this.Unload();
    const g = this.grid = Grid.parse(this.levelTexts[this.Def.file]);
    this.world = World.Fresh();
    this.buildTiles();
    this.buildAmbient();
    const hero = this.hero = new Player({ grid: g, x: g.Start.x, y: g.Start.y });
    this.ride = -1;
    this.ApplyPower(this.run.power);
    hero.onBump = (c, r) => this.Bump(c, r);
    hero.onJump = () => { this.squash = .18; Sound.Play('jump'); this.Dust(2, .9, 1.2); };
    hero.onLand = () => {
      const k = M.inv(6, Tune.MaxFall, hero.landSpeed);
      this.squash = -M.lerp(.1, .26, k);
      this.Dust(k > .5 ? 5 : 3, 1.4 + k, .8);
    };
    const spots = g.FlagSpots(this.Easy);
    if (this.flagAt >= spots.length) this.flagAt = spots.length - 1;
    if (this.flagAt >= 0) { hero.x = spots[this.flagAt].x; hero.y = spots[this.flagAt].y; }

    this.enemies = []; this.pickups = []; this.blocks = []; this.coinItems = []; this.springs = []; this.tops = []; this.snowBalls = [];
    this.stars = []; this.crumbles = []; this.gates = []; this.switches = []; this.belts = []; this.powerHints = []; this.lights = []; this.fx = [];
    let counted = 0;
    for (const { at, kind } of g.Enemies)
      if (!this.Easy || at.x >= g.MainW || counted++ % 2 === 0) this.AddEnemy(at, kind);
    if (this.Easy && g.Chase) g.Chase.speed *= .85;
    this.SleepNearMice();
    for (const c of g.Coins) this.coinItems.push({ at: c, on: true, room: c.x >= g.MainW });
    this.BuildMechanics();
    for (const [c, r, kind] of g.Blocks) {
      const hidden = kind === BK.HiddenCoin || kind === BK.HiddenLife;
      const box = { c, r, kind, used: false, bump: 0, shown: !hidden,
        art: kind === BK.Brick ? this.BrickArt : kind === BK.Grow ? 'block_power' : kind === BK.Animal ? 'block_animal' : 'block_coin' };
      this.blocks.push(box);
      if (kind === BK.Grow || kind === BK.Shield || kind === BK.Animal) this.powerHints.push(box);
    }
    for (const [c, r] of g.Springs) this.springs.push({ c, r, out: 0 });
    this.torches = g.Torches.map(([c, r]) => ({ x: c, y: r }));
    this.flags = spots.map(s => ({ at: s }));
    this.BuildGate();
    this.saws = g.Saws.slice();
    this.StartScroll();
    this.boss = null;
    if (g.HasBoss) {
      const giant = this.Def.terrain === 'snow';
      this.boss = new Boss({ grid: g, x: g.BossSpot.x, y: g.BossSpot.y, w: 2.7, h: 2.5, frost: giant });
      this.boss.onLand = () => this.BossLanded();
      this.boss.onThrow = n => this.GiantThrow(n);
    }
    this.look = 0; this.phase = Phase.Intro; this.phaseT = 0; this.freeze = 0; this.levelTime = 0; this.stompChain = 0; this.coinStreak = 0; this.coinStreakT = -9;
    this.bossWarned = false; this.heroGone = 0; this.growFlash = 0; this.inRoom = false; this.climbedHere = false; this.shake = 0; this.pendingDoor = false;
    this.squash = 0; this.heroAnim = 0; this.heroThrow = 0; this.climbAnim = 0; this.skidDust = 0; this.throwT = 0; this.lastDown = false;
    this.roomOpen = false; this.roomDone = false; this.roomTimer = 0; this.giantTold = false; this.squeakTold = false; this.mainClock = 0;
    this.helpOn = false; this.chaseOver = g.Chase && this.flagAt >= 0 && this.flags[this.flagAt].at.x >= g.Chase.end;
    this.rideAnim = 0; this.cartRoll = 0; this.bubbleT = 0; this.stormInit();
    this.SetCamBounds();
    this.camX = M.clamp(hero.x, this.camMin, this.camMax);
    this.camY = M.clamp(hero.y + 3, HalfH, this.camTop);
    const hud = this.hud;
    hud.Fade(0);
    hud.Banner((index === 0 ? HERO_NAME + '\n' : '') + 'שלב ' + levelCode(this.Def) + '\n' + this.Def.name);
    hud.BossBar(-1); hud.Timer(-1);
    hud.Stars(this.gotStars | this.SavedStars, g.Stars.length);
    const tip = index === 0 ? (Input.touch ? 'משמאל זזים    מימין קופצים ורצים' : 'זזים בחצים  ·  קפיצה ברווח  ·  ריצה ב-Shift  ·  הפסקה ב-Esc') : this.Def.tip;
    hud.Hint(8, tip);
    this.app.touchUi.show({ door: false, climb: false, thr: this.hero.shooter });
    Sound.Music(this.Def.music);
    if (keepCheckpoint && this.app.save.helper && this.NeedsHelp()) this.PlaceHelpBox();
    this.paused = false; this.acc = 0;
  }

  // ---- v2.10: a few quiet particles per sky; drawing only, with their own random numbers ----
  buildAmbient() {
    let seed = 7; const R = (a, b) => { seed = (seed * 16807) % 2147483647; return a + (seed / 2147483647) * (b - a); };
    const kinds = { hills: 'pollen', trees: 'light', desert: 'sand', dusk: 'sand', night: 'stars', ember: 'ember', snow: 'snow', sea: 'bubbles', mine: 'dust', clouds: 'light' };
    const kind = this.grid.Storm ? null : kinds[this.Def.sky];       // the sand storm of 2-1 stays exactly as it was
    this.motes = []; this.moteKind = kind;
    if (!kind) return;
    const count = { stars: 26, snow: 46, pollen: 18, light: 16, sand: 26, ember: 26, bubbles: 18 }[kind] || 18;
    this.moteArt = { stars: 'fx_star', snow: 'fx_flake', bubbles: 'fx_bubble', ember: 'fx_ember', sand: 'fx_sand', dust: 'fx_dust' }[kind] || 'fx_mote';
    for (let i = 0; i < count; i++) {
      const m = { x: R(0, 1), y: R(0, 1), vx: 0, vy: 0, size: .25, alpha: .5, phase: R(0, 6.3) };
      switch (kind) {
        case 'stars': m.y = R(.45, .98); m.size = R(.25, .5); m.alpha = .9; break;
        case 'snow': m.vx = R(-.012, .004); m.vy = R(-.05, -.03); m.size = R(.18, .38); m.alpha = .85; break;
        case 'pollen': m.vx = R(.004, .012); m.vy = R(-.004, .006); m.size = R(.18, .3); m.alpha = .55; break;
        case 'light': m.vx = R(-.004, .004); m.vy = R(.006, .014); m.size = R(.3, .55); m.alpha = .45; break;
        case 'sand': m.vx = R(-.05, -.025); m.vy = R(-.006, .004); m.size = R(.12, .22); m.alpha = .6; break;
        case 'ember': m.vx = R(-.006, .01); m.vy = R(.025, .05); m.size = R(.15, .3); m.alpha = .85; break;
        case 'bubbles': m.vx = R(-.003, .003); m.vy = R(.03, .055); m.size = R(.2, .42); m.alpha = .6; break;
        default: m.vx = R(-.006, .006); m.vy = R(-.004, .004); m.size = R(.15, .3); m.alpha = .4;
      }
      this.motes.push(m);
    }
  }

  drawAmbient(dt) {
    if (!this.motes || !this.motes.length) return;
    const k = this.moteKind, t = performance.now() / 1000, W = 2 * this.HalfW, H = 2 * HalfH;
    const drift = this.camX * .25 / W, lift = this.camY * .15 / H;
    for (const m of this.motes) {
      if (!this.paused) { m.x += m.vx * dt; m.y += m.vy * dt; }
      const wob = k === 'snow' || k === 'bubbles' || k === 'light' ? Math.sin(t * 1.3 + m.phase) * .006 : 0;
      const x = M.rep(m.x - drift + wob, 1); let y = M.rep(m.y - lift, 1);
      if (k === 'stars') y = m.y;
      let a = m.alpha;
      if (k === 'stars') a *= .35 + .65 * (.5 + .5 * Math.sin(t * 2.2 + m.phase * 3));
      else a *= Math.max(0, Math.min(1, Math.min(y, 1 - y) * 8));
      if (k === 'pollen' || k === 'light') a *= .6 + .4 * Math.sin(t * 1.7 + m.phase);
      View.center(this.moteArt, this.camX - this.HalfW + x * W, this.camY - HalfH + y * H, { scale: m.size, alpha: a });
    }
  }

  Unload() {
    this.grid = null; this.boss = null; Sound.WindStop();
    if (this.hud) { this.hud.BossTitle(null, null, 0); this.hud.StormShow(0, 0, 0, false); }
  }

  // ---- building ----

  buildTiles() {
    const g = this.grid, t = this.Def.terrain;
    this.solidArt = []; this.decorArt = []; this.fakeArt = [];
    for (let c = 0; c < g.W; c++) {
      const s = [], d = [], f = [];
      for (let r = 0; r < g.H; r++) {
        const ch = g.cells[c][r];
        s.push(ch === '#' ? `t_${t}_${g.GroundTile(c, r, '#')}` : ch === 'g' ? `t_stone_${g.GroundTile(c, r, 'g')}` : ch === 'X' ? 'block_planks' : null);
        f.push(ch === 'Q' ? `t_${t}_${g.GroundTile(c, r, 'Q')}` : null);
        d.push(s[r] || f[r] ? null : g.Decor(ch, c, r));
      }
      this.solidArt.push(s); this.decorArt.push(d); this.fakeArt.push(f);
    }
    this.fakeAlpha = 1;
  }

  AddEnemy(at, kind) {
    const e = new Enemy({ grid: this.grid, x: at.x, y: at.y, kind,
      w: kind === 'q' ? .9 : kind === 'm' ? .85 : .8, h: kind === 'q' ? .9 : kind === 'm' ? .45 : kind === 'z' ? .6 : .7 });
    e.Init();
    this.enemies.push(e);
    return e;
  }

  BuildGate() {
    const g = this.grid;
    this.gateX = g.GateX - .5; this.gateFloor = g.GateY | 0;
    this.torches.push({ x: this.gateX - 1, y: this.gateFloor }, { x: this.gateX + 1, y: this.gateFloor });
    this.gateOpen = !g.HasBoss;
  }

  BuildMechanics() {
    const g = this.grid;
    let starId = 0;
    for (const at of g.Stars) {
      const id = starId++;
      if ((this.gotStars >> id & 1) !== 0) continue;
      this.stars.push({ at, id, had: (this.SavedStars >> id & 1) !== 0, hidden: false });
    }
    for (let r = 0; r < g.H; r++)
      for (let c = 0; c < g.W; c++) {
        const ch = g.At(c, r);
        if (ch === 'u') this.crumbles.push({ c, r, t: 0, down: false });
        else if (ch === '{' || ch === '}') this.belts.push({ c, r, left: ch === '{' });
        else if (ch === 'a' || ch === 'A') this.gates.push({ c, r, kind: ch });
      }
    this.switches = g.Switches.map(([c, r]) => ({ c, r }));
    this.lights = g.RoomLights.map(at => ({ at, lit: false }));
    this.water = !!(g.Tide || g.Flood || g.RoomPool);
    this.windShown = g.Winds.some(w => !w.storm);
    if (this.windShown) this.streaks = Array.from({ length: 26 }, () => ({ ox: Math.random() * 40, oy: Math.random() }));
  }

  get BrickArt() { return this.Def.terrain === 'snow' ? 'ice' : 'bricks_brown'; }

  SetCamBounds() {
    const g = this.grid, half = this.HalfW;
    if (this.inRoom) { this.camMin = g.RoomStart + half; this.camMax = Math.max(this.camMin, g.W - half); }
    else { this.camMin = half; this.camMax = Math.max(half, g.MainW - half); }
    this.camTop = Math.max(HalfH, (this.inRoom ? g.RoomH : g.H) - HalfH);
  }

  // ---- the loop ----

  Update(dt) {
    if (!this.grid || this.paused) return;
    const live = Input.read();
    this.latched.jump = this.latched.jump || live.jumpPressed;
    this.latched.run = this.latched.run || live.runPressed;
    this.latched.thr = this.latched.thr || live.throwPressed;
    this.pad = live;
    const step = 1 / Tune.SimHz;
    this.acc += Math.min(dt, .1);
    while (this.acc >= step && this.grid) {
      this.acc -= step;
      this.Sim(step);
      this.latched.jump = this.latched.run = this.latched.thr = false;
    }
    if (this.grid) this.Draw(dt);
  }

  Sim(dt) {
    this.simT += dt;
    const input = Object.assign({}, this.pad, { jumpPressed: this.latched.jump, runPressed: this.latched.run, throwPressed: this.latched.thr });
    const g = this.grid, hero = this.hero, hud = this.hud;
    if (this.phase === Phase.Intro) {
      this.phaseT += dt;
      if (this.phaseT > 1.3) { this.phase = Phase.Play; hud.Banner(''); }
      return;
    }
    if (this.phase === Phase.Won) {
      this.phaseT += dt; hero.vx = 0;
      hero.x = M.toward(hero.x, g.GateX, 3 * dt);
      if (Math.abs(hero.x - g.GateX) < .05) this.heroGone = Math.min(1, this.heroGone + dt * 3);
      if (this.phaseT > 1.2 && input.jumpPressed || this.phaseT > 7) this.app.LevelDone();
      return;
    }
    if (this.phase === Phase.BossIntro) { this.StepBossIntro(dt, input); return; }
    if (this.phase === Phase.Door) {
      this.phaseT += dt;
      hud.Fade(1 - Math.abs(this.phaseT - .25) / .25);
      if (this.phaseT >= .25 && this.pendingDoor) { this.pendingDoor = false; this.UseDoor(); }
      if (this.phaseT >= .5) { this.phase = Phase.Play; hud.Fade(0); }
      return;
    }
    if (this.freeze > 0) { this.freeze -= dt; return; }
    if (this.phase === Phase.Dying) {
      this.phaseT += dt;
      hero.Step(dt, Input.empty());
      hud.Fade(M.clamp01((this.phaseT - 1.5) / .4));
      if (this.phaseT > 1.9) this.AfterDeath();
      return;
    }
    this.levelTime += dt;
    hud.Shield(this.run.shield);
    const switchWas = this.world.sw;
    World.Step(g, this.world, hero, dt, input);
    if (this.world.sw !== switchWas) Sound.Play('bump');
    const wall = this.CamLeft + hero.w / 2;
    if (hero.x < wall) { hero.x = wall; if (hero.vx < 0) hero.vx = 0; }
    if (this.Scrolling && hero.x > this.CamLeft + 2 * this.HalfW - hero.w / 2) { hero.x = this.CamLeft + 2 * this.HalfW - hero.w / 2; if (hero.vx > 0) hero.vx = 0; }
    if (this.Crushed()) { this.ForceDie(); return; }
    if (hero.grounded) this.stompChain = 0;
    if ((input.runPressed || input.throwPressed) && hero.shooter) this.Throw();
    this.StepCamera(dt);
    this.StepEnemies(dt);
    this.StepBoss(dt);
    this.StepSnowBalls(dt);
    this.StepItems(dt);
    this.StepHelp();
    this.StepTops(dt);
    this.input0 = input;
    this.StepCells();
    this.StepRide();
    this.StepCrumbles(dt);
    this.StepRoom(dt);
    if (hero.y < -2.5) this.ForceDie();
    if (World.Drowned(g, this.world, hero) || World.Caught(g, this.world, hero)) this.ForceDie();
    if (this.phase !== Phase.Play) return;

    for (let i = this.flags.length - 1; i > this.flagAt && !this.inRoom; i--) {
      const spot = this.flags[i].at;
      if ((g.MainW >= 60 && hero.x < spot.x) || hero.y < spot.y - 1) continue;
      this.flagAt = i; Sound.Play('magic');
      hud.Hint(2.5, 'נקודת ביקורת!');
    }
    if (hero.grounded && input.down && !this.lastDown) this.TryDoor();
    this.lastDown = input.down;
    const nearDoor = !this.inRoom ? g.HasDoor && Math.abs(hero.x - g.Door.x) < 1.5 : g.HasRoomDoor && Math.abs(hero.x - g.RoomDoor.x) < 1.5;
    if (nearDoor) hud.Hint(.5, Input.touch ? 'כפתור החץ - נכנסים לדלת' : 'חץ למטה - נכנסים לדלת');
    const nearLadder = this.NearLadder();
    if (hero.climbing) this.climbedHere = true;
    if (nearLadder && !hero.climbing && !this.climbedHere && !nearDoor) hud.Hint(.5, Input.touch ? 'כפתור החץ למעלה - מטפסים' : 'חץ למעלה - מטפסים');
    this.app.touchUi.show({ door: nearDoor || nearLadder && (hero.climbing || this.OnLadderTop), climb: nearLadder, thr: hero.shooter });
    const gateOpen = !this.boss || !this.boss.alive;
    if (gateOpen && !this.inRoom && g.AtGate(hero)) this.Win();
  }

  get OnLadderTop() { return this.hero.grounded && this.grid.LadderTop(M.fl(this.hero.x), M.fl(this.hero.y - .05)); }
  NearLadder() {
    const h = this.hero;
    if (h.climbing || this.OnLadderTop) return true;
    const c = M.fl(h.x);
    for (let dc = -1; dc <= 1; dc++)
      for (let r = M.fl(h.y) - 1; r <= M.fl(h.Top) + 2; r++) if (this.grid.Climbable(c + dc, r)) return true;
    return false;
  }

  TryDoor() {
    const g = this.grid, h = this.hero;
    if (g.HasDoor && !this.inRoom && Math.abs(h.x - g.Door.x) < .6) this.EnterDoor();
    else if (g.HasRoomDoor && this.inRoom && Math.abs(h.x - g.RoomDoor.x) < .6) this.EnterDoor();
  }
  EnterDoor() { this.phase = Phase.Door; this.phaseT = 0; this.pendingDoor = true; Sound.Play('magic'); }
  UseDoor() {
    const g = this.grid, h = this.hero;
    this.inRoom = !this.inRoom;
    if (this.inRoom) { this.mainClock = this.world.t; this.world.t = 0; this.Found(0); } else this.world.t = this.mainClock;
    const to = this.inRoom ? g.RoomDoor : g.Door;
    h.x = to.x; h.y = to.y; h.vx = 0; h.vy = 0;
    this.SetCamBounds();
    this.camX = M.clamp(h.x, this.camMin, this.camMax);
    this.camY = M.clamp(h.y + 3, HalfH, this.camTop);
    if (this.inRoom) this.RoomBegin(); else { this.hud.Timer(-1); this.roomOpen = false; }
  }

  StepCamera(dt) {
    const h = this.hero;
    const want = h.vx > 1 ? Tune.CamLookAhead : 0;
    this.look = M.toward(this.look, want, Tune.CamLookSpeed * dt);
    const target = h.x + this.look;
    const next = this.camX + (target - this.camX) * (1 - Math.exp(-Tune.CamFollow * dt));
    this.SetCamBounds();
    this.camX = M.clamp(next, this.camMin, this.camMax);
    if (this.Scrolling) { this.StepScroll(dt); this.camX = M.clamp(this.scrollX + this.HalfW, this.camMin, this.camMax); }
    const wantY = h.y + 2.5;
    this.camY += (wantY - this.camY) * (1 - Math.exp(-(wantY < this.camY ? 9 : 5) * dt));
    this.camY = M.clamp(this.camY, HalfH, this.camTop);
  }

  // ---- enemies ----

  Stomped() {
    this.hero.Stomped(this.pad.jumpHeld);
    this.stompChain++;
    this.run.score += 100 << Math.min(this.stompChain, 5);
    this.freeze = .07; this.shake = Math.max(this.shake, .12);
    Sound.Play('stomp'); Input.buzz(25);
  }
  KillFlying(e, by) {
    if (!e.alive) return;
    if (e.frozen > 0) { e.frozen = 0; this.DropIce(e, true); }
    e.alive = false; e.flying = true; e.vy = 9; e.vx = by * 3;
    this.run.score += 200;
    Sound.Play('stomp');
  }
  StepEnemies(dt) {
    const h = this.hero, g = this.grid;
    const wake = this.camX + this.HalfW + 2;
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (!e.awake) { e.awake = e.x < wake && Math.abs(e.y - this.camY) < HalfH + 3; if (!e.awake) continue; }
      if (e.frozen > 0) { e.frozen -= dt; if (e.frozen <= 0) this.Thaw(e); continue; }
      e.thawT = Math.max(0, e.thawT - dt);
      if (e.asleep) { e.t += dt; if (M.fl(e.t * 1.2) !== M.fl((e.t - dt) * 1.2)) this.Snore(e); }
      else e.Step(dt * this.Pace, h.x);
      if (e.kind === 'z' && e.alive && !e.scared && this.MouseHears(e)) this.Squeak(e);
      if (e.y < -3 || !e.alive && !e.flying && e.flat <= 0) { this.enemies.splice(i, 1); continue; }
      if (!e.alive) continue;
      if (e.kind === 'n' && e.state === 2)
        for (const o of this.enemies) if (o !== e && o.alive && o.Out && e.Overlaps(o)) this.KillFlying(o, e.dir);
      if (!e.Out || !h.Overlaps(e)) continue;
      const stomp = h.vy < 0 && h.y > e.y + e.h * .35;
      if (e.thawT > 0 && !stomp) continue;
      if (!stomp && this.Charging && e.kind !== 'z') { this.KillFlying(e, h.facing); this.shake = Math.max(this.shake, .15); continue; }
      if (e.kind === 'z') {
        if (stomp) { e.alive = false; e.flat = .45; this.Stomped(); }
        else if (!e.scared) this.Squeak(e);
        continue;
      }
      if (e.asleep) e.asleep = false;
      if (e.kind === 'p') this.Hurt();
      else if (e.kind === 'n' && e.state === 1) {
        e.state = 2; e.dir = h.x < e.x ? 1 : -1; e.safe = .25;
        if (stomp) this.Stomped(); else Sound.Play('bump');
      } else if (e.kind === 'n' && e.state === 2) {
        if (stomp) { e.state = 1; e.shellT = 6; this.Stomped(); }
        else if (e.safe <= 0) this.Hurt();
      } else if (stomp) {
        if (e.kind === 'n') { e.state = 1; e.shellT = 6; }
        else if (e.kind === 'q') this.BecomeBlock(e);
        else if (e.kind === 'y' || e.kind === 'J') { e.alive = false; e.flying = true; e.vy = 0; }
        else { e.alive = false; e.flat = .45; }
        this.Stomped();
      } else this.Hurt();
    }
  }
  SleepNearMice() {
    const g = this.grid;
    for (const m of this.enemies)
      if (m.kind === 'z' && !m.scared)
        for (const e of this.enemies)
          if (e.kind !== 'z' && e.kind !== 'm' && e.kind !== 'y' && Math.abs(e.x - m.x) < Enemy.MouseWakes && Math.abs(e.y - m.y) < 6 && (e.x >= g.MainW) === (m.x >= g.MainW)) e.asleep = true;
  }
  MouseHears(m) {
    const h = this.hero, g = this.grid;
    if (!m.awake || this.phase !== Phase.Play) return false;
    const running = Math.abs(h.vx) > Tune.WalkSpeed + .4;
    return running && Math.abs(h.x - m.x) < Enemy.MouseHears && Math.abs(h.y - m.y) < 4 && (h.x >= g.MainW) === (m.x >= g.MainW);
  }
  Squeak(m) {
    m.scared = true; m.dir = this.hero.x < m.x ? 1 : -1;
    Sound.Play('select', 1, 1.9);
    this.AddFx('bubble', m.x, m.y + 1.1, 0, 2.5, .5, 0, .25);
    let woke = 0;
    for (const e of this.enemies)
      if (e.asleep && Math.abs(e.x - m.x) < Enemy.MouseWakes && Math.abs(e.y - m.y) < 6) { e.asleep = false; e.awake = true; woke++; }
    if (!this.squeakTold) { this.squeakTold = true; this.hud.Hint(3, woke > 0 ? 'העכבר צייץ והעיר את כולם!' : 'העכבר צייץ וברח'); }
  }
  Snore(e) { this.AddFx('bubble', e.x + .3, e.y + e.h + .2, .4, 1.2, .9, 0, .12); }
  BecomeBlock(e) {
    e.alive = false; e.flat = Infinity; e.vx = 0;
    e.block = new Platform(e.x, e.y + 1, 0, 0, 1, 0, 1);
    this.grid.Platforms.push(e.block);
    Sound.Play('brick', .7);
  }
  Freeze(e) {
    e.frozen = 5; e.vx = 0; e.vy = 0;
    e.ice = new Platform(e.x, e.y + 1, 0, 0, 1, 0, 1);
    this.grid.Platforms.push(e.ice);
    this.run.score += 200;
    Sound.Play('freeze');
  }
  Thaw(e) { e.frozen = 0; e.thawT = .6; this.DropIce(e, false); }
  DropIce(e, loud) {
    if (!e.ice) return;
    const P = this.grid.Platforms; P.splice(P.indexOf(e.ice), 1);
    if (this.hero.on === e.ice) this.hero.on = null;
    for (let i = 0; i < 4; i++) this.AddFx('ice', e.x, e.y + .5, (i % 2 * 2 - 1) * rnd(2, 4), rnd(5, 9), .5, 34, .3);
    e.ice = null;
    Sound.Play('shatter', loud ? 1 : .6);
  }

  // ---- bosses ----

  StepBoss(dt) {
    const b = this.boss, h = this.hero;
    if (!b) return;
    if (!b.awake) { if (h.x > b.x - 16) this.StartBossIntro(); return; }
    b.Step(dt * (this.Easy ? .85 : 1), h.x);
    if (!b.alive) return;
    if (b.Warning && !this.bossWarned) Sound.Play('bump', 1, .55);
    this.bossWarned = b.Warning;
    if (h.Overlaps(b)) {
      const stomp = h.vy < 0 && h.y > b.y + b.h * .55;
      if (stomp && !b.Open) {
        h.Stomped(true); Sound.Play('bump', 1, .7);
        if (!this.giantTold) { this.giantTold = true; this.hud.Hint(3, 'רק כשהענק תקוע אחרי זריקה'); }
      } else if (stomp) {
        h.Stomped(true); Sound.Play('stomp');
        if (b.hurt <= 0) this.DamageBoss(2);
      } else if (b.frost && b.stuck > 0) { }
      else if (b.hurt <= .9) this.Hurt();
    }
  }
  DamageBoss(n) {
    const b = this.boss;
    b.hp -= n; b.hurt = 1.2; b.stuck = 0;
    this.freeze = .12; this.shake = Math.max(this.shake, .35);
    this.run.score += 500;
    this.hud.BossBar(Math.max(0, b.hp) / Boss.MaxHp, this.Def.name);
    Sound.Play('hurt');
    if (b.hp <= 0) {
      b.alive = false; b.vy = 12;
      this.run.score += 5000;
      for (const e of this.enemies) this.KillFlying(e, 1);
      for (const s of this.snowBalls) s.gone = true;
      this.gateOpen = true;
      Sound.Music(null); Sound.Play('win');
      this.hud.BossBar(-1);
    }
  }
  BossLanded() {
    const b = this.boss;
    this.shake = .3; Sound.Play('brick');
    if (!b.frost && b.landings % 2 === 0 && this.enemies.length < 3) {
      const e = this.AddEnemy({ x: b.x + b.dir * 2, y: b.y }, b.hp <= 3 ? 'p' : 'e');
      e.dir = b.dir; e.awake = true;
    }
  }
  GiantThrow(count) {
    const b = this.boss, h = this.hero;
    Sound.Play('throw', 1, .6);
    for (let i = 0; i < count; i++) {
      const flight = i === 0 ? 1 : .75;
      const aim = h.x + (i === 0 ? 0 : -b.dir * 2.5);
      const sx = b.x + b.dir * 1.2, sy = b.y + b.h - .4;
      const drop = sy - (h.y + .2);
      this.snowBalls.push(new SnowBall({ grid: this.grid, x: sx, y: sy, w: .7, h: .7,
        vx: M.clamp((aim - sx) / flight, -11, 11), vy: (30 * flight * flight / 2 - drop) / flight }));
    }
  }
  StepSnowBalls(dt) {
    for (let i = this.snowBalls.length - 1; i >= 0; i--) {
      const b = this.snowBalls[i];
      if (!b.gone) b.Step(dt);
      if (!b.gone && this.hero.Overlaps(b)) { this.Hurt(); b.gone = true; }
      if (!b.gone) continue;
      for (let k = 0; k < 4; k++) this.AddFx('t_snow_block', b.x, b.y + .3, (k - 1.5) * 2.5, 5 + k % 2 * 2, .45, 34, .3);
      Sound.Play('brick', .5, 1.4);
      this.snowBalls.splice(i, 1);
    }
  }
  StartBossIntro() {
    const b = this.boss;
    b.awake = true; this.phase = Phase.BossIntro; this.phaseT = 0; this.introLanded = false;
    b.dir = this.hero.x < b.x ? -1 : 1;
    this.hero.vx = 0;
    this.hud.Hint(0, '');
    Sound.Music(this.Def.bossMusic);
    Sound.Play('bump', 1, .45);
  }
  StepBossIntro(dt, input) {
    this.phaseT += dt;
    World.Step(this.grid, this.world, this.hero, dt, Input.empty());
    const T = 2.6;
    const mid = M.lerp(this.hero.x, this.boss.x, .6);
    const want = this.phaseT < T - .55 ? mid : this.hero.x;
    this.SetCamBounds();
    this.camX = M.clamp(this.camX + (want - this.camX) * (1 - Math.exp(-4 * dt)), this.camMin, this.camMax);
    if (!this.introLanded && this.phaseT >= 1.15) {
      this.introLanded = true; this.shake = .45;
      Sound.Play('brick'); Sound.Play('bump', 1, .6); Input.buzz(90);
    }
    const alpha = M.clamp01((this.phaseT - .7) / .3) * M.clamp01((T - this.phaseT) / .4);
    this.hud.BossTitle(this.Def.name, this.Def.bossTitle, alpha);
    if (this.phaseT >= T || this.phaseT > .8 && input.jumpPressed) {
      this.phase = Phase.Play; this.phaseT = 0;
      this.hud.BossTitle(null, null, 0);
      this.hud.BossBar(Math.max(0, this.boss.hp) / Boss.MaxHp, this.Def.name);
    }
  }

  // ---- the sevivon ----

  Throw() {
    if (this.tops.length >= 2 || this.throwT > this.simT) return;
    this.throwT = this.simT + .22;
    const h = this.hero, frost = this.run.power >= 3;
    this.tops.push(new Sevivon({ grid: this.grid, x: h.x + h.facing * .5, y: h.y + Math.min(.5, h.h / 2), w: .5, h: .5, dir: h.facing, vy: 3, frost }));
    this.heroThrow = .2;
    Sound.Play('throw');
  }
  StepTops(dt) {
    const b = this.boss;
    for (let i = this.tops.length - 1; i >= 0; i--) {
      const d = this.tops[i];
      d.Step(dt);
      for (const e of this.enemies)
        if (e.alive && e.awake && e.Out && d.Hits(e)) {
          if (d.frost && e.frozen <= 0) this.Freeze(e); else this.KillFlying(e, d.dir);
          d.gone = true; break;
        }
      if (b && b.alive && b.awake && d.Hits(b)) {
        if (b.hurt <= 0 && b.Open) this.DamageBoss(1); else if (b.frost) Sound.Play('bump', .6, 1.3);
        d.gone = true;
      }
      for (const s of this.snowBalls) if (!s.gone && d.Hits(s)) { s.gone = true; d.gone = true; }
      if (d.gone) {
        this.AddFx(d.frost ? 'sevivon_frost' : 'sevivon', d.x, d.y, -d.dir * 2, 6, .4, 34, 1);
        this.tops.splice(i, 1);
      }
    }
  }

  // ---- items ----

  near(at) { const h = this.hero; return Math.abs(at.x - h.x) < h.w / 2 + .35 && at.y > h.y - .35 && at.y < h.Top + .35; }
  StepItems(dt) {
    const g = this.grid;
    for (let i = this.coinItems.length - 1; i >= 0; i--) {
      const c = this.coinItems[i];
      if (!c.on || !this.near(c.at)) continue;
      this.AddCoin();
      if (c.room && g.RoomCoins) c.on = false; else this.coinItems.splice(i, 1);
    }
    for (let i = this.stars.length - 1; i >= 0; i--) {
      const c = this.stars[i];
      if (c.hidden || !this.near(c.at)) continue;
      this.gotStars |= 1 << c.id;
      this.SavedStars = this.SavedStars | (1 << c.id);
      this.app.save.write();
      this.run.score += 2000;
      Sound.Play('gem'); Input.buzz(40);
      this.AddFx('star', c.at.x, c.at.y, 0, 8, .6, 20, 1);
      this.stars.splice(i, 1);
      this.hud.Stars(this.gotStars | this.SavedStars, g.Stars.length);
      if (this.roomOpen && c.at.x >= g.MainW) { this.roomOpen = false; this.hud.Timer(-1); }
    }
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const k = this.pickups[i];
      k.Step(dt);
      if (k.y < -3) { this.pickups.splice(i, 1); continue; }
      if (k.rise <= 0 && this.hero.Overlaps(k)) { this.pickups.splice(i, 1); this.Collect(k.type); }
    }
    for (const b of this.blocks) b.bump = Math.max(0, b.bump - dt);
    for (const s of this.springs) s.out = Math.max(0, s.out - dt);
  }
  Collect(type) {
    this.run.score += 1000;
    if (type === 'life') { this.run.lives++; Sound.Play('gem'); return; }
    if (type === 'ride') { if (this.ride < 0) this.Mount(this.AnimalOfLevel); else Sound.Play('gem'); return; }
    Sound.Play('power'); Input.buzz(60);
    if (type === 'shield') {
      if (!this.run.shield) this.hud.Hint(4, 'בועת מגן! היא תספוג פגיעה אחת');
      this.run.shield = true;
      return;
    }
    const want = type === 'frost' ? 3 : type === 'shoot' ? 2 : 1;
    if (this.run.power >= want) return;
    this.ApplyPower(want);
    this.freeze = .5; this.growFlash = .5;
    const how = Input.touch ? 'כפתור הזריקה זורק סביבון' : 'Shift זורק סביבון';
    this.hud.Hint(5, want === 1 ? 'גדלת! קופסת קריאה נוספת תיתן סביבון' : want === 2 ? 'יש סביבון! ' + how : 'סביבון כפור! אויב שנפגע קופא, ואפשר לעמוד עליו');
  }
  ApplyPower(p) {
    this.run.power = p;
    this.hero.SetBig(p > 0 || this.ride >= 0);
    this.hero.shooter = p >= 2;
    this.hud.Power(p);
  }
  static GrowHint(p) { return p === 0 ? 'gem_blue' : p === 1 ? 'sevivon' : 'sevivon_frost'; }
  static GrowGift(p) { return p === 0 ? 'grow' : p === 1 ? 'shoot' : 'frost'; }

  StepCells() {
    const g = this.grid, h = this.hero;
    const hit = World.SpringAt(g, h);
    if (hit >= 0) {
      h.Launch(World.SpringSpeed); this.springs[hit].out = .25; Sound.Play('spring');
      if (this.levelIndex === 0 && !this.input0.jumpHeld) this.hud.Hint(3, 'החזיקו קפיצה על הקפיץ כדי לעוף גבוה');
    }
    const c0 = M.fl(h.Left + .15), c1 = M.fl(h.Right - .15), r0 = M.fl(h.y + .1), r1 = M.fl(h.Top - .1);
    for (let r = r0; r <= r1; r++)
      for (let c = c0; c <= c1; c++) {
        if (g.Deadly(c, r)) { this.ForceDie(); return; }
        else if (g.Hazard(c, r) && !(this.ride === 1 && g.Spike(c, r))) this.Hurt();
      }
  }
  AddCoin() {
    this.run.coins++; this.run.score += 100;
    this.coinStreak = this.simT - this.coinStreakT < .5 ? Math.min(this.coinStreak + 1, 12) : 0;
    this.coinStreakT = this.simT;
    Sound.Play('coin', .7, Math.pow(2, this.coinStreak / 12));
    if (this.run.coins >= 100) { this.run.coins -= 100; this.run.lives++; Sound.Play('gem'); }
  }
  Bump(c, r) {
    for (const e of this.enemies)
      if (e.alive && e.grounded && Math.abs(e.x - (c + .5)) < .9 && Math.abs(e.y - (r + 1)) < .1) this.KillFlying(e, 1);
    for (const b of this.blocks) {
      if (b.c !== c || b.r !== r) continue;
      if (b.kind === BK.Brick) {
        if (this.hero.big) this.BreakBrick(b); else { b.bump = .16; Sound.Play('bump'); }
        return;
      }
      b.bump = .16;
      if (b.used) { Sound.Play('bump'); return; }
      b.used = true; b.shown = true; b.art = 'block_empty';
      if (b.kind === BK.HiddenCoin || b.kind === BK.HiddenLife) {
        this.grid.Reveal(c, r); this.run.secrets++;
        const hidden = this.grid.Blocks.filter(k => k[2] === BK.HiddenCoin || k[2] === BK.HiddenLife);
        this.Found(1 + hidden.findIndex(k => k[0] === c && k[1] === r));
      }
      if (b.kind === BK.Grow) this.Spawn(Game.GrowGift(this.run.power), c, r);
      else if (b.kind === BK.Shield) this.Spawn('shield', c, r);
      else if (b.kind === BK.Animal) this.Spawn('ride', c, r);
      else if (b.kind === BK.Life || b.kind === BK.HiddenLife) this.Spawn('life', c, r);
      else { this.AddCoin(); this.AddFx('coin_gold', c + .5, r + 1, 0, 11, .5, 34, 1); }
      return;
    }
    Sound.Play('bump', .5);
  }
  BreakBrick(b) {
    this.grid.Clear(b.c, b.r);
    this.blocks.splice(this.blocks.indexOf(b), 1);
    this.run.score += 50;
    for (let i = 0; i < 4; i++) this.AddFx(this.BrickArt, b.c + .5, b.r + .5, (i % 2 * 2 - 1) * rnd(2, 4), rnd(6, 11), .7, 34, .35);
    Sound.Play(this.Def.terrain === 'snow' ? 'shatter' : 'brick');
  }
  Found(bit) {
    const s = this.app.save;
    if (bit < 0 || ((s.found[this.levelIndex] || 0) >> bit & 1) !== 0) return;
    s.found[this.levelIndex] = (s.found[this.levelIndex] || 0) | (1 << bit);
    s.write();
  }
  Spawn(type, c, r) {
    const art = type === 'grow' ? 'gem_blue' : type === 'shoot' ? 'gem_red' : type === 'frost' ? 'sevivon_frost' : type === 'shield' ? 'bubble' : type === 'ride' ? `ride_${ANIMALS[this.AnimalOfLevel]}_stand` : 'heart';
    const p = new Pickup({ grid: this.grid, x: c + .5, y: r, w: .8, h: .8 });
    p.type = type; p.art = art; p.scale = type === 'shield' ? .55 : type === 'ride' ? .7 : 1;
    this.pickups.push(p);
    Sound.Play('magic');
  }

  // ---- hurt and death ----

  Hurt() {
    const h = this.hero;
    if (h.invuln > 0 || this.phase !== Phase.Play) return;
    this.hits++;
    Input.buzz(120);
    if (this.ride >= 0) {
      this.Dismount(true);
      h.invuln = Tune.Invulnerable; this.freeze = .2; this.shake = Math.max(this.shake, .2);
      Sound.Play('hurt');
      return;
    }
    if (this.run.shield) {
      this.run.shield = false;
      h.invuln = Tune.Invulnerable; this.freeze = .15; this.shake = Math.max(this.shake, .2);
      Sound.Play('pop');
      for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; this.AddFx('bubble', h.x, h.y + h.h / 2, Math.cos(a) * 5, Math.sin(a) * 5, .3, 0, .18); }
      return;
    }
    if (h.big) {
      this.ApplyPower(this.run.power - 1);
      h.invuln = Tune.Invulnerable; this.freeze = .3; this.growFlash = .3;
      Sound.Play('shrink');
    } else this.ForceDie();
  }
  ForceDie() {
    if (this.phase !== Phase.Play) return;
    const h = this.hero;
    this.Dismount(false);
    this.phase = Phase.Dying; this.phaseT = 0; this.deaths++;
    this.deathXs.push(h.x);
    h.dead = true; h.vy = h.y < 0 ? 17 : 13; h.vx = 0;
    this.freeze = .25;
    this.run.power = 0; this.run.shield = false;
    Input.buzz(250);
    this.hud.Timer(-1);
    Sound.Music(null); Sound.Play('lose');
  }
  AfterDeath() {
    this.run.lives--;
    if (this.run.lives <= 0) { this.app.GameOver(); return; }
    this.StartLevel(this.levelIndex, true);
  }
  Win() {
    this.phase = Phase.Won; this.phaseT = 0;
    this.run.score += 1000 + (this.hero.big ? 500 : 0);
    Sound.Music(null); Sound.Play('win');
    let found = 0;
    for (let b = this.gotStars | this.SavedStars; b !== 0; b >>= 1) found += b & 1;
    const s = this.app.save;
    const tenths = Math.max(1, Math.round(this.levelTime * 10)), best = s.bestTime[this.levelIndex] || 0;
    const newBest = best === 0 || tenths < best;
    if (newBest) s.bestTime[this.levelIndex] = tenths;
    const time = '\nזמן ' + timeText(this.levelTime) + (newBest ? (best === 0 ? '' : '    שיא חדש!') : '    שיא ' + timeText(best / 10));
    this.hud.Banner(`השלב הושלם!\nניקוד ${this.run.score}    כוכבים ${found}/3` + time);
  }

  // ---- the smart helper ----

  SpotOf(x) { const g = this.grid; return g.HasBoss && x > g.BossSpot.x - 18 ? g.BossSpot.x : x; }
  NeedsHelp() {
    for (const x of this.deathXs) {
      const spot = this.SpotOf(x);
      if (spot < this.hero.x - 1) continue;
      let n = 0;
      for (const y of this.deathXs) if (Math.abs(this.SpotOf(y) - spot) < 3) n++;
      if (n >= 3) return true;
    }
    return false;
  }
  PlaceHelpBox() {
    const h = this.hero, g = this.grid, y = h.y + .9;
    let x = h.x;
    for (const dx of [1.6, -1.6, 2.6, 0])
      if (!g.Solid(M.fl(h.x + dx), M.fl(y)) && !g.Solid(M.fl(h.x + dx), M.fl(h.y + .1))) { x = h.x + dx; break; }
    this.helpAt = { x, y }; this.helpOn = true;
    this.hud.Hint(5, 'קופסת עזרה! גדילה ובועת מגן. אפשר לכבות אותה בהגדרות');
  }
  StepHelp() {
    const h = this.hero, a = this.helpAt;
    if (!this.helpOn) return;
    if (Math.abs(a.x - h.x) > h.w / 2 + .45 || a.y < h.y - .45 || a.y > h.Top + .45) return;
    this.helpOn = false;
    for (let i = 0; i < 4; i++) this.AddFx('help_box', a.x, a.y, (i % 2 * 2 - 1) * rnd(2, 4), rnd(5, 9), .5, 34, .35);
    if (this.run.power === 0) this.Collect('grow');
    this.Collect('shield');
  }

  // ---- riding ----

  get AnimalOfLevel() { return M.clamp(this.Def.world - 1, 0, 3); }
  get Sliding() { return this.ride === 2 && this.hero.grounded && Math.abs(this.hero.vx) > Tune.WalkSpeed + .3; }
  get Charging() { return !this.hero.dead && (this.ride === 0 && Math.abs(this.hero.vx) > 2 || this.Sliding); }
  Mount(kind) {
    this.ride = kind;
    this.hero.SetBig(true);
    this.hero.jumpScale = kind === 1 ? 1.18 : 1;
    this.hero.glide = kind === 3;
    Sound.Play('power'); Sound.Play('jump-high', .5);
    this.freeze = .3; this.growFlash = 0;
    this.hud.Hint(5, ANIMAL_NAMES[kind] + '!  ' + ANIMAL_TIPS[kind]);
  }
  Dismount(runOff) {
    if (this.ride < 0) return;
    if (runOff) this.AddFx(`ride_${ANIMALS[this.ride]}_walk_a`, this.hero.x, this.hero.y + .6, -this.hero.facing * 5, 8, .9, 30, 1);
    this.ride = -1;
    this.hero.jumpScale = 1; this.hero.glide = false;
    this.hero.SetBig(this.run.power > 0);
  }
  StepRide() {
    if (this.ride < 0) return;
    const h = this.hero;
    if (h.climbing) { this.Dismount(true); this.hud.Hint(3, 'החיה לא מטפסת. היא חזרה הביתה'); return; }
    if (!this.Sliding) return;
    const c = M.fl(h.x + h.facing * (h.w / 2 + .12));
    for (let r = M.fl(h.y + .1); r <= M.fl(h.Top - .1); r++) {
      const b = this.blocks.find(k => k.c === c && k.r === r && k.kind === BK.Brick);
      if (b) this.BreakBrick(b);
    }
  }

  // ---- crumbling ledges ----

  StepCrumbles(dt) {
    const h = this.hero, g = this.grid;
    for (const k of this.crumbles) {
      const stood = h.grounded && !h.on && M.fl(h.y - .05) === k.r && h.Left < k.c + 1 && h.Right > k.c;
      if (k.down) {
        k.t -= dt;
        const clear = !(h.Left < k.c + 1 && h.Right > k.c && h.y < k.r + 1 && h.Top > k.r);
        if (k.t <= 0 && clear) { k.down = false; k.t = 0; g.Restore(k.c, k.r, 'u'); }
      } else if (k.t > 0 || stood) {
        k.t += dt;
        if (k.t >= World.CrumbleDelay) {
          k.down = true; k.t = World.CrumbleBack; g.Clear(k.c, k.r);
          this.AddFx('block_crumble', k.c + .5, k.r + .5, 0, -1, .8, 34, 1);
          Sound.Play('brick', .6);
        }
      }
    }
  }

  // ---- bonus rooms ----

  get RoomStar() { return this.stars.find(s => s.at.x >= this.grid.MainW); }
  RoomBegin() {
    const g = this.grid, star = this.RoomStar;
    if (!star) { this.hud.Hint(3, 'את הכוכב של החדר כבר לקחת'); return; }
    this.roomDone = false; this.roomOpen = true; this.roomTimer = g.RoomSeconds;
    star.hidden = g.RoomCoins || g.RoomLamps || g.RoomStomp;
    for (const c of this.coinItems) if (c.room && g.RoomCoins) c.on = true;
    if (g.RoomMode === 'sneak') {
      this.enemies = this.enemies.filter(e => e.x < g.MainW);
      for (const { at, kind } of g.Enemies) if (at.x >= g.MainW) this.AddEnemy(at, kind);
      this.SleepNearMice();
    }
    if (g.RoomStomp && !this.enemies.some(e => e.alive && e.x >= g.MainW))
      for (const { at, kind } of g.Enemies) if (at.x >= g.MainW) this.AddEnemy(at, kind);
    this.hud.Hint(4, this.Def.roomTip);
    if (this.roomTimer > 0) this.hud.Timer(this.roomTimer);
  }
  StepRoom(dt) {
    if (!this.inRoom || !this.roomOpen) return;
    const g = this.grid, star = this.RoomStar, h = this.hero;
    if (!star) { this.roomOpen = false; return; }
    for (const l of this.lights) {
      if (l.lit || !(Math.abs(l.at.x - h.x) < h.w / 2 + .35 && l.at.y > h.y - .35 && l.at.y < h.Top + .35)) continue;
      l.lit = true; Sound.Play('magic');
    }
    if (!this.roomDone && star.hidden) {
      const solved = g.RoomCoins ? !this.coinItems.some(c => c.room && c.on)
        : g.RoomLamps ? this.lights.every(l => l.lit)
        : !this.enemies.some(e => e.alive && e.x >= g.MainW);
      if (solved) {
        this.roomDone = true; star.hidden = false;
        this.hud.Timer(-1); this.roomTimer = 0;
        Sound.Play('win', .7);
        this.hud.Hint(3, 'הכוכב הופיע!');
      }
    }
    if (g.RoomMode === 'sneak' && !star.hidden && this.enemies.some(e => e.kind === 'z' && e.scared && e.x >= g.MainW)) {
      this.roomOpen = false; star.hidden = true;
      Sound.Play('lose', .5);
      this.hud.Hint(4, 'העכבר צייץ והכוכב נעלם! צאו מהדלת ונסו שוב');
      return;
    }
    if (this.roomTimer > 0) {
      this.roomTimer -= dt;
      this.hud.Timer(Math.max(0, this.roomTimer));
      if (this.roomTimer <= 0) {
        this.roomOpen = false; this.hud.Timer(-1);
        star.hidden = true;
        for (const c of this.coinItems) if (c.room) c.on = false;
        Sound.Play('lose', .5);
        this.hud.Hint(4, 'נגמר הזמן! צאו מהדלת ונסו שוב');
      }
    }
  }

  // ---- auto-scroll ----

  get Scrolling() { return this.grid.ScrollSpeed > 0 && !this.inRoom; }
  StartScroll() { this.scrollX = Math.max(0, this.hero.x - 4); }
  StepScroll(dt) { this.scrollX = Math.min(this.scrollX + this.grid.ScrollSpeed * dt, Math.max(0, this.grid.MainW - 2 * this.HalfW)); }
  Crushed() {
    const h = this.hero, g = this.grid;
    if (!this.Scrolling || h.x > this.CamLeft + h.w / 2 + .01) return false;
    for (let r = M.fl(h.y + .1); r <= M.fl(h.Top - .1); r++)
      if (g.Solid(M.fl(h.Right - .02), r) || g.Solid(M.fl(h.Left + .02), r)) return true;
    return false;
  }
  get InCart() { return this.grid && this.grid.CartAt(this.hero.x) && !this.hero.dead; }

  // ---- effects ----

  AddFx(art, x, y, vx, vy, life, gravity, scale, extra) {
    this.fx.push(Object.assign({ art, x, y, vx, vy, life, gravity, scale: scale || 1, start: 0 }, extra));
  }
  Dust(n, spread, rise) {
    const h = this.hero, g = this.grid;
    if (h.on || this.inRoom && g.RoomPool) return;
    const fc = M.fl(h.x), fr = M.fl(h.y - .05);
    if (!g.Solid(fc, fr) && !g.Solid(M.fl(h.Left + .05), fr) && !g.Solid(M.fl(h.Right - .05), fr)) return;
    for (let i = 0; i < n; i++) {
      const side = n === 1 ? 0 : i / (n - 1) * 2 - 1;
      this.Puff(h.x + side * h.w * .75, h.y + .1, side * spread * 2.2, rise * rnd(.6, 1), rnd(.8, 1.1));
    }
  }
  Puff(x, y, vx, vy, size) {
    const t = this.Def.terrain;
    const tint = t === 'snow' && !this.inRoom ? '#ffffff' : t === 'sand' ? '#f7dc9e' : t === 'stone' || this.inRoom ? '#dbdbe6' : t === 'dirt' ? '#dbbf99' : '#e0d6b3';
    const s = size * (this.hero.big ? 1.7 : 1.35);
    this.fx.push({ art: 'puff', x, y, vx, vy, life: .38, gravity: -1.5, start: .38, grow: 1.2, alpha: .85, scale: s, tint });
  }

  // ---- the sandstorm's look ----

  stormInit() {
    const g = this.grid;
    this.storm = null;
    if (!g.Storm) return;
    this.storm = { force: 0, skyK: 0, clock: 0, shown: 0, heroK: 0, tilt: 0, order: 10, bankX: [0, 0],
      grains: Array.from({ length: 70 }, (_, i) => ({ x: Math.random(), y: Math.random(), sp: .7 + Math.random() * .6, art: i % 3 ? 'sand_b' : 'sand_a', size: .7 + Math.random() * 1.1 })) };
  }
  stormStep(dt) {
    const S = this.storm, g = this.grid, h = this.hero;
    S.clock += dt;
    const here = h.x < g.MainW;
    const now = here ? g.Storm.At(this.world.t) : 0;
    const hit = now === 2 && S.shown !== 2;
    if (hit) { Input.buzz(320); this.shake = .3; }
    S.shown = now;
    S.force = M.toward(S.force, now === 2 ? 1 : now === 1 ? .3 : 0, dt * 7);
    S.skyK = M.toward(S.skyK, now === 0 ? 0 : now === 1 ? .8 : 1, dt * 5);
    const push = World.PushNow(g, this.world, h);
    const safe = World.Sheltered(g, h.x, h.y);
    const side = World.StormPush(g, Math.min(h.x, g.MainW - 2), 5);
    const goal = push !== 0 ? 1 : now === 1 && !safe ? .3 : 0;
    S.heroK = M.toward(S.heroK, goal, dt * 8);
    S.tilt = h.grounded ? Math.sign(push || side) * S.heroK * 8 : 0;
    S.order = S.force > .35 ? 45 : 10;
    const len = now === 1 ? g.Storm.warn : g.Storm.blow;
    this.hud.StormShow(now, now === 0 ? 0 : g.Storm.Left(this.world.t) / len, side, safe);
    if (this.phase !== Phase.Play || !here) Sound.Wind(null, 0, dt);
    else if (now === 1) Sound.Wind('wind_rise', .75, dt * 4);
    else if (now === 2) Sound.Wind('wind_storm', safe ? .4 : 1, dt * 4);
    else Sound.Wind(null, 0, dt);
  }

  // ---- drawing ----

  Draw(dt) {
    const g = this.grid, h = this.hero;
    this.shake = Math.max(0, this.shake - dt);
    const wobble = this.shake > 0 ? Math.sin(this.simT * 70) * .1 * this.shake / .3 : 0;
    View.setCam(this.camX, this.camY + wobble);
    const ctx = View.ctx, t = this.simT;
    const L = []; // [order, fn]
    const add = (o, f) => L.push([o, L.length, f]);
    if (this.storm) this.stormStep(dt);

    // sky
    const sk = this.storm ? Math.round(this.storm.skyK * 10) / 10 : 0;
    const skyTint = sk <= 0.01 ? null : sk < .8 ? mixColor([255, 255, 255], [255, 199, 133], sk / .8) : mixColor([255, 199, 133], [230, 140, 76], (sk - .8) / .2);
    // v2.10: the painted sky fills the screen height (with a margin for the shake) and wraps every picture width
    add(-100, () => {
      const im = Art.get('bg_' + this.Def.sky); if (!im || !im.width) return;
      const SM = .25, sc = (2 * HalfH + 2 * SM) / (im.height / PPU), w = im.width / PPU * sc;
      const baseX = this.camX - this.HalfW - M.rep((this.camX - this.HalfW) * .75, w) - .01;
      for (let i = 0; i < Math.ceil(2 * this.HalfW / w) + 2; i++)
        View.tile('bg_' + this.Def.sky, baseX + i * w, this.camY - HalfH - SM, skyTint ? { tint: skyTint, scale: sc } : { scale: sc });
    });
    add(-95, () => this.drawAmbient(dt));
    // room backdrop: the painted room, as tall as the room, repeated along it
    if (g.RoomStart >= 0 && this.camX + this.HalfW > g.RoomStart) add(-50, () => {
      const im = Art.get('bg_room'); if (!im || !im.width) return;
      const h = Math.max(2 * HalfH, g.RoomH + 3), sc = h / (im.height / PPU), w = im.width / PPU * sc;
      for (let x = g.RoomStart; x < g.W + Math.ceil(2 * this.HalfW) + 1; x += w - .02) View.tile('bg_room', x, 0, { scale: sc });
      for (let c = g.W; c < g.W + Math.ceil(2 * this.HalfW) + 1; c++) for (let r = 0; r < g.RoomH; r++) View.tile('t_stone_block_center', c, r);
    });
    // tiles
    const c0 = Math.max(0, M.fl(this.camX - this.HalfW) - 1), c1 = Math.min(g.W - 1, M.fl(this.camX + this.HalfW) + 1);
    const r0 = Math.max(0, M.fl(this.camY - HalfH) - 1), r1 = Math.min(g.H - 1, M.fl(this.camY + HalfH) + 1);
    add(-5, () => { for (let c = c0; c <= c1; c++) for (let r = r0; r <= r1; r++) { const n = this.decorArt[c][r]; if (n) View.tile(n, c, r); } });
    add(0, () => { for (let c = c0; c <= c1; c++) for (let r = r0; r <= r1; r++) { const n = this.solidArt[c][r]; if (n) View.tile(n, c, r); } });
    // false walls fade while the hero is inside one
    const inside = g.At(M.fl(h.x), M.fl(h.y + .5)) === 'Q';
    this.fakeAlpha = M.toward(this.fakeAlpha, inside ? .25 : 1, dt * 5);
    add(12, () => { for (let c = c0; c <= c1; c++) for (let r = r0; r <= r1; r++) { const n = this.fakeArt[c][r]; if (n) View.tile(n, c, r, this.fakeAlpha < 1 ? { alpha: this.fakeAlpha } : null); } });

    // palms, storm flags and shelters
    if (this.storm) {
      const S = this.storm;
      g.Palms.forEach(([c, r], i) => add(-6, () => {
        const side = Math.sign(World.StormPush(g, c + .5, 5));
        const lean = -side * S.force * 27 + (1.2 + S.force * 3.5) * Math.sin(S.clock * (2 + S.force * 9) + i);
        View.feet('palm_trunk', c + .5, r, { sx: 1.25, sy: 1.1, rot: lean });
        const a = lean * Math.PI / 180;
        View.center('palm_crown', c + .5 - Math.sin(a) * 2.9 * 1.1 + .08, r + Math.cos(a) * 2.9 * 1.1, { sx: 1, sy: 1, rot: lean * .9 });
      }));
      g.Flags.forEach(([c, r], i) => add(-4, () => {
        View.feet('storm_pole', c + .5, r);
        const side = Math.sign(World.StormPush(g, c + .5, 5)), out = M.clamp01(S.force * 1.05);
        const ang = side > 0 ? M.lerp(-82, 0, out) : M.lerp(-98, -180, out);
        View.sprite('storm_cloth', c + .5, r + 1.75, [0, .5], { rot: ang + Math.sin(S.clock * (3 + S.force * 18) + i) * (2 + S.force * 9), flipY: side < 0 });
      }));
      const pulse = .5 + .5 * Math.sin(S.clock * 7);
      for (const q of g.Shelters) {
        add(5, () => View.rect(q.x0, q.y0, q.x1 - q.x0, q.y1 - q.y0 + 1, 'rgb(140,255,173)', S.shown === 0 ? .1 : S.shown === 1 ? .24 + .24 * pulse : .44));
        add(42, () => View.center('shelter', (q.x0 + q.x1) / 2, q.y1 + 1.2, { scale: S.shown === 0 ? 1 : 1.1 + .22 * pulse }));
      }
    }

    // torches, doors, gate
    const torch = M.fl(t * 7) % 2 === 0 ? 'torch_on_a' : 'torch_on_b';
    add(-3, () => { for (const tc of this.torches) View.tile(torch, tc.x, tc.y); });
    add(-2, () => {
      if (g.HasDoor) { View.tile('door_closed', g.Door.x - .5, g.Door.y); View.tile('door_closed_top', g.Door.x - .5, g.Door.y + 1); }
      if (g.HasRoomDoor) { View.tile('door_closed', g.RoomDoor.x - .5, g.RoomDoor.y); View.tile('door_closed_top', g.RoomDoor.x - .5, g.RoomDoor.y + 1); }
      if (this.gateOpen) { View.tile('door_open', this.gateX, this.gateFloor); View.tile('door_open_top', this.gateX, this.gateFloor + 1); }
      View.tile('sign_exit', this.gateX - 2, this.gateFloor);
      this.flags.forEach((f, i) => View.tile(i <= this.flagAt ? (M.fl(t * 5) % 2 === 0 ? 'flag_a' : 'flag_b') : 'flag_off', f.at.x - .5, f.at.y));
    });
    // room lamps
    add(-3, () => { for (const l of this.lights) View.tile(l.lit ? torch : 'torch_off', l.at.x - .5, l.at.y - .5); });

    // coins, pickups, blocks
    const coinArt = M.fl(t * 5) % 2 === 0 ? 'coin_gold' : 'coin_gold_side';
    add(1, () => { for (const c of this.coinItems) if (c.on) View.center(coinArt, c.at.x, c.at.y); });
    add(1, () => { for (const k of this.pickups) View.center(k.art, k.x, k.y + .5 + Math.sin(t * 8) * .05, { scale: k.scale }); });
    add(2, () => {
      for (const b of this.blocks) if (b.shown) View.tile(b.art, b.c, b.r + Math.sin(b.bump / .16 * Math.PI) * .28);
      for (const s of this.springs) View.tile(s.out > 0 ? 'spring_out' : 'spring', s.c, s.r);
      for (const k of this.crumbles) if (!k.down) View.tile('block_crumble', k.c + (k.t > 0 ? Math.sin(t * 60) * .04 : 0), k.r);
      const belt = M.fl(t * 8) % 2 === 0 ? 'conveyor_a' : 'conveyor_b';
      for (const b of this.belts) { if (b.left) View.sprite(belt, b.c + 1, b.r, [0, 0], { flip: true }); else View.tile(belt, b.c, b.r); }
      const on = (this.world.sw & 1) !== 0;
      for (const q of this.gates) View.tile(q.kind === 'a' ? 'block_red' : 'block_blue', q.c, q.r, { alpha: (q.kind === 'a') !== on ? 1 : .22 });
      for (const s of this.switches) View.tile(on ? 'switch_blue' : 'switch_red', s.c, s.r);
      for (const p of g.Platforms) {
        if (p === undefined || p.isIce || this.enemies.some(e => e.ice === p || e.block === p)) continue;
        const n = Math.round(p.halfW * 2);
        for (let i = 0; i < n; i++) {
          const part = n === 1 ? 'block' : i === 0 ? 'horizontal_left' : i === n - 1 ? 'horizontal_right' : 'horizontal_middle';
          const art = !p.cloud ? `t_${this.Def.terrain}_${part}` : n === 1 ? 'snow_cloud' : i === 0 ? 'snow_cloud_left' : i === n - 1 ? 'snow_cloud_right' : 'snow_cloud_middle';
          View.tile(art, p.x + i - p.halfW, p.y - 1);
        }
      }
    });
    add(3, () => {
      for (const b of this.powerHints) {
        if (b.used) continue;
        const art = b.kind === BK.Grow ? Game.GrowHint(this.run.power) : b.kind === BK.Shield ? 'bubble' : `ride_${ANIMALS[this.AnimalOfLevel]}_stand`;
        View.center(art, b.c + .5, b.r + 1.45 + Math.sin(t * 4) * .12, { scale: b.kind === BK.Shield ? .4 : .62, alpha: .85 });
      }
      for (const [c, r] of this.saws) View.center('saw_a', c + .5, r + .45, { rot: -t * 540 });
      if (this.helpOn) {
        const bob = Math.sin(t * 3) * .1;
        View.center('help_box', this.helpAt.x, this.helpAt.y + bob);
        View.center('bubble', this.helpAt.x, this.helpAt.y + .85 + bob * 1.4, { scale: .4 });
      }
    });
    add(4, () => { for (const s of this.stars) if (!s.hidden) View.center('star', s.at.x, s.at.y + Math.sin(t * 3 + s.id) * .08, s.had ? { alpha: .45 } : null); });

    // enemies
    for (const e of this.enemies) {
      const order = (e.kind === 'm') && e.alive ? -1 : 5;
      add(order, () => {
        const o = { flip: e.dir > 0, flipY: e.flying };
        if (e.asleep && e.alive) { o.tint = '#b8c2e6'; o.sx = 1.04; o.sy = .9 + .04 * Math.sin(e.t * 2.5); }
        else if (e.frozen > 0) o.tint = e.frozen < 1.2 && M.fl(e.frozen * 8) % 2 === 0 ? '#d9f2ff' : '#8cccff';
        View.feet(e.Sprite(), e.x, e.y - (e.kind === 'm' && e.alive ? (1 - e.Rise) * .55 : 0), o);
        if (e.ice) View.tile('ice', e.ice.x - .5, e.ice.y - 1);
      });
    }
    // the boss and its shadow
    const b = this.boss;
    if (b) {
      add(4, () => {
        if (!b.alive || b.grounded || this.phase === Phase.BossIntro) return;
        const high = M.clamp01((b.y - b.jumpY) / 4);
        View.center('shadow', b.aimX, b.jumpY + .02, { sx: 2.4 - high, sy: 1.2 - high * .4, alpha: 1 - high * .3 });
      });
      add(6, () => {
        const n = b.frost ? 'giant' : 'boss';
        if (this.phase === Phase.BossIntro) {
          const p = this.phaseT;
          const hop = p > .5 && p < 1.15 ? Math.sin((p - .5) / .65 * Math.PI) * 2.6 : 0;
          const land = p >= 1.15 && p < 1.45 ? 1 - (p - 1.15) / .3 : 0;
          View.feet(n + (hop > 0 ? '_rest' : '_walk_a'), b.x, b.y + hop, { sx: 1 + .18 * land, sy: 1 - .2 * land, flip: b.dir > 0 });
          return;
        }
        const warn = b.Warning, k = warn ? 1 - b.wait / Boss.WarnTime : 0;
        const held = b.frost && b.stuck > 0 && b.alive;
        const x = b.x + (warn ? Math.sin(b.t * 60) * .06 : held ? Math.sin(b.t * 40) * .04 : 0);
        const tint = b.hurt > 0 && M.fl(b.t * 16) % 2 === 0 ? '#ff8080' : warn && M.fl(b.t * 12) % 2 === 0 ? '#ffeb8c' : held ? '#bfe0ff' : null;
        View.feet(!b.grounded || held ? n + '_rest' : M.fl(b.t * 5) % 2 === 0 ? n + '_walk_a' : n + '_walk_b', x, b.y,
          { sx: held ? 1.1 : 1 + .12 * k, sy: held ? .86 : 1 - .14 * k, flip: b.dir > 0, flipY: !b.alive, tint });
      });
    }
    if (g.Chase) {
      const front = World.ChaseAt(g, this.world);
      if (front >= g.Chase.end && !this.chaseOver) { this.chaseOver = true; this.shake = .3; Sound.Play('brick'); this.hud.Hint(3, 'המלך נעצר! הוא מחכה בזירה'); }
      if (front > -50 && front < g.Chase.end) {
        this.shake = Math.max(this.shake, .08);
        add(6, () => View.feet(M.fl(t * 8) % 2 === 0 ? 'boss_walk_a' : 'boss_walk_b', front - 1.3, h.y > 2 ? Math.max(this.chaserFloor(front), 2) : 2, { flip: true }));
      }
    }
    add(8, () => { for (const s of this.snowBalls) View.center('t_snow_block', s.x, s.y + s.h / 2, { scale: .9, rot: s.spin * -s.vx * 40 }); });
    add(9, () => { for (const d of this.tops) View.center(d.frost ? 'sevivon_frost' : 'sevivon', d.x, d.y + .25, { rot: Math.sin(d.spin * 26) * 14, flip: M.fl(d.spin * 18) % 2 === 0 }); });

    // the hero
    this.drawHero(dt, add);

    // fx
    for (let i = this.fx.length - 1; i >= 0; i--) {
      const f = this.fx[i];
      f.life -= dt;
      if (f.life <= 0) { this.fx.splice(i, 1); continue; }
      f.vy -= f.gravity * dt; f.x += f.vx * dt; f.y += f.vy * dt;
      add(11, () => {
        if (f.start > 0) {
          const k = 1 - f.life / f.start;
          View.center(f.art, f.x, f.y, { scale: f.scale * (1 + f.grow * k), alpha: f.alpha * (1 - k), tint: f.tint });
        } else View.center(f.art, f.x, f.y, { scale: f.scale });
      });
    }
    if (h.skidding && h.grounded && (this.skidDust -= dt) <= 0) {
      this.skidDust = .08; Sound.Play('bump', .12);
      this.Puff(h.x - h.facing * .1, h.y + .1, -h.facing * 1.5, .8, .9);
    }
    if (g.SwimAt(h.x) && !h.dead && (this.bubbleT -= dt) <= 0) {
      this.bubbleT = .7;
      this.AddFx('bubble', h.x + h.facing * .3, h.Top, rnd(-.3, .3), 1.6, 1.2, -1, .12);
    }

    // water, wind, storm, darkness
    if (this.water) add(20, () => this.drawWater(t));
    if (this.windShown) add(30, () => this.drawWind(dt));
    if (this.storm) {
      const S = this.storm, storming = M.clamp01((S.force - .3) / .7);
      add(38, () => View.rect(this.camX - this.HalfW - 1, this.camY - 9, 2 * this.HalfW + 2, 18, 'rgb(219,140,61)', .36 * storming));
      add(39, () => {
        if (storming <= 0) return;
        const side = Math.sign(World.StormPush(g, Math.min(h.x, g.MainW - 2), 5)) || 1;
        const width = this.HalfW * 2 + 6;
        for (let k = 0; k < 2; k++) {
          S.bankX[k] = M.rep(S.bankX[k] + side * (15 + k * 6) * Math.max(storming, .1) * dt, width);
          for (let half = 0; half < 2; half++)
            View.tile('dust', this.camX - this.HalfW - 3 + S.bankX[k] - half * width, this.camY - 8 + k * 3.8, { sx: width / (512 / PPU), sy: 7.5 / (256 / PPU), alpha: .5 * storming, tint: '#dc9e57' });
        }
      });
      add(41, () => {
        const now = S.shown, count = now === 2 ? 70 : now === 1 ? 14 : 0, width = this.HalfW * 2 + 2, fly = now === 2 ? 1 : .3;
        for (let i = 0; i < count; i++) {
          const q = S.grains[i];
          const x = this.camX - this.HalfW - 1 + q.x * width, y = this.camY - 7.5 + q.y * 15;
          const push = World.StormPush(g, Math.min(x, g.MainW - 2), 5);
          q.x = M.rep(q.x + Math.sign(push) * 36 * q.sp * fly * dt / width, 1);
          q.y = M.rep(q.y - .02 * q.sp * dt, 1);
          if (x >= g.MainW || now === 2 && World.Sheltered(g, x, y)) continue;
          View.center(q.art, x, y + Math.sin(S.clock * 7 + i) * .12, { scale: q.size, tint: '#e8b878' });
        }
      });
    }
    if (g.DarkRadius > 0) add(50, () => this.drawDark(t));

    L.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    ctx.clearRect(0, 0, View.W, View.H);
    for (const d of L) d[2]();
    this.hud.Stats(this.run.score, this.run.coins, this.run.lives);
    this.hud.Clock(this.levelTime);
  }

  chaserFloor(x) {
    const g = this.grid, c = M.clamp(M.fl(x), 0, g.W - 1);
    for (let r = g.H - 1; r >= 0; r--) if (g.Solid(c, r)) return r + 1;
    return 2;
  }

  drawHero(dt, add) {
    const h = this.hero, t = this.simT;
    const speed = Math.abs(h.vx);
    this.heroAnim += dt * (3 + speed * 1.6);
    this.heroThrow = Math.max(0, this.heroThrow - dt);
    let pose;
    if (h.dead) pose = 'hurt';
    else if (this.phase === Phase.Won) pose = 'cheer1';
    else if (h.climbing) { this.climbAnim += dt * Math.abs(h.vy) * 1.6 + dt * Math.abs(h.vx); pose = M.fl(this.climbAnim) % 2 === 0 ? 'climb1' : 'climb2'; }
    else if (this.heroThrow > 0) pose = 'action1';
    else if (!h.grounded) pose = h.vy > 0 ? 'jump' : 'fall';
    else if (h.skidding) pose = 'skid';
    else if (speed < .2) pose = 'stand';
    else pose = M.fl(this.heroAnim) % 2 === 0 ? 'walk1' : 'walk2';
    this.growFlash = Math.max(0, this.growFlash - dt);
    const p = this.run.power;
    let form = p === 3 ? 'f' : p === 2 ? 'p' : p === 1 ? 'b' : 's';
    if (this.growFlash > 0 && M.fl(this.growFlash * 16) % 2 === 0) form = form === 's' ? 'b' : 's';
    let seatUp = 0;
    if (this.ride >= 0) {
      form = 's';
      if (pose !== 'hurt' && pose !== 'action1' && pose !== 'cheer1') pose = 'jump';
      seatUp = SEAT[this.ride] * (this.Sliding ? .45 : 1);
    }
    this.squash = M.toward(this.squash, 0, dt * 1.6);
    const stretch = h.grounded || h.dead ? 0 : M.clamp(Math.abs(h.vy) / 30, 0, .08);
    const sy = 1 + this.squash + stretch, sx = 1 - (this.squash + stretch) * .7;
    const gone = this.phase === Phase.Won ? 1 - this.heroGone : 1;
    const visible = h.invuln <= 0 || M.fl(t * 14) % 2 === 0;
    const order = this.storm ? this.storm.order : 10;
    const cartLift = this.InCart ? .3 : 0;
    if (this.storm && !h.dead) add(order - 1, () => this.drawScarf());
    if (visible && gone > 0) add(order, () => View.sprite(`hero_${form}_${pose}`, h.x, h.y + seatUp * gone + cartLift, [.5, form === 's' ? .0435 : .0286],
      { sx: sx * gone, sy: sy * gone, flip: h.facing < 0, rot: this.storm ? this.storm.tilt : 0 }));
    if (this.ride >= 0 && visible) {
      this.rideAnim += dt * (2 + Math.abs(h.vx) * 1.4);
      let frame = this.Sliding ? 'slide' : !h.grounded ? (h.glide && h.vy < 0 && this.pad.jumpHeld ? 'glide' : 'jump') : Math.abs(h.vx) < .2 ? 'stand' : M.fl(this.rideAnim) % 2 === 0 ? 'walk_a' : 'walk_b';
      if (frame === 'slide' && this.ride !== 2 || frame === 'glide' && this.ride !== 3) frame = 'jump';
      add(order + 2, () => View.feet(`ride_${ANIMALS[this.ride]}_${frame}`, h.x, h.y, { sx: gone, sy: gone, flip: h.facing < 0 }));
    }
    if (this.InCart) {
      this.cartRoll += dt * Math.abs(h.vx) * 2;
      add(order + 2, () => View.feet(M.fl(this.cartRoll) % 2 === 0 ? 'cart_0' : 'cart_1', h.x, h.y));
    }
    if (this.run.shield && !h.dead && this.phase !== Phase.Won) add(order + 1, () => {
      const size = (Math.max(h.h, h.w) + .55) / (128 / PPU), wob = Math.sin(t * 5) * .04;
      View.center('bubble', h.x, h.y + h.h / 2, { sx: size * (1 + wob), sy: size * (1 - wob) });
    });
  }

  drawScarf() {
    const S = this.storm, h = this.hero, g = this.grid;
    const push = World.PushNow(g, this.world, h);
    const side = push !== 0 ? Math.sign(push) : Math.sign(World.StormPush(g, Math.min(h.x, g.MainW - 2), 5)) || 1;
    let ax = h.x - h.facing * .1, ay = h.Top - h.h * .3;
    const hl = Math.hypot(-h.facing * .4, -1), hx = -h.facing * .4 / hl, hy = -1 / hl;
    for (let i = 0; i < 5; i++) {
      const wave = Math.sin(S.clock * (3 + S.heroK * 17) - i * .9) * (.12 + S.heroK * .55);
      const fl = Math.hypot(side, wave), fx = side / fl, fy = wave / fl;
      let dx = hx + (fx - hx) * S.heroK, dy = hy + (fy - hy) * S.heroK; const dl = Math.hypot(dx, dy) || 1; dx /= dl; dy /= dl;
      ax += dx * (.13 + S.heroK * .05); ay += dy * (.13 + S.heroK * .05);
      View.center('scarf', ax, ay, { rot: Math.atan2(dy, dx) * 180 / Math.PI });
    }
  }

  drawWater(t) {
    const g = this.grid;
    const first = M.fl(this.camX - this.HalfW) - 1, n = Math.ceil(2 * this.HalfW) + 3;
    const bottom = this.camY - 9, sway = Math.sin(t * 2) * .06;
    let lo = 99, a = -1, b = -1;
    for (let i = 0; i < n; i++) {
      const y = World.WaterAt(g, this.world, first + i + .5);
      if (y <= -50) continue;
      if (a < 0) a = i; b = i;
      lo = Math.min(lo, y - 1 + sway);
      View.tile('water_top', first + i, y - 1 + sway, { alpha: .92 });
    }
    if (a >= 0 && lo > bottom) View.tile('water', first + a, bottom, { sx: b - a + 1, sy: lo - bottom, alpha: .92 });
  }

  drawWind(dt) {
    const g = this.grid;
    let w = null;
    for (const z of g.Winds)
      if (!z.storm && z.x1 > this.camX - this.HalfW && z.x0 < this.camX + this.HalfW && this.camY + 8 > z.y0 && this.camY - 8 < z.y1 && windBlowing(z, this.world.t, this.world.sw)) w = z;
    if (!w) return;
    for (const s of this.streaks) {
      s.ox = M.rep(s.ox + w.push * 3.2 * dt, 40);
      const lo = Math.max(w.x0, this.camX - this.HalfW), hi = Math.min(w.x1, this.camX + this.HalfW);
      let x = lo + M.rep(s.ox, Math.max(2, hi - lo));
      const y0 = Math.max(w.y0, this.camY - 8), y1 = Math.min(w.y1, this.camY + 8);
      if (w.lift) { x = w.x0 + s.oy * (w.x1 - w.x0); View.center('streak', x, y0 + M.rep(s.ox, y1 - y0), { rot: 90, alpha: .55 }); }
      else View.center('streak', x, y0 + s.oy * (y1 - y0), { alpha: .55, flip: w.push < 0 });
    }
  }

  drawDark(t) {
    const W = 64, H = 36;
    if (!this.darkCanvas) { this.darkCanvas = document.createElement('canvas'); this.darkCanvas.width = W; this.darkCanvas.height = H; this.darkCtx = this.darkCanvas.getContext('2d'); this.darkImg = this.darkCtx.createImageData(W, H); this.light = new Float32Array(W * H); }
    const light = this.light; light.fill(0);
    const left = this.camX - this.HalfW - 1, bottom = this.camY - HalfH - 1;
    const cellX = (this.HalfW * 2 + 2) / W, cellY = (HalfH * 2 + 2) / H;
    const addL = (x, y, radius) => {
      radius *= 1 + Math.sin(t * 9 + x) * .025;
      const x0 = Math.max(0, ((x - radius - left) / cellX) | 0), x1 = Math.min(W - 1, ((x + radius - left) / cellX | 0) + 1);
      const y0 = Math.max(0, ((y - radius - bottom) / cellY) | 0), y1 = Math.min(H - 1, ((y + radius - bottom) / cellY | 0) + 1);
      for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
        const dx = left + (i + .5) * cellX - x, dy = bottom + (j + .5) * cellY - y;
        let k = 1 - Math.sqrt(dx * dx + dy * dy) / radius;
        if (k <= 0) continue;
        k = Math.min(1, k * 2.2);
        if (k > light[j * W + i]) light[j * W + i] = k;
      }
    };
    const h = this.hero, g = this.grid;
    addL(h.x, h.y + h.h / 2, this.inRoom ? g.DarkRadius * .8 : g.DarkRadius);
    for (const tc of this.torches) addL(tc.x + .5, tc.y + .5, 3.6);
    for (const s of this.stars) addL(s.at.x, s.at.y, 1.5);
    for (const l of this.lights) if (l.lit) addL(l.at.x, l.at.y, 4.2);
    const d = this.darkImg.data;
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const p = ((H - 1 - j) * W + i) * 4;
      d[p] = 6; d[p + 1] = 6; d[p + 2] = 18; d[p + 3] = 250 * (1 - light[j * W + i]);
    }
    this.darkCtx.putImageData(this.darkImg, 0, 0);
    const ctx = View.ctx;
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(this.darkCanvas, View.sx(left), View.sy(bottom + HalfH * 2 + 2), View.sx(left + this.HalfW * 2 + 2) - View.sx(left), View.sy(bottom) - View.sy(bottom + HalfH * 2 + 2));
  }
}

function mixColor(a, b, k) {
  k = M.clamp01(k);
  return `rgb(${Math.round(a[0] + (b[0] - a[0]) * k)},${Math.round(a[1] + (b[1] - a[1]) * k)},${Math.round(a[2] + (b[2] - a[2]) * k)})`;
}
function timeText(s) {
  const m = Math.floor(s / 60), r = s - m * 60;
  return m + ':' + (r < 10 ? '0' : '') + r.toFixed(1);
}
