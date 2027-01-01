// Test player, not loaded by the game. Paste into the console, then: bot({ days: 8, march: 6, outposts: true })
function bot({ days = 8, march = 0, outposts = false, gear = false, towers = false, level = 1, from = null }) {
  const keepSave = localStorage.getItem(SAVE);
  begin(level === 2 ? levelTwo(from) : fresh()); const log = []; let ld = 0, w = null;
  const want = () => {
    const ts = targets(), get = id => ts.find(a => a.id === id && a.cost), L = [], k = ts.find(a => a.x === 0 && a.cost), lv = G.keep.lv;
    const pile = G.piles.find(p => !p.chest && p.n > 10 && Math.abs(p.x) < 700); if (pile) return { x: pile.x };
    const tr = ts.find(a => a.pri === 1); if (tr) return tr;
    const tool = (id, n, j) => { const T = get(id), idle = count('villager'), st = Object.values(G.stock).reduce((a, b) => a + b, 0); if (T && count(j) + G.stock[id] < n) { if (idle > st) L.push(T); else if (get('hire')) L.push(get('hire')); } };
    const site = (kind, x, max) => { const i = G.sites.findIndex(s => s.k === kind && s.x === x), s = get('s' + i); if (s && G.sites[i].lv < max) L.push(s); };
    if (lv < 2 && k) L.push(k);
    tool('bow', 3, 'archer'); tool('hammer', 2, 'builder'); for (const s of [-1, 1]) site('wall', 430 * s, 1);
    tool('bow', 6, 'archer'); for (const s of [-1, 1]) site('tower', 385 * s, 1);
    if (G.day > 3) { tool('bow', 8 + G.day * 2, 'archer'); tool('sword', 4 + G.day, 'soldier'); }
    if (lv < 4 && k) L.push(k); tool('bow', 10, 'archer'); tool('sword', 8, 'soldier'); if (count('catapult') < 2 && get('cat')) L.push(get('cat'));
    if (gear) for (const t of ts) if (t.cost && (t.x === FORGE_X || t.x === STABLE_X)) L.push(t);
    if (towers) for (const s of [-1, 1]) site('tower', 385 * s, 3);
    for (const s of [-1, 1]) site('wall', 430 * s, 3); if (k) L.push(k);
    if (outposts) for (const x of [790, ...POSTS]) for (const s of [-1, 1]) { site('wall', x * s, 1); site('tower', (x - 50) * s, 1); }
    if (towers) for (const x of [790, ...POSTS]) for (const s of [-1, 1]) { const i = G.sites.findIndex(q => q.k === 'tower' && q.x === (x - 50) * s); if (G.sites[i].lv) site('tower', (x - 50) * s, 3); }
    tool('bow', 20, 'archer'); tool('sword', 14, 'soldier');
    return L[0];
  };
  for (let i = 0; i < days * DAY_LEN * 20 && mode === 'play' && !G.won; i++) {
    for (const k in keys) keys[k] = false;
    if (G.day !== ld) { ld = G.day; log.push(`d${G.day} c${G.coins} k${G.keep.lv}:${G.keep.hp | 0} people ${['villager', 'archer', 'builder', 'soldier', 'catapult'].map(count).join('/')} front ${front(-1)}/${front(1)} rifts ${G.rifts.map(r => r.hp | 0)}`); }
    const t = G.rifts.find(r => r.hp > 0);
    if (march && G.day >= march && t && G.t > 0.01 && G.t < 0.5) {
      if (!G.rally) rally(); const dx = t.x - sgn(t.x) * 130 - G.kx;
      if (G.hp <= 40) keys[t.x > 0 ? 'left' : 'right'] = true; else if (Math.abs(dx) > 10) keys[dx > 0 ? 'right' : 'left'] = true;
      update(0.05); continue;
    }
    if (G.rally) rally();
    if (i % 10 === 0) { w = want(); if (isNight() && w && Math.abs(w.x) > 500) w = null; }
    if (w) { const dx = w.x - G.kx; if (Math.abs(dx) > 13) { keys[dx > 0 ? 'right' : 'left'] = true; keys.run = Math.abs(dx) > 60; } else if (w.cost && G.coins >= w.cost) keys.pay = true; }
    else if (Math.abs(G.kx) > 20) keys[G.kx < 0 ? 'right' : 'left'] = true;
    update(0.05);
  }
  const out = { log, won: G.won, day: G.day, lost: mode === 'end' ? $('eP').textContent : false };
  for (const k in keys) keys[k] = false;
  if (keepSave === null) localStorage.removeItem(SAVE); else localStorage.setItem(SAVE, keepSave);
  return out;
}
