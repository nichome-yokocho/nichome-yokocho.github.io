
// =====================================================================
//  歌舞伎町タワーステージ(x+4800 に作る)。北 = -Z、東(+X)にシネシティ広場
//  1F:屋外貫通通路・クレーンゲームの迷路・ホテルエントランス
//  2F:ガチャガチャの迷路「nanco TOKYO」・フードホール「新宿カブ吉hall」(KABUKI CAFE)
//  3F:ゲームセンター(BIG CRANE)  4F:ホテル受付・展示室  5F:Y PLACE と屋外テラスのプール
//  6F・7F:映画館 KABU CINEMAS(大きなスクリーンと段々の座席)
//  西にエスカレーター(1→7F)、真ん中にエレベーター2基、北東と南東の端に階段。3〜5F は吹き抜け
// =====================================================================
const KX = 4800, FH = 6.5, KFL = 7, KTOP = KFL * FH;
const KL = (j) => j * FH;
const K_B = { x0: 0, x1: 64, z0: 0, z1: 80 };
const K_ATR = { x0: 30, x1: 50, z0: 30, z1: 50 };
const K_CORE = { x0: 17, x1: 33, z0: 58, z1: 70 };
const K_SHAFTS = [{ x0: 18.5, x1: 21.5, z0: 58, z1: 61 }, { x0: 23.5, x1: 26.5, z0: 58, z1: 61 }];
const K_TERR = { x0: 64, x1: 72, z0: 14, z1: 66 }; // 5F の屋外テラス
const K_STAGEZ = { x0: 66, x1: 80, z0: 44, z1: 60 }; // 広場の屋外ステージ
const K_PLZ = { x0: 65, x1: 112, z0: -6, z1: 86 };
const K_GACHA = { x0: 2, z0: 1, cell: 3, C: 15, R: 9 };
const K_CRANE = { x0: 17, z0: 30, cell: 4, C: 11, R: 12 };
const K_RADAR = { floors: [...Array(KFL)].map(() => []), stairs: [...Array(KFL)].map(() => []), plaza: [] };
const K_THN = [], K_FLIGHTS = [], K_HOLES = [...Array(KFL + 1)].map(() => []), K_ELEVS = [], K_ESC_MESHES = [], K_ANIM = [];
const K_DIM = { mats: [], th: [], screens: [], crowd: null, spots: [] };
const kAbs = (r) => ({ ...r, x0: r.x0 + KX, x1: r.x1 + KX });
// 階段とエスカレーター(西:はさみ状に1F→7F、北東・南東:端の階段)
for (let f = 0; f < KFL - 1; f++) {
  const y0 = KL(f), y1 = KL(f + 1), ev = f % 2 === 0;
  if (ev) {
    K_FLIGHTS.push({ kind: 'stair', x0: 1.5, x1: 5.1, zb: 36, zt: 56, y0, y1, railL: true }, { kind: 'mrail', x0: 5.1, x1: 5.3, zb: 36, zt: 56, y0, y1 }, { kind: 'esc', x0: 5.3, x1: 7.1, zb: 36, zt: 56, y0, y1, railR: true });
    K_HOLES[f + 1].push({ x0: 1.3, x1: 7.3, z0: 48, z1: 56, open: 'z1' });
  } else {
    K_FLIGHTS.push({ kind: 'stair', x0: 8.5, x1: 12.1, zb: 56, zt: 36, y0, y1, railL: true }, { kind: 'mrail', x0: 12.1, x1: 12.3, zb: 56, zt: 36, y0, y1 }, { kind: 'esc', x0: 12.3, x1: 14.1, zb: 56, zt: 36, y0, y1, railR: true });
    K_HOLES[f + 1].push({ x0: 8.3, x1: 14.3, z0: 36, z1: 44, open: 'z0' });
  }
  for (const dz of [0, 60]) {
    if (ev) { K_FLIGHTS.push({ kind: 'stair', x0: 53.8, x1: 57.4, zb: 4 + dz, zt: 14 + dz, y0, y1, railL: true }); K_HOLES[f + 1].push({ x0: 53.6, x1: 57.45, z0: 9 + dz, z1: 14 + dz, open: 'z1' }); }
    else { K_FLIGHTS.push({ kind: 'stair', x0: 57.8, x1: 61.4, zb: 14 + dz, zt: 4 + dz, y0, y1, railR: true }); K_HOLES[f + 1].push({ x0: 57.75, x1: 61.6, z0: 4 + dz, z1: 9 + dz, open: 'z0' }); }
  }
}
for (let j = 1; j < KFL; j++) { K_HOLES[j].push(...K_SHAFTS.map((s) => ({ ...s, shaft: true }))); if (j >= 2 && j <= 4) K_HOLES[j].push({ ...K_ATR, atr: true }); }
const kRamp = (S, z) => S.y0 + (S.y1 - S.y0) * clamp((z - S.zb) / (S.zt - S.zb), 0, 1);
const kFloorOf = (y) => clamp(Math.round((y || 0) / FH), 0, KFL - 1);
const kNearStage = (p) => p.x - KX > 60 && p.x - KX < 96 && p.z > 34 && p.z < 70 && (p.y || 0) < 3;
// 迷路(壁=機械の列)。決まった種から作るので、ホストとゲストで同じになる
function kMaze(C, R, seed, blocked, braid) {
  let s = seed >>> 0; const rnd = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const ok = (c, r) => c >= 0 && r >= 0 && c < C && r < R && !blocked(c, r);
  const open = new Set(), key = (a, b, c, d) => (a < c || (a === c && b < d) ? `${a},${b},${c},${d}` : `${c},${d},${a},${b}`);
  const seen = new Set();
  for (let c0 = 0; c0 < C; c0++) for (let r0 = 0; r0 < R; r0++) {
    if (!ok(c0, r0) || seen.has(c0 + ',' + r0)) continue;
    const st = [[c0, r0]]; seen.add(c0 + ',' + r0);
    while (st.length) {
      const [c, r] = st[st.length - 1];
      const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dc, dr]) => [c + dc, r + dr]).filter(([a, b]) => ok(a, b) && !seen.has(a + ',' + b));
      if (!nb.length) { st.pop(); continue; }
      const [a, b] = nb[(rnd() * nb.length) | 0]; open.add(key(c, r, a, b)); seen.add(a + ',' + b); st.push([a, b]);
    }
  }
  const walls = [];
  for (let c = 0; c < C; c++) for (let r = 0; r < R; r++) for (const [dc, dr] of [[1, 0], [0, 1]]) {
    const a = c + dc, b = r + dr; if (!ok(c, r) || !ok(a, b)) continue;
    if (open.has(key(c, r, a, b)) || rnd() < braid) continue;
    walls.push({ c, r, vert: dc === 1 });
  }
  return walls;
}

beginStage('kabuki', KX);
{
  const V = (x0, x1, z0, z1, top, y0 = 0, tag = 'bldg') => addVol(x0 + KX, x1 + KX, z0, z1, typeof top === 'function' ? (x, z) => top(x - KX, z) : top, y0, tag);
  const IN = 'kIn', OUT = 'kOut', GLOW = 'kGlow', GL = 'kGlass', TH = 'kTh';
  const bx = (key, x0, x1, y0, y1, z0, z1, col) => box(key, x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, col);
  const R = (x0, x1, z0, z1) => ({ x0, x1, z0, z1 });
  const solid = (r, y0, y1, col, tag = 'bldg', key = IN) => { V(r.x0, r.x1, r.z0, r.z1, y1, y0, tag); bx(key, r.x0, r.x1, y0, y1, r.z0, r.z1, col); const j = kFloorOf(y0); if (y1 - y0 > 0.7 && y0 - KL(j) < 1.5 && y1 > y0 + 0.7) K_RADAR.floors[j].push(kAbs(r)); };
  const repT = (t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  const DARK = 0x16141e, DARK2 = 0x221e2e;

  // ---------------- 絵 ----------------
  const FLOOR_T = repT(canvasTex(256, 256, (g) => {
    g.fillStyle = '#1a1822'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? '#201d2a' : '#17151f'; g.fillRect(i * 64 + 1, j * 64 + 1, 62, 62); }
    for (let k = 0; k < 30; k++) { g.fillStyle = `rgba(${k % 2 ? '255,80,200' : '80,220,255'},.06)`; g.fillRect(srand() * 256, srand() * 256, 30, 3); }
  }));
  const CARPET_T = repT(canvasTex(128, 128, (g) => { g.fillStyle = '#141838'; g.fillRect(0, 0, 128, 128); for (let k = 0; k < 300; k++) { g.fillStyle = k % 3 ? 'rgba(40,60,140,.5)' : 'rgba(10,10,30,.6)'; g.fillRect(srand() * 128, srand() * 128, 2, 2); } }));
  const RED_T = repT(canvasTex(128, 128, (g) => { g.fillStyle = '#2a0c14'; g.fillRect(0, 0, 128, 128); for (let k = 0; k < 300; k++) { g.fillStyle = k % 3 ? 'rgba(90,20,40,.5)' : 'rgba(10,0,6,.6)'; g.fillRect(srand() * 128, srand() * 128, 2, 2); } }));
  const ASPH_T = repT(canvasTex(128, 128, (g) => { noiseFill(g, 0, 0, 128, 128, '#2a2a30', 30, 600); }));
  const TILE_T = repT(canvasTex(256, 256, (g) => { g.fillStyle = '#5a5662'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#4a4652'; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2) g.fillRect(i * 32, j * 32, 32, 32); g.fillStyle = '#3a3640'; for (let k = 0; k <= 8; k++) { g.fillRect(k * 32 - 1, 0, 2, 256); g.fillRect(0, k * 32 - 1, 256, 2); } }));
  const WOOD_T = repT(canvasTex(256, 64, (g) => { g.fillStyle = '#7a5a3a'; g.fillRect(0, 0, 256, 64); for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#6a4a2a' : '#866646'; g.fillRect(i * 16, 0, 14, 64); } }));
  const CEIL_T = repT(canvasTex(256, 256, (g) => { g.fillStyle = '#0c0b12'; g.fillRect(0, 0, 256, 256); for (const [x, y] of [[64, 64], [192, 64], [64, 192], [192, 192]]) { const gr = g.createRadialGradient(x, y, 1, x, y, 18); gr.addColorStop(0, '#fff8e8'); gr.addColorStop(1, 'rgba(12,11,18,0)'); g.fillStyle = gr; g.fillRect(x - 18, y - 18, 36, 36); } g.fillStyle = '#1c1a26'; g.fillRect(0, 126, 256, 4); g.fillRect(126, 0, 4, 256); }));
  const LEDBAR_T = repT(canvasTex(256, 64, (g) => { g.fillStyle = '#04060c'; g.fillRect(0, 0, 256, 64); for (let i = 0; i < 16; i++) { const h = 20 + ((i * 37) % 44); g.fillStyle = i % 5 === 0 ? '#ff4fd8' : '#26d8ff'; g.fillRect(i * 16 + 4, 64 - h, 7, h); } }));
  const VISION_T = repT(canvasTex(512, 256, (g) => {
    const gr = g.createLinearGradient(0, 0, 512, 256); gr.addColorStop(0, '#ff3fa8'); gr.addColorStop(0.5, '#7a3fff'); gr.addColorStop(1, '#2fd8ff'); g.fillStyle = gr; g.fillRect(0, 0, 512, 256);
    g.textAlign = 'center'; g.textBaseline = 'middle'; glowText(g, '#fff', 18, () => { g.fillStyle = '#fff'; fitText(g, 'KABUKICHO', 256, 96, 460, 80, '"Futura","Avenir Next",Arial,sans-serif', '900'); });
    g.font = `900 44px ${FONT}`; g.fillStyle = '#ffe66a'; g.fillText('呑ませろ！ NIGHT', 256, 186);
  }));
  const GLASS_T = repT(canvasTex(128, 128, (g) => { g.fillStyle = '#16233a'; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = srand() < 0.3 ? '#e8d8a8' : srand() < 0.5 ? '#2a4a6a' : '#1e3450'; g.fillRect(i * 32 + 3, j * 32 + 3, 26, 26); } g.fillStyle = '#8aa4c0'; for (let k = 0; k <= 4; k++) { g.fillRect(k * 32 - 1, 0, 2, 128); g.fillRect(0, k * 32 - 1, 128, 2); } }));
  const TOWER_T = repT(canvasTex(128, 256, (g) => { const gr = g.createLinearGradient(0, 0, 128, 0); gr.addColorStop(0, '#3a6aa8'); gr.addColorStop(1, '#6aa0d8'); g.fillStyle = gr; g.fillRect(0, 0, 128, 256); g.fillStyle = '#d8eaff'; for (let k = 0; k < 8; k++) g.fillRect(k * 16, 0, 2, 256); g.fillStyle = 'rgba(255,255,255,.55)'; for (let j = 0; j < 8; j++) g.fillRect(0, j * 32, 128, 2); for (let k = 0; k < 18; k++) { g.fillStyle = 'rgba(255,240,200,.7)'; g.fillRect(((srand() * 8) | 0) * 16 + 3, ((srand() * 8) | 0) * 32 + 4, 11, 24); } }));
  const SCREEN_T = canvasTex(512, 256, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#ff9a4a'); gr.addColorStop(0.55, '#ff4f7a'); gr.addColorStop(1, '#2a1a4a'); g.fillStyle = gr; g.fillRect(0, 0, 512, 256);
    g.fillStyle = '#ffe8a0'; g.beginPath(); g.arc(256, 150, 46, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#140c24'; for (let k = 0; k < 18; k++) { const x = k * 30 - 10, h = 40 + ((k * 53) % 90); g.fillRect(x, 256 - h, 26, h); }
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `900 34px ${FONT}`; g.fillText('KABUKI NIGHT', 256, 44);
  });
  const GACHA_T = canvasTex(512, 128, (g) => {
    ['#ff4f7a', '#2fb8ff', '#ffd23a', '#7aff6a'].forEach((col, k) => {
      const x = k * 128; g.fillStyle = '#e8e8f0'; g.fillRect(x, 0, 128, 128); g.fillStyle = col; g.fillRect(x + 4, 4, 120, 26); g.fillStyle = '#fff'; g.font = `900 16px ${FONT}`; g.textAlign = 'center'; g.fillText('GACHA', x + 64, 22);
      g.fillStyle = '#cfe8f8'; g.fillRect(x + 12, 36, 104, 56);
      for (let i = 0; i < 12; i++) { g.fillStyle = ['#ff4f7a', '#ffd23a', '#2fb8ff', '#ffffff', '#7aff6a'][(i + k) % 5]; g.beginPath(); g.arc(x + 24 + (i % 6) * 16, 54 + Math.floor(i / 6) * 22, 7, 0, Math.PI * 2); g.fill(); }
      g.fillStyle = '#888'; g.fillRect(x + 44, 100, 40, 12); g.fillStyle = '#333'; g.beginPath(); g.arc(x + 64, 106, 7, 0, Math.PI * 2); g.fill();
    });
  });
  const gachaUV = (k) => [k / 4, 0, (k + 1) / 4, 1];
  const NEONS = [['新宿カブ吉hall', '#ffd23a'], ['KABUKI CAFE', '#ff4fb8'], ['nanco TOKYO', '#ffffff'], ['BIG CRANE', '#26e8ff'], ['クレーンゲーム', '#ff4fd8'], ['ガチャ天国', '#ffd23a'], ['GAME ZONE', '#26e8ff'], ['HOTEL MOVE', '#ffe0a0'],
    ['Y PLACE', '#ffffff'], ['KABU CINEMAS', '#ffd23a'], ['THEATER 1', '#ffffff'], ['THEATER 2', '#ffffff'], ['THEATER 3', '#ffffff'], ['THEATER 4', '#ffffff'], ['THEATER 5', '#ffffff'], ['THEATER 6', '#ffffff'],
    ['焼肉', '#ff5a3a'], ['餃子', '#ffd23a'], ['ラーメン', '#ff4f7a'], ['たこ焼き', '#ffa23a'], ['もつ焼', '#ff5a3a'], ['中華', '#ff3a3a'], ['LIVE STAGE', '#ff4fd8'], ['歌舞伎町タワー', '#ffffff'],
    ['ELEVATOR', '#9ad8ff'], ['STAIRS 階段', '#7aff9a'], ['EXIT', '#7aff9a'], ['PRIZE', '#ffd23a'], ['POOL', '#26e8ff'], ['LOUNGE', '#ffe0a0'], ['1F', '#ffffff'], ['2F', '#ffffff'], ['3F', '#ffffff'], ['4F', '#ffffff'],
    ['5F', '#ffffff'], ['6F', '#ffffff'], ['7F', '#ffffff'], ['飲み放題', '#ff4fb8'], ['カラオケ', '#26e8ff'], ['ネオン横丁', '#ff4fd8'], ['FIRST STAGE', '#ffd23a'], ['ホテル受付 RECEPTION', '#ffe0a0']];
  const NN = NEONS.length;
  const NEON_T = canvasTex(512, 80 * NN, (g) => {
    NEONS.forEach(([t, col], k) => {
      const y = k * 80; g.clearRect(0, y, 512, 80); g.textAlign = 'center'; g.textBaseline = 'middle';
      glowText(g, col, 16, () => { g.fillStyle = col; fitText(g, t, 256, y + 42, 480, 56, FONT, '900'); });
    });
  });
  const neonUV = (k) => [0, 1 - (k + 1) / NN + 0.001, 1, 1 - k / NN - 0.001];
  const neon = (k, x, y, z, nx, nz, w) => quad('kNeon', x, y, z, nx, nz, w, w / 6.4, neonUV(k));
  const ESC_T = repT(canvasTex(64, 64, (g) => { g.fillStyle = '#3a3e48'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#6a6e78'; for (let i = 0; i < 8; i++) g.fillRect(i * 8, 0, 3, 64); g.fillStyle = '#26e8ff'; g.fillRect(0, 0, 64, 4); }));

  // ---------------- 地面・広場・まわり ----------------
  floorQuad('kAsph', -200, -150, 300, 250, -0.01, [-40, -30, 60, 50]);
  floorQuad('kTile', K_PLZ.x0, K_PLZ.z0, K_PLZ.x1, K_PLZ.z1, 0.02, [K_PLZ.x0 / 6, K_PLZ.z0 / 6, K_PLZ.x1 / 6, K_PLZ.z1 / 6]);
  for (const r of [R(112, 160, -60, 140), R(40, 112, -60, -6), R(64, 112, 86, 140), R(-60, -1, -60, 140), R(-1, 64, -60, -1), R(-1, 64, 81, 140)]) { V(r.x0, r.x1, r.z0, r.z1, 120, 0, 'bldg'); K_RADAR.plaza.push(kAbs(r)); }
  for (let z = -6; z < 86; z += 15) addBuildingBox(spick(FACADES.slice(0, 6)), 112, 126, z, z + 14, srnd(14, 30));
  for (let x = 66; x < 110; x += 15) { addBuildingBox(spick(FACADES.slice(0, 6)), x, x + 14, -20, -6, srnd(16, 30)); addBuildingBox(spick(FACADES.slice(0, 6)), x, x + 14, 86, 100, srnd(16, 30)); }
  addBuildingBox(FACADES[3], 40, 64, -40, -1, 46);
  for (const F of FACADES) if (F.geos.length) { scene.add(new THREE.Mesh(mergeGeometries(F.geos, false), F.mat)); F.geos = []; }
  [[37, 112.05, 8, 20, -1, 0], [38, 112.05, 10, 50, -1, 0], [39, 112.05, 12, 76, -1, 0], [38, 80, 9, -5.95, 0, 1], [37, 100, 11, -5.95, 0, 1], [39, 86, 8, 85.95, 0, -1]].forEach(([k, x, y, z, nx, nz]) => neon(k, x, y, z, nx, nz, 10));
  // 屋外ステージ(LIVE STAGE)
  {
    const S = K_STAGEZ;
    solid(R(S.x0, S.x1, S.z0, S.z1), 0, 1.2, 0x2a2232, 'stage');
    solid(R(S.x1, S.x1 + 2, S.z0 + 2, S.z1 - 2), 0, 0.6, 0x3a3242, 'stage');
    floorQuad('kNeonFloor', S.x0, S.z0, S.x1, S.z1, 1.22, null, 0xff4fd8);
    for (const [x, z] of [[S.x0 + 0.5, S.z0 + 0.5], [S.x0 + 0.5, S.z1 - 0.5], [S.x1 - 0.5, S.z0 + 0.5], [S.x1 - 0.5, S.z1 - 0.5]]) { V(x - 0.3, x + 0.3, z - 0.3, z + 0.3, 9, 1.2, 'pole'); bx(OUT, x - 0.25, x + 0.25, 1.2, 9, z - 0.25, z + 0.25, 0x3a3e48); }
    bx(OUT, S.x0, S.x1, 8.8, 9.2, S.z0 + 0.25, S.z0 + 0.75, 0x3a3e48); bx(OUT, S.x0, S.x1, 8.8, 9.2, S.z1 - 0.75, S.z1 - 0.25, 0x3a3e48); bx(OUT, S.x0 + 0.25, S.x0 + 0.75, 8.8, 9.2, S.z0, S.z1, 0x3a3e48);
    neon(22, S.x0 + 0.8, 7.6, (S.z0 + S.z1) / 2, 1, 0, 12);
    for (let k = 0; k < 6; k++) bx(GLOW, S.x0 + 1, S.x1 - 1, 8.6, 8.8, S.z0 + 1.5 + k * 2.4, S.z0 + 1.9 + k * 2.4, [0xff4fd8, 0x26e8ff, 0xffd23a][k % 3]);
  }
  // 広場の東の段々(座れる)・木・ベンチ
  for (let i = 0; i < 3; i++) solid(R(98 + i * 4, 112, 4, 80), 0, 0.5 * (i + 1), 0x6a6670, 'step', OUT);
  for (const [x, z] of [[72, 4], [86, 4], [92, 76], [72, 78], [100, -2]]) { V(x - 0.4, x + 0.4, z - 0.4, z + 0.4, 5, 0, 'pole'); cyl(OUT, 0.22, 0.3, 4.4, x, 2.2, z, 0x5a4030, 6); const t = new THREE.IcosahedronGeometry(2.3, 0); t.translate(x, 5.6, z); bag('kLeaf', colorize(t, 0x3a7a3e)); }
  for (const [x, z] of [[84, 20], [84, 34], [90, 64]]) solid(R(x - 1.6, x + 1.6, z - 0.5, z + 0.5), 0, 0.55, 0x8a5a3a, 'bench', OUT);
  for (const [x, z] of [[70, 10], [94, 10], [70, 70], [94, 40]]) { V(x - 0.15, x + 0.15, z - 0.15, z + 0.15, 6, 0, 'pole'); cyl(OUT, 0.1, 0.14, 6, x, 3, z, 0x5a5e66, 6); bx(GLOW, x - 0.5, x + 0.5, 6.0, 6.3, z - 0.5, z + 0.5, 0xfff2c8); }
  // 遠くの新宿の高層ビル
  {
    const lit = [];
    for (const [x, z, s, h] of [[-120, -100, 30, 140], [-140, 60, 34, 170], [230, -80, 30, 120], [240, 60, 36, 150], [60, -220, 40, 180], [-40, 260, 30, 130], [150, 240, 34, 160], [-200, -10, 40, 200]]) {
      addBuildingBox(spick([FACADES[0], FACADES[1], FACADES[3], FACADES[5]]), x - s / 2, x + s / 2, z - s / 2, z + s / 2, h);
      const g = new THREE.BoxGeometry(2, 3, 2); g.translate(x, h + 1.5, z); lit.push(colorize(g, 0xff3030));
    }
    for (const F of FACADES) if (F.geos.length) { scene.add(new THREE.Mesh(mergeGeometries(F.geos, false), F.mat)); F.geos = []; }
    scene.add(new THREE.Mesh(mergeGeometries(lit.map((g) => (g.index ? g.toNonIndexed() : g)), false), new THREE.MeshBasicMaterial({ vertexColors: true })));
  }

  // ---------------- タワーの外側 ----------------
  const shell = (key, x0, x1, y0, y1, z0, z1, rep, sides = [1, 1, 1, 1, 1]) => {
    const [n, s, w, e, top] = sides;
    if (n) quad(key, (x0 + x1) / 2, (y0 + y1) / 2, z0, 0, -1, x1 - x0, y1 - y0, [x0 / rep, y0 / rep, x1 / rep, y1 / rep]);
    if (s) quad(key, (x0 + x1) / 2, (y0 + y1) / 2, z1, 0, 1, x1 - x0, y1 - y0, [x0 / rep, y0 / rep, x1 / rep, y1 / rep]);
    if (w) quad(key, x0, (y0 + y1) / 2, (z0 + z1) / 2, -1, 0, z1 - z0, y1 - y0, [z0 / rep, y0 / rep, z1 / rep, y1 / rep]);
    if (e) quad(key, x1, (y0 + y1) / 2, (z0 + z1) / 2, 1, 0, z1 - z0, y1 - y0, [z0 / rep, y0 / rep, z1 / rep, y1 / rep]);
    if (top) floorQuad(key, x0, z0, x1, z1, y1, [x0 / rep, z0 / rep, x1 / rep, z1 / rep]);
  };
  shell('kShell', -1.05, 65.05, 0, KTOP + 4, -1.05, 81.05, 8, [1, 1, 1, 0, 1]);
  for (let j = 1; j < KFL; j++) {
    const y0 = KL(j), y1 = KL(j + 1);
    const segs = j === 4 ? [[-1, 24], [30, 50], [56, 81]] : [[-1, 81]];
    for (const [a, b] of segs) quad('kShell', 65.05, (y0 + y1) / 2, (a + b) / 2, 1, 0, b - a, y1 - y0, [a / 8, y0 / 8, b / 8, y1 / 8]);
  }
  quad('kShell', 65.05, KTOP + 2, 40, 1, 0, 82, 4, [0, 0, 10, 0.5]);
  quad('kShell', 65.05, FH / 2, 9, 1, 0, 20, FH, [0, 0, 2.5, 0.8]);
  shell('kTower', 8, 56, KTOP + 4, 205, 12, 70, 16);
  for (const [y, w] of [[KTOP + 30, 1], [120, 1], [205, 1]]) { bx(GLOW, 7.6, 56.4, y - 1.2, y, 11.6, 70.4, 0xe8f4ff); }
  quad('kVision', 65.1, 22, 40, 1, 0, 46, 22, null);
  neon(23, 65.12, 40, 40, 1, 0, 30);
  neon(23, 32, KTOP + 6, -1.1, 0, -1, 30);

  // ---------------- 床・天井(各階) ----------------
  const FL_KEY = ['kFloor', 'kCarpet', 'kFloor', 'kCarpet', 'kWoodF', 'kCarpet', 'kCarpet'];
  for (let j = 0; j < KFL; j++) {
    const y = KL(j), hs = K_HOLES[j];
    const area = j === 0 ? [R(0, 64, 28, 80), R(49, 64, 0, 18)] : [R(0, 64, 0, 80)];
    if (j > 0) for (const r of subRects(R(0, 64, 0, 80), hs)) V(r.x0, r.x1, r.z0, r.z1, y, y - 0.5, 'ceil');
    for (const a of area) for (const r of subRects(a, hs)) floorQuad(FL_KEY[j], r.x0, r.z0, r.x1, r.z1, y + 0.02, [r.x0 / 4, r.z0 / 4, r.x1 / 4, r.z1 / 4]);
    for (const r of subRects(R(0, 64, 0, 80), K_HOLES[j + 1] || [])) floorQuad('kCeil', r.x0, r.z0, r.x1, r.z1, KL(j + 1) - 0.52, [r.x0 / 5, r.z0 / 5, r.x1 / 5, r.z1 / 5]);
    // 天井のネオンライン
    for (let x = 6; x < 64; x += 12) bx(GLOW, x - 0.12, x + 0.12, KL(j + 1) - 0.62, KL(j + 1) - 0.54, 2, 78, j % 2 ? 0xff4fd8 : 0x26e8ff);
  }
  floorQuad('kAsph', 0, 18, 64, 28, 0.02, [0, 3, 10, 5]);
  V(0, 64, 0, 80, KTOP + 0.6, KTOP, 'ceil');
  // 外壁(西・北・南は壁。東は1Fがガラスと入口、5Fはテラスへの出口)
  for (let j = 0; j < KFL; j++) {
    const y0 = KL(j), y1 = KL(j + 1) - 0.5;
    solid(R(-1, 0, -1, 81), y0, y1, DARK); solid(R(-1, 65, -1, 0), y0, y1, DARK); solid(R(-1, 65, 80, 81), y0, y1, DARK);
    if (j === 0) {
      solid(R(64, 65, 0, 18), y0, y1, DARK);
      for (const [a, b] of [[28, 36], [42, 66], [72, 80]]) { V(64, 65, a, b, y1, y0, 'glass'); bx(GL, 64.3, 64.7, y0, y1, a, b, 0x9a4fd8); bx(GLOW, 64.2, 64.8, y0 + 4.4, y0 + 4.6, a, b, 0xff4fd8); K_RADAR.floors[0].push(kAbs(R(64, 65, a, b))); }
      neon(26, 64.9, 4.4, 39, 1, 0, 3); neon(26, 64.9, 4.4, 69, 1, 0, 3);
    } else if (j === 4) {
      for (const [a, b] of [[0, 24], [30, 50], [56, 80]]) solid(R(64, 65, a, b), y0, y1, DARK);
      for (const [a, b] of [[24, 30], [50, 56]]) bx(GLOW, 64, 65, y0 + 3.0, y0 + 3.2, a, b, 0x26e8ff);
    } else solid(R(64, 65, 0, 80), y0, y1, DARK);
    for (let z = 4; z < 78; z += 8) bx(GLOW, 0.02, 0.08, y0 + 0.3, y1 - 0.4, z - 0.06, z + 0.06, (z / 8) % 2 ? 0xff4fd8 : 0x26e8ff);
  }

  // ---------------- エスカレーター・階段 ----------------
  const zr = (S) => [Math.min(S.zb, S.zt), Math.max(S.zb, S.zt)];
  const shear = (key, x0, x1, S, yb, yt, col) => {
    const [z0, z1] = zr(S), g = new THREE.BoxGeometry(x1 - x0, 1, z1 - z0); g.translate((x0 + x1) / 2, 0.5, (z0 + z1) / 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const z = p.getZ(i), r = kRamp(S, z); p.setY(i, p.getY(i) > 0.5 ? r + yt : (typeof yb === 'function' ? yb(z) : r + yb)); }
    g.computeVertexNormals(); bag(key, colorize(g, col));
  };
  const railSide = (x0, x1, S) => {
    const [z0, z1] = zr(S);
    V(x0, x1, z0, z1, (x, z) => kRamp(S, z) + 1.1, S.y0, 'rail');
    shear(IN, x0, x1, S, () => S.y0, 0.15, 0x2a2836);
    shear(GL, x0 + 0.03, x1 - 0.03, S, 0.15, 1.0, 0x8a4fd8);
    shear(GLOW, x0 - 0.02, x1 + 0.02, S, 1.0, 1.06, 0x26e8ff);
  };
  for (const S of K_FLIGHTS) {
    const [z0, z1] = zr(S), d = Math.sign(S.zt - S.zb), L = z1 - z0, H = S.y1 - S.y0;
    const j = kFloorOf(S.y0); K_RADAR.stairs[j].push(kAbs(R(S.x0, S.x1, z0, z1)));
    if (S.kind === 'mrail') { railSide(S.x0, S.x1, S); continue; }
    if (S.kind === 'esc') {
      const v = V(S.x0, S.x1, z0, z1, (x, z) => kRamp(S, z), S.y0, 'esc'); v.push = d * 2.6;
      const g = new THREE.PlaneGeometry(S.x1 - S.x0, Math.hypot(L, H)); g.rotateX(-Math.PI / 2); g.rotateX(d > 0 ? -Math.atan2(H, L) : Math.atan2(H, L));
      g.translate((S.x0 + S.x1) / 2, S.y0 + H / 2 + 0.02, (S.zb + S.zt) / 2);
      const t = ESC_T.clone(); t.needsUpdate = true; t.repeat.set(1, Math.round(L * 0.6));
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: t })); scene.add(m); K_ESC_MESHES.push([m, d]);
    } else {
      const n = Math.round(L / 0.7);
      V(S.x0, S.x1, z0, z1, (x, z) => kRamp(S, z), S.y0, 'stair');
      for (let k = 0; k < n; k++) { const za = S.zb + d * k * L / n, zb2 = za + d * L / n, hh = S.y0 + H * (k + 1) / n; bx(IN, S.x0, S.x1, Math.max(S.y0, hh - 0.9), hh, Math.min(za, zb2), Math.max(za, zb2) + 0.01, k % 2 ? 0x2a2836 : 0x34303f); bx(GLOW, S.x0, S.x1, hh - 0.02, hh + 0.005, d > 0 ? za : zb2 - 0.1, d > 0 ? za + 0.1 : zb2, 0x26e8ff); }
    }
    if (S.railL) railSide(S.x0 - 0.15, S.x0, S);
    if (S.railR) railSide(S.x1, S.x1 + 0.15, S);
  }
  // 上り下りの列の間の仕切り(ガラス)
  for (const r of [R(7.4, 8.2, 36, 56), R(57.45, 57.75, 4, 14), R(57.45, 57.75, 64, 74)]) { V(r.x0, r.x1, r.z0, r.z1, KTOP, 0, 'glass'); bx(GL, r.x0, r.x1, 0, KTOP, r.z0, r.z1, 0x6a3fb8); bx(GLOW, r.x0 - 0.02, r.x1 + 0.02, 0, KTOP, r.z1 - 0.1, r.z1, 0x26e8ff); }
  const holeRails = (h, y) => {
    const rails = [R(h.x0 - 0.15, h.x0, h.z0, h.z1), R(h.x1, h.x1 + 0.15, h.z0, h.z1)];
    if (h.open === 'z1') rails.push(R(h.x0 - 0.15, h.x1 + 0.15, h.z0 - 0.15, h.z0)); else if (h.open === 'z0') rails.push(R(h.x0 - 0.15, h.x1 + 0.15, h.z1, h.z1 + 0.15));
    else rails.push(R(h.x0 - 0.15, h.x1 + 0.15, h.z0 - 0.15, h.z0), R(h.x0 - 0.15, h.x1 + 0.15, h.z1, h.z1 + 0.15));
    for (const r of rails) { V(r.x0, r.x1, r.z0, r.z1, y + 1.15, y, 'rail'); bx(GL, r.x0, r.x1, y, y + 1.05, r.z0, r.z1, 0x8a4fd8); bx(GLOW, r.x0 - 0.02, r.x1 + 0.02, y + 1.05, y + 1.12, r.z0 - 0.02, r.z1 + 0.02, 0xff4fd8); }
  };
  for (let j = 1; j < KFL; j++) for (const h of K_HOLES[j]) if (!h.shaft) holeRails(h, KL(j));
  for (let j = 0; j < KFL; j++) { neon(24, 30, KL(j) + 3.4, 57.9, 0, -1, 5); neon(30 + j, 10, KL(j) + 4.6, 31.5, 0, 1, 3); neon(25, 50.8, KL(j) + 3.2, 9, -1, 0, 4); neon(25, 50.8, KL(j) + 3.2, 69, -1, 0, 4); }

  // ---------------- エレベーター(2基。1F〜7Fを上り下り) ----------------
  for (let j = 0; j < KFL; j++) for (const r of subRects(K_CORE, K_SHAFTS)) solid(r, KL(j), KL(j + 1) - 0.5, DARK2);
  K_SHAFTS.forEach((sh, i) => {
    const e = { ...sh, y: 0, off: i * 22.2, doors: [] };
    V(sh.x0 + 0.05, sh.x1 - 0.05, sh.z0 + 0.05, sh.z1 - 0.05, () => e.y, -1, 'elev');
    const cab = new THREE.Group();
    const cb = new THREE.Mesh(new THREE.BoxGeometry(sh.x1 - sh.x0 - 0.1, 0.3, sh.z1 - sh.z0 - 0.1), new THREE.MeshBasicMaterial({ color: 0x3a3e48 })); cb.position.y = -0.15; cab.add(cb);
    const lt = new THREE.Mesh(new THREE.BoxGeometry(sh.x1 - sh.x0 - 0.1, 0.1, sh.z1 - sh.z0 - 0.1), new THREE.MeshBasicMaterial({ color: 0xff8ad8 })); lt.position.y = 2.7; cab.add(lt);
    cab.position.set((sh.x0 + sh.x1) / 2, 0, (sh.z0 + sh.z1) / 2); scene.add(cab); e.mesh = cab;
    for (let j = 0; j < KFL; j++) {
      const Lv = KL(j);
      V(sh.x0, sh.x1, sh.z0 - 0.2, sh.z0, () => (Math.abs(e.y - Lv) < 0.05 ? Lv : Lv + 2.8), Lv, 'edoor');
      const door = new THREE.Mesh(new THREE.BoxGeometry(sh.x1 - sh.x0, 2.6, 0.08), new THREE.MeshBasicMaterial({ color: 0x5a5e6a })); door.position.set((sh.x0 + sh.x1) / 2, Lv + 1.3, sh.z0 - 0.1); scene.add(door); e.doors.push(door);
      bx(GLOW, sh.x0 - 0.1, sh.x1 + 0.1, Lv + 2.65, Lv + 2.8, sh.z0 - 0.25, sh.z0 - 0.15, 0x9ad8ff);
    }
    K_ELEVS.push(e);
  });

  // ---------------- 機械(クレーンゲーム・ガチャ) ----------------
  const NEON_COLS = [0xff4fd8, 0x26e8ff, 0xffd23a, 0x7aff6a, 0xff6a3a, 0xb84fff];
  const crane = (x, z, y, k) => {
    V(x - 0.9, x + 0.9, z - 0.9, z + 0.9, y + 2.6, y, 'crane'); K_RADAR.floors[kFloorOf(y)].push(kAbs(R(x - 0.9, x + 0.9, z - 0.9, z + 0.9)));
    const c = NEON_COLS[k % NEON_COLS.length];
    bx(IN, x - 0.9, x + 0.9, y, y + 1.0, z - 0.9, z + 0.9, 0x1e1a2a); bx(GLOW, x - 0.92, x + 0.92, y + 0.95, y + 1.05, z - 0.92, z + 0.92, c);
    bx(GL, x - 0.85, x + 0.85, y + 1.05, y + 2.25, z - 0.85, z + 0.85, 0xa8d8ff);
    for (let q = 0; q < 4; q++) bx(GLOW, x - 0.6 + (q % 2) * 0.7, x - 0.2 + (q % 2) * 0.7, y + 1.05, y + 1.4, z - 0.5 + Math.floor(q / 2) * 0.6, z - 0.1 + Math.floor(q / 2) * 0.6, NEON_COLS[(k + q + 1) % NEON_COLS.length]);
    bx(IN, x - 0.9, x + 0.9, y + 2.25, y + 2.6, z - 0.9, z + 0.9, 0x1e1a2a); for (const [a0, a1, b0, b1] of [[-0.92, 0.92, -0.92, -0.86], [-0.92, 0.92, 0.86, 0.92], [-0.92, -0.86, -0.92, 0.92], [0.86, 0.92, -0.92, 0.92]]) bx(GLOW, x + a0, x + a1, y + 2.3, y + 2.55, z + b0, z + b1, c); bx(IN, x - 0.05, x + 0.05, y + 1.7, y + 2.25, z - 0.05, z + 0.05, 0xc8c8d0);
  };
  const gacha = (x, z, y, k, alongX) => { // 背中合わせの2台(厚さ1.0、幅1.45)
    const w = 0.72, d = 0.5; K_RADAR.floors[kFloorOf(y)].push(kAbs(alongX ? R(x - w, x + w, z - d, z + d) : R(x - d, x + d, z - w, z + w)));
    if (alongX) { V(x - w, x + w, z - d, z + d, y + 2.1, y, 'gacha'); bx(IN, x - w, x + w, y, y + 2.1, z - d, z + d, 0xd8d8e0); for (const s of [1, -1]) for (const h of [0.7, 1.6]) quad('kGacha', x, y + h, z + s * (d + 0.01), 0, s, 1.4, 0.88, gachaUV((k + (h > 1 ? 1 : 0) + (s > 0 ? 2 : 0)) % 4)); }
    else { V(x - d, x + d, z - w, z + w, y + 2.1, y, 'gacha'); bx(IN, x - d, x + d, y, y + 2.1, z - w, z + w, 0xd8d8e0); for (const s of [1, -1]) for (const h of [0.7, 1.6]) quad('kGacha', x + s * (d + 0.01), y + h, z, s, 0, 1.4, 0.88, gachaUV((k + (h > 1 ? 1 : 0) + (s > 0 ? 2 : 0)) % 4)); }
    bx(GLOW, x - (alongX ? w : d) - 0.02, x + (alongX ? w : d) + 0.02, y + 2.1, y + 2.2, z - (alongX ? d : w) - 0.02, z + (alongX ? d : w) + 0.02, NEON_COLS[k % NEON_COLS.length]);
  };
  const buildMaze = (M, y, seed, blocked, braid, unit, per) => {
    const walls = kMaze(M.C, M.R, seed, blocked, braid); let k = 0;
    for (const w of walls) {
      if (w.vert) { const x = M.x0 + (w.c + 1) * M.cell, z0 = M.z0 + w.r * M.cell; for (let q = 0; q < per; q++) unit(x, z0 + M.cell * (q + 0.5) / per, y, k++, false); }
      else { const z = M.z0 + (w.r + 1) * M.cell, x0 = M.x0 + w.c * M.cell; for (let q = 0; q < per; q++) unit(x0 + M.cell * (q + 0.5) / per, z, y, k++, true); }
    }
  };

  // ---------------- 1F:屋外貫通通路・クレーンゲームの迷路 ----------------
  {
    const y = 0;
    solid(R(0, 49, 0, 18), 0, FH - 0.5, DARK);
    [[16, 6], [17, 14], [18, 22], [19, 30], [20, 38]].forEach(([k, x]) => { neon(k, x, 4.2, 18.02, 0, 1, 6); bx(GLOW, x - 3, x + 3, 0, 3.2, 18.0, 18.05, 0x3a1a2a); });
    for (const [a, b] of [[0, 6], [12, 24], [28, 40], [44, 64]]) { V(a, b, 27.8, 28.2, FH - 0.5, 0, 'glass'); bx(GL, a, b, 0, FH - 0.5, 27.85, 28.15, 0x9a4fd8); bx(GLOW, a, b, 4.4, 4.6, 27.8, 28.2, 0xff4fd8); K_RADAR.floors[0].push(kAbs(R(a, b, 27.8, 28.2))); }
    neon(4, 34, 5.4, 28.25, 0, -1, 12); neon(4, 34, 5.4, 27.75, 0, 1, 12);
    V(24, 36, 19.5, 22.1, 3.2, 0, 'car'); bx(OUT, 24, 36, 0.4, 3.2, 19.5, 22.1, 0x2a6a4a); bx(GLOW, 24.4, 35.6, 1.8, 2.6, 22.12, 22.14, 0xbfe0f4);
    for (let x = 2; x < 64; x += 6) floorQuad('kNeonFloor', x, 22.8, x + 3, 23.2, 0.04, null, 0xffd23a);
    buildMaze(K_CRANE, y, 1101, (c, r) => (c <= 3 && r >= 7 && r <= 9) || (c >= 9 && r >= 8), 0.22, crane, 2);
    // ホテルのエントランス(1F 南西)
    neon(7, 8, 4.4, 79.95, 0, -1, 10); solid(R(2, 8, 74, 76), 0, 0.6, 0x5a2a3a, 'bench'); bx(GLOW, 2, 14, 5.6, 5.8, 70, 79, 0xffe0a0);
    neon(27, 60, 3.6, 29.5, -1, 0, 4);
  }
  // ---------------- 2F:ガチャの迷路・フードホール ----------------
  {
    const y = KL(1);
    buildMaze(K_GACHA, y, 2202, () => false, 0.2, gacha, 2);
    neon(2, 24, y + 4.8, 29.3, 0, 1, 14); neon(5, 24, y + 4.8, 0.05, 0, 1, 10);
    for (let x = 4; x < 46; x += 6) bx(GLOW, x - 0.15, x + 0.15, y + 5.6, y + 5.9, 1, 28, 0x26e8ff);
    // KABUKI CAFE(休憩所)とホールの看板・LEDの壁
    solid(R(30, 50, 30, 30.6), y, y + 5.8, 0x120e1a); solid(R(30, 50, 31.4, 32.6), y, y + 1.1, 0x5a1a3a, 'counter');
    bx(GLOW, 30, 50, y + 1.1, y + 1.18, 31.3, 32.7, 0xff4fb8); for (let x = 31; x < 50; x += 1.2) bx(GLOW, x, x + 0.6, y + 1.6, y + 2.4, 30.62, 30.7, NEON_COLS[(x | 0) % 6]);
    neon(1, 40, y + 3.2, 30.66, 0, 1, 9); neon(0, 40, y + 5.0, 30.67, 0, 1, 16);
    quad('kLed', 0.05, y + 3, 14, 1, 0, 24, 5, [0, 0, 6, 1]);
    // 屋台(東と南)
    for (let z = 34, k = 0; z < 58; z += 6, k++) { solid(R(57, 58.2, z, z + 5), y, y + 1.1, 0x3a1a1a, 'counter'); solid(R(58.2, 64, z, z + 5), y, y + 5.8, 0x1a1218); neon(16 + k, 57.98, y + 3.6, z + 2.5, -1, 0, 4.2); for (let q = 0; q < 3; q++) bx(GLOW, 56.6, 57.0, y + 4.4, y + 4.9, z + 0.8 + q * 1.6, z + 1.2 + q * 1.6, 0xff5a3a); }
    for (let x = 36, k = 4; x < 52; x += 8, k++) { solid(R(x, x + 7, 75, 76.2), y, y + 1.1, 0x3a1a1a, 'counter'); solid(R(x, x + 7, 76.2, 80), y, y + 5.8, 0x1a1218); neon(16 + (k % 6), x + 3.5, y + 3.6, 75.98, 0, -1, 4.2); }
    for (let x = 22; x <= 52; x += 6) for (let z = 40; z <= 52; z += 6) { solid(R(x - 0.7, x + 0.7, z - 0.7, z + 0.7), y, y + 0.8, 0x8a3a5a, 'table', OUT); for (const [dx, dz] of [[1.1, 0], [-1.1, 0], [0, 1.1], [0, -1.1]]) bx(OUT, x + dx - 0.25, x + dx + 0.25, y, y + 0.9, z + dz - 0.25, z + dz + 0.25, 0xc8a86a); }
    solid(R(36, 46, 62, 70), y, y + 0.6, 0x2a2232, 'stage'); floorQuad('kNeonFloor', 36, 62, 46, 70, y + 0.62, null, 0x26e8ff); neon(40, 41, y + 3.4, 61.95, 0, -1, 7);
    for (let k = 0; k < 14; k++) { const x = 20 + (k % 7) * 6, z = 38 + Math.floor(k / 7) * 14; cyl(GLOW, 0.35, 0.35, 0.6, x, y + 5.2, z, k % 2 ? 0xff4a3a : 0xffa23a, 10); }
  }
  // ---------------- 3F:ゲームセンター ----------------
  {
    const y = KL(2);
    solid(R(18, 30, 5, 17), y, y + 1.2, 0x1e1a2a, 'crane'); V(18, 30, 5, 17, y + 5.4, y + 1.2, 'crane'); bx(GL, 18.2, 29.8, y + 1.2, y + 5.0, 5.2, 16.8, 0xa8d8ff); bx(GLOW, 17.9, 30.1, y + 5.0, y + 5.6, 4.9, 17.1, 0xff4fd8);
    for (let q = 0; q < 10; q++) bx(GLOW, 19 + (q % 5) * 2.1, 20.2 + (q % 5) * 2.1, y + 1.2, y + 2.2, 7 + Math.floor(q / 5) * 5, 9 + Math.floor(q / 5) * 5, NEON_COLS[q % 6]);
    neon(3, 24, y + 5.9, 17.15, 0, 1, 10);
    const cab = (x, z, k, face) => { V(x - 0.6, x + 0.6, z - 0.7, z + 0.7, y + 1.9, y, 'cab'); bx(IN, x - 0.6, x + 0.6, y, y + 1.9, z - 0.7, z + 0.7, 0x1e1a2a); bx(GLOW, x - 0.5, x + 0.5, y + 1.0, y + 1.7, face > 0 ? z + 0.7 : z - 0.72, face > 0 ? z + 0.72 : z - 0.7, NEON_COLS[k % 6]); };
    for (const zr2 of [6, 13, 20]) for (let x = 34, k = 0; x < 48; x += 1.3, k++) { if (k === 5) continue; cab(x, zr2 - 0.7, k, -1); cab(x, zr2 + 0.7, k + 2, 1); }
    for (const [x, z] of [[20, 36], [24, 44], [20, 52]]) { V(x - 1.6, x + 1.6, z - 1.6, z + 1.6, y + 1.1, y, 'cab'); cyl(IN, 1.6, 1.6, 1.1, x, y + 0.55, z, 0x2a2240, 16); cyl(GLOW, 1.65, 1.65, 0.1, x, y + 1.1, z, 0xffd23a, 16); }
    for (const x of [36, 42, 48]) { solid(R(x - 1.4, x + 1.4, 74, 79), y, y + 2.4, 0x1e1a2a, 'booth'); bx(GLOW, x - 1.4, x + 1.4, y + 2.4, y + 2.6, 74, 79, 0xff4fd8); }
    for (const [x, z] of [[38, 58], [44, 58], [50, 58], [38, 66], [44, 66], [50, 66]]) cab(x, z, (x + z) | 0, 1);
    neon(6, 40, y + 4.6, 0.05, 0, 1, 12);
    quad('kLed', 40, y + 5, 50.02, 0, 1, 20, 1.6, [0, 0, 5, 1]); quad('kLed', 50.02, y + 5, 40, 1, 0, 20, 1.6, [0, 0, 5, 1]); quad('kLed', 29.98, y + 5, 40, -1, 0, 20, 1.6, [0, 0, 5, 1]);
  }
  // ---------------- 4F:ホテル受付・展示室 ----------------
  {
    const y = KL(3);
    solid(R(18, 28, 32, 33.4), y, y + 1.2, 0x3a2a1a, 'counter'); bx(GLOW, 18, 28, y + 1.2, y + 1.28, 31.9, 33.5, 0xffe0a0);
    solid(R(17.5, 28.5, 30, 30.5), y, y + 5.8, 0x2a1a14); neon(41, 23, y + 3.6, 30.55, 0, 1, 9); neon(7, 23, y + 5.0, 30.56, 0, 1, 9);
    for (const [x0, x1] of [[18, 30], [32, 46]]) {
      for (const r of [R(x0, x1, 3, 3.5), R(x0, x0 + 0.5, 3, 26), R(x1 - 0.5, x1, 3, 26), R(x0, x0 + 4, 25.5, 26), R(x1 - 4, x1, 25.5, 26)]) solid(r, y, y + 4.2, 0x1e1a2a, 'bldg');
      for (let q = 0; q < 3; q++) { const zz = 8 + q * 6; solid(R((x0 + x1) / 2 - 1, (x0 + x1) / 2 + 1, zz - 1, zz + 1), y, y + 1.2, 0x2a2240, 'case'); bx(GL, (x0 + x1) / 2 - 0.9, (x0 + x1) / 2 + 0.9, y + 1.2, y + 2.2, zz - 0.9, zz + 0.9, 0xffc8f0); bx(GLOW, (x0 + x1) / 2 - 0.3, (x0 + x1) / 2 + 0.3, y + 1.2, y + 1.9, zz - 0.3, zz + 0.3, NEON_COLS[q + 1]); }
    }
    for (let k = 0; k < 12; k++) { if (k >= 4 && k <= 6) continue; const a = k / 12 * Math.PI * 2, x = 44 + Math.cos(a) * 6, z = 64 + Math.sin(a) * 6; V(x - 0.8, x + 0.8, z - 0.8, z + 0.8, y + 3, y, 'bldg'); bx(IN, x - 0.8, x + 0.8, y, y + 3, z - 0.8, z + 0.8, 0x2a1a24); bx(GLOW, x - 0.82, x + 0.82, y + 3, y + 3.1, z - 0.82, z + 0.82, 0xffe0a0); }
    for (const [x0, z0, z1] of [[24, 40, 46], [54, 34, 40], [54, 44, 50]]) solid(R(x0, x0 + 1, z0, z1), y, y + 0.55, 0x5a2a3a, 'bench', OUT);
  }
  // ---------------- 5F:Y PLACE と屋外テラス(プール) ----------------
  {
    const y = KL(4), T = K_TERR;
    V(T.x0, T.x1, T.z0, T.z1, y, y - 0.5, 'ceil'); bx(OUT, T.x0, T.x1, y - 0.5, y, T.z0, T.z1, 0x3a3640); floorQuad('kWoodF', T.x0, T.z0, T.x1, T.z1, y + 0.02, [0, 0, 3, 14]);
    for (const r of [R(T.x1 - 0.2, T.x1, T.z0, T.z1), R(T.x0, T.x1, T.z0, T.z0 + 0.2), R(T.x0, T.x1, T.z1 - 0.2, T.z1)]) { V(r.x0, r.x1, r.z0, r.z1, y + 1.3, y, 'rail'); bx(GL, r.x0, r.x1, y, y + 1.2, r.z0, r.z1, 0x8ad8ff); bx(GLOW, r.x0 - 0.02, r.x1 + 0.02, y + 1.2, y + 1.28, r.z0 - 0.02, r.z1 + 0.02, 0x26e8ff); }
    solid(R(66, 70.5, 28, 50), y, y + 0.25, 0xd8e8f0, 'pool', OUT); floorQuad('kWater', 66.3, 28.3, 70.2, 49.7, y + 0.27, [0, 0, 1, 5]);
    for (const z of [18, 21, 54, 62]) { solid(R(68, 70.5, z, z + 1), y, y + 0.45, 0xf0f0f0, 'bench', OUT); bx(OUT, 70.2, 70.5, y + 0.45, y + 1.1, z, z + 1, 0xf0f0f0); }
    neon(28, 65.2, y + 4.6, 39, 1, 0, 6); neon(8, 40, y + 4.4, 0.05, 0, 1, 10);
    solid(R(18, 26, 33, 34.2), y, y + 1.1, 0xe8e8f0, 'counter');
    for (const [x, z0, z1] of [[22, 40, 52], [44, 56, 70], [56, 24, 50]]) { solid(R(x - 0.5, x + 0.5, z0, z1), y, y + 1.0, 0x2a4a3a, 'planter'); for (let z = z0 + 1; z < z1; z += 2) { const t = new THREE.IcosahedronGeometry(0.7, 0); t.translate(x, y + 1.5, z); bag('kLeaf', colorize(t, 0x3a8a4e)); } }
    for (const [x, z] of [[24, 10], [34, 10], [44, 10], [24, 20], [34, 20], [44, 20]]) solid(R(x - 1.2, x + 1.2, z - 0.6, z + 0.6), y, y + 0.5, 0xe8e8f0, 'bench', OUT);
  }
  // ---------------- 6F・7F:映画館 KABU CINEMAS ----------------
  for (const j of [5, 6]) {
    const y = KL(j), WC = 0x0c0a12;
    solid(R(17, 22, 32, 40), y, y + 1.1, 0x2a1a24, 'counter'); bx(GLOW, 17, 22, y + 1.1, y + 1.18, 32, 40, 0xffd23a); neon(9, 19.5, y + 4.4, 31.95, 0, -1, 9);
    neon(29, 44, y + 4.6, 46.0, 0, -1, 6);
    for (const [x, z] of [[40, 38], [48, 38], [56, 38]]) { solid(R(x - 1.5, x + 1.5, z - 0.5, z + 0.5), y, y + 0.55, 0x5a1a2a, 'bench', OUT); }
    // シアター:x0〜x1・z0〜z1、スクリーンは sz 側(-1:北 / 1:南)、入口は反対側の両端
    const theater = (x0, x1, z0, z1, sz, num) => {
      const doorZ = sz < 0 ? z1 : z0, screenZ = sz < 0 ? z0 : z1, H = FH - 0.5;
      for (const r of [R(x0, x1, z0, z0 + 0.5), R(x0, x1, z1 - 0.5, z1), R(x0, x0 + 0.5, z0, z1), R(x1 - 0.5, x1, z0, z1)]) {
        const isDoor = Math.abs((r.z0 + r.z1) / 2 - doorZ) < 0.5;
        if (isDoor) { for (const s of subRects(r, [R(x0 + 0.5, x0 + 2.4, r.z0 - 1, r.z1 + 1), R(x1 - 2.4, x1 - 0.5, r.z0 - 1, r.z1 + 1)])) solid(s, y, y + H, WC, 'bldg', TH); solid(R(x0 + 0.5, x0 + 2.4, r.z0, r.z1), y + 2.7, y + H, WC, 'bldg', TH); solid(R(x1 - 2.4, x1 - 0.5, r.z0, r.z1), y + 2.7, y + H, WC, 'bldg', TH); }
        else solid(r, y, y + H, WC, 'bldg', TH);
      }
      floorQuad('kRed', x0 + 0.5, z0 + 0.5, x1 - 0.5, z1 - 0.5, y + 0.03, [0, 0, (x1 - x0) / 3, (z1 - z0) / 3]);
      const sw = x1 - x0 - 3, scr = quad('kScreen', (x0 + x1) / 2, y + 3.1, screenZ - sz * 0.55, 0, -sz, sw, Math.min(5.2, sw * 0.42), null);
      void scr;
      bx(TH, x0 + 1, x1 - 1, y + 0.2, y + 0.9, sz < 0 ? z0 + 0.5 : z1 - 2.5, sz < 0 ? z0 + 2.5 : z1 - 0.5, 0x1a1420);
      const rows = Math.floor((Math.abs(z1 - z0) - 8) / 2);
      for (let i = 0; i < rows; i++) {
        const zz = sz < 0 ? z0 + 6 + i * 2 : z1 - 6 - i * 2, a = Math.min(zz, zz - sz * 2), b = Math.max(zz, zz - sz * 2), h = 0.35 * (i + 1);
        solid(R(x0 + 2.4, x1 - 2.4, a, b), y, y + h, 0x1a1420, 'tier', TH);
        const sa = sz < 0 ? a + 0.2 : b - 1.0, sb = sa + 0.8;
        const cx = (x0 + x1) / 2;
        for (const [p0, p1] of [[x0 + 2.6, cx - 1.1], [cx + 1.1, x1 - 2.6]]) { solid(R(p0, p1, sa, sb), y + h, y + h + 0.5, 0x8a1a2a, 'seat', TH); bx(TH, p0, p1, y + h + 0.5, y + h + 1.05, sz < 0 ? sb - 0.18 : sa, sz < 0 ? sb : sa + 0.18, 0x6a1020); }
        bx(GLOW, cx - 0.9, cx + 0.9, y + h + 0.005, y + h + 0.02, sz < 0 ? a + 0.02 : b - 0.1, sz < 0 ? a + 0.1 : b - 0.02, 0xffd23a);
        for (const xs of [x0 + 2.45, x1 - 2.45]) bx(GLOW, xs - 0.05, xs + 0.05, y + h - 0.12, y + h - 0.04, a, b, 0xffd23a);
      }
      { const xa = x0 + 1.45, xb = x1 - 1.45, cx = (x0 + x1) / 2, din = doorZ + sz * 1.2, dout = doorZ - sz * 2.2, zf = sz < 0 ? z0 + 4 : z1 - 4, zl = sz < 0 ? z0 + 6 + (rows - 1) * 2 + 1 : z1 - 6 - (rows - 1) * 2 - 1;
        K_THN.push({ y, pts: [[xa, dout], [xa, din], [xa, zf], [xb, dout], [xb, din], [xb, zf], [cx, zf], [cx, zl, 0.35 * rows]], links: [[0, 1], [1, 2], [3, 4], [4, 5], [2, 6], [5, 6], [6, 7]], out: [0, 3] }); }
      neon(10 + num, (x0 + x1) / 2, y + 4.6, doorZ + (sz < 0 ? 0.05 : -0.05), 0, -sz, 6);
    };
    const o = j === 5 ? 0 : 3;
    theater(17, 33, 1, 28, -1, o); theater(34, 48, 1, 28, -1, o + 1); theater(34, 52, 48, 79, 1, o + 2);
    solid(R(17, 33, 46, 58), y, y + FH - 0.5, WC, 'bldg', TH);
    quad('kLed', 52.02, y + 3, 56, 1, 0, 12, 3.4, [0, 0, 4, 1]);
  }

  // ---------------- 広場で見る屋外ライブの人とスポットライト(イベントの時だけ) ----------------
  {
    const geos = [];
    for (let k = 0; k < 46; k++) {
      const x = 83 + (k % 9) * 1.6 + ((k * 7) % 5) * 0.2, z = 42 + Math.floor(k / 9) * 3.6 + ((k * 3) % 4) * 0.3;
      const c = new THREE.CylinderGeometry(0.3, 0.35, 1.3, 6); c.translate(x, 0.65, z); geos.push(colorize(c, NEON_COLS[k % 6]));
      const h = new THREE.IcosahedronGeometry(0.28, 0); h.translate(x, 1.55, z); geos.push(colorize(h, 0xe8c8a8));
    }
    const m = new THREE.Mesh(mergeGeometries(geos.map((g) => (g.index ? g.toNonIndexed() : g)), false), new THREE.MeshLambertMaterial({ vertexColors: true })); m.visible = false; scene.add(m); K_DIM.crowd = m;
    for (let k = 0; k < 4; k++) {
      const g = new THREE.ConeGeometry(3.2, 12, 16, 1, true); g.translate(0, -6, 0);
      const s = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: NEON_COLS[k], transparent: true, opacity: 0.18, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
      s.position.set(K_STAGEZ.x0 + 2 + k * 3, 9, K_STAGEZ.z0 + 2 + k * 4); s.visible = false; scene.add(s); K_DIM.spots.push(s);
    }
  }

  // ---------------- まとめて描画に登録 ----------------
  const reg = (m, list) => { if (m) list.push([m.material, m.material.color.clone()]); return m; };
  const basic = (o = {}) => new THREE.MeshBasicMaterial({ vertexColors: true, ...o });
  reg(flushBag(IN, basic()), K_DIM.mats);
  reg(flushBag(TH, basic()), K_DIM.th);
  flushBag(OUT, new THREE.MeshLambertMaterial({ vertexColors: true }));
  flushBag(GLOW, basic());
  flushBag(GL, basic({ transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide }));
  flushBag('kLeaf', new THREE.MeshLambertMaterial({ vertexColors: true }));
  flushQuads('kAsph', new THREE.MeshLambertMaterial({ map: ASPH_T, color: 0x8a8a90 }));
  flushQuads('kTile', new THREE.MeshLambertMaterial({ map: TILE_T, polygonOffset: true, polygonOffsetFactor: -1 }));
  reg(flushQuads('kFloor', new THREE.MeshBasicMaterial({ map: FLOOR_T, polygonOffset: true, polygonOffsetFactor: -1 })), K_DIM.mats);
  reg(flushQuads('kCarpet', new THREE.MeshBasicMaterial({ map: CARPET_T, polygonOffset: true, polygonOffsetFactor: -1 })), K_DIM.mats);
  reg(flushQuads('kWoodF', new THREE.MeshBasicMaterial({ map: WOOD_T, color: 0x9a8a80, polygonOffset: true, polygonOffsetFactor: -1 })), K_DIM.mats);
  reg(flushQuads('kRed', new THREE.MeshBasicMaterial({ map: RED_T, polygonOffset: true, polygonOffsetFactor: -2 })), K_DIM.th);
  reg(flushQuads('kCeil', new THREE.MeshBasicMaterial({ map: CEIL_T, side: THREE.DoubleSide })), K_DIM.mats);
  flushQuads('kNeonFloor', new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.55, polygonOffset: true, polygonOffsetFactor: -3 }));
  flushQuads('kWater', new THREE.MeshBasicMaterial({ color: 0x3ab8f0, transparent: true, opacity: 0.85 }));
  flushQuads('kShell', new THREE.MeshBasicMaterial({ map: GLASS_T }));
  flushQuads('kTower', new THREE.MeshBasicMaterial({ map: TOWER_T }));
  K_ANIM.push(flushQuads('kVision', new THREE.MeshBasicMaterial({ map: VISION_T })));
  K_ANIM.push(flushQuads('kLed', new THREE.MeshBasicMaterial({ map: LEDBAR_T, side: THREE.DoubleSide })));
  K_DIM.screens.push(flushQuads('kScreen', new THREE.MeshBasicMaterial({ map: SCREEN_T, color: 0x8a8a8a })));
  flushQuads('kGacha', new THREE.MeshBasicMaterial({ map: GACHA_T }));
  flushQuads('kNeon', new THREE.MeshBasicMaterial({ map: NEON_T, transparent: true, depthWrite: false }));
  QUADS.clear();
}
// エレベーター・エスカレーター・LED・イベントの演出(試合中は G.t に合わせる)
let K_T = 0;
const K_STOPS = [0, 1, 2, 3, 4, 5, 6, 5, 4, 3, 2, 1], K_DWELL = 2.4, K_MOVE = 1.3;
function updateKabuki(dt, t, ev) {
  K_T = t === undefined || t === null ? K_T + dt : t;
  const per = K_DWELL + K_MOVE, cyc = per * K_STOPS.length;
  for (const e of K_ELEVS) {
    const tt = (((K_T + e.off) % cyc) + cyc) % cyc, i = Math.floor(tt / per), w = tt - i * per;
    const a = KL(K_STOPS[i]), b = KL(K_STOPS[(i + 1) % K_STOPS.length]);
    e.y = w < K_DWELL ? a : a + (b - a) * ((w - K_DWELL) / K_MOVE);
    e.mesh.position.y = e.y; e.doors.forEach((d, j) => { d.visible = Math.abs(e.y - KL(j)) > 0.05; });
  }
  for (const [m, d] of K_ESC_MESHES) m.material.map.offset.y = (K_T * 0.8 * d) % 1;
  for (const m of K_ANIM) if (m) m.material.map.offset.x = (K_T * 0.15) % 1;
  const id = ev && ev.id, black = id === 'black', movie = id === 'movie', live = id === 'live';
  for (const [m, c] of K_DIM.mats) m.color.copy(c).multiplyScalar(black ? 0.22 : 1);
  for (const [m, c] of K_DIM.th) m.color.copy(c).multiplyScalar(black || movie ? 0.15 : 1);
  for (const m of K_DIM.screens) if (m) { m.material.color.setScalar(movie ? 1.0 : 0.55); m.material.map.offset.x = movie ? (K_T * 0.02) % 1 : 0; }
  if (K_DIM.crowd) K_DIM.crowd.visible = live;
  K_DIM.spots.forEach((s, k) => { s.visible = live; s.rotation.z = Math.sin(K_T * 1.3 + k) * 0.5; s.rotation.x = Math.cos(K_T * 1.1 + k * 2) * 0.4; });
}
updateKabuki(0, 0, null);
endStage();

// ---------------------------------------------------------------------
//  休憩できる所(KABUKI CAFE・ホテル受付・映画館のラウンジ・プールサイド)
// ---------------------------------------------------------------------
for (const h of [
  { name: 'KABUKI CAFE', zx: 40, zz: 34.6, nx: 0, nz: 1, zy: KL(1), sign: { x: 44.5, y: KL(1) + 2.6, z: 31.3, ry: 0 } },
  { name: 'HOTEL MOVE 受付', zx: 23, zz: 35.6, nx: 0, nz: 1, zy: KL(3), sign: { x: 27, y: KL(3) + 2.2, z: 30.6, ry: 0 } },
  { name: 'KABU CINEMAS ラウンジ', zx: 48, zz: 41, nx: 0, nz: -1, zy: KL(5), sign: { x: 52, y: KL(5) + 2.4, z: 45.4, ry: Math.PI } },
  { name: 'Y PLACE プールサイド', zx: 68, zz: 58, nx: -1, nz: 0, zy: KL(4), sign: { x: 71.6, y: KL(4) + 2.0, z: 58, ry: -Math.PI / 2 } },
]) {
  const hh = { ...h, park: true, stage: 'kabuki', closed: 0, assigned: true, x: h.zx + KX, z: h.zz, zx: h.zx + KX, sign: { ...h.sign, x: h.sign.x + KX } };
  HOTELS.push(hh);
  scene.add = function (...o) { STAGE_ROOTS.kabuki.add(...o); return this; }; buildHotelVisual(hh, KX); delete scene.add;
}

// ---------------------------------------------------------------------
//  CPUの道案内(各階に格子状に点を置き、ぶつからずに歩ける所だけつなぐ)
// ---------------------------------------------------------------------
const K_SPECIAL = { floors: [], plaza: [], gacha: [], stage: [] };
let kReach = () => true;
{
  const BLOCKS = (v) => !['ceil', 'elev', 'edoor', 'pool'].includes(v.tag);
  const clearAt = (x, z, y) => {
    if (Math.abs(surfaceAt(x, z, y + 0.4) - y) > 0.3) return false;
    for (const v of volsIn(x - 0.6, x + 0.6, z - 0.6, z + 0.6)) if (BLOCKS(v) && inRect(x, z, v, 0.55) && topAt(v, x, z) > y + STEP && v.y0 < y + 1.9) return false;
    return true;
  };
  const clearSeg = (a, b) => { const L = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(2, Math.ceil(L / 0.5)); for (let k = 1; k < n; k++) if (!clearAt(a.x + (b.x - a.x) * k / n, a.z + (b.z - a.z) * k / n, a.y)) return false; return true; };
  const grid = (x0, x1, z0, z1, step, y) => {
    const G2 = new Map(), list = [];
    for (let x = x0; x <= x1 + 1e-6; x += step) for (let z = z0; z <= z1 + 1e-6; z += step) {
      if (!clearAt(x + KX, z, y)) continue;
      const n = addNode(x + KX, z, y); G2.set(Math.round((x - x0) / step) + ',' + Math.round((z - z0) / step), n); list.push(n);
    }
    for (const [k, n] of G2) {
      const [i, jj] = k.split(',').map(Number);
      for (const [di, dj] of [[1, 0], [0, 1], [1, 1], [1, -1]]) { const m = G2.get((i + di) + ',' + (jj + dj)); if (m && clearSeg(n, m)) link(n, m); }
    }
    return list;
  };
  const near = (list, p, maxD = 7) => list.filter((n) => Math.abs(n.y - p.y) < 0.5 && Math.hypot(n.x - p.x, n.z - p.z) < maxD && clearSeg(p, n)).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z)).slice(0, 3);
  const floors = [];
  for (let j = 0; j < KFL; j++) {
    const y = KL(j), step = j === 1 ? 3 : 4, x0 = j === 1 ? 0.5 : 3, z0 = j === 1 ? 2.5 : 0;
    const list = grid(x0, j === 4 ? 70 : 63, z0, 79, step, y);
    floors.push(list);
  }
  const plaza = grid(67, 110, -4, 84, 5, 0); K_SPECIAL.plaza = plaza.filter((_, i) => i % 4 === 0);
  for (const n of plaza) for (const m of near(floors[0], n, 6.5)) link(n, m);
  for (const S of K_FLIGHTS) {
    if (S.kind === 'mrail' || S.kind === 'esc' && false) continue;
    const d = Math.sign(S.zt - S.zb), cx = (S.x0 + S.x1) / 2 + KX;
    const B = { x: cx, z: S.zb - d * 1.2, y: S.y0 }, T = { x: cx, z: S.zt + d * 1.3, y: S.y1 };
    const fb = floors[kFloorOf(S.y0)], ft = floors[kFloorOf(S.y1)];
    const nb = addNode(B.x, B.z, B.y), nt = addNode(T.x, T.z, T.y); link(nb, nt);
    for (const m of near(fb, nb)) link(nb, m); for (const m of near(ft, nt)) link(nt, m);
  }
  for (const T of K_THN) {
    const ns = T.pts.map(([x, z, h]) => addNode(x + KX, z, T.y + (h || 0)));
    for (const [a, b] of T.links) link(ns[a], ns[b]);
    for (const i of T.out) for (const m of near(floors[kFloorOf(T.y)], ns[i], 8)) link(ns[i], m);
    ns.forEach((n, i) => { if (!T.out.includes(i)) for (const m of near(floors[kFloorOf(T.y)], n, 4.5)) link(n, m); });
  }
  // どこにもつながらなかった点は消す(行けない所をめざさないように)
  { const seen = new Set([plaza[0]]), q = [plaza[0]]; while (q.length) for (const v of q.pop().n) if (!seen.has(v)) { seen.add(v); q.push(v); }
    for (let i = NODES.length - 1; i >= 0; i--) if (NODES[i].x > KX - 5 && NODES[i].x < KX + 200 && !seen.has(NODES[i])) { for (const v of NODES[i].n) v.n = v.n.filter((u) => u !== NODES[i]); NODES.splice(i, 1); }
    for (const L of [...floors, plaza]) for (let i = L.length - 1; i >= 0; i--) if (!seen.has(L[i])) L.splice(i, 1); }
  K_SPECIAL.floors = floors.map((L) => L.filter((_, i) => i % 9 === 0)); K_SPECIAL.plaza = plaza.filter((_, i) => i % 4 === 0);
  kReach = (p) => NODES.some((n) => Math.abs(n.y - p.y) < 0.5 && Math.abs(n.x - p.x) < 2.6 && Math.abs(n.z - p.z) < 2.6 && clearSeg(n, p));
  K_SPECIAL.gacha = floors[1].filter((n) => n.z < 28 && (n.x - KX) < 47);
  K_SPECIAL.stage = plaza.filter((n) => n.x - KX > 81 && n.x - KX < 92 && n.z > 44 && n.z < 60);
}
// アイテムの出る所
function kabukiPoint(j = -1) {
  for (let k = 0; k < 60; k++) {
    const f = j >= 0 ? j : Math.random() < 0.14 ? -1 : (Math.random() * KFL) | 0;
    let x, z, y;
    if (f < 0) { x = rand(67, 108); z = rand(-4, 84); y = 0; }
    else { x = rand(1, f === 4 ? 71 : 63); z = rand(f === 0 && Math.random() < 0.3 ? 19 : 1, 79); y = KL(f); }
    const X = x + KX;
    const s = surfaceAt(X, z, y + 0.3);
    if (Math.abs(s - y) > 0.3) continue;
    if (volsIn(X - 1, X + 1, z - 1, z + 1).some((v) => inRect(X, z, v, 0.7) && !['ceil', 'elev', 'edoor'].includes(v.tag) && topAt(v, X, z) > s + 0.3 && v.y0 < s + 1.8)) continue;
    if (!kReach({ x: X, z, y: s })) continue;
    return { x: X, z, y: s };
  }
  return { x: KX + 88, z: 30, y: 0 };
}
