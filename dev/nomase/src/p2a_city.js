
beginStage('city');
// =====================================================================
//  街の設計図(実際の二丁目の道の並びを簡略化)
//  北 = -Z(靖国通り) / 南 = +Z(新宿通り) / 西 = -X(御苑大通り)
//  1単位 ≒ 0.8m。キャラの身長 ≒ 2.2単位、ビル1フロア ≒ 4単位
// =====================================================================
const XR = [
  { c: -60, w: 20, sw: 4, name: '御苑大通り', art: true },
  { c: -28, w: 6, sw: 0 },
  { c: 0, w: 9, sw: 2, name: '仲通り' },
  { c: 28, w: 6, sw: 0 },
  { c: 54, w: 8, sw: 1.5 },
];
const ZR = [
  { c: -80, w: 22, sw: 4, name: '靖国通り', art: true },
  { c: -40, w: 6, sw: 0 },
  { c: -2, w: 14, sw: 3, name: '二丁目大通り', blvd: true },
  { c: 36, w: 6, sw: 0 },
  { c: 78, w: 20, sw: 4, name: '新宿通り', art: true },
];
const BOUND = { x0: -70, x1: 58, z0: -91, z1: 88 }; // 街を作り終えたら新宿御苑まで広げる(z1=230)
const TOWER_MAT = new THREE.MeshBasicMaterial({ color: 0x141020, fog: false });
const BLOCKS = [];
for (let i = 0; i < XR.length - 1; i++) for (let j = 0; j < ZR.length - 1; j++) {
  BLOCKS.push({ i, j, x0: XR[i].c + XR[i].w / 2, x1: XR[i + 1].c - XR[i + 1].w / 2, z0: ZR[j].c + ZR[j].w / 2, z1: ZR[j + 1].c - ZR[j + 1].w / 2 });
}
const inRect = (x, z, r, pad = 0) => x > r.x0 - pad && x < r.x1 + pad && z > r.z0 - pad && z < r.z1 + pad;
function roadAt(x, z) {
  for (const r of XR) if (Math.abs(x - r.c) <= r.w / 2) return r;
  for (const r of ZR) if (Math.abs(z - r.c) <= r.w / 2) return r;
  return null;
}

// ---------------------------------------------------------------------
//  当たり判定の立体(建物・歩道・階段・歩道橋・車など)
// ---------------------------------------------------------------------
const VOLS = [], GRID = new Map(), CELL = 8, EMPTY = [];
const gk = (i, j) => i * 1000 + j;
function addVol(x0, x1, z0, z1, top, y0 = 0, tag = '') {
  const v = { x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1), top, y0, tag, stamp: 0 };
  VOLS.push(v);
  for (let i = Math.floor(v.x0 / CELL); i <= Math.floor(v.x1 / CELL); i++) for (let j = Math.floor(v.z0 / CELL); j <= Math.floor(v.z1 / CELL); j++) {
    const k = gk(i, j); let a = GRID.get(k); if (!a) GRID.set(k, (a = [])); a.push(v);
  }
  return v;
}
const volsAt = (x, z) => GRID.get(gk(Math.floor(x / CELL), Math.floor(z / CELL))) || EMPTY;
let STAMP = 1;
function volsIn(x0, x1, z0, z1) {
  STAMP++; const out = [];
  for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) for (let j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j++) {
    const a = GRID.get(gk(i, j)); if (!a) continue;
    for (const v of a) if (v.stamp !== STAMP) { v.stamp = STAMP; out.push(v); }
  }
  return out;
}
const topAt = (v, x, z) => (typeof v.top === 'number' ? v.top : v.top(clamp(x, v.x0, v.x1), clamp(z, v.z0, v.z1)));
// 地面が下がっている所(駅の地下通路など)
const UNDER = [];
function groundAt(x, z) { for (const r of UNDER) if (x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) return r.y; return 0; }
function surfaceAt(x, z, y) {
  let s = UNDER.length ? groundAt(x, z) : 0;
  for (const v of volsAt(x, z)) {
    if (x < v.x0 || x > v.x1 || z < v.z0 || z > v.z1 || v.tag === 'water') continue;
    const t = topAt(v, x, z);
    if (t <= y + STEP && t > s) s = t;
  }
  return s;
}
function pointBlocked(x, y, z) {
  if (y < (UNDER.length ? groundAt(x, z) : 0)) return true;
  for (const v of volsAt(x, z)) {
    if (x < v.x0 || x > v.x1 || z < v.z0 || z > v.z1) continue;
    if (y >= v.y0 && y <= topAt(v, x, z)) return true;
  }
  return false;
}
function los3(ax, ay, az, bx, by, bz, stepLen = 0.6) {
  const dx = bx - ax, dy = by - ay, dz = bz - az, L = Math.hypot(dx, dy, dz), n = Math.ceil(L / stepLen);
  for (let k = 1; k < n; k++) { const t = k / n; if (pointBlocked(ax + dx * t, ay + dy * t, az + dz * t)) return false; }
  return true;
}
// キャラ(円柱)を立体から押し出す
function resolveChar(p, r = 0.45) {
  for (let it = 0; it < 2; it++) {
    for (const v of volsIn(p.x - r, p.x + r, p.z - r, p.z + r)) {
      const cx = clamp(p.x, v.x0, v.x1), cz = clamp(p.z, v.z0, v.z1);
      const dx = p.x - cx, dz = p.z - cz, d2 = dx * dx + dz * dz;
      if (d2 >= r * r) continue;
      if (!(topAt(v, cx, cz) > p.y + STEP && v.y0 < p.y + 1.9)) continue;
      if (d2 > 1e-8) { const d = Math.sqrt(d2); p.x = cx + dx / d * r; p.z = cz + dz / d * r; }
      else {
        const l = p.x - v.x0, rr = v.x1 - p.x, t = p.z - v.z0, bb = v.z1 - p.z, m = Math.min(l, rr, t, bb);
        if (m === l) p.x = v.x0 - r; else if (m === rr) p.x = v.x1 + r; else if (m === t) p.z = v.z0 - r; else p.z = v.z1 + r;
      }
    }
  }
  p.x = clamp(p.x, BOUND.x0 + r, BOUND.x1 - r);
  p.z = clamp(p.z, BOUND.z0 + r, BOUND.z1 - r);
}
function followGround(p, dt) {
  const s = surfaceAt(p.x, p.z, p.y);
  if (p.y - s <= 0.6 && (p.vy || 0) <= 0) { p.y = s; p.vy = 0; }
  else { p.vy = (p.vy || 0) - 25 * dt; p.y += p.vy * dt; if (p.y <= s) { p.y = s; p.vy = 0; } }
}

// ---------------------------------------------------------------------
//  まとめて描くための入れ物(描画の回数を減らしてスマホでも軽く)
// ---------------------------------------------------------------------
const BAG = new Map();
function bag(key, geo) { if (!BAG.has(key)) BAG.set(key, []); BAG.get(key).push(geo); }
function colorize(geo, col) {
  const c = new THREE.Color(col), n = geo.attributes.position.count, arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
  geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return geo;
}
function box(key, w, h, d, x, y, z, col, ry = 0) {
  const g = new THREE.BoxGeometry(w, h, d); if (ry) g.rotateY(ry); g.translate(x, y, z); bag(key, colorize(g, col));
}
function cyl(key, rt, rb, h, x, y, z, col, seg = 8) {
  const g = new THREE.CylinderGeometry(rt, rb, h, seg); g.translate(x, y, z); bag(key, colorize(g, col));
}
// 板(看板など):中心c、外向きの法線n、幅w・高さh、テクスチャ上の範囲uv
const QUADS = new Map();
function quad(key, cx, cy, cz, nx, nz, w, h, uv, col = 0xffffff) {
  if (!QUADS.has(key)) QUADS.set(key, { p: [], u: [], c: [], i: [] });
  const q = QUADS.get(key), base = q.p.length / 3;
  const rx = nz, rz = -nx; // 見る人から見て右向き
  const hw = w / 2, hh = h / 2;
  const pts = [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]];
  for (const [a, b] of pts) q.p.push(cx + rx * a, cy + b, cz + rz * a);
  const [u0, v0, u1, v1] = uv || [0, 0, 1, 1];
  q.u.push(u0, v0, u1, v0, u1, v1, u0, v1);
  const c = new THREE.Color(col); for (let k = 0; k < 4; k++) q.c.push(c.r, c.g, c.b);
  q.i.push(base, base + 1, base + 2, base, base + 2, base + 3);
}
// 床に貼る板(上向き)
function floorQuad(key, x0, z0, x1, z1, y, uv, col = 0xffffff) {
  if (!QUADS.has(key)) QUADS.set(key, { p: [], u: [], c: [], i: [] });
  const q = QUADS.get(key), base = q.p.length / 3;
  q.p.push(x0, y, z1, x1, y, z1, x1, y, z0, x0, y, z0);
  if (uv && uv.length === 8) q.u.push(...uv);
  else { const [u0, v0, u1, v1] = uv || [0, 0, 1, 1]; q.u.push(u0, v0, u1, v0, u1, v1, u0, v1); }
  const c = new THREE.Color(col); for (let k = 0; k < 4; k++) q.c.push(c.r, c.g, c.b);
  q.i.push(base, base + 1, base + 2, base, base + 2, base + 3);
}
function flushQuads(key, material, order = 0) {
  const q = QUADS.get(key); if (!q || !q.i.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(q.p, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(q.u, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(q.c, 3));
  g.setIndex(q.i); g.computeVertexNormals();
  const m = new THREE.Mesh(g, material); m.renderOrder = order; scene.add(m); QUADS.delete(key);
  return m;
}
function flushBag(key, material) {
  let list = BAG.get(key); if (!list || !list.length) return null;
  if (list.some((g) => !g.index) && list.some((g) => g.index)) list = list.map((g) => (g.index ? g.toNonIndexed() : g));
  const m = new THREE.Mesh(mergeGeometries(list, false), material); scene.add(m); BAG.delete(key);
  return m;
}

// ---------------------------------------------------------------------
//  文字の描き方
// ---------------------------------------------------------------------
function fitText(g, text, x, y, maxW, size, font, weight = '800') {
  let s = size; g.font = `${weight} ${s}px ${font}`;
  while (g.measureText(text).width > maxW && s > 7) { s -= 1; g.font = `${weight} ${s}px ${font}`; }
  g.fillText(text, x, y);
  return s;
}
function vText(g, text, cx, cy, maxH, size, font, weight = '800', maxW = 999) {
  const chars = [...text.replace(/\s+/g, '')];
  const n = chars.length; if (!n) return;
  const step = Math.min(size * 1.06, maxH / n), fs = Math.min(size, step * 0.98, maxW);
  g.font = `${weight} ${fs}px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  chars.forEach((ch, i) => g.fillText(ch === 'ー' ? '|' : ch, cx, cy + (i - (n - 1) / 2) * step));
}
function glowText(g, color, blur, fn) { g.save(); g.shadowColor = color; g.shadowBlur = blur; fn(); g.restore(); fn(); }
function noiseFill(g, x, y, w, h, base, amt = 18, n = 400) {
  g.fillStyle = base; g.fillRect(x, y, w, h);
  for (let i = 0; i < n; i++) { const v = (srand() - 0.5) * amt; g.fillStyle = `rgba(${v > 0 ? 255 : 0},${v > 0 ? 255 : 0},${v > 0 ? 255 : 0},${Math.abs(v) / 255})`; g.fillRect(x + srand() * w, y + srand() * h, 1 + srand() * 3, 1 + srand() * 3); }
}

// ---------------------------------------------------------------------
//  店の名前(すべて架空)
// ---------------------------------------------------------------------
const BAR_NAMES = ['BAR 蒼', 'Bar 縁', 'BAR 灯', 'BAR 漢', 'BAR 雄', 'Bar Kai', 'BAR 夜鷹', 'Bar Lantern', 'BAR 楽園', 'Bar 熊ノ巣', 'BAR 兄ちゃん', 'Bar 夢見草', 'BAR 月光', 'Bar Hornet', 'BAR 鉄', 'Bar 紅', 'BAR 楓', 'Bar Mirage', 'BAR 汐', 'Bar 晴', 'BAR 胡桃', 'Bar Velvet', 'BAR 夜桜', 'Bar 七色', 'BAR 雅', 'Bar Hideout', 'BAR 岬', 'BAR 炎', 'Bar 群青', 'BAR 獅子', 'Bar Pocket', 'BAR 弥生', 'Bar 椿', 'BAR 剛', 'Bar Cabin', 'BAR 虎ノ穴', 'Bar 和', 'BAR 陽だまり', 'Bar Ten', 'BAR 波止場'];
const SNACK_NAMES = ['スナック 千鶴', 'スナック 由美', 'スナック あけみ', 'スナック 小夜', 'スナック 蘭', 'スナック 茉莉', 'スナック 静香', 'スナック 夕子'];
const CLUB_NAMES = ['CLUB 夜光', 'CLUB NEO', 'CLUB AXIS', 'CLUB ORBIT', 'CLUB 蜃気楼', 'CLUB PRISM'];
const IZAKAYA_NAMES = ['居酒屋 二丁目酒場', '焼鳥 とり政', '大衆酒場 まる八', 'もつ焼 だるま', '串揚げ 串乃助', '炉端 いろり', 'おでん 千代'];
const SHOP_NAMES2 = [['24h ニチョーマート', '#2a8f5a'], ['ドラッグ ニコニコ', '#d8342e'], ['新宿ハウス 不動産', '#2a5fa8'], ['コインランドリー', '#3aa0d8'], ['カフェ 夜更かし', '#6b4a2e'], ['金券ショップ 大黒', '#c8a020'], ['タバコ・酒 まつや', '#a83a2a'], ['ネットカフェ 夜鳥', '#4a3aa8']];
const KARAOKE_NAMES = ['カラオケ 唄の森', 'カラオケ ひびき', 'カラオケ マイク堂'];
const RAMEN_NAMES = ['ラーメン 夜鳴き屋', '中華そば 丸福', 'つけ麺 二丁目'];
const BLDG_NAMES = ['第一天野ビル', '新宿ロイヤルビル', '第3丸山ビル', 'ニュー仲通りビル', '千草ビル', '第2大和ビル', '新宿サンライズビル', '朝日ビル', '第5ミナミビル', '花園会館', '共栄ビル', '新宿パレス'];
const PANEL_COLS = [['#fbfaf0', '#c0182a'], ['#ffe14f', '#1a1a1a'], ['#ff8fc8', '#ffffff'], ['#141414', '#ff5fb0'], ['#d63a3a', '#ffffff'], ['#2f5fc8', '#ffffff'], ['#6a35c8', '#ffe14f'], ['#fbfaf0', '#1a3a8a'], ['#141414', '#5ff0ff'], ['#2fb5a8', '#ffffff'], ['#f7f0e0', '#5a2a10'], ['#141414', '#ffd24d']];
const nameIdx = { bar: 0, snack: 0, club: 0, iz: 0 };
const nextName = (k, arr) => arr[(nameIdx[k] = (nameIdx[k] + 1) % arr.length)];

// ---------------------------------------------------------------------
//  ホテル(酔いが完全にさめる場所)の場所
// ---------------------------------------------------------------------
const HOTELS = [
  { name: 'HOTEL ルミエール', x: -4.5, z: -22, nx: 1, nz: 0, price: ['3,980', '6,980'] },
  { name: 'HOTEL 虹', x: 4.5, z: 54, nx: -1, nz: 0, price: ['4,500', '7,800'] },
  { name: 'HOTEL 夜明け', x: -31, z: 18, nx: 1, nz: 0, price: ['3,500', '5,900'] },
  { name: 'HOTEL ひと休み', x: 40, z: 33, nx: 0, nz: 1, price: ['2,980', '5,500'] },
  { name: 'HOTEL 二丁目', x: 50, z: -58, nx: 1, nz: 0, price: ['4,200', '8,500'] },
].map((h) => ({ ...h, closed: 0, assigned: false }));
const nearHotelDoor = (x, z, r = 3.2) => HOTELS.some((h) => Math.hypot(h.x - x, h.z - z) < r);

// ---------------------------------------------------------------------
//  テクスチャ:ビルの壁(窓)
// ---------------------------------------------------------------------
const FACADES = [
  { name: 'beige', wall: '#a8957c', frame: '#c8c0b0', tile: true },
  { name: 'white', wall: '#c9c5bc', frame: '#e8e6e0', tile: true },
  { name: 'concrete', wall: '#7f7f86', frame: '#a0a0a8', tile: false },
  { name: 'brick', wall: '#6e4434', frame: '#b8a898', tile: true },
  { name: 'dark', wall: '#3a3d48', frame: '#6a6e7a', ribbon: true },
  { name: 'rose', wall: '#9c7480', frame: '#d8c0c8', tile: true },
];
const LIT = ['#ffd890', '#ffe8b8', '#fff4e0', '#ff9ad0', '#b8d8ff', '#ffc070'];
for (const F of FACADES) {
  const draw = (g, emi) => {
    const S = 256, cw = S / 4, fh = S / 4;
    if (!emi) {
      noiseFill(g, 0, 0, S, S, F.wall, 26, 1200);
      if (F.tile) { g.strokeStyle = 'rgba(0,0,0,.12)'; g.lineWidth = 1; for (let y = 0; y < S; y += 6) { g.beginPath(); g.moveTo(0, y); g.lineTo(S, y); g.stroke(); } }
      // 汚れの筋
      for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(0,0,0,.07)'; g.fillRect(srand() * S, 0, 2 + srand() * 4, S); }
    } else { g.fillStyle = '#000'; g.fillRect(0, 0, S, S); }
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
      const x = c * cw, y = r * fh;
      const wx = x + (F.ribbon ? 2 : 9), wy = y + 14, ww = F.ribbon ? cw - 4 : cw - 18, wh = fh - 30;
      const lit = srand() < 0.42, col = spick(LIT);
      if (!emi) {
        g.fillStyle = F.frame; g.fillRect(wx - 3, wy - 3, ww + 6, wh + 6);
        const gr = g.createLinearGradient(wx, wy, wx + ww, wy + wh); gr.addColorStop(0, '#1d2638'); gr.addColorStop(1, '#2e3a52');
        g.fillStyle = gr; g.fillRect(wx, wy, ww, wh);
        g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(wx + 3, wy + 3, ww * 0.35, wh - 6);
        g.fillStyle = F.frame; g.fillRect(wx + ww / 2 - 1, wy, 2, wh);
        g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(wx - 4, wy + wh + 3, ww + 8, 3); // 窓台の影
      }
      if (emi && lit) {
        g.fillStyle = col; g.fillRect(wx, wy, ww, wh);
        if (srand() < 0.5) { g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(wx, wy, ww * srnd(0.2, 0.5), wh); } // カーテン
        g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(wx + ww / 2 - 1, wy, 2, wh);
      }
    }
  };
  F.map = canvasTex(256, 256, (g) => draw(g, false));
  F.emi = canvasTex(256, 256, (g) => draw(g, true));
  for (const t of [F.map, F.emi]) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  F.mat = new THREE.MeshLambertMaterial({ map: F.map, emissive: 0xffffff, emissiveMap: F.emi, emissiveIntensity: 0.95 });
  F.geos = [];
}
const FLOOR_H = 4, SHOP_H = 4.3, TILE_W = 12, TILE_H = 16;
function addBuildingBox(F, x0, x1, z0, z1, h, y0 = 0) {
  const w = x1 - x0, d = z1 - z0, hb = h;
  h = hb - y0;
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv, pos = g.attributes.position;
  const du = Math.floor(srand() * 4) / 4, dv = Math.floor(srand() * 4) / 4;
  for (let i = 0; i < uv.count; i++) {
    const face = Math.floor(i / 4); // 0:+x 1:-x 2:+y 3:-y 4:+z 5:-z
    const y = pos.getY(i) + h / 2 + y0;
    let u;
    if (face <= 1) u = (pos.getZ(i) + d / 2) / TILE_W; else if (face >= 4) u = (pos.getX(i) + w / 2) / TILE_W; else u = uv.getX(i) * 0.2;
    const v = face === 2 || face === 3 ? uv.getY(i) * 0.2 : (y - SHOP_H) / TILE_H;
    uv.setXY(i, u + du, v + dv);
  }
  g.translate((x0 + x1) / 2, y0 + h / 2, (z0 + z1) / 2);
  F.geos.push(g);
}

// ---------------------------------------------------------------------
//  テクスチャ:店先(1階)— 384×192の絵を並べた大きな1枚
// ---------------------------------------------------------------------
const SF = { W: 384, H: 192, cols: 8, rows: 7 };
const SF_KINDS = ['bar', 'bar', 'stair', 'bar', 'snack', 'izakaya', 'stair', 'club', 'bar', 'glass', 'karaoke', 'ramen', 'shutter', 'stair', 'bar', 'snack'];
const sfCells = { bar: [], snack: [], stair: [], izakaya: [], club: [], glass: [], karaoke: [], ramen: [], shutter: [], hotel: [] };
const atlasUV = (A, idx) => {
  const c = idx % A.cols, r = Math.floor(idx / A.cols), W = A.cols * A.W, H = A.rows * A.H;
  return [(c * A.W + 1) / W, 1 - ((r + 1) * A.H - 1) / H, ((c + 1) * A.W - 1) / W, 1 - (r * A.H + 1) / H];
};
function drawFascia(g, x, y, w, h, bg, fg, text, font, glow) {
  g.fillStyle = '#111'; g.fillRect(x, y, w, h);
  const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, bg); gr.addColorStop(1, shade(bg, -0.18));
  g.fillStyle = gr; g.fillRect(x + 3, y + 3, w - 6, h - 6);
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  if (glow) glowText(g, fg, 12, () => fitText(g, text, x + w / 2, y + h / 2 + 2, w - 24, h * 0.72, font, '900'));
  else fitText(g, text, x + w / 2, y + h / 2 + 2, w - 24, h * 0.72, font, '900');
}
function shade(hex, amt) {
  const c = new THREE.Color(hex); const hsl = {}; c.getHSL(hsl); c.setHSL(hsl.h, hsl.s, clamp(hsl.l + amt, 0, 1)); return '#' + c.getHexString();
}
function warmLight(g, x, y, w, h, col = '255,200,130', a = 0.55) {
  const gr = g.createRadialGradient(x + w / 2, y, 2, x + w / 2, y + h * 0.4, Math.max(w, h));
  gr.addColorStop(0, `rgba(${col},${a})`); gr.addColorStop(1, `rgba(${col},0)`);
  g.fillStyle = gr; g.fillRect(x, y, w, h);
}
function drawStorefront(g, ox, oy, kind, opt = {}) {
  const W = SF.W, H = SF.H, FH = 46;
  g.save(); g.beginPath(); g.rect(ox, oy, W, H); g.clip();
  const by = oy + FH, bh = H - FH;
  if (kind === 'bar') {
    const name = nextName('bar', BAR_NAMES), [bg, fg] = spick(PANEL_COLS);
    noiseFill(g, ox, by, W, bh, spick(['#2a2420', '#1e1c22', '#3a2e26', '#24262a']), 20, 500);
    // 石張り
    g.strokeStyle = 'rgba(255,255,255,.06)'; for (let y = by + 18; y < oy + H; y += 22) { g.beginPath(); g.moveTo(ox, y); g.lineTo(ox + W, y); g.stroke(); }
    const dx = ox + srnd(60, W - 150);
    warmLight(g, dx - 40, by, 170, bh, '255,190,120', 0.5);
    g.fillStyle = '#4a2c18'; g.fillRect(dx, by + 26, 88, bh - 26);
    g.fillStyle = '#5e3a20'; for (let k = 0; k < 4; k++) g.fillRect(dx + 6, by + 34 + k * 26, 76, 20);
    g.fillStyle = '#ffcf7a'; g.fillRect(dx + 30, by + 48, 28, 20); // 小窓
    g.fillStyle = '#d8b060'; g.fillRect(dx + 74, by + 90, 6, 18);
    // 小さな看板
    g.fillStyle = bg; g.fillRect(dx + 96, by + 40, 54, 34); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    fitText(g, name.replace(/^(BAR|Bar) /, ''), dx + 123, by + 58, 48, 18, FONT_M, '900');
    // 植木
    g.fillStyle = '#1e3a1e'; g.beginPath(); g.arc(ox + 30, oy + H - 34, 22, 0, Math.PI * 2); g.fill(); g.fillStyle = '#3a2a1a'; g.fillRect(ox + 18, oy + H - 22, 24, 22);
    drawFascia(g, ox, oy, W, FH, bg, fg, name, srand() < 0.5 ? FONT_M : FONT, bg === '#141414');
  } else if (kind === 'snack') {
    const name = nextName('snack', SNACK_NAMES);
    noiseFill(g, ox, by, W, bh, '#2a1a26', 16, 400);
    const dx = ox + srnd(80, W - 160);
    warmLight(g, dx - 30, by, 150, bh, '255,120,200', 0.45);
    g.fillStyle = '#5a1a3a'; g.fillRect(dx, by + 24, 84, bh - 24);
    g.fillStyle = 'rgba(255,255,255,.12)';
    for (let yy = by + 34; yy < oy + H - 6; yy += 16) for (let xx = dx + 8; xx < dx + 80; xx += 16) { g.beginPath(); g.arc(xx, yy, 3, 0, 7); g.fill(); }
    g.fillStyle = '#e8c070'; g.fillRect(dx + 70, by + 80, 5, 20);
    g.fillStyle = '#c050ff'; g.beginPath(); g.arc(dx + 120, by + 40, 10, 0, 7); g.fill();
    drawFascia(g, ox, oy, W, FH, '#ff8fc8', '#5a0a3a', name, FONT_M, false);
  } else if (kind === 'stair') {
    const bname = spick(BLDG_NAMES);
    noiseFill(g, ox, by, W, bh, spick(['#8a8278', '#6e6a66', '#9a9088']), 24, 600);
    const sx = ox + srnd(30, W - 210);
    // 階段の入口
    const gr = g.createLinearGradient(0, by, 0, oy + H); gr.addColorStop(0, '#ffe0a8'); gr.addColorStop(1, '#b8844a');
    g.fillStyle = '#222'; g.fillRect(sx - 4, by + 10, 98, bh - 10);
    g.fillStyle = gr; g.fillRect(sx, by + 14, 90, bh - 14);
    g.strokeStyle = 'rgba(80,40,10,.55)'; g.lineWidth = 3;
    for (let k = 0; k < 7; k++) { const yy = oy + H - 10 - k * 14; g.beginPath(); g.moveTo(sx + 10 + k * 4, yy); g.lineTo(sx + 80 - k * 4, yy); g.stroke(); }
    // テナントの案内板
    const tx = sx + 110; g.fillStyle = '#1a1a1a'; g.fillRect(tx, by + 14, 96, bh - 24);
    for (let k = 0; k < 6; k++) {
      const [pb, pf] = spick(PANEL_COLS); g.fillStyle = pb; g.fillRect(tx + 4, by + 18 + k * 19, 88, 16);
      g.fillStyle = pf; g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = `800 10px ${FONT}`; g.fillText(`${6 - k}F`, tx + 7, by + 27 + k * 19);
      fitText(g, spick(BAR_NAMES.concat(SNACK_NAMES)), tx + 26, by + 27 + k * 19, 62, 11, FONT, '800');
    }
    // 郵便受け
    g.fillStyle = '#5a5a60'; g.fillRect(tx + 110, by + 70, 50, 40); g.strokeStyle = '#333'; g.lineWidth = 1;
    for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(tx + 110, by + 80 + k * 10); g.lineTo(tx + 160, by + 80 + k * 10); g.stroke(); }
    g.fillStyle = '#d8d4c8'; g.fillRect(ox, oy, W, FH); g.fillStyle = '#3a3a3a'; g.textAlign = 'center'; g.textBaseline = 'middle';
    fitText(g, bname, ox + W / 2, oy + FH / 2 + 1, W - 40, 26, FONT_M, '900');
  } else if (kind === 'izakaya') {
    const name = nextName('iz', IZAKAYA_NAMES);
    noiseFill(g, ox, by, W, bh, '#4a2e1a', 18, 400);
    g.fillStyle = '#6a4224'; for (let xx = ox + 4; xx < ox + W; xx += 10) g.fillRect(xx, by, 5, bh); // 格子
    warmLight(g, ox + W * 0.3, by, W * 0.4, bh, '255,180,100', 0.5);
    // のれん
    const nx0 = ox + W * 0.28, nw = W * 0.44; g.fillStyle = '#1e2a52'; for (let k = 0; k < 4; k++) g.fillRect(nx0 + k * nw / 4 + 2, by + 4, nw / 4 - 4, 70);
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 34px ${FONT_M}`; g.fillText('酒', nx0 + nw / 2, by + 40);
    // 提灯
    for (const lx of [ox + 40, ox + W - 40]) {
      glowText(g, '#ff5030', 18, () => { g.fillStyle = '#e8402a'; g.beginPath(); g.ellipse(lx, by + 44, 22, 30, 0, 0, 7); g.fill(); });
      g.fillStyle = '#1a1a1a'; g.fillRect(lx - 14, by + 12, 28, 6); g.fillRect(lx - 14, by + 70, 28, 6);
      g.fillStyle = '#fff'; vText(g, srand() < 0.5 ? '焼鳥' : '酒処', lx, by + 44, 44, 20, FONT_M, '900');
    }
    g.fillStyle = '#2a1608'; g.fillRect(ox, oy, W, FH); g.fillStyle = '#f4e8d0'; g.textAlign = 'center'; g.textBaseline = 'middle';
    fitText(g, name, ox + W / 2, oy + FH / 2 + 2, W - 30, 32, FONT_M, '900');
  } else if (kind === 'club') {
    const name = nextName('club', CLUB_NAMES), nc = spick(['#5ff0ff', '#ff4fd8', '#b07bff', '#ffe14f']);
    g.fillStyle = '#0e0c14'; g.fillRect(ox, by, W, bh);
    const dx = ox + W / 2 - 50;
    g.fillStyle = '#1e1a2a'; g.fillRect(dx, by + 20, 100, bh - 20);
    g.strokeStyle = nc; g.lineWidth = 3; glowText(g, nc, 14, () => g.strokeRect(dx - 6, by + 14, 112, bh - 10));
    g.fillStyle = '#2a2236'; g.fillRect(ox + 20, by + 30, 70, 96); g.fillRect(ox + W - 90, by + 30, 70, 96);
    g.fillStyle = nc; g.textAlign = 'center'; g.textBaseline = 'middle';
    fitText(g, 'TONIGHT', ox + 55, by + 50, 64, 14, FONT, '900'); fitText(g, 'DJ NIGHT', ox + 55, by + 74, 64, 13, FONT, '800'); fitText(g, 'OPEN 22:00', ox + W - 55, by + 60, 64, 12, FONT, '800');
    g.fillStyle = '#08060c'; g.fillRect(ox, oy, W, FH);
    g.fillStyle = nc; glowText(g, nc, 16, () => fitText(g, name, ox + W / 2, oy + FH / 2 + 2, W - 40, 32, FONT, '900'));
  } else if (kind === 'glass') {
    const [name, col] = SHOP_NAMES2[(srand() * SHOP_NAMES2.length) | 0];
    const gr = g.createLinearGradient(0, by, 0, oy + H); gr.addColorStop(0, '#fffbe8'); gr.addColorStop(1, '#e8e0c8');
    g.fillStyle = gr; g.fillRect(ox, by, W, bh);
    for (let r = 0; r < 4; r++) for (let k = 0; k < 18; k++) { g.fillStyle = `hsl(${srand() * 360},60%,${50 + srand() * 20}%)`; g.fillRect(ox + 10 + k * 20, by + 20 + r * 30, 14, 18); }
    g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(ox, by, W, 10);
    g.strokeStyle = '#8a8a90'; g.lineWidth = 5; for (const xx of [ox + 4, ox + W * 0.33, ox + W * 0.66, ox + W - 4]) { g.beginPath(); g.moveTo(xx, by); g.lineTo(xx, oy + H); g.stroke(); }
    g.fillStyle = col; g.fillRect(ox, oy, W, FH); g.fillStyle = '#fff'; g.fillRect(ox, oy + FH - 7, W, 4);
    g.textAlign = 'center'; g.textBaseline = 'middle'; fitText(g, name, ox + W / 2, oy + FH / 2, W - 30, 28, FONT, '900');
  } else if (kind === 'karaoke') {
    const name = KARAOKE_NAMES[(srand() * KARAOKE_NAMES.length) | 0];
    const gr = g.createLinearGradient(ox, 0, ox + W, 0); gr.addColorStop(0, '#ff4f9a'); gr.addColorStop(0.5, '#ffb03a'); gr.addColorStop(1, '#4fa0ff');
    g.fillStyle = '#1a1020'; g.fillRect(ox, by, W, bh);
    g.fillStyle = '#fff6e0'; g.fillRect(ox + W * 0.3, by + 16, W * 0.4, bh - 16);
    g.fillStyle = '#ffe14f'; g.fillRect(ox + 16, by + 20, 90, 110); g.fillStyle = '#d8342e'; g.textAlign = 'center'; g.textBaseline = 'middle';
    fitText(g, '60分', ox + 61, by + 50, 80, 26, FONT, '900'); fitText(g, '¥500〜', ox + 61, by + 90, 80, 26, FONT, '900');
    g.fillStyle = '#4fa0ff'; g.fillRect(ox + W - 106, by + 20, 90, 110); g.fillStyle = '#fff'; fitText(g, '飲み放題', ox + W - 61, by + 60, 80, 20, FONT, '900'); fitText(g, 'あり', ox + W - 61, by + 92, 80, 20, FONT, '900');
    g.fillStyle = gr; g.fillRect(ox, oy, W, FH); g.fillStyle = '#fff';
    glowText(g, '#fff', 8, () => fitText(g, name, ox + W / 2, oy + FH / 2 + 2, W - 30, 32, FONT_R, '900'));
  } else if (kind === 'ramen') {
    const name = RAMEN_NAMES[(srand() * RAMEN_NAMES.length) | 0];
    g.fillStyle = '#3a2a1e'; g.fillRect(ox, by, W, bh);
    g.fillStyle = '#ffeec8'; g.fillRect(ox + 20, by + 14, W - 40, bh - 30);
    g.fillStyle = '#c8281e'; for (let k = 0; k < 4; k++) g.fillRect(ox + W * 0.3 + k * W * 0.1 + 2, by + 4, W * 0.1 - 4, 60);
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 22px ${FONT_M}`; g.fillText('らーめん', ox + W / 2, by + 34);
    g.fillStyle = '#ffd21f'; g.fillRect(ox, oy, W, FH); g.fillStyle = '#c8281e'; fitText(g, name, ox + W / 2, oy + FH / 2 + 2, W - 30, 30, FONT_M, '900');
  } else if (kind === 'shutter') {
    g.fillStyle = '#6e7076'; g.fillRect(ox, by, W, bh);
    for (let y = by; y < oy + H; y += 6) { g.fillStyle = y % 12 ? '#7c7e84' : '#5e6066'; g.fillRect(ox, y, W, 3); }
    g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(ox, oy + H - 12, W, 12);
    if (srand() < 0.6) { g.fillStyle = '#fff'; g.fillRect(ox + W * 0.4, by + 50, 80, 50); g.fillStyle = '#c0182a'; g.textAlign = 'center'; g.textBaseline = 'middle'; fitText(g, 'テナント募集', ox + W * 0.4 + 40, by + 66, 72, 13, FONT, '900'); g.fillStyle = '#333'; fitText(g, '新宿ハウス', ox + W * 0.4 + 40, by + 86, 72, 11, FONT, '800'); }
    g.fillStyle = '#4a4a4e'; g.fillRect(ox, oy, W, FH); g.fillStyle = '#8a8a8e'; g.textAlign = 'center'; g.textBaseline = 'middle';
    fitText(g, spick(BLDG_NAMES), ox + W / 2, oy + FH / 2 + 1, W - 40, 22, FONT_M, '800');
  } else if (kind === 'hotel') {
    const h = opt.hotel;
    noiseFill(g, ox, by, W, bh, '#5a3a44', 18, 400);
    warmLight(g, ox + W * 0.2, by, W * 0.6, bh, '255,140,200', 0.55);
    const dx = ox + W / 2 - 60;
    g.fillStyle = '#2a0e1a'; g.fillRect(dx, by + 12, 120, bh - 12);
    g.fillStyle = '#ff9ad6'; for (let k = 0; k < 8; k++) g.fillRect(dx + 4 + k * 14.5, by + 16, 11, bh - 50); // 目隠しのカーテン
    g.fillStyle = '#ffe14f'; g.fillRect(dx, by + 12, 120, 4);
    // 料金表
    const px = ox + W - 104; g.fillStyle = '#fff6f8'; g.fillRect(px, by + 18, 92, 116); g.strokeStyle = '#ff4fb8'; g.lineWidth = 3; g.strokeRect(px, by + 18, 92, 116);
    g.fillStyle = '#c0186a'; g.textAlign = 'center'; g.textBaseline = 'middle';
    fitText(g, 'ご休憩', px + 46, by + 36, 80, 16, FONT, '900'); fitText(g, `${h.price[0]}円〜`, px + 46, by + 58, 84, 18, FONT, '900');
    fitText(g, 'ご宿泊', px + 46, by + 88, 80, 16, FONT, '900'); fitText(g, `${h.price[1]}円〜`, px + 46, by + 110, 84, 18, FONT, '900');
    g.fillStyle = '#d4a85a'; g.fillRect(ox + 14, by + 30, 70, 100); g.fillStyle = '#2a0e1a'; fitText(g, 'WELCOME', ox + 49, by + 60, 62, 13, FONT, '900'); fitText(g, '24h', ox + 49, by + 90, 62, 20, FONT, '900');
    drawFascia(g, ox, oy, W, FH, '#2a0a1a', '#ffd1ec', h.name, FONT_M, true);
  }
  g.restore();
}
const SF_TEX = (() => {
  const cv = document.createElement('canvas'); cv.width = SF.cols * SF.W; cv.height = SF.rows * SF.H;
  const g = cv.getContext('2d');
  let idx = 0;
  // ホテル5軒ぶんは先に確保
  HOTELS.forEach((h) => { const c = idx % SF.cols, r = (idx / SF.cols) | 0; drawStorefront(g, c * SF.W, r * SF.H, 'hotel', { hotel: h }); h.cell = idx; idx++; });
  while (idx < SF.cols * SF.rows) {
    const kind = SF_KINDS[idx % SF_KINDS.length];
    const c = idx % SF.cols, r = (idx / SF.cols) | 0;
    drawStorefront(g, c * SF.W, r * SF.H, kind); sfCells[kind].push(idx); idx++;
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = MAXANI; return t;
})();

// ---------------------------------------------------------------------
//  テクスチャ:袖看板(縦に並ぶテナントの看板)
// ---------------------------------------------------------------------
const VS = { W: 96, H: 768, cols: 16, rows: 2 };
const VS_TEX = canvasTex(VS.W * VS.cols, VS.H * VS.rows, (g) => {
  for (let idx = 0; idx < VS.cols * VS.rows; idx++) {
    const ox = (idx % VS.cols) * VS.W, oy = ((idx / VS.cols) | 0) * VS.H;
    g.fillStyle = '#2a2a30'; g.fillRect(ox, oy, VS.W, VS.H);
    const n = 4 + ((srand() * 4) | 0), ph = (VS.H - 12) / n;
    for (let k = 0; k < n; k++) {
      const [bg, fg] = spick(PANEL_COLS), y = oy + 6 + k * ph;
      const gr = g.createLinearGradient(ox, 0, ox + VS.W, 0); gr.addColorStop(0, shade(bg, -0.1)); gr.addColorStop(0.5, bg); gr.addColorStop(1, shade(bg, -0.1));
      g.fillStyle = gr; g.fillRect(ox + 6, y + 3, VS.W - 12, ph - 6);
      g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'top'; g.font = `800 13px ${FONT}`;
      g.fillText(`${n + 1 - k}F`, ox + VS.W / 2, y + 7);
      const nm = spick(BAR_NAMES.concat(SNACK_NAMES, SNACK_NAMES)).replace(/^(BAR|Bar|スナック) /, '');
      const neon = bg === '#141414';
      const drawIt = () => vText(g, nm, ox + VS.W / 2, y + ph / 2 + 8, ph - 34, 46, srand() < 0.6 ? FONT_M : FONT, '900', 60);
      if (neon) glowText(g, fg, 10, drawIt); else drawIt();
    }
  }
});
// 横長の看板(2〜3階の壁・屋上)
const HS = { W: 512, H: 128, cols: 4, rows: 8 };
const HS_TEX = canvasTex(HS.W * HS.cols, HS.H * HS.rows, (g) => {
  const texts = [];
  for (let k = 0; k < HS.cols * HS.rows; k++) {
    const t = srand();
    if (t < 0.35) texts.push([`${spick(['GAY BAR', 'BAR', 'Bar & Lounge', 'SHOT BAR'])} ${spick(BAR_NAMES).replace(/^(BAR|Bar) /, '')}  ${2 + ((srand() * 4) | 0)}F`, 'box']);
    else if (t < 0.5) texts.push([spick(CLUB_NAMES), 'neon']);
    else if (t < 0.62) texts.push([spick(KARAOKE_NAMES), 'box']);
    else if (t < 0.72) texts.push(['テナント募集 新宿ハウス', 'plain']);
    else if (t < 0.84) texts.push([spick(IZAKAYA_NAMES), 'wood']);
    else texts.push([spick(SNACK_NAMES), 'neon']);
  }
  texts.forEach(([text, style], idx) => {
    const ox = (idx % HS.cols) * HS.W, oy = ((idx / HS.cols) | 0) * HS.H;
    g.save(); g.beginPath(); g.rect(ox, oy, HS.W, HS.H); g.clip();
    g.textAlign = 'center'; g.textBaseline = 'middle';
    if (style === 'box') { const [bg, fg] = spick(PANEL_COLS); g.fillStyle = '#222'; g.fillRect(ox, oy, HS.W, HS.H); g.fillStyle = bg; g.fillRect(ox + 6, oy + 6, HS.W - 12, HS.H - 12); g.fillStyle = fg; fitText(g, text, ox + HS.W / 2, oy + HS.H / 2 + 3, HS.W - 40, 70, srand() < 0.5 ? FONT_M : FONT, '900'); }
    else if (style === 'neon') { const c = spick(['#ff4fd8', '#5ff0ff', '#ffe14f', '#b07bff', '#ff6a5a']); g.fillStyle = '#0c0a12'; g.fillRect(ox, oy, HS.W, HS.H); g.strokeStyle = c; g.lineWidth = 4; glowText(g, c, 14, () => g.strokeRect(ox + 10, oy + 10, HS.W - 20, HS.H - 20)); g.fillStyle = c; glowText(g, c, 18, () => fitText(g, text, ox + HS.W / 2, oy + HS.H / 2 + 3, HS.W - 50, 66, FONT, '900')); }
    else if (style === 'wood') { noiseFill(g, ox, oy, HS.W, HS.H, '#3a2010', 20, 300); g.fillStyle = '#f4e8d0'; fitText(g, text, ox + HS.W / 2, oy + HS.H / 2 + 3, HS.W - 40, 72, FONT_M, '900'); }
    else { g.fillStyle = '#f4f4f0'; g.fillRect(ox, oy, HS.W, HS.H); g.fillStyle = '#c0182a'; fitText(g, text, ox + HS.W / 2, oy + HS.H / 2 + 3, HS.W - 40, 56, FONT, '900'); }
    g.restore();
  });
});
// 置き看板(歩道に立てる光る看板)
const AF = { W: 128, H: 192, cols: 8, rows: 4 };
const AF_TEX = canvasTex(AF.W * AF.cols, AF.H * AF.rows, (g) => {
  for (let idx = 0; idx < AF.cols * AF.rows; idx++) {
    const ox = (idx % AF.cols) * AF.W, oy = ((idx / AF.cols) | 0) * AF.H;
    const [bg, fg] = spick(PANEL_COLS);
    g.fillStyle = '#1a1a1a'; g.fillRect(ox, oy, AF.W, AF.H); g.fillStyle = bg; g.fillRect(ox + 6, oy + 6, AF.W - 12, AF.H - 12);
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    const nm = spick(BAR_NAMES.concat(SNACK_NAMES)).replace(/^(BAR|Bar|スナック) /, '');
    g.font = `800 15px ${FONT}`; g.fillText(srand() < 0.5 ? 'BAR' : 'Snack', ox + AF.W / 2, oy + 24);
    vText(g, nm, ox + AF.W / 2, oy + 96, 100, 40, FONT_M, '900', 70);
    g.font = `900 20px ${FONT}`; g.fillText(`${2 + ((srand() * 5) | 0)}F ↑`, ox + AF.W / 2, oy + AF.H - 26);
  }
});
const STOP_TEX = canvasTex(128, 256, (g) => {
  g.clearRect(0, 0, 128, 256); g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `900 92px ${FONT}`; g.save(); g.scale(1, 1.35); g.fillText('止', 64, 48); g.fillText('ま', 64, 108); g.fillText('れ', 64, 166 / 1.0 - 2); g.restore();
});
const GLOW_TEX = canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.4, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
const FLAG_TEX = canvasTex(64, 48, (g) => { ['#e40303', '#ff8c00', '#ffed00', '#008026', '#004dff', '#750787'].forEach((c, i) => { g.fillStyle = c; g.fillRect(0, i * 8, 64, 8); }); });

// ---------------------------------------------------------------------
//  地面:アスファルト・歩道・白線
// ---------------------------------------------------------------------
const ASPHALT = canvasTex(256, 256, (g) => {
  noiseFill(g, 0, 0, 256, 256, '#2c2c31', 30, 5000);
  for (let k = 0; k < 6; k++) { g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 1; g.beginPath(); let x = srand() * 256, y = srand() * 256; g.moveTo(x, y); for (let s = 0; s < 6; s++) { x += srnd(-20, 20); y += srnd(-20, 20); g.lineTo(x, y); } g.stroke(); }
});
ASPHALT.wrapS = ASPHALT.wrapT = THREE.RepeatWrapping; ASPHALT.repeat.set(90, 90);
const PAVE = canvasTex(128, 128, (g) => {
  g.fillStyle = '#5e5650'; g.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    const v = srnd(-12, 12); g.fillStyle = `rgb(${120 + v},${108 + v},${98 + v})`;
    const off = y % 2 ? 8 : 0; g.fillRect((x * 16 + off) % 128 + 1, y * 16 + 1, 14, 14);
  }
});
PAVE.wrapS = PAVE.wrapT = THREE.RepeatWrapping;
{
  const SPAN = 520;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(SPAN, SPAN), new THREE.MeshLambertMaterial({ map: ASPHALT, color: 0x9a96a4 }));
  ground.rotation.x = -Math.PI / 2; scene.add(ground);
}
const SW_H = 0.15;
const PAVE_MAT = new THREE.MeshLambertMaterial({ map: PAVE, color: 0xb8b0a8 });
function addSidewalk(x0, x1, z0, z1, phys = true) {
  const g = new THREE.BoxGeometry(x1 - x0, SW_H, z1 - z0);
  const uv = g.attributes.uv, pos = g.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (pos.getX(i) + (x0 + x1) / 2) / 4, (pos.getZ(i) + (z0 + z1) / 2) / 4 + pos.getY(i));
  g.translate((x0 + x1) / 2, SW_H / 2, (z0 + z1) / 2);
  bag('sidewalk', g);
  // 縁石
  for (const [a, b, c, d] of [[x0, x1, z0, z0 + 0.25], [x0, x1, z1 - 0.25, z1], [x0, x0 + 0.25, z0, z1], [x1 - 0.25, x1, z0, z1]]) box('props', b - a, SW_H + 0.02, d - c, (a + b) / 2, (SW_H + 0.02) / 2, (c + d) / 2, 0x9c9a96);
  if (phys) addVol(x0, x1, z0, z1, SW_H, 0, 'sw');
}
// 区画を囲む歩道
for (const b of BLOCKS) {
  const r = { x0: b.x0 - XR[b.i].sw, x1: b.x1 + XR[b.i + 1].sw, z0: b.z0 - ZR[b.j].sw, z1: b.z1 + ZR[b.j + 1].sw };
  if (r.x1 - r.x0 > b.x1 - b.x0 || r.z1 - r.z0 > b.z1 - b.z0) addSidewalk(r.x0, r.x1, r.z0, r.z1);
}
// 外側の歩道(エリアの外まで続いて見える)
addSidewalk(-70, -66, -250, 88, false); addVol(-70, -66, BOUND.z0, BOUND.z1, SW_H, 0, 'sw');
addSidewalk(-54, -50, -250, -91, false);
addSidewalk(-250, -70, -91, -87, false); addSidewalk(-50, 250, -91, -87, false); addVol(-70, 58, -91, -87, SW_H, 0, 'sw');
addSidewalk(-250, -70, 84, 88, false); addSidewalk(-50, 250, 84, 88, false); addVol(-70, 58, 84, 88, SW_H, 0, 'sw');
addSidewalk(56.5, 58, -69, 68, true);
addSidewalk(58, 250, -73, -69, false); addSidewalk(58, 250, 68, 72, false);
addSidewalk(-250, -70, -73, -69, false); addSidewalk(-250, -70, 68, 72, false);

// 白線・横断歩道・止まれ
const LINE = 0xd8d8d0, YEL = 0xe8b830;
const mark = (x0, z0, x1, z1, col = LINE) => floorQuad('marks', x0, z0, x1, z1, 0.02, null, col);
{
  const far = 250;
  // 幹線道路の車線
  for (const r of [XR[0]]) {
    const cw = r.w - r.sw * 2, x0 = r.c - cw / 2;
    const zf = 73;
    mark(r.c - 0.25, -far, r.c - 0.1, zf, YEL); mark(r.c + 0.1, -far, r.c + 0.25, zf, YEL);
    for (const lx of [x0 + cw / 4, x0 + cw * 3 / 4]) for (let z = -far; z < zf - 5; z += 9) mark(lx - 0.08, z, lx + 0.08, z + 5);
    mark(x0 + 0.3, -far, x0 + 0.45, zf); mark(x0 + cw - 0.45, -far, x0 + cw - 0.3, zf);
  }
  for (const r of [ZR[0], ZR[4]]) {
    const cw = r.w - r.sw * 2, z0 = r.c - cw / 2;
    mark(-far, r.c - 0.25, far, r.c - 0.1, YEL); mark(-far, r.c + 0.1, far, r.c + 0.25, YEL);
    for (const lz of [z0 + cw / 4, z0 + cw * 3 / 4]) for (let x = -far; x < far; x += 9) mark(x, lz - 0.08, x + 5, lz + 0.08);
    mark(-far, z0 + 0.3, far, z0 + 0.45); mark(-far, z0 + cw - 0.45, far, z0 + cw - 0.3);
  }
  // 細い道の路側帯
  for (const r of XR) if (r.sw === 0) for (const s of [-1, 1]) mark(r.c + s * (r.w / 2 - 0.7) - 0.07, BOUND.z0, r.c + s * (r.w / 2 - 0.7) + 0.07, BOUND.z1);
  for (const r of ZR) if (r.sw === 0) for (const s of [-1, 1]) mark(BOUND.x0, r.c + s * (r.w / 2 - 0.7) - 0.07, 250, r.c + s * (r.w / 2 - 0.7) + 0.07);
  // 交差点:横断歩道と止まれ
  for (let i = 0; i < XR.length; i++) for (let j = 0; j < ZR.length; j++) {
    const X = XR[i], Z = ZR[j];
    const arms = [[0, -1, X, Z], [0, 1, X, Z], [-1, 0, Z, X], [1, 0, Z, X]];
    for (const [dx, dz, arm, cross] of arms) {
      const d = cross.w / 2 + 1.6;
      const cx = X.c + dx * d, cz = Z.c + dz * d;
      if (cx < BOUND.x0 - 30 || cx > BOUND.x1 + 30 || cz < BOUND.z0 - 30 || cz > BOUND.z1 + 30) continue;
      const cw = arm.w - arm.sw * 2;
      if (arm.sw > 0 && cross.sw > 0) {
        for (let k = -cw / 2 + 0.3; k < cw / 2 - 0.2; k += 0.9) {
          if (dz) mark(X.c + k, cz - 1.4, X.c + k + 0.45, cz + 1.4); else mark(cx - 1.4, Z.c + k, cx + 1.4, Z.c + k + 0.45);
        }
      } else if (arm.sw === 0 && cross.sw > 0) {
        const sd = cross.w / 2 + 0.5;
        const sx = X.c + dx * sd, sz = Z.c + dz * sd;
        if (dz) mark(X.c - cw / 2 + 0.7, sz - 0.2, X.c + cw / 2 - 0.7, sz + 0.2); else mark(sx - 0.2, Z.c - cw / 2 + 0.7, sx + 0.2, Z.c + cw / 2 - 0.7);
        // 止まれ(手前から読める向き)
        const tx = X.c + dx * (sd + 3.2), tz = Z.c + dz * (sd + 3.2);
        if (dz) floorQuad('stop', tx - 1.1, tz - 1.9, tx + 1.1, tz + 1.9, 0.021, dz > 0 ? null : [1, 1, 0, 1, 0, 0, 1, 0]);
        else floorQuad('stop', tx - 1.9, tz - 1.1, tx + 1.9, tz + 1.1, 0.021, dx > 0 ? [0, 1, 0, 0, 1, 0, 1, 1] : [1, 0, 1, 1, 0, 1, 0, 0]);
      }
    }
  }
}

// ---------------------------------------------------------------------
//  建物を並べる
// ---------------------------------------------------------------------
const SOLIDS = [];
const PLAZA = { x0: 4.5, x1: 16, z0: 23, z1: 33, h: 1.8 };
// 大通りと仲通りの交差点の角ビル(1階と2階に入れる。2階は連絡橋でつながる)
const CX = XR[2], CZ = ZR[2], CORNER = 7;
const CORNERS = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz]) => {
  const xOpen = CX.c + sx * CX.w / 2, zOpen = CZ.c + sz * CZ.w / 2, ox = -sx, oz = -sz;
  const xa = xOpen, xb = xOpen + sx * CORNER, za = zOpen, zb = zOpen + sz * CORNER;
  return { sx, sz, ox, oz, xOpen, zOpen, x0: Math.min(xa, xb), x1: Math.max(xa, xb), z0: Math.min(za, zb), z1: Math.max(za, zb), corner: true };
});
function cutCorner(r, c) {
  if (!(c.x0 >= r.x0 - 0.01 && c.x1 <= r.x1 + 0.01 && c.z0 >= r.z0 - 0.01 && c.z1 <= r.z1 + 0.01)) return [r];
  const a = Math.abs(c.x1 - r.x1) < 0.01 ? { x0: r.x0, x1: c.x0, z0: r.z0, z1: r.z1 } : { x0: c.x1, x1: r.x1, z0: r.z0, z1: r.z1 };
  const b = Math.abs(c.z1 - r.z1) < 0.01 ? { x0: c.x0, x1: c.x1, z0: r.z0, z1: c.z0 } : { x0: c.x0, x1: c.x1, z0: c.z1, z1: r.z1 };
  return [a, b, c].filter((q) => q.x1 - q.x0 > 0.5 && q.z1 - q.z0 > 0.5);
}
for (const b of BLOCKS) {
  let rects = (b.i === 2 && b.j === 2) ? [{ x0: 16, x1: b.x1, z0: b.z0, z1: b.z1 }, { x0: b.x0, x1: 16, z0: b.z0, z1: PLAZA.z0 }] : [{ x0: b.x0, x1: b.x1, z0: b.z0, z1: b.z1 }];
  for (const c of CORNERS) rects = rects.flatMap((r) => (r.corner ? [r] : cutCorner(r, c)));
  SOLIDS.push(...rects);
}
const INNER_SOLIDS = SOLIDS.length;
// エリアの外を囲む建物の帯(行けない)
const CORR_X = [[-70, -50]], CORR_Z = [[-91, -69], [68, 88]], CORR_ZE = [[-43, -37], [-9, 5], [33, 39]];
function bandRects(x0, x1, z0, z1, splitAlong, cuts) {
  let segs = [[splitAlong === 'z' ? z0 : x0, splitAlong === 'z' ? z1 : x1]];
  for (const [a, b] of cuts) segs = segs.flatMap(([s, e]) => (b <= s || a >= e ? [[s, e]] : [[s, a], [b, e]].filter(([p, q]) => q - p > 3)));
  for (const [s, e] of segs) SOLIDS.push(splitAlong === 'z' ? { x0, x1, z0: s, z1: e, band: true } : { x0: s, x1: e, z0, z1, band: true });
}
bandRects(-86, -70, -107, 104, 'z', CORR_Z);
bandRects(58, 74, -107, 104, 'z', CORR_Z.concat(CORR_ZE));
bandRects(-70, 58, -107, -91, 'x', CORR_X);
bandRects(-70, 58, 88, 104, 'x', [[-44, -36], [24, 32]]); // 新宿御苑の門
const inSolid = (x, z) => SOLIDS.some((r) => inRect(x, z, r));
const faceVisible = (x, z) => !inSolid(x, z) && x > BOUND.x0 - 0.5 && x < BOUND.x1 + 0.5 && z > BOUND.z0 - 0.5 && z < BOUND.z1 + 0.5 && z < 103;

const LOTS = [];
const CORNER_SIGN = canvasTex(512, 96, (g) => { g.fillStyle = '#10202e'; g.fillRect(0, 0, 512, 96); g.strokeStyle = '#5ff0ff'; g.lineWidth = 5; g.strokeRect(5, 5, 502, 86); g.fillStyle = '#e8fbff'; g.textAlign = 'center'; g.textBaseline = 'middle'; glowText(g, '#5ff0ff', 12, () => fitText(g, '二丁目スカイウォーク', 256, 50, 470, 46, FONT, '900')); });
const SKY_SIGNS = [];
// 角ビル:a=交差点側の面からの奥行き、b=大通り側の面からの奥行き
const CORNER_DOORS = [];
const DOOR_MAT = new THREE.MeshBasicMaterial({ color: 0xbfe6f6, transparent: true, opacity: 0.45, depthWrite: false });
const DOOR_TEX = canvasTex(256, 64, (g) => { g.fillStyle = '#20242c'; g.fillRect(0, 0, 256, 64); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; fitText(g, 'ENTRANCE  自動ドア', 128, 33, 236, 26, FONT, '800'); });
const LOBBY_TEX = canvasTex(128, 128, (g) => { g.fillStyle = '#d8d2c8'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#c8c0b4'; g.fillRect(0, 63, 128, 2); g.fillRect(63, 0, 2, 128); g.fillStyle = '#e2dcd2'; g.fillRect(2, 2, 60, 60); g.fillRect(66, 66, 60, 60); });
LOBBY_TEX.wrapS = LOBBY_TEX.wrapT = THREE.RepeatWrapping;
function updateDoors(dt, fighters) {
  for (const d of CORNER_DOORS) {
    const near = fighters.some((f) => f.alive && Math.hypot(f.pos.x - d.x, f.pos.z - d.z) < 3.6 && f.pos.y < 2.5);
    d.open = clamp(d.open + (near ? 3 : -2) * dt, 0, 1);
    for (const [m, s] of d.panels) { const o = 0.55 + d.open * 1.05; m.position.x = d.x + d.ax * s * o; m.position.z = d.z + d.az * s * o; }
  }
}
function buildCorner(c) {
  const F2 = 4.6, TOP = 8.6, S = CORNER;
  const W = (a, b) => [c.xOpen - c.ox * a, c.zOpen - c.oz * b];
  const rect = (a0, a1, b0, b1) => { const [xa, za] = W(a0, b0), [xb, zb] = W(a1, b1); return { x0: Math.min(xa, xb), x1: Math.max(xa, xb), z0: Math.min(za, zb), z1: Math.max(za, zb) }; };
  const vol = (r, top, y0, tag) => addVol(r.x0, r.x1, r.z0, r.z1, top, y0, tag);
  const bx = (r, y0, y1, col, key = 'bridgeDeck') => box(key, r.x1 - r.x0, y1 - y0, r.z1 - r.z0, (r.x0 + r.x1) / 2, (y0 + y1) / 2, (r.z0 + r.z1) / 2, col);
  // 上の階(3階から上)は普通のビル
  const h = srnd(24, 40);
  addBuildingBox(spick(FACADES.slice(0, 5)), c.x0 + 0.04, c.x1 - 0.04, c.z0 + 0.04, c.z1 - 0.04, h, TOP);
  vol(rect(0, S, 0, S), 80, TOP, 'bldg');
  // 2階の床と踊り場
  for (const r of [rect(0, S, 0, 5.2), rect(6.6, S, 5.2, S)]) { vol(r, F2, 4.2, 'deck'); bx(r, 4.2, F2, 0x8a8a90); }
  // 階段(奥の壁ぞい)
  const sr = rect(0.8, 6.6, 5.3, 6.9);
  addVol(sr.x0, sr.x1, sr.z0, sr.z1, (x) => F2 * clamp((c.ox * (c.xOpen - x) - 0.8) / 5.8, 0, 1), 0, 'stair');
  for (let k = 0; k < 14; k++) { const a0 = 0.8 + k * 5.8 / 14, a1 = a0 + 5.8 / 14 + 0.01, hh = F2 * (k + 1) / 14; bx(rect(a0, a1, 5.3, 6.9), Math.max(0, hh - 0.5), hh, 0x9a9da3); }
  // 吹き抜けの手すり
  const rr = rect(0.8, 5.8, 5.1, 5.25); vol(rr, F2 + 1.1, F2, 'rail'); bx(rr, F2, F2 + 1.05, 0xd8d8e0, 'rail');
  // 交差点側の手すり(連絡橋の入口だけ開ける)
  for (const r of [rect(0, 0.15, 0, 1.2), rect(0, 0.15, 3.4, S), rect(0, 1.2, 0, 0.15), rect(3.4, S, 0, 0.15)]) { vol(r, F2 + 1.1, F2, 'rail'); bx(r, F2, F2 + 1.05, 0xd8d8e0, 'rail'); }
  // 角の柱
  const col = rect(0, 0.4, 0, 0.4); vol(col, TOP, 0, 'pillar'); bx(col, 0, TOP, 0x6a6e78, 'props');
  // 奥の壁(1階はお店、2階はカフェの内装)
  const inner = (a, b, len, nx, nz, y, hgt, cell) => { const [x, z] = W(a, b); quad('sf', x, y, z, nx, nz, len, hgt, atlasUV(SF, cell)); };
  inner(S - 0.02, S / 2, S, c.ox, 0, SHOP_H / 2, SHOP_H, spick(sfCells.glass.concat(sfCells.karaoke)));
  inner(S / 2, S - 0.02, S, 0, c.oz, SHOP_H / 2, SHOP_H, spick(sfCells.glass.concat(sfCells.ramen)));
  inner(S - 0.02, S / 2, S, c.ox, 0, F2 + 2, 4, spick(sfCells.club.concat(sfCells.bar)));
  inner(S / 2, S - 0.02, S, 0, c.oz, F2 + 2, 4, spick(sfCells.bar.concat(sfCells.snack)));
  // 1階は通りに面してガラスの壁と自動ドア(近づくと開く)。中はエントランスで、奥の階段から2階へ
  const GL = 4.2;
  for (const face of [0, 1]) {
    const seg = (s0, s1) => (face === 0 ? rect(-0.14, -0.02, s0, s1) : rect(s0, s1, -0.14, -0.02));
    for (const [s0, s1] of [[0.4, 2.2], [4.4, S]]) {
      const r = seg(s0, s1); vol(r, GL, 0, 'glass');
      bx(r, 0, GL, 0x9fd4ec, 'glassWall'); bx(face === 0 ? rect(-0.18, 0.02, s0, s0 + 0.12) : rect(s0, s0 + 0.12, -0.18, 0.02), 0, GL, 0x50545c, 'props');
    }
    bx(seg(2.2, 4.4), 2.7, GL, 0x9fd4ec, 'glassWall'); bx(seg(2.1, 4.5), 2.6, 2.75, 0x50545c, 'props');
    const [dx, dz] = face === 0 ? W(-0.08, 3.3) : W(3.3, -0.08), ax = face === 0 ? 0 : 1, az = face === 0 ? 1 : 0;
    const door = { x: dx, z: dz, ax, az, open: 0, panels: [] };
    for (const s of [-1, 1]) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(ax ? 1.1 : 0.06, 2.6, az ? 1.1 : 0.06), DOOR_MAT);
      m.position.set(dx + ax * s * 0.55, 1.3, dz + az * s * 0.55); door.panels.push([m, s]); scene.add(m);
    }
    CORNER_DOORS.push(door);
    const [sx, sz] = face === 0 ? W(-0.2, 3.3) : W(3.3, -0.2);
    quad('door', sx, 3.25, sz, face === 0 ? -c.ox : 0, face === 0 ? 0 : -c.oz, 2.0, 0.5, null);
  }
  floorQuad('lobby', Math.min(...[W(0, 0)[0], W(S, S)[0]]), Math.min(W(0, 0)[1], W(S, S)[1]), Math.max(W(0, 0)[0], W(S, S)[0]), Math.max(W(0, 0)[1], W(S, S)[1]), 0.03, [0, 0, 3, 3]);
  // 天井の明かり
  for (const [a, b] of [[2, 2], [5, 2], [2, 4.5]]) { const [x, z] = W(a, b); box('glow', 1.2, 0.08, 0.3, x, 4.15, z, 0xfff4e0); box('glow', 1.2, 0.08, 0.3, x, TOP - 0.05, z, 0xffe0c0); }
  // 外側の看板(3階)
  const [hx, hz] = W(S / 2, -0.06), [vx, vz] = W(-0.06, S / 2);
  quad('hs', hx, TOP + 1.6, hz, 0, -c.oz, S - 1, (S - 1) / 4, atlasUV(HS, (srand() * HS.cols * HS.rows) | 0));
  quad('hs', vx, TOP + 1.6, vz, -c.ox, 0, S - 1, (S - 1) / 4, atlasUV(HS, (srand() * HS.cols * HS.rows) | 0));
}
// 連絡橋(2階の高さで交差点の4辺をつなぐ)
const SKYWALKS = [];
{
  const F2 = 4.6, nw = CORNERS[0], se = CORNERS[3];
  const zN = [nw.zOpen - 3.4 * nw.oz, nw.zOpen - 1.2 * nw.oz].sort((a, b) => a - b), zS = [se.zOpen - 3.4 * se.oz, se.zOpen - 1.2 * se.oz].sort((a, b) => a - b);
  const xW = [nw.xOpen - 3.4 * nw.ox, nw.xOpen - 1.2 * nw.ox].sort((a, b) => a - b), xE = [se.xOpen - 3.4 * se.ox, se.xOpen - 1.2 * se.ox].sort((a, b) => a - b);
  const xa = CX.c - CX.w / 2, xb = CX.c + CX.w / 2, za = CZ.c - CZ.w / 2, zb = CZ.c + CZ.w / 2;
  SKYWALKS.push({ x0: xa, x1: xb, z0: zN[0], z1: zN[1], along: 'x' }, { x0: xa, x1: xb, z0: zS[0], z1: zS[1], along: 'x' }, { x0: xW[0], x1: xW[1], z0: za, z1: zb, along: 'z' }, { x0: xE[0], x1: xE[1], z0: za, z1: zb, along: 'z' });
  for (const w of SKYWALKS) {
    addVol(w.x0, w.x1, w.z0, w.z1, F2, 4.2, 'deck');
    box('bridgeDeck', w.x1 - w.x0, 0.4, w.z1 - w.z0, (w.x0 + w.x1) / 2, 4.4, (w.z0 + w.z1) / 2, 0x8a8d93);
    const sides = w.along === 'x' ? [[w.x0, w.x1, w.z0, w.z0 + 0.12], [w.x0, w.x1, w.z1 - 0.12, w.z1]] : [[w.x0, w.x0 + 0.12, w.z0, w.z1], [w.x1 - 0.12, w.x1, w.z0, w.z1]];
    for (const [a, b, c2, d] of sides) {
      addVol(a, b, c2, d, F2 + 1.1, F2, 'rail');
      box('rail', b - a, 1.0, d - c2, (a + b) / 2, F2 + 0.5, (c2 + d) / 2, 0x9ad8f0);
      box('props', b - a + 0.05, 0.1, d - c2 + 0.05, (a + b) / 2, F2 + 1.05, (c2 + d) / 2, 0xe8e8f0);
      box('props', b - a, 0.08, d - c2, (a + b) / 2, 7.4, (c2 + d) / 2, 0xd0d0d8);
      for (const t of [0, 1]) box('props', 0.12, 2.8, 0.12, lerp(a, b, w.along === 'x' ? t : 0.5), F2 + 1.4, lerp(c2, d, w.along === 'z' ? t : 0.5), 0xd0d0d8);
    }
    box('props', w.x1 - w.x0 + 0.3, 0.08, w.z1 - w.z0 + 0.3, (w.x0 + w.x1) / 2, 7.5, (w.z0 + w.z1) / 2, 0xc8ccd4);
    box('props', w.along === 'x' ? w.x1 - w.x0 : 0.06, 0.45, w.along === 'z' ? w.z1 - w.z0 : 0.06, (w.x0 + w.x1) / 2, 4.0, (w.z0 + w.z1) / 2, 0x2f5f9a);
    SKY_SIGNS.push(w);
    for (const side of [0, 1]) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(7, (w.along === 'x' ? w.x1 - w.x0 : w.z1 - w.z0) - 1), 0.75), new THREE.MeshBasicMaterial({ map: CORNER_SIGN }));
      if (w.along === 'x') { m.position.set((w.x0 + w.x1) / 2, 3.55, side ? w.z1 + 0.05 : w.z0 - 0.05); m.rotation.y = side ? 0 : Math.PI; }
      else { m.position.set(side ? w.x1 + 0.05 : w.x0 - 0.05, 3.55, (w.z0 + w.z1) / 2); m.rotation.y = side ? Math.PI / 2 : -Math.PI / 2; }
      scene.add(m);
    }
  }
}

const sfMesh = { key: 'sf' }, ACS = [];
function pickStorefront(face) {
  if (face.hotel) return face.hotel.cell;
  const art = face.road && face.road.art;
  let kinds;
  if (art) kinds = ['glass', 'glass', 'karaoke', 'ramen', 'izakaya', 'shutter', 'stair', 'club'];
  else if (face.road && face.road.name === '仲通り') kinds = ['bar', 'bar', 'stair', 'stair', 'snack', 'club', 'izakaya', 'bar', 'karaoke'];
  else kinds = ['bar', 'stair', 'snack', 'izakaya', 'shutter', 'ramen', 'bar', 'glass'];
  const k = spick(kinds), list = sfCells[k];
  return list[(srand() * list.length) | 0];
}
for (let si = 0; si < SOLIDS.length; si++) {
  const r = SOLIDS[si];
  if (r.corner) { buildCorner(r); continue; }
  const W = r.x1 - r.x0, D = r.z1 - r.z0;
  const nx = Math.max(1, Math.round(W / 7.2)), nz = Math.max(1, Math.round(D / 7.2));
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    if (i > 0 && i < nx - 1 && j > 0 && j < nz - 1) continue;
    const x0 = r.x0 + W * i / nx, x1 = r.x0 + W * (i + 1) / nx, z0 = r.z0 + D * j / nz, z1 = r.z0 + D * (j + 1) / nz;
    const faces = [];
    const chk = (fx, fz, cx, cz, len) => { if (faceVisible(cx + fx * 0.6, cz + fz * 0.6)) faces.push({ nx: fx, nz: fz, cx, cz, len, road: roadAt(cx + fx * 1.5, cz + fz * 1.5) }); };
    if (i === 0) chk(-1, 0, x0, (z0 + z1) / 2, z1 - z0);
    if (i === nx - 1) chk(1, 0, x1, (z0 + z1) / 2, z1 - z0);
    if (j === 0) chk(0, -1, (x0 + x1) / 2, z0, x1 - x0);
    if (j === nz - 1) chk(0, 1, (x0 + x1) / 2, z1, x1 - x0);
    const art = faces.some((f) => f.road && f.road.art);
    let h = r.band ? srnd(22, 52) : art ? srnd(26, 46) : srand() < 0.18 ? srnd(10, 13) : srnd(14, 34);
    for (const f of faces) for (const H of HOTELS) {
      if (!H.assigned && H.nx === f.nx && H.nz === f.nz && Math.abs(f.nx ? H.x - f.cx : H.z - f.cz) < 0.2 && Math.abs(f.nx ? H.z - f.cz : H.x - f.cx) < f.len / 2) {
        H.assigned = true; f.hotel = H; H.x = f.cx; H.z = f.cz; h = Math.max(h, 22);
      }
    }
    const F = faces.some((f) => f.hotel) ? FACADES[5] : spick(FACADES.slice(0, 5).concat(FACADES.slice(0, 3)));
    const ins = 0.04;
    addBuildingBox(F, x0 + ins, x1 - ins, z0 + ins, z1 - ins, h);
    LOTS.push({ x0, x1, z0, z1, h, faces });
  }
  // 中庭のふた(上から見えても穴にならないように)
  if (nx > 2 && nz > 2) addBuildingBox(FACADES[2], r.x0 + W / nx, r.x1 - W / nx, r.z0 + D / nz, r.z1 - D / nz, 9);
  if (si < INNER_SOLIDS || r.band) addVol(r.x0, r.x1, r.z0, r.z1, 80, 0, 'bldg');
}
for (const F of FACADES) if (F.geos.length) { scene.add(new THREE.Mesh(mergeGeometries(F.geos, false), F.mat)); F.geos = []; }

// 店先・看板・室外機
for (const lot of LOTS) for (const f of lot.faces) {
  const rx = f.nz, rz = -f.nx;
  const ox = f.cx + f.nx * 0.03, oz = f.cz + f.nz * 0.03;
  quad('sf', ox, SHOP_H / 2, oz, f.nx, f.nz, f.len - 0.12, SHOP_H, atlasUV(SF, pickStorefront(f)));
  // ひさし
  if (srand() < 0.35) box('props', f.nx ? 0.9 : f.len - 0.6, 0.12, f.nz ? 0.9 : f.len - 0.6, f.cx + f.nx * 0.45, SHOP_H + 0.1, f.cz + f.nz * 0.45, spick([0x3a3a40, 0x6a2020, 0x204a6a, 0x5a4a30]));
  const narrow = f.road && !f.road.art;
  // 袖看板
  if (f.hotel) {
    const H = f.hotel, side = 1;
    const sx = f.cx + rx * side * (f.len / 2 - 0.9), sz = f.cz + rz * side * (f.len / 2 - 0.9);
    H.vsign = { x: sx + f.nx * 1.0, z: sz + f.nz * 1.0, rx, rz };
  } else if (narrow && lot.h > 13 && srand() < 0.62) {
    const side = srand() < 0.5 ? -1 : 1, w = 1.15, hh = Math.min(w * 8, lot.h - SHOP_H - 1.5);
    const wq = hh / 8;
    const sx = f.cx + rx * side * (f.len / 2 - 0.7), sz = f.cz + rz * side * (f.len / 2 - 0.7);
    const cx = sx + f.nx * (wq / 2 + 0.15), cz = sz + f.nz * (wq / 2 + 0.15), cy = SHOP_H + 0.6 + hh / 2;
    const uv = atlasUV(VS, (srand() * VS.cols * VS.rows) | 0);
    quad('vs', cx + rx * 0.16, cy, cz + rz * 0.16, rx, rz, wq, hh, uv);
    quad('vs', cx - rx * 0.16, cy, cz - rz * 0.16, -rx, -rz, wq, hh, uv);
    box('props', f.nx ? wq : 0.3, hh + 0.2, f.nz ? wq : 0.3, cx, cy, cz, 0x2a2a30);
    box('props', 0.12, 0.12, 0.12, sx, cy + hh / 2, sz, 0x555555);
  }
  // 横の看板
  if (!f.hotel && srand() < (narrow ? 0.45 : 0.6) && lot.h > 10) {
    const w = Math.min(f.len - 1.2, 6), hh = w / 4, y = SHOP_H + 1.2 + ((srand() * 2) | 0) * FLOOR_H + hh / 2;
    if (y + hh < lot.h - 1) {
      const off = (srand() - 0.5) * (f.len - w - 0.5);
      quad('hs', f.cx + f.nx * 0.08 + rx * off, y, f.cz + f.nz * 0.08 + rz * off, f.nx, f.nz, w, hh, atlasUV(HS, (srand() * HS.cols * HS.rows) | 0));
    }
  }
  // 幹線沿いの屋上看板
  if (f.road && f.road.art && srand() < 0.3) {
    const w = f.len - 0.6, hh = w / 4;
    quad('hs', f.cx + f.nx * 0.08, lot.h - hh / 2 - 0.6, f.cz + f.nz * 0.08, f.nx, f.nz, w, hh, atlasUV(HS, (srand() * HS.cols * HS.rows) | 0));
  }
  // 室外機
  const nAC = (srand() * 4) | 0;
  for (let k = 0; k < nAC; k++) {
    const fl = 1 + ((srand() * Math.max(1, (lot.h - SHOP_H) / FLOOR_H - 1)) | 0), off = (srand() - 0.5) * (f.len - 1.6);
    box('props', f.nx ? 0.4 : 0.85, 0.6, f.nz ? 0.4 : 0.85, f.cx + f.nx * 0.22 + rx * off, SHOP_H + fl * FLOOR_H - 3.2, f.cz + f.nz * 0.22 + rz * off, 0xc8c8c0);
  }
}

// ---------------------------------------------------------------------
//  遠くの街並みと新宿の高層ビル群(行けない)
// ---------------------------------------------------------------------
{
  const geos = FACADES.map(() => []);
  const inCorr = (x, z, m) => (z < 88 && CORR_X.some(([a, b]) => x > a - m && x < b + m)) || CORR_Z.some(([a, b]) => z > a - m && z < b + m) || (x > 58 && CORR_ZE.some(([a, b]) => z > a - m && z < b + m));
  for (let x = -200; x < 200; x += 15) for (let z = -210; z < 330; z += 15) {
    const cx = x + 7.5, cz = z + 7.5;
    if (cx > -90 && cx < 78 && cz > -111 && cz < 262) continue;
    if (cz > 100 && (cx > -100 && cx < 88)) continue;
    if (inCorr(cx, cz, 9)) continue;
    const fi = (srand() * 5) | 0, h = srnd(18, 64), w = srnd(10, 14), d = srnd(10, 14);
    const g = new THREE.BoxGeometry(w, h, d); const uv = g.attributes.uv, pos = g.attributes.position;
    for (let i = 0; i < uv.count; i++) { const face = (i / 4) | 0; const u = face <= 1 ? (pos.getZ(i) + d / 2) / TILE_W : (pos.getX(i) + w / 2) / TILE_W; uv.setXY(i, u, (pos.getY(i) + h / 2 - SHOP_H) / TILE_H); }
    g.translate(cx, h / 2, cz); geos[fi].push(g);
  }
  geos.forEach((list, i) => { if (list.length) scene.add(new THREE.Mesh(mergeGeometries(list, false), FACADES[i].mat)); });
  // 西新宿の高層ビル(シルエット)
  const towerMat = TOWER_MAT;
  const lights = [];
  for (let k = 0; k < 9; k++) {
    const h = srnd(110, 190), w = srnd(22, 36), x = -320 + srnd(-60, 40), z = -140 + k * 36 + srnd(-8, 8);
    const t = new THREE.Mesh(new THREE.BoxGeometry(w, h, w * srnd(0.7, 1.2)), towerMat); t.position.set(x, h / 2, z); scene.add(t);
    lights.push(new THREE.Vector3(x, h + 1, z));
  }
  const red = new THREE.Mesh(new THREE.SphereGeometry(1.2, 6, 4), new THREE.MeshBasicMaterial({ color: 0xff2a2a, fog: false }));
  for (const p of lights) { const m = red.clone(); m.position.copy(p); scene.add(m); }
  scene.userData.aviation = lights;
}

// ---------------------------------------------------------------------
//  広場(高低差)と歩道橋
// ---------------------------------------------------------------------
{
  const P = PLAZA, H = P.h;
  // 段の上の床(階段の部分を除いて4つに分ける)
  const plats = [[7.5, 16, 23, 30], [4.5, 7.5, 23, 26], [4.5, 10, 30, 33], [14, 16, 30, 33]];
  for (const [a, b, c, d] of plats) {
    addVol(a, b, c, d, H, 0, 'plaza');
    box('plazaTop', b - a, H, d - c, (a + b) / 2, H / 2, (c + d) / 2, 0x8a8078);
  }
  // 西の階段(仲通りから)・南の階段(路地から)
  addVol(4.5, 7.5, 26, 30, (x) => (x - 4.5) / 3 * H, 0, 'stair');
  addVol(10, 14, 30, 33, (x, z) => (33 - z) / 3 * H, 0, 'stair');
  const steps = 9;
  for (let k = 0; k < steps; k++) {
    const hh = (k + 1) / steps * H;
    box('plazaTop', 3 / steps, hh, 4, 4.5 + (k + 0.5) * 3 / steps, hh / 2, 28, 0x9a9088);
    box('plazaTop', 4, hh, 3 / steps, 12, hh / 2, 33 - (k + 0.5) * 3 / steps, 0x9a9088);
  }
  // 植え込み・ベンチ・木
  for (const [x, z] of [[9, 24.4], [15, 27.5]]) {
    addVol(x - 0.9, x + 0.9, z - 0.9, z + 0.9, H + 0.7, 0, 'planter');
    box('props', 1.8, 0.7, 1.8, x, H + 0.35, z, 0x6a6058); cyl('props', 0.15, 0.2, 2.6, x, H + 2, z, 0x4a3020);
    const leaf = new THREE.SphereGeometry(1.4, 8, 6); leaf.translate(x, H + 3.6, z); bag('leaf', colorize(leaf, 0x2f6a3a));
  }
  for (const [x, z] of [[12, 23.8], [9, 29]]) { box('props', 2.2, 0.45, 0.6, x, H + 0.45, z, 0x7a5a3a); addVol(x - 1.1, x + 1.1, z - 0.3, z + 0.3, H + 0.5, 0, 'bench'); }
}
const PLAZA_SIGN = canvasTex(256, 64, (g) => { g.fillStyle = '#2a4a3a'; g.fillRect(0, 0, 256, 64); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; fitText(g, '二丁目ひだまり広場', 128, 34, 230, 30, FONT_M, '900'); });
{
  const s = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.8), new THREE.MeshBasicMaterial({ map: PLAZA_SIGN }));
  s.position.set(4.45, 2.6, 24.5); s.rotation.y = -Math.PI / 2; scene.add(s);
}
// 歩道橋(靖国通りをまたぐ)
const BRIDGE = { x0: -15.5, x1: -12.5, z0: -90, z1: -70, top: 6, y0: 5.4, sBand: [-72.7, -70.3], nBand: [-89.7, -87.3], sx0: -25.5 };
{
  const B = BRIDGE, T = B.top;
  addVol(B.x0, B.x1, B.z0, B.z1, T, B.y0, 'deck');
  box('bridgeDeck', B.x1 - B.x0, T - B.y0, B.z1 - B.z0, (B.x0 + B.x1) / 2, (B.y0 + T) / 2, (B.z0 + B.z1) / 2, 0x8a8d93);
  // 青い桁
  for (const x of [B.x0 - 0.1, B.x1 + 0.1]) box('props', 0.2, 1.0, B.z1 - B.z0, x, B.y0 + 0.3, (B.z0 + B.z1) / 2, 0x2f5f9a);
  // 手すり(階段のつなぎ目は開ける)
  const rail = (x0, x1, z0, z1) => {
    addVol(x0, x1, z0, z1, T + 1.1, T, 'rail');
    box('rail', x1 - x0, 0.08, z1 - z0, (x0 + x1) / 2, T + 1.05, (z0 + z1) / 2, 0xe8e8f0);
    box('rail', x1 - x0, 0.05, z1 - z0, (x0 + x1) / 2, T + 0.55, (z0 + z1) / 2, 0xe8e8f0);
    const len = Math.max(x1 - x0, z1 - z0), n = Math.ceil(len / 1.2);
    for (let k = 0; k <= n; k++) { const t = k / n; box('rail', 0.07, 1.1, 0.07, lerp(x0, x1, t), T + 0.55, lerp(z0, z1, t), 0xe8e8f0); }
    box('props', x1 - x0 + 0.02, 0.5, z1 - z0 + 0.02, (x0 + x1) / 2, T + 0.25, (z0 + z1) / 2, 0x2f5f9a);
  };
  rail(B.x1 - 0.1, B.x1, B.z0, B.z1);
  rail(B.x0, B.x0 + 0.1, B.nBand[1], B.sBand[0]);
  rail(B.x0, B.x1, B.z0, B.z0 + 0.1); rail(B.x0, B.x1, B.z1 - 0.1, B.z1);
  rail(B.x0, B.x0 + 0.1, B.z0, B.nBand[0]); rail(B.x0, B.x0 + 0.1, B.sBand[1], B.z1);
  // 階段(歩道に沿って西へ下りる)
  for (const [za, zb] of [B.sBand, B.nBand]) {
    addVol(B.sx0, B.x0, za, zb, (x) => (x - B.sx0) / (B.x0 - B.sx0) * T, 0, 'stair');
    const n = 30, L = B.x0 - B.sx0;
    for (let k = 0; k < n; k++) { const hh = (k + 1) / n * T; box('bridgeDeck', L / n + 0.01, Math.min(hh, 0.9), zb - za, B.sx0 + (k + 0.5) * L / n, hh - Math.min(hh, 0.9) / 2, (za + zb) / 2, 0x9a9da3); }
    // 階段の下の支え・側面
    box('props', L, 0.35, 0.12, (B.sx0 + B.x0) / 2, T / 2, za - 0.06, 0x2f5f9a);
    box('props', L, 0.35, 0.12, (B.sx0 + B.x0) / 2, T / 2, zb + 0.06, 0x2f5f9a);
    for (const s of [za - 0.06, zb + 0.06]) {
      const n2 = 9;
      for (let k = 0; k <= n2; k++) { const x = B.sx0 + L * k / n2, y = k / n2 * T; box('rail', 0.07, 1.0, 0.07, x, y + 0.5, s, 0xe8e8f0); }
      const g = new THREE.BoxGeometry(Math.hypot(L, T), 0.07, 0.07); g.rotateZ(Math.atan2(T, L)); g.translate((B.sx0 + B.x0) / 2, T / 2 + 1.0, s); bag('rail', colorize(g, 0xe8e8f0));
    }
  }
  // 柱
  for (const z of [-70.8, -89.2, -73.4, -86.6]) { addVol(-14.4, -13.6, z - 0.4, z + 0.4, B.y0, 0, 'pillar'); box('props', 0.8, B.y0, 0.8, -14, B.y0 / 2, z, 0x6a6e78); }
}
const BRIDGE_SIGN = canvasTex(512, 96, (g) => { g.fillStyle = '#1e4a9a'; g.fillRect(0, 0, 512, 96); g.strokeStyle = '#fff'; g.lineWidth = 4; g.strokeRect(6, 6, 500, 84); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; fitText(g, '← 新宿駅    新宿二丁目    四谷 →', 256, 50, 470, 40, FONT, '900'); });
const BRIDGE_NAME = canvasTex(256, 48, (g) => { g.fillStyle = '#e8e8e0'; g.fillRect(0, 0, 256, 48); g.fillStyle = '#1a1a1a'; g.textAlign = 'center'; g.textBaseline = 'middle'; fitText(g, '二丁目歩道橋', 128, 26, 240, 30, FONT_M, '900'); });
{
  for (const [z, ry] of [[-80, Math.PI / 2], [-80, -Math.PI / 2]]) {
    const s = new THREE.Mesh(new THREE.PlaneGeometry(7, 1.3), new THREE.MeshBasicMaterial({ map: BRIDGE_SIGN }));
    s.position.set(ry > 0 ? -12.25 : -15.75, BRIDGE.y0 - 0.9, z); s.rotation.y = ry; scene.add(s);
    const n = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 0.5), new THREE.MeshBasicMaterial({ map: BRIDGE_NAME }));
    n.position.set(ry > 0 ? -12.28 : -15.72, BRIDGE.y0 + 0.3, z - 6); n.rotation.y = ry; scene.add(n);
  }
}

// ---------------------------------------------------------------------
//  道の小物(街灯・電柱・信号・ガードレール・自販機・置き看板・車・通行止め)
// ---------------------------------------------------------------------
const LIGHT_POOLS = [];
function streetLamp(x, z, armDir, h = 8) {
  addVol(x - 0.15, x + 0.15, z - 0.15, z + 0.15, h, 0, 'pole');
  cyl('props', 0.1, 0.14, h, x, h / 2, z, 0x5a5e66);
  box('props', Math.abs(armDir[0]) * 1.8 + 0.12, 0.1, Math.abs(armDir[1]) * 1.8 + 0.12, x + armDir[0] * 0.9, h, z + armDir[1] * 0.9, 0x5a5e66);
  box('glow', 0.7, 0.18, 0.35, x + armDir[0] * 1.7, h - 0.1, z + armDir[1] * 1.7, 0xfff0d0);
  LIGHT_POOLS.push([x + armDir[0] * 1.7, z + armDir[1] * 1.7, 6, 0xffe6c0]);
}
function utilityPole(x, z) {
  addVol(x - 0.2, x + 0.2, z - 0.2, z + 0.2, 11, 0, 'pole');
  cyl('props', 0.16, 0.2, 11, x, 5.5, z, 0x8a8a84);
  box('props', 1.8, 0.12, 0.12, x, 10.2, z, 0x5a5a5a); box('props', 0.12, 0.12, 1.8, x, 9.6, z, 0x5a5a5a);
  cyl('props', 0.25, 0.25, 0.7, x + 0.35, 8.5, z, 0x6a6a66);
  box('glow', 0.35, 0.12, 0.35, x, 6.2, z, 0xfff4e0);
  LIGHT_POOLS.push([x, z, 4, 0xfff0d8]);
  return [x, 10.2, z];
}
// 幹線の街灯とガードレール
{
  const gaps = (v, roads) => roads.some((r) => Math.abs(v - r.c) < r.w / 2 + 1.8);
  for (const zr of [ZR[0], ZR[4]]) for (const s of [-1, 1]) {
    const cz = zr.c + s * (zr.w / 2 - zr.sw), lz = zr.c + s * (zr.w / 2 - zr.sw + 0.6);
    for (let x = BOUND.x0 + 2; x < BOUND.x1 - 2; x += 1.6) {
      if (gaps(x, XR) || gaps(x + 1.6, XR)) continue;
      if (zr === ZR[0] && x > -27 && x < -12) { /* 歩道橋の階段の前は途切れる */ }
      addVol(x, x + 1.6, cz - 0.08 + s * 0.3, cz + 0.08 + s * 0.3, 0.9, 0, 'rail');
      box('props', 1.6, 0.25, 0.06, x + 0.8, 0.7, cz + s * 0.3, 0xe8e8e8); cyl('props', 0.05, 0.05, 0.9, x, 0.45, cz + s * 0.3, 0xcccccc, 6);
    }
    for (let x = BOUND.x0 + 6; x < BOUND.x1; x += 16) if (!gaps(x, XR) && !(zr === ZR[0] && x > -27 && x < -11)) streetLamp(x, lz, [0, -s]);
  }
  const zr0 = XR[0];
  for (const s of [-1, 1]) {
    const cx = zr0.c + s * (zr0.w / 2 - zr0.sw);
    for (let z = BOUND.z0 + 2; z < BOUND.z1 - 2; z += 1.6) {
      if (gaps(z, ZR) || gaps(z + 1.6, ZR)) continue;
      addVol(cx - 0.08 + s * 0.3, cx + 0.08 + s * 0.3, z, z + 1.6, 0.9, 0, 'rail');
      box('props', 0.06, 0.25, 1.6, cx + s * 0.3, 0.7, z + 0.8, 0xe8e8e8); cyl('props', 0.05, 0.05, 0.9, cx + s * 0.3, 0.45, z, 0xcccccc, 6);
    }
    for (let z = BOUND.z0 + 8; z < BOUND.z1; z += 16) if (!gaps(z, ZR)) streetLamp(cx + s * 0.6, z, [-s, 0]);
  }
}
// 二丁目大通りの街灯と車線
{
  const r = ZR[2], cw = r.w - r.sw * 2, z0 = r.c - cw / 2;
  for (const s of [-1, 1]) for (let x = BOUND.x0 + 6; x < BOUND.x1 - 2; x += 14) {
    if (Math.abs(x) < 14 || XR.some((q) => Math.abs(x - q.c) < q.w / 2 + 1.5)) continue;
    streetLamp(x, r.c + s * (r.w / 2 - r.sw + 0.6), [0, -s], 7);
  }
  mark(BOUND.x0, r.c - 0.22, 250, r.c - 0.08, YEL); mark(BOUND.x0, r.c + 0.08, 250, r.c + 0.22, YEL);
  for (let x = BOUND.x0; x < 250; x += 9) { if (Math.abs(x - 0) < 8) continue; mark(x, z0 + cw / 4 - 0.07, x + 5, z0 + cw / 4 + 0.07); mark(x, z0 + cw * 3 / 4 - 0.07, x + 5, z0 + cw * 3 / 4 + 0.07); }
}
// 仲通りの街灯とレインボーフラッグ
{
  const r = XR[2];
  for (let z = BOUND.z0 + 26; z < BOUND.z1 - 14; z += 11) {
    if (ZR.some((q) => Math.abs(z - q.c) < q.w / 2 + 1) || (z > -18 && z < 14)) continue;
    for (const s of [-1, 1]) {
      const x = r.c + s * (r.w / 2 - 0.4);
      if (nearHotelDoor(x, z, 2.5) || (z > 1 && z < 13 && s > 0)) continue;
      addVol(x - 0.12, x + 0.12, z - 0.12, z + 0.12, 6, 0, 'pole');
      cyl('props', 0.08, 0.1, 6, x, 3, z, 0x3a3e48);
      const gl = new THREE.SphereGeometry(0.28, 10, 8); gl.translate(x, 6.1, z); bag('glow', colorize(gl, 0xd8e8ff));
      LIGHT_POOLS.push([x, z, 4.5, 0xc8d8ff]);
      floorQuadFlag(x, z, s);
    }
  }
}
function floorQuadFlag(x, z, s) {
  quad('flag', x - s * 0.62, 4.6, z, 0, 1, 1.2, 0.85, null); quad('flag', x - s * 0.62, 4.6, z, 0, -1, 1.2, 0.85, null);
}
// 細い道の電柱と電線
{
  const wires = [];
  const run = (pts) => { for (let k = 0; k + 1 < pts.length; k++) { const a = pts[k], b = pts[k + 1]; for (const dy of [0, -0.6]) wires.push(a[0], a[1] + dy, a[2], b[0], b[1] + dy, b[2]); } };
  for (const r of [XR[1], XR[3]]) {
    const pts = [];
    for (let z = BOUND.z0 + 26, k = 0; z < BOUND.z1 - 24; z += 12, k++) {
      if (ZR.some((q) => Math.abs(z - q.c) < q.w / 2 + 1.5)) continue;
      const x = r.c + (k % 2 ? 1 : -1) * (r.w / 2 - 0.35);
      if (nearHotelDoor(x, z, 3)) continue;
      pts.push(utilityPole(x, z));
    }
    run(pts);
  }
  for (const r of [ZR[1], ZR[3]]) {
    const pts = [];
    for (let x = BOUND.x0 + 26, k = 0; x < BOUND.x1 - 2; x += 12, k++) {
      if (XR.some((q) => Math.abs(x - q.c) < q.w / 2 + 1.5)) continue;
      const z = r.c + (k % 2 ? 1 : -1) * (r.w / 2 - 0.35);
      if (nearHotelDoor(x, z, 3)) continue;
      pts.push(utilityPole(x, z));
    }
    run(pts);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(wires, 3));
  scene.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x0a0a0e })));
}
// 信号機(幹線の交差点)
{
  const heads = [];
  for (const X of XR) for (const Z of [ZR[0], ZR[4]]) {
    for (const [sx, sz] of [[-1, -1], [1, 1]]) {
      const x = X.c + sx * (X.w / 2 + 0.6), z = Z.c + sz * (Z.w / 2 - Z.sw + 0.6);
      if (x < BOUND.x0 || x > BOUND.x1) continue;
      addVol(x - 0.15, x + 0.15, z - 0.15, z + 0.15, 6, 0, 'pole');
      cyl('props', 0.1, 0.12, 6, x, 3, z, 0x6a6e76);
      box('props', 0.1, 0.1, 3.6, x, 5.8, z - sz * 1.8, 0x6a6e76);
      box('props', 0.35, 0.4, 1.3, x, 5.6, z - sz * 3.2, 0x1a1a1e);
      heads.push([x - 0.19, 5.6, z - sz * 3.2 + (sz > 0 ? -0.4 : 0.4)]);
    }
  }
  for (const [x, y, z] of heads) { const s = new THREE.SphereGeometry(0.14, 8, 6); s.translate(x, y, z); bag('sigG', colorize(s, 0x3aff9a)); }
}
// 自販機・ごみ箱・置き看板
const AF_SPOTS = [];
{
  const vend = (x, z, nx, nz, n = 2) => {
    const rx = nz, rz = -nx;
    for (let k = 0; k < n; k++) {
      const cx = x + nx * 0.45 + rx * (k - (n - 1) / 2) * 1.0, cz = z + nz * 0.45 + rz * (k - (n - 1) / 2) * 1.0;
      addVol(cx - 0.48, cx + 0.48, cz - 0.48, cz + 0.48, 1.9, 0, 'vend');
      box('props', nx ? 0.8 : 0.95, 1.9, nz ? 0.8 : 0.95, cx, 0.95, cz, spick([0xd8302a, 0x2a6ad8, 0xf0f0f0, 0x2a9a5a]));
      quad('vend', cx + nx * 0.41, 1.15, cz + nz * 0.41, nx, nz, 0.8, 1.2, null);
    }
  };
  vend(-31, -14, 1, 0); vend(-25, 50, -1, 0, 3); vend(25, -24, 1, 0); vend(31, 46, -1, 0); vend(-12, -37, 0, -1); vend(40, -9, 0, 1, 3); vend(-40, 39, 0, -1);
  vend(-4.5, 24, 1, 0, 1); vend(50, 12, 1, 0, 2);
  // 置き看板(仲通りとその他の歩道)
  for (const lot of LOTS) for (const f of lot.faces) {
    if (!f.road || f.road.art || f.hotel || srand() > 0.4) continue;
    const off = (srand() - 0.5) * (f.len - 2);
    const x = f.cx + f.nx * 0.75 + f.nz * off, z = f.cz + f.nz * 0.75 - f.nx * off;
    if (nearHotelDoor(x, z, 3) || inRect(x, z, BRIDGE, 1) || inRect(x, z, PLAZA, 1)) continue;
    if (f.road.name === '仲通り' && Math.abs(x) < 3) continue;
    AF_SPOTS.push([x, z, f.nx, f.nz]);
  }
  for (const [x, z, nx, nz] of AF_SPOTS) {
    addVol(x - 0.32, x + 0.32, z - 0.32, z + 0.32, 1.0, 0, 'aframe');
    const rx = nz, rz = -nx, uv = atlasUV(AF, (srand() * AF.cols * AF.rows) | 0);
    for (const s of [1, -1]) quad('af', x + rx * s * 0.18, 0.55, z + rz * s * 0.18, rx * s, rz * s, 0.62, 0.9, uv);
    box('props', nx ? 0.62 : 0.36, 0.1, nz ? 0.62 : 0.36, x, 0.05, z, 0x222222);
  }
  for (const [x, z] of [[-26, -36], [26, 2.5], [-6, 37], [33, -40], [52, 30], [-30, 66]]) {
    if (nearHotelDoor(x, z, 3)) continue;
    addVol(x - 0.5, x + 0.5, z - 0.35, z + 0.35, 1.0, 0, 'bin');
    box('props', 0.95, 1.0, 0.65, x, 0.5, z, 0x2a6a4a);
  }
}
// 車(停まっている車・タクシー・トラック・バス)
const CARS = [
  ['taxi', -40, -75.2, 0], ['sedan', 16, -84.8, 0], ['bus', 42, -76.5, 0], ['van', -2, -84.8, 0],
  ['sedan', -22, 74.8, 0], ['taxi', 12, 81.2, 0], ['truck', 40, 74.8, 0],
  ['sedan', -56.3, -48, 1], ['taxi', -63.7, 12, 1], ['van', -56.3, 50, 1],
  ['truck', 1.7, 22, 1], ['taxi', 55.6, -20, 1], ['sedan', -14, 37.6, 0],
];
{
  for (const [type, x, z, rot] of CARS) {
    const L = { sedan: 4.4, taxi: 4.4, van: 4.8, truck: 6.8, bus: 11 }[type], Wd = { sedan: 1.8, taxi: 1.8, van: 1.9, truck: 2.2, bus: 2.5 }[type], Hh = { sedan: 1.45, taxi: 1.5, van: 2.0, truck: 2.9, bus: 3.1 }[type];
    const col = { sedan: spick([0x2a2a30, 0xd8d8d8, 0x8a1a1a, 0x1a3a6a]), taxi: spick([0xf2c230, 0x2a5a3a, 0xf0f0f0]), van: 0xe8e8e8, truck: 0xf0f0f0, bus: 0x3a8a5a }[type];
    const lx = rot ? Wd : L, lz = rot ? L : Wd;
    addVol(x - lx / 2, x + lx / 2, z - lz / 2, z + lz / 2, Hh, 0, 'car');
    const B = (w, h, d, ox, oy, oz, c, key = 'car') => box(key, rot ? d : w, h, rot ? w : d, x + (rot ? oz : ox), oy, z + (rot ? ox : oz), c);
    if (type === 'sedan' || type === 'taxi') {
      B(L, 0.75, Wd, 0, 0.6, 0, col); B(L * 0.5, 0.6, Wd * 0.9, -0.2, 1.2, 0, 0x1a2230);
      B(L * 0.48, 0.08, Wd * 0.86, -0.2, 1.52, 0, col);
      if (type === 'taxi') B(0.5, 0.25, 0.25, -0.2, 1.68, 0, 0xffe08a, 'glow');
    } else if (type === 'van') { B(L, 1.6, Wd, 0, 1.0, 0, col); B(1.2, 0.7, Wd * 0.92, L / 2 - 0.7, 1.4, 0, 0x1a2230); }
    else if (type === 'truck') { B(1.8, 2.0, Wd, L / 2 - 0.9, 1.2, 0, 0x2a5aa8); B(L - 1.9, 2.6, Wd, -0.95, 1.55, 0, col); B(0.1, 0.8, Wd * 0.9, L / 2, 1.6, 0, 0x1a2230); }
    else { B(L, 2.7, Wd, 0, 1.6, 0, col); B(L * 0.94, 0.9, Wd + 0.02, 0, 2.1, 0, 0x1a2230); }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const g = new THREE.CylinderGeometry(0.34, 0.34, 0.25, 10); g.rotateX(Math.PI / 2); if (rot) g.rotateY(Math.PI / 2); g.translate(x + (rot ? sz * Wd / 2 : sx * L * 0.33), 0.34, z + (rot ? sx * L * 0.33 : sz * Wd / 2)); bag('car', colorize(g, 0x111111)); }
    // ライト
    B(0.06, 0.15, 0.35, L / 2 + 0.01, 0.75, Wd / 2 - 0.3, 0xfff6d0, 'glow'); B(0.06, 0.15, 0.35, L / 2 + 0.01, 0.75, -Wd / 2 + 0.3, 0xfff6d0, 'glow');
    B(0.06, 0.15, 0.35, -L / 2 - 0.01, 0.75, Wd / 2 - 0.3, 0xff2a2a, 'glow'); B(0.06, 0.15, 0.35, -L / 2 - 0.01, 0.75, -Wd / 2 + 0.3, 0xff2a2a, 'glow');
  }
}
// エリアの端:通行止めのバリケード(見えない壁の目印)
const BARRIERS = [];
{
  const exits = [
    ['z', BOUND.z0 + 0.3, XR[0].c - XR[0].w / 2, XR[0].c + XR[0].w / 2],
    ['x', BOUND.x0 + 0.3, ZR[0].c - ZR[0].w / 2, ZR[0].c + ZR[0].w / 2], ['x', BOUND.x0 + 0.3, ZR[4].c - ZR[4].w / 2, ZR[4].c + ZR[4].w / 2],
    ['x', BOUND.x1 - 0.3, ZR[0].c - ZR[0].w / 2, ZR[0].c + ZR[0].w / 2], ['x', BOUND.x1 - 0.3, ZR[4].c - ZR[4].w / 2, ZR[4].c + ZR[4].w / 2],
    ...ZR.slice(1, 4).map((r) => ['x', BOUND.x1 - 0.3, r.c - r.w / 2, r.c + r.w / 2]),
  ];
  for (const [ax, v, a, b] of exits) {
    for (let t = a + 0.6; t < b - 0.4; t += 1.3) {
      const x = ax === 'x' ? v : t + 0.6, z = ax === 'x' ? t + 0.6 : v;
      for (let k = 0; k < 3; k++) box(k % 2 ? 'props' : 'props', ax === 'x' ? 0.12 : 1.2, 0.18, ax === 'x' ? 1.2 : 0.12, x, 0.35 + k * 0.3, z, k % 2 ? 0xf0f0f0 : 0xff7a1a);
      box('props', 0.08, 1.1, 0.08, x, 0.55, z, 0xdddddd);
      if (((t - a) / 1.3 | 0) % 3 === 1) box('glow', 0.25, 0.25, 0.25, x, 1.25, z, 0xff4a1a);
    }
    BARRIERS.push([ax, v, (a + b) / 2]);
  }
}
const STOP_SIGN = canvasTex(256, 128, (g) => { g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 128); g.strokeStyle = '#d8241a'; g.lineWidth = 10; g.strokeRect(5, 5, 246, 118); g.fillStyle = '#d8241a'; g.textAlign = 'center'; g.textBaseline = 'middle'; fitText(g, '通行止め', 128, 50, 220, 52, FONT, '900'); g.fillStyle = '#222'; fitText(g, 'この先 進入できません', 128, 98, 220, 22, FONT, '800'); });
for (const [ax, v, c] of BARRIERS) {
  const s = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.9), new THREE.MeshBasicMaterial({ map: STOP_SIGN, side: THREE.DoubleSide }));
  s.position.set(ax === 'x' ? v : c, 1.6, ax === 'x' ? c : v); s.rotation.y = ax === 'x' ? Math.PI / 2 : 0; scene.add(s);
}

// 床の明かり(街灯の下のぼんやりした光)
for (const [x, z, r, col] of LIGHT_POOLS) floorQuad('pool', x - r, z - r, x + r, z + r, 0.18, null, col);

// ---------------------------------------------------------------------
//  まとめて描画に登録
// ---------------------------------------------------------------------
flushBag('sidewalk', PAVE_MAT);
flushBag('props', new THREE.MeshLambertMaterial({ vertexColors: true }));
flushBag('car', new THREE.MeshLambertMaterial({ vertexColors: true }));
flushBag('rail', new THREE.MeshLambertMaterial({ vertexColors: true }));
flushBag('bridgeDeck', new THREE.MeshLambertMaterial({ vertexColors: true }));
flushBag('glassWall', new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.32, depthWrite: false }));
flushQuads('door', new THREE.MeshBasicMaterial({ map: DOOR_TEX }));
flushQuads('lobby', new THREE.MeshBasicMaterial({ map: LOBBY_TEX, polygonOffset: true, polygonOffsetFactor: -1 }));
flushBag('plazaTop', new THREE.MeshLambertMaterial({ vertexColors: true }));
flushBag('leaf', toon(0xffffff, { vertexColors: true }));
flushBag('glow', new THREE.MeshBasicMaterial({ vertexColors: true }));
flushBag('sigG', new THREE.MeshBasicMaterial({ vertexColors: true }));
flushQuads('marks', new THREE.MeshBasicMaterial({ vertexColors: true, color: 0xb0b0b0, polygonOffset: true, polygonOffsetFactor: -1 }));
flushQuads('stop', new THREE.MeshBasicMaterial({ map: STOP_TEX, transparent: true, color: 0xb8b8b8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
const POOL_MESH = flushQuads('pool', new THREE.MeshBasicMaterial({ map: GLOW_TEX, vertexColors: true, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false }), 1);
flushQuads('sf', new THREE.MeshBasicMaterial({ map: SF_TEX, color: 0xe8e8e8 }));
flushQuads('vs', new THREE.MeshBasicMaterial({ map: VS_TEX }));
flushQuads('hs', new THREE.MeshBasicMaterial({ map: HS_TEX }));
flushQuads('af', new THREE.MeshBasicMaterial({ map: AF_TEX }));
flushQuads('flag', new THREE.MeshBasicMaterial({ map: FLAG_TEX, color: 0xd0d0d0 }));
const VEND_TEX = canvasTex(64, 96, (g) => { g.fillStyle = '#eef4ff'; g.fillRect(0, 0, 64, 96); g.fillStyle = '#c8d8f0'; g.fillRect(0, 0, 64, 10); const cols = ['#ff5d5d', '#ffd24d', '#5dd39e', '#5db6ff', '#ff8ad8', '#ffffff', '#c8a070', '#3a3a3a']; for (let r = 0; r < 3; r++) for (let k = 0; k < 4; k++) { g.fillStyle = cols[(r * 4 + k * 3) % cols.length]; g.fillRect(5 + k * 14, 16 + r * 20, 9, 14); g.fillStyle = '#3a6ad8'; g.fillRect(5 + k * 14, 31 + r * 20, 9, 2); } g.fillStyle = '#2a2a30'; g.fillRect(8, 80, 48, 10); });
flushQuads('vend', new THREE.MeshBasicMaterial({ map: VEND_TEX }));
QUADS.clear();

