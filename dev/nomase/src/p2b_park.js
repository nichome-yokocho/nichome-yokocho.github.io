
// =====================================================================
//  新宿御苑(新宿通りの南。北側の2つの門から入る)
//  西:英国風景式庭園の大芝生/北東:竹林の小径/南東:日本庭園の池と中島・築山
//  南西:整形式庭園(プラタナス並木とバラの花壇)
// =====================================================================
BOUND.z1 = 230;
const PARK = { x0: -70, x1: 58, z0: 104, z1: 230 };
const TREES_TMP = [];
const GATES = [{ x: -40, name: '新宿門' }, { x: 28, name: '大木戸門' }];
const PN = {
  GW1: [-40, 96, 0], GW2: [-40, 110, 0], GE1: [28, 96, 0], GE2: [28, 110, 0], N3: [-10, 110, 0],
  L1: [-64, 110, 0], L2: [-64, 176, 0], L3: [-30, 182, 0], L4: [0, 178, 0], L5: [-30, 145, 0], L6: [0, 122, 0],
  B1: [10, 122, 0], B2: [22, 130, 0], B3: [14, 142, 0], B4: [30, 150, 0], B5: [46, 140, 0], B6: [50, 118, 0], B7: [48, 162, 0], B8: [28, 168, 0],
  J1: [4, 182, 0], J2: [3, 196, 0], WB: [12.5, 196, 1.25], ISL: [22, 196, 0.3], EB: [31, 196, 1.25], J4: [41, 196, 0], HILL: [46, 184, 3.5], E1: [54, 200, 0], J7: [54, 226, 0], J6: [30, 226, 0], J8: [8, 226, 0], JS: [4, 212, 0],
  F1: [-64, 190, 0], F2: [-30, 190, 0], F3: [-4, 190, 0], F4: [-64, 226, 0], F5: [-30, 226, 0], F6: [-4, 226, 0],
};
const PK_MAIN = [['GW1', 'GW2'], ['GE1', 'GE2'], ['GW2', 'N3'], ['N3', 'GE2'], ['GW2', 'L1'], ['L1', 'L2'], ['L2', 'L3'], ['L3', 'L4'], ['L4', 'L6'], ['L6', 'N3'],
  ['L6', 'B1'], ['B1', 'B2'], ['B2', 'B3'], ['B3', 'B4'], ['B4', 'B5'], ['B5', 'B6'], ['B6', 'GE2'], ['B4', 'B8'], ['B5', 'B7'], ['B7', 'B8'], ['B8', 'L4'],
  ['L4', 'J1'], ['J1', 'J2'], ['EB', 'J4'], ['J4', 'HILL'], ['HILL', 'B7'], ['J4', 'E1'], ['E1', 'J7'], ['J7', 'J6'], ['J6', 'J8'], ['J8', 'JS'], ['JS', 'J2'], ['J2', 'WB'],
  ['L2', 'F1'], ['L3', 'F2'], ['F1', 'F2'], ['F2', 'F3'], ['F3', 'J1'], ['F1', 'F4'], ['F2', 'F5'], ['F3', 'F6'], ['F4', 'F5'], ['F5', 'F6'], ['F6', 'J8']];
const PK_LAWN = [['L1', 'L5'], ['L5', 'L4'], ['L5', 'L6'], ['L5', 'L3'], ['GW2', 'L5']];
const PK_BRIDGE = [['WB', 'ISL'], ['ISL', 'EB']];
const PK_LINKS = PK_MAIN.concat(PK_LAWN, PK_BRIDGE);
function segDist(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz;
  const t = L2 ? clamp(((px - ax) * dx + (pz - az) * dz) / L2, 0, 1) : 0;
  return Math.hypot(px - ax - dx * t, pz - az - dz * t);
}
const POND_A = [{ x0: 8, x1: 36, z0: 189, z1: 203 }, { x0: 11, x1: 33, z0: 187, z1: 205 }];
const POND_B = [{ x0: 36, x1: 52, z0: 209, z1: 219 }, { x0: 38.5, x1: 49.5, z0: 207, z1: 221 }];
const ISLAND = { x0: 18.5, x1: 25.5, z0: 192.5, z1: 199.5 };
const HILLC = { x: 46, z: 184, r: 8, h: 3.5 };
const GREENHOUSE = { x0: -60, x1: -50, z0: 130, z1: 140 };
const RESTHOUSE = { x0: -14, x1: -6, z0: 140, z1: 150 };
const HEDGE_AREAS = [{ x0: -60, x1: -34, z0: 194, z1: 222 }, { x0: -26, x1: -8, z0: 194, z1: 222 }];
const BRIDGE_W = { x0: 5, x1: 18.5, z0: 194.8, z1: 197.2 }, BRIDGE_E = { x0: 25.5, x1: 39, z0: 194.8, z1: 197.2 };
const NOGO = [...POND_A, ...POND_B, ISLAND, { x0: HILLC.x - HILLC.r, x1: HILLC.x + HILLC.r, z0: HILLC.z - HILLC.r, z1: HILLC.z + HILLC.r }, GREENHOUSE, RESTHOUSE, ...HEDGE_AREAS, BRIDGE_W, BRIDGE_E];
function clearSpot(x, z, r, links = PK_LINKS) {
  for (const [a, b] of links) { const A = PN[a], B = PN[b]; if (segDist(x, z, A[0], A[1], B[0], B[1]) < r) return false; }
  for (const q of NOGO) if (inRect(x, z, q, r * 0.6)) return false;
  return x > PARK.x0 + 1.5 && x < PARK.x1 - 1.5 && z > PARK.z0 + 1.5 && z < PARK.z1 - 1.5;
}

// ---------------------------------------------------------------------
//  地面(芝生・砂利道・池のふち)を1枚の絵に描く
// ---------------------------------------------------------------------
{
  const S = 8, W = (PARK.x1 - PARK.x0) * S, H = (PARK.z1 - PARK.z0) * S;
  const X = (x) => (x - PARK.x0) * S, Z = (z) => (z - PARK.z0) * S;
  const tex = canvasTex(W, H, (g) => {
    noiseFill(g, 0, 0, W, H, '#4e7838', 26, 9000);
    // 大芝生(刈り込みのしま模様)
    g.fillStyle = '#5e8e44'; g.fillRect(X(-68), Z(112), X(-4) - X(-68), Z(186) - Z(112));
    for (let x = -68; x < -4; x += 4) { g.fillStyle = (x / 4) % 2 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.04)'; g.fillRect(X(x), Z(112), 4 * S, Z(186) - Z(112)); }
    // 竹林の地面(落ち葉)
    noiseFill(g, X(6), Z(112), X(57) - X(6), Z(172) - Z(112), '#56603a', 30, 4000);
    // 日本庭園の苔
    noiseFill(g, X(0), Z(172), X(57) - X(0), Z(229) - Z(172), '#4a6e36', 22, 3000);
    // 花壇の土
    g.fillStyle = '#5a4030'; for (const a of HEDGE_AREAS) g.fillRect(X(a.x0), Z(a.z0), (a.x1 - a.x0) * S, (a.z1 - a.z0) * S);
    // 池のふち
    g.fillStyle = '#3a3a2e'; for (const r of [...POND_A, ...POND_B]) { g.beginPath(); g.roundRect ? g.roundRect(X(r.x0 - 1.2), Z(r.z0 - 1.2), (r.x1 - r.x0 + 2.4) * S, (r.z1 - r.z0 + 2.4) * S, 3 * S) : g.rect(X(r.x0 - 1.2), Z(r.z0 - 1.2), (r.x1 - r.x0 + 2.4) * S, (r.z1 - r.z0 + 2.4) * S); g.fill(); }
    // 道
    g.lineCap = 'round'; g.lineJoin = 'round';
    const road = (links, w, col) => { g.strokeStyle = col; g.lineWidth = w * S; for (const [a, b] of links) { const A = PN[a], B = PN[b]; g.beginPath(); g.moveTo(X(A[0]), Z(A[1])); g.lineTo(X(B[0]), Z(B[1])); g.stroke(); } };
    road(PK_MAIN, 4.2, '#8a7c62'); road(PK_MAIN, 3.6, '#b8a98a');
    road(PK_LAWN, 2.0, '#a89a7a');
    for (let k = 0; k < 6000; k++) { g.fillStyle = `rgba(${srand() < 0.5 ? '255,255,255' : '0,0,0'},.08)`; g.fillRect(srand() * W, srand() * H, 2, 2); }
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(PARK.x1 - PARK.x0, PARK.z1 - PARK.z0), new THREE.MeshLambertMaterial({ map: tex }));
  m.rotation.x = -Math.PI / 2; m.position.set((PARK.x0 + PARK.x1) / 2, 0.012, (PARK.z0 + PARK.z1) / 2); scene.add(m);
  // 外側の芝生(木立の帯)
  const gt = canvasTex(128, 128, (g) => noiseFill(g, 0, 0, 128, 128, '#3e6430', 30, 1500));
  gt.wrapS = gt.wrapT = THREE.RepeatWrapping; gt.repeat.set(40, 30);
  const og = new THREE.Mesh(new THREE.PlaneGeometry(200, 160), new THREE.MeshLambertMaterial({ map: gt }));
  og.rotation.x = -Math.PI / 2; og.position.set(-6, 0.008, 183); scene.add(og);
  // 門までの砂利道
  for (const gte of GATES) floorQuad('pkpath', gte.x - 4, 88, gte.x + 4, 104.2, 0.02, null, 0xb8a98a);
}

// ---------------------------------------------------------------------
//  池・中島・太鼓橋・築山
// ---------------------------------------------------------------------
const WATER_MAT = new THREE.MeshLambertMaterial({ color: 0x2c6488, emissive: 0x0a2840, transparent: true, opacity: 0.9 });
function roundRectShape(r, rad) {
  const s = new THREE.Shape(), x0 = r.x0, x1 = r.x1, z0 = r.z0, z1 = r.z1, k = Math.min(rad, (x1 - x0) / 2, (z1 - z0) / 2);
  s.moveTo(x0 + k, z0); s.lineTo(x1 - k, z0); s.quadraticCurveTo(x1, z0, x1, z0 + k); s.lineTo(x1, z1 - k); s.quadraticCurveTo(x1, z1, x1 - k, z1);
  s.lineTo(x0 + k, z1); s.quadraticCurveTo(x0, z1, x0, z1 - k); s.lineTo(x0, z0 + k); s.quadraticCurveTo(x0, z0, x0 + k, z0);
  return s;
}
{
  const geos = [];
  for (const r of [...POND_A, ...POND_B]) {
    addVol(r.x0 + 0.3, r.x1 - 0.3, r.z0 + 0.3, r.z1 - 0.3, 0.6, 0, 'water');
    const g = new THREE.ShapeGeometry(roundRectShape({ x0: r.x0 - 0.4, x1: r.x1 + 0.4, z0: -(r.z1 + 0.4), z1: -(r.z0 - 0.4) }, 4), 6);
    g.rotateX(-Math.PI / 2); g.translate(0, 0.07, 0); geos.push(g);
    // 石組み
    const per = 2 * ((r.x1 - r.x0) + (r.z1 - r.z0));
    for (let t = 0; t < per; t += 1.6) {
      let x, z; const a = r.x1 - r.x0, b = r.z1 - r.z0;
      if (t < a) { x = r.x0 + t; z = r.z0 - 0.5; } else if (t < a + b) { x = r.x1 + 0.5; z = r.z0 + (t - a); } else if (t < 2 * a + b) { x = r.x1 - (t - a - b); z = r.z1 + 0.5; } else { x = r.x0 - 0.5; z = r.z1 - (t - 2 * a - b); }
      if (inRect(x, z, BRIDGE_W, 0.4) || inRect(x, z, BRIDGE_E, 0.4) || [...POND_A, ...POND_B].some((q) => q !== r && inRect(x, z, q, -0.2))) continue;
      const s = srnd(0.4, 0.8); box('pk', s * 1.4, s * 0.6, s, x, s * 0.25, z, spick([0x7a7a72, 0x8a8478, 0x6a6a64]));
    }
  }
  scene.add(new THREE.Mesh(mergeGeometries(geos, false), WATER_MAT));
  // 蓮の葉
  for (let k = 0; k < 26; k++) { const r = spick([...POND_A, ...POND_B]), x = srnd(r.x0 + 1, r.x1 - 1), z = srnd(r.z0 + 1, r.z1 - 1); if (inRect(x, z, ISLAND, 1) || inRect(x, z, BRIDGE_W, 0.6) || inRect(x, z, BRIDGE_E, 0.6)) continue; const g = new THREE.CylinderGeometry(0.45, 0.45, 0.03, 10); g.translate(x, 0.09, z); bag('pkLeaf', colorize(g, 0x4a8a3a)); }
  // 中島
  addVol(ISLAND.x0, ISLAND.x1, ISLAND.z0, ISLAND.z1, 0.3, 0, 'island');
  box('pk', ISLAND.x1 - ISLAND.x0, 0.3, ISLAND.z1 - ISLAND.z0, (ISLAND.x0 + ISLAND.x1) / 2, 0.15, (ISLAND.z0 + ISLAND.z1) / 2, 0x5a7a40);
  const fence = (x0, x1, z0, z1, top) => { addVol(x0, x1, z0, z1, top, 0, 'fence'); box('pk', x1 - x0, 0.12, z1 - z0, (x0 + x1) / 2, top - 0.1, (z0 + z1) / 2, 0x6a4a2a); const n = Math.ceil(Math.max(x1 - x0, z1 - z0) / 1.2); for (let k = 0; k <= n; k++) box('pk', 0.1, top - 0.1, 0.1, lerp(x0, x1, k / n), (top - 0.1) / 2, lerp(z0, z1, k / n), 0x5a3a20); };
  const I = ISLAND, T = 1.2;
  fence(I.x0, I.x1, I.z0 - 0.1, I.z0 + 0.1, T); fence(I.x0, I.x1, I.z1 - 0.1, I.z1 + 0.1, T);
  for (const x of [I.x0, I.x1]) { fence(x - 0.1, x + 0.1, I.z0, 194.7, T); fence(x - 0.1, x + 0.1, 197.3, I.z1, T); }
  // 太鼓橋(朱塗り)
  const hW = (x) => (x < 8 ? (x - 5) / 3 * 0.7 : 0.7 + 0.6 * Math.sin(Math.PI * (x - 8) / 10.5));
  const hE = (x) => (x > 36 ? (39 - x) / 3 * 0.7 : 0.7 + 0.6 * Math.sin(Math.PI * (x - 25.5) / 10.5));
  for (const [B, hf] of [[BRIDGE_W, hW], [BRIDGE_E, hE]]) {
    addVol(B.x0, B.x1, B.z0, B.z1, (x) => hf(x), 0, 'pbridge');
    addVol(B.x0, B.x1, B.z0 - 0.2, B.z0, (x) => hf(x) + 0.9, 0, 'rail');
    addVol(B.x0, B.x1, B.z1, B.z1 + 0.2, (x) => hf(x) + 0.9, 0, 'rail');
    const n = 28, L = B.x1 - B.x0;
    for (let k = 0; k < n; k++) {
      const x = B.x0 + (k + 0.5) * L / n, h = hf(x);
      box('pk', L / n + 0.02, 0.18, B.z1 - B.z0, x, h - 0.09, (B.z0 + B.z1) / 2, 0x8a5a3a);
      for (const z of [B.z0 - 0.1, B.z1 + 0.1]) { box('pk', L / n + 0.02, 0.1, 0.12, x, h + 0.85, z, 0xc83a2a); if (k % 4 === 0) box('pk', 0.14, 0.9, 0.14, x, h + 0.45, z, 0xc83a2a); }
    }
  }
  // 築山と東屋
  const H = HILLC;
  const htop = (x, z) => H.h * Math.max(0, 1 - ((x - H.x) ** 2 + (z - H.z) ** 2) / (H.r * H.r));
  addVol(H.x - H.r, H.x + H.r, H.z - H.r, H.z + H.r, htop, 0, 'hill');
  {
    const g = new THREE.PlaneGeometry(H.r * 2.1, H.r * 2.1, 28, 28); g.rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i) + H.x, z = p.getZ(i) + H.z; p.setY(i, Math.max(0.005, htop(x, z) - 0.02)); }
    g.translate(H.x, 0, H.z); g.computeVertexNormals(); bag('pkLeaf', colorize(g, 0x5a8a40));
    for (const [dx, dz] of [[-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5]]) {
      const x = H.x + dx, z = H.z + dz, b = htop(x, z);
      addVol(x - 0.12, x + 0.12, z - 0.12, z + 0.12, b + 2.6, 0, 'post'); box('pk', 0.2, 2.7, 0.2, x, b + 1.3, z, 0x5a3a22);
    }
    const roof = new THREE.ConeGeometry(2.9, 1.4, 4); roof.rotateY(Math.PI / 4); roof.translate(H.x, H.h + 3.2, H.z); bag('pk', colorize(roof, 0x3a3a3e));
  }
}

// ---------------------------------------------------------------------
//  木々:大芝生の大木・竹林・日本庭園の松ともみじ・プラタナス並木
// ---------------------------------------------------------------------
function tree(x, z, type = 'round', scale = 1) {
  const y0 = surfaceAt(x, z, 5);
  const P = {
    round: { h: 10, r: 3.6, trunk: 0x5a3a22, leaf: [0x2f6a3a, 0x3a7a40, 0x2a5e34] },
    big: { h: 15, r: 5.6, trunk: 0x5a3a22, leaf: [0x356e38, 0x2f6434, 0x3e7a3e] },
    momiji: { h: 6, r: 2.6, trunk: 0x4a2a1a, leaf: [0xd8402a, 0xe86a2a, 0xc8302a] },
    ginkgo: { h: 11, r: 2.8, trunk: 0x5a4a2a, leaf: [0xf0c030, 0xe8b020, 0xf8d050] },
    plane: { h: 12, r: 3.6, trunk: 0x9a8a70, leaf: [0xb89a3a, 0xa8883a, 0xc8a848] },
    pine: { h: 7, r: 3.2, trunk: 0x4a3a2a, leaf: [0x1e4a2a, 0x24522e] },
  }[type];
  const h = P.h * scale, r = P.r * scale;
  addVol(x - 0.4 * scale, x + 0.4 * scale, z - 0.4 * scale, z + 0.4 * scale, y0 + h * 0.6, 0, 'tree');
  cyl('pk', 0.22 * scale, 0.38 * scale, h * 0.62, x, y0 + h * 0.31, z, P.trunk, 7);
  if (type === 'pine') {
    for (let k = 0; k < 3; k++) { const g = new THREE.CylinderGeometry(r * (1 - k * 0.25), r * (1.1 - k * 0.25), 0.9, 9); g.translate(x + srnd(-0.6, 0.6), y0 + h * 0.55 + k * 1.3, z + srnd(-0.6, 0.6)); bag('pkLeaf', colorize(g, spick(P.leaf))); }
    addVol(x - r * 0.7, x + r * 0.7, z - r * 0.7, z + r * 0.7, y0 + h * 0.55 + 3.5, y0 + h * 0.5, 'canopy');
    return;
  }
  const blobs = type === 'ginkgo' ? 3 : 4;
  for (let k = 0; k < blobs; k++) {
    const rr = r * srnd(0.55, 0.85), g = new THREE.IcosahedronGeometry(rr, 1);
    const yy = type === 'ginkgo' ? y0 + h * 0.5 + k * r * 0.55 : y0 + h * 0.62 + srnd(-0.4, 0.8) * r * 0.4;
    g.translate(x + (type === 'ginkgo' ? 0 : srnd(-r, r) * 0.5), yy, z + (type === 'ginkgo' ? 0 : srnd(-r, r) * 0.5)); bag('pkLeaf', colorize(g, spick(P.leaf)));
  }
  addVol(x - r * 0.75, x + r * 0.75, z - r * 0.75, z + r * 0.75, y0 + h * 0.62 + r * 0.8, y0 + h * 0.62 - r * 0.6, 'canopy');
}
{
  // 大芝生:視界が開けた遠距離戦の場所(大木はまばら)
  for (const [x, z] of [[-48, 152], [-18, 132], [-44, 172], [-12, 166], [-56, 120], [-20, 156]]) if (clearSpot(x, z, 4)) tree(x, z, 'big', srnd(0.9, 1.1));
  for (let k = 0; k < 18; k++) { const x = srnd(-69, -66), z = srnd(112, 186); tree(x, z, spick(['round', 'ginkgo', 'round']), srnd(0.8, 1)); }
  // 竹林の小径:細い道の両側にびっしり竹
  const bambooLinks = [['L6', 'B1'], ['B1', 'B2'], ['B2', 'B3'], ['B3', 'B4'], ['B4', 'B5'], ['B5', 'B6'], ['B6', 'GE2'], ['B4', 'B8'], ['B5', 'B7'], ['B7', 'B8'], ['B8', 'L4'], ['HILL', 'B7'], ['N3', 'GE2'], ['L4', 'L6']];
  let placed = 0;
  for (let x = 7; x < 56.5; x += 2.1) for (let z = 113.5; z < 171; z += 2.1) {
    const px = x + srnd(-0.6, 0.6), pz = z + srnd(-0.6, 0.6);
    if (!clearSpot(px, pz, 2.5, bambooLinks)) continue;
    if (srand() < 0.12) continue; // ところどころ隙間
    const n = 3 + ((srand() * 3) | 0);
    for (let k = 0; k < n; k++) {
      const bx = px + srnd(-0.6, 0.6), bz = pz + srnd(-0.6, 0.6), h = srnd(8, 13), rr = srnd(0.06, 0.1);
      const g = new THREE.CylinderGeometry(rr, rr * 1.1, h, 4); g.rotateZ(srnd(-0.06, 0.06)); g.translate(bx, h / 2, bz); bag('pk', colorize(g, spick([0x6a9a3a, 0x7aa84a, 0x5a8a34, 0x88b058])));
      for (let j = 0; j < 1; j++) { const c = new THREE.ConeGeometry(srnd(1.0, 1.5), srnd(2.2, 3.2), 5); c.translate(bx + srnd(-0.5, 0.5), h - j * 1.6, bz + srnd(-0.5, 0.5)); bag('pkLeaf', colorize(c, spick([0x6aa04a, 0x80b85a, 0x5a9040]))); }
    }
    addVol(px - 0.85, px + 0.85, pz - 0.85, pz + 0.85, 12, 0, 'bamboo');
    placed++;
  }
  // 竹垣(小径の両側)
  for (const [a, b] of [['B1', 'B2'], ['B2', 'B3'], ['B3', 'B4'], ['B4', 'B5'], ['B5', 'B6']]) {
    const A = PN[a], B = PN[b], dx = B[0] - A[0], dz = B[1] - A[1], L = Math.hypot(dx, dz), nx = -dz / L, nz = dx / L;
    for (const s of [-1, 1]) {
      const n = Math.ceil(L / 0.5);
      for (let k = 0; k < n; k++) { const t = (k + 0.5) / n; const x = A[0] + dx * t + nx * s * 1.9, z = A[1] + dz * t + nz * s * 1.9; const g = new THREE.CylinderGeometry(0.05, 0.05, 0.9, 4); g.translate(x, 0.45, z); bag('pk', colorize(g, 0xb8a060)); }
      const rg = new THREE.BoxGeometry(L, 0.06, 0.06); rg.rotateY(-Math.atan2(dz, dx)); rg.translate((A[0] + B[0]) / 2 + nx * s * 1.9, 0.75, (A[1] + B[1]) / 2 + nz * s * 1.9); bag('pk', colorize(rg, 0x8a6a3a));
    }
  }
  // 日本庭園:松・もみじ・石灯籠
  let n = 0;
  for (let k = 0; k < 400 && n < 30; k++) {
    const x = srnd(0, 57), z = srnd(173, 229);
    if (!clearSpot(x, z, 3.2) || inRect(x, z, { x0: 6, x1: 54, z0: 185, z1: 223 }, -0.5) && !clearSpot(x, z, 4)) continue;
    if (TREES_TMP.some(([a, b]) => Math.hypot(a - x, b - z) < 4.2)) continue;
    TREES_TMP.push([x, z]); tree(x, z, n % 3 === 0 ? 'pine' : n % 3 === 1 ? 'momiji' : 'round', srnd(0.8, 1.1)); n++;
  }
  for (const [x, z] of [[6.5, 192], [6.5, 200], [37.5, 192], [37.5, 200], [34, 206], [53, 206], [10, 207]]) {
    if (!clearSpot(x, z, 1.2)) continue;
    addVol(x - 0.35, x + 0.35, z - 0.35, z + 0.35, 1.7, 0, 'lantern');
    box('pk', 0.7, 0.2, 0.7, x, 0.1, z, 0x8a8a84); box('pk', 0.25, 0.8, 0.25, x, 0.6, z, 0x8a8a84); box('pkGlow', 0.45, 0.35, 0.45, x, 1.15, z, 0xffd890);
    const roof = new THREE.ConeGeometry(0.55, 0.35, 4); roof.rotateY(Math.PI / 4); roof.translate(x, 1.5, z); bag('pk', colorize(roof, 0x7a7a74));
  }
  // 整形式庭園:プラタナス並木とバラの花壇
  for (let x = -60; x <= -8; x += 7.5) for (const z of [186.6, 193.4]) if (Math.abs(x + 30) > 3 && Math.abs(x + 4) > 3) tree(x, z, 'plane', 0.9);
  for (let z = 198; z <= 220; z += 7) for (const x of [-32.6, -27.4]) tree(x, z, 'plane', 0.8);
  for (const A of HEDGE_AREAS) {
    const cols = Math.round((A.x1 - A.x0) / 7), rows = 3, cw = (A.x1 - A.x0) / cols, rh = (A.z1 - A.z0) / rows;
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      const x0 = A.x0 + i * cw + 1.2, x1 = A.x0 + (i + 1) * cw - 1.2, z0 = A.z0 + j * rh + 1.2, z1 = A.z0 + (j + 1) * rh - 1.2;
      addVol(x0, x1, z0, z1, 0.95, 0, 'hedge');
      box('pk', x1 - x0, 0.9, z1 - z0, (x0 + x1) / 2, 0.45, (z0 + z1) / 2, 0x2e5a2a);
      for (let k = 0; k < 10; k++) { const g = new THREE.IcosahedronGeometry(0.16, 0); g.translate(srnd(x0, x1), 0.95, srnd(z0, z1)); bag('pkGlowSoft', colorize(g, spick([0xff6a9a, 0xff9ac0, 0xffffff, 0xd8304a]))); }
    }
  }
  // 公園のまわりの木立(行けない)
  for (let k = 0; k < 420; k++) {
    let x, z;
    const side = k % 3;
    if (side === 0) { x = srnd(-92, -72); z = srnd(104, 250); } else if (side === 1) { x = srnd(60, 80); z = srnd(104, 250); } else { x = srnd(-92, 80); z = srnd(232, 252); }
    const h = srnd(8, 14), r = srnd(2.6, 4.2), g = new THREE.IcosahedronGeometry(r, 1); g.translate(x, h * 0.65, z); bag('pkLeaf', colorize(g, spick([0x2f6a3a, 0x3a7a40, 0x2a5e34, 0xc89a30, 0xb8402a])));
    cyl('pk', 0.3, 0.4, h * 0.6, x, h * 0.3, z, 0x4a3a2a, 5);
  }
}

// ---------------------------------------------------------------------
//  建物:温室・休憩所・茶室・門・柵・園内の灯り・案内板
// ---------------------------------------------------------------------
const PARK_POOLS = [];
{
  // 温室(ガラス)
  const G0 = GREENHOUSE;
  addVol(G0.x0, G0.x1, G0.z0, G0.z1, 6.5, 0, 'bldg');
  const glass = new THREE.Mesh(new THREE.BoxGeometry(G0.x1 - G0.x0, 6, G0.z1 - G0.z0), new THREE.MeshLambertMaterial({ color: 0xbfe8ff, emissive: 0x204050, transparent: true, opacity: 0.42, depthWrite: false }));
  glass.position.set((G0.x0 + G0.x1) / 2, 3, (G0.z0 + G0.z1) / 2); scene.add(glass);
  const roof = new THREE.CylinderGeometry(5, 5, G0.z1 - G0.z0, 12, 1, false, -Math.PI / 2, Math.PI); roof.rotateX(Math.PI / 2); roof.scale(1, 0.25, 1); roof.translate((G0.x0 + G0.x1) / 2, 6, (G0.z0 + G0.z1) / 2);
  scene.add(new THREE.Mesh(roof, glass.material));
  for (let x = G0.x0; x <= G0.x1 + 0.01; x += 2) { box('pk', 0.1, 6, 0.1, x, 3, G0.z0, 0xf0f0f0); box('pk', 0.1, 6, 0.1, x, 3, G0.z1, 0xf0f0f0); }
  for (let z = G0.z0; z <= G0.z1 + 0.01; z += 2) { box('pk', 0.1, 6, 0.1, G0.x0, 3, z, 0xf0f0f0); box('pk', 0.1, 6, 0.1, G0.x1, 3, z, 0xf0f0f0); }
  for (let k = 0; k < 14; k++) { const g = new THREE.IcosahedronGeometry(srnd(0.6, 1.3), 0); g.translate(srnd(G0.x0 + 1, G0.x1 - 1), srnd(0.6, 2.4), srnd(G0.z0 + 1, G0.z1 - 1)); bag('pkLeaf', colorize(g, spick([0x2a8a3a, 0x4aa04a, 0xd84a6a]))); }
  // 休憩所
  const R = RESTHOUSE;
  addVol(R.x0, R.x1, R.z0, R.z1, 4.2, 0, 'bldg');
  box('pk', R.x1 - R.x0, 3.2, R.z1 - R.z0, (R.x0 + R.x1) / 2, 1.6, (R.z0 + R.z1) / 2, 0x8a6a4a);
  box('pk', R.x1 - R.x0 + 1.6, 0.4, R.z1 - R.z0 + 1.6, (R.x0 + R.x1) / 2, 3.4, (R.z0 + R.z1) / 2, 0x3a3a40);
  box('pkGlow', 0.05, 1.6, 3.4, R.x0 - 0.03, 1.4, 145, 0xffe0a8);
  // 茶室(中島)
  for (const [dx, dz] of [[-2.6, -2.6], [2.6, -2.6], [-2.6, 2.6], [2.6, 2.6]]) { const x = 22 + dx, z = 196 + dz; addVol(x - 0.14, x + 0.14, z - 0.14, z + 0.14, 3.3, 0, 'post'); box('pk', 0.24, 3, 0.24, x, 1.8, z, 0x5a3a22); }
  { const r2 = new THREE.ConeGeometry(4.6, 1.8, 4); r2.rotateY(Math.PI / 4); r2.translate(22, 4.1, 196); bag('pk', colorize(r2, 0x2e2e34)); }
  box('pk', 5.6, 0.12, 5.6, 22, 0.36, 196, 0x9a7a52);
  // 門
  for (const gte of GATES) {
    for (const s of [-1, 1]) { const x = gte.x + s * 4.6; box('pk', 1.2, 3.6, 1.2, x, 1.8, 103.4, 0x8a8478); box('pk', 1.4, 0.3, 1.4, x, 3.7, 103.4, 0x6a665e); }
    for (const s of [-1, 1]) for (let k = 0; k < 8; k++) box('pk', 0.07, 2.2, 0.07, gte.x + s * (4.6 + 0.9 + k * 0.32), 1.1, 102.6 + k * 0.1, 0x1a1a1a);
  }
  // 柵(エリアの端)
  const fenceLine = (x0, z0, x1, z1) => {
    const L = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(L / 2.4), ang = Math.atan2(z1 - z0, x1 - x0);
    for (let k = 0; k <= n; k++) box('pk', 0.12, 2.0, 0.12, lerp(x0, x1, k / n), 1.0, lerp(z0, z1, k / n), 0x1e1e22);
    for (const y of [0.4, 1.8]) { const g = new THREE.BoxGeometry(L, 0.08, 0.08); g.rotateY(-ang); g.translate((x0 + x1) / 2, y, (z0 + z1) / 2); bag('pk', colorize(g, 0x1e1e22)); }
  };
  fenceLine(-70.4, 104, -70.4, 230.4); fenceLine(58.4, 104, 58.4, 230.4); fenceLine(-70.4, 230.4, 58.4, 230.4);
  // 園内の灯り(道ぞい)
  for (const [a, b] of PK_MAIN) {
    const A = PN[a], B = PN[b], dx = B[0] - A[0], dz = B[1] - A[1], L = Math.hypot(dx, dz);
    if (L < 8) continue;
    const nx = -dz / L, nz = dx / L;
    for (let t = 7, k = 0; t < L - 4; t += 15, k++) {
      const s = k % 2 ? 1 : -1, x = A[0] + dx * t / L + nx * s * 2.5, z = A[1] + dz * t / L + nz * s * 2.5;
      if (!clearSpot(x, z, 2.0, []) || volsIn(x - 0.6, x + 0.6, z - 0.6, z + 0.6).some((v) => v.top > 1 && inRect(x, z, v, 0.4))) continue;
      const y0 = surfaceAt(x, z, 5);
      addVol(x - 0.1, x + 0.1, z - 0.1, z + 0.1, y0 + 3.6, 0, 'pole');
      cyl('pk', 0.07, 0.09, 3.4, x, y0 + 1.7, z, 0x2a2a2e, 6);
      const gl = new THREE.SphereGeometry(0.26, 8, 6); gl.translate(x, y0 + 3.55, z); bag('pkGlow', colorize(gl, 0xffe8c0));
      PARK_POOLS.push([x, z, 4.5, y0]);
    }
  }
}
// 案内板(公園の地図)
const PARK_MAP = canvasTex(512, 512, (g) => {
  g.fillStyle = '#f4efe2'; g.fillRect(0, 0, 512, 512); g.strokeStyle = '#2a5a3a'; g.lineWidth = 10; g.strokeRect(5, 5, 502, 502);
  g.fillStyle = '#2a5a3a'; g.fillRect(5, 5, 502, 70); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; fitText(g, '新宿御苑 園内マップ', 256, 42, 460, 40, FONT_M, '900');
  const X = (x) => 30 + (x - PARK.x0) / (PARK.x1 - PARK.x0) * 452, Z = (z) => 95 + (z - PARK.z0) / (PARK.z1 - PARK.z0) * 395;
  g.fillStyle = '#a8d088'; g.fillRect(X(-70), Z(104), X(58) - X(-70), Z(230) - Z(104));
  g.fillStyle = '#5a9a4a'; g.fillRect(X(6), Z(112), X(57) - X(6), Z(172) - Z(112));
  g.fillStyle = '#6ab0d8'; for (const r of [...POND_A, ...POND_B]) g.fillRect(X(r.x0), Z(r.z0), X(r.x1) - X(r.x0), Z(r.z1) - Z(r.z0));
  g.strokeStyle = '#e8dcc0'; g.lineWidth = 5; for (const [a, b] of PK_MAIN) { const A = PN[a], B = PN[b]; g.beginPath(); g.moveTo(X(A[0]), Z(A[1])); g.lineTo(X(B[0]), Z(B[1])); g.stroke(); }
  g.fillStyle = '#1a1a1a'; g.font = `900 22px ${FONT}`;
  g.fillText('大芝生', X(-36), Z(150)); g.fillText('竹林の小径', X(31), Z(136)); g.fillText('日本庭園', X(28), Z(214)); g.fillText('整形式庭園', X(-34), Z(212));
  g.font = `800 16px ${FONT}`; g.fillText('温室', X(-55), Z(126)); g.fillText('休憩所', X(-10), Z(137)); g.fillText('茶室', X(22), Z(184)); g.fillText('築山', X(46), Z(176));
  g.fillStyle = '#c8302a'; for (const gte of GATES) { g.fillRect(X(gte.x) - 8, Z(104) - 8, 16, 16); g.fillText(gte.name, X(gte.x), Z(104) + 18); }
});
{
  const geos = [];
  for (const gte of GATES) {
    const x = gte.x + 6.6, z = 107.5;
    addVol(x - 1.4, x + 1.4, z - 0.15, z + 0.15, 2.8, 0, 'board');
    box('pk', 0.12, 2.8, 0.12, x - 1.3, 1.4, z, 0x3a3a3a); box('pk', 0.12, 2.8, 0.12, x + 1.3, 1.4, z, 0x3a3a3a);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), new THREE.MeshBasicMaterial({ map: PARK_MAP, side: THREE.DoubleSide })); m.position.set(x, 1.6, z); scene.add(m);
  }
}
const GATE_TEX = GATES.map((gte) => canvasTex(128, 384, (g) => { g.fillStyle = '#e8e4d8'; g.fillRect(0, 0, 128, 384); g.fillStyle = '#1a1a1a'; vText(g, '新宿御苑' + gte.name, 64, 192, 360, 48, FONT_M, '900', 80); }));
GATES.forEach((gte, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 2.4), new THREE.MeshBasicMaterial({ map: GATE_TEX[i] })); m.position.set(gte.x - 4.6, 1.9, 102.78); m.rotation.y = Math.PI; scene.add(m); const m2 = m.clone(); m2.position.z = 104.02; m2.rotation.y = 0; scene.add(m2); });
const REST_SIGN = canvasTex(256, 64, (g) => { g.fillStyle = '#3a2a1a'; g.fillRect(0, 0, 256, 64); g.fillStyle = '#f4e8d0'; g.textAlign = 'center'; g.textBaseline = 'middle'; fitText(g, '御苑休憩所', 128, 34, 230, 34, FONT_M, '900'); });
{ const m = new THREE.Mesh(new THREE.PlaneGeometry(3, 0.75), new THREE.MeshBasicMaterial({ map: REST_SIGN })); m.position.set(RESTHOUSE.x0 - 0.05, 2.7, 145); m.rotation.y = -Math.PI / 2; scene.add(m); }
const TEA_SIGN = canvasTex(256, 64, (g) => { g.fillStyle = '#2a1a10'; g.fillRect(0, 0, 256, 64); g.fillStyle = '#f4e8d0'; g.textAlign = 'center'; g.textBaseline = 'middle'; fitText(g, '茶室 翠亭', 128, 34, 230, 34, FONT_M, '900'); });
{ const m = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.6), new THREE.MeshBasicMaterial({ map: TEA_SIGN })); m.position.set(19.3, 2.9, 196); m.rotation.y = -Math.PI / 2; scene.add(m); }

// 酔いが完全にさめる場所(公園版):休憩所と茶室
HOTELS.push(
  { name: '御苑休憩所', park: true, x: -14, z: 145, nx: -1, nz: 0, zx: -15.3, zz: 145, sign: { x: -14.06, y: 2.0, z: 142.6, ry: -Math.PI / 2 }, closed: 0, assigned: true },
  { name: '茶室 翠亭', park: true, x: 22, z: 196, nx: 0, nz: -1, zx: 22, zz: 196, sign: { x: 19.3, y: 2.25, z: 196, ry: -Math.PI / 2 }, closed: 0, assigned: true },
);

for (const [x, z, r, y] of PARK_POOLS) floorQuad('ppool', x - r, z - r, x + r, z + r, y + 0.2, null, 0xffe0b0);
flushBag('pk', new THREE.MeshLambertMaterial({ vertexColors: true }));
flushBag('pkLeaf', new THREE.MeshLambertMaterial({ vertexColors: true }));
flushBag('pkGlow', new THREE.MeshBasicMaterial({ vertexColors: true }));
flushBag('pkGlowSoft', new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x401020 }));
flushQuads('pkpath', new THREE.MeshLambertMaterial({ vertexColors: true }));
const PARK_POOL_MESH = flushQuads('ppool', new THREE.MeshBasicMaterial({ map: GLOW_TEX, vertexColors: true, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false }), 1);

// 公園の道案内(CPU用)
function buildParkNodes() {
  const N = {};
  for (const k in PN) N[k] = addNode(PN[k][0], PN[k][1], PN[k][2]);
  for (const [a, b] of PK_LINKS) link(N[a], N[b]);
  const gw0 = addNode(-40, 78, 0); link(gw0, GRIDN[0][4]); link(gw0, GRIDN[1][4]); link(gw0, N.GW1);
  link(GRIDN[3][4], N.GE1);
  NODES.special.park = [N.L5, N.ISL, N.HILL, N.B4, N.F2, N.J4];
  NODES.special.lawn = N.L5;
}
function parkPoint() {
  for (let k = 0; k < 40; k++) {
    let x, z;
    if (Math.random() < 0.4) { x = rand(-62, -8); z = rand(114, 182); }
    else { const keys = Object.keys(PN).filter((n) => !['WB', 'EB', 'GW1', 'GE1'].includes(n)), p = PN[keys[(Math.random() * keys.length) | 0]]; x = p[0] + rand(-1.5, 1.5); z = p[1] + rand(-1.5, 1.5); }
    if (pointBlocked(x, surfaceAt(x, z, 5) + 0.5, z) || volsIn(x - 1, x + 1, z - 1, z + 1).some((v) => (v.tag === 'water' || v.top > 1.2) && inRect(x, z, v, 0.8))) continue;
    return { x, z, y: surfaceAt(x, z, 5) };
  }
  return { x: -30, z: 145, y: 0 };
}
