// ============================================================
//  ドット絵の部品(すべてコードで描く)
// ============================================================
import * as THREE from 'three';

export const LOOKS = {
  gachi: { n: 'ガチムチ', skin: '#c98a5a', hair: '#1e130c', style: 'buzz', shirt: '#e8433a', pants: '#2a3050', tank: 1 },
  hoso:  { n: '細マッチョ', skin: '#f0c39c', hair: '#3a2a1a', style: 'short', shirt: '#2fb5a8', pants: '#2a2a3a' },
  mae:   { n: '前髪くん', skin: '#f6d2b4', hair: '#6a4422', style: 'bangs', shirt: '#a8c8ff', pants: '#3a3a5a' },
  suit:  { n: 'スーツ', skin: '#e8b88f', hair: '#141414', style: 'side', shirt: '#26315e', pants: '#26315e', tie: 1 },
  drag:  { n: 'ドラァグ', skin: '#f3c7b0', hair: '#ff3d9a', style: 'wig', shirt: '#9a3ad8', pants: '#9a3ad8', dress: 1, lips: '#d01848', blush: 1 },
  kuma:  { n: 'クマ系', skin: '#d29a6a', hair: '#2a1a12', style: 'buzz', shirt: '#4a7a3a', pants: '#3a2a1a', beard: '#3a2414', tank: 1 },
  aunt:  { n: 'おばさん', skin: '#f0c8a8', hair: '#8a5ab0', style: 'perm', shirt: '#e85a7a', pants: '#e85a7a', dress: 1, lips: '#b03050', glasses: 1, pearl: 1 },
  npc1:  { n: 'お客さん', skin: '#f0c39c', hair: '#2a1a12', style: 'short', shirt: '#ff7a3a', pants: '#3a4a6a' },
  npc2:  { n: 'お客さん', skin: '#e8b090', hair: '#c8a060', style: 'spiky', shirt: '#ffffff', pants: '#2a2a3a' },
  npc3:  { n: 'お客さん', skin: '#d29a6a', hair: '#1a1a1a', style: 'buzz', shirt: '#3fd07a', pants: '#2a3050', tank: 1 },
  npc4:  { n: 'お客さん', skin: '#f6d2b4', hair: '#ff9ad8', style: 'bangs', shirt: '#7a5aff', pants: '#2a2a3a' },
  neon:  { n: 'マダム・ネオン', skin: '#f6cdb8', hair: '#ff3d9a', style: 'wig', shirt: '#ffd23a', pants: '#ffd23a', dress: 1, lips: '#d01848', blush: 1, crown: 1 },
};
export const PLAYER_LOOKS = ['gachi', 'hoso', 'mae', 'suit', 'drag', 'kuma'];

let C = null;
function px(x, y, w, h, c) { C.fillStyle = c; C.fillRect(Math.round(x), Math.round(y), w, h); }
function mk(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

// 人。x=中心, y=足元。pose: stand / walk1 / walk2 / jump / flex / wink / hug / sad
export function person(ctx, x, y, look, pose) {
  C = ctx; const L = LOOKS[look] || LOOKS.hoso; pose = pose || 'stand';
  const mood = pose === 'sad' ? 'mad' : (pose === 'jump' || pose === 'flex' || pose === 'hug') ? 'happy' : 'ok';
  const w = L.tank ? 12 : 10, hw = w / 2;
  const jy = pose === 'jump' ? -2 : 0; y += jy;
  if (L.dress) {
    px(x - 2, y - 3, 1, 3, L.skin); px(x + 1, y - 3, 1, 3, L.skin);
    px(x - 3, y - 1, 2, 1, '#111'); px(x + 1, y - 1, 2, 1, '#111');
    for (let r = 0; r < 6; r++) px(x - 4 - (r >> 1), y - 9 + r, 8 + (r >> 1) * 2, 1, L.pants);
  } else {
    const a = pose === 'walk1' ? 1 : 0, b = pose === 'walk2' ? 1 : 0;
    if (pose === 'jump') { px(x - 4, y - 7, 3, 5, L.pants); px(x + 1, y - 7, 3, 5, L.pants); px(x - 5, y - 3, 3, 1, '#111'); px(x + 2, y - 3, 3, 1, '#111'); }
    else { px(x - 4, y - 7, 3, 7 - a, L.pants); px(x + 1, y - 7, 3, 7 - b, L.pants); px(x - 4, y - 1 - a, 3, 1, '#111'); px(x + 1, y - 1 - b, 3, 1, '#111'); }
  }
  px(x - hw, y - 16, w, 9, L.shirt);
  if (L.tie) { px(x - 2, y - 16, 4, 3, '#f4f4f4'); px(x, y - 15, 1, 5, '#c8202a'); }
  if (L.dress) { px(x - 3, y - 15, 1, 1, '#fff6ff'); px(x + 2, y - 12, 1, 1, '#fff6ff'); px(x - 1, y - 10, 1, 1, '#fff6ff'); }
  if (L.pearl) for (let i = -3; i <= 2; i += 2) px(x + i, y - 16, 1, 1, '#fff');
  const armC = L.tank || L.dress ? L.skin : L.shirt;
  if (pose === 'jump') { px(x - hw - 1, y - 23, 1, 8, armC); px(x + hw, y - 23, 1, 8, armC); px(x - hw - 1, y - 24, 1, 1, L.skin); px(x + hw, y - 24, 1, 1, L.skin); }
  else if (pose === 'flex') { px(x - hw - 4, y - 16, 4, 2, armC); px(x - hw - 4, y - 21, 2, 5, armC); px(x - hw - 5, y - 22, 3, 2, L.skin); px(x + hw, y - 16, 4, 2, armC); px(x + hw + 2, y - 21, 2, 5, armC); px(x + hw + 2, y - 22, 3, 2, L.skin); }
  else if (pose === 'hug') { px(x - hw - 6, y - 16, 6, 2, armC); px(x - hw - 7, y - 16, 1, 2, L.skin); px(x + hw, y - 16, 6, 2, armC); px(x + hw + 6, y - 16, 1, 2, L.skin); }
  else if (pose === 'wink') { px(x - hw - 1, y - 16, 1, 7, armC); px(x + hw, y - 22, 1, 7, armC); px(x + hw, y - 25, 1, 3, L.skin); px(x + hw + 2, y - 25, 1, 3, L.skin); px(x + hw + 1, y - 22, 1, 1, L.skin); }
  else { px(x - hw - 1, y - 16, 1, 7, armC); px(x + hw, y - 16, 1, 7, armC); px(x - hw - 1, y - 9, 1, 1, L.skin); px(x + hw, y - 9, 1, 1, L.skin); }
  px(x - 1, y - 17, 2, 1, L.skin);
  px(x - 4, y - 25, 8, 8, L.skin);
  px(x - 5, y - 22, 1, 2, L.skin); px(x + 4, y - 22, 1, 2, L.skin);
  const H = L.hair, st = L.style;
  if (st === 'buzz') { px(x - 4, y - 26, 8, 2, H); px(x - 5, y - 25, 1, 3, H); px(x + 4, y - 25, 1, 3, H); }
  if (st === 'short') { px(x - 5, y - 27, 10, 3, H); px(x - 5, y - 24, 1, 3, H); px(x + 4, y - 24, 1, 3, H); }
  if (st === 'side') { px(x - 5, y - 27, 10, 3, H); px(x - 5, y - 24, 2, 2, H); px(x + 4, y - 24, 1, 3, H); px(x - 2, y - 27, 1, 1, '#3a3a3a'); }
  if (st === 'spiky') { for (let i = -5; i < 5; i += 2) px(x + i, y - 28, 1, 1, H); px(x - 5, y - 27, 10, 3, H); px(x - 5, y - 24, 1, 2, H); px(x + 4, y - 24, 1, 2, H); }
  if (st === 'bangs') { px(x - 5, y - 28, 10, 4, H); px(x - 4, y - 24, 6, 1, H); px(x - 5, y - 24, 1, 5, H); px(x + 4, y - 24, 1, 5, H); }
  if (st === 'wig') { px(x - 6, y - 31, 12, 2, H); px(x - 7, y - 29, 14, 4, H); px(x - 7, y - 25, 3, 10, H); px(x + 4, y - 25, 3, 10, H); }
  if (st === 'perm') { for (const [dx, dy] of [[-6, -27], [-3, -30], [1, -30], [4, -27], [-6, -24], [4, -24]]) px(x + dx, y + dy, 3, 3, H); px(x - 4, y - 28, 8, 3, H); }
  if (L.crown) { px(x - 4, y - 34, 8, 2, '#ffd23a'); px(x - 4, y - 36, 1, 2, '#ffd23a'); px(x - 1, y - 37, 2, 3, '#ffd23a'); px(x + 3, y - 36, 1, 2, '#ffd23a'); px(x, y - 36, 1, 1, '#ff4a5a'); }
  const ec = '#1a1010';
  if (mood === 'happy') { px(x - 3, y - 22, 2, 1, ec); px(x + 1, y - 22, 2, 1, ec); }
  else if (pose === 'wink') { px(x - 3, y - 22, 1, 2, ec); px(x + 1, y - 21, 2, 1, ec); }
  else { px(x - 3, y - 22, 1, 2, ec); px(x + 2, y - 22, 1, 2, ec); }
  if (mood === 'mad') { px(x - 4, y - 24, 2, 1, ec); px(x + 2, y - 24, 2, 1, ec); }
  if (L.glasses) { px(x - 4, y - 23, 3, 1, '#3a2a1a'); px(x + 1, y - 23, 3, 1, '#3a2a1a'); px(x - 1, y - 22, 2, 1, '#3a2a1a'); }
  if (L.beard) { px(x - 4, y - 20, 8, 3, L.beard); px(x - 5, y - 21, 1, 2, L.beard); px(x + 4, y - 21, 1, 2, L.beard); }
  if (L.blush) { px(x - 4, y - 20, 1, 1, '#ff8aa8'); px(x + 3, y - 20, 1, 1, '#ff8aa8'); }
  const mc = L.lips || (L.beard ? '#f0b8a0' : '#9a3a2a');
  if (mood === 'happy') { px(x - 2, y - 19, 4, 1, mc); px(x - 1, y - 18, 2, 1, mc); }
  else if (mood === 'mad') { px(x - 1, y - 19, 2, 1, mc); px(x - 2, y - 18, 1, 1, mc); px(x + 1, y - 18, 1, 1, mc); }
  else px(x - 1, y - 19, 2, 1, mc);
}
// 輪郭線をつける
export function outline(src, col) {
  const w = src.width, h = src.height, out = mk(w, h), o = out.getContext('2d');
  const d = src.getContext('2d').getImageData(0, 0, w, h).data;
  o.fillStyle = col || '#1a1424';
  const a = (x, y) => (x < 0 || y < 0 || x >= w || y >= h) ? 0 : d[(y * w + x) * 4 + 3];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!a(x, y) && (a(x - 1, y) || a(x + 1, y) || a(x, y - 1) || a(x, y + 1))) o.fillRect(x, y, 1, 1);
  o.drawImage(src, 0, 0);
  return out;
}
const spriteCache = {};
export function personCanvas(look, pose) {
  const k = look + ':' + pose; if (spriteCache[k]) return spriteCache[k];
  const c = mk(26, 40); person(c.getContext('2d'), 13, 38, look, pose);
  return (spriteCache[k] = outline(c));
}
export function tex(canvas) {
  const t = new THREE.CanvasTexture(canvas);
  t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
// レインボーハート(顔つき)
const HEART = [
  '..XXX...XXX..',
  '.XXXXX.XXXXX.',
  'XXXXXXXXXXXXX',
  'XXXXXXXXXXXXX',
  'XXXXXXXXXXXXX',
  'XXXXXXXXXXXXX',
  '.XXXXXXXXXXX.',
  '..XXXXXXXXX..',
  '...XXXXXXX...',
  '....XXXXX....',
  '.....XXX.....',
  '......X......',
];
const RB = ['#ff4a6a', '#ff9a3a', '#ffe14a', '#4ad07a', '#3a9dff', '#a070ff'];
export function heartCanvas(blink) {
  const c = mk(15, 14); C = c.getContext('2d');
  HEART.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === 'X') px(x + 1, y + 1, 1, 1, RB[Math.min(5, Math.floor(y / 2))]); }));
  px(3, 2, 2, 1, 'rgba(255,255,255,.8)'); px(2, 3, 1, 2, 'rgba(255,255,255,.8)');
  if (blink) { px(4, 6, 2, 1, '#1a1010'); px(9, 6, 2, 1, '#1a1010'); }
  else { px(4, 5, 2, 2, '#1a1010'); px(9, 5, 2, 2, '#1a1010'); px(4, 5, 1, 1, '#fff'); px(9, 5, 1, 1, '#fff'); }
  px(3, 7, 1, 1, '#ff7aa8'); px(11, 7, 1, 1, '#ff7aa8');
  px(6, 7, 3, 1, '#8a1a2a'); px(7, 8, 1, 1, '#8a1a2a');
  return outline(c, '#3a1030');
}
// マスの天面(マリオパーティ風の丸いマス)
export const SQ = {
  blue: ['#3a8dff', '#1a5ad0'], red: ['#ff4a5a', '#c02030'], event: ['#3fd07a', '#1f9a4a'], card: ['#a070ff', '#6a3ad0'],
  shop: ['#ff7ad0', '#c03a90'], cshop: ['#2fd0d0', '#1a9090'], station: ['#f4f6fa', '#9aa8c0'], drag: ['#ff4fa3', '#b01a6a'],
  warp: ['#8a7a6a', '#4a4038'], star: ['#ffd23a', '#d09010'], skull: ['#5a3a7a', '#2a1a3a'], goal: ['#ffffff', '#ff4fa3'],
};
const ICON = {
  blue: ['..XX..', '..XX..', 'XXXXXX', 'XXXXXX', '..XX..', '..XX..'],
  red: ['......', '......', 'XXXXXX', 'XXXXXX', '......', '......'],
  event: ['..XX..', '..XX..', '..XX..', '..XX..', '..XX..', '......', '..XX..'],
  skull: ['.XXXX.', 'XXXXXX', 'X.XX.X', 'XXXXXX', '.X..X.', '.XXXX.'],
};
export function squareCanvas(type, extra) {
  const c = mk(32, 32); C = c.getContext('2d');
  const [a, b] = SQ[type] || SQ.blue;
  const circ = (r, col) => { C.fillStyle = col; for (let y = -r; y <= r; y++) { const w = Math.floor(Math.sqrt(r * r - y * y)); C.fillRect(16 - w, 16 + y, w * 2, 1); } };
  circ(15.5, '#ffffff'); circ(13.5, b); circ(12.5, a);
  C.fillStyle = 'rgba(255,255,255,.28)'; for (let y = -11; y < -4; y++) { const w = Math.floor(Math.sqrt(144 - y * y)) - 3; C.fillRect(16 - w, 16 + y, w * 2, 1); }
  const ic = (pat, col, ox, oy, s) => pat.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === 'X') px(ox + x * s, oy + y * s, s, s, col); }));
  if (ICON[type]) ic(ICON[type], '#ffffff', 10, type === 'event' ? 9 : 10, 2);
  if (type === 'card') { px(11, 8, 10, 15, '#fff'); px(12, 9, 8, 13, '#d0f0ff'); px(14, 13, 4, 5, '#a070ff'); }
  if (type === 'shop') { px(10, 9, 12, 2, '#fff'); px(11, 11, 10, 2, '#fff'); px(13, 13, 6, 2, '#fff'); px(15, 15, 2, 5, '#fff'); px(12, 20, 8, 2, '#fff'); px(18, 7, 2, 3, '#ffe14a'); }
  if (type === 'cshop') { px(10, 12, 12, 10, '#fff'); px(13, 8, 1, 4, '#fff'); px(18, 8, 1, 4, '#fff'); px(13, 8, 6, 1, '#fff'); px(14, 15, 4, 3, '#2fd0d0'); }
  if (type === 'station') { px(10, 9, 12, 12, '#3a8dff'); px(11, 10, 10, 5, '#cfe8ff'); px(11, 17, 2, 2, '#ffe14a'); px(19, 17, 2, 2, '#ffe14a'); px(11, 21, 2, 2, '#333'); px(19, 21, 2, 2, '#333'); }
  if (type === 'drag') { px(9, 13, 14, 7, '#ffe14a'); px(9, 9, 2, 4, '#ffe14a'); px(15, 8, 2, 5, '#ffe14a'); px(21, 9, 2, 4, '#ffe14a'); px(15, 15, 2, 2, '#ff4a5a'); px(9, 19, 14, 2, '#d09010'); }
  if (type === 'warp') { circ(8, '#3a3230'); C.fillStyle = '#9a8a7a'; for (let i = -6; i <= 6; i += 3) C.fillRect(10, 16 + i, 12, 1); }
  if (type === 'star') { const S = ['....X....', '...XXX...', 'XXXXXXXXX', '.XXXXXXX.', '..XXXXX..', '.XXX.XXX.', 'XX.....XX']; ic(S, '#fff6b0', 7, 9, 2); px(13, 13, 1, 2, '#3a2a00'); px(18, 13, 1, 2, '#3a2a00'); }
  if (type === 'goal') { RB.forEach((col, i) => { C.fillStyle = col; for (let y = -10 + i * 1.5; y < -8 + i * 1.5 && y < 0; y++) {} }); for (let i = 0; i < 6; i++) { C.strokeStyle = RB[i]; C.lineWidth = 1.5; C.beginPath(); C.arc(16, 22, 10 - i * 1.4, Math.PI, 0); C.stroke(); } }
  if (extra === 'owned') {}
  return c;
}
// ビルの壁の模様(32×32 = 幅2×高さ2.4、窓2つ×1階)
export function facadeCanvas(kind) {
  const c = mk(32, 32); C = c.getContext('2d');
  const W = { office: ['#c8ccd4', '#4a8ac8', '#9ac8f0', '#a8acb4'], glass: ['#2a4a6a', '#5aa0d0', '#a8e0ff', '#1a3a5a'], apart: ['#e8dcc8', '#5a6a7a', '#b8c8d8', '#c8bca8'], brick: ['#a86a4a', '#3a4a5a', '#8aa0b8', '#8a5a3a'], white: ['#f0f0ec', '#6a90b0', '#b8d0e0', '#d0d0cc'], neon: ['#3a2a3a', '#ffd88a', '#ff7ad0', '#2a1a2a'], pink: ['#f0b8d0', '#6a4a7a', '#ffe0f0', '#d898b8'], dark: ['#4a4e5a', '#ffe7a8', '#8ab0d0', '#3a3e48'] }[kind];
  px(0, 0, 32, 32, W[0]);
  px(0, 30, 32, 2, W[3]); px(0, 0, 32, 1, W[3]);
  if (kind === 'glass') { px(0, 1, 32, 29, W[1]); for (let x = 0; x < 32; x += 8) px(x, 0, 1, 32, W[3]); px(0, 15, 32, 1, W[3]); px(2, 3, 3, 9, W[2]); px(18, 18, 3, 9, W[2]); px(10, 4, 1, 8, 'rgba(255,255,255,.4)'); }
  else {
    for (const wx of [3, 18]) {
      px(wx - 1, 6, 13, 16, W[3]); px(wx, 7, 11, 14, W[1]); px(wx, 7, 4, 6, W[2]); px(wx + 5, 7, 1, 14, W[3]); px(wx, 13, 11, 1, W[3]);
      if (kind === 'apart') { px(wx - 1, 21, 13, 3, '#d8ccb8'); px(wx - 1, 21, 13, 1, '#a89c88'); }
      if (kind === 'neon') { px(wx, 7, 11, 14, W[1 + ((wx >> 3) & 1)]); }
    }
    if (kind === 'office' || kind === 'white') px(14, 24, 4, 3, '#9a9ea8');
  }
  return c;
}
// 1階の店先(32×16、4種類を横に並べた帳)
export function storeCanvas() {
  const c = mk(128, 16); C = c.getContext('2d');
  const AW = ['#e8433a', '#2f9a8a', '#3a6ad0', '#e8a030'];
  for (let i = 0; i < 4; i++) {
    const o = i * 32;
    px(o, 0, 32, 16, '#3a3a40'); px(o, 0, 32, 4, AW[i]); for (let k = 0; k < 32; k += 4) px(o + k, 3, 2, 1, '#fff');
    px(o + 2, 5, 20, 10, '#fff2c8'); px(o + 2, 5, 20, 1, '#9a9a9a'); px(o + 12, 5, 1, 10, '#8a8a8a');
    for (let k = 0; k < 6; k++) px(o + 3 + k * 3, 11 + (k % 2), 2, 3, ['#ff7a7a', '#7ac8ff', '#ffe14a', '#7ae08a'][k % 4]);
    px(o + 24, 5, 6, 11, '#6a5a4a'); px(o + 25, 6, 4, 9, '#c8e8ff'); px(o + 28, 10, 1, 1, '#333');
  }
  return c;
}
// 看板(もじった店名)
export function brandCanvas(text, bg, fg, w) {
  w = w || 64; const c = mk(w, 16); C = c.getContext('2d');
  px(0, 0, w, 16, '#222'); px(1, 1, w - 2, 14, bg);
  C.fillStyle = fg; C.font = `bold ${text.length > 7 ? 10 : 12}px "DotGothic16", sans-serif`; C.textAlign = 'center'; C.textBaseline = 'middle'; C.fillText(text, w / 2, 8.5, w - 4);
  return c;
}
export function sparkleCanvas(col) {
  const c = mk(7, 7); C = c.getContext('2d');
  px(3, 0, 1, 7, col); px(0, 3, 7, 1, col); px(2, 2, 3, 3, col); px(3, 3, 1, 1, '#fff');
  return c;
}
export function groundCanvas(kind) {
  const c = mk(16, 16); C = c.getContext('2d');
  let seed = kind.length * 77; const r = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const P = { concrete: ['#c9c3b6', '#beb8aa', '#d4cec2'], grass: ['#6ab04a', '#5a9a3e', '#7ac05a'], asphalt: ['#6a6e78', '#62666f', '#72767f'], rainbow: ['#ffe0f0', '#f8d0ff', '#fff0d0'], gravel: ['#7a6e62', '#6a6058', '#8a7e70'], tile: ['#d8c8b0', '#c8b8a0', '#e0d4c0'] }[kind];
  px(0, 0, 16, 16, P[0]);
  for (let i = 0; i < 40; i++) px(Math.floor(r() * 16), Math.floor(r() * 16), 1, 1, P[1 + (i % 2)]);
  if (kind === 'concrete' || kind === 'tile') { px(0, 0, 16, 1, P[1]); px(0, 0, 1, 16, P[1]); }
  return c;
}
export function flagCanvas() { const c = mk(6, 6); C = c.getContext('2d'); RB.forEach((col, i) => px(0, i, 6, 1, col)); return c; }
export function signCanvas(text, bg, fg) {
  const c = mk(32, 12); C = c.getContext('2d'); px(0, 0, 32, 12, bg); C.fillStyle = fg; C.font = 'bold 9px sans-serif'; C.textAlign = 'center'; C.textBaseline = 'middle'; C.fillText(text, 16, 6.5); return c;
}
// モーダル用の大きなドット絵(上半身)
export function portrait(look, pose, bg) {
  const s = personCanvas(look, pose || 'stand');
  const c = mk(30, 30); const x = c.getContext('2d'); x.fillStyle = bg || '#2a2440'; x.fillRect(0, 0, 30, 30);
  x.drawImage(s, 2, look === 'neon' ? 1 : look === 'aunt' || look === 'drag' ? -1 : -3);
  c.className = 'pxim';
  return c;
}
export { RB };
