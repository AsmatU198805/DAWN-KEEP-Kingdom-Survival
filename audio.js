// Dawnkeep music and sounds: an original score, synthesised live with Web Audio.
const Sound = (() => {
  let ac, out, wet, music, fx, noise, next = 0, step = 0, muted = false, mode = 'day';
  const hz = m => 440 * 2 ** ((m - 69) / 12), BEAT = 60 / 74 / 2; // eighth notes at 74 bpm
  // chords as midi notes, one bar each
  const DAY = [[53, 57, 60, 64, 67], [48, 55, 60, 64, 67], [50, 57, 60, 65, 69], [46, 53, 58, 62, 65], [53, 57, 60, 65, 69], [45, 52, 57, 60, 64], [46, 53, 58, 62, 69], [48, 55, 60, 65, 67]];
  const NIGHT = [[50, 57, 62, 65, 69], [46, 53, 58, 62, 65], [43, 50, 58, 62, 67], [45, 52, 57, 62, 64], [50, 57, 62, 65, 72], [41, 53, 57, 60, 65], [43, 50, 58, 62, 69], [45, 52, 57, 61, 64]];
  // melody: [eighth within the 64-step cycle, midi, length in eighths]
  const TUNE = [[0, 72, 3], [3, 74, 1], [4, 76, 4], [8, 79, 3], [11, 76, 1], [12, 74, 4], [16, 77, 3], [19, 76, 1], [20, 74, 2], [22, 72, 2], [24, 70, 6], [32, 72, 3], [35, 77, 1], [36, 81, 4], [40, 79, 3], [43, 76, 1], [44, 72, 4], [48, 74, 2], [50, 77, 2], [52, 79, 2], [54, 77, 2], [56, 76, 6]];
  const TUNE_N = [[0, 74, 6], [8, 77, 4], [12, 74, 4], [16, 70, 6], [24, 69, 6], [32, 74, 4], [36, 77, 4], [40, 81, 6], [48, 79, 4], [52, 77, 4], [56, 73, 6]];
  const WINTER = [[45, 52, 57, 60, 64], [41, 53, 57, 60, 64], [48, 55, 60, 64, 67], [43, 55, 59, 62, 67], [45, 52, 57, 60, 67], [50, 57, 60, 65, 69], [41, 53, 57, 60, 69], [40, 52, 56, 59, 64]];
  const TUNE_W = [[0, 76, 5], [5, 74, 1], [6, 72, 2], [8, 69, 6], [16, 72, 3], [19, 74, 1], [20, 76, 4], [24, 74, 6], [32, 79, 4], [36, 76, 4], [40, 77, 3], [43, 76, 1], [44, 74, 4], [48, 72, 4], [52, 69, 4], [56, 71, 7]];
  const ARP = [0, 2, 3, 4, 3, 2, 4, 1];

  function env(g, t, a, peak, d) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
  function osc(type, f, t, len, dest, det = 0) { const o = ac.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = det; o.connect(dest); o.start(t); o.stop(t + len); return o; }
  function harp(m, t, v) {
    const g = ac.createGain(), f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(3200, t); f.frequency.exponentialRampToValueAtTime(500, t + 1.4);
    env(g, t, 0.006, v, 1.9); f.connect(g); g.connect(music); g.connect(wet);
    osc('triangle', hz(m), t, 2.1, f); osc('sine', hz(m) * 2.002, t, 2.1, f, 3);
  }
  function pad(ch, t, len, v) {
    const g = ac.createGain(), f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = mode === 'day' ? 720 : 430; f.Q.value = 0.4;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + len * 0.45); g.gain.linearRampToValueAtTime(0.0001, t + len * 1.35);
    f.connect(g); g.connect(music); g.connect(wet);
    for (const m of ch.slice(1, 4)) { osc('sawtooth', hz(m), t, len * 1.4, f, -7); osc('sawtooth', hz(m), t, len * 1.4, f, 7); }
  }
  function flute(m, t, len, v) {
    const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.12); g.gain.setValueAtTime(v, t + len * 0.75); g.gain.linearRampToValueAtTime(0.0001, t + len + 0.25);
    g.connect(music); g.connect(wet);
    const o = osc('sine', hz(m), t, len + 0.3, g), o2 = ac.createGain(); o2.gain.value = 0.16; o2.connect(g); osc('triangle', hz(m) * 2, t, len + 0.3, o2);
    const lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = 5; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(hz(m) * 0.006, t + 0.5); lfo.connect(lg); lg.connect(o.frequency); lfo.start(t); lfo.stop(t + len + 0.3);
  }
  function bass(m, t, len, v) { const g = ac.createGain(); env(g, t, 0.05, v, len); g.connect(music); osc('sine', hz(m - 12), t, len + 0.2, g); }
  function drum(t, v, dest = music) { const g = ac.createGain(); env(g, t, 0.004, v, 0.4); g.connect(dest); g.connect(wet); const o = osc('sine', 95, t, 0.5, g); o.frequency.exponentialRampToValueAtTime(42, t + 0.25); }
  function hiss(t, v, len, freq, type = 'bandpass') { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; f.type = type; f.frequency.value = freq; env(g, t, 0.005, v, len); s.connect(f); f.connect(g); g.connect(fx); s.start(t, Math.random()); s.stop(t + len + 0.1); }

  function tick() {
    if (!ac || ac.state !== 'running') return;
    if (next < ac.currentTime - 0.5) next = ac.currentTime + 0.05;
    while (next < ac.currentTime + 0.35) {
      const s = step % 64, bar = s >> 3, e = s % 8, cycle = (step / 64) | 0, ice = mode === 'winter', day = ice || mode === 'day', ch = (ice ? WINTER : day ? DAY : NIGHT)[bar];
      if (e === 0) { pad(ch, next, BEAT * 8, day ? 0.018 : 0.026); bass(ch[0], next, BEAT * 7, 0.15); }
      if (day || e % 2 === 0) harp(ch[ARP[(e + (cycle % 2) * 3) % 8]] + 12, next + Math.random() * 0.012, (day ? 0.085 : 0.055) * (e % 4 ? 0.75 : 1));
      if (cycle % 2) for (const [q, m, l] of ice ? TUNE_W : day ? TUNE : TUNE_N) if (q === s) flute(m, next, l * BEAT, day ? 0.055 : 0.04);
      if (mode === 'battle') { if (e === 0 || e === 3 || e === 4) drum(next, e === 3 ? 0.13 : 0.24); if (e === 6) drum(next, 0.1); }
      next += BEAT; step++;
    }
  }
  return {
    start() {
      if (ac) { ac.resume(); return; }
      const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
      ac = new C(); out = ac.createGain(); out.gain.value = muted ? 0 : 0.8;
      const lim = ac.createDynamicsCompressor(); out.connect(lim); lim.connect(ac.destination);
      music = ac.createGain(); music.connect(out); fx = ac.createGain(); fx.gain.value = 0.7; fx.connect(out);
      noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const n = noise.getChannelData(0); for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;
      const len = ac.sampleRate * 3.2 | 0, ir = ac.createBuffer(2, len, ac.sampleRate);
      for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3; }
      wet = ac.createConvolver(); wet.buffer = ir; const wg = ac.createGain(); wg.gain.value = 0.35; wet.connect(wg); wg.connect(out);
      next = ac.currentTime + 0.1; setInterval(tick, 90);
    },
    mode(m) { mode = m; },
    mute(v) { muted = v; if (ac) out.gain.setTargetAtTime(v ? 0 : 0.8, ac.currentTime, 0.05); },
    hold(v) { if (ac) v ? ac.suspend() : ac.resume(); },
    get running() { return !!ac && ac.state === 'running'; },
    get steps() { return step; },
    play(k) {
      if (!ac || ac.state !== 'running' || muted) return;
      const t = ac.currentTime, tone = (type, f, at, d, v, to) => { const g = ac.createGain(); env(g, t + at, 0.008, v, d); g.connect(fx); const o = osc(type, f, t + at, d + 0.1, g); if (to) o.frequency.exponentialRampToValueAtTime(to, t + at + d); return g; };
      if (k === 'coin') { tone('sine', 1320, 0, 0.12, 0.09); tone('sine', 1980, 0.05, 0.22, 0.08); }
      if (k === 'drop') tone('sine', 990, 0, 0.1, 0.09, 700);
      if (k === 'done') [60, 67, 72, 76].forEach((m, i) => tone('triangle', hz(m), i * 0.08, 0.5, 0.12));
      if (k === 'knock') { tone('triangle', 240, 0, 0.07, 0.1, 120); hiss(t, 0.06, 0.05, 1800); }
      if (k === 'arrow') hiss(t, 0.05, 0.12, 3600);
      if (k === 'hit') { hiss(t, 0.12, 0.08, 900); tone('square', 150, 0, 0.07, 0.04, 80); }
      if (k === 'boom') { drum(t, 0.5, fx); hiss(t, 0.3, 0.5, 300, 'lowpass'); }
      if (k === 'horn') for (const [m, at] of [[50, 0], [57, 0.45]]) tone('sawtooth', hz(m), at, 1.1, 0.07).connect(wet);
      if (k === 'rally') for (const [m, at] of [[62, 0], [67, 0.15], [74, 0.3]]) tone('sawtooth', hz(m), at, 0.5, 0.05).connect(wet);
      if (k === 'fall') [57, 53, 50, 45].forEach((m, i) => tone('triangle', hz(m), i * 0.3, 1, 0.14));
      if (k === 'win') [65, 69, 72, 77, 81, 84].forEach((m, i) => tone('triangle', hz(m), i * 0.14, 1.4, 0.13).connect(wet));
    }
  };
})();
