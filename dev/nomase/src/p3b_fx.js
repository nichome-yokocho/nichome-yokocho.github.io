//  エフェクト(しぶき・水たまり)
// ---------------------------------------------------------------------
const PGEO = new THREE.SphereGeometry(0.09, 6, 4);
const particles = [];
for (let i = 0; i < 220; i++) {
  const m = new THREE.Mesh(PGEO, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true }));
  m.visible = false; scene.add(m); particles.push({ m, v: new THREE.Vector3(), life: 0, max: 1 });
}
let pIdx = 0;
function burst(x, y, z, color, n = 14, power = 4) {
  for (let i = 0; i < n; i++) {
    const p = particles[pIdx++ % particles.length];
    p.m.position.set(x, y, z); p.m.material.color.set(color); p.m.visible = true;
    p.v.set(rand(-1, 1) * power, rand(1, 2.4) * power * 0.7, rand(-1, 1) * power);
    p.life = p.max = rand(0.35, 0.7); p.m.scale.setScalar(rand(0.7, 1.6));
  }
}
const PUDDLE_GEO = new THREE.CircleGeometry(1, 18);
const puddles = [];
for (let i = 0; i < 30; i++) {
  const m = new THREE.Mesh(PUDDLE_GEO, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.03 + i * 0.0005; m.visible = false; scene.add(m); puddles.push({ m, life: 0 });
}
let pdIdx = 0;
function puddle(x, z, color, size = 0.8, y = 0) {
  const p = puddles[pdIdx++ % puddles.length];
  p.m.position.set(x, y + 0.03 + (pdIdx % 30) * 0.0005, z); p.m.scale.setScalar(size * rand(0.8, 1.3)); p.m.material.color.set(color); p.m.visible = true; p.life = 6;
}

// ---------------------------------------------------------------------
//  音
// ---------------------------------------------------------------------
let AC = null, muted = false, noiseBuf = null; // muted は効果音だけ(BGM は BGM.on)
try { muted = localStorage.getItem('nomase-sfx') === 'off'; } catch (e) { /* 何もしない */ }
function audioInit() {
  try {
    if (!AC) { AC = new (window.AudioContext || window.webkitAudioContext)(); noiseBuf = AC.createBuffer(1, AC.sampleRate * 0.5, AC.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    if (AC.state === 'suspended') AC.resume();
  } catch (e) { AC = null; }
}
function tone(f, dur, type = 'sine', vol = 0.12, slide = 1, delay = 0) {
  if (!AC || muted) return;
  const t = AC.currentTime + delay, o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (slide !== 1) o.frequency.exponentialRampToValueAtTime(Math.max(30, f * slide), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(AC.destination); o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur, vol, freq, q = 1) {
  if (!AC || muted) return;
  const t = AC.currentTime, s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
  s.buffer = noiseBuf; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(AC.destination); s.start(t); s.stop(t + dur);
}
const SFX = {
  throw: () => noise(0.09, 0.06, 1600, 0.8),
  splash: (v = 1) => { noise(0.28, 0.22 * v, 700, 0.7); tone(300, 0.12, 'sine', 0.05 * v, 0.5); },
  glass: (v = 1) => { noise(0.18, 0.12 * v, 3200, 2); tone(2100, 0.06, 'square', 0.03 * v, 1.3); },
  pick: () => { tone(660, 0.08, 'triangle', 0.14); tone(990, 0.12, 'triangle', 0.14, 1, 0.08); },
  hurt: () => tone(220, 0.15, 'square', 0.06, 0.6),
  ko: () => { tone(500, 0.7, 'sawtooth', 0.08, 0.25); },
  win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.25, 'triangle', 0.14, 1, i * 0.12)),
  beep: (f = 660) => tone(f, 0.15, 'triangle', 0.14),
};


// ---------------------------------------------------------------------
//  BGM:夜の街っぽいハウス(その場で音を作るので音声ファイルは不要)
//  タイトル=ゆったり/試合中=4つ打ち/ラストオーダー=ハイハット増量
// ---------------------------------------------------------------------
const BGM = { on: true, gain: null, timer: null, step: 0, next: 0, mode: 'title' };
try { BGM.on = localStorage.getItem('nomase-bgm') !== 'off'; } catch (e) { /* 何もしない */ }
const BPM = 116, STEP16 = 60 / BPM / 4;
const PROG = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]]; // Am F C G
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
function bgmStart() {
  if (!AC) audioInit(); if (!AC) return;
  if (!BGM.gain) { BGM.gain = AC.createGain(); BGM.gain.gain.value = 0; BGM.gain.connect(AC.destination); BGM.next = AC.currentTime + 0.1; }
  if (!BGM.timer) BGM.timer = setInterval(bgmTick, 30);
  bgmVol();
}
function bgmVol() { if (BGM.gain && AC) BGM.gain.gain.setTargetAtTime(BGM.on ? 0.16 : 0, AC.currentTime, 0.25); }
function bv(type, f, t, dur, vol, out = BGM.gain, slide = 1, filt = 0) {
  const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f, t);
  if (slide !== 1) o.frequency.exponentialRampToValueAtTime(f * slide, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  if (filt) { const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = filt; o.connect(lp).connect(g); } else o.connect(g);
  g.connect(out); o.start(t); o.stop(t + dur + 0.02);
}
function bn(t, dur, vol, freq, type = 'highpass') {
  const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
  s.buffer = noiseBuf; f.type = type; f.frequency.value = freq; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(BGM.gain); s.start(t); s.stop(t + dur);
}
function bgmTick() {
  if (!AC || !BGM.gain || AC.state !== 'running') return;
  if (BGM.next < AC.currentTime - 0.2) BGM.next = AC.currentTime + 0.05;
  const play = BGM.mode !== 'title', hot = BGM.mode === 'lo';
  while (BGM.next < AC.currentTime + 0.15) {
    const t = BGM.next, st = BGM.step % 16, bar = (BGM.step >> 4) % 4, ch = PROG[bar];
    if (play && st % 4 === 0) bv('sine', 140, t, 0.28, 0.9, BGM.gain, 0.33);
    if (!play && st % 8 === 0) bv('sine', 110, t, 0.3, 0.5, BGM.gain, 0.4);
    if (st % 4 === 2) bn(t, 0.05, play ? 0.22 : 0.1, 7000);
    if (hot && st % 2 === 1) bn(t, 0.03, 0.12, 9000);
    if (play && (st === 4 || st === 12)) bn(t, 0.14, 0.28, 1800, 'bandpass');
    if ([0, 3, 6, 8, 11, 14].includes(st)) bv('sawtooth', mtof(ch[0] - 24 + (st === 14 ? 12 : 0)), t, STEP16 * 1.6, play ? 0.32 : 0.18, BGM.gain, 1, 700);
    if (st === 0) for (const n of ch) bv('triangle', mtof(n), t, STEP16 * 15, 0.05, BGM.gain, 1, 2400);
    if (play && (st === 2 || st === 10)) for (const n of ch) bv('square', mtof(n + 12), t, 0.09, 0.025, BGM.gain, 1, 3000);
    if (play && st % 2 === 0) { const n = ch[(st / 2) % 3] + 24; bv('triangle', mtof(n), t, 0.1, (BGM.step >> 6) % 2 ? 0.045 : 0.0, BGM.gain); }
    BGM.next += STEP16; BGM.step = (BGM.step + 1) % 256;
  }
}
