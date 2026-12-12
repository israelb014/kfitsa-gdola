// Usage: NODE_PATH=~/work/_tools/itchweb/node_modules CHROME=/usr/bin/google-chrome node tools/web_shots.js <outDir> [width height] ; screenshots of the browser version (docs/play), served locally.
// Title, menus, the map, a level in every sky it has, a bonus room, a boss fight, pause, results and game over.
const http = require('http'), fs = require('fs'), path = require('path');
let pw; try { pw = require('playwright'); } catch (e) { pw = require('playwright-core'); }     // NODE_PATH=~/work/_tools/itchweb/node_modules
const { chromium } = pw;
const root = path.resolve(__dirname, '..', 'docs');
const out = path.resolve(process.argv[2] || 'verification/web');
const W = +(process.argv[3] || 1920), H = +(process.argv[4] || 1080);
fs.mkdirSync(out, { recursive: true });
const types = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.json': 'application/json', '.ttf': 'font/ttf', '.txt': 'text/plain', '.mp3': 'audio/mpeg' };
const server = http.createServer((q, r) => {
  const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'));
  if (!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
(async () => {
  await new Promise(r => server.listen(0, r));
  const port = server.address().port;
  const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  // A save with some progress, as a player would have it
  await page.addInitScript(() => {
    if (!localStorage.getItem('kfitsa-gdola-web-1'))
      localStorage.setItem('kfitsa-gdola-web-1', JSON.stringify({ unlocked: 5, best: [900, 800, 700, 650, 300], stars: [7, 3, 1, 5, 0], found: [], bestTime: [341], scores: [{ score: 12400, reached: 'עד שלב 1-3', date: '12/12/2026' }], music: 0, sfx: 0, difficulty: 0, helper: true, haptics: true }));
  });
  await page.goto(`http://localhost:${port}/play/`);
  await page.waitForSelector('.startbtn', { timeout: 60000 });
  const shot = async (name, wait = 600) => { await page.waitForTimeout(wait); await page.screenshot({ path: path.join(out, `web_${name}.png`) }); };
  await page.click('.startbtn');
  await shot('title', 1200);
  await page.keyboard.press('ArrowDown'); await shot('title_focus', 400);
  await page.evaluate(() => App.Settings(() => App.Title())); await shot('settings');
  await page.evaluate(() => App.Scores(() => App.Title())); await shot('scores');
  await page.evaluate(() => App.Credits()); await shot('credits');
  await page.evaluate(() => { App.NewRun(); App.mapCursor = 4; App.Map(); }); await shot('map', 900);
  // A level in every sky the browser version has, the hero placed in the open
  const levels = [['hills', 0, 20, 2], ['trees', 1, 42, 6], ['desert', 3, 34, 2], ['dusk', 4, 34, 2], ['night', 5, 22, 2], ['ember', 6, 40, 3], ['snow', 7, 30, 2], ['sea', 12, 40, 6], ['mine', 13, 112, 2], ['scroll', 11, 46, 2]];
  for (const [name, i, x, y] of levels) {
    await page.evaluate(([i, x, y]) => {
      App.NewRun(); App.run.lives = 9; App.Enter(i); const g = App.game; g.hero.x = x; g.hero.y = y; g.SnapCamera && g.SnapCamera();
    }, [i, x, y]);
    await shot('l_' + name, 1500);
  }
  await page.evaluate(() => App.Pause()); await shot('pause');
  await page.evaluate(() => { App.clear(); App.screen = 'playing'; App.game.paused = false; App.Enter(0); const g = App.game; g.hero.x = 112.5; g.hero.y = 2; g.UseDoor && g.UseDoor(); });
  await shot('room', 1500);
  await page.evaluate(() => { App.game.Unload(); App.run.score = 15300; App.WorldCleared(6); }); await shot('world_cleared');
  await page.evaluate(() => { App.GameOver(); }); await shot('gameover');
  fs.writeFileSync(path.join(out, 'web_errors.txt'), errors.join('\n') + '\n');
  console.log('shots in', out, 'errors:', errors.length); errors.slice(0, 8).forEach(e => console.log(' ', e));
  await browser.close(); server.close();
})().catch(e => { console.error(e); process.exit(1); });
