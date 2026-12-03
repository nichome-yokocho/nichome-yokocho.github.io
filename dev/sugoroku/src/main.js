// ============================================================
//  大迷宮！新宿レインボーすごろく(ドット絵3D版)
// ============================================================
import * as THREE from 'three';
import { J, ROADS, PARK, SHINJUKU3, STATIONS, DRAGS, SHOPS, SCALE as S, areaOf, LIFE, BLUE, RED, STAR, SKULL, CARDS, CARD_POOL, PCOL, CPU_NAMES } from './data.js';
import { LOOKS, PLAYER_LOOKS, personCanvas, heartCanvas, tex, portrait, person, sparkleCanvas, squareCanvas } from './pix.js';
import { buildWorld } from './world.js';

const $ = (s) => document.querySelector(s);
const store = {
  get(k, d) { try { const v = localStorage.getItem('sgr2_' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('sgr2_' + k, JSON.stringify(v)); } catch (e) {} },
};
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rnd = (a, b) => a + Math.random() * (b - a);
const ri = (a, b) => Math.floor(rnd(a, b + 1));
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const yen = (n) => (n < 0 ? '-' : '') + '¥' + Math.abs(Math.round(n)).toLocaleString();

// =====================================================================
//  マス目(グラフ)
// =====================================================================
const N = [], JID = {}, ROADLIST = [], PARKLIST = [];
const isParkKey = (k) => k === 'HJ' || k === 'GOAL' || /^Y\d$/.test(k);
function addNode(x, y, ex) { const n = Object.assign({ id: N.length, x, y, wx: x * S, wz: y * S, adj: [], adjAll: [] }, ex || {}); N.push(n); return n; }
for (const [k, v] of Object.entries(J)) JID[k] = addNode(v[0], v[1], { j: k, name: v[2], park: isParkKey(k) }).id;
function link(a, b) { if (!N[a].adj.includes(b)) { N[a].adj.push(b); N[b].adj.push(a); N[a].adjAll.push(b); N[b].adjAll.push(a); } }
function addRoad([a, b, w, wp, under], park) {
  const pts = [[J[a][0], J[a][1]], ...(wp || []), [J[b][0], J[b][1]]];
  const rd = { pts, w, under, park }; (park ? PARKLIST : ROADLIST).push(rd);
  const seg = []; let L = 0;
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); L += d; }
  const n = Math.max(1, Math.round(L / (park ? 62 : 46)));
  let prev = JID[a];
  for (let k = 1; k < n; k++) {
    let t = L * k / n, i = 0; while (t > seg[i]) { t -= seg[i]; i++; }
    const f = t / seg[i], x = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, y = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f;
    const nd = addNode(x, y, { park });
    link(prev, nd.id); prev = nd.id;
  }
  link(prev, JID[b]);
  return rd;
}
ROADS.forEach((r) => addRoad(r, false));
PARK.forEach((r) => addRoad(r, true));
const GOAL = JID.GOAL, HJ = JID.HJ, Y6 = JID.Y6;
const SJ3 = SHINJUKU3.map((k) => JID[k]);
(function assignTypes() {
  let seed = 20261203; const r = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (const n of N) { n.area = n.park ? '代々木公園' : areaOf(n.x, n.y); n.type = null; }
  for (const [k, nm] of Object.entries(STATIONS)) { const n = N[JID[k]]; n.type = 'station'; n.name = nm; }
  N[HJ].type = 'station'; N[HJ].name = '原宿駅';
  for (const k of DRAGS) N[JID[k]].type = 'drag';
  N[GOAL].type = 'goal';
  for (const n of N) if (n.park && !n.type) { const x = r(); n.type = x < .5 ? 'star' : x < .75 ? 'skull' : 'card'; }
  for (const [area, names, prices] of SHOPS) {
    const cand = N.filter((n) => !n.type && n.area === area && !n.j).sort(() => r() - .5);
    names.forEach((nm, i) => { const n = cand[i]; if (n) { n.type = 'shop'; n.name = nm; n.price = prices[i]; n.owner = -1; } });
  }
  const free = () => N.filter((n) => !n.type);
  const spread = (type, name, cnt, gap) => { let c = 0; for (const n of free().sort(() => r() - .5)) { if (c >= cnt) break; if (N.some((m) => m.type === type && Math.hypot(m.x - n.x, m.y - n.y) < gap)) continue; n.type = type; n.name = name; c++; } };
  spread('cshop', 'なんでも屋', 5, 320); spread('warp', 'マンホール', 6, 380);
  for (const n of free()) { const x = r(); n.type = x < .29 ? 'blue' : x < .51 ? 'red' : x < .8 ? 'event' : 'card'; }
})();
const STN = Object.keys(STATIONS).map((k) => JID[k]); // 新宿側の駅(原宿駅は含めない)
const WARPS = N.filter((n) => n.type === 'warp').map((n) => n.id);
let DIST = [];
function bfs(from) { const d = new Array(N.length).fill(1e9); d[from] = 0; const q = [from]; while (q.length) { const a = q.shift(); for (const b of N[a].adj) if (d[b] > d[a] + 1) { d[b] = d[a] + 1; q.push(b); } } return d; }
function computeDist() { DIST = N.map((n) => bfs(n.id)); }
computeDist();

// =====================================================================
//  音
// =====================================================================
let AC = null, master = null, bgmGain = null, bgmOn = store.get('bgm', true), bgmTimer = 0, nextT = 0, stepI = 0, noiseB = null, tempo = 112;
function initAudio() {
  if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
  try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
  master = AC.createGain(); master.gain.value = 0.8; master.connect(AC.destination);
  bgmGain = AC.createGain(); bgmGain.gain.value = bgmOn ? 0.2 : 0; bgmGain.connect(master);
  noiseB = AC.createBuffer(1, AC.sampleRate, AC.sampleRate); const d = noiseB.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  nextT = AC.currentTime + 0.1;
  bgmTimer = setInterval(() => { const st = 60 / tempo / 4; while (nextT < AC.currentTime + 0.15) { schedule(stepI, nextT, st); nextT += st; stepI++; } }, 40);
}
const CHORDS = [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [48, 52, 55, 59]];
const BASS = [41, 40, 38, 36];
const MEL = [72, 74, 76, 79, 76, 74, 72, 69, 71, 72, 74, 71, 69, 67, 69, 72];
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
function schedule(i, t, st) {
  const s = i % 16, bar = Math.floor(i / 16) % 4, out = bgmGain;
  if (s % 4 === 0) { const o = AC.createOscillator(), g = AC.createGain(); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.14); g.gain.setValueAtTime(0.8, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.2); o.connect(g).connect(out); o.start(t); o.stop(t + 0.22); }
  if (s % 4 === 2) noiseHit(t, 7000, 0.04, 0.22, out);
  if (s === 4 || s === 12) noiseHit(t, 1500, 0.1, 0.3, out, 'bandpass');
  if ([0, 3, 6, 10, 14].includes(s)) sq(mtof(BASS[bar] + (s === 10 ? 12 : 0)), t, st * 1.7, 0.16, 'square', out, 600);
  if (s === 0 || s === 8) CHORDS[bar].forEach((m) => sq(mtof(m + 12), t, st * 7, 0.035, 'triangle', out));
  if (s % 2 === 0 && Math.random() < .55) sq(mtof(MEL[(i >> 1) % 16] + (bar === 3 ? -2 : 0)), t, st * 1.6, 0.05, 'square', out, 3000);
}
function sq(f, t, d, v, type, out, lp) { const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d); if (lp) { const fl = AC.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = lp; o.connect(fl).connect(g); } else o.connect(g); g.connect(out); o.start(t); o.stop(t + d + 0.02); }
function noiseHit(t, freq, dur, vol, out, type) { const n = AC.createBufferSource(); n.buffer = noiseB; const f = AC.createBiquadFilter(); f.type = type || 'highpass'; f.frequency.value = freq; const g = AC.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); n.connect(f).connect(g).connect(out); n.start(t); n.stop(t + dur + 0.02); }
function tone(f, d, type, v, when) { if (!AC) return; sq(f, AC.currentTime + (when || 0), d, v || 0.15, type || 'square', master); }
const sfx = {
  step: () => tone(700 + Math.random() * 80, 0.05, 'square', 0.06),
  good: () => { tone(784, .1, 'square', .1); tone(1047, .12, 'square', .1, .08); tone(1319, .16, 'square', .1, .16); },
  bad: () => { tone(330, .18, 'sawtooth', .1); tone(220, .26, 'sawtooth', .1, .12); },
  dice: () => tone(900 + Math.random() * 400, .03, 'square', .05),
  heart: () => { [1047, 1319, 1568, 2093, 2637].forEach((f, i) => tone(f, .2, 'square', .08, i * .06)); },
  fan: () => { [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, .25, 'square', .07, i * .08)); },
  coin: () => { tone(1568, .06, 'square', .07); tone(2093, .12, 'square', .07, .06); },
  tap: () => tone(800 + Math.random() * 300, .04, 'square', .05),
  warp: () => { for (let i = 0; i < 8; i++) tone(300 + i * 120, .08, 'square', .06, i * .04); },
  hit: () => { if (AC) noiseHit(AC.currentTime, 800, 0.15, 0.4, master, 'lowpass'); },
};
function setBgm(on) { bgmOn = on; store.set('bgm', on); if (bgmGain) bgmGain.gain.setTargetAtTime(on ? 0.2 : 0, AC.currentTime, 0.1); $('#bgmT').textContent = 'BGM:' + (on ? 'オン' : 'オフ'); $('#bBgm').style.opacity = on ? 1 : .45; }
setBgm(bgmOn);

// =====================================================================
//  タイトル(プレイヤー設定)
// =====================================================================
const cfg = Object.assign({ need: '3', speed: '1' }, store.get('cfg', {}));
const SLOTS = store.get('slots', [
  { who: 'me', name: '', look: 'hoso' }, { who: 'cpu', name: 'タクミ', look: 'gachi' }, { who: 'cpu', name: 'ルル', look: 'drag' }, { who: 'cpu', name: 'ユウ', look: 'mae' },
]);
function renderSlots() {
  $('#slots').innerHTML = SLOTS.map((s, i) => `<div class="slot" data-i="${i}">
    <canvas class="pv" width="26" height="40"></canvas>
    <div class="r1"><button class="who ${s.who}" data-a="who">${s.who === 'me' ? 'あなた' : s.who === 'cpu' ? 'CPU' : 'なし'}</button><input maxlength="6" placeholder="${s.who === 'cpu' ? 'CPUの名前' : 'プレイヤー' + (i + 1)}" value="${esc(s.name)}" ${s.who === 'off' ? 'disabled' : ''}></div>
    <div class="looks">${PLAYER_LOOKS.map((k) => `<button data-a="look" data-v="${k}" aria-pressed="${s.look === k}" ${s.who === 'off' ? 'disabled' : ''}>${LOOKS[k].n}</button>`).join('')}</div>
  </div>`).join('');
  document.querySelectorAll('.slot').forEach((el) => {
    const i = +el.dataset.i, s = SLOTS[i];
    const pc = el.querySelector('canvas').getContext('2d');
    pc.fillStyle = s.who === 'off' ? '#14183a' : PCOL[i]; pc.globalAlpha = .35; pc.fillRect(0, 30, 26, 10); pc.globalAlpha = 1;
    if (s.who !== 'off') pc.drawImage(personCanvas(s.look, 'stand'), 0, 0);
    el.querySelector('input').addEventListener('input', (e) => { s.name = e.target.value; store.set('slots', SLOTS); });
    el.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => {
      if (b.dataset.a === 'who') { s.who = s.who === 'me' ? 'cpu' : s.who === 'cpu' ? 'off' : 'me'; if (s.who === 'cpu' && !s.name) s.name = CPU_NAMES[i]; }
      else s.look = b.dataset.v;
      store.set('slots', SLOTS); renderSlots();
    }));
  });
}
renderSlots();
document.querySelectorAll('.seg').forEach((seg) => {
  const k = seg.dataset.k;
  const sync = () => seg.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === cfg[k])));
  seg.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; cfg[k] = b.dataset.v; store.set('cfg', cfg); sync(); });
  sync();
});
(function hero() { const c = $('#hero').getContext('2d'); c.fillStyle = 'rgba(0,0,0,0)'; ['gachi', 'drag', 'hoso', 'kuma'].forEach((k, i) => c.drawImage(personCanvas(k, i % 2 ? 'jump' : 'flex'), 2 + i * 24, 6)); c.drawImage(heartCanvas(), 40, 0); })();
if (/\/games\//.test(location.pathname)) $('#yk-back').style.display = 'block'; else $('#ruleLink').style.display = 'none';
$('#bgmT').addEventListener('click', () => { initAudio(); setBgm(!bgmOn); });

// =====================================================================
//  3Dの準備
// =====================================================================
let renderer, scene, camera, W3 = null, PIXF = 2, VW = 0, VH = 0;
const actors = { players: [], hearts: [], aunt: null, arrows: [], drags: [], bursts: [] };
const texCache = {};
const ptex = (look, pose) => { const k = look + pose; return texCache[k] || (texCache[k] = tex(personCanvas(look, pose))); };
let sparkTex = null;
function init3D() {
  if (renderer) return;
  renderer = new THREE.WebGLRenderer({ canvas: $('#cv'), antialias: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1);
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(40, 1, 0.3, 1500);
  W3 = buildWorld(scene, { nodes: N, roads: ROADLIST, parkRoads: PARKLIST });
  // ショーステージのドラァグクイーン
  for (const k of DRAGS) { const n = N[JID[k]]; const s = sprite(ptex('neon', 'stand'), 1.6); s.position.set(n.wx + 1.2, 0.1, n.wz - .6); scene.add(s); actors.drags.push(s); }
  sparkTex = ['#fff6a0', '#ff9ad8', '#9af0ff', '#ffffff'].map((c) => tex(sparkleCanvas(c)));
  // 分かれ道の矢印
  const arrG = new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(.7, 0), new THREE.Vector2(-.4, -.55), new THREE.Vector2(-.4, .55)]));
  for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(arrG, new THREE.MeshBasicMaterial({ color: '#ffe14a', side: THREE.DoubleSide, depthTest: false })); m.rotation.x = -Math.PI / 2; m.renderOrder = 5; m.visible = false; scene.add(m); actors.arrows.push(m); }
  resize3D();
}
function sprite(t, h) { const m = new THREE.SpriteMaterial({ map: t, alphaTest: .5 }); const s = new THREE.Sprite(m); const a = t.image.width / t.image.height; s.scale.set(h * a, h, 1); s.center.set(.5, .03); return s; }
function resize3D() {
  const r = $('#view').getBoundingClientRect(); VW = r.width; VH = r.height;
  PIXF = Math.max(1.5, Math.min(VW, VH) / 260);
  renderer.setSize(Math.ceil(VW / PIXF), Math.ceil(VH / PIXF), false);
  camera.aspect = VW / VH; camera.updateProjectionMatrix();
  placeTop();
}
function placeTop() { const r = $('#view').getBoundingClientRect(), pb = $('#pbar').getBoundingClientRect(); const top = pb.bottom - r.top + 6; $('#info').style.top = top + 'px'; $('#vtop').style.top = top + 'px'; }
window.addEventListener('resize', () => { if (renderer && $('#game').classList.contains('on')) resize3D(); });

// ---- 着地したマスがはじけるように光る ----
function burstAt(id, col) {
  const n = N[id]; if (!n || !scene) return;
  const g = new THREE.Group(); g.position.set(n.wx, .26, n.wz);
  const ring = new THREE.Mesh(new THREE.RingGeometry(.85, 1.05, 24), new THREE.MeshBasicMaterial({ color: col || '#fff6a0', transparent: true, side: THREE.DoubleSide, depthWrite: false })); ring.rotation.x = -Math.PI / 2; g.add(ring);
  const sparks = [];
  for (let i = 0; i < 16; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: sparkTex[i % sparkTex.length], transparent: true, depthWrite: false })); s.scale.setScalar(.55);
    const a = i / 16 * Math.PI * 2 + Math.random() * .3; s.position.set(Math.cos(a) * .95, .05, Math.sin(a) * .95);
    s.userData = { vx: Math.cos(a) * (2.2 + Math.random() * 1.6), vz: Math.sin(a) * (2.2 + Math.random() * 1.6), vy: 2.5 + Math.random() * 2.5 };
    g.add(s); sparks.push(s);
  }
  scene.add(g); actors.bursts.push({ g, ring, sparks, t: 0, id });
}
function updateBursts(dt) {
  for (let i = actors.bursts.length - 1; i >= 0; i--) {
    const b = actors.bursts[i]; b.t += dt;
    const k = b.t / .9;
    b.ring.scale.setScalar(1 + k * 1.8); b.ring.material.opacity = Math.max(0, 1 - k);
    for (const s of b.sparks) { const u = s.userData; u.vy -= 9 * dt; s.position.x += u.vx * dt; s.position.z += u.vz * dt; s.position.y = Math.max(.05, s.position.y + u.vy * dt); s.material.opacity = Math.max(0, 1 - k); }
    const m = W3.sq[b.id]; if (m) { const bounce = b.t < .5 ? 1 + Math.sin(b.t / .5 * Math.PI) * .35 : 1; m.scale.set(bounce, 1 + (bounce - 1) * 2, bounce); }
    if (k >= 1) { scene.remove(b.g); b.g.traverse((o) => { if (o.material) o.material.dispose(); if (o.geometry && o.geometry.type === 'RingGeometry') o.geometry.dispose(); }); actors.bursts.splice(i, 1); }
  }
}
const highlight = (id, col) => burstAt(id, col);

// ---- カメラ ----
// level 0:いまの人を追う / 1:引き / 2:全体(1と2は見回しモード:2本指でずらせる)
const cam = { x: 46, z: 30, yaw: 0, pitch: .78, dist: 17, tx: 46, tz: 30, tyaw: 0, tpitch: .78, tdist: 17, level: 0, zoom: 1, follow: true, cut: null };
const BASE = [17, 48, 0];
function overviewFit() {
  const un = G && G.unlocked;
  const x0 = -10, x1 = 1830, y0 = -10, y1 = un ? 2260 : 1330;
  cam.tx = (x0 + x1) / 2 * S; cam.tz = (y0 + y1) / 2 * S; cam.tyaw = 0; cam.tpitch = 1.22;
  const vf = THREE.MathUtils.degToRad(camera.fov), hf = 2 * Math.atan(Math.tan(vf / 2) * camera.aspect);
  const w = (x1 - x0) * S, h = (y1 - y0) * S;
  return Math.min(900, Math.max(w / 2 / Math.tan(hf / 2), h * Math.sin(1.22) / 2 / Math.tan(vf / 2)) * 1.02);
}
function setLevel(l) {
  cam.level = l; cam.zoom = 1;
  $('#bZoom').classList.toggle('on', l > 0);
  if (l === 0) { cam.follow = true; cam.tpitch = Math.min(cam.tpitch, 1.1); if (cam.tpitch > .95) cam.tpitch = .78; }
  if (l === 1) { cam.follow = false; cam.tpitch = 1.0; }
  if (l === 2) { cam.follow = false; BASE[2] = overviewFit(); }
  if (l === 1) { const p = G && G.players[G.cur]; if (p) { cam.tx = p.ax; cam.tz = p.az; } }
}
function updateCam(dt) {
  if (cam.cut) { cutFrame(); return; }
  const p = G && (G.focus || G.players[G.cur]);
  if (cam.level === 0 && cam.follow && p) { cam.tx = p.ax; cam.tz = p.az; }
  cam.tdist = BASE[cam.level] * cam.zoom * (cam.level ? 1 : .35 + .65 * Math.min(1, Math.max(0, (cam.tpitch - .12) / .6)));
  const k = 1 - Math.exp(-dt * 5);
  cam.x += (cam.tx - cam.x) * k; cam.z += (cam.tz - cam.z) * k; cam.dist += (cam.tdist - cam.dist) * k; cam.pitch += (cam.tpitch - cam.pitch) * k;
  cam.yaw += (cam.tyaw - cam.yaw) * k;
  const cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
  // 低い角度では目線の高さに近づけて前を見る
  const low = Math.max(0, (.55 - cam.pitch) / .43), eye = .9 + low * 1.4;
  camera.position.set(cam.x + Math.sin(cam.yaw) * cam.dist * cp, Math.max(.7, cam.dist * sp + low * 1.2), cam.z + Math.cos(cam.yaw) * cam.dist * cp);
  camera.lookAt(cam.x - Math.sin(cam.yaw) * low * 4, eye, cam.z - Math.cos(cam.yaw) * low * 4);
  scene.fog.near = cam.dist * .9 + 40; scene.fog.far = cam.dist * 2.6 + 130;
}
function project(x, y, z) { const v = new THREE.Vector3(x, y, z).project(camera); return { x: (v.x + 1) / 2 * VW, y: (1 - v.y) / 2 * VH, ok: v.z < 1 && v.z > -1 }; }

// ---- 操作:1本指=回す/上下、2本指=つまんで寄る・引く(見回しモードはずらす)、タップ=マスの内容 ----
const ptrs = new Map(); let drag = null;
const panBy = (dx, dy) => { const s = cam.dist * .0022 * (50 / Math.max(30, VH / 10)); const c = Math.cos(cam.yaw), si = Math.sin(cam.yaw); cam.tx -= (dx * c + dy * si) * s; cam.tz -= (-dx * si + dy * c) * s; };
$('#view').addEventListener('contextmenu', (e) => e.preventDefault());
$('#view').addEventListener('pointerdown', (e) => {
  if (e.target.closest('button,.ar,#sqinfo')) return;
  if (cam.cut) return;
  initAudio(); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  hideSqInfo();
  if (ptrs.size === 1) drag = { x: e.clientX, y: e.clientY, yaw: cam.tyaw, pitch: cam.tpitch, moved: false, t0: performance.now(), pan: (e.button === 2 || e.shiftKey) && cam.level > 0, lx: e.clientX, ly: e.clientY };
  if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; drag = { pinch: Math.hypot(a.x - b.x, a.y - b.y), zoom: cam.zoom, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, moved: true }; }
});
window.addEventListener('pointermove', (e) => {
  if (!ptrs.has(e.pointerId)) return; ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (!drag) return;
  if (drag.pinch && ptrs.size === 2) {
    const [a, b] = [...ptrs.values()];
    cam.zoom = Math.max(cam.level ? .25 : .35, Math.min(cam.level ? 2.2 : 2.6, drag.zoom * drag.pinch / Math.max(20, Math.hypot(a.x - b.x, a.y - b.y))));
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    if (cam.level > 0) panBy(mx - drag.mx, my - drag.my);
    drag.mx = mx; drag.my = my; return;
  }
  if (ptrs.size !== 1) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  if (Math.hypot(dx, dy) > 7) { drag.moved = true; }
  if (!drag.moved) return;
  if (drag.pan) { panBy(e.clientX - drag.lx, e.clientY - drag.ly); drag.lx = e.clientX; drag.ly = e.clientY; return; }
  cam.tyaw = drag.yaw - dx * 0.008; cam.tpitch = Math.max(.12, Math.min(1.45, drag.pitch + dy * 0.004));
});
const endPtr = (e) => {
  if (!ptrs.has(e.pointerId)) return;
  const d = drag; ptrs.delete(e.pointerId);
  if (d && !d.moved && !d.pinch && !ptrs.size && e.type === 'pointerup' && performance.now() - d.t0 < 450) tapAt(e.clientX, e.clientY);
  if (!ptrs.size) drag = null; else if (ptrs.size === 1 && drag && drag.pinch) drag = null;
};
window.addEventListener('pointerup', endPtr); window.addEventListener('pointercancel', endPtr);
$('#view').addEventListener('wheel', (e) => { if (cam.cut) return; cam.zoom = Math.max(.3, Math.min(2.4, cam.zoom * (e.deltaY > 0 ? 1.1 : .9))); }, { passive: true });
$('#bZoom').addEventListener('click', () => { if (cam.cut) return; setLevel((cam.level + 1) % 3); });
$('#bMe').addEventListener('click', () => { if (cam.cut) return; cam.tyaw = 0; cam.tpitch = .78; setLevel(0); });
$('#bBgm').addEventListener('click', () => { initAudio(); setBgm(!bgmOn); });
$('#bMenu').addEventListener('click', async () => {
  const v = await modal({ title: 'メニュー', img: '⚙️', text: `いまは${G.round}ターン目。ハートを${G.need}個集めると、新宿駅から原宿駅行きの電車に乗れるようになります。\n\n・1本指で回す/上下(下げると目線の高さ)\n・2本指でつまむと寄る・引く\n・🔍で引き→全体。見回し中は2本指でずらせる\n・マスをタップすると内容が見られる\n・📍でいまの人にもどる`, btns: [{ t: 'ゲームにもどる', v: 0, pri: 1 }, { t: 'タイトルへもどる', s: 'いまのゲームはおしまい', v: 1 }] });
  if (v === 1) location.reload();
});

// ---- マスのタップ ----
const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -.2);
const SQ_INFO = {
  blue: ['青マス', 'お金がもらえる。'], red: ['赤マス', 'お金が減ったり、戻されたり。'], event: ['!マス', 'ゲイあるあるの出来事が起きる。良いことも悪いことも。'],
  card: ['カードマス', 'カードを1枚もらえる。'], cshop: ['なんでも屋', 'カードを1枚買える。'], warp: ['マンホール', '地下道を通って、別のマンホールへワープ。'],
  drag: ['ショーステージ', 'マダム・ネオンのショー。ルーレットで何かが起きる。'], star: ['星マス', '大きく良いことが起きる(代々木公園だけ)。'], skull: ['ドクロマス', '大きく悪いことが起きる(代々木公園だけ)。'],
  goal: ['メインステージ', 'レインボーマインドのメインステージ。ハートをそろえて一番乗りしたら優勝!'],
};
function sqText(n) {
  if (n.type === 'shop') return [n.name, `${n.area}のお店・${yen(n.price)}`, n.owner >= 0 ? `オーナー:${G.players[n.owner].name}。ほかの人が止まるとチャージ${yen(Math.round(n.price * .3 / 100) * 100)}。` : '空き店舗。止まると買える。'];
  if (n.type === 'station') {
    if (n.id === HJ) return ['原宿駅', '駅マス', '代々木公園の入口。新宿駅(西口・東口・南口)へもどる電車に乗れる。'];
    if (SJ3.includes(n.id)) return [n.name, '駅マス・運賃¥1,000', `ほかの駅へ電車でワープ。ハートを${G.need}個持っていれば、原宿駅行き(代々木公園)に乗れる。` + (G.unlocked ? '' : '(まだ準備中)')];
    return [n.name, '駅マス・運賃¥1,000', '電車に乗って、ほかの駅へワープできる。'];
  }
  const d = SQ_INFO[n.type] || ['マス', '']; return [d[0], n.area, d[1]];
}
function tapAt(cx, cy) {
  if (!G || cam.cut) return;
  const r = $('#view').getBoundingClientRect();
  ray.setFromCamera(new THREE.Vector2((cx - r.left) / r.width * 2 - 1, -((cy - r.top) / r.height) * 2 + 1), camera);
  const hit = new THREE.Vector3(); if (!ray.ray.intersectPlane(plane, hit)) return;
  let best = null, bd = 1.5 * Math.max(1, cam.dist / 30);
  for (const n of N) { if (n.park && !G.unlocked) continue; const d = Math.hypot(n.wx - hit.x, n.wz - hit.z); if (d < bd) { bd = d; best = n; } }
  if (best) showSqInfo(best, cx - r.left, cy - r.top);
}
function showSqInfo(n, x, y) {
  const [t, sub, d] = sqText(n);
  const extra = [];
  if (G.hearts.includes(n.id)) extra.push('💖 レインボーハートが落ちている!');
  const tp = G.traps.find((t) => t.node === n.id); if (tp) extra.push(`🍾 ${G.players[tp.owner].name}がシャンパンをこぼしてある(通るとすべる)`);
  const here = G.players.filter((q) => q.node === n.id); if (here.length) extra.push('👤 ' + here.map((q) => q.name).join('・') + 'がいる');
  const el = $('#sqinfo');
  el.innerHTML = `<div class="sqh"><canvas width="16" height="16"></canvas><div><b>${esc(t)}</b><small>${esc(sub)}</small></div></div><p>${esc(d)}</p>${extra.map((e) => `<p class="ex">${esc(e)}</p>`).join('')}`;
  el.querySelector('canvas').getContext('2d').drawImage(squareCanvas(n.type), 0, 0, 16, 16);
  el.style.display = 'block';
  const w = el.offsetWidth, h = el.offsetHeight;
  el.style.left = Math.max(6, Math.min(VW - w - 6, x - w / 2)) + 'px'; el.style.top = Math.max(6, Math.min(VH - h - 6, y - h - 18)) + 'px';
  sfx.tap(); burstAt(n.id, '#ffffff');
  clearTimeout(showSqInfo.t); showSqInfo.t = setTimeout(hideSqInfo, 4500);
}
function hideSqInfo() { const el = $('#sqinfo'); if (el) el.style.display = 'none'; }

// ---- ムービー(上下に黒帯、スキップできる) ----
const V3 = (a) => new THREE.Vector3(a[0], a[1], a[2]);
const INTRO = [
  { from: [8, 34, 58], to: [26, 30, 56], look: [20, 8, 24], look2: [22, 10, 24], ms: 3400, cap: '西新宿 — 都庁と高層ビルの街' },
  { from: [49, 2.6, 37], to: [48.5, 2.8, 26], look: [43, 1.6, 31], look2: [43, 1.6, 28], ms: 3000, cap: '新宿駅 — ここからすべてが始まる' },
  { from: [46.25, 3, 31], to: [46.25, 3.2, 24.5], look: [46.25, 3, 14], look2: [46.25, 3.4, 12], ms: 3000, cap: '歌舞伎町 — 眠らない街' },
  { from: [59, 2.2, 43], to: [66, 2.4, 43], look: [63, 1.4, 34], look2: [68, 1.6, 34], ms: 3200, cap: '新宿二丁目 — 虹色の夜が待っている' },
  { from: [58, 9, 67], to: [80, 9, 67], look: [70, 0, 55], look2: [76, 0, 55], ms: 3000, cap: '新宿御苑 — 都会のオアシス' },
  { from: [46, 55, 95], to: [46, 90, 80], look: [46, 0, 33], look2: [46, 0, 30], ms: 3400, cap: 'レインボーハートを集めて、代々木公園のレインボーマインドへ!' },
];
const PARKCUT = [
  { from: [47, 3.2, 81], to: [42, 3, 80.3], look: [34, 2.4, 80], look2: [33, 2.2, 80], ms: 3000, cap: '代々木公園 — レインボーマインド開催中!' },
  { from: [29, 8, 94], to: [25, 6.5, 92], look: [16.5, 1, 83], look2: [16, 1, 82], ms: 3000, cap: '公園の中は虹色の人でいっぱい' },
  { from: [21, 7, 91], to: [21, 5, 97.5], look: [21, 2.4, 111], look2: [21, 3.4, 111], ms: 3400, cap: 'メインステージ — ここがゴール!' },
];
function playCut(shots) {
  return new Promise((res) => {
    const el = $('#cut'); el.classList.add('on'); $('#game').classList.add('cutting'); $('#cutcap').textContent = '';
    hideSqInfo(); $('#labels').innerHTML = '';
    let skip = false;
    const sk = $('#cutskip'); sk.onclick = () => { skip = true; };
    cam.cut = { shots, i: 0, t0: performance.now(), done: () => { cam.cut = null; el.classList.remove('on'); $('#game').classList.remove('cutting'); res(); }, skip: () => skip };
    $('#cutcap').textContent = shots[0].cap; $('#cutcap').classList.remove('show'); void $('#cutcap').offsetWidth; $('#cutcap').classList.add('show');
  });
}
function cutFrame() {
  const c = cam.cut; const sh = c.shots[c.i]; const now = performance.now();
  let k = Math.min(1, (now - c.t0) / sh.ms); const e = k * k * (3 - 2 * k);
  camera.position.copy(V3(sh.from).lerp(V3(sh.to), e)); camera.lookAt(V3(sh.look).lerp(V3(sh.look2 || sh.look), e));
  scene.fog.near = 60; scene.fog.far = 220;
  if (c.skip()) { const p = G && G.players[G.cur]; if (p) { cam.x = cam.tx = p.ax; cam.z = cam.tz = p.az; } c.done(); return; }
  if (k >= 1) {
    c.i++;
    if (c.i >= c.shots.length) { c.done(); return; }
    c.t0 = now; const cap = $('#cutcap'); cap.textContent = c.shots[c.i].cap; cap.classList.remove('show'); void cap.offsetWidth; cap.classList.add('show');
  }
}

// ---- ラベル(地名・分かれ道) ----
const AREA_LABELS = [['西新宿', 470, 300], ['歌舞伎町', 990, 150], ['新大久保', 640, 40], ['東新宿', 1460, 200], ['新宿三丁目', 1010, 470], ['新宿二丁目', 1400, 650], ['新宿御苑', 1560, 1000], ['中央公園', 165, 520], ['代々木', 640, 1260], ['新宿駅', 770, 640], ['都庁', 400, 470], ['代々木公園', 400, 1760], ['原宿', 900, 1500]];
function updateLabels() {
  const L = $('#labels'); let h = '';
  if (cam.cut) { L.innerHTML = ''; return; }
  if (cam.level >= 1) for (const [t, x, y] of AREA_LABELS) { if ((t === '代々木公園' || t === '原宿') && !G.unlocked && cam.level < 2) continue; const p = project(x * S, 3, y * S); if (p.ok) h += `<span class="big" style="left:${p.x}px;top:${p.y}px">${t === '代々木公園' && !G.unlocked ? '代々木公園(準備中)' : t}</span>`; }
  else for (const n of N) if ((n.type === 'station' || n.type === 'shop' || n.type === 'drag' || n.type === 'goal') && Math.hypot(n.wx - cam.x, n.wz - cam.z) < 13 * Math.max(1, cam.zoom) && (!n.park || G.unlocked)) { const p = project(n.wx, 0, n.wz); if (p.ok) h += `<span style="left:${p.x}px;top:${p.y + 18}px;font-size:11px">${esc(n.type === 'drag' ? 'ショーステージ' : n.type === 'shop' ? n.name + (n.owner >= 0 ? '(' + G.players[n.owner].name + ')' : '') : n.name)}</span>`; }
  if (G.choice) G.choice.opts.forEach((o, i) => { const a = actors.arrows[i]; const p = project(a.position.x, .4, a.position.z); h += `<span class="ar" data-to="${o.to}" style="left:${p.x}px;top:${p.y}px">${esc(o.label)}</span>`; });
  L.innerHTML = h;
  L.querySelectorAll('.ar').forEach((el) => el.addEventListener('pointerdown', (e) => { e.stopPropagation(); if (G.choice) G.choice.done(+el.dataset.to); }));
}

// =====================================================================
//  ゲームの状態
// =====================================================================
let G = null;
const cpuSpeed = () => (cfg.speed === '2' ? 0.45 : 1);
function cpuWait() { const p = G && G.players[G.cur]; return p && p.cpu ? cpuSpeed() : 1; }
async function startGame() {
  const ps = [];
  SLOTS.forEach((s, i) => { if (s.who !== 'off') ps.push({ slot: i, name: (s.name || '').trim() || (s.who === 'cpu' ? CPU_NAMES[i] : 'プレイヤー' + (i + 1)), look: s.look, color: PCOL[i], cpu: s.who === 'cpu' }); });
  if (ps.length < 2) { $('#err').textContent = '2人以上(CPUふくむ)で遊んでね'; return; }
  initAudio();
  $('#loading').classList.add('on'); await wait(50);
  $('#setup').classList.remove('on'); $('#game').classList.add('on'); $('#yk-back').style.display = 'none';
  init3D();
  const start = JID.S_E;
  shuffle(ps).forEach((p, i) => Object.assign(p, { i, node: start, prev: -1, trail: [start], money: 30000, hearts: 0, cards: [], skip: 0, ex: 0, ax: N[start].wx, az: N[start].wz, ay: 0, moving: false, left: 0 }));
  G = { traps: [], focus: null, players: ps, cur: 0, round: 1, need: +cfg.need, hearts: [], unlocked: false, aunt: -1, over: false, winner: null, choice: null };
  for (const p of ps) {
    const s = sprite(ptex(p.look, 'stand'), 2.3); scene.add(s);
    const sh = new THREE.Mesh(new THREE.CircleGeometry(.5, 10), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: .35, depthWrite: false })); sh.rotation.x = -Math.PI / 2; scene.add(sh);
    const ring = new THREE.Mesh(new THREE.RingGeometry(.55, .75, 14), new THREE.MeshBasicMaterial({ color: p.color, side: THREE.DoubleSide, depthWrite: false })); ring.rotation.x = -Math.PI / 2; scene.add(ring);
    actors.players[p.i] = { s, sh, ring };
  }
  const mk = document.createElement('canvas'); mk.width = 7; mk.height = 6; const mc = mk.getContext('2d'); mc.fillStyle = '#fff'; [[0, 0, 7, 2], [1, 2, 5, 2], [2, 4, 3, 1], [3, 5, 1, 1]].forEach((r) => mc.fillRect(...r));
  actors.marker = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex(mk), depthTest: false, color: '#ffffff' })); actors.marker.scale.set(.6, .5, 1); actors.marker.renderOrder = 9; scene.add(actors.marker);
  actors.aunt = sprite(ptex('aunt', 'stand'), 2); actors.aunt.visible = false; scene.add(actors.aunt);
  for (let k = 0; k < 2; k++) dropHeart();
  cam.x = cam.tx = N[start].wx; cam.z = cam.tz = N[start].wz; setLevel(0);
  resize3D(); renderBar();
  $('#loading').classList.remove('on');
  await playCut(INTRO);
  run();
}
const heartTex = [null, null];
function heartActor(id) {
  heartTex[0] = heartTex[0] || tex(heartCanvas(false)); heartTex[1] = heartTex[1] || tex(heartCanvas(true));
  const g = new THREE.Group();
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex[0], alphaTest: .5 })); s.scale.set(1.5, 1.4, 1); s.position.y = 2; g.add(s);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(.35, .35, 60, 8, 1, true), new THREE.MeshBasicMaterial({ color: '#ff9ad8', transparent: true, opacity: .32, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); beam.position.y = 30; g.add(beam);
  g.position.set(N[id].wx, 0, N[id].wz); scene.add(g); g.userData = { s, id, t: Math.random() * 6 };
  return g;
}
function dropHeart(near) {
  const occ = new Set(G.players.map((p) => p.node).concat(G.hearts));
  const cand = N.filter((n) => ['blue', 'red', 'event', 'card'].includes(n.type) && !n.park && !occ.has(n.id));
  let pool;
  if (near != null) pool = cand.filter((n) => DIST[near][n.id] >= 2 && DIST[near][n.id] <= 6);
  else pool = cand.filter((n) => { const m = Math.min(...G.players.map((p) => DIST[p.node][n.id])); return m >= 5 && m <= 16; });
  if (!pool.length) pool = cand;
  const n = pick(pool); G.hearts.push(n.id); actors.hearts.push(heartActor(n.id));
  return n.id;
}
function takeHeart(id) { const i = G.hearts.indexOf(id); G.hearts.splice(i, 1); const a = actors.hearts.find((h) => h.userData.id === id); if (a) { scene.remove(a); actors.hearts.splice(actors.hearts.indexOf(a), 1); } }

// =====================================================================
//  画面の部品
// =====================================================================
const hc = heartCanvas();
function renderBar() {
  $('#pbar').style.gridTemplateColumns = `repeat(${G.players.length},minmax(0,1fr))`;
  $('#pbar').innerHTML = G.players.map((p) => `<div class="pc ${p.i === G.cur ? 'cur' : ''}" style="--c:${p.color}">
    ${G.aunt === p.i ? '<span class="aunt">👵</span>' : ''}
    <div class="nm"><i></i>${esc(p.name)}${p.cpu ? '<span class="cpu">CPU</span>' : ''}</div>
    <div class="st"><span class="ht" data-h="1"></span><b>${p.hearts}</b>/${G.need}</div>
    <div class="st"><b>${yen(p.money)}</b>🃏${p.cards.length}${p.skip ? '💤' : ''}${p.ex ? '💔' : ''}${p.drunk ? '🥴' : ''}</div></div>`).join('');
  $('#pbar').querySelectorAll('[data-h]').forEach((el) => { const c = document.createElement('canvas'); c.width = 15; c.height = 14; c.getContext('2d').drawImage(hc, 0, 0); el.appendChild(c); });
  const p = G.players[G.cur], n = N[p.node];
  placeTop();
  $('#info').innerHTML = `<b>${G.round}ターン目</b>${G.unlocked ? ' 🌈レインボーマインド開催中' : ''}<br>📍${esc(n.area)}${n.name ? '・' + esc(n.name) : ''}`;
}
function setMsg(t, sub) { $('#msg').innerHTML = esc(t) + (sub ? `<small>${esc(sub)}</small>` : ''); }
function setActs(btns) {
  const a = $('#acts');
  if (!btns || !btns.length) { a.innerHTML = ''; return new Promise(() => {}); }
  return new Promise((res) => {
    a.innerHTML = btns.map((b, i) => `<button class="ab ${b.cls || ''}" data-i="${i}" ${b.dis ? 'disabled' : ''}>${esc(b.t)}${b.s ? `<small>${esc(b.s)}</small>` : ''}</button>`).join('');
    a.querySelectorAll('button').forEach((el) => el.addEventListener('click', () => { initAudio(); sfx.tap(); a.innerHTML = ''; res(btns[+el.dataset.i].v); }));
  });
}
function toast(t) { const el = $('#toast'); el.textContent = t; el.style.display = 'block'; clearTimeout(toast.t); toast.t = setTimeout(() => { el.style.display = 'none'; }, 1800); }
async function banner(t, sub, col) { const b = $('#banner'); b.style.setProperty('--c', col || '#ff4fa3'); b.querySelector('b').textContent = t; b.querySelector('span').textContent = sub || ''; b.querySelector('span').style.display = sub ? '' : 'none'; b.classList.remove('show'); void b.offsetWidth; b.classList.add('show'); await wait(1000 * cpuWait()); }
function modal(o) {
  return new Promise((res) => {
    const sh = $('#sheet');
    sh.innerHTML = `<div class="mh"><div class="mimg" id="mimg">${o.look ? '' : `<span>${o.img || '✨'}</span>`}</div><div class="mt">${o.sub ? `<small>${esc(o.sub)}</small>` : ''}${esc(o.title)}</div></div>
      ${o.html || ''}${o.text ? `<p class="mb">${esc(o.text)}</p>` : ''}${o.fx ? `<div class="mfx ${o.fxc || ''}">${esc(o.fx)}</div>` : ''}
      <div class="mbtns ${o.two ? 'two' : ''}">${(o.btns || [{ t: 'OK', v: 0, pri: 1 }]).map((b, i) => `<button data-i="${i}" class="${b.pri ? 'pri' : ''}" ${b.dis ? 'disabled' : ''}>${esc(b.t)}${b.s ? `<small>${esc(b.s)}</small>` : ''}</button>`).join('')}</div>
      ${o.cpu ? `<p class="cpuNote">${esc(o.cpuName || 'CPU')}が考え中…</p>` : ''}`;
    if (o.look) $('#mimg').appendChild(portrait(o.look, o.pose, o.bg));
    $('#modal').classList.add('on');
    const btns = o.btns || [{ t: 'OK', v: 0 }];
    let done = false;
    const fin = (v) => { if (done) return; done = true; $('#modal').classList.remove('on'); res(v); };
    sh.querySelectorAll('.mbtns button').forEach((el) => el.addEventListener('click', () => { if (o.cpu) return; initAudio(); sfx.tap(); fin(btns[+el.dataset.i].v); }));
    if (o.cpu) setTimeout(() => fin(o.cpuPick !== undefined ? o.cpuPick : btns[0].v), (o.cpuMs || 1500) * cpuSpeed());
    if (o.onShow) o.onShow(sh, fin);
  });
}
const NEON = { look: 'neon', pose: 'wink', bg: '#5a2a7a', sub: 'マダム・ネオン' };
const AUNT = { look: 'aunt', pose: 'stand', bg: '#3a2a4a' };
function fxText(fx) {
  const a = [];
  if (fx.money) a.push((fx.money > 0 ? '+' : '') + yen(fx.money));
  if (fx.mv > 0) a.push(fx.mv + 'マス進む'); if (fx.mv < 0) a.push(-fx.mv + 'マス戻る');
  if (fx.skip) a.push('1回休み'); if (fx.card) a.push('カード' + fx.card + '枚');
  if (fx.warp) a.push(fx.warp === 'station' ? '近くの駅へワープ' : N[JID[fx.warp]].name + 'へワープ');
  return a.join(' / ');
}

// =====================================================================
//  ゲームの流れ
// =====================================================================
async function run() {
  await wait(400);
  await modal(Object.assign({ title: '新宿へようこそ!', text: `私はショーステージの女王、マダム・ネオンよ♡\n新宿のどこかに「レインボーハート」が2つ現れるわ。誰かが取ると、また別の場所に現れる。\n誰かがハートを${G.need}個集めたら、代々木公園で「レインボーマインド」が始まるわ。ハート${G.need}個を持っている子は、新宿駅(西口・東口・南口)から原宿駅行きの電車に乗れる。メインステージに一番乗りした子が優勝よ!\n画面は指で回せるし、マスをタップすると中身が見られるわ。`, btns: [{ t: 'はじめる', v: 0, pri: 1 }], cpu: G.players.every((p) => p.cpu), cpuMs: 2500 }, NEON));
  while (!G.over) {
    const p = G.players[G.cur];
    renderBar();
    await turn(p);
    if (G.over) break;
    G.cur = (G.cur + 1) % G.players.length;
    if (G.cur === 0) { G.round++; renderBar(); await roundEnd(); }
  }
  await finish();
}
async function turn(p) {
  setLevel(0); cam.follow = true; cam.zoom = 1;
  setMsg(`${p.name}の番`);
  await banner(`${p.name}の番`, p.cpu ? 'CPU' : '', p.color);
  if (p.skip > 0) { p.skip--; renderBar(); await modal({ title: '1回休み', look: p.look, pose: 'sad', text: `${p.name}はお休み中…`, cpu: true, cpuMs: 1100 }); return; }
  if (G.aunt === p.i) { const stop = await auntAct(p); if (stop || G.over) return; }
  if (canRide(p) && SJ3.includes(p.node)) { if (await askRide(p)) return; }
  let rolls = 1, plus = 0, used = false;
  if (G.unlocked && p.hearts < G.need) plus += 2;
  while (true) {
    if (p.cpu) {
      const c = !used && cpuCard(p);
      if (c) { used = true; const r = await useCard(p, c.card, c.target); if (r === 'end') return; if (r && r.rolls) rolls = r.rolls; if (r && r.plus) plus += r.plus; continue; }
      break;
    }
    const usable = p.cards.filter((k) => !CARDS[k].auto);
    setMsg(`${p.name}の番`, used ? 'カードを使ったよ。サイコロをふろう' : plus ? `追い上げボーナス:出た目+${plus}` : 'マスをタップすると内容が見られる');
    const v = await setActs([{ t: rolls > 1 ? 'サイコロ(2回)' : 'サイコロ', s: plus ? `+${plus}` : '', cls: 'roll', v: 'roll' }, { t: `カード ${p.cards.length}`, s: used ? '使用ずみ' : '使う', cls: 'cardb', v: 'card', dis: used || !usable.length }]);
    if (v === 'roll') break;
    const k = await modal({ title: 'カードを使う', img: '🃏', text: '1ターンに1枚まで。', btns: usable.map((c) => ({ t: `${CARDS[c].ic} ${CARDS[c].n}`, s: CARDS[c].d, v: c })).concat([{ t: 'やめる', v: null }]) });
    if (k == null) continue;
    let target = null;
    if (CARDS[k].target) { target = await chooseTarget(p, k); if (target == null) continue; }
    used = true;
    const r = await useCard(p, k, target);
    if (r === 'end') return;
    if (r && r.rolls) rolls = r.rolls; if (r && r.plus) plus += r.plus;
  }
  let total = plus;
  for (let i = 0; i < rolls; i++) total += await diceBlock(p, p.ex > 0);
  if (p.ex > 0) { p.ex--; renderBar(); }
  // サイコロのあとは🔍で見回してから進める
  if (!p.cpu) {
    setMsg(`${total}マス進む`, '🔍で見回せる(引き→全体)');
    await setActs([{ t: `${total}マス進む`, cls: 'go', v: 'go' }]);
    setLevel(0);
  }
  setMsg(`${p.name}:${total}マス進む`);
  await move(p, total);
  if (p.drunk) { p.drunk = 0; renderBar(); }
  if (G.over) return;
  await land(p);
  if (G.over) return;
  await meet(p);
  renderBar();
}
// サイコロブロック(マリオパーティ風)
function diceBlock(p, exed) {
  return new Promise((res) => {
    const el = $('#dblock'); el.innerHTML = `<i class="spin ${exed ? 'ex' : ''}">?</i>`; el.classList.add('on');
    const max = exed ? 3 : 10; let v = 1, stopped = false;
    const iv = setInterval(() => { v = ri(1, max); el.firstChild.textContent = v; sfx.dice(); }, 60);
    const stop = async () => {
      if (stopped) return; stopped = true; clearInterval(iv); $('#acts').innerHTML = '';
      el.firstChild.classList.remove('spin'); el.firstChild.textContent = v; sfx.hit();
      const a = actors.players[p.i]; a.jump = 0.35;
      await wait(700 * cpuWait()); el.classList.remove('on'); res(v);
    };
    if (p.cpu) setTimeout(stop, 800 * cpuSpeed());
    else { setMsg('タイミングよく止めよう!'); setActs([{ t: 'ストップ!', cls: 'roll', v: 1 }]).then(stop); el.onclick = stop; }
  });
}

// ---- 移動 ----
function tween(p, to, ms) {
  return new Promise((res) => {
    const ax = p.ax, az = p.az, b = N[to], t0 = performance.now();
    p.moving = true;
    const f = () => { const k = Math.min(1, (performance.now() - t0) / ms); p.ax = ax + (b.wx - ax) * k; p.az = az + (b.wz - az) * k; p.ay = Math.sin(k * Math.PI) * .6; if (k < 1) requestAnimationFrame(f); else { p.ay = 0; p.moving = false; res(); } };
    f();
  });
}
const canRide = (p) => G.unlocked && p.hearts >= G.need;
function targetFor(p) {
  if (N[p.node].park) return canRide(p) || p.hearts >= G.need ? GOAL : HJ;
  if (canRide(p)) return SJ3.slice().sort((a, b) => DIST[p.node][a] - DIST[p.node][b])[0];
  let best = -1, bd = 1e9; for (const k of G.hearts) { const d = DIST[p.node][k]; if (d < bd) { bd = d; best = k; } }
  return best >= 0 ? best : p.node;
}
function branchLabel(from, to) {
  let prev = from, cur = to;
  for (let i = 0; i < 20 && !N[cur].j; i++) { const nx = N[cur].adj.filter((x) => x !== prev); if (nx.length !== 1) break; prev = cur; cur = nx[0]; }
  return N[cur].j ? N[cur].name : N[cur].area;
}
function moveOptions(p) {
  let opts = N[p.node].adj.filter((x) => x !== p.prev);
  if (!opts.length) opts = N[p.node].adj.slice();
  return opts;
}
async function chooseDir(p, opts) {
  const list = opts.map((to) => ({ to, label: branchLabel(p.node, to) }));
  if (p.drunk) { await wait(300); const to = pick(list).to; toast(`🍶 飲まされすぎて…${branchLabel(p.node, to)}方面へフラフラ`); return to; }
  if (p.cpu) {
    const tg = targetFor(p);
    let best = list[0].to, bd = 1e9; for (const o of list) { const d = DIST[o.to][tg] + Math.random() * .5; if (d < bd) { bd = d; best = o.to; } }
    await wait(250 * cpuSpeed()); return best;
  }
  setLevel(0); cam.follow = true;
  const n = N[p.node];
  list.forEach((o, i) => { const m = N[o.to], a = Math.atan2(m.wz - n.wz, m.wx - n.wx); const ar = actors.arrows[i]; ar.visible = true; ar.position.set(n.wx + Math.cos(a) * 1.7, .35, n.wz + Math.sin(a) * 1.7); ar.rotation.z = -a; });
  return new Promise((res) => {
    G.choice = { node: p.node, opts: list, done: (to) => { G.choice = null; actors.arrows.forEach((a) => { a.visible = false; }); $('#acts').innerHTML = ''; res(to); } };
    setMsg(`分かれ道!どっちへ行く?(あと${p.left}マス)`, '黄色い矢印か、下のボタンで選んでね');
    setActs(list.map((o) => ({ t: o.label + ' 方面', cls: 'dir', v: o.to }))).then((to) => { if (G.choice) G.choice.done(to); });
  });
}
async function move(p, steps) {
  p.left = steps;
  for (let s = 0; s < steps; s++) {
    if (p.node === GOAL) break;
    const opts = moveOptions(p);
    let to = opts[0];
    if (opts.length > 1) to = await chooseDir(p, opts);
    await stepTo(p, to);
    p.left = steps - s - 1;
    if (await passEvents(p, p.left === 0)) return;
  }
  p.left = 0;
}
async function stepTo(p, to) { p.prev = p.node; p.node = to; p.trail.push(to); if (p.trail.length > 40) p.trail.shift(); sfx.step(); await tween(p, to, 240 * (p.cpu ? Math.max(.6, cpuSpeed()) : 1)); }
async function moveBack(p, n) {
  for (let i = 0; i < n; i++) {
    let to;
    if (p.trail.length >= 2) { p.trail.pop(); to = p.trail[p.trail.length - 1]; } else to = pick(N[p.node].adj);
    p.prev = -1; p.node = to; sfx.step(); await tween(p, to, 200);
    if (await passEvents(p, false)) return;
  }
  p.prev = p.trail.length >= 2 ? p.trail[p.trail.length - 2] : -1;
}
async function moveFwd(p, n) { const save = p.left; await move(p, n); p.left = save; }
async function warpTo(p, id, how) {
  sfx.warp();
  const a = actors.players[p.i]; a.warp = 1;
  await wait(500);
  p.node = id; p.prev = -1; p.trail = [id]; p.ax = N[id].wx; p.az = N[id].wz;
  cam.x = cam.tx = p.ax; cam.z = cam.tz = p.az;
  await wait(450); a.warp = 0;
  highlight(id);
  if (how) toast(how);
  if (G.hearts.includes(id)) await passEvents(p, true);
  renderBar();
}
async function passEvents(p, last) {
  if (G.hearts.includes(p.node)) {
    takeHeart(p.node); p.hearts++; sfx.heart(); renderBar(); highlight(p.node); actors.players[p.i].jump = .5;
    await modal({ title: 'レインボーハートをゲット!', img: '💖', html: `<p class="mb" style="text-align:center"><canvas class="pxim" width="15" height="14" id="mh" style="width:90px;height:84px"></canvas></p>`, text: `${p.name}がレインボーハートを拾った!(${p.hearts}/${G.need}個)\n新しいハートが街のどこかに現れた。`, cpu: p.cpu, cpuMs: 1400, cpuName: p.name, onShow: () => { const c = $('#mh'); if (c) c.getContext('2d').drawImage(hc, 0, 0); } });
    dropHeart();
    if (p.hearts >= G.need && !G.unlocked) await unlock(p);
    if (G.aunt < 0 && G.round >= 2) await auntAppear();
  }
  const tr = G.traps.find((t) => t.node === p.node && t.owner !== p.i);
  if (tr) {
    removeTrap(tr);
    if (!hasOmamori(p)) {
      sfx.bad(); actors.players[p.i].jump = .4;
      await modal({ title: 'こぼれたシャンパンですべった!', img: '🍾', sub: `${G.players[tr.owner].name}のしかけ`, text: `${p.name}はツルッとすべって、ここで止まってしまった!`, fx: '移動おしまい', fxc: 'm', cpu: p.cpu, cpuMs: 1300, cpuName: p.name });
      p.left = 0; return true;
    }
  }
  if (p.node === GOAL) {
    if (p.hearts >= G.need) { G.over = true; G.winner = p; p.left = 0; return true; }
    sfx.bad(); await say('ハートが足りない!', `${p.name}、ハートが${G.need}個ないとステージには上がれないわ。広場の入口からやり直しよ!`, '中央広場の入口へ', p);
    await warpTo(p, Y6); p.left = 0; return true;
  }
  if (!last && canRide(p) && SJ3.includes(p.node)) { if (await askRide(p)) { p.left = 0; return true; } }
  if (G.aunt === p.i && !last) { const other = G.players.find((q) => q !== p && q.node === p.node); if (other) await handAunt(p, other, 'すれちがいざまに'); }
  return false;
}
// 代々木公園でレインボーマインドが始まる
async function unlock(p) {
  G.unlocked = true;
  W3.closed.visible = false; W3.event.visible = true; W3.park.visible = true;
  const ids = N.filter((n) => n.park).map((n) => n.id).sort((a, b) => N[b].y - N[a].y);
  ids.forEach((id) => { W3.sq[id].scale.setScalar(.01); });
  sfx.fan(); renderBar();
  cam.follow = false; cam.tx = 24; cam.tz = 92; cam.tyaw = 0; cam.level = 1; cam.zoom = 1.6; cam.tpitch = 1.05; $('#bZoom').classList.add('on');
  await wait(700);
  for (const id of ids) { W3.sq[id].scale.setScalar(1); if (Math.random() < .5) sfx.tap(); await wait(45); }
  await modal(Object.assign({ title: 'レインボーマインド開幕!', text: `${p.name}がハートを${G.need}個そろえたわ!\n代々木公園で「レインボーマインド」が始まったわよ。\nハート${G.need}個を持っている子は、新宿駅(西口・東口・南口)のマスで原宿駅行きの電車に乗れる。通りかかるだけでも乗れるわ。\n公園は星マスとドクロマスばかり。メインステージに一番乗りした子が優勝!\nまだそろってない子には追い上げボーナス(サイコロ+2)をあげる♡`, cpu: p.cpu, cpuMs: 3000, cpuName: p.name }, NEON));
  setLevel(0);
}
// 新宿駅から原宿駅へ
async function askRide(p) {
  const v = await modal({ title: '原宿駅行きに乗る?', img: '🚃', sub: N[p.node].name, text: `ハートが${G.need}個そろっているから、原宿駅行きの電車に乗れる。代々木公園のメインステージを目指そう!(運賃無料・このターンはおしまい)`, btns: [{ t: '乗る', v: 1, pri: 1 }, { t: 'まだ乗らない', v: 0 }], two: true, cpu: p.cpu, cpuPick: 1, cpuMs: 1200, cpuName: p.name });
  if (!v) return false;
  await rideToPark(p); return true;
}
async function rideToPark(p) {
  sfx.warp(); toast('原宿駅に到着!');
  const a = actors.players[p.i]; a.warp = 1; await wait(500);
  p.node = HJ; p.prev = -1; p.trail = [HJ]; p.ax = N[HJ].wx; p.az = N[HJ].wz; a.warp = 0;
  cam.x = cam.tx = p.ax; cam.z = cam.tz = p.az; renderBar();
  if (!G.parkShown) { G.parkShown = true; await playCut(PARKCUT); }
  highlight(HJ, '#ff9ad8'); actors.players[p.i].jump = .6;
}
// ---- 止まったマス ----
async function land(p) {
  const n = N[p.node];
  highlight(n.id, { blue: '#9af0ff', red: '#ff7a7a', star: '#ffe14a', skull: '#c08aff', goal: '#ff9ad8' }[n.type] || '#fff6a0'); renderBar();
  await wait(300);
  const t = n.type;
  if (t === 'blue') {
    const e = pick(BLUE); const v = Math.round(e[2] * rnd(.8, 1.25) / 100) * 100;
    p.money += v; sfx.coin(); renderBar(); actors.players[p.i].jump = .4;
    await modal({ title: e[0], look: p.look, pose: 'jump', sub: '青マス', text: e[1], fx: '+' + yen(v), fxc: 'p', cpu: p.cpu, cpuMs: 1200, cpuName: p.name });
  } else if (t === 'red') {
    const e = pick(RED); sfx.bad();
    await modal({ title: e[0], look: p.look, pose: 'sad', sub: '赤マス', text: e[1], fx: fxText(e[2]), fxc: 'm', cpu: p.cpu, cpuMs: 1300, cpuName: p.name });
    await applyFx(p, e[2]);
  } else if (t === 'event') {
    const e = pick(LIFE); const good = (e[2].money || 0) > 0 || (e[2].mv || 0) > 0 || e[2].card || (e[2].warp && !['K_C', 'Y_S'].includes(e[2].warp));
    good ? sfx.good() : sfx.bad();
    await modal({ title: e[0], look: p.look, pose: good ? 'jump' : 'sad', sub: 'ゲイあるあるマス', text: e[1], fx: fxText(e[2]), fxc: good ? 'p' : 'm', cpu: p.cpu, cpuMs: 1700, cpuName: p.name });
    await applyFx(p, e[2]);
  } else if (t === 'star') {
    const e = pick(STAR); sfx.fan(); actors.players[p.i].jump = .5;
    await modal({ title: e[0], look: p.look, pose: 'jump', bg: '#7a5a10', sub: '公園の星マス', text: e[1], fx: fxText(e[2]), fxc: 'p', cpu: p.cpu, cpuMs: 1500, cpuName: p.name });
    await applyFx(p, e[2]);
  } else if (t === 'skull') {
    const e = pick(SKULL); sfx.bad();
    await modal({ title: e[0], look: p.look, pose: 'sad', bg: '#2a1a3a', sub: '公園のドクロマス', text: e[1], fx: fxText(e[2]), fxc: 'm', cpu: p.cpu, cpuMs: 1500, cpuName: p.name });
    await applyFx(p, e[2]);
  } else if (t === 'card') {
    const k = pick(CARD_POOL); sfx.good();
    await modal({ title: 'カードをゲット', img: CARDS[k].ic, sub: 'カードマス', text: `「${CARDS[k].n}」:${CARDS[k].d}`, cpu: p.cpu, cpuMs: 1200, cpuName: p.name });
    await giveCard(p, k);
  } else if (t === 'shop') await shopSq(p, n);
  else if (t === 'cshop') await cardShop(p);
  else if (t === 'station') await station(p, n);
  else if (t === 'drag') await dragShow(p);
  else if (t === 'warp') {
    const to = pick(WARPS.filter((id) => id !== n.id));
    await modal({ title: 'マンホールに落ちた!', img: '🕳️', sub: '地下道ワープ', text: `地下道をくねくね進んで…\n「${N[to].area}」のマンホールから飛び出した!`, cpu: p.cpu, cpuMs: 1400, cpuName: p.name });
    await warpTo(p, to);
  }
  renderBar();
}
async function applyFx(p, fx) {
  if (fx.money) { p.money += fx.money; renderBar(); }
  if (fx.card) for (let i = 0; i < fx.card; i++) await giveCard(p, pick(CARD_POOL));
  if (fx.skip) { p.skip += fx.skip; renderBar(); }
  if (fx.warp) { let id; if (fx.warp === 'station') id = STN.slice().sort((a, b) => DIST[p.node][a] - DIST[p.node][b])[0]; else id = JID[fx.warp]; await warpTo(p, id); }
  if (fx.mv > 0) await moveFwd(p, fx.mv);
  if (fx.mv < 0) await moveBack(p, -fx.mv);
}
async function giveCard(p, k) {
  if (p.cards.length < 4) { p.cards.push(k); renderBar(); return; }
  if (p.cpu) { const i = p.cards.findIndex((c) => c === 'taxi' || c === 'edr'); p.cards.splice(i >= 0 ? i : 0, 1); p.cards.push(k); renderBar(); return; }
  const v = await modal({ title: 'カードがいっぱい', img: '🃏', text: `持てるのは4枚まで。「${CARDS[k].n}」を入れるなら、1枚捨ててね。`, btns: p.cards.map((c, i) => ({ t: `${CARDS[c].ic} ${CARDS[c].n} を捨てる`, v: i })).concat([{ t: `「${CARDS[k].n}」をあきらめる`, v: -1 }]) });
  if (v >= 0) { p.cards.splice(v, 1); p.cards.push(k); }
  renderBar();
}
async function shopSq(p, n) {
  if (n.owner === p.i) {
    p.money += 1000; sfx.coin(); renderBar();
    await modal({ title: n.name, img: '🍸', sub: 'あなたのお店', text: 'オーナーが顔を出したら、常連さんが喜んだ。', fx: '+¥1,000', fxc: 'p', cpu: p.cpu, cpuMs: 1000, cpuName: p.name });
  } else if (n.owner >= 0) {
    const o = G.players[n.owner], fee = Math.round(n.price * .3 / 100) * 100;
    const pay = Math.min(fee, Math.max(0, p.money)); p.money -= fee; o.money += pay; sfx.bad(); renderBar();
    await modal({ title: n.name, img: '🍸', sub: `${o.name}のお店`, text: `${o.name}のお店で飲んでいくことに。チャージを払った。`, fx: `-${yen(fee)} → ${o.name}`, fxc: 'm', cpu: p.cpu, cpuMs: 1300, cpuName: p.name });
  } else {
    const can = p.money >= n.price, cpuBuy = can && p.money - n.price >= 6000;
    const v = await modal({ title: n.name, img: '🍸', sub: `${n.area}のお店・空き`, text: `このお店を買える。ほかの人が止まるたびにチャージ(${yen(n.price * .3)})が入り、4ターンごとの決算で売上(${yen(n.price * .3)})も入る。同じ街のお店を全部持つと売上2倍!`, btns: [{ t: `買う(${yen(n.price)})`, v: 1, pri: 1, dis: !can }, { t: '買わない', v: 0 }], two: true, cpu: p.cpu, cpuPick: cpuBuy ? 1 : 0, cpuMs: 1400, cpuName: p.name });
    if (v === 1) { p.money -= n.price; n.owner = p.i; sfx.fan(); renderBar(); toast(`${p.name}が「${n.name}」のオーナーに!`); }
  }
}
async function cardShop(p) {
  const offer = shuffle(Object.keys(CARDS).slice()).slice(0, 3);
  const btns = offer.map((k) => ({ t: `${CARDS[k].ic} ${CARDS[k].n}(${yen(CARDS[k].price)})`, s: CARDS[k].d, v: k, dis: p.money < CARDS[k].price })).concat([{ t: '何も買わない', v: null }]);
  let cpuPick = null;
  if (p.cpu) { for (const k of ['thief', 'fuki', 'sensor', 'mayoi', 'taxi', 'cthief', 'dota', 'chidori', 'banana', 'takari', 'push', 'swap', 'ex', 'omamori', 'edr', 'scan', 'train']) if (offer.includes(k) && p.money - CARDS[k].price >= 3000 && p.cards.length < 4) { cpuPick = k; break; } }
  const v = await modal({ title: 'なんでも屋', img: '🛒', sub: 'カードを1枚買える', btns, cpu: p.cpu, cpuPick, cpuMs: 1500, cpuName: p.name });
  if (v) { p.money -= CARDS[v].price; sfx.coin(); await giveCard(p, v); }
}
async function station(p, n) {
  if (n.id === HJ) {
    const v = await modal({ title: '原宿駅', img: '🚉', sub: '駅マス', text: '新宿駅へもどる電車に乗れる(運賃¥1,000)。', btns: [{ t: '乗らない', v: null }].concat(SJ3.map((id) => ({ t: `${N[id].name}へ`, v: id, dis: p.money < 1000 }))), cpu: p.cpu, cpuPick: canRide(p) || p.hearts >= G.need ? null : SJ3[0], cpuMs: 1200, cpuName: p.name });
    if (v != null) { p.money -= 1000; renderBar(); await warpTo(p, v, `${N[v].name}に着いた!`); }
    return;
  }
  if (canRide(p) && SJ3.includes(n.id)) { if (await askRide(p)) return; }
  const fare = 1000, others = STN.filter((id) => id !== n.id);
  let cpuPick = null;
  if (p.cpu && p.money >= fare + 2000) { const tg = targetFor(p); let bd = DIST[n.id][tg] - 4; for (const id of others) if (DIST[id][tg] < bd) { bd = DIST[id][tg]; cpuPick = id; } }
  const v = await modal({ title: n.name, img: '🚉', sub: `駅マス・運賃${yen(fare)}`, text: '電車に乗って、ほかの駅へワープできる。', btns: [{ t: '乗らない', v: null }].concat(others.map((id) => ({ t: `${N[id].name}へ`, s: N[id].area + (G.hearts.some((h) => DIST[id][h] <= 5) ? ' 💖近い!' : ''), v: id, dis: p.money < fare }))), cpu: p.cpu, cpuPick, cpuMs: 1400, cpuName: p.name });
  if (v != null) { p.money -= fare; renderBar(); await warpTo(p, v, `${N[v].name}に着いた!`); }
}
async function dragShow(p) {
  sfx.fan();
  const OUT = [['ご祝儀タイム', '全員に¥3,000'], ['シャッフル!', '全員の場所をシャッフル'], ['パレード!', `${p.name}が10マス進む`], ['ハートスワップ', '2人のハートを入れかえ'], ['ハートの雨', 'ハートがもう1個現れる'], ['女王のごほうび', 'カード2枚']];
  const pickI = ri(0, OUT.length - 1);
  await modal(Object.assign({
    title: 'ショータイム!', text: 'ルーレットで今夜の演目を決めるわよ〜!',
    html: `<div class="roul">${OUT.map((o) => `<div>${esc(o[0])}<br><small>${esc(o[1])}</small></div>`).join('')}</div>`,
    btns: [{ t: '…', v: 0, dis: true }],
    onShow: async (sh, fin) => { const cells = sh.querySelectorAll('.roul div'); let i = 0; const total = 18 + pickI; for (let s = 0; s <= total; s++) { cells.forEach((c) => c.classList.remove('hi')); cells[i % cells.length].classList.add('hi'); sfx.tap(); i++; await wait(55 + s * 8); } await wait(900); fin(0); },
  }, NEON));
  if (pickI === 0) { G.players.forEach((q) => { q.money += 3000; }); sfx.coin(); await say('ご祝儀タイム', 'みんなにご祝儀よ♡', '全員+¥3,000', p); }
  if (pickI === 1) {
    const who = G.players.filter((q) => !N[q.node].park);
    const pos = shuffle(who.map((q) => q.node));
    sfx.warp(); who.forEach((q, i) => { q.node = pos[i]; q.prev = -1; q.trail = [q.node]; q.ax = N[q.node].wx; q.az = N[q.node].wz; });
    await say('シャッフル!', who.length < G.players.length ? '新宿にいる子の場所を入れかえちゃった!(公園にいる子はそのまま)' : '全員の場所を入れかえちゃった!', '', p);
  }
  if (pickI === 2) { await say('パレード!', `${p.name}、パレードの山車に乗っていきなさい!`, '10マス進む', p); await moveFwd(p, 10); }
  if (pickI === 3) {
    const two = shuffle(G.players.slice()).slice(0, 2);
    if (two[0].hearts === two[1].hearts) { G.players.forEach((q) => { q.money += 2000; }); await say('ハートスワップ…', `${two[0].name}と${two[1].name}はハートの数が同じ!かわりに全員に¥2,000よ`, '', p); }
    else { const h = two[0].hearts; two[0].hearts = two[1].hearts; two[1].hearts = h; sfx.heart(); await say('ハートスワップ!', `${two[0].name}と${two[1].name}のハートを入れかえたわ!`, `${two[0].name} ${two[0].hearts}個 / ${two[1].name} ${two[1].hearts}個`, p); for (const q of two) if (q.hearts >= G.need && !G.unlocked) await unlock(q); }
  }
  if (pickI === 4) { const id = dropHeart(p.node); highlight(id); sfx.heart(); await say('ハートの雨', `「${N[id].area}」のあたりにハートが落ちたわよ!`, 'ハート+1個', p); }
  if (pickI === 5) { await say('女王のごほうび', `${p.name}にカードを2枚あげる♡`, 'カード2枚', p); await giveCard(p, pick(CARD_POOL)); await giveCard(p, pick(CARD_POOL)); }
  renderBar();
}
async function say(title, text, fx, p) { renderBar(); await modal(Object.assign({ title, text, fx, fxc: 'p', cpu: p && p.cpu, cpuMs: 1600, cpuName: p && p.name }, NEON)); }

// ---- 鉢合わせバトル(決めポーズじゃんけん) ----
const POSES = [{ k: 'flex', ic: '💪', n: 'マッスル' }, { k: 'wink', ic: '😉', n: 'ウインク' }, { k: 'hug', ic: '🤗', n: 'ハグ' }];
const beats = (a, b) => (a === 0 && b === 1) || (a === 1 && b === 2) || (a === 2 && b === 0);
async function meet(p) {
  const others = G.players.filter((q) => q !== p && q.node === p.node);
  for (const q of others) {
    if (G.aunt === p.i) { await handAunt(p, q, '鉢合わせついでに'); continue; }
    await battle(p, q);
    if (G.over) return;
  }
}
function drawBattle(c, a, b, pa, pb, t) {
  c.imageSmoothingEnabled = false;
  const H = c.canvas.height, G0 = Math.round(H * .66);
  c.fillStyle = '#100a28'; c.fillRect(0, 0, 160, H);
  let sd = 9; const sr = () => (sd = sd * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 60; i++) { c.fillStyle = sr() < .3 ? '#ffe7a8' : '#ffffff'; c.globalAlpha = .4 + .6 * Math.abs(Math.sin(t * 2 + i)); c.fillRect(Math.floor(sr() * 160), Math.floor(sr() * (G0 - 90)), 1, 1); } c.globalAlpha = 1;
  c.save(); c.translate(0, G0 - 84);
  for (let y = 0; y < 120; y += 4) { c.fillStyle = `rgb(${20 + y * .3},${14 + y * .15},${50 + y * .4})`; c.fillRect(0, y, 160, 4); }
  let seed = 5; const r = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let x = 0; x < 160;) { const w = 14 + Math.floor(r() * 16), h = 30 + Math.floor(r() * 40); c.fillStyle = '#2a2450'; c.fillRect(x, 84 - h, w, h); for (let wy = 84 - h + 4; wy < 80; wy += 6) for (let wx = x + 2; wx < x + w - 3; wx += 5) if (r() < .5) { c.fillStyle = r() < .3 ? '#ff7ad0' : '#ffe7a8'; c.fillRect(wx, wy, 2, 3); } x += w + 2; }
  ['#ff4fa3', '#2fe0d0', '#ffe14a'].forEach((col, i) => { c.fillStyle = col; c.fillRect(20 + i * 50, 40 + (i % 2) * 8, 3, 14); });
  c.fillStyle = '#3a3050'; c.fillRect(0, 84, 160, 400); c.fillStyle = '#4a4068'; for (let x = 0; x < 160; x += 16) c.fillRect(x, 84, 15, 1);
  c.globalAlpha = .18 + .05 * Math.sin(t * 6); c.fillStyle = '#fff6c0'; c.beginPath(); c.moveTo(50, 0); c.lineTo(20, 104); c.lineTo(70, 104); c.fill(); c.beginPath(); c.moveTo(110, 0); c.lineTo(90, 104); c.lineTo(140, 104); c.fill(); c.globalAlpha = 1;
  const ja = pa === 'jump' ? Math.abs(Math.sin(t * 8)) * 6 : Math.sin(t * 4) * 1, jb = pb === 'jump' ? Math.abs(Math.sin(t * 8)) * 6 : Math.sin(t * 4 + 1) * 1;
  c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(30, 102, 30, 4); c.fillRect(100, 102, 30, 4);
  c.drawImage(personCanvas(a, pa), 0, 0, 26, 40, 12, 6 - ja, 65, 100);
  c.save(); c.translate(148, 0); c.scale(-1, 1); c.drawImage(personCanvas(b, pb), 0, 0, 26, 40, 0, 6 - jb, 65, 100); c.restore();
  c.restore();
}
async function battle(p, q) {
  const box = $('#battle'), cv = $('#bcv'), cx = cv.getContext('2d');
  const st = { pa: 'stand', pb: 'stand', run: true, t: 0 };
  const loop = () => { if (!st.run) return; st.t += 1 / 60; drawBattle(cx, p.look, q.look, st.pa, st.pb, st.t); requestAnimationFrame(loop); };
  $('#bn1').textContent = p.name; $('#bn1').style.setProperty('--c', p.color); $('#bn2').textContent = q.name; $('#bn2').style.setProperty('--c', q.color);
  $('#bvs').textContent = 'VS'; box.classList.add('on');
  const sr = $('#bstage').getBoundingClientRect(); cv.width = 160; cv.height = Math.max(120, Math.round(160 * sr.height / Math.max(1, sr.width)));
  loop(); sfx.fan();
  const inPark = N[p.node].park;
  const prize = q.hearts > 0 && !inPark ? 'レインボーハート1個' : '¥5,000';
  const msg = (t) => { $('#bmsg').innerHTML = esc(t).replace(/\n/g, '<br>'); };
  const ctl = $('#bctl');
  msg(`鉢合わせバトル!\n決めポーズで勝負よ!勝ったら${q.name}から${prize}をもらえる。\n💪マッスルは😉ウインクに、😉ウインクは🤗ハグに、🤗ハグは💪マッスルに勝つ!`);
  const choose = (who) => new Promise((res) => {
    if (who.cpu) { setTimeout(() => res(ri(0, 2)), 700 * cpuSpeed()); ctl.innerHTML = `<div class="t">${esc(who.name)}が考え中…</div>`; return; }
    ctl.innerHTML = `<div class="t">${esc(who.name)}のポーズを選んで!${!p.cpu && !q.cpu ? '(相手は見ないでね)' : ''}</div><div class="g">${POSES.map((o, i) => `<button data-i="${i}"><b>${o.ic}</b>${o.n}</button>`).join('')}</div>`;
    ctl.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { sfx.tap(); res(+b.dataset.i); }));
  });
  const okBtn = (t) => new Promise((res) => { ctl.innerHTML = `<button class="one">${esc(t)}</button>`; ctl.querySelector('button').addEventListener('click', () => { sfx.tap(); res(); }); });
  if (p.cpu && q.cpu) await wait(1200 * cpuSpeed()); else await okBtn('勝負!');
  let winner = null, loser = null;
  for (let round = 0; round < 6 && !winner; round++) {
    st.pa = st.pb = 'stand';
    const a = await choose(p);
    if (!p.cpu && !q.cpu) { msg(`${p.name}は選んだ。\n${q.name}にスマホを渡してね。`); await okBtn(`${q.name}の番へ`); }
    const b = await choose(q);
    $('#bvs').textContent = '3…'; await wait(350); $('#bvs').textContent = '2…'; await wait(350); $('#bvs').textContent = '1…'; await wait(350);
    st.pa = POSES[a].k; st.pb = POSES[b].k; sfx.hit();
    $('#bvs').textContent = `${POSES[a].ic} ${POSES[b].ic}`;
    if (a === b || round === 5 && a === b) { msg(`${POSES[a].n}どうし!あいこでもう一回!`); await wait(1200 * cpuSpeed()); continue; }
    if (beats(a, b)) { winner = p; loser = q; } else { winner = q; loser = p; }
  }
  if (!winner) { winner = pick([p, q]); loser = winner === p ? q : p; }
  st.pa = winner === p ? 'jump' : 'sad'; st.pb = winner === q ? 'jump' : 'sad';
  $('#bvs').textContent = `${winner.name}の勝ち!`;
  let res;
  if (hasOmamori(loser)) res = `${loser.name}の花園神社のおまもりが守った!`;
  else if (loser.hearts > 0 && !inPark) { loser.hearts--; winner.hearts++; res = `${winner.name}が${loser.name}からレインボーハートをうばった!`; sfx.heart(); }
  else { const v = Math.min(5000, Math.max(0, loser.money)); loser.money -= v; winner.money += v; res = `${winner.name}が${yen(v)}をうばった!`; sfx.coin(); }
  msg(res); renderBar();
  if (p.cpu && q.cpu) await wait(1800 * cpuSpeed()); else await okBtn('OK');
  st.run = false; box.classList.remove('on'); ctl.innerHTML = '';
  if (winner.hearts >= G.need && !G.unlocked) await unlock(winner);
}
function hasOmamori(q) { const i = q.cards.indexOf('omamori'); if (i >= 0) { q.cards.splice(i, 1); renderBar(); toast(`${q.name}の花園神社のおまもりが意地悪を防いだ!`); return true; } return false; }

// ---- おせっかいおばさん ----
async function auntAppear() {
  const lead = G.players.slice().sort((a, b) => b.hearts - a.hearts || b.money - a.money)[0];
  G.aunt = lead.i; renderBar(); sfx.bad();
  await modal(Object.assign({ title: 'おせっかいおばさん登場!', sub: '一番ハートを持っている人に取り憑いた', text: `「あら${lead.name}ちゃん、いい人いないの〜?」\nおばさんは取り憑いた人の番が来るたびに、おせっかいを焼いてくる。ほかの人とすれちがうか、同じマスに止まると押し付けられるわよ。`, cpu: lead.cpu, cpuMs: 2200, cpuName: lead.name }, AUNT));
}
async function handAunt(from, to, how) {
  if (hasOmamori(to)) return;
  G.aunt = to.i; renderBar(); sfx.good();
  await modal(Object.assign({ title: 'おばさんを押し付けた!', text: `${from.name}は${how}、おばさんを${to.name}に押し付けた!\n「あら${to.name}ちゃんも素敵ねぇ〜」`, cpu: from.cpu, cpuMs: 1500, cpuName: from.name }, AUNT));
}
async function auntAct(p) {
  const acts = [
    ['「いい人いないの?」', '長話につかまって、お茶代をおごらされた。', () => { p.money -= 3000; }, '-¥3,000'],
    ['「お見合い写真もってきたわよ」', '断るのに一日かかった…', () => 'skip', '1回休み'],
    ['「カード片付けといたわよ」', '大事なカードを勝手に捨てられた!', () => { if (p.cards.length) p.cards.splice(ri(0, p.cards.length - 1), 1); }, 'カード-1枚'],
    ['「そのハート、危ないわよ」', 'ハートを取り上げられて、近くに放られた!', () => { if (p.hearts > 0) { p.hearts--; dropHeart(p.node); } }, 'ハートが近くに落ちた'],
    ['「ほら、親戚の集まり!」', '親戚の家まで連れていかれた。', () => 'back', '5マス戻る'],
    ['「まあまあ、これでも食べて」', 'おばさんの差し入れはおいしかった。', () => { p.money += 1000; }, '+¥1,000'],
  ];
  const w = [3, 1, 2, 1, 2, 1];
  let r = Math.random() * w.reduce((a, b) => a + b), i = 0; while (r > w[i]) { r -= w[i]; i++; }
  if (i === 3 && p.hearts === 0) i = 0;
  const a = acts[i]; sfx.bad();
  await modal(Object.assign({ title: a[0], sub: 'おせっかいおばさん', text: a[1], fx: a[3], fxc: i === 5 ? 'p' : 'm', cpu: p.cpu, cpuMs: 1700, cpuName: p.name }, AUNT));
  const res = a[2](); renderBar();
  if (res === 'skip') return true;
  if (res === 'back') await moveBack(p, 5);
  return false;
}

// ---- こぼれシャンパン(しかけ) ----
let bananaTex = null;
function addTrap(node, owner) {
  if (!bananaTex) {
    const c = document.createElement('canvas'); c.width = 14; c.height = 8; const x = c.getContext('2d');
    x.fillStyle = '#c89a20'; [[0, 5, 14, 3]].forEach((r) => x.fillRect(...r));
    x.fillStyle = '#ffe680'; [[1, 5, 12, 2], [0, 6, 1, 1], [13, 6, 1, 1]].forEach((r) => x.fillRect(...r));
    x.fillStyle = '#fffbe0'; [[3, 5, 2, 1], [8, 6, 1, 1], [10, 5, 1, 1]].forEach((r) => x.fillRect(...r));
    x.fillStyle = '#2a3a4a'; [[3, 1, 6, 3], [9, 2, 3, 1], [11, 0, 1, 5]].forEach((r) => x.fillRect(...r));
    x.fillStyle = '#d8f0ff'; [[4, 2, 4, 1], [9, 2, 2, 0]].forEach((r) => x.fillRect(...r));
    x.fillStyle = '#ffd84a'; x.fillRect(4, 3, 4, 1);
    bananaTex = tex(c);
  }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: bananaTex, alphaTest: .5 })); s.scale.set(1.3, .74, 1); s.center.set(.5, .1);
  s.position.set(N[node].wx + .45, .25, N[node].wz + .45); scene.add(s);
  G.traps.push({ node, owner, s });
}
function removeTrap(t) { scene.remove(t.s); G.traps.splice(G.traps.indexOf(t), 1); }

// ---- カード ----
async function chooseTarget(p, k) {
  const others = G.players.filter((q) => q !== p);
  return modal({ title: `${CARDS[k].n}を誰に?`, img: CARDS[k].ic, btns: others.map((q) => ({ t: q.name, s: `ハート${q.hearts}個・${yen(q.money)}${G.aunt === q.i ? '・おばさん付き' : ''}`, v: q.i, dis: (CARDS[k].heart && q.hearts === 0) || (CARDS[k].aunt && G.aunt !== p.i) || (k === 'swap' && (N[q.node].park || N[p.node].park)) || (CARDS[k].nopark && N[q.node].park) || (CARDS[k].hasCard && !q.cards.length) })).concat([{ t: 'やめる', v: null }]) });
}
async function useCard(p, k, ti) {
  const c = CARDS[k]; p.cards.splice(p.cards.indexOf(k), 1); renderBar();
  const q = ti != null ? G.players[ti] : null;
  await modal({ title: `${c.n}!`, img: c.ic, sub: `${p.name}がカードを使った`, text: c.d + (q ? `\n→ ${q.name}` : ''), cpu: p.cpu, cpuMs: 1300, cpuName: p.name });
  if (k === 'taxi') return { rolls: 2 };
  if (k === 'edr') return { plus: 4 };
  if (k === 'train') {
    let dest;
    if (p.cpu) { if (canRide(p)) dest = HJ; else { const tg = targetFor(p); dest = STN.slice().sort((a, b) => DIST[a][tg] - DIST[b][tg])[0]; } }
    else dest = await modal({ title: 'どの駅へ?', img: '🚃', btns: (canRide(p) && p.node !== HJ ? [{ t: '原宿駅', s: '代々木公園・レインボーマインド', v: HJ }] : []).concat(STN.filter((id) => id !== p.node).map((id) => ({ t: N[id].name, s: N[id].area + (G.hearts.some((h) => DIST[id][h] <= 5) ? ' 💖近い!' : ''), v: id }))) });
    if (dest === HJ) await rideToPark(p); else await warpTo(p, dest, `${N[dest].name}へ!`);
    return 'end';
  }
  if (k === 'sensor') {
    const h = G.hearts.slice().sort((a, b) => DIST[p.node][a] - DIST[p.node][b])[0];
    const near = N.filter((n) => !n.park && DIST[n.id][h] === 3 && !G.hearts.includes(n.id));
    const dest = near.length ? pick(near).id : h;
    await warpTo(p, dest, 'ハートの近くへワープ!'); return {};
  }
  if (k === 'banana') {
    if (!G.traps.some((t) => t.node === p.node)) addTrap(p.node, p.i);
    toast(`${N[p.node].name || N[p.node].area}にシャンパンをこぼしておいた!`); return {};
  }
  if (k === 'takari') {
    let got = 0;
    for (const o of G.players) { if (o === p || hasOmamori(o)) continue; const v = Math.min(2000, Math.max(0, o.money)); o.money -= v; p.money += v; got += v; }
    sfx.coin(); renderBar(); toast(`シャンパンコール!みんなから${yen(got)}集まった!`); return {};
  }
  if (!q) return {};
  if (hasOmamori(q)) return {};
  if (k === 'fuki') {
    const far = N.filter((n) => !n.park && n.id !== HJ && DIST[q.node][n.id] >= 18 && DIST[q.node][n.id] < 1e8);
    const id = pick(far.length ? far : N.filter((n) => !n.park)).id;
    G.focus = q; await warpTo(q, id, `${q.name}は「${N[id].area}」のあたりまで強制アフターで連れ出された!`); await wait(700); G.focus = null;
  }
  if (k === 'mayoi') {
    G.focus = q; sfx.bad(); toast(`${q.name}は仲通りで迷子に…`); await wait(400);
    const save = G.cur; await moveBack(q, 8); G.cur = save; await wait(500); G.focus = null;
  }
  if (k === 'chidori') { q.drunk = 1; sfx.bad(); toast(`${q.name}に飲ませコール!次の番は酔って行き先が選べない`); }
  if (k === 'cthief' && q.cards.length) { const c = q.cards.splice(ri(0, q.cards.length - 1), 1)[0]; renderBar(); sfx.good(); toast(`${q.name}の「${CARDS[c].n}」をうばった!`); await giveCard(p, c); }
  if (k === 'dota') { q.skip++; sfx.bad(); toast(`${q.name}は既読スルーされて落ちこみ中…次の番お休み!`); }
  if (k === 'ex') { q.ex = 2; sfx.bad(); toast(`${q.name}は元カレとばったり…気まずくて足が重い`); }
  if (k === 'scan') { const v = Math.min(5000, Math.max(0, q.money)); q.money -= v; p.money += v; sfx.coin(); toast(`${q.name}から${yen(v)}うばった!`); }
  if (k === 'thief') { if (q.hearts > 0) { q.hearts--; p.hearts++; sfx.heart(); toast(`${q.name}のハートをうばった!`); if (p.hearts >= G.need && !G.unlocked) await unlock(p); } }
  if (k === 'push') { if (G.aunt === p.i) { G.aunt = q.i; toast(`おばさんを${q.name}に押し付けた!`); } }
  if (k === 'swap') {
    const a = p.node, b = q.node; sfx.warp();
    p.node = b; q.node = a; for (const x of [p, q]) { x.prev = -1; x.trail = [x.node]; x.ax = N[x.node].wx; x.az = N[x.node].wz; }
    toast(`${q.name}と場所を入れかえた!`); highlight(p.node);
  }
  renderBar(); return {};
}
function cpuCard(p) {
  const has = (k) => p.cards.includes(k);
  const others = G.players.filter((q) => q !== p);
  const leader = others.slice().sort((a, b) => b.hearts - a.hearts || b.money - a.money)[0];
  const tg = targetFor(p), dist = DIST[p.node][tg];
  if (has('thief') && leader.hearts > 0 && (leader.hearts >= p.hearts || leader.hearts >= G.need - 1)) return { card: 'thief', target: leader.i };
  if (has('push') && G.aunt === p.i) return { card: 'push', target: leader.i };
  if (leader.hearts >= G.need - 1 && leader.skip === 0) { if (has('dota')) return { card: 'dota', target: leader.i }; if (has('ex') && !leader.ex) return { card: 'ex', target: leader.i }; }
  if (has('sensor') && dist > 10 && p.hearts < G.need && !N[p.node].park) return { card: 'sensor' };
  const ahead = others.filter((q) => q.hearts >= p.hearts).sort((a, b) => b.hearts - a.hearts || DIST[a.node][targetFor(a)] - DIST[b.node][targetFor(b)])[0] || leader;
  const close = (q) => DIST[q.node][targetFor(q)] <= 8;
  if (has('fuki') && !N[ahead.node].park && (close(ahead) || ahead.hearts >= G.need - 1)) return { card: 'fuki', target: ahead.i };
  if (has('mayoi') && (close(ahead) || ahead.hearts >= G.need)) return { card: 'mayoi', target: ahead.i };
  if (has('chidori') && !ahead.drunk && Math.random() < .5) return { card: 'chidori', target: ahead.i };
  const rich = others.filter((q) => q.cards.length).sort((a, b) => b.cards.length - a.cards.length)[0];
  if (has('cthief') && rich && rich.cards.length >= 2) return { card: 'cthief', target: rich.i };
  if (has('takari') && Math.random() < .5) return { card: 'takari' };
  if (has('banana') && !G.traps.some((t) => t.node === p.node) && others.some((q) => DIST[q.node][p.node] <= 10) && Math.random() < .6) return { card: 'banana' };
  if (dist > 9 && has('taxi')) return { card: 'taxi' };
  if ((dist > 18 || (canRide(p) && !N[p.node].park && dist > 6)) && has('train')) return { card: 'train' };
  if (dist > 6 && dist <= 14 && has('edr') && Math.random() < .6) return { card: 'edr' };
  if (has('scan') && Math.random() < .3) { const rich = others.slice().sort((a, b) => b.money - a.money)[0]; return { card: 'scan', target: rich.i }; }
  return null;
}

// ---- ターンの終わり ----
async function roundEnd() {
  if (G.round % 4 === 1 && G.round > 1) await settle();
  if (G.round > 30) G.over = true;
}
async function settle() {
  const lines = [];
  G.players.forEach((p) => {
    const mine = N.filter((n) => n.type === 'shop' && n.owner === p.i); if (!mine.length) return;
    let sum = 0; for (const n of mine) { const mono = N.filter((m) => m.type === 'shop' && m.area === n.area).every((m) => m.owner === p.i); sum += Math.round(n.price * .3 * (mono ? 2 : 1)); }
    p.money += sum; lines.push(`${p.name}:お店${mine.length}軒で ${yen(sum)}`);
  });
  const lead = G.players.slice().sort((a, b) => b.hearts - a.hearts || b.money - a.money)[0];
  if (G.aunt >= 0 && G.aunt !== lead.i) { G.aunt = lead.i; lines.push(`\n👵おばさんは一番目立っている${lead.name}のところへ移った!`); }
  sfx.coin(); renderBar();
  await modal({ title: '決算!', img: '📈', sub: 'お店の売上が入ったわよ', text: lines.length ? lines.join('\n') : 'まだ誰もお店を持っていないみたい。', cpu: G.players.every((p) => p.cpu), cpuMs: 1800 });
}
async function finish() {
  const w = G.winner;
  const rank = G.players.slice().sort((a, b) => (b === w) - (a === w) || b.hearts - a.hearts || b.money - a.money);
  sfx.fan(); setLevel(0);
  if (w) { G.cur = w.i; highlight(w.node); actors.players[w.i].jump = 3; await banner('ゴール!', `${w.name}の優勝`, w.color); }
  const html = `<ol class="rank">${rank.map((p, i) => `<li><i style="background:${p.color}"></i><span>${i + 1}位 ${esc(p.name)}</span><em>💖${p.hearts}・${yen(p.money)}</em></li>`).join('')}</ol>`;
  const v = await modal(Object.assign({ title: w ? `${w.name}の優勝!` : '時間切れ!', text: w ? `レインボーマインドのメインステージに一番乗りしたのは${w.name}!\n今夜の新宿の主役はあなたよ♡` : 'ハートの数とお金で順位を決めたわ。', html, btns: [{ t: 'もう一度遊ぶ', v: 1, pri: 1 }, { t: '結果をシェア', v: 2 }, { t: 'タイトルへ', v: 3 }] }, NEON));
  if (v === 2) {
    const text = `大迷宮！新宿レインボーすごろくで${w ? w.name + 'がレインボーマインドのメインステージに一番乗り!' : '遊んだ!'}(${G.round}ターン)🌈`;
    try { if (navigator.share) await navigator.share({ title: '大迷宮！新宿レインボーすごろく', text, url: location.href.split('#')[0] }); else { await navigator.clipboard.writeText(text + ' ' + location.href.split('#')[0]); toast('コピーしました'); } } catch (e) {}
    return finish();
  }
  location.reload();
}

// =====================================================================
//  毎フレーム
// =====================================================================
let lastT = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
  if (G && renderer && $('#game').classList.contains('on')) {
    const t = now / 1000;
    if (cam.cut) { updateCam(dt); renderer.render(scene, camera); updateLabels(); requestAnimationFrame(frame); return; }
    // コマ
    const groups = {};
    G.players.forEach((q) => { const k = q.moving ? 'm' + q.i : q.node; (groups[k] = groups[k] || []).push(q); });
    G.players.forEach((q) => {
      const a = actors.players[q.i], grp = groups[q.moving ? 'm' + q.i : q.node], k = grp.indexOf(q), n = grp.length;
      const ox = n > 1 ? Math.cos(k / n * Math.PI * 2) * .7 : 0, oz = n > 1 ? Math.sin(k / n * Math.PI * 2) * .7 : 0;
      if (a.jump > 0) a.jump -= dt;
      const jy = a.jump > 0 ? Math.abs(Math.sin(a.jump * 12)) * .7 : 0;
      const pose = q.moving ? (Math.floor(t * 8) % 2 ? 'walk1' : 'walk2') : a.jump > 0 ? 'jump' : 'stand';
      if (a.pose !== pose) { a.pose = pose; a.s.material.map = ptex(q.look, pose); a.s.material.needsUpdate = true; }
      a.s.position.set(q.ax + ox, .22 + q.ay + jy, q.az + oz);
      a.s.visible = !a.warp || Math.floor(t * 20) % 2 === 0;
      a.sh.position.set(q.ax + ox, .26, q.az + oz); a.ring.position.set(q.ax + ox, .255, q.az + oz);
      a.ring.visible = true;
      if (q.i === G.cur) actors.marker.position.set(q.ax + ox, 3.3 + Math.sin(t * 5) * .15 + q.ay + jy, q.az + oz), actors.marker.material.color.set(q.color);
    });
    // おばさん
    if (G.aunt >= 0) { const q = G.players[G.aunt]; actors.aunt.visible = true; actors.aunt.position.set(q.ax + 1.1, .22 + Math.abs(Math.sin(t * 3)) * .1, q.az + .6); } else actors.aunt.visible = false;
    // ハート
    for (const h of actors.hearts) { const u = h.userData; u.t += dt; u.s.position.y = 1.9 + Math.sin(u.t * 3) * .25; const bl = (u.t % 3) > 2.85; if (u.blink !== bl) { u.blink = bl; u.s.material.map = heartTex[bl ? 1 : 0]; } }
    // ショーステージの人
    actors.drags.forEach((s, i) => { s.position.y = .1 + Math.abs(Math.sin(t * 2 + i)) * .15; });
    // 着地のはじける光
    updateBursts(dt);
    // レインボーマインドの観客
    if (W3.event.visible) for (const c of W3.crowd) { const u = c.userData; const j = Math.sin(t * 5 + u.ph); c.position.y = Math.max(0, j) * .35; const tx = j > .6 ? u.jump : u.stand; if (c.material.map !== tx) { c.material.map = tx; c.material.needsUpdate = true; } }
    updateCam(dt);
    renderer.render(scene, camera);
    updateLabels();
    // サイコロブロックの位置
    if ($('#dblock').classList.contains('on')) { const p = G.players[G.cur]; const s = project(p.ax, 4.4, p.az); $('#dblock').style.left = s.x + 'px'; $('#dblock').style.top = s.y + 'px'; }
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
$('#startBtn').addEventListener('click', startGame);
window.__G = () => G; window.__N = N; window.__cam = cam; window.__battle = (a, b) => battle(G.players[a], G.players[b]); window.__ride = (i) => { G.parkShown = false; return rideToPark(G.players[i]); }; window.__unl = () => { G.unlocked = true; W3.closed.visible = false; W3.event.visible = true; W3.park.visible = true; }; // 確認用
