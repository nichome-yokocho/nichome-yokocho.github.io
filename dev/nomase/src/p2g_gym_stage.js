
// =====================================================================
//  ジムステージ「SOMETIME FITNESS」(x+7200 に作る)。1階建て+駐車場。北 = -Z、南に駐車場と入口
//  入口 → ロビー(受付・事務所・プロテインバー)→ 西にロッカー、その奥にトイレ・シャワー・タンニング
//  ロッカーの北にパウダールーム → サウナ(奥に隠し部屋)・銭湯
//  東の大きな窓ぎわに有酸素エリア、奥にマシンエリア、いちばん奥の暗い所にフリーウェイト(ダンベル/パワーラック)
//  北東にスタッフ専用の倉庫、東の壁に駐車場への裏口
// =====================================================================
const GX = 7200, GH = 7.5;
const G_B = { x0: 0, x1: 90, z0: 0, z1: 64 };
const G_BATH = { x0: 4, x1: 18, z0: 12, z1: 24 };
// 秘密の地下通路:ロッカーの奥の「開いたロッカー」から階段で降りて、駐車場の点検口(マンホール)へ出る
const GUG = -4;
const G_TUN = { x0: 34.8, x1: 37.4, z0: 50, z1: 80 };
const G_UG_ST = [{ x0: 34.8, x1: 37.4, zb: 50, zt: 44, y0: GUG, y1: 0 }, { x0: 34.8, x1: 37.4, zb: 80, zt: 85.5, y0: GUG, y1: 1.2 }]; // 出口は高さ1.2の台の上に出る(駐車場からは上れない=出口専用)
for (const r of [G_TUN, ...G_UG_ST.map((S) => ({ x0: S.x0, x1: S.x1, z0: Math.min(S.zb, S.zt), z1: Math.max(S.zb, S.zt) }))]) UNDER.push({ x0: r.x0 + GX, x1: r.x1 + GX, z0: r.z0, z1: r.z1, y: GUG });
const G_RADAR = { solid: [] };
const G_DIM = { mats: [], crowd: null };
const G_DOORS = []; // CPUの道案内用:[x, z, 向き] 向き 'z' = 南北に通り抜ける
const G_SPECIAL = { all: [], lobby: [] };
const gAbs = (r) => ({ ...r, x0: r.x0 + GX, x1: r.x1 + GX });
let G_CROWD_ON = false, G_T = 0;

beginStage('gym', GX);
{
  const V = (x0, x1, z0, z1, top, y0 = 0, tag = 'bldg') => addVol(x0 + GX, x1 + GX, z0, z1, typeof top === 'function' ? (x, z) => top(x - GX, z) : top, y0, tag);
  const IN = 'gIn', OUT = 'gOut', GLOW = 'gGlow', GL = 'gGlass';
  const bx = (key, x0, x1, y0, y1, z0, z1, col) => box(key, x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, col);
  const R = (x0, x1, z0, z1) => ({ x0, x1, z0, z1 });
  const wHx = (r, len, x, y, z, col, seg = 10) => { const g = new THREE.CylinderGeometry(r, r, len, seg); g.rotateZ(Math.PI / 2); g.translate(x, y, z); bag(OUT, colorize(g, col)); };
  const wHz = (r, len, x, y, z, col, seg = 10) => { const g = new THREE.CylinderGeometry(r, r, len, seg); g.rotateX(Math.PI / 2); g.translate(x, y, z); bag(OUT, colorize(g, col)); };
  const solid = (r, y0, y1, col, tag = 'bldg', key = IN, radar = true) => { V(r.x0, r.x1, r.z0, r.z1, y1, y0, tag); bx(key, r.x0, r.x1, y0, y1, r.z0, r.z1, col); if (radar && y1 - y0 > 0.8) G_RADAR.solid.push(gAbs(r)); };
  const repT = (t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  const WALL = 0x2a2834, PUR = 0x7a3fd8, PUR2 = 0x5a2ab8, NEONP = 0xb36bff, NEONW = 0xf4f0ff;
  const LIT = (c) => c; // 色の目印

  // ---------------- 絵 ----------------
  const RUB_T = repT(canvasTex(128, 128, (g) => { g.fillStyle = '#1c1b22'; g.fillRect(0, 0, 128, 128); for (let k = 0; k < 700; k++) { g.fillStyle = k % 3 ? 'rgba(80,78,96,.5)' : 'rgba(120,90,180,.35)'; g.fillRect(srand() * 128, srand() * 128, 1.5, 1.5); } }));
  const ART_T = repT(canvasTex(512, 256, (g) => {
    g.fillStyle = '#e8e6ee'; g.fillRect(0, 0, 512, 256);
    for (let k = 0; k < 26; k++) { g.strokeStyle = ['rgba(90,60,200,.55)', 'rgba(60,150,230,.5)', 'rgba(170,90,230,.45)', 'rgba(40,40,80,.35)'][k % 4]; g.lineWidth = 6 + srand() * 22; g.beginPath(); const x = srand() * 512, y = srand() * 256; g.moveTo(x, y); g.bezierCurveTo(x + 60, y - 80 * srand(), x + 120, y + 80 * srand(), x + 200 * srand(), y - 40); g.stroke(); }
  }));
  const DARKW_T = repT(canvasTex(256, 128, (g) => { g.fillStyle = '#22202a'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#2c2a36'; for (let i = 0; i < 8; i++) g.fillRect(i * 32 + 2, 0, 28, 128); }));
  const TILE_T = repT(canvasTex(128, 128, (g) => { g.fillStyle = '#c8ccd4'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#e8ecf2'; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) g.fillRect(i * 16 + 1, j * 16 + 1, 14, 14); }));
  const DTILE_T = repT(canvasTex(128, 128, (g) => { g.fillStyle = '#3a3a42'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#4a4a54'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) g.fillRect(i * 32 + 1, j * 32 + 1, 30, 30); }));
  const WOOD_T = repT(canvasTex(256, 64, (g) => { g.fillStyle = '#9a6a3a'; g.fillRect(0, 0, 256, 64); for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#8a5a2a' : '#aa7a48'; g.fillRect(i * 16, 0, 15, 64); } }));
  const CEIL_T = repT(canvasTex(128, 128, (g) => { g.fillStyle = '#0e0d12'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#1c1a24'; g.fillRect(0, 62, 128, 4); g.fillRect(62, 0, 4, 128); }));
  const MIRROR_T = canvasTex(64, 128, (g) => { const gr = g.createLinearGradient(0, 0, 64, 128); gr.addColorStop(0, '#8a96aa'); gr.addColorStop(0.5, '#c8d2e0'); gr.addColorStop(1, '#6a7488'); g.fillStyle = gr; g.fillRect(0, 0, 64, 128); g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.moveTo(10, 0); g.lineTo(30, 0); g.lineTo(0, 60); g.lineTo(0, 20); g.fill(); });
  const SCREEN_T = canvasTex(64, 32, (g) => { g.fillStyle = '#0a1a3a'; g.fillRect(0, 0, 64, 32); g.fillStyle = '#3ab8ff'; g.fillRect(4, 4, 56, 4); g.fillStyle = '#7aff9a'; g.font = '900 12px sans-serif'; g.fillText('5.2km', 8, 24); });
  const FUJI_T = canvasTex(512, 256, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#5ab0e8'); gr.addColorStop(1, '#bfe6ff'); g.fillStyle = gr; g.fillRect(0, 0, 512, 256);
    g.fillStyle = '#3a6ab0'; g.beginPath(); g.moveTo(80, 210); g.lineTo(256, 50); g.lineTo(432, 210); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.moveTo(200, 100); g.lineTo(256, 50); g.lineTo(312, 100); g.lineTo(290, 92); g.lineTo(270, 104); g.lineTo(250, 90); g.lineTo(230, 104); g.fill();
    g.fillStyle = '#2a8a5a'; g.fillRect(0, 200, 512, 56); g.fillStyle = '#e8f4ff'; for (let k = 0; k < 6; k++) { g.beginPath(); g.ellipse(60 + k * 80, 40 + (k % 2) * 20, 40, 12, 0, 0, Math.PI * 2); g.fill(); }
  });
  const PROT_T = canvasTex(256, 128, (g) => { g.fillStyle = '#1a1820'; g.fillRect(0, 0, 256, 128); for (let r = 0; r < 3; r++) for (let c = 0; c < 8; c++) { g.fillStyle = ['#7a3fd8', '#e8e8f0', '#3a3a48', '#ff4f8a'][(r + c) % 4]; g.fillRect(c * 32 + 4, r * 42 + 6, 24, 34); g.fillStyle = '#fff'; g.fillRect(c * 32 + 8, r * 42 + 18, 16, 6); } });
  const LOGO_T = canvasTex(1024, 256, (g) => {
    g.clearRect(0, 0, 1024, 256); g.textBaseline = 'middle';
    glowText(g, '#8a6aff', 20, () => {
      g.fillStyle = '#b8a8ff'; g.fillRect(70, 118, 120, 20); g.fillRect(56, 92, 22, 72); g.fillRect(182, 92, 22, 72); g.fillRect(40, 104, 14, 48); g.fillRect(206, 104, 14, 48);
      g.fillStyle = '#f4f0ff'; g.font = '900 92px "Futura","Avenir Next",Arial,sans-serif'; g.fillText('SOMETIME', 250, 82); g.fillText('FITNESS', 250, 182);
    });
  });
  const SIGNS = [['OFFICE', '#b36bff'], ['LOCKER', '#b36bff'], ['SHOWER', '#3ab8ff'], ['TOILET', '#3ab8ff'], ['TANNING', '#ff9a3a'], ['SAUNA', '#ff6a3a'], ['ゆ 銭湯', '#3a8aff'], ['POWDER ROOM', '#ff8ad8'],
    ['STAFF ONLY', '#ff4f4f'], ['FREE WEIGHT', '#f4f0ff'], ['CARDIO', '#3ad8ff'], ['MACHINE', '#b36bff'], ['PROTEIN BAR', '#7aff9a'], ['EXIT', '#7aff9a'], ['24 HOURS', '#b36bff'], ['NO PAIN NO GAIN', '#f4f0ff']];
  const SN = SIGNS.length;
  const SIGN_T = canvasTex(512, 64 * SN, (g) => { SIGNS.forEach(([t, c], k) => { const y = k * 64; g.fillStyle = '#121018'; g.fillRect(0, y, 512, 64); g.textAlign = 'center'; g.textBaseline = 'middle'; glowText(g, c, 10, () => { g.fillStyle = c; fitText(g, t, 256, y + 34, 480, 42, FONT, '900'); }); }); });
  const signUV = (k) => [0, 1 - (k + 1) / SN + 0.002, 1, 1 - k / SN - 0.002];
  const sign = (k, x, y, z, nx, nz, w) => quad('gSign', x, y, z, nx, nz, w, w / 8, signUV(k));

  // ---------------- 地面・駐車場・まわり ----------------
  const MH = R(34.8, 37.4, 80, 85.5), LH = R(34.8, 37.4, 44, 50);
  for (const q of subRects(R(-200, 300, -150, 260), [MH])) floorQuad('gAsph', q.x0, q.z0, q.x1, q.z1, -0.01, null, 0x26262c);
  for (const q of subRects(R(-10, 104, 64.6, 104), [MH])) floorQuad('gLot', q.x0, q.z0, q.x1, q.z1, 0.02, [0, 0, 1, 1], 0x34343c); floorQuad('gLot', 90.6, -6, 104, 64.6, 0.02, [0, 0, 1, 1], 0x34343c); floorQuad('gLot', -10, -6, 0, 64.6, 0.02, [0, 0, 1, 1], 0x2e2e34);
  floorQuad('gWalk', -2, 64.6, 92, 70.5, 0.03, [0, 0, 24, 1.6]);
  for (let x = -6; x < 100; x += 4.5) floorQuad('gLine', x, 72, x + 0.15, 80, 0.04, null, 0xe8e8e8);
  for (let x = -6; x < 100; x += 4.5) floorQuad('gLine', x, 90, x + 0.15, 98, 0.04, null, 0xe8e8e8);
  for (let z = 4; z < 60; z += 4.5) floorQuad('gLine', 98, z, 104, z + 0.15, 0.04, null, 0xe8e8e8);
  // 車(隠れられる)。白・黒・紫など
  const car = (x, z, rotZ, col, van) => {
    const w = 1.9, l = van ? 4.8 : 4.4, h = van ? 2.1 : 1.45, r = rotZ ? R(x - l / 2, x + l / 2, z - w / 2, z + w / 2) : R(x - w / 2, x + w / 2, z - l / 2, z + l / 2);
    V(r.x0, r.x1, r.z0, r.z1, h, 0, 'car'); G_RADAR.solid.push(gAbs(r));
    bx(OUT, r.x0, r.x1, 0.3, h * 0.72, r.z0, r.z1, col);
    const sh = 0.35; rotZ ? bx(OUT, r.x0 + (van ? 0.3 : 1.0), r.x1 - (van ? 0.3 : 0.9), h * 0.72, h, r.z0 + 0.15, r.z1 - 0.15, col) : bx(OUT, r.x0 + 0.15, r.x1 - 0.15, h * 0.72, h, r.z0 + (van ? 0.3 : 1.0), r.z1 - (van ? 0.3 : 0.9), col);
    rotZ ? bx(GL, r.x0 + 1.05, r.x1 - 0.95, h * 0.74, h - 0.06, r.z0 + 0.1, r.z1 - 0.1, 0x223040) : bx(GL, r.x0 + 0.1, r.x1 - 0.1, h * 0.74, h - 0.06, r.z0 + 1.05, r.z1 - 0.95, 0x223040);
    for (const [a, b] of rotZ ? [[r.x0 + 0.8, r.z0 - 0.02], [r.x1 - 0.8, r.z0 - 0.02], [r.x0 + 0.8, r.z1 + 0.02], [r.x1 - 0.8, r.z1 + 0.02]] : [[r.x0 - 0.02, r.z0 + 0.8], [r.x1 + 0.02, r.z0 + 0.8], [r.x0 - 0.02, r.z1 - 0.8], [r.x1 + 0.02, r.z1 - 0.8]]) cyl(OUT, 0.34, 0.34, 0.3, a, 0.34, b, 0x141418, 10);
    void sh;
  };
  const CARC = [0xe8e8ec, 0x1a1a20, 0x7a3fd8, 0x9aa0a8, 0xb83a3a, 0x3a5a9a];
  [[-3.8, 76, 0], [0.7, 76, 1], [9.7, 76, 2], [18.7, 76, 3], [27.7, 76, 4], [54.7, 76, 0], [63.7, 76, 5], [72.7, 76, 1], [86.2, 76, 2], [95.2, 76, 3],
    [-3.8, 94, 4], [5.2, 94, 0], [14.2, 94, 1], [32.2, 94, 2], [45.7, 94, 3], [59.2, 94, 5], [68.2, 94, 0], [81.7, 94, 4], [90.7, 94, 1]].forEach(([x, z, c], i) => car(x + 2.25, z, false, CARC[c], i % 6 === 3));
  [[101, 8.3, 0], [101, 26.3, 2], [101, 39.8, 5], [101, 53.3, 1]].forEach(([x, z, c], i) => car(x, z, true, CARC[c], i === 1));
  // 裏口のゴミ置き場と自転車置き場
  solid(R(92, 95, 18.5, 21.5), 0, 1.5, 0x2a4a3a, 'bin', OUT); solid(R(92, 95, 22, 24), 0, 1.5, 0x3a3a48, 'bin', OUT);
  for (const x of [4, 7, 10]) { bx(OUT, x - 0.05, x + 0.05, 0, 0.9, 66.2, 66.3, 0xb8bcc4); bx(OUT, x - 0.05, x + 1.6, 0.85, 0.95, 66.2, 66.3, 0xb8bcc4); bx(OUT, x + 1.55, x + 1.65, 0, 0.9, 66.2, 66.3, 0xb8bcc4); }
  // 敷地の柵と看板、まわりの建物
  for (const r of [R(-11, -10, -6, 104), R(104, 105, -6, 104), R(-10, 104, -7, -6)]) { V(r.x0, r.x1, r.z0, r.z1, 3, 0, 'bldg'); bx(OUT, r.x0, r.x1, 0, 1.4, r.z0, r.z1, 0x5a5a62); G_RADAR.solid.push(gAbs(r)); }
  for (const r of [R(-10, 40, 104, 105), R(54, 104, 104, 105)]) { V(r.x0, r.x1, r.z0, r.z1, 3, 0, 'bldg'); bx(OUT, r.x0, r.x1, 0, 0.9, r.z0, r.z1, 0x8a8a92); G_RADAR.solid.push(gAbs(r)); }
  V(40, 54, 104.6, 105, 3, 0, 'bldg');
  { V(46.6, 47.4, 101, 101.8, 9, 0, 'pole'); bx(OUT, 46.7, 47.3, 0, 7, 101.1, 101.7, 0x2a2a30); bx(IN, 43, 51, 7, 10, 101.2, 101.6, 0x0e0c14); quad('gLogo', 47, 8.5, 101.62, 0, 1, 7.6, 1.9, null); quad('gLogo', 47, 8.5, 101.18, 0, -1, 7.6, 1.9, null); }
  floorQuad('gAsph', -60, 105, 160, 125, 0.01, [0, 0, 1, 1], 0x1e1e24);
  for (let x = -55; x < 160; x += 9) floorQuad('gLine', x, 114.9, x + 4, 115.1, 0.03, null, 0xe8e0a0);
  for (let x = -40; x < 150; x += 16) addBuildingBox(spick(FACADES.slice(0, 6)), x, x + 14, 126, 142, srnd(14, 40));
  for (let z = -40; z < 110; z += 16) { addBuildingBox(spick(FACADES.slice(0, 6)), -40, -14, z, z + 14, srnd(10, 30)); addBuildingBox(spick(FACADES.slice(0, 6)), 108, 130, z, z + 14, srnd(10, 30)); }
  for (let x = -10; x < 104; x += 16) addBuildingBox(spick(FACADES.slice(0, 6)), x, x + 14, -40, -10, srnd(14, 36));
  for (const [x, z, s, h] of [[-160, -120, 30, 170], [160, -160, 34, 200], [-60, -220, 40, 230], [240, 40, 30, 150], [-220, 60, 36, 180]]) addBuildingBox(spick([FACADES[0], FACADES[1], FACADES[3]]), x - s / 2, x + s / 2, z - s / 2, z + s / 2, h);
  for (const F of FACADES) if (F.geos.length) { scene.add(new THREE.Mesh(mergeGeometries(F.geos, false), F.mat)); F.geos = []; }

  // ---------------- 建物の外側 ----------------
  bx(OUT, -0.6, 90.6, GH, GH + 1.4, -0.6, 64.6, 0x1e1d24);
  quad('gRib', 45, GH - 0.6, 65.5, 0, 1, 92, 3.6, [0, 0, 46, 1]); bx(OUT, -0.8, 90.8, GH - 2.4, GH + 1.4, 64.6, 65.45, 0x1a1920);
  bx(OUT, -0.8, 90.8, 4.9, 5.2, 64.6, 67.4, 0x2a2834); bx(GLOW, -0.6, 90.6, 4.88, 4.92, 65.0, 67.2, 0xe8e4ff);
  quad('gLogo', 44, GH - 0.5, 65.52, 0, 1, 13, 3.25, null);
  for (const [x0, x1] of [[-0.6, 90.6]]) { quad('gRib', x0, GH - 3, 32, -1, 0, 65, 6, [0, 0, 32, 3]); quad('gRib', x1, GH - 3, 32, 1, 0, 65, 6, [0, 0, 32, 3]); }
  quad('gRib', 45, GH - 3, -0.62, 0, -1, 92, 6, [0, 0, 46, 3]);

  // ---------------- 床・天井 ----------------
  const ROOMS = {
    lobby: R(38, 52, 54, 64), office: R(38, 52, 44, 54), locker: R(22, 38, 40, 64), powder: R(22, 38, 24, 40), sauna: R(22, 38, 13, 24), hidden: R(22, 32, 4, 12.6),
    sento: R(0, 22, 8, 40), tanning: R(0, 22, 40, 52), shower: R(12, 22, 52, 64), toilet: R(0, 12, 52, 64), store: R(78, 90, 0, 12),
  };
  floorQuad('gRub', 38, 0, 90, 64, 0.02, [38 / 4, 0, 90 / 4, 16]);
  for (const k of ['lobby', 'office', 'locker', 'powder']) for (const r of subRects(ROOMS[k], [LH])) floorQuad('gDtile', r.x0, r.z0, r.x1, r.z1, 0.035, [r.x0 / 3, r.z0 / 3, r.x1 / 3, r.z1 / 3]);
  for (const k of ['sento', 'tanning', 'shower', 'toilet']) { const r = ROOMS[k]; floorQuad('gTile', r.x0, r.z0, r.x1, r.z1, 0.035, [r.x0 / 3, r.z0 / 3, r.x1 / 3, r.z1 / 3]); }
  for (const k of ['sauna', 'hidden']) { const r = ROOMS[k]; floorQuad('gWood', r.x0, r.z0, r.x1, r.z1, 0.035, [r.x0 / 3, r.z0 / 3, r.x1 / 3, r.z1 / 3]); }
  floorQuad('gDtile', ROOMS.store.x0, ROOMS.store.z0, ROOMS.store.x1, ROOMS.store.z1, 0.035, [0, 0, 4, 4]);
  floorQuad('gCeil', 0, 0, 90, 64, GH - 0.02, [0, 0, 18, 13]);
  V(-1, 91, -1, 65, GH + 1.4, GH, 'ceil');
  // 有酸素エリアの床のライン(紫・青・ピンク)
  [[0x7a3fd8, 49.0], [0x3a8aff, 49.7], [0xff5ab0, 50.4]].forEach(([c, z]) => floorQuad('gStripe', 52, z, 90, z + 0.5, 0.045, null, c));
  floorQuad('gStripe', 38, 17.6, 90, 18.0, 0.045, null, 0x7a3fd8);
  // 天井の照明(白いライン・紫のライン)。フリーウェイトは暗め
  for (let x = 42; x < 90; x += 8) bx(GLOW, x - 0.12, x + 0.12, GH - 0.12, GH - 0.04, 20, 62, NEONW);
  for (let x = 42; x < 90; x += 8) bx(GLOW, x - 0.1, x + 0.1, GH - 0.12, GH - 0.04, 2, 16, PUR2);
  for (let z = 22; z < 46; z += 6) bx(GLOW, 38.5, 89.5, GH - 0.1, GH - 0.05, z - 0.06, z + 0.06, NEONP);
  for (const k of ['lobby', 'locker', 'powder', 'tanning', 'shower', 'toilet', 'sento']) { const r = ROOMS[k]; bx(GLOW, r.x0 + 1, r.x1 - 1, GH - 0.1, GH - 0.04, (r.z0 + r.z1) / 2 - 0.15, (r.z0 + r.z1) / 2 + 0.15, k === 'sento' ? 0xfff2d8 : NEONW); }

  // ---------------- 壁 ----------------
  const wall = (r, col = WALL, h = GH, tag = 'bldg') => solid(r, 0, h, col, tag);
  const art = (x0, x1, z, nz, y0 = 0.4, y1 = 5.4) => quad('gArt', (x0 + x1) / 2, (y0 + y1) / 2, z + nz * 0.02, 0, nz, x1 - x0, y1 - y0, [x0 / 12, 0, x1 / 12, 1]);
  const artx = (z0, z1, x, nx, y0 = 0.4, y1 = 5.4) => quad('gArt', x + nx * 0.02, (y0 + y1) / 2, (z0 + z1) / 2, nx, 0, z1 - z0, y1 - y0, [z0 / 12, 0, z1 / 12, 1]);
  const doorGap = (r, axis, a, b, list = true) => { // 壁 r に a〜b の入口(高さ5.2の上は壁)
    const parts = axis === 'x' ? subRects(r, [R(a, b, r.z0 - 1, r.z1 + 1)]) : subRects(r, [R(r.x0 - 1, r.x1 + 1, a, b)]);
    for (const p of parts) wall(p);
    const top = axis === 'x' ? R(a, b, r.z0, r.z1) : R(r.x0, r.x1, a, b); V(top.x0, top.x1, top.z0, top.z1, GH, 5.2, 'bldg'); bx(IN, top.x0, top.x1, 5.2, GH, top.z0, top.z1, WALL);
    bx(GLOW, top.x0 - 0.02, top.x1 + 0.02, 5.15, 5.25, top.z0 - 0.02, top.z1 + 0.02, NEONP);
    if (list) G_DOORS.push(axis === 'x' ? [(a + b) / 2, (r.z0 + r.z1) / 2, 'z'] : [(r.x0 + r.x1) / 2, (a + b) / 2, 'x']);
  };
  // 外壁(北・西・東。東に裏口)
  wall(R(-0.6, 90.6, -0.6, 0)); wall(R(-0.6, 0, 0, 64.6)); doorGap(R(90, 90.6, 0, 64.6), 'z', 13.2, 16.8);
  bx(GLOW, 90.6, 90.7, 5.2, 5.5, 13, 17, 0x7aff9a); sign(13, 90.72, 5.9, 15, 1, 0, 2.4);
  // 南の面:ロッカーとシャワーの所は壁、入口、有酸素エリアの大きな窓
  wall(R(0, 22, 64, 64.6)); wall(R(22, 40.5, 64, 64.6)); wall(R(47.5, 52, 64, 64.6));
  for (const x of [38, 40.5, 47.5]) void x;
  { V(52, 90, 64, 64.6, GH, 0, 'glass'); G_RADAR.solid.push(gAbs(R(52, 90, 64, 64.6))); bx(GL, 52, 90, 0.4, 4.9, 64.2, 64.4, 0xcfd8ff); bx(OUT, 52, 90, 0, 0.4, 64, 64.6, 0x1a1920); bx(OUT, 52, 90, 4.9, GH, 64, 64.6, 0x1a1920); for (let x = 52; x <= 90.01; x += 4.75) bx(OUT, x - 0.12, x + 0.12, 0, 4.9, 64, 64.6, 0x1a1920); bx(GLOW, 52, 90, 0.38, 0.45, 64.6, 64.65, 0x5a4aff); }
  // 入口:ガラス張りの風除室つきの二重ドア(外のドアは白く光る太い枠、中のドアは黒い枠のガラス)
  bx(IN, 40.5, 47.5, 4.9, GH, 64, 64.6, 0x1a1920); V(40.5, 47.5, 64, 64.6, GH, 4.9, 'bldg');
  for (const [a, b] of [[40.5, 42.2], [45.8, 47.5]]) { V(a, b, 64.1, 64.5, 4.9, 0, 'glass'); bx(GL, a, b, 0.1, 4.8, 64.25, 64.35, 0xcfd8ff); G_RADAR.solid.push(gAbs(R(a, b, 64.1, 64.5))); }
  for (const x of [40.5, 42.2, 45.8, 47.5]) bx(OUT, x - 0.07, x + 0.07, 0, 4.9, 64.15, 64.45, 0x121116);
  bx(OUT, 40.5, 47.5, 4.75, 4.9, 64.15, 64.45, 0x121116); bx(OUT, 40.5, 47.5, 0, 0.1, 64.15, 64.45, 0x121116);
  { const VX0 = 39.4, VX1 = 48.6, VZ = 69, VH = 4.6;
    for (const [a, b] of [[VX0, VX0 + 0.2], [VX1 - 0.2, VX1]]) { V(a, b, 64.6, VZ, VH, 0, 'glass'); bx(GL, a + 0.05, b - 0.05, 0.1, VH, 64.6, VZ, 0xcfd8ff); G_RADAR.solid.push(gAbs(R(a, b, 64.6, VZ))); for (let z = 64.7; z <= VZ + 0.01; z += 2.15) bx(OUT, a, b, 0, VH, z - 0.07, z + 0.07, 0x121116); }
    for (const [a, b] of [[VX0, 42.3], [45.7, VX1]]) { V(a, b, VZ - 0.2, VZ, VH, 0, 'glass'); bx(GL, a, b, 0.1, VH, VZ - 0.15, VZ - 0.05, 0xcfd8ff); G_RADAR.solid.push(gAbs(R(a, b, VZ - 0.2, VZ))); bx(OUT, a, b, 0, 0.12, VZ - 0.2, VZ, 0x121116); }
    for (const x of [VX0 + 1.45, 41.0]) bx(OUT, x - 0.06, x + 0.06, 0, VH, VZ - 0.2, VZ, 0x121116); for (const x of [47.0, VX1 - 1.45]) bx(OUT, x - 0.06, x + 0.06, 0, VH, VZ - 0.2, VZ, 0x121116);
    V(42.3, 45.7, VZ - 0.2, VZ, VH, 3.7, 'bldg'); bx(GL, 42.6, 45.4, 3.7, VH, VZ - 0.15, VZ - 0.05, 0xcfd8ff);
    // 外のドアの光る枠(写真のように白〜水色に光る太い枠)
    bx(GLOW, 42.3, 42.62, 0, 3.72, VZ - 0.28, VZ + 0.08, 0xe8f6ff); bx(GLOW, 45.38, 45.7, 0, 3.72, VZ - 0.28, VZ + 0.08, 0xe8f6ff); bx(GLOW, 42.3, 45.7, 3.4, 3.72, VZ - 0.28, VZ + 0.08, 0xe8f6ff);
    for (const [x0, x1, y0, y1] of [[42.18, 42.3, 0, 3.84], [45.7, 45.82, 0, 3.84], [42.18, 45.82, 3.72, 3.84]]) bx(GLOW, x0, x1, y0, y1, VZ - 0.3, VZ + 0.1, 0x7a9aff);
    // 開いた自動ドアのガラス(両わきに引いてある)
    for (const [a, b] of [[42.62, 43.4], [44.6, 45.38]]) bx(GL, a, b, 0.05, 3.4, VZ - 0.32, VZ - 0.26, 0xbfe4ff);
    for (const [a, b] of [[42.2, 42.9], [45.1, 45.8]]) bx(GL, a, b, 0.05, 4.7, 64.48, 64.54, 0xbfe4ff);
    bx(OUT, VX0, VX1, VH, VH + 0.3, 64.6, VZ, 0x1a1920); bx(GLOW, VX0, VX1, VH - 0.05, VH, VZ - 0.1, VZ, 0x5a4aff); bx(GLOW, VX0, VX1, 0.38, 0.45, VZ, VZ + 0.05, 0x5a4aff);
    for (const z of [65.8, 67.8]) bx(GLOW, 43.2, 44.8, VH - 0.06, VH - 0.02, z - 0.2, z + 0.2, 0xffffff);
    floorQuad('gStripe', VX0 + 0.2, 64.6, VX1 - 0.2, VZ - 0.2, 0.05, null, 0x26242e); floorQuad('gStripe', 42.4, 65.6, 45.6, 68.2, 0.055, null, 0x3a2a5a);
    bx(OUT, 46.4, 47.6, 0, 1.3, 66.2, 66.3, 0x1a1820); quad('gProt', 47.0, 0.85, 66.32, 0, 1, 1.0, 0.8, null);
    G_DOORS.push([44, VZ - 0.1, 'z']); }
  G_DOORS.push([44, 64.3, 'z']);
  // 事務所(受付カウンターとプロテインバー)
  { const r = ROOMS.office;
    wall(R(r.x0, r.x1, r.z0, r.z0 + 0.4)); wall(R(r.x0, r.x0 + 0.4, r.z0, r.z1)); doorGap(R(r.x1 - 0.4, r.x1, r.z0, r.z1), 'z', 46, 48.4);
    solid(R(r.x0, r.x1, r.z1 - 0.4, r.z1), 0, 1.1, 0x1a1820, 'counter'); bx(GLOW, r.x0, r.x1, 1.1, 1.16, r.z1 - 0.5, r.z1 + 0.1, NEONP);
    V(r.x0, r.x1, r.z1 - 0.4, r.z1, GH, 2.6, 'bldg'); bx(IN, r.x0, r.x1, 2.6, GH, r.z1 - 0.4, r.z1, WALL); V(r.x0, r.x1, r.z1 - 0.3, r.z1 - 0.1, 2.6, 1.1, 'glass'); bx(GL, r.x0, r.x1, 1.1, 2.6, r.z1 - 0.25, r.z1 - 0.15, 0xcfd8ff);
    quad('gLogo', 45, 4.4, r.z1 + 0.02, 0, 1, 10, 2.5, null); sign(0, 45, 3.0, r.z1 + 0.03, 0, 1, 3.2);
    for (const [x, z] of [[41, 47], [46, 47]]) { solid(R(x - 1.2, x + 1.2, z - 0.6, z + 0.6), 0, 0.8, 0x3a3842, 'desk', OUT); bx(GLOW, x - 0.4, x + 0.4, 0.8, 1.3, z - 0.1, z - 0.05, 0x3ab8ff); }
    solid(R(r.x0 + 0.4, r.x0 + 1.2, 48, 53), 0, 2.2, 0x4a4850, 'shelf'); }
  // プロテインバー(ロビーの西の壁ぞい)
  { solid(R(38, 39.2, 55, 56.6), 0, 2.0, 0x1a1820, 'shelf'); quad('gProt', 39.22, 1.2, 55.8, 1, 0, 1.6, 1.6, null); bx(GLOW, 38, 39.2, 2.0, 2.1, 55, 56.6, 0x7aff9a); sign(12, 39.25, 2.7, 55.8, 1, 0, 2.4); }
  // ロビーとフロアの間のゲート
  for (const z of [56, 58.4, 60.8]) { V(51.6, 52.4, z - 0.15, z + 0.15, 1.0, 0, 'gate'); bx(IN, 51.6, 52.4, 0, 1.0, z - 0.15, z + 0.15, 0x3a3842); bx(GLOW, 51.7, 52.3, 1.0, 1.05, z - 0.15, z + 0.15, NEONP); }
  wall(R(51.6, 52, 62.2, 64)); sign(14, 45, 6.4, 63.95, 0, -1, 6);
  // ロッカールーム
  { const r = ROOMS.locker;
    doorGap(R(r.x1 - 0.4, r.x1, 54, 64), 'z', 58.3, 60.7); wall(R(r.x1 - 0.4, r.x1, 44, 54));
    { const g = new THREE.BoxGeometry(0.06, 2.6, 1.2); g.translate(0, 0, -0.6); g.rotateY(-1.3); g.translate(38.05, 1.3, 60.7); bag(OUT, colorize(g, 0xeeece8)); bx(GLOW, 37.55, 38.05, 0, 2.9, 58.2, 58.3, NEONP); bx(GLOW, 37.55, 38.05, 0, 2.9, 60.7, 60.8, NEONP); bx(GLOW, 37.55, 38.05, 2.8, 2.9, 58.2, 60.8, NEONP); }
    doorGap(R(r.x0, r.x1, r.z0, r.z0 + 0.4), 'x', 28, 32);
    doorGap(R(r.x0, r.x0 + 0.4, r.z0, 52), 'z', 44, 48); doorGap(R(r.x0, r.x0 + 0.4, 52, r.z1), 'z', 56, 60);
    sign(1, r.x1 + 0.03, 5.9, 59.5, 1, 0, 3);
    const lockRow = (x, z0, z1) => { solid(R(x - 0.6, x + 0.6, z0, z1), 0, 2.4, 0xeeece8, 'locker'); for (let z = z0 + 0.5; z < z1; z += 1) for (const s of [1, -1]) quad('gLock', x + s * 0.61, 1.2, z, s, 0, 0.95, 2.3, null); bx(GLOW, x - 0.62, x + 0.62, 2.4, 2.48, z0, z1, NEONP); };
    lockRow(26.6, 43, 52); lockRow(26.6, 54, 62); lockRow(33, 43, 52); lockRow(33, 54, 62);
    for (const [x, z0, z1] of [[29.8, 44, 51], [29.8, 55, 61]]) solid(R(x - 0.45, x + 0.45, z0, z1), 0, 0.5, 0x8a6a4a, 'bench', OUT);
    for (const z of [42, 63]) { quad('gMirror', 36, 1.8, z === 42 ? 40.42 : 63.98, 0, z === 42 ? 1 : -1, 2.4, 2.6, null); }
    }
  // 秘密の地下通路(ロッカーの奥 → 地下 → 駐車場の点検口)
  {
    // ロッカーの奥:階段のまわりはロッカーの箱に見せる。北側の一番右の扉だけ開いていて中に入れる
    const LK = 0xeeece8;
    solid(R(34.5, 34.8, 44, 50.3), 0, GH, LK, 'locker'); solid(R(34.5, 37.6, 50, 50.3), 0, GH, LK, 'locker'); solid(R(34.8, 35.9, 44, 44.3), 0, GH, LK, 'locker');
    V(34.5, 37.6, 44, 50.3, GH, 2.0, 'bldg'); bx(IN, 35.9, 37.6, 2.0, GH, 44, 44.3, LK); bx(GLOW, 34.48, 37.6, 2.4, 2.48, 43.98, 50.3, NEONP);
    for (let z = 44.5; z < 50; z += 1) quad('gLock', 34.48, 1.2, z, -1, 0, 0.95, 2.3, null);
    quad('gLock', 35.35, 1.2, 43.98, 0, 1, 1.0, 2.3, null); quad('gLock', 36.6, 2.2, 43.98, 0, 1, 1.5, 0.35, [0, 0.82, 1, 1]);
    { const g = new THREE.BoxGeometry(0.04, 1.95, 1.0); g.translate(0, 0, 0.5); g.rotateY(-0.9); g.translate(37.4, 0.98, 43.95); bag(OUT, colorize(g, LK)); }
    bx(GLOW, 35.95, 37.35, 1.96, 2.0, 43.96, 44.02, 0x2a1a3a);
    // 地下:床・壁・天井・パイプ・ライト
    const T = G_TUN, TW = 0x5a5650, yc = -0.3;
    V(T.x0, T.x1, T.z0, T.z1, 0, yc, 'ceil');
    floorQuad('gDtile', T.x0, T.z0, T.x1, T.z1, GUG + 0.02, [0, 0, 1, 10]);
    for (const x of [T.x0 - 0.2, T.x1]) bx(IN, x, x + 0.2, GUG, 0, 44, 85.5, TW);
    bx(IN, T.x0, T.x1, yc, -0.02, T.z0, T.z1, 0x2a2824);
    for (const [y, c] of [[-0.8, 0x8a8a92], [-1.1, 0x6a3a2a], [-3.4, 0x3a6a8a]]) wHz(0.09, 36, T.x0 + 0.15, y, 65, c, 8);
    wHz(0.06, 36, T.x1 - 0.12, -0.7, 65, 0x9a9aa2, 8);
    for (let z = 52; z < 80; z += 5) { bx(GLOW, 35.6, 36.6, yc - 0.08, yc - 0.02, z - 0.1, z + 0.1, 0xffd890); bx(GLOW, T.x1 - 0.03, T.x1 - 0.01, GUG + 0.3, GUG + 0.5, z + 2, z + 2.8, 0x3ad06a); }
    floorQuad('gStripe', 36.0, 50.5, 36.2, 79.5, GUG + 0.04, null, 0xe8c83a);
    // 階段(段だけ見せる)
    for (const S of G_UG_ST) {
      const z0 = Math.min(S.zb, S.zt), z1 = Math.max(S.zb, S.zt), d = Math.sign(S.zt - S.zb), L = z1 - z0, n = Math.round(L / 0.5);
      V(S.x0, S.x1, z0, z1, (x, z) => S.y0 + (S.y1 - S.y0) * Math.max(0, Math.min(1, (z - S.zb) / (S.zt - S.zb))), S.y0, 'stair');
      for (let k = 0; k < n; k++) { const za = S.zb + d * k * L / n, zb2 = za + d * L / n, hh = S.y0 + (S.y1 - S.y0) * (k + 1) / n; bx(IN, S.x0, S.x1, Math.max(S.y0, hh - 0.6), hh, Math.min(za, zb2), Math.max(za, zb2) + 0.01, k % 2 ? 0x6a6660 : 0x7a766e); }
    }
    // 地下通路の両わきは厚い壁(地下で横にはみ出して地上に出てしまわないように)
    for (const [x0, x1] of [[33.6, 34.8], [37.4, 38.6]]) V(x0, x1, 43.6, 87.8, 0, GUG - 0.5, 'bldg');
    V(33.6, 38.6, 43.4, 44, 0, GUG - 0.5, 'bldg');
    // 駐車場の出口(出口専用):コンクリートの点検小屋。階段を上がると高さ1.2の台に出て、南へ飛び降りる
    const CW = 0x8a8a90;
    for (const r of [R(33.6, 34.8, 79.6, 87.8), R(37.4, 38.6, 79.6, 87.8), R(33.6, 38.6, 79.4, 80)]) { V(r.x0, r.x1, r.z0, r.z1, 3.4, 0, 'bldg'); bx(OUT, r.x0, r.x1, 0, 3.4, r.z0, r.z1, CW); G_RADAR.solid.push(gAbs(r)); }
    V(34.8, 37.4, 85.5, 87.8, 1.2, 0, 'bldg'); bx(OUT, 34.8, 37.4, 0, 1.2, 85.5, 87.8, 0x6a6a70); floorQuad('gDtile', 34.8, 85.5, 37.4, 87.8, 1.22, [0, 0, 1, 1]);
    V(33.6, 38.6, 79.4, 87.8, 3.8, 3.4, 'ceil'); bx(OUT, 33.4, 38.8, 3.4, 3.7, 79.2, 88.0, 0x5a5a62);
    for (let x = 33.6; x < 38.6; x += 0.5) bx(OUT, x, x + 0.25, 1.0, 1.2, 87.8, 87.84, 0xe8c83a); for (let x = 33.85; x < 38.6; x += 0.5) bx(OUT, x, x + 0.25, 1.0, 1.2, 87.8, 87.84, 0x1a1a1e);
    { const g = new THREE.BoxGeometry(0.06, 2.0, 1.2); g.translate(0, 0, 0.6); g.rotateY(-1.9); g.translate(38.6, 2.2, 87.85); bag(OUT, colorize(g, 0x5a6a5a)); }
    bx(GLOW, 34.9, 37.3, 3.0, 3.3, 87.84, 87.88, 0x3ad06a); bx(GLOW, 35.4, 36.8, GUG + 2.6, GUG + 3.0, 79.98, 80.02, 0x3ad06a);
    for (const [x, z] of [[33.0, 88.6], [39.2, 88.6]]) { cyl(OUT, 0.02, 0.22, 0.75, x, 0.4, z, 0xff6a2a, 10); cyl(OUT, 0.13, 0.17, 0.12, x, 0.45, z, 0xf4f4f4, 10); bx(OUT, x - 0.25, x + 0.25, 0, 0.05, z - 0.25, z + 0.25, 0x1a1a1e); }
    G_RADAR.solid.push(gAbs(R(34.5, 37.6, 44, 50.3)));
  }
  // ロッカー・水まわりの壁はジムと色を変える:うすいクリーム色にダンベルの模様
  { const CQ = (ax, c, nrm, a0, a1, gaps) => {
      const segs = []; let a = a0; for (const [g0, g1] of gaps) { if (g0 > a) segs.push([a, g0, 0]); segs.push([g0, g1, 5.2]); a = g1; } if (a < a1) segs.push([a, a1, 0]);
      for (const [p, q, y0] of segs) { const m = (p + q) / 2, h = GH - y0; if (ax === 'x') quad('gCream', c, y0 + h / 2, m, nrm, 0, q - p, h, [p / 4, y0 / GH, q / 4, 1]); else quad('gCream', m, y0 + h / 2, c, 0, nrm, q - p, h, [p / 4, y0 / GH, q / 4, 1]); }
    };
    CQ('x', 22.41, 1, 40.4, 64, [[44, 48], [56, 60]]); CQ('x', 37.59, -1, 40.4, 64, [[58.3, 60.7]]); CQ('z', 40.41, 1, 22.4, 37.6, [[28, 32]]); CQ('z', 63.99, -1, 22.4, 37.6, []);
    CQ('x', 37.59, -1, 24, 40, []); CQ('x', 22.41, 1, 24, 40, [[30, 35]]); CQ('z', 39.99, -1, 22.4, 37.6, [[28, 32]]);
    CQ('z', 52.41, 1, 12.4, 22, []); CQ('x', 12.41, 1, 52.4, 64, [[56, 59.5]]); CQ('x', 21.99, -1, 52.4, 64, [[56, 60]]); CQ('z', 63.99, -1, 12.4, 22, []);
    CQ('x', 0.01, 1, 52, 64, []); CQ('x', 11.99, -1, 52, 64, [[56, 59.5]]); CQ('z', 63.99, -1, 0, 12, []);
    CQ('x', 0.01, 1, 40.4, 52, []); CQ('x', 21.99, -1, 40.4, 52, [[44, 48]]); CQ('z', 40.41, 1, 0, 22, []); }
  // パウダールーム(鏡のカウンター)
  { const r = ROOMS.powder;
    wall(R(r.x1 - 0.4, r.x1, r.z0, r.z1)); doorGap(R(r.x0, r.x0 + 0.4, r.z0, r.z1), 'z', 30, 35);
    solid(R(r.x1 - 1.4, r.x1 - 0.4, 26, 38), 0, 0.9, 0x1a1820, 'counter'); bx(GLOW, r.x1 - 1.45, r.x1 - 0.4, 0.9, 0.96, 26, 38, 0xffffff);
    for (let z = 27; z < 38; z += 2.5) { quad('gMirror', r.x1 - 0.42, 2.2, z + 0.5, -1, 0, 2.0, 2.4, null); bx(GLOW, r.x1 - 0.5, r.x1 - 0.42, 0.95, 3.5, z + 1.6, z + 1.7, 0xfff2d8); cyl(OUT, 0.25, 0.25, 0.6, r.x1 - 2.2, 0.3, z + 0.5, 0x3a3842, 8); }
    sign(7, r.x0 + 8, 5.9, r.z1 - 0.43, 0, -1, 4); }
  // サウナ(ガラス張り。奥の板壁の一部は通り抜けられる=隠し部屋への入口)
  { const r = ROOMS.sauna;
    for (const [a, b] of [[r.x0, 27], [29.6, r.x1]]) bx(GL, a, b, 0, 5.2, r.z1 - 0.3, r.z1 - 0.1, 0xffc890); bx(IN, r.x0, r.x1, 5.2, GH, r.z1 - 0.4, r.z1, WALL);
    // 入口(ガラスのドアの所だけ通れる)
    V(r.x0, 27, r.z1 - 0.4, r.z1, GH, 0, 'glass'); V(29.6, r.x1, r.z1 - 0.4, r.z1, GH, 0, 'glass'); V(27, 29.6, r.z1 - 0.4, r.z1, GH, 5.2, 'bldg');
    G_DOORS.push([28.3, r.z1 - 0.2, 'z']);
    wall(R(r.x0, r.x0 + 0.4, r.z0, r.z1)); wall(R(r.x1 - 0.4, r.x1, r.z0, r.z1));
    wall(R(r.x0, 26, r.z0 - 0.4, r.z0)); wall(R(28.8, r.x1, r.z0 - 0.4, r.z0));
    bx(IN, 26, 28.8, 0, GH, r.z0 - 0.3, r.z0 - 0.1, 0x8a5a2a); // 隠し扉(見た目だけの板壁)
    G_DOORS.push([27.4, r.z0 - 0.2, 'z']);
    for (const [z0, z1, h] of [[r.z0, r.z0 + 2.2, 0.9], [r.z0 + 2.2, r.z0 + 4.4, 0.45]]) { solid(R(r.x0 + 0.4, r.x1 - 0.4, z0, z1), 0, h, 0xa87448, 'bench', OUT, false); }
    solid(R(r.x1 - 3.4, r.x1 - 0.4, 20, 23.4), 0, 1.0, 0x3a3a42, 'heater', OUT); for (let k = 0; k < 8; k++) bx(GLOW, r.x1 - 3.2 + (k % 4) * 0.7, r.x1 - 2.8 + (k % 4) * 0.7, 1.0, 1.25, 20.3 + Math.floor(k / 4) * 1.4, 20.8 + Math.floor(k / 4) * 1.4, 0xff6a3a);
    quad('gWood', 30, 3.5, r.z0 + 0.02, 0, 1, 16, 7, [0, 0, 8, 1]);
    bx(GLOW, r.x0 + 0.5, r.x1 - 0.5, 0.2, 0.3, r.z0 + 4.45, r.z0 + 4.55, 0xffa23a);
    sign(5, 30, 5.9, r.z1 + 0.02, 0, 1, 3.4); }
  // 隠し部屋(サウナの奥。銭湯側にも通り抜けられる板がある)
  { const r = ROOMS.hidden;
    wall(R(r.x0 - 0.6, r.x1 + 6, 0, r.z0)); wall(R(r.x1, r.x1 + 6, r.z0, r.z1 + 0.4)); wall(R(r.x0 - 0.4, r.x0, r.z0, 8));
    bx(IN, r.x0 - 0.3, r.x0 - 0.1, 0, GH, 8, 11.6, 0x6a8aa8); G_DOORS.push([r.x0 - 0.2, 9.8, 'x']); // 銭湯の壁に見える隠し扉
    wall(R(r.x0 - 0.4, r.x0, 11.6, r.z1));
    solid(R(23, 27, 5, 6.6), 0, 0.8, 0x5a2a3a, 'sofa', OUT); bx(OUT, 23, 27, 0.8, 1.6, 4.6, 5.0, 0x5a2a3a);
    for (const [x, z, s] of [[29.5, 6, 1.0], [30.5, 9.5, 0.7], [28.2, 10.8, 0.6]]) solid(R(x - s, x + s, z - s, z + s), 0, s * 1.6, 0x4a3a2a, 'box', OUT);
    for (let k = 0; k < 5; k++) bx(GLOW, 22.6 + k * 1.8, 23.4 + k * 1.8, 5.6, 5.8, 4.1, 4.2, [0xff4fd8, 0xb36bff, 0x3ab8ff][k % 3]);
    bx(GLOW, 25, 29, GH - 0.2, GH - 0.1, 7, 9, 0xff6ab0); }
  // 銭湯(富士山の絵、湯船、洗い場)
  { const r = ROOMS.sento;
    wall(R(r.x0, r.x1, r.z0 - 0.4, r.z0)); wall(R(r.x0, 22.4, 0, r.z0 - 0.4)); wall(R(r.x0, r.x1, r.z1, r.z1 + 0.4));
    quad('gFuji', 11, 3.6, r.z0 + 0.02, 0, 1, 20, 6.4, null);
    const B = G_BATH;
    for (const q of [R(B.x0, B.x1, B.z0, B.z0 + 0.4), R(B.x0, B.x1, B.z1 - 0.4, B.z1), R(B.x0, B.x0 + 0.4, B.z0, B.z1), R(B.x1 - 0.4, B.x1, B.z0, B.z1)]) solid(q, 0, 0.5, 0x8a96a8, 'rim', OUT, false);
    floorQuad('gWater', B.x0 + 0.4, B.z0 + 0.4, B.x1 - 0.4, B.z1 - 0.4, 0.42, null, 0x4ab8e8);
    for (let z = 27; z < 39; z += 2.2) { solid(R(r.x0, r.x0 + 0.8, z - 0.8, z + 0.8), 0, 0.7, 0xc8ccd4, 'counter', OUT, false); quad('gMirror', r.x0 + 0.02, 1.8, z, 1, 0, 1.2, 1.3, null); cyl(OUT, 0.22, 0.22, 0.35, r.x0 + 1.6, 0.18, z, 0xffd23a, 8); cyl(OUT, 0.28, 0.2, 0.3, r.x0 + 1.6, 0.5, z + 0.5, 0xffa23a, 8); }
    sign(6, 22.38, 5.9, 32.5, 1, 0, 3.4); quad('gTile', 0.02, 4.5, 24, 1, 0, 32, 6, [0, 0, 10, 2]); }
  // タンニングルーム(日焼けマシン)
  { const r = ROOMS.tanning;
    for (const x of [7, 14]) wall(R(x - 0.15, x + 0.15, r.z0 + 0.4, r.z0 + 7), WALL, 3.2);
    for (const x of [3.5, 10.5, 17.6]) { solid(R(x - 1.2, x + 1.2, 41.2, 46.6), 0, 0.95, 0x2a2a34, 'tanbed', OUT); bx(GLOW, x - 1.1, x + 1.1, 0.95, 1.05, 41.3, 46.5, 0x5aa8ff); bx(GL, x - 1.15, x + 1.15, 1.05, 1.6, 41.3, 46.5, 0x9ad8ff); }
    sign(4, 22.38, 5.9, 46, 1, 0, 3); bx(GLOW, 0.5, 21.5, GH - 0.3, GH - 0.2, 44, 44.2, 0x5aa8ff); }
  // シャワールーム
  { const r = ROOMS.shower;
    wall(R(r.x0, r.x1, r.z0, r.z0 + 0.4)); doorGap(R(r.x0, r.x0 + 0.4, r.z0 + 0.4, r.z1), 'z', 56, 59.5);
    for (let x = 12.4; x < 21.5; x += 2.4) { wall(R(x - 0.06, x + 0.06, 60.2, 64), 0xd8dce4, 2.4); bx(GL, x + 0.1, x + 2.2, 0.1, 2.2, 60.1, 60.2, 0xcfe8ff); bx(OUT, x + 1.0, x + 1.4, 2.2, 2.4, 62.8, 63.4, 0xb8bcc4); }
    sign(2, 22.38, 5.9, 58, 1, 0, 3); }
  // トイレ
  { const r = ROOMS.toilet;
    for (let z = 52.4; z < 63; z += 2.4) { wall(R(r.x0, 4, z - 0.06, z + 0.06), 0xd8d0e8, 2.2); solid(R(r.x0 + 0.2, r.x0 + 1.0, z + 0.8, z + 1.6), 0, 0.45, 0xf4f4f4, 'toilet', OUT, false); }
    for (const z of [55, 57, 59]) solid(R(r.x1 - 0.6, r.x1, z - 0.3, z + 0.3), 0, 1.3, 0xf4f4f4, 'toilet', OUT, false);
    solid(R(5.5, 9.5, 63, 63.8), 0, 0.9, 0x1a1820, 'counter', OUT, false); quad('gMirror', 7.5, 1.9, 63.98, 0, -1, 3.6, 1.4, null);
    sign(3, 12.42, 5.9, 57.7, 1, 0, 2.6); }
  // 倉庫(スタッフ専用)
  { const r = ROOMS.store;
    doorGap(R(r.x0, r.x1, r.z1, r.z1 + 0.4), 'x', 80, 82.6); wall(R(r.x0, r.x0 + 0.4, r.z0, r.z1));
    sign(8, 81.3, 5.9, r.z1 + 0.42, 0, 1, 3.2);
    for (const [x0, x1, z0, z1] of [[84, 89.6, 0.4, 1.6], [84, 89.6, 4.0, 5.2], [79, 82.5, 0.4, 1.6]]) { solid(R(x0, x1, z0, z1), 0, 3.0, 0x5a5a62, 'shelf'); for (let y = 0.4; y < 3; y += 0.9) for (let x = x0 + 0.3; x < x1 - 0.5; x += 0.9) bx(OUT, x, x + 0.7, y, y + 0.6, z0 + 0.1, z1 - 0.1, spick([0xb88a5a, 0xa87a4a, 0x8a6a4a, 0x7a3fd8])); }
    for (const [x, z] of [[80.5, 7], [86.5, 8.5]]) { for (let k = 0; k < 6; k++) cyl(OUT, 0.9 - k * 0.05, 0.9 - k * 0.05, 0.12, x, 0.06 + k * 0.13, z, 0x1a1a20, 14); V(x - 0.9, x + 0.9, z - 0.9, z + 0.9, 0.8, 0, 'box'); }
    for (let k = 0; k < 5; k++) solid(R(85, 89.4, 10.6 - k * 0.0, 11.6), 0, 0.25 * (k + 1), 0x2a2a34, 'box', OUT, false);
    bx(GLOW, 79, 89, GH - 0.15, GH - 0.08, 6, 6.2, 0xffe0a0); }
  // フロアの壁の絵・鏡・看板
  art(38, 78, 0, 1, 0.4, 6.6); artx(18, 44, 38, 1, 0.5, 6.6);
  for (let x = 40; x < 62; x += 2.4) quad('gMirror', x + 1.2, 2.4, 0.06, 0, 1, 2.3, 3.6, null);
  artx(18, 62, 89.98, -1, 0.4, 6.6);
  sign(9, 50, 6.2, 0.04, 0, 1, 6); sign(15, 70, 6.2, 0.04, 0, 1, 8); sign(10, 70, 6.3, 63.9, 0, -1, 5); sign(11, 38.05, 6.2, 32, 1, 0, 5);

  // ---------------- マシン ----------------
  const MACH = (r, h, tag = 'machine') => { V(r.x0, r.x1, r.z0, r.z1, h, 0, tag); G_RADAR.solid.push(gAbs(r)); };
  const FR = 0x2c2b33, FR2 = 0x3e3c48, CHR = 0xc4c8d2, PAD = 0x19171f, PADP = 0x5a2ab8, PLT = 0x4a4a54, RUBB = 0x151518, IRON = 0x232328;
  // 部品を置く(f=1 なら +z が使う人の側、f=-1 なら180度まわす)
  let MS = 1; // 大きさの倍率(マシンは1.5倍)
  const put = (g, col, x, y, z, f = 1, lx = 0, lz = 0, key = OUT) => { if (MS !== 1) g.scale(MS, MS, MS); if (f < 0) g.rotateY(Math.PI); g.translate(x + f * lx * MS, y * MS, z + f * lz * MS); bag(key, colorize(g, col)); };
  const loc = (x, z, f = 1) => {
    const L = {
      b: (lx0, lx1, y0, y1, lz0, lz1, col, key) => put(new THREE.BoxGeometry(lx1 - lx0, y1 - y0, lz1 - lz0), col, x, (y0 + y1) / 2, z, f, (lx0 + lx1) / 2, (lz0 + lz1) / 2, key),
      t: (w, h, d, lx, y, lz, col, a) => { const g = new THREE.BoxGeometry(w, h, d); g.rotateX(a); put(g, col, x, y, z, f, lx, lz); }, // a>0:縦の板は上が +lz へ、横の板は -lz の端が上がる
      c: (r, h, lx, y, lz, col, seg = 10) => put(new THREE.CylinderGeometry(r, r, h, seg), col, x, y, z, f, lx, lz),
      hx: (r, len, lx, y, lz, col, seg = 10) => { const g = new THREE.CylinderGeometry(r, r, len, seg); g.rotateZ(Math.PI / 2); put(g, col, x, y, z, f, lx, lz); },
      hz: (r, len, lx, y, lz, col, seg = 10) => { const g = new THREE.CylinderGeometry(r, r, len, seg); g.rotateX(Math.PI / 2); put(g, col, x, y, z, f, lx, lz); },
      bar: (lx, y1, lz1, y2, lz2, col, th = 0.06) => { const dy = y2 - y1, dz = lz2 - lz1; const g = new THREE.BoxGeometry(th, Math.hypot(dy, dz), th); g.rotateX(Math.atan2(dz, dy)); put(g, col, x, (y1 + y2) / 2, z, f, lx, (lz1 + lz2) / 2); },
      // シート(柱つき)と背もたれ(lean>0 で上が後ろ(-lz)へ倒れる)
      seat: (lz, y, col, w = 0.44, d = 0.42) => { L.b(-0.05, 0.05, 0.1, y, lz - 0.05, lz + 0.05, FR2); L.b(-w / 2 - 0.02, w / 2 + 0.02, y - 0.03, y, lz - d / 2 - 0.02, lz + d / 2 + 0.02, FR); L.b(-w / 2, w / 2, y, y + 0.11, lz - d / 2, lz + d / 2, col); },
      back: (lz, y0, h, lean, col, w = 0.42) => { L.t(w, h, 0.1, 0, y0 + (h / 2) * Math.cos(lean), lz - (h / 2) * Math.sin(lean), col, -lean); L.bar(0, 0.1, lz - 0.12, y0 + h * 0.5 * Math.cos(lean), lz - 0.06 - h * 0.5 * Math.sin(lean), FR2, 0.07); },
      grip: (lx, y, lz, len = 0.22, ax = 'z') => (ax === 'z' ? L.hz : ax === 'x' ? L.hx : L.c)(0.026, len, lx, y, lz, RUBB, 8),
    };
    return L;
  };
  // 重りの柱(紫のカバー、ガイドの棒、プレート、ピン、名前の札)
  const MNAMES = ['CHEST PRESS', 'SHOULDER PRESS', 'LAT PULLDOWN', 'SEATED ROW', 'LEG EXTENSION', 'LEG CURL', 'PEC FLY', 'ABDOMINAL', 'HIP ADDUCTION', 'ASSIST DIP / CHIN', 'LEG PRESS', 'BICEPS CURL', 'CABLE CROSSOVER'];
  const mlabUV = (k) => [0, 1 - (k + 1) / MNAMES.length + 0.004, 1, 1 - k / MNAMES.length - 0.004];
  const stack = (x, z, f, L, k) => {
    L.b(-0.44, 0.44, 0, 0.1, -1.18, -0.62, FR);
    for (const s of [-1, 1]) { L.b(s * 0.44 - 0.04, s * 0.44 + 0.04, 0.1, 2.05, -1.18, -0.62, FR2); L.b(s * 0.4 - 0.012, s * 0.4 + 0.012, 0.3, 1.9, -0.64, -0.6, NEONP, GLOW); L.c(0.012, 1.85, s * 0.15, 1.02, -0.9, CHR, 6); }
    L.b(-0.44, 0.44, 0.1, 2.05, -1.2, -1.16, FR2);
    for (let y = 0.14; y < 1.1; y += 0.072) L.b(-0.22, 0.22, y, y + 0.064, -1.02, -0.78, PLT);
    L.b(-0.22, 0.22, 1.1, 1.16, -1.02, -0.78, CHR); L.b(0.2, 0.3, 0.62, 0.66, -0.92, -0.88, 0xe83a3a); L.c(0.016, 0.95, 0, 1.6, -0.9, CHR, 6);
    L.b(-0.48, 0.48, 2.0, 2.22, -1.2, -0.6, FR); L.hx(0.07, 0.06, 0, 1.95, -0.6, CHR, 12);
    quad('gMlab', x, 2.11 * MS, z - f * 0.595 * MS, 0, f, 0.84 * MS, 0.16 * MS, mlabUV(k));
  };
  const MBUILD = [
    (L, P) => { // チェストプレス
      L.seat(-0.02, 0.5, P); L.back(-0.36, 0.62, 0.85, 0.12, P);
      for (const s of [-1, 1]) { L.b(s * 0.5 - 0.04, s * 0.5 + 0.04, 0.1, 1.8, -0.62, -0.52, FR); L.bar(s * 0.44, 1.75, -0.56, 1.08, 0.36, FR2, 0.07); L.grip(s * 0.44, 1.08, 0.42, 0.26, 'y'); L.hx(0.026, 0.14, s * 0.37, 1.08, 0.36, RUBB, 8); }
      L.hx(0.06, 1.0, 0, 1.76, -0.56, FR, 12); L.b(-0.08, 0.08, 0, 0.1, -0.62, 0.7, FR); L.b(-0.3, 0.3, 0.1, 0.14, 0.52, 0.72, FR2);
    },
    (L, P) => { // ショルダープレス
      L.seat(0, 0.52, P); L.back(-0.3, 0.64, 1.05, 0.04, P);
      for (const s of [-1, 1]) { L.b(s * 0.5 - 0.04, s * 0.5 + 0.04, 0.1, 1.3, -0.62, -0.52, FR); L.bar(s * 0.42, 1.0, -0.58, 1.62, -0.08, FR2, 0.07); L.grip(s * 0.42, 1.64, 0.02, 0.24, 'z'); }
      L.hx(0.06, 1.0, 0, 1.0, -0.58, FR, 12); L.b(-0.08, 0.08, 0, 0.1, -0.62, 0.6, FR); L.b(-0.28, 0.28, 0.1, 0.14, 0.42, 0.62, FR2);
    },
    (L, P) => { // ラットプルダウン
      L.seat(0.15, 0.5, P, 0.46, 0.44); L.b(-0.05, 0.05, 0.1, 0.82, 0.48, 0.56, FR2); L.hx(0.075, 0.5, 0, 0.88, 0.46, P, 12);
      L.b(-0.08, 0.08, 0, 0.1, -0.62, 0.7, FR); L.b(-0.07, 0.07, 2.04, 2.16, -0.62, 0.32, FR); L.hx(0.06, 0.06, 0, 2.0, 0.26, CHR, 12);
      L.b(-0.008, 0.008, 1.62, 1.98, 0.25, 0.27, CHR); L.hx(0.016, 1.3, 0, 1.6, 0.26, CHR, 8); for (const s of [-1, 1]) { L.bar(s * 0.68, 1.6, 0.26, 1.5, 0.3, CHR, 0.03); L.grip(s * 0.5, 1.6, 0.26, 0.26, 'x'); }
    },
    (L, P) => { // シーテッドロー(スタックの方を向いて座る)
      L.seat(0.42, 0.46, P, 0.44, 0.46); L.b(-0.05, 0.05, 0.1, 1.0, -0.2, -0.12, FR2); L.b(-0.2, 0.2, 0.82, 1.3, -0.1, 0.02, P);
      for (const s of [-1, 1]) { L.b(s * 0.5 - 0.04, s * 0.5 + 0.04, 0.1, 1.85, -0.62, -0.52, FR); L.bar(s * 0.36, 1.8, -0.57, 1.12, -0.22, FR2, 0.07); L.grip(s * 0.36, 1.12, -0.16, 0.24, 'y'); }
      L.hx(0.06, 1.0, 0, 1.8, -0.57, FR, 12); L.b(-0.08, 0.08, 0, 0.1, -0.62, 0.8, FR); L.b(-0.28, 0.28, 0.1, 0.16, 0.85, 1.05, FR2);
    },
    (L, P) => { // レッグエクステンション
      L.seat(-0.02, 0.56, P, 0.46, 0.46); L.back(-0.34, 0.68, 0.72, 0.2, P);
      L.hx(0.07, 0.5, 0, 0.82, 0.18, P, 12); L.b(-0.05, 0.05, 0.6, 0.82, 0.16, 0.2, FR2);
      L.hx(0.05, 0.62, 0, 0.6, 0.22, FR, 12); for (const s of [-1, 1]) { L.bar(s * 0.3, 0.6, 0.22, 0.34, 0.46, FR2, 0.06); L.grip(s * 0.32, 0.62, -0.05, 0.28, 'z'); }
      L.hx(0.075, 0.5, 0, 0.34, 0.46, P, 12); L.b(-0.08, 0.08, 0, 0.1, -0.62, 0.5, FR);
    },
    (L, P) => { // ライイングレッグカール
      for (const lz of [-0.55, 0.45]) L.b(-0.06, 0.06, 0.1, 0.68, lz - 0.05, lz + 0.05, FR2);
      L.b(-0.24, 0.24, 0.66, 0.7, -0.62, 0.7, FR); L.t(0.44, 0.1, 0.78, 0, 0.78, -0.22, P, 0.08); L.b(-0.22, 0.22, 0.72, 0.84, 0.22, 0.66, P);
      L.hx(0.05, 0.6, 0, 0.74, 0.7, FR, 12); for (const s of [-1, 1]) { L.bar(s * 0.28, 0.74, 0.7, 1.0, 0.96, FR2, 0.06); L.grip(s * 0.3, 0.74, -0.5, 0.24, 'z'); }
      L.hx(0.075, 0.5, 0, 1.0, 0.96, P, 12); L.b(-0.08, 0.08, 0, 0.1, -0.62, 1.0, FR);
    },
    (L, P) => { // ペックフライ
      L.seat(0, 0.5, P); L.back(-0.3, 0.62, 1.05, 0.03, P);
      L.b(-0.06, 0.06, 0.1, 1.85, -0.58, -0.5, FR); L.b(-0.36, 0.36, 1.78, 1.86, -0.58, -0.5, FR);
      for (const s of [-1, 1]) { L.c(0.06, 0.16, s * 0.34, 1.82, -0.42, CHR, 12); L.b(Math.min(s * 0.34, s * 0.64), Math.max(s * 0.34, s * 0.64), 1.74, 1.82, -0.46, -0.38, FR2); L.b(s * 0.64 - 0.04, s * 0.64 + 0.04, 1.74, 1.82, -0.46, 0.14, FR2); L.b(s * 0.6 - 0.05, s * 0.6 + 0.05, 0.98, 1.62, 0.04, 0.2, P); L.grip(s * 0.66, 1.4, 0.2, 0.32, 'y'); }
      L.b(-0.08, 0.08, 0, 0.1, -0.62, 0.55, FR);
    },
    (L, P) => { // アブドミナル
      L.seat(0.05, 0.5, P); L.back(-0.24, 0.62, 0.72, 0.32, P);
      L.b(-0.05, 0.05, 0.1, 1.7, -0.62, -0.54, FR); L.bar(0, 1.66, -0.58, 1.5, 0.12, FR2, 0.07);
      for (const s of [-1, 1]) { L.b(s * 0.16 - 0.09, s * 0.16 + 0.09, 1.08, 1.42, 0.12, 0.2, P); L.grip(s * 0.24, 1.55, 0.12, 0.22, 'x'); }
      L.hx(0.06, 0.42, 0, 0.28, 0.5, P, 12); L.b(-0.04, 0.04, 0.1, 0.28, 0.46, 0.54, FR2); L.b(-0.08, 0.08, 0, 0.1, -0.62, 0.6, FR);
    },
    (L, P) => { // ヒップアダクション
      L.seat(0.1, 0.5, P, 0.48, 0.5); L.back(-0.2, 0.62, 0.8, 0.38, P);
      for (const s of [-1, 1]) { L.c(0.05, 0.4, s * 0.24, 0.3, 0.15, FR, 10); L.b(s * 0.24 - 0.03, s * 0.24 + 0.03, 0.3, 0.36, 0.15, 0.52, FR2); L.b(s * 0.34 - 0.05, s * 0.34 + 0.05, 0.55, 0.98, 0.18, 0.56, P); L.hz(0.02, 0.2, s * 0.3, 0.32, 0.62, CHR, 8); L.grip(s * 0.32, 0.62, -0.12, 0.26, 'z'); }
      L.b(-0.08, 0.08, 0, 0.1, -0.62, 0.65, FR);
    },
    (L, P) => { // アシストディップ/チンニング
      for (const s of [-1, 1]) { L.b(s * 0.66 - 0.05, s * 0.66 + 0.05, 0, 2.18, -0.6, -0.5, FR); L.b(s * 0.66 - 0.05, s * 0.66 + 0.05, 0, 0.08, -0.6, 0.4, FR); L.b(s * 0.66 - 0.05, s * 0.66 + 0.05, 2.08, 2.16, -0.6, 0.2, FR2); L.grip(s * 0.66, 2.04, 0.12, 0.26, 'z'); L.b(s * 0.31 - 0.03, s * 0.31 + 0.03, 1.26, 1.32, -0.55, 0.06, CHR); L.grip(s * 0.31, 1.29, 0.04, 0.2, 'z'); L.b(Math.min(s * 0.31, s * 0.66), Math.max(s * 0.31, s * 0.66), 1.26, 1.32, -0.58, -0.52, FR2); L.b(s * 0.42 - 0.17, s * 0.42 + 0.17, 0.36, 0.42, -0.25, 0.2, FR2); }
      L.b(-0.66, 0.66, 2.12, 2.18, -0.6, -0.5, FR); L.bar(0, 0.4, -0.55, 0.95, 0.0, FR2, 0.07); L.b(-0.22, 0.22, 0.95, 1.06, -0.18, 0.26, P);
    },
    (L, P) => { // シーテッドレッグプレス(足の板の方を向いて座る)
      L.b(-0.1, 0.1, 0, 0.12, -0.62, 1.15, FR); L.seat(0.42, 0.52, P, 0.48, 0.46); L.back(0.86, 0.64, 0.9, -0.45, P, 0.48);
      L.b(-0.06, 0.06, 0.1, 1.0, -0.5, -0.4, FR2); L.t(0.8, 0.7, 0.08, 0, 0.92, -0.3, FR2, -0.18); L.t(0.72, 0.62, 0.02, 0, 0.92, -0.255, 0x55555e, -0.18);
      for (const s of [-1, 1]) { L.grip(s * 0.34, 0.6, 0.42, 0.3, 'z'); L.b(s * 0.3 - 0.03, s * 0.3 + 0.03, 0.12, 0.6, 0.38, 0.44, FR2); }
    },
    (L, P) => { // バイセップスカール(プリーチャー)
      L.seat(0.32, 0.55, P, 0.44, 0.4); L.b(-0.06, 0.06, 0.1, 0.98, -0.08, 0.02, FR2); L.t(0.66, 0.08, 0.42, 0, 1.06, -0.08, P, -0.55);
      L.hx(0.05, 0.74, 0, 0.95, -0.42, FR, 12); for (const s of [-1, 1]) { L.bar(s * 0.38, 0.95, -0.42, 0.98, -0.2, FR2, 0.06); L.b(s * 0.38 - 0.02, s * 0.38 + 0.02, 0.92, 1.0, -0.22, -0.18, FR2); }
      L.hx(0.018, 0.7, 0, 0.98, -0.18, CHR, 8); for (const s of [-1, 1]) L.grip(s * 0.24, 0.98, -0.18, 0.14, 'x');
      L.b(-0.08, 0.08, 0, 0.1, -0.62, 0.55, FR);
    },
  ];
  const machine = (x, z, face, type, k) => {
    const M = 2.0; MACH(R(x - 0.85 * M, x + 0.85 * M, z - 1.2 * M, z + 1.2 * M), 2.25 * M);
    MS = M; const L = loc(x, z, face), P = k % 3 === 2 ? PAD : PADP;
    stack(x, z, face, L, type); MBUILD[type](L, P);
    L.b(-0.62, 0.62, 0, 0.012, -1.2, 1.12, 0x24222c); MS = 1;
  };
  // ランニングマシン(窓の方を向く)
  const treadmill = (x, z) => {
    MACH(R(x - 0.45, x + 0.45, z - 1.0, z + 1.0), 1.4);
    const L = loc(x, z, -1);
    L.b(-0.42, 0.42, 0, 0.2, -0.95, 1.0, 0x1a1a20); L.b(-0.32, 0.32, 0.2, 0.23, -0.9, 0.8, 0x2a2a30); for (const s of [-1, 1]) L.b(s * 0.37 - 0.05, s * 0.37 + 0.05, 0.2, 0.24, -0.9, 0.85, 0x4a4a54);
    L.b(-0.42, 0.42, 0.04, 0.24, -1.0, -0.9, 0x1a1a20); for (const s of [-1, 1]) { L.bar(s * 0.38, 0.2, -0.82, 1.25, -0.9, FR, 0.07); L.hz(0.022, 0.5, s * 0.38, 1.05, -0.62, 0x8a8a94, 8); }
    L.t(0.86, 0.36, 0.12, 0, 1.38, -0.92, 0x1a1a20, 0.3); quad('gScreen', x, 1.4, z + 0.86, 0, 1, 0.56, 0.26, null);
    L.b(-0.3, 0.3, 1.18, 1.22, -0.98, -0.86, NEONP, GLOW);
  };
  // エアロバイクとクロストレーナー(交互)
  const bike = (x, z) => {
    MACH(R(x - 0.35, x + 0.35, z - 0.75, z + 0.75), 1.2); const L = loc(x, z, 1);
    L.b(-0.3, 0.3, 0, 0.06, -0.7, -0.6, FR); L.b(-0.3, 0.3, 0, 0.06, 0.55, 0.65, FR); L.b(-0.05, 0.05, 0.04, 0.12, -0.65, 0.6, FR);
    L.bar(0, 0.1, -0.35, 0.8, -0.42, FR2, 0.08); L.b(-0.13, 0.13, 0.8, 0.88, -0.58, -0.28, PAD); L.b(-0.12, 0.12, 0.79, 0.81, -0.58, -0.28, PADP);
    L.hx(0.2, 0.12, 0, 0.36, 0.1, 0x3a3842, 16); L.hx(0.02, 0.36, 0, 0.36, 0.1, CHR, 8); for (const s of [-1, 1]) L.b(s * 0.2 - 0.05, s * 0.2 + 0.05, 0.3, 0.33, 0.08, 0.2, RUBB);
    L.bar(0, 0.1, 0.45, 1.05, 0.38, FR2, 0.08); L.b(-0.26, 0.26, 1.05, 1.1, 0.3, 0.48, RUBB); L.t(0.3, 0.2, 0.05, 0, 1.18, 0.45, 0x1a1a20, -0.4); quad('gScreen', x, 1.19, z + 0.48, 0, 1, 0.24, 0.12, null);
  };
  const elliptical = (x, z) => {
    MACH(R(x - 0.35, x + 0.35, z - 0.75, z + 0.75), 1.6); const L = loc(x, z, 1);
    L.b(-0.08, 0.08, 0, 0.1, -0.75, 0.6, FR); L.hx(0.22, 0.2, 0, 0.32, -0.55, 0x3a3842, 16); L.b(-0.25, 0.25, 0, 0.05, -0.75, -0.65, FR);
    for (const s of [-1, 1]) { L.b(s * 0.14 - 0.06, s * 0.14 + 0.06, 0.2, 0.24, -0.4, 0.15, RUBB); L.bar(s * 0.14, 0.22, -0.4, 0.32, -0.55, FR2, 0.04); L.bar(s * 0.24, 0.22, 0.15, 1.55, 0.35, FR2, 0.05); L.grip(s * 0.24, 1.5, 0.34, 0.24, 'y'); }
    L.b(-0.05, 0.05, 0.1, 1.2, 0.48, 0.56, FR); L.t(0.34, 0.22, 0.05, 0, 1.25, 0.52, 0x1a1a20, -0.4); quad('gScreen', x, 1.26, z + 0.55, 0, 1, 0.26, 0.14, null);
  };
  for (let x = 54.5; x < 89; x += 2.25) treadmill(x, 60.6);
  { let k = 0; for (let x = 54.5; x < 89; x += 2.0) (k++ % 3 === 2 ? elliptical : bike)(x, 55.4); }
  // マシンエリア:人より大きいマシン(1.5倍)を3列。列ごとに部位をまとめる
  const ROWT = [[0, 6, 1, 2, 3, 11, 7], [10, 4, 5, 8, 10, 4, 9], [2, 3, 0, 6, 1, 7, 5]];
  let mk = 0;
  [[23, 1], [32, -1], [39.4, 1]].forEach(([z, face], row) => { let j = 0; for (const x of [41.8, 46.8, 51.8, 56.8, 68.2, 73.2, 78.2]) machine(x, z, face, ROWT[row][j++], mk++); });
  // ケーブルクロスオーバー2台(人より大きい。左右のタワーに重り、上に懸垂バー)
  for (const z of [24.6, 35.4]) {
    const H = 3.4, W = 2.6; MACH(R(85.4, 89.8, z - W, z + W), H);
    for (const s of [-1, 1]) {
      const zc = z + s * (W - 0.45); bx(OUT, 86.6, 89.8, 0, H, zc - 0.45, zc + 0.45, FR2); bx(OUT, 86.55, 89.8, 0.15, H - 0.15, zc - 0.32, zc + 0.32, 0x15141a);
      for (let y = 0.3; y < 1.7; y += 0.09) bx(OUT, 86.7, 87.3, y, y + 0.08, zc - 0.24, zc + 0.24, PLT); bx(OUT, 86.7, 87.3, 1.7, 1.78, zc - 0.24, zc + 0.24, CHR);
      for (const d of [-0.12, 0.12]) cyl(OUT, 0.015, 0.015, H - 0.4, 87.0, H / 2, zc + d, CHR, 6);
      bx(GLOW, 86.56, 86.6, 0.4, H - 0.3, zc - s * 0.42 - 0.02, zc - s * 0.42 + 0.02, NEONP); bx(GLOW, 86.56, 86.6, 0.4, H - 0.3, zc + s * 0.42 - 0.02, zc + s * 0.42 + 0.02, NEONP);
      const rz = zc - s * 0.6; cyl(OUT, 0.03, 0.03, H - 0.3, 86.3, H / 2, rz, CHR, 8); bx(OUT, 86.15, 86.45, 1.9, 2.2, rz - 0.09, rz + 0.09, FR); wHx(0.08, 0.07, 86.1, 1.95, rz, CHR, 14);
      bx(OUT, 85.8, 85.96, 1.3, 1.92, rz - 0.006, rz + 0.006, CHR); wHz(0.03, 0.26, 85.88, 1.26, rz, RUBB, 8);
      bx(OUT, 85.6, 86.6, 0, 0.08, rz - 0.5, rz + 0.5, FR);
    }
    bx(OUT, 86.0, 86.3, H - 0.18, H, z - W, z + W, FR); bx(OUT, 86.3, 89.8, H - 0.18, H, z - 0.1, z + 0.1, FR);
    wHz(0.03, 2.4, 85.7, H - 0.35, z, CHR, 8); for (const s of [-1, 1]) { bx(OUT, 85.66, 86.0, H - 0.37, H - 0.33, z + s * 1.0 - 0.03, z + s * 1.0 + 0.03, FR); wHz(0.034, 0.3, 85.7, H - 0.35, z + s * 1.05, RUBB, 8); }
    bx(GLOW, 86.0, 89.8, H, H + 0.05, z - 0.25, z + 0.25, NEONP); quad('gMlab', 85.98, H - 0.65, z, -1, 0, 1.4, 0.27, mlabUV(12));
  }
  // ストレッチエリア(マット・バランスボール・フォームローラー)
  floorQuad('gStripe', 66, 44.2, 86, 47.2, 0.04, null, 0x3a2a5a); for (let k = 0; k < 6; k++) wHx(0.075, 0.9, 68 + k * 3.2, 0.08, 45.7, 0x7a3fd8, 10);
  for (const [x, c] of [[84.6, 0x7a3fd8], [83.2, 0x3a8aff]]) { const g = new THREE.SphereGeometry(0.33, 14, 10); g.translate(x, 0.33, 46.4); bag(OUT, colorize(g, c)); }
  // ---------------- フリーウェイト ----------------
  // ダンベルラック:2段。手前(下段)が重い、奥(上段)が軽い。六角のラバーダンベル
  const dumbbell = (x, y, z, s, along = 'z') => {
    const hr = 0.055 + 0.085 * s, hl = 0.05 + 0.09 * s, off = 0.068 + hl / 2;
    if (along === 'z') { wHz(0.016, 0.14, x, y, z, CHR, 8); for (const d of [-1, 1]) { wHz(hr, hl, x, y, z + d * off, RUBB, 6); wHz(hr * 0.35, 0.012, x, y, z + d * (off + hl / 2), CHR, 8); } }
    else { wHx(0.016, 0.14, x, y, z, CHR, 8); for (const d of [-1, 1]) { wHx(hr, hl, x + d * off, y, z, RUBB, 6); wHx(hr * 0.35, 0.012, x + d * (off + hl / 2), y, z, CHR, 8); } }
    return hr;
  };
  const dbRack = (x0, x1, z, f) => {
    MACH(R(x0, x1, z - 0.5, z + 0.5), 1.1, 'rack');
    for (let xe = x0 + 0.08; xe <= x1 - 0.07; xe += (x1 - x0 - 0.16) / 4) { const L = loc(xe, z, f); L.bar(0, 0.0, 0.45, 0.6, 0.3, FR, 0.07); L.bar(0, 0.0, -0.45, 1.0, -0.1, FR, 0.07); L.b(-0.04, 0.04, 0, 0.05, -0.48, 0.48, FR); L.bar(0, 0.55, 0.3, 0.95, -0.15, FR, 0.06); }
    const L = loc((x0 + x1) / 2, z, f);
    for (const [y, lz] of [[0.55, 0.22], [0.95, -0.2]]) { for (const d of [-1, 1]) { L.b(x0 - (x0 + x1) / 2, x1 - (x0 + x1) / 2, y - 0.05, y, lz + d * 0.11 - 0.025, lz + d * 0.11 + 0.025, 0x3a3842); } }
    for (const [y, lz, s0] of [[0.55, 0.22, 0.5], [0.95, -0.2, 0]]) {
      let x = x0 + 0.2; const n = 26;
      for (let i = 0; i < n && x < x1 - 0.2; i++) { const s = s0 + (0.5 * i) / n; const hr = 0.055 + 0.085 * s; x += hr; dumbbell(f > 0 ? x : x0 + x1 - x, y + hr, z + f * lz, s); x += hr + 0.06; }
    }
    bx(GLOW, x0, x1, 1.0, 1.03, z - f * 0.3 - 0.02, z - f * 0.3 + 0.02, NEONP);
  };
  dbRack(40, 50, 1.2, 1); dbRack(51, 61, 1.2, 1); dbRack(40, 50, 13.2, -1); dbRack(51, 61, 13.2, -1);
  // アジャスタブルベンチ(フラットと角度つき)。脚・レール・後ろのタイヤ
  const bench = (x, z, dir, inc) => {
    const m = MS; MACH(R(x - 0.3 * m, x + 0.3 * m, z - 0.7 * m, z + 0.7 * m), 0.5 * m, 'bench'); if (inc) V(x - 0.25 * m, x + 0.25 * m, dir > 0 ? z - 0.7 * m : z + 0.05 * m, dir > 0 ? z - 0.05 * m : z + 0.7 * m, 1.05 * m, 0.5 * m, 'bench');
    const L = loc(x, z, dir);
    L.b(-0.04, 0.04, 0.12, 0.2, -0.62, 0.6, FR); L.b(-0.28, 0.28, 0, 0.06, 0.55, 0.65, FR); L.b(-0.28, 0.28, 0, 0.06, -0.66, -0.56, FR);
    for (const s of [-1, 1]) { L.b(s * 0.27 - 0.03, s * 0.27 + 0.03, 0, 0.05, 0.53, 0.67, RUBB); L.hx(0.055, 0.04, s * 0.22, 0.06, -0.7, RUBB, 12); }
    L.bar(0, 0.03, 0.6, 0.18, 0.5, FR, 0.06); L.bar(0, 0.03, -0.6, 0.18, -0.5, FR, 0.06); L.b(-0.04, 0.04, 0.2, 0.38, 0.22, 0.3, FR2);
    L.b(-0.15, 0.15, 0.38, 0.47, 0.14, 0.56, PAD); L.b(-0.155, 0.155, 0.37, 0.39, 0.14, 0.56, PADP);
    if (!inc) { L.b(-0.15, 0.15, 0.38, 0.47, -0.62, 0.11, PAD); L.b(-0.155, 0.155, 0.37, 0.39, -0.62, 0.11, PADP); L.b(-0.04, 0.04, 0.2, 0.38, -0.3, -0.22, FR2); }
    else { const a = 0.6, c = Math.cos(a), sn = Math.sin(a); L.t(0.3, 0.09, 0.78, 0, 0.44 + 0.39 * sn, 0.11 - 0.39 * c, PAD, a); L.bar(0, 0.2, -0.4, 0.4 + 0.3 * sn, 0.11 - 0.55 * c, FR2, 0.05); for (let k = 0; k < 4; k++) L.b(-0.06, 0.06, 0.2, 0.24, -0.45 + k * 0.09, -0.41 + k * 0.09, CHR); }
  };
  MS = 2.0; for (const [x, z, d, inc] of [[45, 4.6, 1, true], [55.5, 4.6, 1, false], [45, 10.2, -1, false], [55.5, 10.2, -1, true]]) { bench(x, z, d, inc); dumbbell(x + 1.5, 0.13, z - 0.25, 0.4, 'x'); dumbbell(x + 1.5, 0.13, z + 0.35, 0.4, 'x'); } MS = 1;
  // パワーラック(穴あきの柱、Jフック、セーフティ、懸垂バー、プレートを掛ける所、バンパープレートのバーベル)
  const BUMP = [[0.225, 0.065, 0xc83a3a], [0.225, 0.055, 0x2a5ab8], [0.225, 0.045, 0xe8c83a], [0.225, 0.04, 0x3a9a5a]];
  const barbell = (x, y, z, plates) => {
    wHx(0.014, 1.34, x, y, z, CHR, 8); for (const s of [-1, 1]) { wHx(0.034, 0.05, x + s * 0.695, y, z, CHR, 10); wHx(0.025, 0.42, x + s * 0.93, y, z, CHR, 10); let p = 0.73; for (const [r, t, c] of plates) { wHx(r, t, x + s * (p + t / 2), y, z, c, 18); wHx(0.05, t + 0.004, x + s * (p + t / 2), y, z, CHR, 10); p += t + 0.004; } wHx(0.04, 0.03, x + s * (p + 0.02), y, z, 0x1a1a20, 10); }
  };
  const pRack = (x, z, kind) => {
    const PX = 0.62, PZ = 0.6;
    for (const dx of [-PX, PX]) for (const dz of [-PZ, PZ]) { V(x + dx - 0.05, x + dx + 0.05, z + dz - 0.05, z + dz + 0.05, 2.35, 0, 'rack'); bx(OUT, x + dx - 0.04, x + dx + 0.04, 0, 2.32, z + dz - 0.04, z + dz + 0.04, FR); quad('gHole', x + dx, 1.25, z + dz + 0.042, 0, 1, 0.05, 1.9, [0, 0, 1, 1]); quad('gHole', x + dx, 1.25, z + dz - 0.042, 0, -1, 0.05, 1.9, [0, 0, 1, 1]); }
    G_RADAR.solid.push(gAbs(R(x - 0.7, x + 0.7, z - 0.68, z + 0.68)));
    for (const dx of [-PX, PX]) { bx(OUT, x + dx - 0.05, x + dx + 0.05, 0, 0.06, z - 0.78, z + 0.78, FR); bx(OUT, x + dx - 0.04, x + dx + 0.04, 2.24, 2.32, z - PZ, z + PZ, FR); bx(OUT, x + dx - 0.02, x + dx + 0.02, 0.74, 0.8, z - PZ, z + PZ + 0.12, CHR); bx(OUT, x + dx - 0.035, x + dx + 0.035, 1.3, 1.42, z + PZ + 0.04, z + PZ + 0.12, 0x1a1a20); for (const y of [0.45, 0.95]) { wHx(0.025, 0.3, x + dx + Math.sign(dx) * 0.19, y, z - PZ, CHR, 8); } }
    for (const dz of [-PZ, PZ]) bx(OUT, x - PX - 0.04, x + PX + 0.04, 2.24, 2.32, z + dz - 0.04, z + dz + 0.04, FR);
    bx(OUT, x - PX, x + PX, 0, 0.05, z - PZ - 0.04, z - PZ + 0.04, FR); wHx(0.02, 1.4, x, 2.36, z + PZ + 0.06, CHR, 8); for (const dx of [-PX, PX]) bx(OUT, x + dx - 0.03, x + dx + 0.03, 2.3, 2.38, z + PZ, z + PZ + 0.1, FR);
    for (const dx of [-PX, PX]) { const sx = Math.sign(dx); wHx(0.225, 0.06, x + dx + sx * 0.12, 0.45, z - PZ, 0x1e1e24, 18); wHx(0.17, 0.045, x + dx + sx * 0.18, 0.45, z - PZ, 0x2a5ab8, 16); wHx(0.17, 0.045, x + dx + sx * 0.12, 0.95, z - PZ, 0x3a9a5a, 16); }
    bx(GLOW, x - PX, x + PX, 2.33, 2.36, z - PZ - 0.02, z - PZ + 0.02, NEONP);
    floorQuad('gWood', x - 1.6, z - 1.4, x + 1.6, z + 1.6, 0.04, [0, 0, 2, 2]);
    if (kind === 0) barbell(x, 1.0, z + PZ + 0.08, [BUMP[1]]);
    else if (kind === 1) barbell(x, 1.42, z + PZ + 0.08, [BUMP[0], BUMP[2]]);
    else { barbell(x, 0.225, z + 1.1, [BUMP[0], BUMP[1], BUMP[3]]); bx(OUT, x - 1.3, x + 1.3, 0.04, 0.06, z + 0.75, z + 1.45, 0x2a2a30); }
  };
  pRack(65, 6, 0); pRack(70, 6, 1); pRack(75, 6, 2);
  // プレートツリー(鉄のプレートを大きさの順に)
  for (const [x, z] of [[64.5, 14.6], [70, 14.6]]) {
    V(x - 0.5, x + 0.5, z - 0.5, z + 0.5, 1.2, 0, 'rack'); G_RADAR.solid.push(gAbs(R(x - 0.5, x + 0.5, z - 0.5, z + 0.5)));
    bx(OUT, x - 0.45, x + 0.45, 0, 0.05, z - 0.08, z + 0.08, FR); bx(OUT, x - 0.08, x + 0.08, 0, 0.05, z - 0.45, z + 0.45, FR); cyl(OUT, 0.035, 0.035, 1.3, x, 0.65, z, FR, 10); cyl(OUT, 0.05, 0.05, 0.04, x, 1.32, z, CHR, 10);
    for (const [y, r, n] of [[0.32, 0.225, 4], [0.68, 0.17, 3], [1.0, 0.11, 3]]) for (const s of [-1, 1]) { wHz(0.025, 0.28, x, y, z + s * 0.16, CHR, 8); for (let k = 0; k < n; k++) { wHz(r, 0.035, x, y, z + s * (0.07 + k * 0.042), IRON, 18); wHz(r * 0.82, 0.04, x, y, z + s * (0.07 + k * 0.042), 0x2e2e34, 18); } }
  }
  // スミスマシン(ガイドの棒にそって動くバー)
  { const x = 75.5, z = 14.6;
    for (const dx of [-1.1, 1.1]) { V(x + dx - 0.1, x + dx + 0.1, z - 0.6, z + 0.6, 2.5, 0, 'rack'); for (const dz of [-0.5, 0.5]) bx(OUT, x + dx - 0.05, x + dx + 0.05, 0, 2.5, z + dz - 0.05, z + dz + 0.05, FR); bx(OUT, x + dx - 0.08, x + dx + 0.08, 0, 0.06, z - 0.6, z + 0.6, FR); cyl(OUT, 0.022, 0.022, 2.3, x + dx * 0.88, 1.25, z, CHR, 8); bx(OUT, x + dx * 0.88 - 0.07, x + dx * 0.88 + 0.07, 1.16, 1.34, z - 0.06, z + 0.06, FR2); bx(GLOW, x + dx - 0.055, x + dx + 0.055, 0.3, 2.3, z + 0.545, z + 0.555, NEONP); for (let y = 0.5; y < 2.2; y += 0.2) bx(OUT, x + dx * 0.88 - 0.02, x + dx * 0.88 + 0.02, y, y + 0.03, z - 0.1, z - 0.04, 0x8a8a94); }
    bx(OUT, x - 1.15, x + 1.15, 2.42, 2.5, z - 0.55, z + 0.55, FR); for (const dz of [-0.5, 0.5]) bx(OUT, x - 1.1, x + 1.1, 2.42, 2.5, z + dz - 0.04, z + dz + 0.04, FR);
    wHx(0.016, 2.0, x, 1.25, z + 0.06, CHR, 8); for (const s of [-1, 1]) { wHx(0.026, 0.32, x + s * 1.22, 1.25, z + 0.06, CHR, 10); wHx(0.225, 0.045, x + s * 1.18, 1.25, z + 0.06, IRON, 18); wHx(0.17, 0.04, x + s * 1.24, 1.25, z + 0.06, IRON, 18); wHx(0.05, 0.09, x + s * 1.21, 1.25, z + 0.06, CHR, 10); }
    floorQuad('gWood', x - 1.5, z - 1.0, x + 1.5, z + 1.2, 0.04, [0, 0, 2, 1]); }
  // ケトルベルの棚(北の壁ぞい)
  { MACH(R(63.4, 76.6, 0.25, 1.05), 0.55, 'rack'); bx(OUT, 63.4, 76.6, 0.4, 0.46, 0.25, 1.05, FR2); for (const x of [63.5, 70, 76.5]) bx(OUT, x - 0.05, x + 0.05, 0, 0.46, 0.25, 1.05, FR);
    let k = 0; for (let x = 63.8; x < 76.3; x += 0.62, k++) { const r = 0.12 + (k / 20) * 0.08; const g = new THREE.SphereGeometry(r, 12, 9); g.translate(x, 0.46 + r, 0.65); bag(OUT, colorize(g, [0x1e1e24, 0x7a3fd8, 0x3a8aff, 0xe8c83a, 0xc83a3a][Math.floor(k / 4) % 5])); const h = new THREE.TorusGeometry(r * 0.62, 0.02, 6, 12, Math.PI); h.translate(x, 0.46 + r * 1.75, 0.65); bag(OUT, colorize(h, 0x1e1e24)); } }
  // フリーウェイトは暗め:天井に紫の光
  bx(GLOW, 40, 76, GH - 0.06, GH - 0.03, 0.4, 0.6, PUR);
  // 混雑タイムの利用者(イベントの時だけ現れて通路をふさぐ)
  {
    const pos = [[44, 27.6], [50, 27.6], [54.3, 36.2], [70.7, 36.2], [75.7, 43], [82, 39.6], [63.5, 26], [63.5, 40], [56, 49], [60, 51.5], [72, 51.5], [84, 51.5], [46, 7.5], [53, 7.5], [62, 10], [72, 10], [80, 15.5], [30, 53], [44, 58], [24, 58]];
    const geos = [];
    pos.forEach(([x, z], k) => {
      V(x - 0.4, x + 0.4, z - 0.4, z + 0.4, () => (G_CROWD_ON ? 1.9 : 0), 0, 'npc');
      const c = new THREE.CylinderGeometry(0.32, 0.36, 1.2, 8); c.translate(x, 0.6, z); geos.push(colorize(c, [0x1a1a20, 0x7a3fd8, 0xe8e8ec, 0x3a5a9a, 0xb83a3a][k % 5]));
      const b = new THREE.CylinderGeometry(0.42, 0.34, 0.6, 8); b.translate(x, 1.5, z); geos.push(colorize(b, [0x2a2a30, 0xb36bff, 0x3ab8ff, 0xffffff][k % 4]));
      const h = new THREE.IcosahedronGeometry(0.26, 0); h.translate(x, 2.05, z); geos.push(colorize(h, 0xe8c8a8));
    });
    const m = new THREE.Mesh(mergeGeometries(geos.map((g) => (g.index ? g.toNonIndexed() : g)), false), new THREE.MeshLambertMaterial({ vertexColors: true })); m.visible = false; scene.add(m); G_DIM.crowd = m;
  }

  // ---------------- まとめて描画に登録 ----------------
  const reg = (m) => { if (m) G_DIM.mats.push([m.material, m.material.color.clone()]); return m; };
  const basic = (o = {}) => new THREE.MeshBasicMaterial({ vertexColors: true, ...o });
  reg(flushBag(IN, basic()));
  reg(flushBag(OUT, new THREE.MeshLambertMaterial({ vertexColors: true })));
  flushBag(GLOW, basic());
  flushBag(GL, basic({ transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide }));
  flushQuads('gAsph', new THREE.MeshLambertMaterial({ vertexColors: true }));
  flushQuads('gLot', new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -1 }));
  flushQuads('gLine', new THREE.MeshBasicMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2 }));
  flushQuads('gWalk', new THREE.MeshLambertMaterial({ map: DTILE_T, color: 0x9a9aa4, polygonOffset: true, polygonOffsetFactor: -2 }));
  reg(flushQuads('gRub', new THREE.MeshBasicMaterial({ map: RUB_T, polygonOffset: true, polygonOffsetFactor: -1 })));
  reg(flushQuads('gDtile', new THREE.MeshBasicMaterial({ map: DTILE_T, polygonOffset: true, polygonOffsetFactor: -2 })));
  reg(flushQuads('gTile', new THREE.MeshBasicMaterial({ map: TILE_T, color: 0xb8bcc8, polygonOffset: true, polygonOffsetFactor: -2 })));
  reg(flushQuads('gWood', new THREE.MeshBasicMaterial({ map: WOOD_T, color: 0xc8a888, polygonOffset: true, polygonOffsetFactor: -2 })));
  reg(flushQuads('gCeil', new THREE.MeshBasicMaterial({ map: CEIL_T, side: THREE.DoubleSide })));
  reg(flushQuads('gArt', new THREE.MeshBasicMaterial({ map: ART_T, color: 0xb8b4c8 })));
  flushQuads('gStripe', new THREE.MeshBasicMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -3 }));
  flushQuads('gRib', new THREE.MeshLambertMaterial({ map: DARKW_T }));
  flushQuads('gLogo', new THREE.MeshBasicMaterial({ map: LOGO_T, transparent: true, depthWrite: false }));
  flushQuads('gSign', new THREE.MeshBasicMaterial({ map: SIGN_T }));
  reg(flushQuads('gCream', new THREE.MeshBasicMaterial({ map: repT(canvasTex(256, 480, (g) => {
    g.fillStyle = '#f3ecdc'; g.fillRect(0, 0, 256, 480); g.fillStyle = '#ebe2cf'; for (let x = 0; x < 256; x += 64) g.fillRect(x, 0, 2, 480);
    g.fillStyle = '#d8c8f0'; g.fillRect(0, 352, 256, 26); g.fillStyle = '#7a3fd8'; g.fillRect(0, 346, 256, 4); g.fillRect(0, 380, 256, 3);
    g.fillStyle = 'rgba(122,63,216,.22)'; for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { const x = c * 64 + (r % 2) * 32 + 12, y = 60 + r * 64; g.fillRect(x + 8, y + 10, 24, 6); g.fillRect(x, y + 2, 7, 22); g.fillRect(x + 33, y + 2, 7, 22); g.fillRect(x - 4, y + 6, 4, 14); g.fillRect(x + 40, y + 6, 4, 14); }
    g.fillStyle = 'rgba(90,42,184,.55)'; g.font = `900 20px ${FONT}`; g.textAlign = 'center'; g.fillText('SOMETIME FITNESS', 128, 420);
  })) })));
  flushQuads('gMirror', new THREE.MeshBasicMaterial({ map: MIRROR_T }));
  flushQuads('gMlab', new THREE.MeshBasicMaterial({ map: canvasTex(512, 64 * MNAMES.length, (g) => { MNAMES.forEach((t, k) => { const y = k * 64; g.fillStyle = '#0e0c14'; g.fillRect(0, y, 512, 64); g.fillStyle = '#7a3fd8'; g.fillRect(0, y + 4, 14, 56); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#f4f0ff'; fitText(g, t, 262, y + 34, 470, 40, FONT, '900'); }); }) }));
  reg(flushQuads('gHole', new THREE.MeshBasicMaterial({ map: repT(canvasTex(16, 256, (g) => { g.fillStyle = '#2c2b33'; g.fillRect(0, 0, 16, 256); g.fillStyle = '#08080a'; for (let y = 4; y < 256; y += 13) g.fillRect(5, y, 6, 7); })) })));
  flushQuads('gScreen', new THREE.MeshBasicMaterial({ map: SCREEN_T }));
  flushQuads('gFuji', new THREE.MeshBasicMaterial({ map: FUJI_T }));
  flushQuads('gProt', new THREE.MeshBasicMaterial({ map: PROT_T }));
  flushQuads('gLock', new THREE.MeshBasicMaterial({ map: canvasTex(64, 128, (g) => { g.fillStyle = '#f2f0ec'; g.fillRect(0, 0, 64, 128); g.strokeStyle = '#b8b4c0'; g.lineWidth = 3; g.strokeRect(3, 3, 58, 58); g.strokeRect(3, 66, 58, 58); g.fillStyle = '#c8ccd4'; g.fillRect(48, 28, 6, 10); g.fillRect(48, 92, 6, 10); }) }));
  flushQuads('gWater', new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.8 }));
  QUADS.clear();
  void LIT;
}
// 演出(夜間の無人タイムは暗く、混雑タイムは利用者が現れる)
function updateGym(dt, t, ev) {
  G_T = t === undefined || t === null ? G_T + dt : t;
  const id = ev && ev.id;
  for (const [m, c] of G_DIM.mats) m.color.copy(c).multiplyScalar(id === 'night' ? 0.25 : 1);
  G_CROWD_ON = id === 'crowd'; if (G_DIM.crowd) G_DIM.crowd.visible = G_CROWD_ON;
}
updateGym(0, 0, null);
endStage();

// ---------------------------------------------------------------------
//  休憩できる所(プロテインバー・銭湯の湯船・サウナ)
// ---------------------------------------------------------------------
for (const h of [
  { name: 'PROTEIN BAR', zx: 41.5, zz: 57.5, nx: -1, nz: 0, zy: 0, sign: { x: 39.4, y: 2.4, z: 58.4, ry: Math.PI / 2 } },
  { name: '銭湯の湯船', zx: 11, zz: 18, nx: 0, nz: 1, zy: 0, sign: { x: 11, y: 2.6, z: 11.9, ry: 0 } },
  { name: 'サウナ', zx: 30, zz: 20.5, nx: 0, nz: 1, zy: 0, sign: { x: 33, y: 2.6, z: 23.4, ry: Math.PI } },
]) {
  const hh = { ...h, park: true, stage: 'gym', closed: 0, assigned: true, x: h.zx + GX, z: h.zz, zx: h.zx + GX, sign: { ...h.sign, x: h.sign.x + GX } };
  HOTELS.push(hh);
  scene.add = function (...o) { STAGE_ROOTS.gym.add(...o); return this; }; buildHotelVisual(hh, GX); delete scene.add;
}

// ---------------------------------------------------------------------
//  CPUの道案内(格子状に点を置き、ぶつからない所だけつなぐ。入口ごとに両側の点を足す)
// ---------------------------------------------------------------------
let gReach = () => true;
{
  const BLOCKS = (v) => !['ceil', 'npc'].includes(v.tag);
  const clearAt = (x, z, y) => {
    if (Math.abs(surfaceAt(x, z, y + 0.4) - y) > 0.3) return false;
    for (const v of volsIn(x - 0.6, x + 0.6, z - 0.6, z + 0.6)) if (BLOCKS(v) && inRect(x, z, v, 0.5) && topAt(v, x, z) > y + STEP && v.y0 < y + 1.9) return false;
    return true;
  };
  const clearSeg = (a, b) => { const L = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(2, Math.ceil(L / 0.4)); for (let k = 1; k < n; k++) if (!clearAt(a.x + (b.x - a.x) * k / n, a.z + (b.z - a.z) * k / n, a.y)) return false; return true; };
  const all = [], G2 = new Map(), step = 2.2;
  for (let i = 0; i * step <= 114; i++) for (let j = 0; j * step <= 110; j++) {
    const x = -9 + i * step, z = -5 + j * step;
    if (!clearAt(x + GX, z, 0)) continue;
    const n = addNode(x + GX, z, 0); G2.set(i + ',' + j, n); all.push(n);
  }
  for (const [k, n] of G2) { const [i, j] = k.split(',').map(Number); for (const [di, dj] of [[1, 0], [0, 1], [1, 1], [1, -1]]) { const m = G2.get((i + di) + ',' + (j + dj)); if (m && clearSeg(n, m)) link(n, m); } }
  const near = (p, maxD = 4.5) => all.filter((n) => Math.hypot(n.x - p.x, n.z - p.z) < maxD && clearSeg(p, n)).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z)).slice(0, 3);
  for (const [x, z, ax] of G_DOORS) {
    const a = ax === 'z' ? [x, z - 1.3] : [x - 1.3, z], b = ax === 'z' ? [x, z + 1.3] : [x + 1.3, z];
    const na = addNode(a[0] + GX, a[1], 0), nb = addNode(b[0] + GX, b[1], 0); link(na, nb); all.push(na, nb);
    for (const m of near(na)) link(na, m); for (const m of near(nb)) link(nb, m);
  }
  // サウナの奥(段の上を通る)と隠し部屋
  { const a = addNode(27.4 + GX, 14.2, 0.9), b = addNode(27.4 + GX, 16.3, 0.45), c = addNode(27.4 + GX, 18.5, 0), d = addNode(27.4 + GX, 11.4, 0); link(a, b); link(b, c); link(a, d); for (const m of near(c)) link(c, m); for (const m of near(d)) link(d, m); all.push(c, d); }
  // 秘密の地下通路(ロッカーの奥 → 駐車場の点検口)
  { const ch = [[36.6, 42.6, 0], [36.6, 45.2, -0.8], [36.1, 48.2, -2.8], [36.1, 51.5, GUG], [36.1, 58, GUG], [36.1, 65, GUG], [36.1, 72, GUG], [36.1, 78.8, GUG], [36.1, 82.6, -1.5], [36.1, 86.6, 1.2]].map(([x, z, y]) => addNode(x + GX, z, y));
    for (let k = 1; k < ch.length; k++) link(ch[k - 1], ch[k]);
    for (const m of near(ch[0])) link(ch[0], m); all.push(ch[0]);
    // 出口は一方通行(台の上 → 駐車場)
    const out = addNode(36.1 + GX, 89.6, 0); ch[ch.length - 1].n.push(out); for (const m of near(out)) link(out, m); all.push(out); }
  // メインにつながらない点は消す
  const start = all.find((n) => Math.abs(n.x - GX - 44) < 3 && Math.abs(n.z - 70) < 3) || all[0];
  const seen = new Set([start]), q = [start]; while (q.length) for (const v of q.pop().n) if (!seen.has(v)) { seen.add(v); q.push(v); }
  for (let i = NODES.length - 1; i >= 0; i--) if (NODES[i].x > GX - 20 && NODES[i].x < GX + 200 && !seen.has(NODES[i])) { for (const v of NODES[i].n) v.n = v.n.filter((u) => u !== NODES[i]); NODES.splice(i, 1); }
  const live = all.filter((n) => seen.has(n));
  G_SPECIAL.all = live.filter((_, i) => i % 6 === 0);
  G_SPECIAL.lobby = live.filter((n) => n.x - GX > 38 && n.x - GX < 60 && n.z > 50 && n.z < 64);
  gReach = (p) => NODES.some((n) => Math.abs(n.y - p.y) < 0.5 && Math.abs(n.x - p.x) < 2.6 && Math.abs(n.z - p.z) < 2.6 && clearSeg(n, p));
}
function gymPoint(area) {
  for (let k = 0; k < 60; k++) {
    let x, z;
    if (area === 'lobby') { x = rand(39, 60); z = rand(50, 63); }
    else if (Math.random() < 0.8) { x = rand(1, 89); z = rand(1, 63); } else { x = rand(-8, 103); z = rand(66, 102); }
    const X = x + GX, s = surfaceAt(X, z, 0.6);
    if (s > 0.3) continue;
    if (volsIn(X - 1, X + 1, z - 1, z + 1).some((v) => inRect(X, z, v, 0.7) && !['ceil', 'npc'].includes(v.tag) && topAt(v, X, z) > s + 0.3 && v.y0 < s + 1.8)) continue;
    if (!gReach({ x: X, z, y: s })) continue;
    return { x: X, z, y: s };
  }
  return { x: GX + 44, z: 70, y: 0 };
}
