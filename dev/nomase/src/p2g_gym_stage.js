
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
  floorQuad('gAsph', -200, -150, 300, 260, -0.01, null, 0x26262c);
  floorQuad('gLot', -10, 64.6, 104, 104, 0.02, [0, 0, 1, 1], 0x34343c); floorQuad('gLot', 90.6, -6, 104, 64.6, 0.02, [0, 0, 1, 1], 0x34343c); floorQuad('gLot', -10, -6, 0, 64.6, 0.02, [0, 0, 1, 1], 0x2e2e34);
  floorQuad('gWalk', -2, 64.6, 92, 68, 0.03, [0, 0, 24, 1]);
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
  for (const k of ['lobby', 'office', 'locker', 'powder']) { const r = ROOMS[k]; floorQuad('gDtile', r.x0, r.z0, r.x1, r.z1, 0.035, [r.x0 / 3, r.z0 / 3, r.x1 / 3, r.z1 / 3]); }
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
  const doorGap = (r, axis, a, b, list = true) => { // 壁 r に a〜b の入口(高さ2.7の上は壁)
    const parts = axis === 'x' ? subRects(r, [R(a, b, r.z0 - 1, r.z1 + 1)]) : subRects(r, [R(r.x0 - 1, r.x1 + 1, a, b)]);
    for (const p of parts) wall(p);
    const top = axis === 'x' ? R(a, b, r.z0, r.z1) : R(r.x0, r.x1, a, b); V(top.x0, top.x1, top.z0, top.z1, GH, 2.8, 'bldg'); bx(IN, top.x0, top.x1, 2.8, GH, top.z0, top.z1, WALL);
    bx(GLOW, top.x0 - 0.02, top.x1 + 0.02, 2.75, 2.85, top.z0 - 0.02, top.z1 + 0.02, NEONP);
    if (list) G_DOORS.push(axis === 'x' ? [(a + b) / 2, (r.z0 + r.z1) / 2, 'z'] : [(r.x0 + r.x1) / 2, (a + b) / 2, 'x']);
  };
  // 外壁(北・西・東。東に裏口)
  wall(R(-0.6, 90.6, -0.6, 0)); wall(R(-0.6, 0, 0, 64.6)); doorGap(R(90, 90.6, 0, 64.6), 'z', 13.2, 16.8);
  bx(GLOW, 90.6, 90.7, 2.7, 3.0, 13, 17, 0x7aff9a); sign(13, 90.72, 3.4, 15, 1, 0, 2.4);
  // 南の面:ロッカーとシャワーの所は壁、入口、有酸素エリアの大きな窓
  wall(R(0, 22, 64, 64.6)); wall(R(22, 40.5, 64, 64.6)); wall(R(47.5, 52, 64, 64.6));
  for (const x of [38, 40.5, 47.5]) void x;
  { V(52, 90, 64, 64.6, GH, 0, 'glass'); G_RADAR.solid.push(gAbs(R(52, 90, 64, 64.6))); bx(GL, 52, 90, 0.4, 4.9, 64.2, 64.4, 0xcfd8ff); bx(OUT, 52, 90, 0, 0.4, 64, 64.6, 0x1a1920); bx(OUT, 52, 90, 4.9, GH, 64, 64.6, 0x1a1920); for (let x = 52; x <= 90.01; x += 4.75) bx(OUT, x - 0.12, x + 0.12, 0, 4.9, 64, 64.6, 0x1a1920); bx(GLOW, 52, 90, 0.38, 0.45, 64.6, 64.65, 0x5a4aff); }
  // 入口(青く光る枠のドア)
  bx(GLOW, 40.4, 40.8, 0, 4.0, 64.1, 64.7, 0xbfe4ff); bx(GLOW, 47.2, 47.6, 0, 4.0, 64.1, 64.7, 0xbfe4ff); bx(GLOW, 40.4, 47.6, 3.8, 4.1, 64.1, 64.7, 0xbfe4ff);
  bx(IN, 40.8, 47.2, 4.1, GH, 64, 64.6, 0x1a1920); V(40.5, 47.5, 64, 64.6, GH, 4.1, 'bldg');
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
    doorGap(R(r.x1 - 0.4, r.x1, 54, 64), 'z', 57, 62); wall(R(r.x1 - 0.4, r.x1, 44, 54));
    doorGap(R(r.x0, r.x1, r.z0, r.z0 + 0.4), 'x', 28, 32);
    doorGap(R(r.x0, r.x0 + 0.4, r.z0, 52), 'z', 44, 48); doorGap(R(r.x0, r.x0 + 0.4, 52, r.z1), 'z', 56, 60);
    sign(1, r.x1 + 0.03, 3.4, 59.5, 1, 0, 3);
    const lockRow = (x, z0, z1) => { solid(R(x - 0.6, x + 0.6, z0, z1), 0, 2.4, 0x3a2a5a, 'locker'); for (let z = z0 + 0.5; z < z1; z += 1) for (const s of [1, -1]) quad('gLock', x + s * 0.61, 1.2, z, s, 0, 0.95, 2.3, null); bx(GLOW, x - 0.62, x + 0.62, 2.4, 2.48, z0, z1, NEONP); };
    lockRow(26.6, 43, 52); lockRow(26.6, 54, 62); lockRow(33, 43, 52); lockRow(33, 54, 62);
    for (const [x, z0, z1] of [[29.8, 44, 51], [29.8, 55, 61]]) solid(R(x - 0.45, x + 0.45, z0, z1), 0, 0.5, 0x8a6a4a, 'bench', OUT);
    for (const z of [42, 63]) { quad('gMirror', 36, 1.8, z === 42 ? 40.42 : 63.98, 0, z === 42 ? 1 : -1, 2.4, 2.6, null); }
    artx(41, 56, r.x1 - 0.42, -1, 3.0, 6.8); }
  // パウダールーム(鏡のカウンター)
  { const r = ROOMS.powder;
    wall(R(r.x1 - 0.4, r.x1, r.z0, r.z1)); doorGap(R(r.x0, r.x0 + 0.4, r.z0, r.z1), 'z', 30, 35);
    solid(R(r.x1 - 1.4, r.x1 - 0.4, 26, 38), 0, 0.9, 0x1a1820, 'counter'); bx(GLOW, r.x1 - 1.45, r.x1 - 0.4, 0.9, 0.96, 26, 38, 0xffffff);
    for (let z = 27; z < 38; z += 2.5) { quad('gMirror', r.x1 - 0.42, 2.2, z + 0.5, -1, 0, 2.0, 2.4, null); bx(GLOW, r.x1 - 0.5, r.x1 - 0.42, 0.95, 3.5, z + 1.6, z + 1.7, 0xfff2d8); cyl(OUT, 0.25, 0.25, 0.6, r.x1 - 2.2, 0.3, z + 0.5, 0x3a3842, 8); }
    sign(7, r.x0 + 8, 4.2, r.z1 - 0.43, 0, -1, 4); }
  // サウナ(ガラス張り。奥の板壁の一部は通り抜けられる=隠し部屋への入口)
  { const r = ROOMS.sauna;
    for (const [a, b] of [[r.x0, 27], [29.6, r.x1]]) bx(GL, a, b, 0, 3.2, r.z1 - 0.3, r.z1 - 0.1, 0xffc890); bx(IN, r.x0, r.x1, 3.2, GH, r.z1 - 0.4, r.z1, WALL);
    // 入口(ガラスのドアの所だけ通れる)
    V(r.x0, 27, r.z1 - 0.4, r.z1, GH, 0, 'glass'); V(29.6, r.x1, r.z1 - 0.4, r.z1, GH, 0, 'glass'); V(27, 29.6, r.z1 - 0.4, r.z1, GH, 3.2, 'bldg');
    G_DOORS.push([28.3, r.z1 - 0.2, 'z']);
    wall(R(r.x0, r.x0 + 0.4, r.z0, r.z1)); wall(R(r.x1 - 0.4, r.x1, r.z0, r.z1));
    wall(R(r.x0, 26, r.z0 - 0.4, r.z0)); wall(R(28.8, r.x1, r.z0 - 0.4, r.z0));
    bx(IN, 26, 28.8, 0, GH, r.z0 - 0.3, r.z0 - 0.1, 0x8a5a2a); // 隠し扉(見た目だけの板壁)
    G_DOORS.push([27.4, r.z0 - 0.2, 'z']);
    for (const [z0, z1, h] of [[r.z0, r.z0 + 2.2, 0.9], [r.z0 + 2.2, r.z0 + 4.4, 0.45]]) { solid(R(r.x0 + 0.4, r.x1 - 0.4, z0, z1), 0, h, 0xa87448, 'bench', OUT, false); }
    solid(R(r.x1 - 3.4, r.x1 - 0.4, 20, 23.4), 0, 1.0, 0x3a3a42, 'heater', OUT); for (let k = 0; k < 8; k++) bx(GLOW, r.x1 - 3.2 + (k % 4) * 0.7, r.x1 - 2.8 + (k % 4) * 0.7, 1.0, 1.25, 20.3 + Math.floor(k / 4) * 1.4, 20.8 + Math.floor(k / 4) * 1.4, 0xff6a3a);
    quad('gWood', 30, 3.5, r.z0 + 0.02, 0, 1, 16, 7, [0, 0, 8, 1]);
    bx(GLOW, r.x0 + 0.5, r.x1 - 0.5, 0.2, 0.3, r.z0 + 4.45, r.z0 + 4.55, 0xffa23a);
    sign(5, 30, 4.0, r.z1 + 0.02, 0, 1, 3.4); }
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
    sign(6, 22.38, 4.2, 32.5, 1, 0, 3.4); quad('gTile', 0.02, 4.5, 24, 1, 0, 32, 6, [0, 0, 10, 2]); }
  // タンニングルーム(日焼けマシン)
  { const r = ROOMS.tanning;
    for (const x of [7, 14]) wall(R(x - 0.15, x + 0.15, r.z0 + 0.4, r.z0 + 7), WALL, 3.2);
    for (const x of [3.5, 10.5, 17.6]) { solid(R(x - 1.2, x + 1.2, 41.2, 46.6), 0, 0.95, 0x2a2a34, 'tanbed', OUT); bx(GLOW, x - 1.1, x + 1.1, 0.95, 1.05, 41.3, 46.5, 0x5aa8ff); bx(GL, x - 1.15, x + 1.15, 1.05, 1.6, 41.3, 46.5, 0x9ad8ff); }
    sign(4, 22.38, 3.6, 46, 1, 0, 3); bx(GLOW, 0.5, 21.5, GH - 0.3, GH - 0.2, 44, 44.2, 0x5aa8ff); }
  // シャワールーム
  { const r = ROOMS.shower;
    wall(R(r.x0, r.x1, r.z0, r.z0 + 0.4)); doorGap(R(r.x0, r.x0 + 0.4, r.z0 + 0.4, r.z1), 'z', 56, 59.5);
    for (let x = 12.4; x < 21.5; x += 2.4) { wall(R(x - 0.06, x + 0.06, 60.2, 64), 0xd8dce4, 2.4); bx(GL, x + 0.1, x + 2.2, 0.1, 2.2, 60.1, 60.2, 0xcfe8ff); bx(OUT, x + 1.0, x + 1.4, 2.2, 2.4, 62.8, 63.4, 0xb8bcc4); }
    sign(2, 22.38, 3.4, 58, 1, 0, 3); }
  // トイレ
  { const r = ROOMS.toilet;
    for (let z = 52.4; z < 63; z += 2.4) { wall(R(r.x0, 4, z - 0.06, z + 0.06), 0xd8d0e8, 2.2); solid(R(r.x0 + 0.2, r.x0 + 1.0, z + 0.8, z + 1.6), 0, 0.45, 0xf4f4f4, 'toilet', OUT, false); }
    for (const z of [55, 57, 59]) solid(R(r.x1 - 0.6, r.x1, z - 0.3, z + 0.3), 0, 1.3, 0xf4f4f4, 'toilet', OUT, false);
    solid(R(5.5, 9.5, 63, 63.8), 0, 0.9, 0x1a1820, 'counter', OUT, false); quad('gMirror', 7.5, 1.9, 63.98, 0, -1, 3.6, 1.4, null);
    sign(3, 12.42, 3.4, 57.7, 1, 0, 2.6); }
  // 倉庫(スタッフ専用)
  { const r = ROOMS.store;
    doorGap(R(r.x0, r.x1, r.z1, r.z1 + 0.4), 'x', 80, 82.6); wall(R(r.x0, r.x0 + 0.4, r.z0, r.z1));
    sign(8, 81.3, 3.4, r.z1 + 0.42, 0, 1, 3.2);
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
  // ランニングマシン(窓の方を向く)
  const treadmill = (x, z) => {
    MACH(R(x - 0.45, x + 0.45, z - 1.0, z + 1.0), 1.4);
    bx(OUT, x - 0.45, x + 0.45, 0, 0.22, z - 1.0, z + 1.0, 0x1a1a20); bx(IN, x - 0.36, x + 0.36, 0.22, 0.25, z - 0.9, z + 0.8, 0x2a2a30);
    for (const s of [-1, 1]) bx(OUT, x + s * 0.4 - 0.04, x + s * 0.4 + 0.04, 0.2, 1.3, z + 0.8, z + 0.9, 0x2a2a30);
    bx(OUT, x - 0.45, x + 0.45, 1.25, 1.55, z + 0.75, z + 0.95, 0x1a1a20); quad('gScreen', x, 1.42, z + 0.74, 0, -1, 0.6, 0.28, null);
  };
  const bike = (x, z) => { MACH(R(x - 0.35, x + 0.35, z - 0.7, z + 0.7), 1.2); bx(OUT, x - 0.3, x + 0.3, 0, 0.15, z - 0.7, z + 0.7, 0x1a1a20); bx(OUT, x - 0.06, x + 0.06, 0.15, 0.85, z - 0.3, z - 0.2, 0x3a3842); bx(OUT, x - 0.2, x + 0.2, 0.85, 0.95, z - 0.45, z - 0.05, 0x7a3fd8); bx(OUT, x - 0.06, x + 0.06, 0.15, 1.1, z + 0.45, z + 0.55, 0x3a3842); bx(OUT, x - 0.3, x + 0.3, 1.1, 1.18, z + 0.4, z + 0.6, 0x1a1a20); };
  for (let x = 54.5; x < 89; x += 2.25) treadmill(x, 60.6);
  for (let x = 54.5; x < 89; x += 2.0) bike(x, 55.4);
  // マシンエリア:いろいろなマシンを列に並べる(重りの柱とシート)
  const machine = (x, z, face, k) => {
    const d = 1.2, w = 0.85;
    MACH(R(x - w, x + w, z - d, z + d), 2.2);
    bx(OUT, x - w, x + w, 0, 0.12, z - d, z + d, 0x1a1a20);
    const sz = z - face * (d - 0.25); bx(OUT, x - 0.5, x + 0.5, 0.12, 2.2, sz - 0.12, sz + 0.12, 0x2a2a30); for (let y = 0.3; y < 1.4; y += 0.12) bx(OUT, x - 0.35, x + 0.35, y, y + 0.09, sz - 0.18, sz + 0.18, 0x6a6a74);
    for (const s of [-1, 1]) bx(OUT, x + s * 0.65 - 0.06, x + s * 0.65 + 0.06, 0.12, 2.2, sz - 0.06, sz + 0.06, 0x3a3842);
    bx(OUT, x - 0.75, x + 0.75, 2.1, 2.2, sz - 0.08, sz + 0.08, 0x3a3842);
    const st = z + face * 0.3; bx(OUT, x - 0.35, x + 0.35, 0.12, 0.55, st - 0.3, st + 0.3, 0x3a3842); bx(OUT, x - 0.4, x + 0.4, 0.55, 0.68, st - 0.4, st + 0.4, [0x7a3fd8, 0x5a2ab8, 0x2a2a34][k % 3]);
    if (k % 2) bx(OUT, x - 0.4, x + 0.4, 0.68, 1.5, st - face * 0.4 - 0.08, st - face * 0.4 + 0.08, 0x7a3fd8); else for (const s of [-1, 1]) bx(OUT, x + s * 0.55 - 0.05, x + s * 0.55 + 0.05, 0.6, 1.3, st + face * 0.3 - 0.05, st + face * 0.3 + 0.05, 0xb8bcc4);
    bx(GLOW, x - 0.2, x + 0.2, 2.2, 2.24, sz - 0.1, sz + 0.1, NEONP);
  };
  let mk = 0;
  for (const [z, face] of [[22, 1], [28.4, -1], [34.8, 1], [41.2, -1]]) for (let x = 41; x < 88; x += 3.0) { if (x > 61 && x < 66) continue; machine(x, z, face, mk++); }
  // ケーブルマシン(大きい)
  for (const z of [25.2, 38]) { MACH(R(86.4, 89.6, z - 1.2, z + 1.2), 2.6); for (const s of [-1, 1]) bx(OUT, 86.5, 89.5, 0, 2.6, z + s * 1.1 - 0.1, z + s * 1.1 + 0.1, 0x2a2a30); bx(OUT, 86.5, 89.5, 2.5, 2.6, z - 1.2, z + 1.2, 0x2a2a30); bx(GLOW, 86.5, 89.5, 2.6, 2.64, z - 0.2, z + 0.2, NEONP); }
  // ストレッチエリア(マット)
  floorQuad('gStripe', 66, 44.2, 86, 47.2, 0.04, null, 0x3a2a5a); for (let k = 0; k < 6; k++) cyl(OUT, 0.15, 0.15, 0.9, 68 + k * 3.2, 0.15, 45.7, 0x7a3fd8, 8);
  // フリーウェイト:ダンベルラックとベンチ(西)、パワーラックとプレート(東)
  const dbRack = (x0, x1, z) => { MACH(R(x0, x1, z - 0.5, z + 0.5), 1.1, 'rack'); bx(OUT, x0, x1, 0, 0.12, z - 0.5, z + 0.5, 0x1a1a20); for (const y of [0.5, 0.95]) { bx(OUT, x0, x1, y - 0.06, y, z - 0.45, z + 0.45, 0x2a2a30); for (let x = x0 + 0.3; x < x1 - 0.2; x += 0.45) { cyl(OUT, 0.11 + ((x * 7) % 3) * 0.02, 0.11 + ((x * 7) % 3) * 0.02, 0.55, x, y + 0.12, z, 0x1a1a20, 8); } } };
  dbRack(40, 50, 1.2); dbRack(51, 61, 1.2); dbRack(40, 50, 13.2); dbRack(51, 61, 13.2);
  const bench = (x, z) => { MACH(R(x - 0.3, x + 0.3, z - 0.7, z + 0.7), 0.55, 'bench'); bx(OUT, x - 0.08, x + 0.08, 0, 0.42, z - 0.5, z + 0.5, 0x3a3842); bx(OUT, x - 0.3, x + 0.3, 0.42, 0.55, z - 0.7, z + 0.7, 0x5a2ab8); };
  for (let x = 42; x < 61; x += 3.6) { bench(x, 5.6); bench(x, 9.4); }
  const pRack = (x, z) => {
    for (const [dx, dz] of [[-1.0, -0.75], [1.0, -0.75], [-1.0, 0.75], [1.0, 0.75]]) { V(x + dx - 0.07, x + dx + 0.07, z + dz - 0.07, z + dz + 0.07, 2.5, 0, 'rack'); bx(OUT, x + dx - 0.07, x + dx + 0.07, 0, 2.5, z + dz - 0.07, z + dz + 0.07, 0x2a2a30); }
    G_RADAR.solid.push(gAbs(R(x - 1.07, x + 1.07, z - 0.82, z + 0.82)));
    for (const dz of [-0.75, 0.75]) bx(OUT, x - 1.07, x + 1.07, 2.42, 2.5, z + dz - 0.06, z + dz + 0.06, 0x2a2a30); for (const dx of [-1.0, 1.0]) bx(OUT, x + dx - 0.06, x + dx + 0.06, 2.42, 2.5, z - 0.8, z + 0.8, 0x2a2a30);
    bx(OUT, x - 1.4, x + 1.4, 1.38, 1.42, z - 0.78, z - 0.72, 0xc8ccd4); for (const s of [-1, 1]) cyl(OUT, 0.45, 0.45, 0.12, x + s * 1.25, 1.4, z - 0.75, 0x1a1a20, 14);
    floorQuad('gWood', x - 1.6, z - 1.4, x + 1.6, z + 1.6, 0.04, [0, 0, 2, 2]);
  };
  for (const x of [65, 70, 75]) pRack(x, 6);
  for (const [x, z] of [[64.5, 14.6], [70, 14.6]]) { V(x - 0.5, x + 0.5, z - 0.5, z + 0.5, 1.2, 0, 'rack'); G_RADAR.solid.push(gAbs(R(x - 0.5, x + 0.5, z - 0.5, z + 0.5))); bx(OUT, x - 0.05, x + 0.05, 0, 1.2, z - 0.05, z + 0.05, 0x2a2a30); for (let k = 0; k < 4; k++) cyl(OUT, 0.45 - k * 0.06, 0.45 - k * 0.06, 0.08, x + (k % 2 ? 0.2 : -0.2), 0.5 + k * 0.15, z, 0x1a1a20, 12); }
  // スミスマシン
  { const x = 75.5, z = 14.6; for (const dx of [-1.1, 1.1]) { V(x + dx - 0.1, x + dx + 0.1, z - 0.6, z + 0.6, 2.5, 0, 'rack'); bx(OUT, x + dx - 0.1, x + dx + 0.1, 0, 2.5, z - 0.6, z + 0.6, 0x2a2a30); } bx(OUT, x - 1.2, x + 1.2, 2.4, 2.5, z - 0.6, z + 0.6, 0x2a2a30); bx(OUT, x - 1.3, x + 1.3, 1.2, 1.25, z - 0.05, z + 0.05, 0xc8ccd4); }
  // フリーウェイトは暗め:天井に紫の光
  bx(GLOW, 40, 76, GH - 0.06, GH - 0.03, 0.4, 0.6, PUR);
  // 混雑タイムの利用者(イベントの時だけ現れて通路をふさぐ)
  {
    const pos = [[44, 25.2], [50, 25.2], [56, 31.6], [70, 31.6], [76, 38], [82, 38], [63.5, 26], [63.5, 40], [56, 49], [60, 51.5], [72, 51.5], [84, 51.5], [46, 7.5], [53, 7.5], [62, 10], [72, 10], [80, 15.5], [30, 53], [44, 58], [24, 58]];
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
  flushQuads('gMirror', new THREE.MeshBasicMaterial({ map: MIRROR_T }));
  flushQuads('gScreen', new THREE.MeshBasicMaterial({ map: SCREEN_T }));
  flushQuads('gFuji', new THREE.MeshBasicMaterial({ map: FUJI_T }));
  flushQuads('gProt', new THREE.MeshBasicMaterial({ map: PROT_T }));
  flushQuads('gLock', new THREE.MeshBasicMaterial({ map: canvasTex(64, 128, (g) => { g.fillStyle = '#3a2a5a'; g.fillRect(0, 0, 64, 128); g.strokeStyle = '#1a1028'; g.lineWidth = 3; g.strokeRect(3, 3, 58, 58); g.strokeRect(3, 66, 58, 58); g.fillStyle = '#c8ccd4'; g.fillRect(48, 28, 6, 10); g.fillRect(48, 92, 6, 10); }) }));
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
