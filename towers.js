// Dawnkeep towers: three levels. A higher tower holds more bowmen, who shoot further, hit harder and are better protected.
// high = how far above the ground the bowmen stand, cover = share of damage that still reaches them
const TOWER = [{},
  { n: 'Watchtower', cost: 14, work: 9, keep: 1, range: 300, dmg: 10, high: 58, cover: 1, spots: [-7, 7] },
  { n: 'Stone tower', cost: 30, work: 14, keep: 3, range: 340, dmg: 14, high: 78, cover: 0.6, spots: [-13, 13, 0] },
  { n: 'Ballista tower', cost: 60, work: 20, keep: 4, range: 370, dmg: 18, high: 88, cover: 0.4, spots: [-21, 21, -11, 11] }
];
const BALLISTA = { range: 430, every: 3.4, dmg: 60, pierce: 3 };

// Places for bowmen, front line first. About 60% of bowmen man towers and the rest fight on the ground.
function towerSpots(towers) {
  const a = []; for (const t of towers) for (const o of TOWER[t.lv].spots) a.push({ x: t.x + o, T: TOWER[t.lv] });
  return a.slice(0, Math.max(8, Math.floor(count('archer') * 0.6)));
}
function updateTowers(dt) {
  for (const s of G.sites) if (s.k === 'tower' && s.lv === 3) {
    s.cd = Math.max(0, (s.cd || 0) - dt); if (s.cd) continue;
    // it prefers the biggest enemy in range
    let best = null; for (const e of G.en) if (Math.abs(e.x - s.x) < BALLISTA.range && (!best || e.hp > best.hp)) best = e;
    if (!best) continue;
    s.cd = BALLISTA.every; const d = Math.abs(best.x - s.x), T = 0.12 + d / 900;
    bolts.push({ x0: s.x, y0: GY - 122, x1: best.x + (best.stop ? 0 : best.d * best.sp * T), y1: GY - 14 - (best.y || 0), t: 0, T, h: 4, spear: 1 });
    Sound.play('arrow'); Sound.play('knock');
  }
}
function spearLands(b) {
  puff(b.x1, b.y1, '#e9d9b0', 8, 60); Sound.play('hit');
  G.en.filter(e => Math.abs(e.x - b.x1) < 46).sort((p, q) => Math.abs(p.x - b.x1) - Math.abs(q.x - b.x1)).slice(0, BALLISTA.pierce).forEach(e => hurtEnemy(e, BALLISTA.dmg));
}
function stoneTowerArt() {
  return sprite(64, 130, g => {
    bricks(g, 10, 52, 44, 78, '#8b91a2'); crenel(g, 10, 52, 44); R(g, '#a7adbc', 7, 122, 50, 8); R(g, '#a7adbc', 8, 76, 48, 3);
    for (const x of [11, 50]) R(g, '#5e3f27', x, 18, 3, 32); roof(g, 8, 20, 48, 19, '#8a3438');
    win(g, 30, 88); R(g, '#2b2029', 27, 108, 10, 22); E(g, '#2b2029', 32, 108, 5);
  }, { grain: 0.1 });
}
function ballistaTowerArt() {
  return sprite(84, 166, g => {
    bricks(g, 13, 78, 58, 88, '#9399aa'); crenel(g, 13, 78, 58); R(g, '#a7adbc', 9, 156, 66, 10); R(g, '#e9b949', 11, 100, 62, 2.5);
    P(g, '#a8263a', 34, 106, 50, 106, 50, 132, 42, 126, 34, 132); E(g, '#e9b949', 42, 115, 3.5); win(g, 20, 112); win(g, 60, 112);
    R(g, '#2b2029', 36, 142, 12, 24); E(g, '#2b2029', 42, 142, 6);
    // the ballista on its stand, aimed outward
    R(g, '#5e3f27', 39, 46, 6, 28); L(g, '#5e3f27', 3, 42, 54, 32, 72); L(g, '#5e3f27', 3, 42, 54, 52, 72);
    L(g, '#8d5f38', 6, 20, 46, 62, 40); g.strokeStyle = '#a87748'; g.lineWidth = 4; g.beginPath(); g.arc(44, 42, 21, -1.35, 1.1); g.stroke();
    L(g, '#efe7d2', 1.2, 49, 22, 26, 45, 54, 60); L(g, '#d9cba8', 2, 26, 44, 74, 37); P(g, '#eef3f8', 72, 33, 82, 36, 73, 41); E(g, '#b93a42', 24, 46, 4);
  }, { grain: 0.09 });
}
