// Test only, not loaded by the game: ride from the castle to the right-hand rift with an army and report how the knight fares.
// stop = how far from the rift the knight halts
function marchTest({ level = 1, day = 6, stop = 130, run = true, men = [12, 8, 2] }) {
  begin(level === 2 ? levelTwo(null) : fresh());
  Object.assign(G, { day, waveDay: day, t: 0.03, keep: { lv: 4, hp: 700, work: 0 }, units: [], kx: 150, kd: 1 });
  ['archer', 'soldier', 'catapult'].forEach((j, i) => { for (let n = 0; n < men[i]; n++) G.units.push(unit(j, 60 + n * 12)); });
  rally();
  const all = G.units.length; let low = G.hp, prev = G.hp, damage = 0, i = 0, ahead = 0, seen = 0;
  while (mode === 'play' && G.rifts[1].hp > 0 && G.t < 0.58 && i++ < 12000) {
    keys.right = G.kx < EDGE - stop; keys.run = run; update(1 / 60);
    if (G.hp < prev) damage += prev - G.hp; prev = G.hp; low = Math.min(low, G.hp);
    if (G.en.some(e => Math.abs(e.x - G.kx) < 400)) { seen++; if (G.units.some(u => u.j === 'soldier' && u.x > G.kx)) ahead++; }
  }
  keys.right = keys.run = false;
  const o = { knight: mode === 'play' ? 'alive' : 'DEAD', low: Math.round(low), damage: Math.round(damage), secs: Math.round(i / 60), rift: Math.round(G.rifts[1].hp), army: `${G.units.length}/${all}`, soldiersAhead: Math.round(ahead / Math.max(1, seen) * 100) + '%' };
  mode = 'test'; return o;
}
function marchTests() {
  const saved = { ...localStorage }, r = {};
  const cases = { gallop: {}, walk: { run: false }, gallopClose: { stop: 60 }, smallArmy: { men: [6, 4, 0], day: 5 }, later: { day: 9, men: [14, 12, 2] }, frozen: { level: 2 }, frozenLater: { level: 2, day: 9, men: [14, 12, 3], stop: 60 } };
  for (const k in cases) r[k] = [1, 2].map(() => Object.values(marchTest(cases[k])).join(' | '));
  localStorage.clear(); for (const k in saved) localStorage.setItem(k, saved[k]);
  return r;
}
