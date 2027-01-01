// Dawnkeep knight: upgrades bought at the forge (lance, armour) and the stable (horse).
const FORGE_X = 84, STABLE_X = -82;
// rift damage stays low on purpose: breaking a rift is the army's job
const GEAR = {
  lance: { n: 'Lance', dmg: [15, 24, 36, 52], rift: [5, 7, 9, 12], reach: [46, 48, 56, 64], cost: [20, 45, 90], keep: [2, 3, 5], say: ['hits harder', 'hits harder and further', 'a burning tip'] },
  armour: { n: 'Armour', hp: [120, 170, 230, 300], cost: [20, 45, 90], keep: [2, 3, 5], say: ['170 health', '230 health', '300 health, and blows land softer'] },
  horse: { n: 'Horse', trample: [0, 14, 20, 34], gallop: [240, 240, 360, 360], cost: [25, 50, 90], keep: [3, 4, 5], say: ['gallop to trample enemies', 'gallops half again as fast', 'tramples much harder'] }
};
const ROMAN = ['', 'I', 'II', 'III'];
const noGear = () => ({ lance: 0, armour: 0, horse: 0 });
const maxHp = () => GEAR.armour.hp[G.gear.armour];
const gallop = () => GEAR.horse.gallop[G.gear.horse];

function gearTargets(a) {
  const g = G.gear, K = G.keep.lv, offer = (id, x, k, place) => {
    const T = GEAR[k], lv = g[k];
    if (lv >= 3) return a.push({ id, x, label: place, note: 'Everything here is at its best' });
    if (K < T.keep[lv]) return a.push({ id, x, label: `${T.n} ${ROMAN[lv + 1]}`, note: 'Needs ' + KEEP[T.keep[lv]].n.toLowerCase() });
    a.push({ id: id + k + lv, x, label: `${T.n} ${ROMAN[lv + 1]}: ${T.say[lv]}`, cost: T.cost[lv], act() { g[k]++; if (k === 'armour') G.hp = maxHp(); dress(); puff(G.kx, GY - 40, '#fff3b8', 30, 70, 40, 1.1); news(`${T.n} ${ROMAN[g[k]]}`); } });
  };
  if (K >= 2) offer('forge', FORGE_X, g.armour < g.lance ? 'armour' : 'lance', 'Forge'); // lance and armour take turns
  if (K >= 3) offer('stable', STABLE_X, 'horse', 'Stable');
}
// Riding down enemies at a gallop. Each one can be hit again after a moment.
function trample() {
  const d = GEAR.horse.trample[G.gear.horse]; if (!d || G.mv !== 2) return;
  for (const e of G.en) if (!kind(e).fly && Math.abs(e.x - G.kx) < 26 && !(e.tr > time)) {
    e.tr = time + 0.6; e.x += G.kd * kind(e).push * 2.5; hurtEnemy(e, d); Sound.play('hit'); puff(e.x, GY - 8, '#c9b08a', 6, 50, 20);
  }
}

/* ---------- looks ---------- */
function knightSet(gear) {
  const k = { idle: [], walk: [], run: [] };
  for (let i = 0; i < 8; i++) {
    const p = i / 8 * Math.PI * 2;
    k.walk.push(knightFrame(p, 5, 3, Math.round(Math.sin(p * 2) * 0.7), gear));
    k.run.push(knightFrame(p, 11, 7, Math.round(Math.sin(p) * 2), gear));
  }
  k.idle = [knightFrame(0, 0, 0, 0, gear), knightFrame(0.5, 0, 0, 1, gear)];
  return k;
}
let worn = '000';
async function dress() {
  const g = G.gear, key = `${g.lance}${g.armour}${g.horse}`; if (key === worn) return;
  worn = key; const set = knightSet({ ...g }); await toBitmaps(set);
  if (worn === key) Object.assign(KN, set);
}
function forgeArt() {
  return sprite(50, 48, g => {
    bricks(g, 4, 18, 22, 30, '#7f8493'); P(g, '#6c7080', 2, 19, 9, 6, 21, 6, 28, 19); R(g, '#5b5f6e', 11, 0, 8, 8); E(g, '#2b2029', 15, 34, 7, 7); R(g, '#2b2029', 8, 34, 14, 8); E(g, '#ff9a3c', 15, 38, 5, 3.5); E(g, '#ffe08a', 15, 39, 3, 2);
    R(g, '#6e4a2c', 33, 38, 11, 10); P(g, '#8f99a8', 27, 30, 48, 30, 46, 35, 42, 36, 42, 39, 35, 39, 35, 36, 30, 34); L(g, '#8a5a30', 1.6, 36, 29, 44, 23); R(g, '#c9d1da', 42, 20, 6, 5);
  }, { grain: 0.08 });
}
function stableArt() {
  return sprite(62, 52, g => {
    planks(g, 8, 22, 46, 30, '#7d5534'); R(g, '#2b2029', 15, 28, 32, 24); P(g, '#a4683b', 2, 24, 12, 6, 50, 6, 60, 24); for (let i = 10; i < 24; i += 4) R(g, 'rgba(50,20,10,.25)', 4, i, 54, 1);
    R(g, '#5e3f27', 30, 22, 3, 30); R(g, '#8f6239', 15, 40, 32, 3); E(g, '#e0b848', 22, 50, 8, 4); E(g, '#f0d070', 20, 48, 5, 2.6);
    g.strokeStyle = '#d5dde6'; g.lineWidth = 2.4; g.beginPath(); g.arc(31, 15, 4.4, 2.5, 7.1); g.stroke();
  }, { grain: 0.1 });
}
function drawGearPlaces(X) {
  if (G.keep.lv >= 2) { const x = X(FORGE_X); put(ART.forge, x, GY + 5); lamp(x - 10, GY - 10, 60, [255, 140, 50]); if (Math.random() < 0.1) fxs.push({ x: FORGE_X - 10, y: GY - 44, vx: rand(-4, 4), vy: -16, g: 0, c: '#8a8494', s: 2, life: 1.3 }); }
  if (G.keep.lv >= 3) { put(ART.stable, X(STABLE_X), GY + 5); lamp(X(STABLE_X), GY - 24, 50, undefined, 0.7); }
}
