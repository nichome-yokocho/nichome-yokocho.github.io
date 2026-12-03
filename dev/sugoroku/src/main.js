// ============================================================
//  新宿ゲイライフ双六(ドット絵3D版)
// ============================================================
import * as THREE from 'three';
import { J, ROADS, BRIDGE, PARADISE, STATIONS, DRAGS, SHOPS, SCALE as S, areaOf, LIFE, BLUE, RED, STAR, SKULL, CARDS, CARD_POOL, PCOL, CPU_NAMES } from './data.js';
import { LOOKS, PLAYER_LOOKS, personCanvas, heartCanvas, tex, portrait, person } from './pix.js';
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
const N = [], JID = {}, ROADLIST = [], PARLIST = [];
let BRIDGELINE = null, BR0 = -1;
function addNode(x, y, ex) { const n = Object.assign({ id: N.length, x, y, wx: x * S, wz: y * S, adj: [], adjAll: [] }, ex || {}); N.push(n); return n; }
for (const [k, v] of Object.entries(J)) JID[k] = addNode(v[0], v[1], { j: k, name: v[2], par: k[0] === 'R' || k === 'GOAL' }).id;
function link(a, b, active) { if (!N[a].adjAll.includes(b)) { N[a].adjAll.push(b); N[b].adjAll.push(a); } if (active && !N[a].adj.includes(b)) { N[a].adj.push(b); N[b].adj.push(a); } }
function addRoad([a, b, w, wp, under], fl) {
  const pts = [[J[a][0], J[a][1]], ...(wp || []), [J[b][0], J[b][1]]];
  const rd = { pts, w, under, par: !!(fl.par || fl.br) }; (fl.par || fl.br ? PARLIST : ROADLIST).push(rd);
  const seg = []; let L = 0;
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); L += d; }
  const n = Math.max(1, Math.round(L / (fl.par || fl.br ? 62 : 46)));
  let prev = JID[a], first = true;
  for (let k = 1; k < n; k++) {
    let t = L * k / n, i = 0; while (t > seg[i]) { t -= seg[i]; i++; }
    const f = t / seg[i], x = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, y = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f;
    const nd = addNode(x, y, { par: !!fl.par, br: !!fl.br });
    if (fl.br && first) { BR0 = nd.id; link(prev, nd.id, false); } else link(prev, nd.id, true);
    first = false; prev = nd.id;
  }
  link(prev, JID[b], true);
  return rd;
}
ROADS.forEach((r) => addRoad(r, {}));
BRIDGELINE = addRoad(BRIDGE, { br: 1 });
PARADISE.forEach((r) => addRoad(r, { par: 1 }));
const GOAL = JID.GOAL;
(function assignTypes() {
  let seed = 20261203; const r = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (const n of N) { n.area = areaOf(n.x, n.y); n.type = null; }
  for (const [k, nm] of Object.entries(STATIONS)) { const n = N[JID[k]]; n.type = 'station'; n.name = nm; }
  for (const k of DRAGS) N[JID[k]].type = 'drag';
  N[GOAL].type = 'goal';
  for (const n of N) if ((n.par || n.br) && !n.type) { const x = r(); n.type = n.br ? (x < .7 ? 'star' : 'event') : (x < .58 ? 'star' : x < .85 ? 'skull' : 'event'); }
  for (const [area, names, prices] of SHOPS) {
    const cand = N.filter((n) => !n.type && n.area === area && !n.j).sort(() => r() - .5);
    names.forEach((nm, i) => { const n = cand[i]; if (n) { n.type = 'shop'; n.name = nm; n.price = prices[i]; n.owner = -1; } });
  }
  const free = () => N.filter((n) => !n.type);
  const spread = (type, name, cnt, gap) => { let c = 0; for (const n of free().sort(() => r() - .5)) { if (c >= cnt) break; if (N.some((m) => m.type === type && Math.hypot(m.x - n.x, m.y - n.y) < gap)) continue; n.type = type; n.name = name; c++; } };
  spread('cshop', 'なんでも屋', 5, 320); spread('warp', 'マンホール', 6, 380);
  for (const n of free()) { const x = r(); n.type = x < .32 ? 'blue' : x < .56 ? 'red' : x < .88 ? 'event' : 'card'; }
})();
const STN = Object.keys(STATIONS).map((k) => JID[k]);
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
const actors = { players: [], hearts: [], aunt: null, hl: null, arrows: [], drags: [] };
const texCache = {};
const ptex = (look, pose) => { const k = look + pose; return texCache[k] || (texCache[k] = tex(personCanvas(look, pose))); };
function init3D() {
  if (renderer) return;
  renderer = new THREE.WebGLRenderer({ canvas: $('#cv'), antialias: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1);
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(34, 1, 0.5, 700);
  W3 = buildWorld(scene, { nodes: N, roads: ROADLIST, paradiseRoads: PARLIST.filter((r) => r !== BRIDGELINE), bridgeRoad: BRIDGELINE });
  // ショーステージのドラァグクイーン
  for (const k of DRAGS) { const n = N[JID[k]]; const s = sprite(ptex('neon', 'stand'), 1.6); s.position.set(n.wx + 1.2, 0.1, n.wz - .6); scene.add(s); actors.drags.push(s); }
  // 着地の光
  const hl = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.15, .12, 4, 20), new THREE.MeshBasicMaterial({ color: '#fff6a0' })); ring.rotation.x = Math.PI / 2; ring.position.y = .3; hl.add(ring);
  const col = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 14, 12, 1, true), new THREE.MeshBasicMaterial({ color: '#fff6c0', transparent: true, opacity: .3, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); col.position.y = 7; hl.add(col);
  hl.visible = false; scene.add(hl); actors.hl = { g: hl, t: 0, ring, col };
  // 分かれ道の矢印
  const arrG = new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(.7, 0), new THREE.Vector2(-.4, -.55), new THREE.Vector2(-.4, .55)]));
  for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(arrG, new THREE.MeshBasicMaterial({ color: '#ffe14a', side: THREE.DoubleSide, depthTest: false })); m.rotation.x = -Math.PI / 2; m.renderOrder = 5; m.visible = false; scene.add(m); actors.arrows.push(m); }
  resize3D();
}
function sprite(t, h) { const m = new THREE.SpriteMaterial({ map: t, alphaTest: .5 }); const s = new THREE.Sprite(m); const a = t.image.width / t.image.height; s.scale.set(h * a, h, 1); s.center.set(.5, .03); return s; }
function resize3D() {
  const r = $('#view').getBoundingClientRect(); VW = r.width; VH = r.height;
  PIXF = Math.max(2, Math.round(Math.min(VW, VH) / 210));
  renderer.setSize(Math.ceil(VW / PIXF), Math.ceil(VH / PIXF), false);
  camera.aspect = VW / VH; camera.updateProjectionMatrix();
  placeTop();
}
function placeTop() { const r = $('#view').getBoundingClientRect(), pb = $('#pbar').getBoundingClientRect(); const top = pb.bottom - r.top + 6; $('#info').style.top = top + 'px'; $('#vtop').style.top = top + 'px'; }
window.addEventListener('resize', () => { if (renderer && $('#game').classList.contains('on')) resize3D(); });

// ---- カメラ ----
const cam = { x: 46, z: 30, yaw: 0, pitch: .9, dist: 22, tx: 46, tz: 30, tyaw: 0, tpitch: .9, tdist: 22, level: 0, zoom: 1, follow: true };
const LEVELS = [{ d: 30, p: 1.0 }, { d: 60, p: 1.1 }, { d: 0, p: 1.22 }];
function setLevel(l) { cam.level = l; $('#bZoom').classList.toggle('on', l > 0); }
function updateCam(dt) {
  const p = G && G.players[G.cur];
  const L = LEVELS[cam.level];
  if (cam.level === 2) {
    const cx = G && G.unlocked ? 62 : 48, cz = 33;
    cam.tx = cx; cam.tz = cz; cam.tpitch = L.p;
    const portraitV = VW < VH;
    const span = portraitV ? 62 : (G && G.unlocked ? 128 : 96);
    const hfov = 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(17)) * camera.aspect);
    cam.tdist = Math.min(260, (span / 2) / Math.tan(hfov / 2) * .95);
    if (portraitV && !cam.userYaw) cam.tyaw = -Math.PI / 2;
  } else {
    if (cam.follow && p) { cam.tx = p.ax; cam.tz = p.az; }
    cam.tdist = L.d * cam.zoom; cam.tpitch = Math.max(cam.tpitch, .55); if (!cam.dragging) cam.tpitch += (L.p - cam.tpitch) * Math.min(1, dt * 1.5);
    if (cam.level !== 2 && cam.tyaw === -Math.PI / 2 && !cam.userYaw) cam.tyaw = 0;
  }
  const k = 1 - Math.exp(-dt * 5);
  cam.x += (cam.tx - cam.x) * k; cam.z += (cam.tz - cam.z) * k; cam.dist += (cam.tdist - cam.dist) * k; cam.pitch += (cam.tpitch - cam.pitch) * k;
  let dy = cam.tyaw - cam.yaw; cam.yaw += dy * k;
  const cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
  camera.position.set(cam.x + Math.sin(cam.yaw) * cam.dist * cp, cam.dist * sp, cam.z + Math.cos(cam.yaw) * cam.dist * cp);
  camera.lookAt(cam.x, 0.8, cam.z);
  scene.fog.near = cam.dist * .9 + 30; scene.fog.far = cam.dist * 2.4 + 90;
}
function project(x, y, z) { const v = new THREE.Vector3(x, y, z).project(camera); return { x: (v.x + 1) / 2 * VW, y: (1 - v.y) / 2 * VH, ok: v.z < 1 && v.z > -1 }; }
// ドラッグで回す、2本指で寄る/引く
const ptrs = new Map(); let drag = null;
$('#view').addEventListener('pointerdown', (e) => {
  if (e.target.closest('button,.ar')) return;
  initAudio(); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (ptrs.size === 1) drag = { x: e.clientX, y: e.clientY, yaw: cam.tyaw, pitch: cam.tpitch, moved: false };
  if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; drag = { pinch: Math.hypot(a.x - b.x, a.y - b.y), zoom: cam.zoom }; }
});
window.addEventListener('pointermove', (e) => {
  if (!ptrs.has(e.pointerId)) return; ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (!drag) return;
  if (drag.pinch && ptrs.size === 2) { const [a, b] = [...ptrs.values()]; cam.zoom = Math.max(.55, Math.min(1.8, drag.zoom * drag.pinch / Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)))); return; }
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  if (Math.hypot(dx, dy) > 6) { drag.moved = true; cam.dragging = true; cam.userYaw = true; }
  if (drag.moved) { cam.tyaw = drag.yaw - dx * 0.008; cam.tpitch = Math.max(.5, Math.min(1.38, drag.pitch + dy * 0.004)); }
});
const endPtr = (e) => { ptrs.delete(e.pointerId); if (!ptrs.size) { drag = null; cam.dragging = false; } };
window.addEventListener('pointerup', endPtr); window.addEventListener('pointercancel', endPtr);
$('#view').addEventListener('wheel', (e) => { cam.zoom = Math.max(.55, Math.min(1.8, cam.zoom * (e.deltaY > 0 ? 1.1 : .9))); }, { passive: true });
$('#bZoom').addEventListener('click', () => { setLevel((cam.level + 1) % 3); cam.follow = true; });
$('#bMe').addEventListener('click', () => { setLevel(0); cam.follow = true; cam.zoom = 1; cam.tyaw = 0; cam.userYaw = false; });
$('#bBgm').addEventListener('click', () => { initAudio(); setBgm(!bgmOn); });
$('#bMenu').addEventListener('click', async () => {
  const v = await modal({ title: 'メニュー', img: '⚙️', text: `いまは${G.round}ターン目。ハート${G.need}個で虹の楽園への道が開きます。\n画面をドラッグすると街をぐるっと回せます。2本指で寄る・引く。`, btns: [{ t: 'ゲームにもどる', v: 0, pri: 1 }, { t: 'タイトルへもどる', s: 'いまのゲームはおしまい', v: 1 }] });
  if (v === 1) location.reload();
});

// ---- ラベル(地名・分かれ道) ----
const AREA_LABELS = [['西新宿', 470, 300], ['歌舞伎町', 990, 150], ['新大久保', 640, 40], ['東新宿', 1460, 200], ['新宿三丁目', 1010, 470], ['新宿二丁目', 1400, 650], ['新宿御苑', 1560, 1000], ['中央公園', 165, 520], ['代々木', 640, 1260], ['新宿駅', 770, 640], ['都庁', 400, 470], ['虹の楽園', 2200, 600]];
function updateLabels() {
  const L = $('#labels'); let h = '';
  if (cam.level >= 1) for (const [t, x, y] of AREA_LABELS) { if (t === '虹の楽園' && !G.unlocked && cam.level < 2) continue; const p = project(x * S, 3, y * S); if (p.ok) h += `<span class="big" style="left:${p.x}px;top:${p.y}px">${t === '虹の楽園' && !G.unlocked ? '???' : t}</span>`; }
  else for (const n of N) if ((n.type === 'station' || n.type === 'shop' || n.type === 'drag' || n.type === 'goal') && Math.hypot(n.wx - cam.x, n.wz - cam.z) < 13 && (!n.par || G.unlocked)) { const p = project(n.wx, 0, n.wz); if (p.ok) h += `<span style="left:${p.x}px;top:${p.y + 18}px;font-size:11px">${esc(n.type === 'drag' ? 'ショーステージ' : n.type === 'shop' ? n.name + (n.owner >= 0 ? '(' + G.players[n.owner].name + ')' : '') : n.name)}</span>`; }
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
  G = { players: ps, cur: 0, round: 1, need: +cfg.need, hearts: [], unlocked: false, aunt: -1, over: false, winner: null, choice: null };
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
  const cand = N.filter((n) => ['blue', 'red', 'event', 'card'].includes(n.type) && !n.par && !n.br && !occ.has(n.id));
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
    <div class="st"><b>${yen(p.money)}</b>🃏${p.cards.length}${p.skip ? '💤' : ''}${p.ex ? '💔' : ''}</div></div>`).join('');
  $('#pbar').querySelectorAll('[data-h]').forEach((el) => { const c = document.createElement('canvas'); c.width = 15; c.height = 14; c.getContext('2d').drawImage(hc, 0, 0); el.appendChild(c); });
  const p = G.players[G.cur], n = N[p.node];
  placeTop();
  $('#info').innerHTML = `<b>${G.round}ターン目</b>${G.unlocked ? ' 🌈楽園オープン' : ''}<br>📍${esc(n.area)}${n.name ? '・' + esc(n.name) : ''}`;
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
  await modal(Object.assign({ title: '新宿へようこそ!', text: `私はショーステージの女王、マダム・ネオンよ♡\n新宿のどこかに「レインボーハート」が2つ現れるわ。誰かが取ると、また別の場所に現れる。\nハートを${G.need}個集めた子が出たら、「虹の楽園」への道が開くの。ハート${G.need}個を持って楽園のゴールに一番乗りした子が優勝よ!\n画面はドラッグでぐるっと回せるわ。`, btns: [{ t: 'はじめる', v: 0, pri: 1 }], cpu: G.players.every((p) => p.cpu), cpuMs: 2500 }, NEON));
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
  let rolls = 1, plus = 0, used = false;
  if (G.unlocked && p.hearts < G.need) plus += 2;
  while (true) {
    if (p.cpu) {
      const c = !used && cpuCard(p);
      if (c) { used = true; const r = await useCard(p, c.card, c.target); if (r === 'end') return; if (r && r.rolls) rolls = r.rolls; if (r && r.plus) plus += r.plus; continue; }
      break;
    }
    const usable = p.cards.filter((k) => !CARDS[k].auto);
    setMsg(`${p.name}の番`, used ? 'カードを使ったよ。サイコロをふろう' : plus ? `追い上げボーナス:出た目+${plus}` : '画面をドラッグすると街を回せる');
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
  // サイコロのあとに全体を見られる
  if (!p.cpu) {
    setMsg(`${total}マス進む`, '引きで見ると、ハートや道がわかるよ');
    while (true) {
      const v = await setActs([{ t: `${total}マス進む`, cls: 'go', v: 'go' }, { t: '引きで見る', cls: 'view', v: 1 }, { t: '全体を見る', cls: 'view', v: 2 }]);
      if (v === 'go') break;
      setLevel(cam.level === v ? 0 : v);
    }
    setLevel(0);
  }
  setMsg(`${p.name}:${total}マス進む`);
  await move(p, total);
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
function targetFor(p) {
  if (G.unlocked && p.hearts >= G.need) return GOAL;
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
  if (p.hearts < G.need) opts = opts.filter((x) => x !== BR0);
  if (!opts.length) opts = N[p.node].adj.filter((x) => x !== BR0);
  return opts;
}
async function chooseDir(p, opts) {
  const list = opts.map((to) => ({ to, label: branchLabel(p.node, to) }));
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
    if (to === BR0 && p.hearts < G.need && N[p.node].par) to = p.node;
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
  if (p.node === GOAL) { G.over = true; G.winner = p; p.left = 0; return true; }
  if (G.aunt === p.i && !last) { const other = G.players.find((q) => q !== p && q.node === p.node); if (other) await handAunt(p, other, 'すれちがいざまに'); }
  return false;
}
// 虹の楽園への道が開く
async function unlock(p) {
  G.unlocked = true;
  link(JID.C2E, BR0, true); computeDist();
  W3.fence.visible = false; W3.bridge.visible = true; W3.paradise.visible = true;
  const ids = N.filter((n) => n.br || n.par).map((n) => n.id).sort((a, b) => N[a].x - N[b].x);
  ids.forEach((id) => { W3.sq[id].scale.setScalar(.01); });
  sfx.fan(); renderBar();
  cam.follow = false; cam.tx = 92; cam.tz = 30; setLevel(1); cam.level = 1;
  await wait(600);
  for (const id of ids) { W3.sq[id].scale.setScalar(1); if (Math.random() < .5) sfx.tap(); await wait(55); }
  await modal(Object.assign({ title: '虹の楽園への道が開いた!', text: `${p.name}がハートを${G.need}個そろえたわ!\n新宿御苑前駅の東に、虹の楽園への橋がかかったわよ。楽園は良いマスがたくさん…でも悪いマスは超キツいわ。\nハート${G.need}個を持っている子だけが橋を渡れる。楽園の奥の「レインボーゲート」に一番乗りした子が優勝!\nまだそろってない子には追い上げボーナス(サイコロ+2)をあげる♡`, cpu: p.cpu, cpuMs: 3000, cpuName: p.name }, NEON));
  cam.follow = true; setLevel(0);
}

// ---- 止まったマス ----
function highlight(id) { const h = actors.hl; h.g.visible = true; h.g.position.set(N[id].wx, 0, N[id].wz); h.t = 2.2; }
async function land(p) {
  const n = N[p.node];
  highlight(n.id); renderBar();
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
    await modal({ title: e[0], look: p.look, pose: 'jump', bg: '#7a5a10', sub: '楽園の星マス', text: e[1], fx: fxText(e[2]), fxc: 'p', cpu: p.cpu, cpuMs: 1500, cpuName: p.name });
    await applyFx(p, e[2]);
  } else if (t === 'skull') {
    const e = pick(SKULL); sfx.bad();
    await modal({ title: e[0], look: p.look, pose: 'sad', bg: '#2a1a3a', sub: '楽園のドクロマス', text: e[1], fx: fxText(e[2]), fxc: 'm', cpu: p.cpu, cpuMs: 1500, cpuName: p.name });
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
  if (p.cpu) { for (const k of ['thief', 'sensor', 'taxi', 'dota', 'push', 'swap', 'ex', 'omamori', 'edr', 'scan', 'train']) if (offer.includes(k) && p.money - CARDS[k].price >= 3000 && p.cards.length < 4) { cpuPick = k; break; } }
  const v = await modal({ title: 'なんでも屋', img: '🛒', sub: 'カードを1枚買える', btns, cpu: p.cpu, cpuPick, cpuMs: 1500, cpuName: p.name });
  if (v) { p.money -= CARDS[v].price; sfx.coin(); await giveCard(p, v); }
}
async function station(p, n) {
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
    const pos = shuffle(G.players.map((q) => q.node));
    sfx.warp(); G.players.forEach((q, i) => { q.node = pos[i]; q.prev = -1; q.trail = [q.node]; q.ax = N[q.node].wx; q.az = N[q.node].wz; });
    await say('シャッフル!', '全員の場所を入れかえちゃった!', '', p);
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
  const prize = q.hearts > 0 ? 'レインボーハート1個' : '¥5,000';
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
  if (hasOmamori(loser)) res = `${loser.name}のおまもりが守った!`;
  else if (loser.hearts > 0) { loser.hearts--; winner.hearts++; res = `${winner.name}が${loser.name}からレインボーハートをうばった!`; sfx.heart(); }
  else { const v = Math.min(5000, Math.max(0, loser.money)); loser.money -= v; winner.money += v; res = `${winner.name}が${yen(v)}をうばった!`; sfx.coin(); }
  msg(res); renderBar();
  if (p.cpu && q.cpu) await wait(1800 * cpuSpeed()); else await okBtn('OK');
  st.run = false; box.classList.remove('on'); ctl.innerHTML = '';
  if (winner.hearts >= G.need && !G.unlocked) await unlock(winner);
}
function hasOmamori(q) { const i = q.cards.indexOf('omamori'); if (i >= 0) { q.cards.splice(i, 1); renderBar(); toast(`${q.name}のおまもりが妨害を防いだ!`); return true; } return false; }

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

// ---- カード ----
async function chooseTarget(p, k) {
  const others = G.players.filter((q) => q !== p);
  return modal({ title: `${CARDS[k].n}を誰に?`, img: CARDS[k].ic, btns: others.map((q) => ({ t: q.name, s: `ハート${q.hearts}個・${yen(q.money)}${G.aunt === q.i ? '・おばさん付き' : ''}`, v: q.i, dis: (CARDS[k].heart && q.hearts === 0) || (CARDS[k].aunt && G.aunt !== p.i) })).concat([{ t: 'やめる', v: null }]) });
}
async function useCard(p, k, ti) {
  const c = CARDS[k]; p.cards.splice(p.cards.indexOf(k), 1); renderBar();
  const q = ti != null ? G.players[ti] : null;
  await modal({ title: `${c.n}!`, img: c.ic, sub: `${p.name}がカードを使った`, text: c.d + (q ? `\n→ ${q.name}` : ''), cpu: p.cpu, cpuMs: 1300, cpuName: p.name });
  if (k === 'taxi') return { rolls: 2 };
  if (k === 'edr') return { plus: 4 };
  if (k === 'train') {
    let dest;
    if (p.cpu) { const tg = targetFor(p); dest = STN.slice().sort((a, b) => DIST[a][tg] - DIST[b][tg])[0]; }
    else dest = await modal({ title: 'どの駅へ?', img: '🚃', btns: STN.filter((id) => id !== p.node).map((id) => ({ t: N[id].name, s: N[id].area + (G.hearts.some((h) => DIST[id][h] <= 5) ? ' 💖近い!' : ''), v: id })) });
    await warpTo(p, dest, `${N[dest].name}へ!`); return 'end';
  }
  if (k === 'sensor') {
    const h = G.hearts.slice().sort((a, b) => DIST[p.node][a] - DIST[p.node][b])[0];
    const near = N.filter((n) => !n.par && !n.br && DIST[n.id][h] === 3 && !G.hearts.includes(n.id));
    const dest = near.length ? pick(near).id : h;
    await warpTo(p, dest, 'ハートの近くへワープ!'); return {};
  }
  if (!q) return {};
  if (hasOmamori(q)) return {};
  if (k === 'dota') { q.skip++; sfx.bad(); toast(`${q.name}は次の番お休み!`); }
  if (k === 'ex') { q.ex = 2; sfx.bad(); toast(`${q.name}は元カレのことで頭がいっぱい…`); }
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
  if (has('swap') && G.unlocked && leader.hearts >= G.need && (N[leader.node].par || N[leader.node].br) && !N[p.node].par && p.hearts >= G.need) return { card: 'swap', target: leader.i };
  if (has('sensor') && dist > 10 && !(G.unlocked && p.hearts >= G.need)) return { card: 'sensor' };
  if (dist > 9 && has('taxi')) return { card: 'taxi' };
  if (dist > 18 && has('train')) return { card: 'train' };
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
  const v = await modal(Object.assign({ title: w ? `${w.name}の優勝!` : '時間切れ!', text: w ? `レインボーゲートに一番乗りしたのは${w.name}!\n今夜の新宿の主役はあなたよ♡` : 'ハートの数とお金で順位を決めたわ。', html, btns: [{ t: 'もう一度遊ぶ', v: 1, pri: 1 }, { t: '結果をシェア', v: 2 }, { t: 'タイトルへ', v: 3 }] }, NEON));
  if (v === 2) {
    const text = `新宿ゲイライフ双六で${w ? w.name + 'が虹の楽園のゴールに一番乗り!' : '遊んだ!'}(${G.round}ターン)🌈`;
    try { if (navigator.share) await navigator.share({ title: '新宿ゲイライフ双六', text, url: location.href.split('#')[0] }); else { await navigator.clipboard.writeText(text + ' ' + location.href.split('#')[0]); toast('コピーしました'); } } catch (e) {}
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
    // 着地の光
    const hl = actors.hl; if (hl.t > 0) { hl.t -= dt; hl.ring.scale.setScalar(1 + Math.sin(t * 10) * .12); hl.col.material.opacity = Math.min(.35, hl.t * .3); if (hl.t <= 0) hl.g.visible = false; }
    // 楽園のマスがポンと出る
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
window.__G = () => G; window.__N = N; window.__cam = cam; window.__battle = (a, b) => battle(G.players[a], G.players[b]); // 確認用
