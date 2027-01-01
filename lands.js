// Dawnkeep lands: level 1 is the Greenwood, level 2 the Frozen Reach.
const lvl = () => G.level || 1;
const danger = () => G.day + (lvl() === 2 ? 2 : 0); // the second land starts as hard as day 3
const LAND = ['', 'Greenwood', 'Frozen Reach'];

// Level 2 begins with a few veterans. The knight's upgrades come along, with up to 60 coins.
function levelTwo(from) {
  const g = fresh(); g.level = 2; g.coins = 45 + Math.min(60, from ? from.coins : 0);
  if (from && from.gear) g.gear = { ...from.gear };
  g.hp = GEAR.armour.hp[g.gear.armour];
  g.units = [unit('builder', 40), unit('builder', 60), unit('archer', 90), unit('archer', 110), unit('archer', -90), unit('soldier', -60)];
  g.piles = [-2600, -2150, -1400, 1050, 1750, 2250].map(x => ({ x, n: 15, chest: 1 }));
  return g;
}

/* ---------- winter art ---------- */
const SNOWY = [['#2b4653', '#456977', '#a6c2ce', '#f0f7fb'], ['#37495c', '#667f93', '#b4c8d5', '#f4f9fc'], ['#454663', '#74779a', '#b6bbd6', '#f2f3fb'], ['#654a48', '#98746a', '#d6c3ba', '#f8f3f1']];
// Snow settles on every edge that is open to the sky.
function snowCap(img, deep = 3) {
  const w = img.width, h = img.height, c = mk(w, h), g = c.getContext('2d'), r = rng(w + h); g.drawImage(img, 0, 0);
  const im = g.getImageData(0, 0, w, h), d = im.data, src = new Uint8ClampedArray(d), solid = (x, y) => y >= 0 && src[(y * w + x) * 4 + 3] > 220;
  for (let x = 0; x < w; x++) for (let y = 0; y < h - 8; y++) if (solid(x, y) && !solid(x, y - 1)) {
    const n = deep - (r() > 0.6 ? 1 : 0);
    for (let k = 0; k < n && solid(x, y + k); k++) { const i = ((y + k) * w + x) * 4, v = k === n - 1 ? 205 : 245; d[i] = v; d[i + 1] = v + 6; d[i + 2] = 255; }
  }
  g.putImageData(im, 0, 0); return c;
}
function snowGround() {
  const c = mk(640, 26), g = c.getContext('2d'), r = rng(15);
  R(g, '#5b5660', 0, 6, 640, 20); R(g, '#e9f1f7', 0, 6, 640, 7); R(g, '#c3d3e2', 0, 12, 640, 2);
  for (let i = 0; i < 220; i++) R(g, r() > 0.5 ? '#6d6874' : '#47434e', r() * 640 | 0, 15 + r() * 9 | 0, 2 + r() * 4 | 0, 1 + r() * 2 | 0);
  for (let x = 0; x < 640; x++) { const h = Math.round(2 + Math.sin(x * 0.049) * 1.2 + Math.sin(x * 0.196) * 0.9 + r()); R(g, '#f7fbfe', x, 7 - h, 1, h); if (r() > 0.55) R(g, '#dfeaf3', x, 13, 1, 1 + r() * 4 | 0); if (r() > 0.94) R(g, '#8d9a86', x, 1 + r() * 2 | 0, 1, 6); }
  for (let x = 0; x < 640; x++) if (r() > 0.45) R(g, '#dbe7f1', x, 21 - (r() * 2 | 0), 1, 5);
  return c;
}
const wider = s => { const c = mk(LAY + 1004, s.height), g = c.getContext('2d'); g.drawImage(s, 0, 0); g.drawImage(s, LAY, 0); return c; };
function winterArt() {
  const [a, b, c, d] = SNOWY, w = {};
  w.trees = [oak(1, b), oak(2, c), oak(3, d), pine(4, a), pine(5, b), birch(6, c), birch(7, d), oak(8, b), pine(9, a)].map(t => snowCap(t, 2));
  w.dead = w.trees.map(withered); w.bush = [bush(2, a), bush(4, b), bush(6, c)].map(t => snowCap(t, 2));
  w.far = wider(ridge(150, 62, 26, 8, '#b6c6da', '#9fb2ca', true)); w.mid = wider(ridge(110, 48, 15, 17, '#a3bccb', '#90abbd', true));
  w.woodsFar = wider(woods(120, 80, 31, w.trees, '#b3cad6', 0.6, 0.42)); w.woodsNear = wider(woods(170, 40, 32, w.trees, '#7f9fb2', 0.42, 0.72));
  w.ground = snowGround();
  const S = ART.summer; for (const k of ['keep', 'wall', 'tower']) w[k] = S[k].map(t => snowCap(t));
  w.stall = {}; for (const k in S.stall) w.stall[k] = snowCap(S.stall[k]);
  for (const k of ['market', 'workshop', 'forge', 'stable', 'stump', 'chest']) w[k] = snowCap(S[k], k === 'stump' || k === 'chest' ? 2 : 3);
  return w;
}
let land = 1;
function setLand(n) {
  if (!ART.summer) { ART.summer = {}; for (const k of ['trees', 'dead', 'bush', 'far', 'mid', 'woodsFar', 'woodsNear', 'ground', 'keep', 'wall', 'tower', 'stall', 'market', 'workshop', 'forge', 'stable', 'stump', 'chest']) ART.summer[k] = ART[k]; }
  if (n === land) return;
  land = n; TREES = plantTrees(n === 2 ? 131 : 77);
  if (n === 2 && !ART.winter) { ART.winter = winterArt(); toBitmaps(ART.winter).then(() => { if (land === 2) Object.assign(ART, ART.winter); }); }
  Object.assign(ART, n === 2 ? ART.winter : ART.summer);
}

/* ---------- winter weather ---------- */
function landSky(t) {
  const s = sky(t); if (lvl() === 1) return s;
  const mix = (c, m, k) => c.map((v, i) => v + (m[i] - v) * k), lum = s[3][1] / 255;
  return [mix(s[0], [122 * lum, 152 * lum, 190 * lum], 0.5), mix(s[1], [190 * lum, 210 * lum, 228 * lum], 0.45), mix(s[2], [232 * lum, 238 * lum, 246 * lum], 0.4), mix(s[3], [214 * lum, 228 * lum, 255 * lum], 0.35)];
}
function drawSnow() {
  const n = G.storm ? 210 : 60, wind = G.storm ? 150 : 14, fall = G.storm ? 95 : 26, W = VW + 40;
  sc.fillStyle = 'rgba(245,250,255,.85)';
  for (let i = 0; i < n; i++) {
    const deep = 0.5 + (i % 5) / 5, x = ((i * 137.5 - time * wind * deep - cam * deep + Math.sin(time + i) * 8) % W + W) % W - 20, y = (i * 71.3 + time * fall * (0.7 + deep * 0.6)) % WATER, s = i % 5 > 3 ? 2 : 1;
    sc.fillRect(x | 0, y | 0, G.storm ? s * 3 : s, s);
  }
  if (G.storm) { const k = 0.17 + 0.05 * Math.sin(time * 0.9); sc.fillStyle = `rgba(190,208,232,${k})`; sc.fillRect(0, 0, VW, WATER); }
}
function drawIce() {
  sc.fillStyle = 'rgba(196,222,238,.3)'; sc.fillRect(0, WATER, VW, VH - WATER);
  for (let i = 0; i < 14; i++) {
    const y = WATER + 5 + (i * 23) % (VH - WATER - 10), x = ((i * 149 - cam) % (VW + 120) + VW + 120) % (VW + 120) - 60, w = 20 + (i * 17) % 34;
    sc.fillStyle = 'rgba(240,249,255,.5)'; sc.fillRect(x | 0, y, w, 1); sc.fillRect(x + w * 0.4 | 0, y + 1, 1, 3); sc.fillRect((x + w * 0.4 | 0) + 1, y + 4, w * 0.3 | 0, 1);
  }
  sc.fillStyle = '#eef6fb'; sc.fillRect(0, WATER, VW, 2);
}

/* ---------- frost giant ---------- */
function giantSprite(ph) {
  return sprite(92, 100, g => {
    const s = Math.sin(ph) * 4, b = Math.abs(Math.sin(ph)) * 1.5, ice = '#8fc3dc', deep = '#4d7fa3', pale = '#d9f1fb';
    L(g, deep, 12, 34, 74, 32 + s, 95); L(g, deep, 12, 54, 74, 56 - s, 95); L(g, deep, 10, 24, 46 + b, 14, 62, 16 - s, 78);
    P(g, ice, 20, 36 + b, 36, 24 + b, 62, 26 + b, 72, 42 + b, 64, 78, 26, 78); P(g, pale, 36, 32 + b, 54, 32 + b, 50, 54, 40, 56);
    for (const [x, y, h] of [[24, 34, 18], [34, 26, 24], [58, 27, 20], [67, 37, 14]]) P(g, pale, x - 5, y + b, x - 1, y - h + b, x + 5, y + b);
    L(g, ice, 11, 66, 46 + b, 78, 60, 80, 74 + s); E(g, deep, 80, 77 + s, 8, 7);
    P(g, MASK, 46, 16 + b, 66, 18 + b, 68, 32 + b, 58, 42 + b, 46, 34 + b); R(g, '#2f8fe0', 53, 23 + b, 4, 4); R(g, '#2f8fe0', 61, 23 + b, 4, 4);
    for (let i = 0; i < 4; i++) P(g, pale, 48 + i * 4.5, 36 + b, 50 + i * 4.5, 48 + b - (i % 2) * 4, 52 + i * 4.5, 36 + b); L(g, deep, 1.5, 30, 62, 44, 70); L(g, deep, 1.5, 54, 60, 62, 72);
  }, { grain: 0.08 });
}
