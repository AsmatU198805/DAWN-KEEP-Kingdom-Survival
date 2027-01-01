// Dawnkeep enemies: what each one is, when it arrives, how it moves, and how it looks.
// see = how far it notices people, reach = how close it must be to strike, every = seconds between strikes
const ET = {
  shade: { hp: 24, sp: 45, dmg: 7, reach: 20, every: 1.1, see: 90, push: 9, glow: [170, 80, 255], eye: 20, r: 28 },
  brute: { hp: 120, sp: 26, dmg: 20, reach: 30, every: 1.1, see: 90, push: 2, glow: [170, 80, 255], eye: 44, r: 50 },
  hound: { hp: 18, sp: 105, dmg: 6, reach: 20, every: 0.7, see: 200, push: 14, glow: [255, 70, 90], eye: 14, r: 26, day: 2, say: 'Hounds run tonight. They are fast.' },
  wing: { hp: 20, sp: 72, dmg: 6, reach: 18, every: 1, see: 280, push: 12, fly: 1, glow: [120, 170, 255], eye: 0, r: 30, day: 3, say: 'Gloomwings fly tonight. Walls will not stop them.' },
  spitter: { hp: 34, sp: 36, dmg: 9, reach: 150, every: 2.2, see: 260, push: 8, shoots: 1, glow: [130, 240, 110], eye: 30, r: 34, day: 4, say: 'Spitters come tonight. They hit walls and towers from afar.' },
  burster: { hp: 46, sp: 40, dmg: 80, reach: 20, every: 1, see: 70, push: 4, bursts: 1, glow: [255, 150, 50], eye: 18, r: 44, day: 5, say: 'Bursters come tonight. Shoot them before they reach a wall.' },
  giant: { hp: 280, sp: 22, dmg: 40, reach: 36, every: 1.9, see: 90, push: 0, tough: 1, glow: [130, 215, 255], eye: 68, r: 70, day: 6, level: 2, say: 'Frost giants walk tonight. Arrows barely scratch them.' },
  king: { hp: 480, sp: 21, dmg: 45, reach: 40, every: 1.8, see: 120, push: 0, glow: [200, 90, 255], eye: 84, r: 100, say: 'The Hollow King marches tonight.' }
};
const kind = e => ET[e.k] || ET[e.big ? 'brute' : 'shade'];

/* ---------- arrivals ---------- */
function spawn(x, k, guard) {
  k = k === true ? 'brute' : k || 'shade';
  const T = ET[k], hp = T.hp * (1 + 0.1 * (danger() - 1));
  G.en.push({ x, k, guard, hp, max: hp, d: -sgn(x), cd: rand(0.2, 1), s: Math.random(), sp: T.sp * rand(0.87, 1.13), y: T.fly ? 90 : 0 });
}
// One side's attackers for tonight, in marching order. m makes the last rift hit harder.
function wave(m) {
  const d = danger(), n = { giant: lvl() === 2 ? (d - 5) * 0.4 : 0, shade: 1 + d * 1.5 + d * d * 0.06, brute: (d - 1) * 0.5, hound: (d - 1) * 0.75, wing: (d - 2) * 0.6, spitter: (d - 3) * 0.55, burster: (d - 4) * 0.5 }, a = [];
  for (const k in n) for (let i = 0; i < Math.round(Math.max(0, n[k]) * m); i++) a.push(k);
  for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
function startNight() {
  G.queue = [];
  const live = G.rifts.filter(r => r.hp > 0), m = live.length === 1 ? 1.4 : 1, king = G.day % 5 === 0;
  live.forEach(r => wave(m).forEach((k, i, a) => G.queue.push({ at: NIGHT + i / a.length * 0.14, s: sgn(r.x), k })));
  if (king && live.length) G.queue.push({ at: NIGHT + 0.03, s: sgn(live[Math.random() * live.length | 0].x), k: 'king' });
  const first = Object.values(ET).find(T => T.day === danger() && (T.level || 1) <= lvl());
  G.storm = lvl() === 2 && G.day % 3 === 0;
  if (king) news(ET.king.say + (first === ET.burster ? ' Bursters march too.' : '')); else if (G.storm) news('A blizzard blows in. Bowmen cannot see far.'); else if (first) news(first.say);
}
// The rifts send out whatever the knight has already met at night.
function guardKind() {
  const open = Object.keys(ET).filter(k => ET[k].day && ET[k].day < danger() && (ET[k].level || 1) <= lvl() && k !== 'giant');
  return open.length && Math.random() < 0.4 ? open[Math.random() * open.length | 0] : G.day > 1 && Math.random() < 0.15 ? 'brute' : 'shade';
}

/* ---------- damage ---------- */
function hurtEnemy(e, d) {
  e.hp -= d; e.fl = 0.12;
  if (e.hp > 0 || e.dead) return;
  e.dead = 1; G.kills++; puff(e.x, GY - 14 - (e.y || 0), css(kind(e).glow), 12);
  if (kind(e).bursts) burst(e, false);
  if (e.k === 'king') { shake = 0.8; Sound.play('win'); news('The Hollow King has fallen'); G.piles.push({ x: e.x, n: 30 }); puff(e.x, GY - 50, '#f2c55c', 40, 90, 60, 1.4); }
}
// A burster that reaches its goal hurts the kingdom; one that is shot hurts its own side.
function burst(e, reached) {
  e.dead = 1; shake = Math.max(shake, 0.35); Sound.play('boom'); puff(e.x, GY - 14, '#ffb35c', 26, 90, 30, 0.9);
  if (!reached) { for (const q of G.en) if (!q.dead && Math.abs(q.x - e.x) < 46) hurtEnemy(q, 40); return; }
  const w = nearest(G.sites, e.x, 34, s => s.k === 'wall' && s.lv); if (w) hurtWall(w, ET.burster.dmg);
  else for (const u of G.units) if (!u.up && Math.abs(u.x - e.x) < 42) hurtUnit(u, 32);
  if (!w && Math.abs(G.kx - e.x) < 42) hurtKnight(24);
  if (Math.abs(e.x) < 60) G.keep.hp -= ET.burster.dmg;
}
function hurtWall(w, d) {
  w.hp -= d; Sound.play('hit'); puff(w.x, GY - 20, '#a98a63', 3);
  if (w.hp <= 0 && w.lv) { w.lv = 0; w.hp = 0; w.work = 0; news('A wall has been breached'); Sound.play('boom'); puff(w.x, GY - 20, '#a98a63', 24, 70); }
}
function hurtUnit(u, d) { u.hp -= u.up ? d * (u.cover || 1) : d; Sound.play('hit'); if (u.hp <= 0) puff(u.x, GY - 12, '#d9485a', 10); }
function hurtKnight(d) {
  if (G.gear.armour > 2) d *= 0.75;
  G.hp -= d; G.hurt = 0; shake = Math.max(shake, 0.15); Sound.play('hit');
  const n = Math.min(G.coins, d > 15 ? 4 : 1); G.coins -= n;
  for (let i = 0; i < n; i++) fxs.push({ x: G.kx, y: GY - 36, vx: rand(-60, 60), vy: -90, g: 260, c: '#f2c55c', s: 3, life: 0.8 });
}
function hurtKeep(d, x) { G.keep.hp -= d; Sound.play('hit'); puff(x, GY - 30, '#a98a63', 3); if (G.keep.hp < KEEP[G.keep.lv].hp * 0.5 && newsT <= 0) news('The keep is under attack'); }
// Spit lands: whoever is there takes it, then the wall.
function spitLands(b) {
  puff(b.x1, b.y1, '#8fe07a', 7, 30, 10);
  const high = b.y1 < GY - 40, u = nearest(G.units, b.x1, 20, q => !!q.up === high);
  if (u) return hurtUnit(u, b.dmg);
  if (!high && Math.abs(G.kx - b.x1) < 22) return hurtKnight(b.dmg);
  const w = nearest(G.sites, b.x1, 26, s => s.k === 'wall' && s.lv); if (w) return hurtWall(w, b.dmg);
  if (Math.abs(b.x1) < 60) hurtKeep(b.dmg, b.x1);
}

/* ---------- thinking ---------- */
// The first standing wall between an enemy and where it wants to go.
function wallBetween(e, tx) {
  let wall = null;
  for (const s of G.sites) if (s.k === 'wall' && s.lv && sgn(s.x) === sgn(e.x)) {
    const a = Math.abs(s.x); if (Math.abs(e.x) >= a && (sgn(tx) !== sgn(e.x) || Math.abs(tx) < a) && (!wall || a > Math.abs(wall.x))) wall = s;
  }
  return wall;
}
function updateEnemies(dt) {
  for (const e of [...G.en]) {
    if (e.dead) continue;
    const T = kind(e), see = e.guard ? 300 : T.see;
    e.cd -= dt; e.fl = Math.max(0, (e.fl || 0) - dt); e.stop = false;
    let what = 'keep', tgt = nearest(G.units, e.x, see, u => !u.up || T.fly || T.shoots), tx = tgt ? tgt.x : e.guard ? sgn(e.x) * (EDGE - 60) : 0;
    if (tgt) what = 'unit'; else if (e.guard) what = 'none';
    const kd = Math.abs(G.kx - e.x);
    // on the march the army draws the enemy away from a knight who stays near it
    if (kd < see + 20 && (!tgt || kd + (G.rally ? 50 : 0) < Math.abs(tx - e.x))) { what = 'knight'; tx = G.kx; }
    const wall = T.fly ? null : wallBetween(e, tx);
    // spitters can aim over a wall at anyone in range; everyone else has to break through it
    if (wall && !(T.shoots && what !== 'keep' && Math.abs(tx - wall.x) + 20 <= T.reach)) { what = 'wall'; tgt = wall; tx = wall.x + sgn(wall.x) * 12; }
    const reach = what === 'wall' ? Math.max(12, T.reach - 8) : what === 'keep' ? Math.max(46, T.reach) : T.reach;
    if (T.fly) { const low = Math.abs(tx - e.x) < 80 && what !== 'none' ? (tgt && tgt.up && what === 'unit' ? tgt.up + 4 : 16) : 90; e.y += (low - e.y) * Math.min(1, dt * 3.5); }
    if (e.k === 'king') { e.call = (e.call ?? 5) - dt; if (e.call <= 0) { e.call = 10; for (const o of [-24, 24]) if (G.en.length < 60) spawn(e.x + o, 'shade'); puff(e.x, GY - 30, '#b07bff', 18, 60); Sound.play('horn'); } }
    if (Math.abs(tx - e.x) > reach) { e.d = sgn(tx - e.x); e.x += e.d * e.sp * (e.guard ? 1.3 : 1) * dt; continue; }
    e.stop = true; if (Math.abs(tx - e.x) > 1) e.d = sgn(tx - e.x);
    if (e.cd > 0 || what === 'none') continue;
    e.cd = T.every;
    if (T.bursts) burst(e, true);
    else if (T.shoots) { bolts.push({ x0: e.x + e.d * 8, y0: GY - 28, x1: tx, y1: what === 'unit' && tgt.up ? GY - tgt.up - 8 : GY - 12, t: 0, T: 0.75, h: 34, foe: 1, dmg: T.dmg }); Sound.play('arrow'); }
    else if (what === 'knight') hurtKnight(T.dmg);
    else if (what === 'unit') hurtUnit(tgt, T.dmg);
    else if (what === 'wall') hurtWall(wall, T.dmg);
    else hurtKeep(T.dmg, e.x);
  }
}

/* ---------- looks ---------- */
const MASK = '#d9cfe6', DARK = '#2a2140', MID = '#3d2f5e';
function houndSprite(ph) {
  return sprite(50, 32, g => {
    const s = Math.sin(ph) * 6, q = Math.sin(ph + 2) * 6;
    for (const [x, o] of [[13, q], [31, s]]) L(g, '#1f1830', 2.6, x, 18, x + o * 0.5 + 2, 24, x + o, 30);
    L(g, DARK, 2.4, 9, 14, 2, 9 + s * 0.4); E(g, MID, 21, 15, 13, 6); E(g, DARK, 12, 14, 7, 6);
    for (let i = 0; i < 4; i++) P(g, DARK, 11 + i * 6, 11, 12 + i * 6, 3, 17 + i * 6, 11);
    for (const [x, o] of [[15, s], [33, q]]) L(g, DARK, 3, x, 18, x + o * 0.5 + 2, 24, x + o, 30);
    P(g, MASK, 32, 8, 41, 8, 48, 15, 46, 18, 36, 18); P(g, DARK, 33, 9, 30, 2, 38, 8); R(g, '#e0264a', 39, 11, 3, 2); L(g, DARK, 1, 41, 16, 47, 16);
  });
}
function wingSprite(ph) {
  return sprite(56, 40, g => {
    const f = Math.sin(ph) * 13;
    for (const s of [-1, 1]) P(g, s < 0 ? '#2b3560' : '#3b4a85', 28, 18, 28 + s * 13, 15 - f, 28 + s * 27, 19 - f * 0.9, 28 + s * 20, 22 - f * 0.3, 28 + s * 15, 27 - f * 0.3, 28 + s * 9, 24);
    E(g, DARK, 28, 21, 6, 8); P(g, DARK, 24, 27, 28, 38, 32, 27); P(g, MASK, 24, 13, 34, 13, 34, 20, 29, 25, 24, 20);
    P(g, DARK, 24, 14, 21, 7, 28, 13); P(g, DARK, 31, 13, 36, 6, 34, 15); R(g, '#3f7cff', 27, 16, 2.4, 2.4); R(g, '#3f7cff', 31, 16, 2.4, 2.4);
  });
}
function spitterSprite(ph) {
  return sprite(42, 46, g => {
    const s = Math.sin(ph) * 3;
    L(g, DARK, 3, 17, 32, 15 + s, 44); L(g, DARK, 3, 21, 32, 23 - s, 44);
    P(g, MID, 12, 34, 14, 16, 24, 14, 26, 34); E(g, DARK, 18, 30, 9, 7); E(g, '#4f9a4a', 25, 20, 6.5, 6); E(g, '#9be07e', 26, 19, 3.4, 3);
    L(g, MID, 2.6, 15, 22, 9, 30 + s); P(g, MASK, 17, 4, 29, 6, 34, 12, 27, 16, 18, 14); P(g, DARK, 18, 6, 12, 0, 22, 4);
    R(g, '#2f8a34', 24, 8, 3, 2.6); E(g, '#2f5a30', 32, 12, 2.4, 2);
  });
}
function bursterSprite(ph) {
  return sprite(44, 42, g => {
    const s = Math.sin(ph) * 3, k = Math.sin(ph) * 0.8;
    L(g, DARK, 4, 16, 32, 14 + s, 40); L(g, DARK, 4, 27, 32, 29 - s, 40);
    E(g, '#4a2a3e', 21, 22, 15 + k, 14 + k); E(g, '#6b3344', 19, 19, 10, 9);
    L(g, '#ff9a3c', 2, 12, 24, 17, 20, 16, 14); L(g, '#ffd06a', 1.6, 24, 32, 21, 26, 26, 21); L(g, '#ff9a3c', 2, 8, 18, 13, 16); E(g, '#ffd06a', 19, 28, 2.4);
    P(g, MASK, 26, 12, 37, 14, 37, 21, 31, 25, 26, 21); R(g, '#ff7a1a', 29, 16, 2.6, 2.6); R(g, '#ff7a1a', 33.5, 16, 2.6, 2.6);
    L(g, DARK, 2, 20, 9, 22, 2, 27, 1); E(g, '#ffd06a', 28, 1.5, 2);
  });
}
function kingSprite(ph) {
  return sprite(118, 122, g => {
    const s = Math.sin(ph) * 5, b = Math.abs(Math.sin(ph)) * 1.5;
    L(g, '#1f1830', 9, 47, 90, 44 + s, 118); L(g, '#1f1830', 9, 62, 90, 66 - s, 118);
    P(g, '#4a1f52', 34, 40 + b, 20, 72, 10 - s, 114, 30, 106, 44, 112, 66, 98, 68, 44 + b);
    P(g, MID, 36, 42 + b, 72, 40 + b, 76, 78, 66, 96, 42, 96); P(g, '#575070', 40, 46 + b, 70, 44 + b, 68, 66, 55, 76, 42, 66);
    for (const x of [44, 52, 60]) L(g, DARK, 2, x, 52 + b, x + 5, 68);
    E(g, '#6b6488', 36, 46 + b, 10, 8); E(g, '#6b6488', 73, 44 + b, 10, 8); P(g, '#6b6488', 28, 42 + b, 22, 26 + b, 38, 38 + b); P(g, '#6b6488', 74, 37 + b, 86, 22 + b, 82, 42 + b);
    L(g, MID, 7, 74, 48 + b, 88, 62 + s * 0.5, 94, 56 + s * 0.5);
    P(g, '#b9a8e0', 91, 60 + s * 0.5, 104, 4 + s, 112, 0 + s, 110, 10 + s, 97, 62 + s * 0.5); L(g, '#e9b949', 3, 87, 54 + s * 0.5, 102, 60 + s * 0.5);
    P(g, MASK, 46, 20 + b, 68, 20 + b, 70, 34 + b, 59, 46 + b, 48, 34 + b); R(g, '#b04bff', 53, 27 + b, 5, 4); R(g, '#b04bff', 62, 27 + b, 5, 4); L(g, DARK, 1.4, 55, 38 + b, 64, 38 + b);
    P(g, '#e9b949', 43, 21 + b, 41, 4 + b, 49, 13 + b, 53, 1 + b, 58, 12 + b, 64, 0 + b, 67, 13 + b, 75, 5 + b, 71, 21 + b); E(g, '#b04bff', 57, 17 + b, 2.6);
  }, { grain: 0.08 });
}
function enemyArt() {
  const f = fn => [0, 1, 2, 3, 4, 5].map(i => fn(i / 6 * Math.PI * 2));
  return { shade: f(p => shade(p, false)), brute: f(p => shade(p, true)), hound: f(houndSprite), wing: f(wingSprite), spitter: f(spitterSprite), burster: f(bursterSprite), king: f(kingSprite), giant: f(giantSprite) };
}
function drawEnemy(e, x) {
  const T = kind(e), set = ART.en[e.k] || ART.en[e.big ? 'brute' : 'shade'], im = set[((time * (T.fly ? 14 : e.stop ? 5 : 9) + e.s * 6) | 0) % 6];
  const y = GY + 5 + (e.s * 3 | 0) - (T.fly ? e.y + Math.sin(time * 3 + e.s * 9) * 4 : 0), px = x + (e.stop && e.cd > T.every - 0.2 ? e.d * 4 : 0);
  put(im, px, y, e.d < 0);
  if (e.fl > 0) { sc.globalCompositeOperation = 'lighter'; put(im, px, y, e.d < 0); sc.globalCompositeOperation = 'source-over'; }
  lamp(x + e.d * 8, y - (T.fly ? 20 : T.eye), T.r, T.glow, 0.9);
  if (e.k === 'king' || e.k === 'giant') bar(x, y - im.height - 5, 64, clamp(e.hp / (e.max || e.hp), 0, 1));
}
