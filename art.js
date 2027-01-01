// Dawnkeep art: every sprite is drawn by code, then turned into crisp shaded pixels.
function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function mk(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}
// Draw with smooth shapes, then harden the edges, add top light, bottom shade, grain and outline.
function sprite(w, h, draw, o = {}) {
  const c = mk(w, h), g = c.getContext('2d', { willReadFrequently: true });
  draw(g);
  const im = g.getImageData(0, 0, w, h), d = im.data, on = new Uint8Array(w * h), r = rng(w * 31 + h);
  for (let i = 0; i < on.length; i++) on[i] = d[i * 4 + 3] > 110 ? 1 : 0;
  const at = (x, y) => x >= 0 && y >= 0 && x < w && y < h && on[y * w + x];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4;
    if (on[y * w + x]) {
      let k = 1;
      if (!at(x, y - 1)) k += o.rim ?? 0.28;
      else if (!at(x, y + 1)) k -= 0.2;
      if (!at(x - 1, y)) k -= 0.08;
      if (o.grain) k += (r() - 0.5) * o.grain;
      for (let j = 0; j < 3; j++) d[i + j] = Math.min(255, d[i + j] * k);
      d[i + 3] = 255;
    } else if (o.line !== 0 && (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1))) {
      d[i] = 22; d[i + 1] = 18; d[i + 2] = 32; d[i + 3] = o.line ?? 210;
    } else d[i + 3] = 0;
  }
  g.putImageData(im, 0, 0);
  return c;
}
const R = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
const P = (g, c, ...p) => {
  g.fillStyle = c; g.beginPath(); g.moveTo(p[0], p[1]);
  for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
  g.closePath(); g.fill();
};
const E = (g, c, x, y, rx, ry = rx, a = 0) => {
  g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, 7); g.fill();
};
const L = (g, c, w, ...p) => {
  g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(p[0], p[1]);
  for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
  g.stroke();
};

/* ---------- characters ---------- */
function leg(g, c, hoof, hx, hy, fy, ph, amp, lift, w) {
  const s = Math.sin(ph), fx = hx + s * amp, y = fy - Math.max(0, Math.cos(ph)) * lift;
  L(g, c, w, hx, hy, (hx + fx) / 2 + 1.5, (hy + y) / 2, fx, y - 1);
  R(g, hoof, fx - 1.5, y - 2, 4, 2.5);
}
function knightFrame(ph, amp, lift, bob, gear = { lance: 0, armour: 0, horse: 0 }) {
  return sprite(78, 74, g => {
    const coat = '#e6dfd2', far = '#a9a096', hoof = ['#3a3038', '#8f9bb0', '#b9c4d2', '#e9b949'][gear.horse], red = '#a8263a', gold = '#e9b949', steel = ['#b9c4d2', '#cdd8e6', '#e6edf7', '#f5dd94'][gear.armour];
    const plate = gear.horse > 2 ? '#e9c768' : '#a9b6c8';
    const b = 70, y = bob;
    leg(g, far, hoof, 25, 52 + y, b, ph + 2.2, amp, lift, 3.2);
    leg(g, far, hoof, 45, 52 + y, b, ph + 5.2, amp, lift, 3.2);
    // tail
    const tw = Math.sin(ph) * 2;
    L(g, '#cfc3b0', 5, 17, 43 + y, 11, 47 + y, 9 + tw, 57 + y);
    // body, neck, head
    E(g, coat, 33, 46 + y, 16, 8.5);
    E(g, coat, 23, 45 + y, 8, 8.5);
    P(g, coat, 40, 50 + y, 41, 38 + y, 53, 23 + y, 59, 27 + y, 52, 44 + y);
    P(g, coat, 52, 23 + y, 57, 20 + y, 67, 29 + y, 66, 33 + y, 62, 34 + y, 54, 31 + y);
    P(g, '#cfc3b0', 42, 37 + y, 52, 21 + y, 55, 22 + y, 47, 38 + y);
    P(g, coat, 53, 22 + y, 54, 16 + y, 57, 21 + y);
    // cloth
    P(g, red, 16, 40 + y, 47, 38 + y, 50, 50 + y, 46, 57 + y, 38, 53 + y, 30, 58 + y, 22, 53 + y, 15, 56 + y);
    L(g, gold, 1.6, 15, 55 + y, 22, 52 + y, 30, 57 + y, 38, 52 + y, 46, 56 + y, 50, 49 + y);
    E(g, gold, 24, 47 + y, 2.2); E(g, gold, 41, 47 + y, 2.2);
    if (gear.horse > 1) { P(g, plate, 42, 38 + y, 52, 25 + y, 57, 28 + y, 52, 44 + y, 46, 47 + y); L(g, '#4b5468', 1, 45, 40 + y, 54, 36 + y); L(g, '#4b5468', 1, 48, 34 + y, 56, 31 + y); }
    L(g, '#6b2a30', 1.4, 64, 31 + y, 50, 36 + y, 42, 34 + y);
    R(g, '#241c26', 59, 25 + y, 2, 2);
    P(g, gear.horse ? plate : steel, 56, 20 + y, 64, 26 + y, 61, 28 + y, 56, 25 + y);
    if (gear.horse > 2) P(g, '#fff3cf', 60, 22 + y, 73, 13 + y, 63, 25 + y);
    leg(g, coat, hoof, 21, 52 + y, b, ph, amp, lift, 3.8);
    leg(g, coat, hoof, 42, 52 + y, b, ph + 3.1, amp, lift, 3.8);
    // cape
    P(g, ['#7a1b30', '#7a1b30', '#33408f', '#4a2a86'][gear.armour], 30, 22 + y, 24, 34 + y, 14 - amp / 2, 42 + y + tw, 20, 43 + y, 32, 40 + y);
    // rider
    P(g, steel, 28, 22 + y, 38, 22 + y, 39, 38 + y, 28, 39 + y);
    P(g, red, 31, 25 + y, 38, 25 + y, 39, 40 + y, 31, 40 + y);
    L(g, '#8793a5', 4, 34, 40 + y, 39, 46 + y, 37, 54 + y);
    R(g, '#566074', 35, 53 + y, 7, 2.5);
    if (gear.armour) { E(g, steel, 30, 24 + y, 5.5, 4); if (gear.armour > 1) L(g, gold, 1.2, 26, 26 + y, 34, 26 + y); }
    // helm, crown, plume
    E(g, steel, 34, 16 + y, 5.5, 6);
    R(g, '#20202c', 35, 15 + y, 5, 1.8);
    P(g, gold, 28, 13 + y, 28, 8 + y, 31, 11 + y, 34, 7 + y, 37, 11 + y, 40, 8 + y, 40, 13 + y);
    P(g, red, 31, 9 + y, 27, 2 + y, 19, 4 + y + tw / 2, 17, 11 + y + tw / 2, 24, 8 + y, 29, 11 + y);
    // lance and pennant
    L(g, '#6e4a2c', 2.2, 30, 47 + y, 52, 4 + y);
    if (gear.lance) P(g, ['', '#f4f8ff', '#8fd0ff', '#ffb13c'][gear.lance], 48, 10 + y, 55, 0, 58, 10 + y, 53, 14 + y); else P(g, '#e8eef5', 51, 7 + y, 55, 0, 55, 7 + y);
    if (gear.lance > 2) P(g, '#fff0a8', 51, 9 + y, 55, 3, 56, 9 + y, 53, 12 + y);
    P(g, red, 50, 9 + y, 38, 7 + y + tw / 2, 42, 11 + y, 36, 15 + y + tw / 2, 46, 17 + y);
    // shield
    if (gear.armour > 1) P(g, gold, 33.5, 25.5 + y, 46.5, 25.5 + y, 46.5, 35 + y, 40, 42 + y, 33.5, 35 + y);
    P(g, '#27497e', 35, 27 + y, 45, 27 + y, 45, 34 + y, 40, 40 + y, 35, 34 + y);
    R(g, gold, 39, 28 + y, 2, 9); R(g, gold, 36, 31 + y, 8, 2);
  });
}
const KN = { idle: [], walk: [], run: [] };
const JOBS = {
  wanderer: ['#7b7268', '#5d554e'], villager: ['#b58d5c', '#6d5640'], archer: ['#4f8a4b', '#38523a'],
  builder: ['#b3632f', '#5b4330'], farmer: ['#5f8fb0', '#6d5640'], soldier: ['#9fabbc', '#4b5468']
};
function person(job, ph) {
  const [col, leg2] = JOBS[job], skin = '#e3b48d';
  return sprite(30, 32, g => {
    const s = Math.sin(ph) * 3;
    L(g, leg2, 2.6, 14, 21, 14 + s, 29); L(g, leg2, 2.6, 15, 21, 15 - s, 29);
    P(g, col, 11, 12, 18, 12, 19, 23, 10, 23);
    R(g, '#3d2f2a', 10, 19, 9, 1.6);
    E(g, skin, 15, 8, 3.6, 3.8);
    if (job === 'wanderer') { P(g, '#665d55', 10, 12, 10, 5, 15, 2, 18, 5, 15, 6, 13, 12); }
    if (job === 'villager') { P(g, '#5b3b27', 11, 8, 11, 4, 15, 2, 19, 5, 15, 6, 13, 8); }
    if (job === 'archer') {
      P(g, '#38703a', 10, 12, 10, 5, 14, 1, 19, 5, 15, 6, 13, 12);
      g.strokeStyle = '#8a5a30'; g.lineWidth = 1.8; g.beginPath(); g.arc(18, 15, 7.5, -1.25, 1.25); g.stroke();
      L(g, '#efe7d2', 0.9, 20, 8, 20, 22);
      P(g, '#6e4a2c', 8, 11, 11, 10, 12, 18, 9, 19);
    }
    if (job === 'builder') {
      R(g, '#e0b23c', 11, 3, 8, 3);
      L(g, '#8a5a30', 1.7, 18, 21, 22, 9); R(g, '#9aa3ae', 19, 6, 7, 4);
    }
    if (job === 'farmer') {
      E(g, '#e6c66a', 15, 5.5, 6.5, 1.6); E(g, '#e6c66a', 15, 4, 3.4, 2.4);
      L(g, '#8a5a30', 1.6, 18, 25, 23, 5); L(g, '#d5dde6', 2, 23, 5, 27, 7, 28, 11);
    }
    if (job === 'soldier') {
      E(g, '#c6d0dc', 15, 7, 4.2, 4.6); R(g, '#1f1f2a', 15, 7, 4, 1.5);
      R(g, '#a8263a', 14, 0, 2, 4);
      L(g, '#8a5a30', 1.7, 22, 29, 22, 5); P(g, '#eef3f8', 20, 6, 22, 0, 24, 6);
      P(g, '#a8263a', 13, 13, 20, 13, 20, 18, 16.5, 23, 13, 18); R(g, '#e9b949', 16, 14, 1.4, 7);
    }
  });
}
function traderSprite(robe, hat, ph) {
  return sprite(66, 40, g => {
    const fur = '#8d7764', dark = '#5f5046', s = Math.sin(ph) * 3;
    for (const [x, o, c] of [[14, 2, dark], [29, 5, dark], [12, 0, fur], [27, 3, fur]]) leg(g, c, '#2d2528', x, 26, 37, ph + o, 3, 1.5, 2.6);
    E(g, fur, 21, 23, 12, 6);
    P(g, fur, 29, 25, 31, 17, 36, 11, 43, 17, 42, 20, 37, 20, 34, 26);
    P(g, fur, 35, 12, 33, 5, 37, 11); R(g, '#1d1a20', 38, 14, 2, 2);
    L(g, dark, 2, 9, 21, 7, 28);
    P(g, '#a9783f', 11, 13, 29, 13, 31, 26, 10, 26);
    R(g, hat, 11, 17, 19, 2.5); E(g, '#d9b25a', 15, 12, 4, 3.5); E(g, robe, 22, 11, 5, 4); E(g, '#c9553f', 27, 12, 3, 3);
    L(g, '#3b2f33', 1, 42, 19, 50, 21);
    L(g, '#3d2f2a', 2.6, 54, 30, 54 + s, 37); L(g, '#3d2f2a', 2.6, 55, 30, 55 - s, 37);
    P(g, robe, 51, 18, 58, 18, 61, 33, 49, 33); R(g, hat, 50, 26, 10, 1.8);
    E(g, '#c98f66', 55, 14, 3.6, 3.8);
    P(g, hat, 49, 12, 55, 5, 62, 12);
    P(g, '#eee5d5', 54, 16, 59, 15, 57, 21);
  });
}
function shade(ph, big) {
  const k = big ? 2 : 1;
  return sprite(34 * k, 34 * k, g => {
    g.scale(k, k);
    const s = Math.sin(ph) * 3, c = '#2a2140', c2 = '#3d2f5e';
    L(g, c, 3.4, 14, 22, 12 + s, 32); L(g, c, 3.4, 19, 22, 20 - s, 32);
    E(g, c2, 15, 18, 9, 8.5, -0.4); E(g, c, 13, 15, 7, 6, -0.4);
    L(g, c2, 3, 20, 19, 27, 23 + s * 0.6); L(g, '#cdbfe8', 1, 27, 23 + s * 0.6, 30, 25 + s * 0.6);
    P(g, '#d9cfe6', 19, 6, 28, 8, 28, 15, 23, 20, 18, 15);
    R(g, '#7a22d8', 21, 10.5, 2.4, 3); R(g, '#7a22d8', 25, 10.5, 2.4, 3);
    P(g, c, 18, 8, 13, 0, 21, 6); P(g, c, 26, 8, 30, 1, 29, 9);
    if (big) { P(g, '#575070', 6, 12, 2, 4, 11, 9); P(g, '#575070', 10, 9, 8, 1, 15, 7); }
  });
}
function catapultSprite(a) {
  return sprite(64, 54, g => {
    const w = '#8d5f38', d = '#5e3f27';
    L(g, d, 4, 10, 42, 54, 42); L(g, w, 4, 20, 42, 32, 22, 42, 42); L(g, d, 3, 32, 22, 32, 42);
    const x = 30 - Math.cos(a) * 26, y = 32 - Math.sin(a) * 26;
    L(g, w, 3.4, 36, 36, x, y); E(g, d, x, y, 5, 3.4); if (a < 0.7) E(g, '#9da3ab', x, y - 3, 3.6);
    for (const q of [14, 50]) { E(g, d, q, 44, 7.5); E(g, '#a87748', q, 44, 5); E(g, d, q, 44, 1.8); }
    R(g, '#b93a42', 30, 18, 5, 5);
  }, { grain: 0.1 });
}

/* ---------- buildings ---------- */
function bricks(g, x, y, w, h, c = '#8d93a3', r = rng(x * 7 + y * 3 + w)) {
  R(g, c, x, y, w, h);
  for (let j = 0, yy = y; yy < y + h; yy += 5, j++) for (let xx = x - (j % 2) * 5; xx < x + w; xx += 10) {
    const v = r(), a = Math.max(x, xx), e = Math.min(x + w, xx + 9);
    if (e > a) R(g, v > 0.66 ? 'rgba(255,255,255,.13)' : v > 0.33 ? 'rgba(20,20,50,.12)' : 'rgba(0,0,0,0)', a, yy, e - a, 4);
    if (xx > x) R(g, 'rgba(25,25,50,.28)', xx - 1, yy, 1, 5);
    if (xx <= x) R(g, 'rgba(25,25,50,.28)', x, Math.min(yy + 4, y + h - 1), w, 1);
  }
  const s = g.createLinearGradient(x, 0, x + w, 0);
  s.addColorStop(0, 'rgba(20,16,50,.34)'); s.addColorStop(0.45, 'rgba(255,240,210,.12)'); s.addColorStop(1, 'rgba(20,16,50,.22)');
  g.fillStyle = s; g.fillRect(x, y, w, h);
}
function planks(g, x, y, w, h, c = '#8f6239') {
  R(g, c, x, y, w, h);
  for (let i = x; i < x + w; i += 5) { R(g, 'rgba(40,20,10,.35)', i, y, 1, h); R(g, 'rgba(255,220,160,.1)', i + 1, y, 1, h); }
}
const crenel = (g, x, y, w, c = '#9aa0b0') => { R(g, c, x - 2, y, w + 4, 4); for (let i = x - 2; i < x + w; i += 8) R(g, c, i, y - 5, 5, 6); };
function roof(g, x, y, w, h, c) {
  P(g, c, x - 4, y, x + w / 2, y - h, x + w + 4, y);
  P(g, 'rgba(0,0,0,.2)', x + w / 2, y - h, x + w + 4, y, x + w / 2 + 3, y);
  for (let i = 1; i < h / 5; i++) { const q = i * 5 / h; R(g, 'rgba(0,0,0,.14)', x + w / 2 - (w / 2 + 4) * q, y - h + i * 5, (w + 8) * q, 1); }
}
const win = (g, x, y, w = 4, h = 7) => { E(g, '#ffd27a', x + w / 2, y, w / 2); R(g, '#ffd27a', x, y, w, h); R(g, '#8a5a30', x + w / 2 - 0.5, y - 1, 1, h + 1); };
const flag = (g, x, y, c = '#a8263a') => { R(g, '#4a3a33', x, y, 1.5, 18); P(g, c, x + 1, y, x + 14, y + 4, x + 1, y + 9); };
const gate = (g, x, y, w, h) => { E(g, '#2b2029', x + w / 2, y + w / 2, w / 2); R(g, '#2b2029', x, y + w / 2, w, h - w / 2); for (let i = x + 3; i < x + w; i += 4) R(g, '#6b6470', i, y + 2, 1, h - 2); };

const KEEP_ART = [
  // small camp: one patched lean-to, a bedroll and a few logs
  () => sprite(84, 44, g => {
    L(g, '#6b4a30', 2, 14, 43, 34, 10); L(g, '#6b4a30', 2, 58, 43, 34, 10);
    P(g, '#a8946f', 16, 43, 35, 12, 56, 43); P(g, '#8c7a5a', 35, 12, 42, 14, 64, 43, 56, 43); P(g, '#33252b', 30, 43, 36, 27, 43, 43); P(g, '#7f5b4a', 20, 36, 26, 27, 31, 32, 26, 39);
    R(g, '#7a3a44', 1, 39, 12, 4); E(g, '#d9cba8', 2, 39, 2.5); L(g, '#6e4a2c', 4, 68, 41, 80, 41); L(g, '#8a5f38', 4, 70, 37, 78, 37);
  }, { grain: 0.1 }),
  // settlement: a large tent, a smaller one and a fence
  () => sprite(160, 74, g => {
    for (let i = 0; i < 9; i++) { const x = 2 + i * 5; R(g, i % 2 ? '#80552f' : '#946539', x, 54 + i % 2 * 2, 4, 20); } for (let i = 0; i < 6; i++) { const x = 130 + i * 5; R(g, i % 2 ? '#80552f' : '#946539', x, 54 + i % 2 * 2, 4, 20); }
    P(g, '#9f7f74', 100, 73, 122, 38, 146, 73); P(g, '#33252b', 116, 73, 122, 54, 129, 73); P(g, '#a8263a', 109, 59, 122, 38, 124, 42, 112, 62);
    P(g, '#c4b18c', 20, 73, 62, 20, 104, 73); P(g, '#a5916e', 62, 20, 72, 25, 114, 73, 104, 73); P(g, '#33252b', 52, 73, 63, 40, 75, 73);
    P(g, '#a8263a', 28, 63, 58, 25, 62, 20, 64, 25, 36, 63); flag(g, 61, 2);
  }, { grain: 0.1 }),
  () => sprite(150, 120, g => {
    R(g, '#6f6a72', 14, 106, 122, 14); planks(g, 18, 66, 114, 42);
    R(g, '#5e3f27', 18, 66, 114, 3); for (const x of [18, 50, 97, 129]) R(g, '#5e3f27', x, 66, 3, 44);
    P(g, '#a4683b', 6, 68, 32, 34, 118, 34, 144, 68); for (let i = 0; i < 6; i++) R(g, 'rgba(50,20,10,.25)', 8 + (30 - i * 5) * 0.8, 38 + i * 5, 134 - (30 - i * 5) * 1.6, 1);
    planks(g, 60, 34, 30, 40, '#9a6b3e'); roof(g, 58, 36, 34, 24, '#8a3438');
    gate(g, 65, 80, 20, 40); win(g, 32, 82); win(g, 110, 82); win(g, 73, 50); flag(g, 74, 0);
  }, { grain: 0.12 }),
  // timber keep: the hall gains a stone foot, a tall lodge and two watchtowers
  () => sprite(180, 146, g => {
    bricks(g, 30, 122, 120, 24, '#7f8493'); planks(g, 32, 84, 116, 40); R(g, '#5e3f27', 32, 84, 116, 3); R(g, '#5e3f27', 32, 120, 116, 3);
    planks(g, 60, 46, 60, 42, '#9a6b3e'); for (const x of [60, 88, 117]) R(g, '#5e3f27', x, 46, 3, 40); roof(g, 58, 48, 64, 32, '#a4683b');
    for (const x of [8, 142]) { planks(g, x, 62, 30, 84, '#84592f'); R(g, '#5e3f27', x, 62, 30, 3); R(g, '#5e3f27', x, 100, 30, 3); roof(g, x, 62, 30, 28, '#8a3438'); win(g, x + 13, 74); win(g, x + 13, 108); }
    for (let i = 0; i < 5; i++) { P(g, '#a87a48', 42 + i * 5, 84, 44 + i * 5, 76, 47 + i * 5, 84); P(g, '#a87a48', 114 + i * 5, 84, 116 + i * 5, 76, 119 + i * 5, 84); }
    gate(g, 79, 102, 22, 44); win(g, 72, 62); win(g, 104, 62); win(g, 52, 96); win(g, 124, 96); flag(g, 89, 0);
  }, { grain: 0.12 }),
  () => sprite(180, 170, g => {
    bricks(g, 22, 96, 136, 74); crenel(g, 22, 94, 136);
    bricks(g, 62, 52, 56, 60, '#989eae'); crenel(g, 62, 50, 56);
    bricks(g, 12, 76, 28, 94, '#878da0'); roof(g, 12, 76, 28, 30, '#8a3438');
    bricks(g, 140, 76, 28, 94, '#878da0'); roof(g, 140, 76, 28, 30, '#8a3438');
    roof(g, 72, 48, 36, 28, '#8a3438');
    gate(g, 78, 126, 24, 44); for (const [x, y] of [[24, 96], [152, 96], [74, 74], [88, 70], [102, 74], [54, 120], [122, 120]]) win(g, x, y);
    flag(g, 89, 4); flag(g, 25, 30, '#27497e'); flag(g, 153, 30, '#27497e');
  }, { grain: 0.1 }),
  () => sprite(230, 222, g => {
    bricks(g, 20, 140, 190, 82); crenel(g, 20, 138, 190);
    bricks(g, 52, 96, 126, 70, '#9399aa'); crenel(g, 52, 94, 126);
    bricks(g, 90, 48, 50, 90, '#a2a8b8'); crenel(g, 90, 46, 50); roof(g, 96, 44, 38, 34, '#8a3438');
    for (const [x, y, w] of [[8, 112, 32], [190, 112, 32], [54, 76, 24], [152, 76, 24]]) { bricks(g, x, y, w, 222 - y, '#858ba0'); R(g, '#a7adbc', x - 2, y, w + 4, 4); roof(g, x, y, w, 36, '#8a3438'); }
    gate(g, 100, 172, 30, 50); P(g, '#a8263a', 80, 112, 90, 112, 90, 134, 85, 129, 80, 134); P(g, '#a8263a', 140, 112, 150, 112, 150, 134, 145, 129, 140, 134);
    for (const [x, y] of [[22, 132], [204, 132], [22, 166], [204, 166], [64, 94], [162, 94], [102, 72], [113, 66], [124, 72], [113, 110], [60, 170], [164, 170], [82, 170], [144, 170]]) win(g, x, y);
    flag(g, 114, -4); flag(g, 23, 60, '#27497e'); flag(g, 205, 60, '#27497e');
  }, { grain: 0.1 })
];
const WALL_ART = [
  () => sprite(34, 24, g => { for (const x of [5, 15, 25]) { L(g, '#6e4a2c', 2, x, 23, x, 12); } L(g, '#d9cba8', 1, 5, 14, 25, 14); E(g, '#7d7a80', 11, 22, 4, 3); E(g, '#8d8a90', 20, 22, 5, 3.5); }),
  () => sprite(34, 52, g => { for (let i = 0; i < 5; i++) { const x = 3 + i * 6, y = 6 + (i % 2) * 3; R(g, i % 2 ? '#80552f' : '#946539', x, y + 5, 5, 48); P(g, '#a87a48', x, y + 5, x + 2.5, y - 4, x + 5, y + 5); } R(g, '#5e3f27', 2, 20, 30, 3); R(g, '#5e3f27', 2, 38, 30, 3); }, { grain: 0.14 }),
  () => sprite(38, 68, g => { bricks(g, 5, 36, 28, 32, '#838899'); planks(g, 5, 12, 28, 26); for (let i = 4; i < 32; i += 8) P(g, '#a87a48', i, 13, i + 3, 3, i + 6, 13); R(g, '#5e3f27', 4, 22, 30, 3); }, { grain: 0.12 }),
  () => sprite(44, 88, g => { bricks(g, 7, 18, 30, 70, '#9197a8'); crenel(g, 6, 16, 32); R(g, '#a7adbc', 4, 80, 36, 8); P(g, '#a8263a', 16, 30, 28, 30, 28, 54, 22, 48, 16, 54); E(g, '#e9b949', 22, 39, 3); }, { grain: 0.1 })
];
const TOWER_ART = [
  () => sprite(34, 20, g => { L(g, '#6e4a2c', 2, 7, 19, 7, 8); L(g, '#6e4a2c', 2, 27, 19, 27, 8); L(g, '#d9cba8', 1, 7, 10, 27, 10); E(g, '#8d8a90', 17, 18, 6, 3.5); }),
  () => sprite(52, 104, g => {
    L(g, '#6e4a2c', 3.4, 14, 102, 18, 46); L(g, '#6e4a2c', 3.4, 38, 102, 34, 46);
    L(g, '#5e3f27', 2, 15, 92, 35, 66, 17, 62); L(g, '#5e3f27', 2, 37, 92, 17, 66, 35, 62);
    planks(g, 8, 44, 36, 5); planks(g, 9, 36, 34, 7, '#a5733f'); R(g, '#5e3f27', 9, 14, 2.4, 26); R(g, '#5e3f27', 41, 14, 2.4, 26);
    roof(g, 8, 16, 36, 15, '#8a3438');
  }, { grain: 0.12 })
];
function stall(c, icon) {
  return sprite(46, 46, g => {
    R(g, '#5e3f27', 6, 14, 2.5, 32); R(g, '#5e3f27', 37, 14, 2.5, 32); planks(g, 7, 30, 32, 15);
    for (let i = 0; i < 6; i++) P(g, i % 2 ? '#efe4cb' : c, 3 + i * 6.6, 16, 7 + i * 5.3, 5, 12.3 + i * 5.3, 5, 9.6 + i * 6.6, 16, 6.3 + i * 6.6, 19);
    R(g, '#6e4a2c', 6, 29, 34, 2); icon(g);
  }, { grain: 0.08 });
}
const ICON = {
  bow: g => { g.strokeStyle = '#d99a55'; g.lineWidth = 2; g.beginPath(); g.arc(20, 37, 7, -1.3, 1.3); g.stroke(); L(g, '#fff', 1, 22, 30, 22, 44); },
  hammer: g => { L(g, '#d99a55', 2, 22, 44, 22, 34); R(g, '#c9d1da', 17, 32, 11, 5); },
  scythe: g => { L(g, '#d99a55', 2, 19, 44, 25, 32); L(g, '#eef3f8', 2, 25, 32, 30, 34, 31, 38); },
  sword: g => { L(g, '#eef3f8', 2.4, 23, 32, 23, 40); L(g, '#e9b949', 2, 19, 40, 27, 40); R(g, '#a8263a', 22, 41, 2, 4); }
};
function farmArt(lv) {
  return sprite(110, 18, g => { E(g, '#6b4630', 55, 16, 52, 6); for (let i = 0; i < 9; i++) E(g, '#855a3b', 11 + i * 11, 13, 4, 2); if (!lv) { L(g, '#d9cba8', 1, 6, 8, 104, 8); R(g, '#6e4a2c', 5, 4, 2, 12); R(g, '#6e4a2c', 103, 4, 2, 12); } });
}
const ART = {};
function marketArt() {
  return sprite(108, 56, g => {
    for (const x of [6, 52, 98]) R(g, '#5e3f27', x, 18, 3, 38);
    for (let i = 0; i < 14; i++) P(g, i % 2 ? '#efe4cb' : '#c98a2e', 2 + i * 7.4, 20, 8 + i * 6.6, 6, 14.6 + i * 6.6, 6, 9.4 + i * 7.4, 20, 5.7 + i * 7.4, 24);
    planks(g, 12, 42, 24, 14); planks(g, 74, 40, 20, 16); E(g, '#c9553f', 19, 40, 4, 3); E(g, '#e0b23c', 27, 40, 4, 3); E(g, '#6a9a4c', 84, 38, 5, 3.4);
    R(g, '#3d6f86', 60, 46, 9, 10); R(g, '#2c5265', 60, 50, 9, 2);
  }, { grain: 0.08 });
}
function workshopArt() {
  return sprite(84, 62, g => {
    planks(g, 12, 32, 60, 30, '#7d5534'); P(g, '#6c7080', 4, 34, 20, 12, 66, 12, 80, 34); for (let i = 16; i < 34; i += 5) R(g, 'rgba(0,0,0,.18)', 6, i, 74, 1);
    R(g, '#2b2029', 28, 40, 28, 22); E(g, '#8d5f38', 42, 56, 7); E(g, '#2b2029', 42, 56, 4.4); R(g, '#8d5f38', 41, 49, 2, 14); win(g, 18, 42); win(g, 62, 42);
  }, { grain: 0.1 });
}
function riftArt() {
  return sprite(150, 170, g => {
    const r = rng(9);
    for (const s of [-1, 1]) {
      const pts = [75 + s * 58, 170, 75 + s * 62, 120, 75 + s * 54, 70, 75 + s * 34, 32, 75 + s * 6, 16];
      L(g, '#2c2440', 22, ...pts); L(g, '#40345c', 13, ...pts.map((v, i) => i % 2 ? v : v - s * 3));
      for (let i = 0; i < 9; i++) { const q = r(), y = 30 + q * 130, x = 75 + s * (40 + Math.sin(q * 3) * 24); P(g, '#2c2440', x, y, x + s * (12 + r() * 16), y - 16 - r() * 14, x + s * 7, y + 7); }
    }
    for (let i = 0; i < 12; i++) E(g, i % 2 ? '#2c2440' : '#40345c', 10 + r() * 130, 166, 8 + r() * 10, 5 + r() * 8);
    P(g, '#d9cfe6', 66, 14, 84, 14, 82, 27, 75, 34, 68, 27); R(g, '#a04bff', 69, 19, 4, 4); R(g, '#a04bff', 77, 19, 4, 4);
  }, { grain: 0.12 });
}

/* ---------- nature ---------- */
function oak(seed, tone) {
  const r = rng(seed), w = 196, h = 196;
  return sprite(w, h, g => {
    const trunk = '#5a4338', x = 98;
    P(g, trunk, x - 9, h, x - 5, h - 70, x + 4, h - 74, x + 10, h);
    P(g, '#6f5546', x - 6, h, x - 3, h - 70, x, h - 70, x - 1, h);
    const tips = [];
    for (let i = 0; i < 6; i++) { const a = -2.7 + i * 0.46 + r() * 0.2, l = 36 + r() * 28, tx = x + Math.cos(a) * l, ty = h - 72 + Math.sin(a) * l; L(g, trunk, 4, x, h - 58 - i * 3, tx, ty); tips.push([tx, ty]); }
    tips.push([x, h - 128], [x - 14, h - 112], [x + 16, h - 110]);
    for (let p = 0; p < 4; p++) for (const [tx, ty] of tips) for (let k = 0; k < 4; k++)
      E(g, tone[p], tx + (r() - 0.5) * 34 - p * 2, ty + (r() - 0.5) * 24 - p * 5, 15 - p * 3.4 + r() * 4, 10 - p * 2 + r() * 3);
    for (let i = 0; i < 150; i++) { const [tx, ty] = tips[(r() * tips.length) | 0]; R(g, tone[2 + (r() * 2 | 0)], tx + (r() - 0.5) * 44, ty + (r() - 0.5) * 34, 2, 1); }
  }, { line: 0, grain: 0.16, rim: 0.2 });
}
function pine(seed, tone) {
  const r = rng(seed), w = 84, h = 190;
  return sprite(w, h, g => {
    P(g, '#4d3a33', 38, h, 40, 20, 44, 20, 47, h);
    for (let i = 0; i < 9; i++) {
      const y = 14 + i * 17, s = 8 + i * 3.6 + r() * 3;
      P(g, tone[0], 42, y - 12, 42 + s, y + 15, 42 + s * 0.5, y + 12, 42, y + 18, 42 - s * 0.5, y + 12, 42 - s, y + 15);
      P(g, tone[1], 40, y - 8, 42 + s * 0.3, y + 8, 42 - s * 0.9, y + 13);
      P(g, tone[2], 39, y - 4, 40, y + 4, 42 - s * 0.7, y + 10);
    }
  }, { line: 0, grain: 0.18, rim: 0.25 });
}
function birch(seed, tone) {
  const r = rng(seed), w = 90, h = 170;
  return sprite(w, h, g => {
    P(g, '#d8d2c6', 40, h, 43, 40, 47, 40, 49, h);
    for (let i = 0; i < 16; i++) R(g, '#4a4248', 40 + r() * 5, 50 + r() * 116, 4, 1.6);
    for (let i = 0; i < 5; i++) L(g, '#bdb6aa', 2, 45, 92 - i * 10, 45 + (i % 2 ? 22 : -22), 66 - i * 9);
    for (let p = 0; p < 4; p++) for (let i = 0; i < 24; i++) { const a = r() * 7, q = Math.sqrt(r()); E(g, tone[p], 45 + Math.cos(a) * q * 30 - p * 2, 52 + Math.sin(a) * q * 40 - p * 4, 8 - p * 1.4, 6 - p); }
  }, { line: 0, grain: 0.18, rim: 0.2 });
}
function bush(seed, tone) {
  const r = rng(seed);
  return sprite(60, 30, g => { for (let p = 0; p < 4; p++) for (let i = 0; i < 9; i++) E(g, tone[p], 10 + r() * 40, 24 - r() * 10 - p * 2, 8 - p * 1.6, 6 - p); if (seed % 2) for (let i = 0; i < 8; i++) R(g, '#e88aa0', 10 + r() * 40, 10 + r() * 14, 2, 2); }, { line: 0, grain: 0.15 });
}
const GREEN = ['#254a3c', '#33664a', '#4b8752', '#7fb162'], TEAL = ['#1f4244', '#2a5a55', '#3d7768', '#66a184'],
  AMBER = ['#70402c', '#a05c30', '#cf8738', '#f0bd58'], LIME = ['#47663a', '#6b8c42', '#97b452', '#cfdb7d'];

const LAY = 1280; // parallax tile width
function ridge(h, base, amp, seed, col, shadeCol, snow) {
  const c = mk(LAY, h), g = c.getContext('2d'), r = rng(seed), w = [];
  for (let i = 1; i < 9; i++) w.push([(i * 2 + (r() * 3 | 0)), r() * 7, 1 / (i * 0.9 + 0.6)]);
  for (let x = 0; x < LAY; x++) {
    let v = 0; for (const [f, p, a] of w) v += Math.abs(Math.sin(x / LAY * Math.PI * f + p * (f % 2 ? 0 : 1) * 0 + f)) * a;
    let q = 0; for (const [f, p, a] of w) q += Math.sin(x / LAY * Math.PI * 2 * f + p) * a;
    const y = Math.round(h - base - q * amp);
    R(g, col, x, y, 1, h - y);
    const s = Math.sin(x / LAY * Math.PI * 2 * 9 + Math.sin(x / LAY * Math.PI * 2 * 4) * 3);
    if (s > 0) R(g, shadeCol, x, y + 2 + ((x * 7) % 5), 1, 26 + s * 34);
    if (snow && y < h - base - amp * 0.5) R(g, '#f3eef0', x, y, 1, Math.min(14, (h - base - amp * 0.5 - y) * 0.6 + 2 * Math.sin(x * 0.55) + 1.5 * Math.sin(x * 0.23)));
  }
  return c;
}
function woods(h, n, seed, kinds, tintCol, a, sc) {
  const c = mk(LAY, h), g = c.getContext('2d'), r = rng(seed);
  for (let i = 0; i < n; i++) {
    const s = kinds[(r() * kinds.length) | 0], k = sc * (0.75 + r() * 0.5), x = r() * LAY, w = s.width * k, hh = s.height * k;
    for (const o of [-LAY, 0, LAY]) g.drawImage(s, Math.round(x + o - w / 2), Math.round(h - hh + 6), Math.round(w), Math.round(hh));
  }
  g.globalCompositeOperation = 'source-atop'; g.globalAlpha = a; R(g, tintCol, 0, 0, LAY, h);
  return c;
}
function groundTile() {
  const c = mk(640, 26), g = c.getContext('2d'), r = rng(5);
  R(g, '#5d4636', 0, 6, 640, 20); R(g, '#8b6c4b', 0, 8, 640, 5); R(g, '#a5835a', 0, 8, 640, 1);
  for (let i = 0; i < 260; i++) R(g, r() > 0.5 ? '#6f5540' : '#4a382e', r() * 640 | 0, 12 + r() * 12 | 0, 2 + r() * 4 | 0, 1 + r() * 2 | 0);
  for (let i = 0; i < 40; i++) R(g, '#9a958f', r() * 640 | 0, 14 + r() * 9 | 0, 3, 2);
  for (let x = 0; x < 640; x++) { const h = 3 + (r() * 5 | 0); R(g, GREEN[1 + (r() * 3 | 0)], x, 9 - h, 1, h); if (r() > 0.5) R(g, GREEN[(r() * 3 | 0)], x, 20 - (r() * 3 | 0), 1, 6); }
  for (let i = 0; i < 26; i++) R(g, ['#f4e7a4', '#e88aa0', '#d8d4f0'][i % 3], r() * 640 | 0, 3 + r() * 3 | 0, 2, 2);
  return c;
}
function withered(s) { const c = mk(s.width, s.height), g = c.getContext('2d'); g.filter = 'saturate(.35) brightness(.7)'; g.drawImage(s, 0, 0); return c; }
// Finished pictures become bitmaps the graphics card can keep, instead of being sent again every frame.
async function toBitmaps(o) {
  await Promise.all(Object.keys(o).map(async k => {
    const v = o[k];
    if (v instanceof HTMLCanvasElement) { try { o[k] = await createImageBitmap(v); } catch { } }
    else if (v && typeof v === 'object') await toBitmaps(v);
  }));
}
function buildArt() {
  for (let i = 0; i < 8; i++) {
    const p = i / 8 * Math.PI * 2;
    KN.walk.push(knightFrame(p, 5, 3, Math.round(Math.sin(p * 2) * 0.7)));
    KN.run.push(knightFrame(p, 11, 7, Math.round(Math.sin(p) * 2)));
  }
  KN.idle = [knightFrame(0, 0, 0, 0), knightFrame(0.5, 0, 0, 1)];
  ART.p = {}; for (const j in JOBS) ART.p[j] = [0, 1, 2, 3, 4, 5].map(i => person(j, i / 6 * Math.PI * 2));
  ART.trader = [['#7c3f8c', '#e0b23c'], ['#2f7d7a', '#c9553f'], ['#b3632f', '#27497e']].map(([a, b]) => [0, 1, 2, 3, 4, 5].map(i => traderSprite(a, b, i / 6 * Math.PI * 2)));
  ART.en = enemyArt(); ART.forge = forgeArt(); ART.stable = stableArt();
  ART.cat = [0.25, 0.9, 1.6].map(catapultSprite);
  ART.keep = KEEP_ART.map(f => f()); ART.wall = WALL_ART.map(f => f()); ART.tower = [...TOWER_ART, stoneTowerArt, ballistaTowerArt].map(f => f());
  ART.stall = { bow: stall('#4f8a4b', ICON.bow), hammer: stall('#c9762e', ICON.hammer), scythe: stall('#4b86ad', ICON.scythe), sword: stall('#a8263a', ICON.sword) };
  ART.farm = [farmArt(0), farmArt(1)]; ART.market = marketArt(); ART.workshop = workshopArt(); ART.rift = riftArt();
  ART.trees = [oak(1, GREEN), oak(2, TEAL), oak(3, AMBER), pine(4, TEAL), pine(5, GREEN), birch(6, LIME), birch(7, AMBER), oak(8, GREEN), pine(9, TEAL)];
  // withered trees near the rifts
  ART.dead = ART.trees.map(withered);
  ART.bush = [bush(1, GREEN), bush(2, TEAL), bush(3, LIME)];
  ART.chest = sprite(20, 16, g => { planks(g, 2, 6, 16, 9); E(g, '#a5733f', 10, 6, 8, 4); R(g, '#e9b949', 9, 5, 3, 5); R(g, '#e9b949', 2, 8, 16, 1.4); });
  ART.coin = sprite(12, 12, g => { E(g, '#d99a2e', 6, 6, 4.7); E(g, '#ffd766', 5.6, 5.6, 3.5); R(g, '#c8841f', 5, 3.5, 1.6, 5); R(g, '#fff3b8', 3, 3.5, 1.4, 2); });
  ART.slot = sprite(12, 12, g => { E(g, '#8d82a8', 6, 6, 4.7); E(g, '#2b2542', 6, 6, 3.5); });
  ART.stump = sprite(26, 14, g => { P(g, '#5a4338', 4, 14, 7, 4, 19, 4, 22, 14); E(g, '#c79a66', 13, 4, 6, 2); E(g, '#9a7044', 13, 4, 3, 1); });
  ART.fire = sprite(26, 10, g => { L(g, '#5e3f27', 3, 4, 8, 20, 4); L(g, '#7d5534', 3, 5, 4, 21, 8); E(g, '#7d7a80', 3, 8, 2.5, 2); E(g, '#7d7a80', 23, 8, 2.5, 2); });
  ART.far = ridge(150, 62, 22, 3, '#8fa6c4', '#7c93b6', true);
  ART.mid = ridge(110, 48, 12, 11, '#6f93a3', '#618494', false);
  ART.woodsFar = woods(120, 90, 21, ART.trees, '#6c9aa0', 0.72, 0.42);
  ART.woodsNear = woods(170, 46, 22, ART.trees, '#3f6c70', 0.5, 0.72);
  ART.ground = groundTile();
  // repeat the start of each backdrop at its end, so one draw always covers the screen
  for (const k of ['far', 'mid', 'woodsFar', 'woodsNear']) { const s = ART[k], c = mk(LAY + 1004, s.height), g = c.getContext('2d'); g.drawImage(s, 0, 0); g.drawImage(s, LAY, 0); ART[k] = c; }
}
