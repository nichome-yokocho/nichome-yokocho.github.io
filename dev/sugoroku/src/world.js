// ============================================================
//  3Dの新宿と代々木公園(ドット調のテクスチャ、低い解像度で描いて拡大)
// ============================================================
import * as THREE from 'three';
import { SCALE as S, areaOf } from './data.js';
import { tex, facadeCanvas, groundCanvas, squareCanvas, flagCanvas, signCanvas, storeCanvas, brandCanvas, personCanvas, RB } from './pix.js';

class Batch {
  constructor() { this.p = []; this.n = []; this.uv = []; this.c = []; this.i = []; }
  quad(a, b, c, d, nrm, uv, col) {
    const base = this.p.length / 3;
    for (const v of [a, b, c, d]) this.p.push(v[0], v[1], v[2]);
    for (let k = 0; k < 4; k++) this.n.push(nrm[0], nrm[1], nrm[2]);
    this.uv.push(...(uv || [0, 0, 1, 0, 1, 1, 0, 1]));
    if (col) for (let k = 0; k < 4; k++) this.c.push(col.r, col.g, col.b);
    this.i.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  tri(a, b, c, nrm, col) {
    const base = this.p.length / 3;
    for (const v of [a, b, c]) this.p.push(v[0], v[1], v[2]);
    for (let k = 0; k < 3; k++) this.n.push(nrm[0], nrm[1], nrm[2]);
    this.uv.push(0, 0, 1, 0, 0, 1);
    if (col) for (let k = 0; k < 3; k++) this.c.push(col.r, col.g, col.b);
    this.i.push(base, base + 1, base + 2);
  }
  mesh(mat) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    if (this.c.length) g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setIndex(this.i); g.computeBoundingSphere();
    return new THREE.Mesh(g, mat);
  }
}
function rtex(canvas, rx, ry) { const t = tex(canvas); t.wrapS = t.wrapT = THREE.RepeatWrapping; if (rx) t.repeat.set(rx, ry); return t; }
function mesh(geo, mat, x, y, z) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); return m; }
function pick(r, a) { return a[Math.floor(r() * a.length)]; }

// もじった店名(名前だけ。ロゴや配色は本物に寄せない)
const BRANDS = [
  ['セブントゥエルブ', '#2a7a5a', '#fff'], ['ファミリーモート', '#3a5ab0', '#fff'], ['ローソソ', '#7a3ab0', '#fff'], ['H&W', '#222', '#fff'],
  ['ユニシロ', '#c03050', '#fff'], ['マクドナルゾ', '#e8a030', '#3a1a00'], ['スターパックス', '#3a3a3a', '#ffe7a8'], ['吉田家', '#e0e0e0', '#c02020'],
  ['ビックリカメラ', '#f0f0f0', '#c02060'], ['ドン・キホーテン', '#ffe14a', '#c02020'], ['マツモトキヨスギ', '#ffe14a', '#2a4a9a'], ['紀伊國家書店', '#5a3a2a', '#fff'],
  ['カラオケ歌の鉄人', '#3a1a5a', '#ffe14a'],
];
const SMALL = [['居酒屋', '#b03020', '#fff'], ['ラーメン', '#f0e0c0', '#b02020'], ['カフェ', '#5a3a2a', '#fff'], ['BAR', '#2a2a3a', '#ff7ad0'], ['薬', '#2a5ab0', '#fff'], ['ホテル', '#3a2a4a', '#ffd88a'], ['焼肉', '#2a2a2a', '#ff7a3a'], ['美容室', '#f0f0f0', '#3a3a3a']];
// 決まった場所に置く店(x,y,w,d は px、h は高さ)
const SPOTS = [
  ['ビックリカメラ', 942, 520, 60, 46, 6], ['紀伊國家書店', 1012, 528, 52, 40, 5], ['ユニシロ', 1150, 528, 56, 40, 5], ['H&W', 1150, 634, 44, 38, 4],
  ['マクドナルゾ', 1210, 636, 30, 30, 2.6], ['スターパックス', 1360, 634, 36, 30, 2.6], ['セブントゥエルブ', 1316, 660, 26, 26, 2.4], ['ファミリーモート', 1236, 700, 28, 26, 2.4],
  ['ドン・キホーテン', 958, 282, 62, 44, 6], ['吉田家', 862, 300, 34, 26, 2.6], ['ローソソ', 540, 634, 32, 28, 2.4], ['マツモトキヨスギ', 1132, 394, 40, 32, 3.5],
  ['カラオケ歌の鉄人', 1000, 252, 42, 40, 5], ['セブントゥエルブ', 610, 900, 30, 26, 2.4], ['ファミリーモート', 1120, 160, 30, 26, 2.4], ['吉田家', 800, 1210, 30, 24, 2.4],
];

export function buildWorld(scene, G) {
  const { nodes, roads, parkRoads } = G;
  let seed = 4242; const r = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const world = new THREE.Group(); scene.add(world);
  const out = { sq: [], park: new THREE.Group(), event: new THREE.Group(), closed: new THREE.Group(), crowd: [] };

  // ---------- 空・光 ----------
  scene.background = new THREE.Color('#9ad4f8');
  scene.fog = new THREE.Fog('#bfe4fa', 110, 260);
  scene.add(new THREE.HemisphereLight('#ffffff', '#8a8070', 1.1));
  const sun = new THREE.DirectionalLight('#fff4e0', 1.6); sun.position.set(-40, 80, 50); scene.add(sun);

  // ---------- 地面 ----------
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), new THREE.MeshLambertMaterial({ map: rtex(groundCanvas('concrete'), 150, 150) }));
  ground.rotation.x = -Math.PI / 2; ground.position.set(45, 0, 60); world.add(ground);
  const flat = (shape, mat, y) => { const m = new THREE.Mesh(new THREE.ShapeGeometry(shape), mat); m.rotation.x = Math.PI / 2; m.position.y = y; world.add(m); return m; };
  const grassMat = new THREE.MeshLambertMaterial({ map: rtex(groundCanvas('grass'), 1, 1), side: THREE.DoubleSide }); grassMat.map.repeat.set(.5, .5);
  const shapeFrom = (pts) => { const sh = new THREE.Shape(); pts.forEach(([x, y], i) => (i ? sh.lineTo(x * S, y * S) : sh.moveTo(x * S, y * S))); return sh; };
  const PARKPOLY = [[110, 1440], [700, 1440], [722, 1700], [705, 2240], [140, 2240], [96, 1800]];
  flat(shapeFrom([[60, 390], [270, 390], [270, 830], [60, 830]]), grassMat, 0.015);
  flat(shapeFrom([[1130, 920], [1700, 870], [1790, 920], [1790, 1310], [1140, 1310], [1115, 1100]]), grassMat, 0.015);
  flat(shapeFrom(PARKPOLY), grassMat, 0.015);
  const water = new THREE.MeshLambertMaterial({ color: '#4aa0d8', side: THREE.DoubleSide });
  const ell = (cx, cy, rx, ry, mat, y) => { const sh = new THREE.Shape(); sh.absellipse(cx * S, cy * S, rx * S, ry * S, 0, Math.PI * 2); return flat(sh, mat, y); };
  ell(1450, 1110, 60, 32, water, 0.03); ell(1530, 1240, 70, 26, water, 0.03); ell(140, 620, 40, 26, water, 0.03); ell(330, 1660, 66, 40, water, 0.03);
  const tileMat = new THREE.MeshLambertMaterial({ map: rtex(groundCanvas('tile'), 1, 1), side: THREE.DoubleSide }); tileMat.map.repeat.set(.6, .6);
  ell(420, 2070, 170, 120, tileMat, 0.022);
  // 線路
  const gravel = new THREE.Mesh(new THREE.PlaneGeometry(7.5, 420), new THREE.MeshLambertMaterial({ map: rtex(groundCanvas('gravel'), 4, 210) }));
  gravel.rotation.x = -Math.PI / 2; gravel.position.set(38.5, 0.02, 60); world.add(gravel);
  const railB = new Batch(); const railCol = new THREE.Color('#9a9aa0'), sleep = new THREE.Color('#5a4a3a');
  for (let x = 35.6; x < 41.5; x += 1.6) { railB.quad([x, .06, -150], [x + .1, .06, -150], [x + .1, .06, 270], [x, .06, 270], [0, 1, 0], null, railCol); railB.quad([x + .7, .06, -150], [x + .8, .06, -150], [x + .8, .06, 270], [x + .7, .06, 270], [0, 1, 0], null, railCol); }
  for (let z = -150; z < 270; z += .9) railB.quad([35.3, .04, z], [41.8, .04, z], [41.8, .04, z + .25], [35.3, .04, z + .25], [0, 1, 0], null, sleep);
  world.add(railB.mesh(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })));

  // ---------- 道 ----------
  const side = new Batch(), asph = new Batch(), dash = new Batch(), ped = new Batch(), pathB = new Batch();
  const cS = new THREE.Color('#ddd6c8'), cA = new THREE.Color('#5a5e68'), cD = new THREE.Color('#f4ecd0'), cP = new THREE.Color('#e8c8a8'), cPark = new THREE.Color('#e4d8b8');
  const ribbon = (b, pts, w, y, col) => {
    for (let i = 1; i < pts.length; i++) {
      const [x0, z0] = pts[i - 1], [x1, z1] = pts[i]; const L = Math.hypot(x1 - x0, z1 - z0) || 1; const nx = (z1 - z0) / L * w / 2, nz = -(x1 - x0) / L * w / 2;
      b.quad([x0 - nx, y, z0 - nz], [x1 - nx, y, z1 - nz], [x1 + nx, y, z1 + nz], [x0 + nx, y, z0 + nz], [0, 1, 0], null, col);
    }
    for (const [x, z] of pts) { const seg = 10; for (let k = 0; k < seg; k++) { const a0 = k / seg * Math.PI * 2, a1 = (k + 1) / seg * Math.PI * 2; b.tri([x, y, z], [x + Math.cos(a0) * w / 2, y, z + Math.sin(a0) * w / 2], [x + Math.cos(a1) * w / 2, y, z + Math.sin(a1) * w / 2], [0, 1, 0], col); } }
  };
  for (const rd of roads) {
    const pts = rd.pts.map(([x, y]) => [x * S, y * S]);
    if (rd.under) { ribbon(ped, pts, 0.8, 0.09, cP); continue; }
    ribbon(side, pts, rd.w * S + 1.4, 0.025, cS);
    ribbon(asph, pts, rd.w * S, 0.035, cA);
    if (rd.w >= 26) for (let i = 1; i < pts.length; i++) {
      const [x0, z0] = pts[i - 1], [x1, z1] = pts[i]; const L = Math.hypot(x1 - x0, z1 - z0); const ux = (x1 - x0) / L, uz = (z1 - z0) / L;
      for (let t = 0.6; t < L - 0.6; t += 1.6) { const ax = x0 + ux * t, az = z0 + uz * t, bx = ax + ux * .8, bz = az + uz * .8, nx = uz * .06, nz = -ux * .06; dash.quad([ax - nx, .045, az - nz], [bx - nx, .045, bz - nz], [bx + nx, .045, bz + nz], [ax + nx, .045, az + nz], [0, 1, 0], null, cD); }
    }
  }
  for (const rd of parkRoads) ribbon(pathB, rd.pts.map(([x, y]) => [x * S, y * S]), rd.w * S + .5, 0.03, cPark);
  const vmat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  world.add(side.mesh(vmat), asph.mesh(vmat), dash.mesh(vmat), ped.mesh(vmat), pathB.mesh(vmat));
  const zebra = new Batch(); const cZ = new THREE.Color('#f8f4ea');
  for (const n of nodes) if (n.j && n.adj.length >= 3 && !n.park) for (let k = -2; k <= 2; k++) { const x = n.wx - 1.6, z = n.wz + k * .35; zebra.quad([x, .05, z], [x + .5, .05, z], [x + .5, .05, z + .18], [x, .05, z + .18], [0, 1, 0], null, cZ); }
  world.add(zebra.mesh(vmat));

  // ---------- 道からの距離 ----------
  const segs = []; for (const rd of roads.concat(parkRoads)) { if (rd.under) continue; for (let i = 1; i < rd.pts.length; i++) segs.push([rd.pts[i - 1][0], rd.pts[i - 1][1], rd.pts[i][0], rd.pts[i][1], rd.w]); }
  const sd = (px, py, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy; let t = l ? ((px - ax) * dx + (py - ay) * dy) / l : 0; t = Math.max(0, Math.min(1, t)); return [Math.hypot(px - ax - dx * t, py - ay - dy * t), ax + dx * t, ay + dy * t]; };
  const nearRoad = (x, y, m) => segs.some((s) => sd(x, y, s[0], s[1], s[2], s[3])[0] < s[4] / 2 + m);
  const nearestRoadPt = (x, y) => { let best = null, bd = 1e9; for (const s of segs) { const [d, qx, qy] = sd(x, y, s[0], s[1], s[2], s[3]); const e = d - s[4] / 2; if (e < bd) { bd = e; best = [qx, qy, e]; } } return best; };
  const inR = (x, y, a) => x > a[0] && x < a[2] && y > a[1] && y < a[3];
  const inPoly = (x, y, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) c = !c; } return c; };

  // ---------- ビル ----------
  const KINDS = ['office', 'glass', 'apart', 'brick', 'white', 'neon', 'pink', 'dark'];
  const walls = {}; KINDS.forEach((k) => { walls[k] = new Batch(); });
  const roofs = new Batch(), stores = new Batch();
  const ROOF = ['#9a9ea8', '#8a8e98', '#a8aab0', '#b8b4aa', '#7a7e88'];
  const signs = [];   // [key, x, y, z, rotY, w, h]
  function box(x, z, w, d, h, kind, roofCol) {
    const x0 = x, x1 = x + w, z0 = z, z1 = z + d, B = walls[kind], u = w / 2, uz = d / 2, v = h / 2.4;
    B.quad([x0, 0, z1], [x1, 0, z1], [x1, h, z1], [x0, h, z1], [0, 0, 1], [0, 0, u, 0, u, v, 0, v]);
    B.quad([x1, 0, z0], [x0, 0, z0], [x0, h, z0], [x1, h, z0], [0, 0, -1], [0, 0, u, 0, u, v, 0, v]);
    B.quad([x1, 0, z1], [x1, 0, z0], [x1, h, z0], [x1, h, z1], [1, 0, 0], [0, 0, uz, 0, uz, v, 0, v]);
    B.quad([x0, 0, z0], [x0, 0, z1], [x0, h, z1], [x0, h, z0], [-1, 0, 0], [0, 0, uz, 0, uz, v, 0, v]);
    const rc = new THREE.Color(roofCol || ROOF[Math.floor(r() * ROOF.length)]);
    roofs.quad([x0, h, z1], [x1, h, z1], [x1, h, z0], [x0, h, z0], [0, 1, 0], null, rc);
    roofs.quad([x0, h, z1], [x1, h, z1], [x1, h + .25, z1], [x0, h + .25, z1], [0, 0, 1], null, rc.clone().multiplyScalar(.8));
    if (h > 5 && r() < .5) { const rw = Math.min(w, d) * .4, rx = x0 + w * .3, rz = z0 + d * .3, hh = h + .7; roofs.quad([rx, hh, rz + rw], [rx + rw, hh, rz + rw], [rx + rw, hh, rz], [rx, hh, rz], [0, 1, 0], null, rc.clone().multiplyScalar(.85)); }
  }
  // 1階の店先(道に面している面)。face: 0南 1北 2東 3西
  function storefront(x, z, w, d, face, variant) {
    const u0 = variant * .25, o = .03, h = 1.25;
    const uvs = (len) => { const n = Math.max(1, Math.round(len / 2)); return [u0, 0, u0 + .25 * n, 0, u0 + .25 * n, 1, u0, 1]; };
    if (face === 0) stores.quad([x, 0, z + d + o], [x + w, 0, z + d + o], [x + w, h, z + d + o], [x, h, z + d + o], [0, 0, 1], uvs(w));
    if (face === 1) stores.quad([x + w, 0, z - o], [x, 0, z - o], [x, h, z - o], [x + w, h, z - o], [0, 0, -1], uvs(w));
    if (face === 2) stores.quad([x + w + o, 0, z + d], [x + w + o, 0, z], [x + w + o, h, z], [x + w + o, h, z + d], [1, 0, 0], uvs(d));
    if (face === 3) stores.quad([x - o, 0, z], [x - o, 0, z + d], [x - o, h, z + d], [x - o, h, z], [-1, 0, 0], uvs(d));
  }
  function faceTo(bx, by, w, d) { const q = nearestRoadPt(bx + w / 2, by + d / 2); if (!q) return 0; const dx = q[0] - (bx + w / 2), dy = q[1] - (by + d / 2); return Math.abs(dx) / w > Math.abs(dy) / d ? (dx > 0 ? 2 : 3) : (dy > 0 ? 0 : 1); }
  function addSign(key, bx, by, w, d, h, face, big) {
    const X = bx * S, Z = by * S, W = w * S, D = d * S, sw = Math.min(big ? 3.2 : 1.6, (face < 2 ? W : D) * .9), sh = sw / 4, y = Math.min(h - sh / 2 - .1, big ? Math.min(h - .8, 2.6) : 1.75);
    if (face === 0) signs.push([key, X + W / 2, y, Z + D + .06, 0, sw, sh]);
    if (face === 1) signs.push([key, X + W / 2, y, Z - .06, Math.PI, sw, sh]);
    if (face === 2) signs.push([key, X + W + .06, y, Z + D / 2, Math.PI / 2, sw, sh]);
    if (face === 3) signs.push([key, X - .06, y, Z + D / 2, -Math.PI / 2, sw, sh]);
  }
  const vend = [];
  const NOBUILD = [[50, 380, 280, 840], [690, -2000, 850, 4000], [320, 440, 480, 640], [660, 400, 880, 880], [380, 640, 640, 760], [960, 610, 1090, 710], [830, 1540, 960, 1660]];
  for (const sp of SPOTS) NOBUILD.push([sp[1] - 4, sp[2] - 4, sp[1] + sp[3] + 4, sp[2] + sp[4] + 4]);
  const inGyoen = (x, y) => x > 1110 && y > 880 && x < 1800 && y < 1320;
  const inPark = (x, y) => x > 90 && x < 740 && y > 1420 && y < 2270;
  for (let y = -10; y < 1440; y += 32) for (let x = -10; x < 1820; x += 32) {
    const w = 20 + r() * 22, d = 18 + r() * 22, bx = x + r() * 8, by = y + r() * 8;
    if (NOBUILD.some((z) => inR(bx + w / 2, by + d / 2, z)) || inGyoen(bx + w / 2, by + d / 2) || inPark(bx + w / 2, by + d / 2)) continue;
    if ([[bx, by], [bx + w, by], [bx, by + d], [bx + w, by + d], [bx + w / 2, by + d / 2]].some(([a, b]) => nearRoad(a, b, 9))) continue;
    const ar = areaOf(bx, by); let h, kind;
    if (ar === '西新宿') { h = 5 + r() * 9 + (r() < .2 ? 6 : 0); kind = r() < .6 ? 'glass' : 'office'; }
    else if (ar === '歌舞伎町') { h = 2.6 + r() * 4.2; kind = r() < .6 ? 'neon' : 'dark'; }
    else if (ar === '新宿二丁目') { h = 2.2 + r() * 2.6; kind = r() < .45 ? 'pink' : r() < .6 ? 'neon' : 'apart'; }
    else if (ar === '新大久保') { h = 2.2 + r() * 2.8; kind = r() < .5 ? 'brick' : 'apart'; }
    else if (ar === '新宿三丁目' || ar === '新宿五〜七丁目') { h = 2.6 + r() * 4; kind = pick(r, ['office', 'white', 'apart', 'brick', 'dark']); }
    else { h = 2.2 + r() * 3.6; kind = pick(r, ['office', 'apart', 'brick', 'white']); }
    box(bx * S, by * S, w * S, d * S, h, kind);
    const q = nearestRoadPt(bx + w / 2, by + d / 2);
    if (q && q[2] < Math.max(w, d) / 2 + 22) {
      const f = faceTo(bx, by, w, d); storefront(bx * S, by * S, w * S, d * S, f, Math.floor(r() * 4));
      if (r() < .35) addSign('s' + Math.floor(r() * SMALL.length), bx, by, w, d, h, f, false);
      if (r() < .12) { const ox = f === 0 || f === 1 ? (bx + 4) * S : (f === 2 ? (bx + w) * S + .3 : bx * S - .3), oz = f === 2 || f === 3 ? (by + 4) * S : (f === 0 ? (by + d) * S + .3 : by * S - .3); vend.push([ox, oz]); }
    }
  }
  // もじり看板の店
  for (const [nm, x, y, w, d, h] of SPOTS) { const f = faceTo(x, y, w, d); box(x * S, y * S, w * S, d * S, h, h > 4 ? 'white' : 'apart'); storefront(x * S, y * S, w * S, d * S, f, Math.floor(r() * 4)); addSign('b' + BRANDS.findIndex((b) => b[0] === nm), x, y, w, d, h, f, true); }
  // まわりの街(360度)
  for (let y = -900; y < 3000; y += 46) for (let x = -900; x < 3000; x += 46) {
    if (x > -40 && x < 1830 && y > -40 && y < 1440) continue;
    if (inPark(x + 20, y + 20) || (x > 60 && x < 760 && y > 1380 && y < 2290)) continue;
    if (x > 660 && x < 880) continue;
    if (x > 820 && x < 980 && y > 1520 && y < 1680) continue;
    if (((x + 900) % 230) < 40 || ((y + 900) % 230) < 40) continue;
    const w = 26 + r() * 16, d = 26 + r() * 16;
    const west = x < 300 && y < 1300 && y > -200;
    const h = west ? 7 + r() * 10 : 2.2 + r() * 4;
    box(x * S, y * S, w * S, d * S, h, west ? (r() < .6 ? 'glass' : 'office') : pick(r, ['office', 'apart', 'brick', 'white', 'dark']));
  }
  // ---------- 名所 ----------
  box(340 * S, 520 * S, 120 * S, 100 * S, 6, 'white', '#c8ccd4');
  box(345 * S, 470 * S, 50 * S, 45 * S, 22, 'office', '#d8dce4'); box(405 * S, 470 * S, 50 * S, 45 * S, 22, 'office', '#d8dce4');
  box(355 * S, 478 * S, 30 * S, 28 * S, 25, 'white', '#e8ecf4'); box(415 * S, 478 * S, 30 * S, 28 * S, 25, 'white', '#e8ecf4');
  box(670 * S, 410 * S, 196 * S, 470 * S, 1.8, 'white', '#b8bcc6');
  for (let z = 420; z < 880; z += 40) roofs.quad([680 * S, 2.2, (z + 24) * S], [856 * S, 2.2, (z + 24) * S], [856 * S, 2.2, z * S], [680 * S, 2.2, z * S], [0, 1, 0], null, new THREE.Color('#d8dce4'));
  signs.push(['t新宿駅', 866 * S + .06, 1.3, 600 * S, Math.PI / 2, 3, .75]);
  box(970 * S, 620 * S, 110 * S, 80 * S, 6, 'white', '#c8b8a0'); signs.push(['b伊勢単', 1025 * S, 4.6, 619 * S - .06, Math.PI, 3.6, .9]);
  // 原宿駅(三角屋根の駅舎)
  box(850 * S, 1560 * S, 90 * S, 70 * S, 2.6, 'white', '#f0ece0');
  const hjRoof = new THREE.Mesh(new THREE.ConeGeometry(3.4, 1.8, 4), new THREE.MeshLambertMaterial({ color: '#4a6a8a', flatShading: true })); hjRoof.position.set(895 * S, 3.5, 1595 * S); hjRoof.rotation.y = Math.PI / 4; world.add(hjRoof);
  signs.push(['t原宿駅', 849 * S - .06, 1.9, 1595 * S, -Math.PI / 2, 2.6, .65]);
  KINDS.forEach((k) => { world.add(walls[k].mesh(new THREE.MeshLambertMaterial({ map: rtex(facadeCanvas(k)) }))); });
  world.add(roofs.mesh(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })));
  world.add(stores.mesh(new THREE.MeshLambertMaterial({ map: rtex(storeCanvas()) })));
  // 看板
  const signMats = {};
  const signMat = (key) => {
    if (signMats[key]) return signMats[key];
    let cv;
    if (key[0] === 'b') { const b = isNaN(+key.slice(1)) ? [key.slice(1), '#f0f0f0', '#c02040'] : BRANDS[+key.slice(1)]; cv = brandCanvas(b[0], b[1], b[2], 64); }
    else if (key[0] === 's') { const b = SMALL[+key.slice(1)]; cv = brandCanvas(b[0], b[1], b[2], 48); }
    else cv = brandCanvas(key.slice(1), '#1a3a8a', '#fff', 64);
    return (signMats[key] = new THREE.MeshBasicMaterial({ map: tex(cv) }));
  };
  for (const [key, x, y, z, ry, w, h] of signs) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), signMat(key)); m.position.set(x, y, z); m.rotation.y = ry; world.add(m); }
  // コクーン風のタワーと白いドーム
  const pts = []; for (let i = 0; i <= 12; i++) { const t = i / 12; pts.push(new THREE.Vector2(Math.sin(Math.PI * (t * .85 + .08)) * 2.2 + .3, t * 17)); }
  world.add(mesh(new THREE.LatheGeometry(pts, 12), new THREE.MeshLambertMaterial({ map: rtex(facadeCanvas('glass'), 6, 6), color: '#d0e8ff' }), 420 * S, 0, 700 * S));
  world.add(mesh(new THREE.SphereGeometry(2.4, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#f4f4f0', flatShading: true }), 560 * S, 0, 700 * S));
  // 歌舞伎町のゲート
  const red = new THREE.MeshLambertMaterial({ color: '#d0202a' });
  const gate = new THREE.Group();
  gate.add(mesh(new THREE.BoxGeometry(.3, 4, .3), red, -1.4, 2, 0), mesh(new THREE.BoxGeometry(.3, 4, .3), red, 1.4, 2, 0));
  const gsm = new THREE.MeshBasicMaterial({ map: tex(signCanvas('歌舞伎町一番街', '#d0202a', '#ffe7a8')) });
  const gs = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1, .3), [red, red, red, red, gsm, gsm]); gs.position.y = 4.2; gate.add(gs);
  gate.position.set(925 * S, 0, 325 * S); world.add(gate);
  const neonCols = ['#ff4fa3', '#2fe0d0', '#ffe14a', '#ff4a5a', '#a070ff', '#4ad07a'];
  for (let i = 0; i < 80; i++) {
    const kab = i < 50; const x = kab ? 800 + r() * 270 : 1200 + r() * 300, y = kab ? 160 + r() * 190 : 580 + r() * 280;
    if (nearRoad(x, y, 2) || !nearRoad(x, y, 16)) continue;
    world.add(mesh(new THREE.BoxGeometry(.2, .8 + r() * 1.2, .55), new THREE.MeshBasicMaterial({ color: neonCols[Math.floor(r() * neonCols.length)] }), x * S, 2 + r() * 2, y * S));
  }
  const flagM = new THREE.MeshBasicMaterial({ map: tex(flagCanvas()), side: THREE.DoubleSide });
  const poleM = new THREE.MeshLambertMaterial({ color: '#ddd' });
  const flagAt = (x, y, grp, hgt) => { const H = hgt || 3; grp.add(mesh(new THREE.BoxGeometry(.08, H, .08), poleM, x * S, H / 2, y * S)); const f = new THREE.Mesh(new THREE.PlaneGeometry(1.2, .8), flagM); f.position.set(x * S + .6, H - .4, y * S); grp.add(f); };
  for (const [x, y] of [[1270, 640], [1310, 680], [1270, 760], [1310, 800], [1360, 728], [1410, 724], [1460, 700], [1300, 590], [1240, 610]]) flagAt(x, y, world);
  const gh = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.6, 2.2, 8, 1, false, 0, Math.PI), new THREE.MeshLambertMaterial({ color: '#bfe8f8', transparent: true, opacity: .75 })); gh.rotation.z = Math.PI / 2; gh.rotation.y = Math.PI / 2; gh.position.set(1710 * S, 1.2, 1020 * S); world.add(gh);
  const ch = new THREE.Group(); ch.add(mesh(new THREE.BoxGeometry(2, 1.2, 1.6), new THREE.MeshLambertMaterial({ color: '#c8a878' }), 0, .6, 0)); const roof = new THREE.Mesh(new THREE.ConeGeometry(1.7, 1, 4), new THREE.MeshLambertMaterial({ color: '#5a4a3a', flatShading: true })); roof.position.y = 1.7; roof.rotation.y = Math.PI / 4; ch.add(roof); ch.position.set(1540 * S, 0, 1080 * S); world.add(ch);

  // ---------- 街灯・自販機・信号 ----------
  const lamps = [];
  for (const rd of roads) { if (rd.under || rd.w < 22) continue; for (let i = 1; i < rd.pts.length; i++) { const [x0, y0] = rd.pts[i - 1], [x1, y1] = rd.pts[i]; const L = Math.hypot(x1 - x0, y1 - y0); const nx = (y1 - y0) / L, ny = -(x1 - x0) / L; for (let t = 40; t < L - 30; t += 90) for (const sg of [-1, 1]) { const x = x0 + (x1 - x0) * t / L + nx * sg * (rd.w / 2 + 9), y = y0 + (y1 - y0) * t / L + ny * sg * (rd.w / 2 + 9); if (x > 690 && x < 850) continue; lamps.push([x * S, y * S, -sg * nx, -sg * ny]); } } }
  const lampPole = new THREE.InstancedMesh(new THREE.CylinderGeometry(.05, .07, 3, 5), new THREE.MeshLambertMaterial({ color: '#5a5e68' }), lamps.length);
  const lampHead = new THREE.InstancedMesh(new THREE.BoxGeometry(.5, .14, .22), new THREE.MeshBasicMaterial({ color: '#fff6d0' }), lamps.length);
  const o3 = new THREE.Object3D();
  lamps.forEach(([x, z, dx, dz], i) => { o3.position.set(x, 1.5, z); o3.rotation.set(0, 0, 0); o3.updateMatrix(); lampPole.setMatrixAt(i, o3.matrix); o3.position.set(x + dx * .25, 3, z + dz * .25); o3.rotation.set(0, -Math.atan2(dz, dx), 0); o3.updateMatrix(); lampHead.setMatrixAt(i, o3.matrix); });
  world.add(lampPole, lampHead);
  ['#d02a2a', '#2a5ad0', '#f0f0f0'].forEach((c, k) => { const list = vend.filter((_, i) => i % 3 === k); if (!list.length) return; const im = new THREE.InstancedMesh(new THREE.BoxGeometry(.45, 1, .38), new THREE.MeshLambertMaterial({ color: c }), list.length); list.forEach(([x, z], i) => { o3.position.set(x, .5, z); o3.rotation.set(0, 0, 0); o3.updateMatrix(); im.setMatrixAt(i, o3.matrix); }); world.add(im); });
  const sigs = nodes.filter((n) => n.j && n.adj.length >= 3 && !n.park);
  const sigPole = new THREE.InstancedMesh(new THREE.CylinderGeometry(.06, .06, 2.8, 5), new THREE.MeshLambertMaterial({ color: '#c8c8c0' }), sigs.length);
  const sigBox = new THREE.InstancedMesh(new THREE.BoxGeometry(.8, .28, .2), new THREE.MeshLambertMaterial({ color: '#2a2a2a' }), sigs.length);
  const sigLit = new THREE.InstancedMesh(new THREE.BoxGeometry(.18, .18, .22), new THREE.MeshBasicMaterial({ color: '#4ae07a' }), sigs.length);
  sigs.forEach((n, i) => { const x = n.wx + 1.7, z = n.wz + 1.7; o3.rotation.set(0, 0, 0); o3.position.set(x, 1.4, z); o3.updateMatrix(); sigPole.setMatrixAt(i, o3.matrix); o3.position.set(x, 2.8, z); o3.updateMatrix(); sigBox.setMatrixAt(i, o3.matrix); o3.position.set(x - .25, 2.8, z + .02); o3.updateMatrix(); sigLit.setMatrixAt(i, o3.matrix); });
  world.add(sigPole, sigBox, sigLit);

  // ---------- 木 ----------
  const trees = [];
  const addTree = (x, y, kind) => trees.push([x * S, y * S, kind, .7 + r() * .6]);
  for (let i = 0; i < 2600; i++) {
    const x = r() * 1800, y = r() * 2260;
    const park = inR(x, y, [70, 400, 260, 820]) || (inGyoen(x, y) && x > 1130) || inPoly(x, y, PARKPOLY);
    if (!park || nearRoad(x, y, 30)) continue;
    if ([[1450, 1110, 70], [1530, 1240, 75], [140, 620, 50], [1320, 1040, 90], [1710, 1020, 60], [1540, 1080, 40], [330, 1660, 80], [420, 2070, 190], [650, 1600, 60]].some(([cx, cy, rr]) => Math.hypot(x - cx, y - cy) < rr)) continue;
    addTree(x, y, r() < .3 ? 1 : 0);
  }
  for (const rd of roads) { if (rd.under || rd.w < 28) continue; for (let i = 1; i < rd.pts.length; i++) { const [x0, y0] = rd.pts[i - 1], [x1, y1] = rd.pts[i]; const L = Math.hypot(x1 - x0, y1 - y0); const nx = (y1 - y0) / L, ny = -(x1 - x0) / L; for (let t = 80; t < L - 30; t += 90) for (const sg of [-1, 1]) { const x = x0 + (x1 - x0) * t / L + nx * sg * (rd.w / 2 + 9), y = y0 + (y1 - y0) * t / L + ny * sg * (rd.w / 2 + 9); if (x > 690 && x < 850) continue; addTree(x, y, 2); } } }
  const trunkG = new THREE.CylinderGeometry(.12, .16, .8, 5), roundG = new THREE.IcosahedronGeometry(.9, 0), pineG = new THREE.ConeGeometry(.9, 2.2, 6), smallG = new THREE.IcosahedronGeometry(.55, 0);
  const tm = { trunk: new THREE.MeshLambertMaterial({ color: '#7a5a3a', flatShading: true }), round: new THREE.MeshLambertMaterial({ color: '#4a9a4a', flatShading: true }), pine: new THREE.MeshLambertMaterial({ color: '#2f7a46', flatShading: true }), street: new THREE.MeshLambertMaterial({ color: '#5aaa4a', flatShading: true }) };
  const inst = (geo, mat, list, y) => { const m = new THREE.InstancedMesh(geo, mat, Math.max(1, list.length)); const o = new THREE.Object3D(); list.forEach(([x, z, , s], i) => { o.position.set(x, y * s, z); o.scale.setScalar(s); o.rotation.y = i; o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.count = list.length; world.add(m); };
  inst(trunkG, tm.trunk, trees, .4); inst(roundG, tm.round, trees.filter((t) => t[2] === 0), 1.3); inst(pineG, tm.pine, trees.filter((t) => t[2] === 1), 1.6); inst(smallG, tm.street, trees.filter((t) => t[2] === 2), 1.15);

  // ---------- 代々木公園 ----------
  const fount = new THREE.Group(); fount.add(mesh(new THREE.CylinderGeometry(.2, .3, 2.2, 6), new THREE.MeshLambertMaterial({ color: '#e8f8ff' }), 0, 1.1, 0), mesh(new THREE.ConeGeometry(.9, 1.4, 8, 1, true), new THREE.MeshLambertMaterial({ color: '#bfe8ff', transparent: true, opacity: .7 }), 0, 1.6, 0));
  fount.position.set(330 * S, 0, 1660 * S); world.add(fount);
  const gateM = new THREE.MeshLambertMaterial({ color: '#7a5a3a' });
  const pg = new THREE.Group(); pg.add(mesh(new THREE.BoxGeometry(.4, 3.2, .4), gateM, 0, 1.6, -1.8), mesh(new THREE.BoxGeometry(.4, 3.2, .4), gateM, 0, 1.6, 1.8));
  const pgs = new THREE.Mesh(new THREE.PlaneGeometry(4, 1), new THREE.MeshBasicMaterial({ map: tex(brandCanvas('代々木公園', '#2a5a2a', '#fff', 64)), side: THREE.DoubleSide })); pgs.position.set(0, 3.3, 0); pgs.rotation.y = Math.PI / 2; pg.add(pgs);
  pg.position.set(700 * S, 0, 1600 * S); world.add(pg);
  const cs = new THREE.Mesh(new THREE.PlaneGeometry(2.4, .9), new THREE.MeshBasicMaterial({ map: tex(brandCanvas('準備中', '#5a3a7a', '#ffe14a', 48)), side: THREE.DoubleSide })); cs.position.set(700 * S, 1.4, 1600 * S); cs.rotation.y = Math.PI / 2; out.closed.add(cs);
  out.closed.add(mesh(new THREE.BoxGeometry(.15, .15, 3.6), new THREE.MeshLambertMaterial({ color: '#ffd23a' }), 700 * S, .8, 1600 * S));
  world.add(out.closed);
  // レインボーマインドの会場(開くまで隠す)
  const ev = out.event;
  const stage = new THREE.Group();
  stage.add(mesh(new THREE.BoxGeometry(9, 1.3, 3.6), new THREE.MeshLambertMaterial({ color: '#3a3a4a' }), 0, .65, 0));
  stage.add(mesh(new THREE.BoxGeometry(9.1, .12, 3.7), new THREE.MeshBasicMaterial({ color: '#ff4fa3' }), 0, 1.3, 0));
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(7, 3), new THREE.MeshBasicMaterial({ map: tex(flagCanvas()) })); scr.position.set(0, 3.9, 1.6); scr.rotation.y = Math.PI; stage.add(scr);
  const trussM = new THREE.MeshLambertMaterial({ color: '#c8ccd4' });
  stage.add(mesh(new THREE.BoxGeometry(.3, 5.8, .3), trussM, -4.3, 2.9, 1.6), mesh(new THREE.BoxGeometry(.3, 5.8, .3), trussM, 4.3, 2.9, 1.6), mesh(new THREE.BoxGeometry(8.9, .3, .3), trussM, 0, 5.8, 1.6));
  const ban = new THREE.Mesh(new THREE.PlaneGeometry(6, 1), new THREE.MeshBasicMaterial({ map: tex(brandCanvas('RAINBOW MIND', '#ff4fa3', '#fff', 64)) })); ban.position.set(0, 6.5, 1.65); ban.rotation.y = Math.PI; stage.add(ban);
  for (let i = 0; i < 6; i++) stage.add(mesh(new THREE.BoxGeometry(.3, .3, .3), new THREE.MeshBasicMaterial({ color: RB[i] }), -3.75 + i * 1.5, 5.5, 1.3));
  stage.position.set(420 * S, 0, 2205 * S); ev.add(stage); out.stage = stage;
  const tentCols = ['#ff4a6a', '#ffb347', '#ffe14a', '#4ad07a', '#3a9dff', '#a070ff', '#ffffff'];
  const tent = (x, y, c) => { const g = new THREE.Group(); g.add(mesh(new THREE.BoxGeometry(1.6, 1.1, 1.4), new THREE.MeshLambertMaterial({ color: '#f4f0e8' }), 0, .55, 0)); const rf = new THREE.Mesh(new THREE.ConeGeometry(1.25, .8, 4), new THREE.MeshLambertMaterial({ color: c, flatShading: true })); rf.position.y = 1.5; rf.rotation.y = Math.PI / 4; g.add(rf); g.position.set(x * S, 0, y * S); ev.add(g); };
  for (let i = 0; i < 4; i++) { tent(285, 1960 + i * 30, tentCols[i]); tent(555, 1950 + i * 30, tentCols[(i + 3) % 7]); }
  for (let i = 0; i < 3; i++) tent(360 + i * 60, 1990, tentCols[(i + 5) % 7]);
  for (const [x, y] of [[300, 2140], [540, 2140], [360, 1950], [480, 1950], [640, 1660], [640, 1540], [420, 1880]]) flagAt(x, y, ev, 3.6);
  const arch = new THREE.Group(); RB.forEach((c, i) => { arch.add(new THREE.Mesh(new THREE.TorusGeometry(2.6 - i * .25, .12, 4, 14, Math.PI), new THREE.MeshBasicMaterial({ color: c }))); });
  arch.position.set(705 * S, 0, 1600 * S); arch.rotation.y = Math.PI / 2; ev.add(arch);
  const npcs = ['npc1', 'npc2', 'npc3', 'npc4', 'gachi', 'drag', 'mae', 'kuma', 'hoso'];
  const npcTex = {}; const nt = (k, p) => npcTex[k + p] || (npcTex[k + p] = tex(personCanvas(k, p)));
  for (let i = 0; i < 90; i++) {
    const a = r() * Math.PI * 2, rr = 30 + r() * 140, x = 420 + Math.cos(a) * rr * 1.2, y = 2080 + Math.sin(a) * rr * .7;
    if (nearRoad(x, y, 14) || y > 2175 || !inPoly(x, y, PARKPOLY)) continue;
    const k = npcs[Math.floor(r() * npcs.length)];
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: nt(k, 'stand'), alphaTest: .5 })); sp.scale.set(1.3, 2, 1); sp.center.set(.5, .03); sp.position.set(x * S, 0, y * S);
    sp.userData = { ph: r() * 6, jump: nt(k, 'jump'), stand: nt(k, 'stand') }; ev.add(sp); out.crowd.push(sp);
  }
  ev.visible = false; world.add(ev);

  // ---------- マス ----------
  const sqGeo = new THREE.CylinderGeometry(.9, .95, .22, 20);
  const topMats = {}, sideMats = {};
  const topMat = (t) => topMats[t] || (topMats[t] = new THREE.MeshLambertMaterial({ map: tex(squareCanvas(t)) }));
  const sideMat = (t) => sideMats[t] || (sideMats[t] = new THREE.MeshLambertMaterial({ color: t === 'station' ? '#9aa8c0' : '#f4f0e6' }));
  const link = new Batch(), linkP = new Batch(); const cL = new THREE.Color('#fff8e8'), cLp = new THREE.Color('#ffd0f0');
  const done = new Set();
  for (const n of nodes) for (const m of n.adj) {
    const k = Math.min(n.id, m) + ':' + Math.max(n.id, m); if (done.has(k)) continue; done.add(k);
    const a = nodes[m]; const L = Math.hypot(a.wx - n.wx, a.wz - n.wz), ux = (a.wx - n.wx) / L, uz = (a.wz - n.wz) / L, nx = uz * .22, nz = -ux * .22;
    (n.park ? linkP : link).quad([n.wx - nx, .07, n.wz - nz], [a.wx - nx, .07, a.wz - nz], [a.wx + nx, .07, a.wz + nz], [n.wx + nx, .07, n.wz + nz], [0, 1, 0], null, n.park ? cLp : cL);
  }
  world.add(link.mesh(vmat)); out.park.add(linkP.mesh(vmat));
  for (const n of nodes) {
    const m = new THREE.Mesh(sqGeo, [sideMat(n.type), topMat(n.type), sideMat(n.type)]);
    m.position.set(n.wx, .13, n.wz); m.rotation.y = -Math.PI / 2;
    (n.park ? out.park : world).add(m); out.sq[n.id] = m;
  }
  out.park.visible = false; world.add(out.park);
  out.world = world;
  return out;
}
