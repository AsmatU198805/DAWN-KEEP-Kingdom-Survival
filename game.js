// Dawnkeep: rules, then drawing, then input. x = 0 is the keep; the rifts stand at both ends.
const DAY_LEN = 200, DUSK = 0.62, NIGHT = 0.68, EDGE = 3200, GY = 270, WATER = 288;
const KEEP = [
  { n: 'Small camp', hp: 100 },
  { n: 'Settlement', hp: 180, cost: 6, work: 6, gives: 'bows, hammers and first walls' },
  { n: 'Timber hall', hp: 300, cost: 14, work: 10, gives: 'farms and far outposts' },
  { n: 'Timber keep', hp: 450, cost: 30, work: 14, gives: 'soldiers and stronger walls' },
  { n: 'Stone keep', hp: 700, cost: 60, work: 20, gives: 'catapults and fortress walls' },
  { n: 'Castle', hp: 1100, cost: 120, work: 30, gives: 'the crown of Dawn Keep' }
];
const WALL_KEEP = [0, 1, 3, 4]; // keep stage needed for each wall level
const POSTS = [1200, 1600, 2000, 2400, 2800]; // outposts through the jungle, up to the rifts
const WALL = [{}, { n: 'Palisade', hp: 90, cost: 6, work: 6 }, { n: 'Stone-footed wall', hp: 200, cost: 18, work: 10 }, { n: 'Fortress wall', hp: 420, cost: 40, work: 16 }];
const TOOLS = {
  bow: { x: 145, cost: 4, job: 'archer', n: 'Bow', who: 'bowman', keep: 1 }, hammer: { x: 200, cost: 3, job: 'builder', n: 'Hammer', who: 'builder', keep: 1 },
  scythe: { x: -215, cost: 4, job: 'farmer', n: 'Scythe', who: 'farmer', keep: 2 }, sword: { x: 255, cost: 9, job: 'soldier', n: 'Sword', who: 'soldier', keep: 3 }
};
const CAMP_X = -150, SHOP_X = -290, MARKET_X = 335, CAT_COST = 35, HIRE = 3;
const ARRIVE = [0.03, 0.2, 0.37], TR_SIDE = [-1, 1, -1];
const HP = { villager: 30, archer: 35, builder: 35, farmer: 30, soldier: 90, catapult: 140 };
const SPEED = { villager: 75, archer: 112, builder: 80, farmer: 65, soldier: 118, catapult: 76 };
const WALK = 120, STEP = 1 / 60; // whole pixels per step, so scrolling stays even
const RIFT_HP = 3200, CAT_MAX = 10;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rand = (a, b) => a + Math.random() * (b - a), sgn = v => v < 0 ? -1 : 1;

let G, mode = 'title', fxs = [], bolts = [], time = 0, pay = null, newsT = 0, cam = 0, shake = 0, near = null, banner = '', camOff = 0, falling = [], lastDir = 1; // with both directions held, the newest one wins
const keys = {}, HOLD = matchMedia('(pointer: coarse)').matches ? 'hold Pay' : 'hold Space';

function fresh() {
  const sites = [];
  for (const s of [-1, 1]) {
    sites.push({ k: 'wall', x: 430 * s, lv: 0, hp: 0, work: 0, keep: 1 }, { k: 'tower', x: 385 * s, lv: 0, hp: 0, work: 0, keep: 1 },
      { k: 'farm', x: 590 * s, lv: 0, hp: 0, work: 0, keep: 2 }, { k: 'wall', x: 790 * s, lv: 0, hp: 0, work: 0, keep: 2 }, { k: 'tower', x: 740 * s, lv: 0, hp: 0, work: 0, keep: 2 });
    for (const x of POSTS) sites.push({ k: 'wall', x: x * s, lv: 0, hp: 0, work: 0, keep: 2 }, { k: 'tower', x: (x - 50) * s, lv: 0, hp: 0, work: 0, keep: 2 });
  }
  return {
    v: 2, t: 0.01, day: 1, coins: 15, kx: 60, kd: -1, hp: 120, hurt: 9, atk: 0, keep: { lv: 0, hp: KEEP[0].hp, work: 0 }, sites,
    wait: 3, waitT: 0, stock: { bow: 0, hammer: 0, scythe: 0, sword: 0 }, units: [unit('builder', 40), unit('archer', 90)], en: [], queue: [], waveDay: 0,
    rifts: [{ x: -EDGE, hp: RIFT_HP, cd: 0 }, { x: EDGE, hp: RIFT_HP, cd: 0 }], traders: [0, 1, 2].map(i => ({ st: 'away', x: 0, d: 1, day: 0 })),
    piles: [-2500, -1750, -1150, 1250, 1900, 2650].map(x => ({ x, n: 12, chest: 1 })), rally: false, won: false, kills: 0, gear: noGear(), cut: {}, chop: [], timber: 0
  };
}
function unit(j, x) { return { j, x, hp: HP[j], d: 1, cd: rand(0, 1), s: Math.random(), mv: 0 }; }
const isNight = () => G.t >= NIGHT && !G.won;
const wallMax = s => WALL[s.lv].hp || 0;
const count = j => G.units.filter(u => u.j === j).length;
function news(s) { banner = s; newsT = 3.2; $('news').textContent = s; $('news').style.opacity = 1; }
function puff(x, y, c, n = 8, sp = 40, up = 30, life = 0.7) { if (fxs.length < 400) for (let i = 0; i < n; i++) fxs.push({ x, y, vx: rand(-sp, sp), vy: rand(-sp, 0) - up, c, life: rand(0.3, life), g: 120, s: rand(1, 3) | 0 }); }

/* ---------- paying ---------- */
function targets() {
  const a = [], K = G.keep, up = KEEP[K.lv + 1];
  if (K.work > 0) a.push({ id: 'k', x: 0, label: KEEP[K.lv + 1].n, note: count('builder') ? 'Builders at work' : 'Needs a builder' });
  else if (up) a.push({ id: 'k' + K.lv, x: 0, label: 'Upgrade to ' + up.n.toLowerCase(), cost: up.cost, act() { K.work = up.work; } });
  a.push(G.wait ? { id: 'hire', x: CAMP_X, label: `Hire a villager (${G.wait} waiting)`, cost: HIRE, act() { G.wait--; G.units.push(unit('villager', CAMP_X)); } }
    : { id: 'hire', x: CAMP_X, label: 'Hiring fire', note: 'New people arrive by day' });
  for (const k in TOOLS) {
    const T = TOOLS[k];
    if (K.lv < T.keep) continue;
    if (G.stock[k] >= 4) a.push({ id: k, x: T.x, label: T.n + ' stall full', note: 'Hire villagers to take them' });
    else a.push({ id: k, x: T.x, label: `${T.n} for a ${T.who}` + (G.stock[k] ? ` (${G.stock[k]} ready)` : ''), cost: T.cost, act() { G.stock[k]++; } });
  }
  const nc = count('catapult');
  if (K.lv < 4) { /* the workshop is not there yet */ } else if (nc >= CAT_MAX) a.push({ id: 'cat', x: SHOP_X, label: 'Catapult workshop', note: `${CAT_MAX} is the limit` });
  else a.push({ id: 'cat', x: SHOP_X, label: 'Build a catapult', cost: CAT_COST, act() { G.units.push(unit('catapult', SHOP_X)); } });
  for (const [i, s] of G.sites.entries()) {
    const id = 's' + i, nm = s.k === 'wall' ? WALL[s.lv + 1]?.n : s.k === 'tower' ? TOWER[s.lv + 1]?.n : 'Farm';
    if (s.work > 0) a.push({ id, x: s.x, label: nm, note: count('builder') ? 'Builders at work' : 'Needs a builder' });
    else if (s.k === 'farm' ? s.lv : s.lv === 3) { if (s.k === 'farm') a.push({ id, x: s.x, label: 'Farm', note: 'Feeds up to 4 farmers' }); }
    else {
      const need = s.k === 'wall' ? Math.max(s.keep, WALL_KEEP[s.lv + 1]) : s.k === 'tower' ? Math.max(s.keep, TOWER[s.lv + 1].keep) : s.keep;
      if (K.lv < need) { if (K.lv + 1 >= need) a.push({ id, x: s.x, label: nm, note: 'Needs ' + KEEP[need].n.toLowerCase() }); continue; }
      const c = s.k === 'wall' ? WALL[s.lv + 1] : s.k === 'tower' ? TOWER[s.lv + 1] : { cost: 8, work: 6 };
      a.push({ id, x: s.x, label: (s.lv ? 'Upgrade to ' : 'Build ') + nm.toLowerCase(), cost: c.cost, act() { s.work = c.work; } });
    }
  }
  gearTargets(a);
  // trees: pay a coin to mark one, and a builder fells it for timber
  if (G.mv !== 2 && !isNight()) TREES.forEach((t, i) => {
    if (Math.abs(t.x - G.kx) > 22 || Math.abs(t.x) > 2850 || G.cut[i]) return;
    if (G.chop.some(c => c.i === i)) a.push({ id: 'w' + i, x: t.x, pri: -1, label: 'Tree marked', note: count('builder') ? 'A builder will cut it by day' : 'Needs a builder' });
    else a.push({ id: 'w' + i, x: t.x, pri: -1, label: 'Cut down this tree', cost: 1, act() { G.chop.push({ i, x: t.x, work: 3.5 }); } });
  });
  G.traders.forEach((t, i) => { if (t.st === 'wait') a.push({ id: 't' + i, x: t.x, pri: 1, label: 'Send the trader home', cost: 1, act() { t.st = 'go'; } }); });
  return a;
}
function doPay(dt) {
  let best = null, bd = 30;
  for (const a of targets()) { const d = Math.abs(a.x - G.kx) - (a.pri || 0) * 8; if (d < bd) { bd = d; best = a; } }
  near = best;
  if (pay && (!keys.pay || !best || best.id !== pay.id)) { G.coins += pay.n; pay = null; }
  if (!keys.pay || !best || !best.cost) return;
  if (!pay) pay = { id: best.id, n: 0, acc: 0, rate: Math.max(11, best.cost / 1.2) };
  if (pay.wait > 0) { pay.wait -= dt; return; }
  pay.acc += dt * pay.rate;
  while (pay && pay.acc >= 1) {
    pay.acc--;
    if (!G.coins) { if (!pay.warn) { pay.warn = 1; news('Not enough coins'); } return; }
    G.coins--; pay.n++; Sound.play('drop');
    fxs.push({ x: G.kx, y: GY - 40, tx: best.x, ty: SLOT_Y, coin: 1, life: 0.2, max: 0.2 });
    if (pay.n >= best.cost) { best.act(); Sound.play('done'); puff(best.x, GY - 40, '#f2c55c', 12); pay = { id: best.id, n: 0, acc: 0, rate: pay.rate, wait: 0.45 }; return; }
  }
}

/* ---------- simulation ---------- */
function nearest(list, x, r, f) { let b = null, d = r; for (const e of list) { const q = Math.abs(e.x - x); if (q < d && (!f || f(e))) { d = q; b = e; } } return b; }
function go(u, x, sp, dt) { const d = x - u.x; u.mv = Math.abs(d) > 3; if (u.mv) { u.d = sgn(d); u.x += Math.sign(d) * Math.min(Math.abs(d), sp * dt); } return !u.mv; }
function hurtRift(r, d) {
  if (r.hp <= 0) return;
  r.hp -= lvl() === 2 ? d * 0.75 : d; r.fl = 0.12;
  if (r.hp <= 0) {
    r.hp = 0; shake = 1; Sound.play('boom'); puff(r.x, GY - 70, '#b07bff', 60, 130, 70, 1.6);
    for (const e of G.en) if (Math.abs(e.x - r.x) < 700) hurtEnemy(e, 9999);
    if (G.rifts.every(q => q.hp <= 0)) { G.won = true; G.queue = []; for (const e of G.en) hurtEnemy(e, 9999); Sound.play('win'); save(); setTimeout(() => { if (G.won && mode === 'play') endScreen(true); }, 3500); news('The curse is broken'); }
    else news('One rift destroyed. One remains.');
  }
}

function update(dt) {
  time += dt;
  const K = G.keep;
  // clock
  const was = G.t; G.t += dt / DAY_LEN;
  if (was < DUSK && G.t >= DUSK && !G.won) { news('Dusk falls. Get behind your walls.'); Sound.play('horn'); }
  if (isNight() && G.waveDay !== G.day) {
    G.waveDay = G.day; startNight();
  }
  G.queue = G.queue.filter(q => { if (G.t < q.at) return true; spawn(q.s * clamp(front(q.s) + 650, 1500, EDGE - 60), q.k); return false; });
  if (G.t >= 1) {
    G.t -= 1; G.day++; G.storm = false; for (const e of G.en) if (!e.guard) { e.dead = 1; puff(e.x, GY - 14, '#ffb35c', 10); }
    G.queue = []; news('Day ' + G.day); save();
  }
  // knight
  const mv = keys.right && keys.left ? lastDir : keys.right ? 1 : keys.left ? -1 : 0, run = keys.run;
  G.mv = mv ? (run ? 2 : 1) : 0;
  if (mv) { G.kd = mv; G.kx = clamp(G.kx + mv * (run ? gallop() : WALK) * dt, -EDGE - 60, EDGE + 60); }
  G.hurt += dt; if (G.hurt > 4) G.hp = Math.min(maxHp(), G.hp + maxHp() * 0.06 * dt);
  trample();
  G.atk -= dt;
  if (G.atk <= 0) {
    let hit = false;
    const arm = G.gear.lance, L = GEAR.lance;
    for (const e of G.en) if (Math.abs(e.x - G.kx) < L.reach[arm]) { hurtEnemy(e, L.dmg[arm]); e.x += sgn(e.x - G.kx) * kind(e).push; hit = true; }
    for (const r of G.rifts) if (r.hp > 0 && Math.abs(r.x - G.kx) < 70) { hurtRift(r, L.rift[arm]); hit = true; }
    if (hit) { G.atk = 0.55; G.slash = 0.18; Sound.play('hit'); }
  }
  G.slash = Math.max(0, (G.slash || 0) - dt);
  doPay(dt);
  // coins on the ground
  for (const p of G.piles) if (Math.abs(p.x - G.kx) < 36 && p.n > 0) {
    p.acc = (p.acc || 0) + dt * 42;
    while (p.acc >= 1 && p.n > 0) { p.acc--; p.n--; G.coins++; if (p.n % 2 === 0) Sound.play('coin'); fxs.push({ x: p.x + rand(-8, 8), y: GY - 6, tx: G.kx, ty: GY - 36, coin: 1, life: 0.3, max: 0.3 }); }
  }
  G.piles = G.piles.filter(p => p.n > 0);
  // wanderers gather at the hiring fire beside the keep
  if (!isNight() && G.wait < 5) { G.waitT += dt; if (G.waitT > 13) { G.waitT = 0; G.wait++; } }
  // traders
  G.traders.forEach((t, i) => {
    if (t.st === 'away' && t.day !== G.day && G.t >= ARRIVE[i] && G.t < 0.55) { t.st = 'come'; t.day = G.day; t.x = TR_SIDE[i] * 1300; }
    if (t.st === 'come' && go(t, MARKET_X - 42 + i * 42, 78, dt)) { t.st = 'wait'; G.piles.push({ x: t.x, n: rand(74, 87) | 0 }); news('A trader has unloaded goods'); Sound.play('coin'); }
    if (t.st === 'wait') t.mv = 0;
    if (t.st === 'go' && go(t, TR_SIDE[i] * 1350, 78, dt)) t.st = 'away';
  });
  updateUnits(dt); updateTowers(dt); updateEnemies(dt);
  // rifts wake when the knight or the army comes near, and mend when left alone
  for (const r of G.rifts) {
    r.fl = Math.max(0, (r.fl || 0) - dt); if (r.hp <= 0) continue;
    const close = Math.abs(G.kx - r.x) < 330 || nearest(G.units, r.x, 360);
    if (close) { r.cd -= dt; if (r.cd <= 0 && G.en.length < 40) { r.cd = 1.3 + 1.5 * r.hp / RIFT_HP; spawn(r.x - sgn(r.x) * 10, guardKind(), 1); } }
    else r.hp = Math.min(RIFT_HP, r.hp + 6 * dt);
  }
  // shots
  for (const b of bolts) {
    b.t += dt / b.T;
    if (b.t >= 1) {
      b.done = 1;
      if (b.foe) spitLands(b);
      else if (b.spear) spearLands(b);
      else if (b.rock) { Sound.play('boom'); shake = Math.max(shake, 0.25); puff(b.x1, GY - 4, '#8a7a6a', 14, 60); for (const e of G.en) if (!kind(e).fly && Math.abs(e.x - b.x1) < 46) hurtEnemy(e, 45); const r = nearest(G.rifts, b.x1, 60); if (r) hurtRift(r, 70); }
      else { const e = nearest(G.en, b.x1, 16); if (e) hurtEnemy(e, (b.dmg || 10) * (kind(e).tough ? 0.4 : 1)); else { const r = nearest(G.rifts, b.x1, 40); if (r) hurtRift(r, 8); } }
    }
  }
  bolts = bolts.filter(b => !b.done);
  G.en = G.en.filter(e => !e.dead); G.units = G.units.filter(u => u.hp > 0);
  if (G.hp <= 0) lose('Your knight has fallen.'); else if (K.hp <= 0) lose('The keep has fallen.');
  Sound.mode(G.en.some(e => !e.guard || Math.abs(e.x - G.kx) < 500) ? 'battle' : G.t > DUSK && !G.won ? 'night' : lvl() === 2 ? 'winter' : 'day');
}
function shoot(u, tx, y0, rock, high = 12) { const d = Math.abs(tx - u.x); bolts.push({ x0: u.x, y0, x1: tx, y1: GY - high, t: 0, T: rock ? 1.3 : 0.25 + d / 420, h: rock ? 90 : 14 + d * 0.12, rock, dmg: u.dmg }); Sound.play('arrow'); u.d = sgn(tx - u.x); }
const front = s => { let w = 0; for (const q of G.sites) if (q.k === 'wall' && q.lv && sgn(q.x) === s) w = Math.max(w, Math.abs(q.x)); return w || 170; };

function updateUnits(dt) {
  const night = G.t > DUSK && !G.won, towers = G.sites.filter(s => s.k === 'tower' && s.lv), farms = G.sites.filter(s => s.k === 'farm' && s.lv), fr = { '-1': front(-1), 1: front(1) };
  // bowmen man the towers nearest the front line first, and about half stay free to fight on the ground
  towers.sort((a, b) => Math.abs(fr[sgn(a.x)] - Math.abs(a.x)) - Math.abs(fr[sgn(b.x)] - Math.abs(b.x)));
  const spots = towerSpots(towers);
  let na = 0, ns = 0, nf = 0, nc = 0, arm = 0;
  const jobs = []; // building and repair work
  if (G.keep.work > 0) jobs.push({ x: 0, s: G.keep });
  for (const s of G.sites) { if (s.work > 0) jobs.push({ x: s.x, s }); else if (s.k === 'wall' && s.lv && s.hp < wallMax(s) && !nearest(G.en, s.x, 120)) jobs.push({ x: s.x, s, fix: 1 }); }
  for (const c of G.chop) jobs.push({ x: c.x, s: c, tree: 1 });
  if (!jobs.length && G.keep.hp < KEEP[G.keep.lv].hp) jobs.push({ x: 0, s: G.keep, fix: 1 });
  const claimed = { ...G.stock };
  // On the march soldiers lead, then bowmen, then the knight, with catapults behind. Near the keep the knight's own direction decides which way is forward.
  const lead = Math.abs(G.kx) > 200 ? sgn(G.kx) : G.kd, rush = G.mv === 2 ? gallop() * 1.08 : WALK * 1.5;
  for (const u of G.units) {
    u.cd -= dt; u.up = 0; let sp = SPEED[u.j];
    if (u.j === 'villager') {
      let tool = null; for (const k in TOOLS) if (claimed[k] > 0 && (!tool || Math.abs(TOOLS[k].x - u.x) < Math.abs(TOOLS[tool].x - u.x))) tool = k;
      if (tool) { claimed[tool]--; if (go(u, TOOLS[tool].x, sp, dt)) { G.stock[tool]--; u.j = TOOLS[tool].job; u.hp = HP[u.j]; puff(u.x, GY - 16, '#f2c55c', 8); Sound.play('done'); } }
      else go(u, -60 + Math.sin(time * 0.15 + u.s * 9) * 70, sp * 0.5, dt);
    } else if (u.j === 'builder') {
      let j = null; for (const q of jobs) { const c = Math.abs(q.x - u.x) + (q.fix ? 200 : q.tree ? 400 : 0) + (q.n || 0) * 250 + (night && Math.abs(q.x) > Math.max(500, fr[sgn(q.x)] + 5) ? 20000 : 0); if (!j || c < j.c) j = { ...q, c, q }; }
      if (j && j.c < 20000) {
        j.q.n = (j.q.n || 0) + 1; // share the jobs out
        if (go(u, j.x + (u.s - 0.5) * 36, sp, dt)) {
          u.work = 1; if (u.cd <= 0) { u.cd = 0.55; Sound.play('knock'); puff(u.x + u.d * 8, GY - 14, '#d9b27c', 3, 20, 10); }
          const s = j.s;
          if (j.fix) s.hp = Math.min(s === G.keep ? KEEP[s.lv].hp : wallMax(s), s.hp + 12 * dt);
          else if (j.tree) { s.work -= dt; if (s.work <= 0 && !G.cut[s.i]) { G.cut[s.i] = 1; G.timber++; G.chop = G.chop.filter(c => c !== s); falling.push({ i: s.i, t: 0, d: u.x < s.x ? 1 : -1 }); Sound.play('boom'); } }
          else if (s.work > 0 && !s.fast && G.timber > 0) { G.timber--; s.fast = 1; }
          else if (s.work > 0 && (s.work -= dt * (s.fast ? 2 : 1)) <= 0) { s.fast = 0; s.work = 0; s.lv++; s.hp = s === G.keep ? KEEP[s.lv].hp : s.k === 'wall' ? WALL[s.lv].hp : 1; puff(j.x, GY - 30, '#f2e2b8', 26, 60); Sound.play('done'); if (s === G.keep) news(`${KEEP[s.lv].n} built: ${KEEP[s.lv].gives}`); }
        }
      } else go(u, 90 + u.s * 70, sp * 0.7, dt);
    } else if (u.j === 'farmer') {
      const f = farms[(nf++ / 4) | 0];
      if (!f || night) go(u, -90 - u.s * 90, sp, dt);
      else if (go(u, f.x + ((nf - 1) % 4 - 1.5) * 24, sp, dt)) { u.gr = (u.gr || 0) + dt; if (u.gr > (lvl() === 2 ? 48 : 24)) { u.gr = 0; const p = G.piles.find(q => q.x === f.x); if (p) p.n++; else G.piles.push({ x: f.x, n: 1 }); } }
    } else {
      const arch = u.j === 'archer', cat = u.j === 'catapult';
      let post, range = arch ? 215 : cat ? 340 : 0;
      u.dmg = 10;
      if (arch && na < spots.length) { const { x, T } = spots[na++]; post = x; u.up = T.high; range = T.range; u.dmg = T.dmg; u.cover = T.cover; }
      else if (G.rally) {
        const off = arch ? 18 + (arm++ % 8) * 9 : cat ? -34 - (nc++ % 5) * 32 : 96 + (ns++ % 6) * 12;
        post = clamp(G.kx + lead * off, 60 - EDGE, EDGE - 60);
        if (Math.abs(post - u.x) > 24) sp = Math.max(sp, rush); // hurry into place, even when the knight gallops
      }
      else { const i = cat ? nc++ : arch ? na++ : ns++, s = i % 2 ? -1 : 1; post = s * (fr[s] - (cat ? 100 : arch ? 34 : 22) - ((i >> 1) % 8) * 8); }
      if (G.storm && !cat) range *= 0.68;
      if (range) {
        const e = nearest(G.en, u.x, range, q => !cat || !kind(q).fly && Math.abs(q.x - u.x) > 50), r = G.rifts.find(q => q.hp > 0 && Math.abs(q.x - u.x) < range - 20), t = e || r;
        if (t && u.cd <= 0 && (!u.up || Math.abs(u.x - post) < 4)) { u.cd = cat ? 4.2 : rand(1.1, 1.5); shoot(u, t.x + (e ? e.d * e.sp * (cat ? 1.2 : 0.3) * (e.stop ? 0 : 1) + rand(-6, 6) : 0), GY - (cat ? 40 : u.up ? u.up + 14 : 18), cat, e ? 12 + (e.y || 0) : 30); }
        if (u.up && Math.abs(u.x - post) > 4) u.up = 0;
        if (e && !u.up && !G.rally && Math.abs(u.x - post) < 60) u.mv = 0; else go(u, post, sp, dt);
      } else {
        const e = nearest(G.en, u.x, 170, q => !kind(q).fly && (G.rally || Math.abs(q.x) < fr[sgn(q.x)] + 60)), r = G.rally && G.rifts.find(q => q.hp > 0 && Math.abs(q.x - u.x) < 240), t = e || r;
        if (t) { const near2 = Math.abs(t.x - u.x) < (e ? 22 : 40); if (near2) { u.mv = 0; u.d = sgn(t.x - u.x); if (u.cd <= 0) { u.cd = 0.8; u.st = 0.15; e ? hurtEnemy(e, 14) : hurtRift(r, 12); Sound.play('hit'); } } else go(u, t.x, sp, dt); }
        else go(u, post, sp, dt);
      }
      u.st = Math.max(0, (u.st || 0) - dt);
    }
  }
}
function goal() {
  const b = count('builder'), wallUp = G.sites.filter(s => s.k === 'wall' && (s.lv || s.work)).length;
  if (G.won) return 'The curse is broken. Dawn Keep is yours to enjoy.';
  if (isNight()) return G.en.some(e => !e.guard) || G.queue.length ? 'The curse is attacking. Hold the walls until dawn.' : 'Quiet for now. Dawn is coming.';
  const pile = G.piles.find(p => !p.chest && p.n > 30);
  if (G.keep.lv === 0 && !G.keep.work) return `This small camp is all you have. Stop at the tent and ${HOLD} to grow it.`;
  if (pile) return 'A trader left coins to the right of your camp. Go and collect them.';
  if (G.traders.some(t => t.st === 'wait')) return 'Pay the trader 1 coin to go home, or there will be no goods from them tomorrow.';
  if (!b && G.keep.lv) return 'You have no builder. Hire a villager and buy a hammer.';
  if (G.keep.lv < 1) return 'Your builder is at work. Traders bring coins through the day, so stay close.';
  if (wallUp < 2) return 'Build a wall on each side before night falls.';
  if (count('archer') < 4) return 'Hire villagers and buy bows. You want at least 4 bowmen tonight.';
  if (G.keep.lv >= 3 && G.coins >= 60 && !G.sites.some(s => s.k === 'tower' && (s.lv > 1 || s.lv && s.work))) return 'Your towers can be rebuilt in stone. Stop beside one to upgrade it.';
  if (G.keep.lv >= 2 && G.coins >= 20 && !G.gear.lance) return 'The forge, just right of the keep, can sharpen your lance and strengthen your armour.';
  if (!G.timber && !Object.keys(G.cut).length && !G.chop.length) return 'Pay a coin at a tree to have it cut. Timber makes the next building go up twice as fast.';
  if (G.keep.lv < 4) return G.keep.work ? `The ${KEEP[G.keep.lv + 1].n.toLowerCase()} is going up.` : `Upgrade to a ${KEEP[G.keep.lv + 1].n.toLowerCase()} to unlock ${KEEP[G.keep.lv + 1].gives}.`;
  if (G.rally) return 'Lead the army to a rift at the far end of the land and destroy it.';
  if (count('soldier') < 4) return 'Train soldiers at the sword stall for your army.';
  if (!count('catapult')) return 'Build a catapult at the workshop, left of the keep.';
  if (Math.max(front(1), front(-1)) < 1200) return 'Push outward. Walls and watchtowers can go up through the jungle, all the way to the rifts.';
  return 'When your army is strong, press F at dawn and march on a rift.';
}

/* ---------- drawing ---------- */
const $ = i => document.getElementById(i), cv = $('c'), OPAQUE = { alpha: false }, sc = cv.getContext('2d', OPAQUE);
let VW = 640, VH = 360, light = mk(640, 300), lg = light.getContext('2d', OPAQUE), still = mk(640, WATER), st2 = still.getContext('2d', OPAQUE);
function resize() {
  // Every game pixel covers a whole number of screen pixels, so nothing shimmers while riding.
  // Spare height goes to the river, and a slightly short window trims empty sky.
  const dpr = devicePixelRatio || 1, w = innerWidth * dpr, h = innerHeight * dpr, tall = w / h < 320 / 360;
  let n = tall ? w / 320 : h / 360; const up = Math.ceil(n - 0.01);
  n = Math.max(1, !tall && 360 - h / up <= 55 ? up : Math.floor(n + 0.01)); n = Math.max(n, Math.ceil(w / 1000));
  VW = Math.ceil(w / n); VH = tall ? 360 : clamp(Math.ceil(h / n), 360, 460); cv.width = VW; cv.height = VH;
  cv.style.width = VW * n / dpr + 'px'; cv.style.height = VH * n / dpr + 'px';
  cv.style.top = (tall ? Math.round((h - VH * n) / 2) : Math.round(h - VH * n)) / dpr + 'px';
  light.width = VW; light.height = WATER; still.width = VW; still.height = WATER; sc.imageSmoothingEnabled = false;
}
const SKY = [
  [0, [70, 70, 130], [224, 142, 140], [255, 214, 165], [236, 200, 196]], [0.1, [72, 140, 196], [150, 200, 220], [246, 232, 200], [255, 255, 255]],
  [0.5, [72, 140, 196], [156, 200, 216], [248, 228, 190], [255, 252, 244]], [0.62, [66, 48, 110], [206, 92, 96], [255, 180, 104], [246, 176, 150]],
  [0.7, [10, 16, 48], [26, 40, 84], [58, 76, 126], [86, 102, 160]], [0.93, [12, 18, 52], [34, 46, 92], [76, 84, 134], [88, 102, 160]], [1, [70, 70, 130], [224, 142, 140], [255, 214, 165], [236, 200, 196]]
];
function sky(t) { let i = 0; while (t > SKY[i + 1][0]) i++; const a = SKY[i], b = SKY[i + 1], k = (t - a[0]) / (b[0] - a[0]); return [1, 2, 3, 4].map(j => a[j].map((v, q) => v + (b[j][q] - v) * k)); }
const css = (c, a = 1) => `rgba(${c.map(v => v | 0).join()},${a})`;
function plantTrees(seed) {
  const r = rng(seed), a = [];
  for (let x = -3350; x < 3350; x += 20 + r() * 34) { const d = Math.abs(x); if (d < 860 && r() > 0.1) continue; if (d > EDGE - 130 || POSTS.some(p => Math.abs(d - p + 25) < 48)) continue; a.push({ x, i: (r() * 9) | 0, k: 0.8 + r() * 0.45, f: r() > 0.5, b: r() > 0.55 ? (r() * 3 | 0) : -1, dead: d > 2650 }); }
  return a;
}
let TREES = plantTrees(77);
const STARS = Array.from({ length: 110 }, (_, i) => { const r = rng(i + 400); return [r(), r() * 170, r()]; });
const CLOUDS = Array.from({ length: 7 }, (_, i) => { const r = rng(i + 50); return { x: r() * 1400, y: 20 + r() * 80, w: 60 + r() * 80, s: 2 + r() * 4, p: Array.from({ length: 9 }, () => [r(), r(), r()]) }; });
function put(img, x, y, flip) { x = Math.round(x - img.width / 2); y = Math.round(y - img.height); if (x > VW || x + img.width < 0) return; if (flip) { sc.save(); sc.translate(x + img.width, y); sc.scale(-1, 1); sc.drawImage(img, 0, 0); sc.restore(); } else sc.drawImage(img, x, y); }
function layer(img, k, y, a = 1) { sc.globalAlpha = a; sc.imageSmoothingEnabled = true; sc.drawImage(img, -(((cam * k) % LAY + LAY) % LAY), y - img.height); sc.imageSmoothingEnabled = false; sc.globalAlpha = 1; } // glides between pixels
const SLOT_Y = GY - 108;
// One soft glow picture per colour, reused for every light: much cheaper than new gradients each frame.
const GLOWS = {};
function glow(c) {
  const k = c.join(); if (GLOWS[k]) return GLOWS[k];
  const q = mk(128, 128), g = q.getContext('2d'), a = g.createRadialGradient(64, 64, 1, 64, 64, 64);
  a.addColorStop(0, css(c, 0.85)); a.addColorStop(0.45, css(c, 0.34)); a.addColorStop(1, css(c, 0)); g.fillStyle = a; g.fillRect(0, 0, 128, 128);
  return GLOWS[k] = q;
}
let LOW = false, pace = 16.7; // LOW drops a few light effects on slow computers
// Coins needed are shown as empty slots that fill up as you pay.
function slots(X) {
  const b = near; if (!b || !b.cost || mode !== 'play') return;
  const per = b.cost <= 20 ? 1 : b.cost <= 50 ? 5 : 10, n = Math.ceil(b.cost / per), cols = Math.min(10, n), rows = Math.ceil(n / cols), paid = pay && pay.id === b.id ? pay.n : 0;
  const w = cols * 13 + 5, h = rows * 13 + 5, x0 = Math.round(clamp(X(b.x) - w / 2, 3, VW - w - 3)), y0 = SLOT_Y - h + 8;
  sc.fillStyle = 'rgba(28,24,48,.86)'; sc.fillRect(x0 + 1, y0, w - 2, h); sc.fillRect(x0, y0 + 1, w, h - 2);
  for (let i = 0; i < n; i++) {
    const r = i / cols | 0, inRow = Math.min(cols, n - r * cols), x = x0 + 3 + (i % cols) * 13 + ((cols - inRow) * 13 >> 1), y = y0 + 3 + r * 13, full = paid >= Math.min(b.cost, (i + 1) * per);
    sc.drawImage(full ? ART.coin : ART.slot, x, y);
  }
}
let LIGHTS = [];
const lamp = (x, y, r, c = [255, 170, 80], a = 1) => LIGHTS.push([x, y, r, c, a]);
function flame(x, y, s) { for (let i = 0; i < 5; i++) { const h = s * (0.6 + 0.4 * Math.sin(time * 9 + i * 2 + x)); sc.fillStyle = ['#d9482c', '#f08a2c', '#ffd26a'][i % 3]; const w = Math.max(1, s * 0.5 - i * s * 0.08) | 0; sc.fillRect(Math.round(x - w / 2 + Math.sin(time * 7 + i) * 1.5), Math.round(y - h * (0.4 + i * 0.16)), w, Math.ceil(h * 0.45)); } }

function draw() {
  const X = x => x - cam + VW / 2, [c0, c1, c2, amb] = landSky(G.t), dark = clamp((170 - amb[1]) / 68, 0, 1);
  LIGHTS = [];
  const sky1 = sc.createLinearGradient(0, 0, 0, 240); sky1.addColorStop(0, css(c0)); sky1.addColorStop(0.55, css(c1)); sky1.addColorStop(1, css(c2)); sc.fillStyle = sky1; sc.fillRect(0, 0, VW, VH);
  if (dark > 0.02) for (const [x, y, s] of STARS) { sc.fillStyle = `rgba(255,250,235,${dark * (0.35 + 0.6 * Math.abs(Math.sin(time * (0.4 + s) + s * 20)))})`; sc.fillRect(x * VW | 0, y | 0, s > 0.85 ? 2 : 1, s > 0.85 ? 2 : 1); }
  // sun and moon
  const sunT = G.t / 0.68, mT = (G.t - 0.66) / 0.34, orb = (k, r, col, halo) => { const x = VW * (0.12 + k * 0.76), y = 190 - Math.sin(k * Math.PI) * 140, g = sc.createRadialGradient(x, y, r, x, y, r * 6); g.addColorStop(0, halo); g.addColorStop(1, 'rgba(255,255,255,0)'); sc.fillStyle = g; sc.fillRect(x - r * 6, y - r * 6, r * 12, r * 12); E(sc, col, x, y, r); return [x, y, r]; };
  if (sunT < 1) orb(sunT, 15, '#fff3cf', 'rgba(255,226,160,.55)');
  if (mT > 0) { const [x, y] = orb(mT, 13, '#eef0ff', 'rgba(190,205,255,.35)'); E(sc, '#d3d8f2', x + 4, y - 3, 3); E(sc, '#d3d8f2', x - 5, y + 4, 2); }
  for (const c of CLOUDS) { const x = ((c.x + time * c.s - cam * 0.03) % (VW + 300) + VW + 300) % (VW + 300) - 150; for (const [a, b, q] of c.p) { sc.fillStyle = css(c2.map(v => v + (255 - v) * 0.45), 0.3); const w = c.w * (0.25 + q * 0.3); E(sc, sc.fillStyle, x + a * c.w, c.y + b * 9, w, 3 + q * 5); } }
  const haze = (y, h, a) => { const g = sc.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, css(c2, 0)); g.addColorStop(1, css(c2, a)); sc.fillStyle = g; sc.fillRect(0, y, VW, h); };
  layer(ART.far, 0.06, 262); haze(130, 130, 0.65); layer(ART.mid, 0.14, 268); haze(160, 110, 0.5); layer(ART.woodsFar, 0.3, 272); haze(170, 100, 0.45); layer(ART.woodsNear, 0.55, 274, clamp((Math.abs(cam) - 200) / 700 + 0.45, 0.45, 1)); haze(200, 75, 0.25);
  // sun shafts
  if (!LOW && G.t > 0.02 && G.t < 0.6) { sc.globalCompositeOperation = 'lighter'; for (let i = 0; i < 5; i++) { const x = ((i * 190 - cam * 0.4) % (VW + 200) + VW + 200) % (VW + 200) - 100; sc.globalAlpha = 0.05 + 0.03 * Math.sin(time * 0.5 + i); P(sc, css(c2), x, 0, x + 34, 0, x - 60, GY, x - 130, GY); } sc.globalAlpha = 1; sc.globalCompositeOperation = 'source-over'; }
  // trees
  for (const [ti, t] of TREES.entries()) { const x = X(t.x); if (x < -130 || x > VW + 130) continue;
    const fall = G.cut[ti] && falling.find(f => f.i === ti);
    if (G.cut[ti]) put(ART.stump, x, GY + 5);
    if (G.cut[ti] && !fall) { if (t.b >= 0) put(ART.bush[t.b], x + 26, GY + 4); continue; } const im = (t.dead && !G.won ? ART.dead : ART.trees)[t.i], w = im.width * t.k | 0, h = im.height * t.k | 0; sc.save(); sc.translate(Math.round(x), GY + 3); if (fall) { sc.rotate(fall.d * Math.min(1, fall.t) ** 2 * 1.5); sc.globalAlpha = clamp(3 - fall.t * 2, 0, 1); } if (t.f) sc.scale(-1, 1); sc.drawImage(im, -w / 2 | 0, -h, w, h); sc.restore(); if (G.chop.length && G.chop.some(c => c.i === ti)) { sc.fillStyle = '#a8263a'; sc.fillRect(Math.round(x) - 7, GY - 24, 14, 4); sc.fillRect(Math.round(x) + 4, GY - 22, 3, 9); } if (t.b >= 0) put(ART.bush[t.b], x + 26, GY + 4); }
  // rifts
  for (const r of G.rifts) {
    const x = X(r.x); if (x < -160 || x > VW + 160) continue;
    if (r.hp > 0) {
      for (let i = 0; i < 9; i++) { const k = 1 - i / 9, w = Math.sin(time * 1.6 + i) * 3; E(sc, ['#2a0f4f', '#471b85', '#6d2cc4', '#9a55f0', '#c79bff'][(i + (time * 3 | 0)) % 5], x + w, GY - 64, 46 * k, 68 * k, Math.sin(time + i) * 0.1); }
      lamp(x, GY - 60, 170, [150, 80, 255], 0.9); if (Math.random() < 0.4) fxs.push({ x: r.x + rand(-50, 50), y: GY - rand(0, 60), vx: 0, vy: -24, g: 0, c: '#b07bff', s: 2, life: 1.4 });
      sc.fillStyle = '#0008'; sc.fillRect(x - 40, GY - 184, 80, 4); sc.fillStyle = '#b07bff'; sc.fillRect(x - 40, GY - 184, 80 * r.hp / RIFT_HP, 4);
    }
    if (r.hp > 0) put(ART.rift, x, GY + 6); else { sc.save(); sc.beginPath(); sc.rect(0, GY - 46, VW, 60); sc.clip(); put(ART.rift, x, GY + 6); sc.restore(); }
  }
  // kingdom
  const K = G.keep, ki = ART.keep[K.lv]; put(ki, X(0), GY + 5);
  if (K.work > 0) scaffold(X(0), ki.width * 0.8, ART.keep[K.lv + 1].height * 0.8);
  if (K.lv > 1) { lamp(X(0), GY - 50, 100 + K.lv * 18); lamp(X(0), GY - ki.height * 0.6, 70); } else { sc.drawImage(ART.fire, X(56) - 13 | 0, GY - 6); flame(X(56), GY - 2, 16); lamp(X(56), GY - 10, 110); }
  if (K.hp < KEEP[K.lv].hp) bar(X(0), GY - ki.height - 6, 60, K.hp / KEEP[K.lv].hp);
  // the village fills in as the keep grows
  if (K.lv) { put(ART.market, X(MARKET_X), GY + 4); lamp(X(MARKET_X - 48), GY - 30, 60); }
  if (K.lv >= 4) { put(ART.workshop, X(SHOP_X), GY + 4); lamp(X(SHOP_X), GY - 22, 60); }
  drawGearPlaces(X);
  for (const k in TOOLS) { const T = TOOLS[k]; if (K.lv < T.keep) continue; put(ART.stall[k], X(T.x), GY + 4); for (let i = 0; i < G.stock[k]; i++) { sc.fillStyle = '#f2c55c'; sc.fillRect(X(T.x) - 11 + i * 6 | 0, GY - 46, 4, 4); } lamp(X(T.x), GY - 24, 46, undefined, 0.6); }
  // hiring fire, with people waiting
  sc.drawImage(ART.fire, X(CAMP_X) - 13 | 0, GY - 5); flame(X(CAMP_X), GY - 1, 14); lamp(X(CAMP_X), GY - 10, 95);
  for (let i = 0; i < G.wait; i++) { const o = [-24, 22, -38, 36, -52][i]; put(ART.p.wanderer[0], X(CAMP_X + o), GY + 4 + (Math.sin(time * 1.5 + i) > 0.6 ? 1 : 0), o > 0); }
  for (const s of G.sites) {
    const x = X(s.x); if (x < -80 || x > VW + 80) continue;
    if (!s.lv && !s.work && K.lv + 1 < s.keep) continue;
    if (s.k === 'farm') { put(ART.farm[s.lv], x, GY + 7); if (s.lv) { const ripe = clamp(G.t / 0.6, 0.2, 1); for (let i = 0; i < 24; i++) { const wx = x - 48 + i * 4, h = (6 + (i * 7) % 5) * ripe | 0, sw = Math.sin(time * 1.6 + i * 0.5) > 0 ? 1 : 0; sc.fillStyle = ripe > 0.7 ? '#e0b848' : '#86a850'; sc.fillRect(wx | 0, GY + 1 - h, 1, h); sc.fillRect((wx | 0) + sw, GY - h - 2, 2, 3); } } }
    else { const im = ART[s.k][s.lv]; put(im, x, GY + 5, s.x < 0); if (s.lv) { if (s.k === 'wall') { lamp(x - sgn(s.x) * 12, GY - 34, 60); flame(x - sgn(s.x) * 15, GY - 30, 7); if (s.hp < wallMax(s)) bar(x, GY - im.height - 2, 30, s.hp / wallMax(s)); } else lamp(x, GY - 74, 60); } }
    if (s.work > 0) scaffold(x, s.k === 'farm' ? 90 : 40, s.k === 'farm' ? 14 : 60);
  }
  for (const p of G.piles) { const x = X(p.x); if (x < -40 || x > VW + 40) continue; if (p.chest) { put(ART.chest, x, GY + 3); lamp(x, GY - 6, 34, [255, 210, 110], 0.5); } else { const n = Math.min(28, Math.ceil(p.n / 2.5)); for (let i = 0, row = 7, c = 0, y = 0; i < n; i++) { sc.drawImage(ART.coin, x - row * 4 + c * 8 | 0, GY - 6 - y * 5 | 0); if (++c >= row) { c = 0; row = Math.max(2, row - 1); y++; } } lamp(x, GY - 6, 40, [255, 210, 110], 0.6); } }
  // people
  G.traders.forEach((t, i) => { if (t.st !== 'away') { put(ART.trader[i][t.mv ? (time * 9 | 0) % 6 : 0], X(t.x), GY + 4, t.d < 0); lamp(X(t.x), GY - 16, 40, undefined, 0.7); } });
  for (const u of G.units) {
    const x = X(u.x); if (x < -50 || x > VW + 50) continue;
    if (u.j === 'catapult') { put(ART.cat[u.cd > 3.6 ? 2 : u.cd > 2.6 ? 1 : 0], x, GY + 5, u.d < 0); continue; }
    const f = u.mv ? ((time * 10 + u.s * 6) | 0) % 6 : u.work && u.cd > 0.3 ? 1 : 0; u.work = 0;
    put(ART.p[u.j][f], x + (u.st > 0 ? u.d * 4 : 0), GY + 4 + ((u.s * 4) | 0) - (u.up || 0), u.d < 0);
  }
  for (const e of G.en) { const x = X(e.x); if (x > -80 && x < VW + 80) drawEnemy(e, x); }
  // knight
  const fr = G.mv === 2 ? KN.run[(time * 15 | 0) % 8] : G.mv ? KN.walk[(time * 10 | 0) % 8] : KN.idle[(time * 1.2 | 0) % 2], kx = X(G.kx);
  put(fr, kx, GY + 7, G.kd < 0); lamp(kx, GY - 30, 105, [255, 205, 150], 0.8);
  if (G.slash > 0) { const gl = G.gear.lance; sc.strokeStyle = `rgba(${['255,250,230', '255,255,255', '150,215,255', '255,180,70'][gl]},${G.slash / 0.18})`; sc.lineWidth = 3 + gl; sc.beginPath(); const a = G.kd > 0 ? -1 : Math.PI - 1; sc.arc(kx + G.kd * 12, GY - 24, 32 + gl * 5, a, a + 2); sc.stroke(); }
  if (G.gear.lance > 1) lamp(kx + G.kd * 16, GY - 62, 46, G.gear.lance > 2 ? [255, 150, 50] : [110, 180, 255]);
  if (G.rally) { sc.fillStyle = '#4a3a33'; sc.fillRect(kx - G.kd * 20 | 0, GY - 86, 2, 46); P(sc, '#f2c55c', kx - G.kd * 20, GY - 86, kx - G.kd * (44 + Math.sin(time * 5) * 2), GY - 79, kx - G.kd * 20, GY - 70); }
  for (const b of bolts) { const q = t => [X(b.x0 + (b.x1 - b.x0) * t), b.y0 + (b.y1 - b.y0) * t - Math.sin(t * Math.PI) * b.h], [x, y] = q(b.t), [x2, y2] = q(b.t - 0.06); if (b.rock) { E(sc, '#6f6a72', x, y, 4); } else if (b.spear) { const [x3, y3] = q(b.t - 0.12); L(sc, '#8d5f38', 3, x3, y3, x2, y2); L(sc, '#eef3f8', 3, x2, y2, x, y); } else if (b.foe) { E(sc, '#4f9a4a', x, y, 4); E(sc, '#c4f7a8', x - 1, y - 1, 2); lamp(x, y, 24, [130, 240, 110]); } else { sc.strokeStyle = '#f4ead0'; sc.lineWidth = 1; sc.beginPath(); sc.moveTo(x2, y2); sc.lineTo(x, y); sc.stroke(); } }
  // ground
  let gx = -((cam % 640) + 640) % 640; for (; gx < VW; gx += 640) sc.drawImage(ART.ground, Math.round(gx), GY - 4);
  for (const f of fxs) { if (!f.coin) { sc.fillStyle = f.c; sc.fillRect(X(f.x) | 0, f.y | 0, f.s, f.s); } }
  // light
  lg.globalCompositeOperation = 'source-over'; lg.fillStyle = css(amb); lg.fillRect(0, 0, VW, WATER);
  if (dark > 0.02) { lg.globalCompositeOperation = 'lighter'; for (const [x, y, r, c, a] of LIGHTS) { if (x < -r || x > VW + r) continue; const fl = a * dark * (0.9 + 0.1 * Math.sin(time * 8 + x)), g = glow(c); lg.globalAlpha = clamp(fl, 0, 1); lg.drawImage(g, x - r, y - r, r * 2, r * 2); } lg.globalAlpha = 1; }
  sc.globalCompositeOperation = 'multiply'; sc.drawImage(light, 0, 0);
  sc.globalCompositeOperation = 'lighter';
  if (dark > 0.02) { if (!LOW) for (const [x, y, r, c, a] of LIGHTS) { if (x < -r || x > VW + r) continue; const q = r * 0.55; sc.globalAlpha = 0.26 * dark * a; sc.drawImage(glow(c), x - q, y - q, q * 2, q * 2); } sc.globalAlpha = 1; if (lvl() === 1) for (let i = 0; i < 16; i++) { const x = ((i * 97 + Math.sin(time * 0.5 + i) * 30 - cam) % (VW + 40) + VW + 40) % (VW + 40), y = GY - 20 - ((i * 37) % 60) + Math.sin(time + i * 2) * 8; sc.fillStyle = `rgba(220,255,140,${dark * Math.max(0, Math.sin(time * 1.4 + i * 1.7)) * 0.8})`; sc.fillRect(x | 0, y | 0, 2, 2); } }
  sc.globalCompositeOperation = 'source-over';
  // drifting leaves by day
  if (lvl() === 2) drawSnow(); else for (let i = 0; i < 10; i++) { const x = ((i * 173 + time * 16 - cam) % (VW + 40) + VW + 40) % (VW + 40) - 20, y = (i * 61 + time * (9 + i)) % 250; if (dark < 0.5) { sc.fillStyle = ['#f0bd58', '#cf8738', '#cfdb7d'][i % 3]; sc.fillRect(x | 0, y | 0, 2, 1 + (Math.sin(time * 4 + i) > 0 ? 1 : 0)); } }
  // river with live reflection
  st2.drawImage(cv, 0, 0);
  const rs = LOW ? 4 : 2;
  for (let r = 0; r < VH - WATER; r += rs) { const sy = Math.max(0, WATER - 2 - r * 1.9) | 0, o = Math.round(Math.sin(r * 0.5 + time * 2.2) * (0.6 + r * 0.045) * (lvl() === 2 ? 0.3 : 1)); sc.drawImage(still, 0, sy, VW, 1, o, WATER + r, VW, rs); }
  const wg = sc.createLinearGradient(0, WATER, 0, VH); wg.addColorStop(0, css([c0[0] * 0.4, c0[1] * 0.55, c0[2] * 0.6], 0.3)); wg.addColorStop(1, css([c0[0] * 0.3, c0[1] * 0.42, c0[2] * 0.52], 0.78)); sc.fillStyle = wg; sc.fillRect(0, WATER, VW, VH - WATER);
  for (let i = 0; i < 46; i++) { const y = WATER + 3 + (i * 29) % (VH - WATER - 4), x = ((i * 211 - cam * (1 + (y - WATER) / 160) + Math.sin(time * 0.7 + i) * 12) % (VW + 60) + VW + 60) % (VW + 60) - 30; sc.fillStyle = css(c2, 0.14 + 0.2 * Math.max(0, Math.sin(time * 1.8 + i * 3))); sc.fillRect(x | 0, y, 8 + (i * 5) % 18, 1); }
  sc.fillStyle = 'rgba(255,255,255,.25)'; sc.fillRect(0, WATER, VW, 1);
  if (lvl() === 2) drawIce();
  slots(X);
  for (const f of fxs) if (f.coin) { const k = 1 - f.life / f.max; sc.drawImage(ART.coin, X(f.x + (f.tx - f.x) * k) - 5 | 0, f.y + (f.ty - f.y) * k - Math.sin(k * 3.1) * 16 - 5 | 0); }
}
function bar(x, y, w, k) { sc.fillStyle = '#000a'; sc.fillRect(x - w / 2 | 0, y | 0, w, 3); sc.fillStyle = k > 0.4 ? '#8fc46a' : '#d9485a'; sc.fillRect(x - w / 2 | 0, y | 0, w * k, 3); }
// The strip under the day shows the whole land: walls, towers, people, enemies and the rifts.
function drawMap() {
  const m = $('map'), g = m.getContext('2d'), w = m.width, h = m.height, X = x => (x / (EDGE + 80) + 1) * w / 2;
  g.clearRect(0, 0, w, h); R(g, 'rgba(28,24,48,.75)', 0, 0, w, h); R(g, '#7fb162', 0, h - 5, w, 3);
  for (const r of G.rifts) R(g, r.hp > 0 ? '#b07bff' : '#6b6470', X(r.x) - 4, 4, 8, h - 9);
  for (const s of G.sites) if (s.lv && s.k !== 'farm') s.k === 'wall' ? R(g, '#d5d9e4', X(s.x) - 2, h - 17, 4, 12) : R(g, '#e0894a', X(s.x) - 2, h - 13, 4, 8);
  R(g, '#f2c55c', X(0) - 6, h - 19, 12, 14);
  for (const u of G.units) R(g, '#9fd0ff', X(u.x) - 1, h - 8, 2, 3);
  for (const e of G.en) R(g, '#ff5d7a', X(e.x) - 2, h - 9, 4, 4);
  P(g, '#fff', X(G.kx) - 5, 1, X(G.kx) + 5, 1, X(G.kx), 9);
}
function scaffold(x, w, h) { sc.fillStyle = '#b98a52'; for (let i = 0; i <= 3; i++) sc.fillRect(x - w / 2 + i * w / 3 | 0, GY - h | 0, 2, h); for (let y = 10; y <= h; y += 20) sc.fillRect(x - w / 2 | 0, GY - y | 0, w, 2); }

/* ---------- screens and input ---------- */
let hudT = 0;
function hud() {
  $('cn').textContent = G.coins; $('hp').style.width = clamp(G.hp / maxHp() * 100, 0, 100) + '%';
  const h = G.t < 0.12 ? 'dawn' : G.t < DUSK ? 'day' : G.t < NIGHT ? 'dusk' : 'night'; $('when').textContent = (lvl() === 2 ? 'Frozen Reach, day ' : 'Day ') + `${G.day}, ${h}`;
  $('folk').textContent = [['archer', 'bowman', 'bowmen'], ['builder', 'builder', 'builders'], ['farmer', 'farmer', 'farmers'], ['soldier', 'soldier', 'soldiers'], ['catapult', 'catapult', 'catapults'], ['villager', 'idle', 'idle']].map(([j, a, b]) => [count(j), count(j) === 1 ? a : b]).concat([[G.timber, 'timber']]).filter(a => a[0]).map(a => a.join(' ')).join(', ');
  drawMap(); $('goal').textContent = goal(); $('bR').setAttribute('aria-pressed', G.rally); $('bR').textContent = G.rally ? 'Send army home (F)' : 'Rally army (F)';
}
function tip() {
  const t = $('tip'), b = near; if (!b || mode !== 'play') { t.hidden = true; return; }
  t.hidden = false; const n = pay && pay.id === b.id ? pay.n : 0, key = b.label + '|' + b.cost + '|' + n + '|' + b.note;
  if (t.dataset.k !== key) { t.dataset.k = key; t.innerHTML = ''; t.append(b.label); const s = document.createElement('small'); s.textContent = b.cost ? `H${HOLD.slice(1)}: ${n ? n + ' of ' : ''}${b.cost} coin${b.cost > 1 ? 's' : ''}` : b.note; t.append(s); }
  const r = cv.getBoundingClientRect(), k = r.width / VW, w = t.offsetWidth;
  t.style.transform = `translate(${clamp((b.x - cam + VW / 2) * k - w / 2, 6, innerWidth - w - 6)}px,${Math.max(90, r.top + (b.cost ? SLOT_Y - 2 - (b.cost > 10 && b.cost <= 20 || b.cost > 100 ? 26 : 13) : SLOT_Y + 8) * k - t.offsetHeight)}px)`;
}
const SAVE = 'dawnkeep-save';
// Each level has its own save, so starting one never touches the other.
const slot = n => n === 2 ? SAVE + '-2' : SAVE;
function save() { try { localStorage.setItem(slot(lvl()), JSON.stringify(G)); localStorage.setItem('dawnkeep-last', lvl()); } catch { } }
function lastSave() { let n = 1; try { n = +localStorage.getItem('dawnkeep-last') || 1; } catch { } return load(n) || load(3 - n); }
function veteran() { const g = load(1); return g && g.won ? g : null; }
function load(n = lvl()) { try { const g = JSON.parse(localStorage.getItem(slot(n))); return !g ? null : g.v === 2 ? g : g.v === 1 ? upgrade(g) : null; } catch { return null; } }
// Saves from before the longer climb keep their people, coins and buildings.
function upgrade(g) {
  const n = fresh(), lv = [0, 2, 4, 5][g.keep.lv];
  for (const s of n.sites) { const o = g.sites.find(q => q.k === s.k && q.x === s.x); if (o) Object.assign(s, { lv: o.lv, hp: o.hp, work: o.work }); }
  return { ...n, ...g, v: 2, sites: n.sites, keep: { lv, hp: KEEP[lv].hp, work: 0 }, cut: {}, chop: [], timber: g.timber || 0 };
}
function show(id) { for (const s of ['title', 'help', 'end', 'pause']) $(s).hidden = s !== id; const on = mode !== 'title'; $('hud').hidden = !on; $('goal').hidden = !on || !!id; }
function begin(g) { G = g; G.gear = G.gear || noGear(); dress(); setLand(lvl()); pay = null; fxs = []; bolts = []; for (const k in keys) keys[k] = false; cam = G.kx; camOff = 0; falling = []; mode = 'play'; show(''); hud(); Sound.start(); Sound.hold(false); news(G.day === 1 ? LAND[lvl()] : 'Day ' + G.day); if (document.activeElement) document.activeElement.blur(); }
function endScreen(won) { mode = 'end'; $('bE3').hidden = !(won && lvl() === 1); $('eT').textContent = won ? (lvl() === 2 ? 'Both lands are free' : 'The curse is broken') : 'The kingdom is lost'; $('bE1').textContent = won ? 'Keep riding' : 'Return to last dawn'; $('eP').textContent = won ? `Both rifts are gone. It took you until day ${G.day}.` : ''; $('bE1').hidden = !won && !load(); $('bE2').textContent = lvl() === 2 ? 'Restart the Frozen Reach' : 'New kingdom'; show('end'); }
function lose(why) { if (mode !== 'play') return; Sound.play('fall'); endScreen(false); $('eP').textContent = `${why} You lasted to day ${G.day}.`; }
function pauseGame(v) { if (v && mode === 'play') { mode = 'pause'; show('pause'); Sound.hold(true); } else if (!v && mode === 'pause') { mode = 'play'; show(''); Sound.hold(false); } }
function rally() { if (mode !== 'play') return; G.rally = !G.rally; Sound.play('rally'); news(G.rally ? 'The army marches ahead of you' : 'The army returns home'); hud(); }
let muted = false, back = 'title', speed = 1.5;
try { speed = [1, 1.5, 2].find(s => s === +localStorage.getItem('dawnkeep-speed')) || 1.5; } catch { }
function pace2(s) { speed = s; $('bS').textContent = `Speed ${s}×`; try { localStorage.setItem('dawnkeep-speed', s); } catch { } }
pace2(speed); $('bS').onclick = e => { e.currentTarget.blur(); pace2(speed === 1 ? 1.5 : speed === 1.5 ? 2 : 1); };
function mute() { muted = !muted; Sound.mute(muted); $('bM').setAttribute('aria-pressed', muted); $('bM').textContent = muted ? 'Muted' : 'Mute'; }
const helpFrom = id => () => { back = id; show('help'); };
$('bNew').onclick = () => begin(fresh()); $('bCont').onclick = () => begin(lastSave() || fresh()); $('bH').onclick = helpFrom('title'); $('bH2').onclick = helpFrom('pause'); $('bHx').onclick = () => show(back);
$('bE1').onclick = () => { if (G.won) { mode = 'play'; show(''); } else begin(load() || fresh()); }; $('bE2').onclick = () => begin(lvl() === 2 ? levelTwo(veteran()) : fresh()); $('bE3').onclick = () => begin(levelTwo(G));
$('bL2').onclick = () => { const g = load(2); begin(g && !g.won ? g : levelTwo(veteran())); };
$('bP').onclick = e => { e.currentTarget.blur(); pauseGame(true); }; $('bP2').onclick = () => pauseGame(false); $('bM').onclick = e => { e.currentTarget.blur(); mute(); }; $('bR').onclick = e => { e.currentTarget.blur(); rally(); };
const MAP = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ShiftLeft: 'run', ShiftRight: 'run', Space: 'pay', ArrowDown: 'pay', KeyS: 'pay' };
addEventListener('keydown', e => {
  if (e.code === 'Escape' || e.code === 'KeyP') return pauseGame(mode === 'play');
  if (mode !== 'play') return;
  if (!e.repeat) { if (e.code === 'KeyF') rally(); if (e.code === 'KeyM') mute(); }
  const k = MAP[e.code]; if (!k) return;
  // a key still held after the window lost focus picks up again by itself
  if (!keys[k] && (k === 'left' || k === 'right')) lastDir = k === 'right' ? 1 : -1;
  keys[k] = true; e.preventDefault();
});
addEventListener('keyup', e => { if (MAP[e.code]) keys[MAP[e.code]] = false; });
for (const b of document.querySelectorAll('#pad button')) { const k = b.dataset.k; b.onpointerdown = e => { e.preventDefault(); keys[k] = true; if (k === 'left' || k === 'right') lastDir = k === 'right' ? 1 : -1; try { b.setPointerCapture(e.pointerId); } catch { } }; b.onpointerup = b.onpointercancel = () => { keys[k] = false; }; b.oncontextmenu = e => e.preventDefault(); }
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
document.addEventListener('visibilitychange', () => { if (document.hidden) pauseGame(true); });
addEventListener('resize', resize);

let last = 0, owed = 0, ran = 0;
function frame(now) {
  const raw = Math.min(0.1, (now - last) / 1000 || 0), dt = Math.abs(raw - STEP) < 0.004 ? STEP : raw; last = now;
  pace += (raw * 1000 - pace) * 0.02; ran += raw; if (ran > 5 && pace > 24) LOW = true;
  if (mode === 'play') {
    owed = Math.min(owed + dt, 0.1);
    while (owed >= STEP - 1e-6 && mode === 'play') { update(STEP * speed); owed -= STEP; }
    camOff += (G.kd * 36 - camOff) * Math.min(1, dt * 4); cam = Math.round(G.kx) + Math.round(camOff);
    for (const f of falling) f.t += dt * 1.3; falling = falling.filter(f => f.t < 1.5);
    hudT -= dt; if (hudT <= 0) { hudT = 0.15; hud(); }
  } else if (mode === 'title') { time += dt; cam = Math.sin(time * 0.05) * 420; } else if (mode === 'end') time += dt;
  if (mode !== 'pause') { for (const f of fxs) { f.life -= dt; if (!f.coin) { f.x += f.vx * dt; f.y += f.vy * dt; f.vy += f.g * dt; if (f.y > GY + 2) { f.y = GY + 2; f.vy = 0; f.vx *= 0.8; } } } fxs = fxs.filter(f => f.life > 0); }
  if (newsT > 0 && (newsT -= dt) <= 0) $('news').style.opacity = 0;
  const keepCam = cam; if (shake > 0) { shake -= dt; cam += rand(-3, 3) * Math.min(1, shake * 3); } cam = Math.round(cam);
  draw(); cam = keepCam; tip();
  requestAnimationFrame(frame);
}
// The title screen shows a finished kingdom at sunset.
function showcase() {
  const g = fresh(); g.t = 0.585; g.keep = { lv: 5, hp: KEEP[5].hp, work: 0 }; for (const s of g.sites) { s.lv = s.k === 'farm' ? 1 : 3; s.hp = wallMax(s) || 1; } g.kx = 75; g.kd = 1;
  for (let i = 0; i < 12; i++) { const u = unit(['archer', 'soldier', 'farmer', 'builder'][i % 4], rand(-600, 600)); u.d = sgn(u.x); g.units.push(u); } return g;
}
async function start(d) {
  buildArt(); await toBitmaps(ART); setLand(1); await toBitmaps(KN); resize(); G = showcase(); $('bCont').hidden = !lastSave(); show('title');
  if (d && d.G && d.G.v === 2) { begin(d.G); pauseGame(true); }
  requestAnimationFrame(frame);
}
window.claude?.hot?.snapshot?.(() => mode === 'play' || mode === 'pause' ? { G } : {});
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});
