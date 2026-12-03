
// =====================================================================
//  新宿駅(御苑大通りの西)
//  東口ロータリー → 駅舎1階のコンコース(改札2か所)→ 階段 → 2階のホーム(入れるのは1本だけ)
//  ホームの南の端から、業者用の通路と鉄階段で裏路地へ抜けられる(秘密の道)
// =====================================================================
const ST_F2 = 8.4, ST_CEIL = 7.0;
const ST_HALL = { x0: -152, x1: -112, z0: -46, z1: 46 };
const ST_PLAT = { x0: -141, x1: -131, z0: -62, z1: 62 };
const ST_STAIRS = [
  { x0: -138, x1: -134.5, z0: -34, z1: -12, dir: 1 },  // 南から北へ上る
  { x0: -138, x1: -134.5, z0: 12, z1: 34, dir: -1 },   // 北から南へ上る
];
const ST_HOLES = [{ x0: -138.2, x1: -134.3, z0: -21.5, z1: -12 }, { x0: -138.2, x1: -134.3, z0: 12, z1: 21.5 }];
const ST_GATES = [{ z0: -30, z1: -14, name: '中央東改札', en: 'Central East Gate' }, { z0: 14, z1: 30, name: '東改札', en: 'East Gate' }];
const ST_CATWALK = { x0: -131, x1: -112, z0: 58, z1: 60 };
const ST_STAIR2 = { x0: -112, x1: -92, z0: 58, z1: 60 };
const ST_TRACKS = [
  { x: -143.5, col: 0x7ac143, P: 48, off: 5, dir: 1, cover: true },
  { x: -128.5, col: 0xf2c12e, P: 56, off: 30, dir: -1, cover: true },
  { x: -158.5, col: 0xf08020, P: 40, off: 12, dir: 1 },
  { x: -163.5, col: 0x7ac143, P: 52, off: 40, dir: -1 },
  { x: -178.5, col: 0x3f8fd8, P: 44, off: 20, dir: 1 },
];
const ST_VPLATS = [{ x0: -126, x1: -121 }, { x0: -156, x1: -146 }, { x0: -176, x1: -166 }];
const ST_RADAR = [];
const onPlatform = (p) => (p.y || 0) > ST_F2 - 0.6 && inRect(p.x, p.z, ST_PLAT);
function subRects(r, holes) {
  let out = [r];
  for (const h of holes) out = out.flatMap((q) => {
    if (h.x1 <= q.x0 || h.x0 >= q.x1 || h.z1 <= q.z0 || h.z0 >= q.z1) return [q];
    const a = [];
    if (h.x0 > q.x0) a.push({ x0: q.x0, x1: h.x0, z0: q.z0, z1: q.z1 });
    if (h.x1 < q.x1) a.push({ x0: h.x1, x1: q.x1, z0: q.z0, z1: q.z1 });
    const mx0 = Math.max(q.x0, h.x0), mx1 = Math.min(q.x1, h.x1);
    if (h.z0 > q.z0) a.push({ x0: mx0, x1: mx1, z0: q.z0, z1: h.z0 });
    if (h.z1 < q.z1) a.push({ x0: mx0, x1: mx1, z0: h.z1, z1: q.z1 });
    return a;
  });
  return out.filter((q) => q.x1 - q.x0 > 0.05 && q.z1 - q.z0 > 0.05);
}
const stairTop = (S, z) => ST_F2 * clamp(S.dir > 0 ? (z - S.z0) / (S.z1 - S.z0) : (S.z1 - z) / (S.z1 - S.z0), 0, 1);

// ---------------------------------------------------------------------
//  看板・床・天井の絵
// ---------------------------------------------------------------------
const repTex = (t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const ST_FLOOR_TEX = repTex(canvasTex(256, 256, (g) => {
  g.fillStyle = '#dcd8d0'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? '#d6d2ca' : '#e0dcd4'; g.fillRect(i * 64 + 1, j * 64 + 1, 62, 62); }
  g.fillStyle = '#c2bdb4'; for (let k = 0; k <= 4; k++) { g.fillRect(k * 64 - 1, 0, 2, 256); g.fillRect(0, k * 64 - 1, 256, 2); }
}));
const ST_CEIL_TEX = repTex(canvasTex(256, 256, (g) => {
  g.fillStyle = '#f1f0ec'; g.fillRect(0, 0, 256, 256);
  g.fillStyle = '#c9c8c4'; g.fillRect(0, 126, 256, 4); g.fillRect(126, 0, 4, 256);
  for (const [x, y] of [[64, 64], [192, 64], [64, 192], [192, 192]]) {
    const gr = g.createRadialGradient(x, y, 2, x, y, 26); gr.addColorStop(0, '#fffef4'); gr.addColorStop(0.4, '#fff8dc'); gr.addColorStop(1, 'rgba(241,240,236,0)');
    g.fillStyle = gr; g.fillRect(x - 26, y - 26, 52, 52); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x, y, 9, 0, Math.PI * 2); g.fill();
  }
}));
const ST_LANE_TEX = repTex(canvasTex(128, 64, (g) => {
  g.fillStyle = '#d8342c'; g.fillRect(0, 0, 128, 64);
  g.fillStyle = '#fff'; g.beginPath(); g.moveTo(30, 18); g.lineTo(78, 18); g.lineTo(78, 8); g.lineTo(100, 32); g.lineTo(78, 56); g.lineTo(78, 46); g.lineTo(30, 46); g.closePath(); g.fill();
}));
const ST_TACT_TEX = repTex(canvasTex(64, 64, (g) => { g.fillStyle = '#f0c018'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#d8a810'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.beginPath(); g.arc(8 + i * 16, 8 + j * 16, 4, 0, Math.PI * 2); g.fill(); } }));
const ledRows = [['快速', '23:41', '高尾', '14'], ['普通', '23:46', '三鷹', '13'], ['各停', '23:52', '千葉', '15'], ['普通', '00:05', '大宮', '12']];
const ST_LED_TEX = canvasTex(512, 160, (g) => {
  g.fillStyle = '#0c0c0e'; g.fillRect(0, 0, 512, 160);
  g.fillStyle = '#2a2a30'; g.fillRect(0, 0, 512, 26);
  g.font = `800 16px ${FONT}`; g.fillStyle = '#e8e8e8'; g.textBaseline = 'middle'; g.fillText('発車 Departures', 10, 13); g.fillText('のりば', 440, 13);
  ledRows.forEach((r, i) => {
    const y = 44 + i * 32; g.font = `800 22px ${FONT}`;
    g.fillStyle = i % 2 ? '#ff9a2a' : '#5dff6a'; g.fillText(r[0], 10, y);
    g.fillStyle = '#ffb02a'; g.fillText(r[1], 90, y); g.fillText(r[2], 200, y);
    g.fillStyle = '#5dff6a'; g.fillText(r[3], 450, y);
  });
});
const ST_YEL_TEX = canvasTex(512, 256, (g) => {
  const sign = (y, txt, sub) => {
    g.fillStyle = '#f5d22a'; g.fillRect(0, y, 512, 126); g.fillStyle = '#1a1a1a'; g.textBaseline = 'middle';
    fitText(g, txt, 16, y + 50, 480, 46, FONT, '900'); g.font = `700 22px ${FONT}`; g.fillText(sub, 18, y + 100);
  };
  sign(0, '↑ 山の手線 14・15番線', 'Yamanote Line 原宿・渋谷・品川方面'); sign(130, '出口 東口 → ロータリー', 'East Exit / Taxi・Bus');
});
const yelUV = (k) => [0, k ? 0 : 0.49, 1, k ? 0.49 : 1];
const ST_GATE_TEX = canvasTex(512, 192, (g) => {
  ST_GATES.forEach((G0, k) => {
    const y = k * 96; g.fillStyle = '#16161a'; g.fillRect(0, y, 512, 96);
    g.fillStyle = '#2ea44f'; g.fillRect(14, y + 18, 60, 60); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 30px ${FONT}`; g.fillText('改', 44, y + 49);
    g.textAlign = 'left'; g.fillStyle = '#fff'; fitText(g, G0.name, 92, y + 36, 400, 40, FONT, '900'); g.fillStyle = '#c8c8c8'; g.font = `700 20px ${FONT}`; g.fillText(G0.en, 94, y + 74);
  });
});
const ST_EXIT_TEX = canvasTex(1024, 160, (g) => {
  g.fillStyle = '#14233a'; g.fillRect(0, 0, 1024, 160); g.fillStyle = '#5bbf4a'; g.fillRect(0, 140, 1024, 20);
  g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.textAlign = 'center';
  fitText(g, '新宿駅  東口', 512, 58, 900, 78, FONT, '900'); g.font = `800 30px ${FONT}`; g.fillText('SHINJUKU STATION   EAST EXIT', 512, 116);
});
const ST_MALL_TEX = canvasTex(512, 128, (g) => {
  g.fillStyle = '#0d0d16'; g.fillRect(0, 0, 512, 128); g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#fff'; glowText(g, '#9fd8ff', 16, () => fitText(g, 'SHINJUKU EASTGATE', 256, 52, 470, 52, FONT, '900'));
  g.fillStyle = '#9fd8ff'; g.font = `700 22px ${FONT}`; g.fillText('駅ビル  10:00 - 21:00', 256, 102);
});
const ST_NAME_TEX = canvasTex(512, 160, (g) => {
  g.fillStyle = '#f8f8f6'; g.fillRect(0, 0, 512, 160); g.textAlign = 'center'; g.textBaseline = 'middle';
  
  g.fillStyle = '#111'; g.font = `900 64px ${FONT}`; g.fillText('新 宿', 270, 52); g.font = `700 18px ${FONT}`; g.fillText('しんじゅく  Shinjuku', 270, 96);
  g.fillStyle = '#7ac143'; g.fillRect(0, 114, 512, 46); g.fillStyle = '#fff'; g.font = `800 20px ${FONT}`;
  g.textAlign = 'left'; g.fillText('◀ 代々木 Yoyogi', 12, 137); g.textAlign = 'right'; g.fillText('新大久保 Shin-Okubo ▶', 500, 137);
});
const ST_LINE_TEX = canvasTex(512, 192, (g) => {
  const row = (y, no, col, name, dest) => {
    g.fillStyle = '#18181c'; g.fillRect(0, y, 512, 92); g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.textAlign = 'center';
    g.font = `900 46px ${FONT}`; g.fillText(no, 46, y + 46); g.fillStyle = col; g.fillRect(90, y + 22, 46, 46);
    g.textAlign = 'left'; g.fillStyle = '#fff'; fitText(g, name, 148, y + 32, 350, 30, FONT, '900'); g.fillStyle = '#ddd'; fitText(g, dest, 148, y + 68, 350, 20, FONT, '700');
  };
  row(0, '14', '#7ac143', '山手線', '原宿・渋谷・品川方面'); row(96, '15', '#7ac143', '山手線', '新大久保・池袋・上野方面');
});
const ST_STAFF_TEX = canvasTex(256, 128, (g) => {
  g.fillStyle = '#f4f4f0'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#d42a20'; g.fillRect(0, 0, 256, 40);
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; fitText(g, '関係者以外立入禁止', 128, 21, 236, 26, FONT, '900');
  g.fillStyle = '#222'; g.font = `900 30px ${FONT}`; g.fillText('STAFF ONLY', 128, 72); g.font = `700 15px ${FONT}`; g.fillText('保守用通路  Maintenance', 128, 106);
});
const ST_AD_TEX = canvasTex(512, 256, (g) => {
  const ads = [['#2a6ad8', '#fff', '旅に出よう', '東北へ 2時間'], ['#ff5fa8', '#fff', '二丁目で', '朝まで乾杯'], ['#1fae8a', '#fff', 'NEW OPEN', '駅ビル 3F'], ['#ffcf3a', '#222', 'ウコンで', '明日も元気']];
  ads.forEach(([bg, fg, a, b], i) => {
    const x = i * 128; g.fillStyle = '#fbfbfb'; g.fillRect(x, 0, 128, 256); g.fillStyle = bg; g.fillRect(x + 8, 8, 112, 240);
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; fitText(g, a, x + 64, 96, 104, 26, FONT, '900'); fitText(g, b, x + 64, 140, 104, 17, FONT, '800');
    g.globalAlpha = 0.25; g.beginPath(); g.arc(x + 64, 200, 26, 0, Math.PI * 2); g.fillStyle = '#fff'; g.fill(); g.globalAlpha = 1;
  });
});
const adUV = (k) => [k / 4, 0, (k + 1) / 4, 1];
const ST_INFO_TEX = canvasTex(256, 96, (g) => {
  g.fillStyle = '#20242c'; g.fillRect(0, 0, 256, 96); g.fillStyle = '#fff'; g.beginPath(); g.arc(48, 48, 30, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#20242c'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 44px serif`; g.fillText('i', 48, 50);
  g.fillStyle = '#fff'; g.textAlign = 'left'; g.font = `800 26px ${FONT}`; g.fillText('きっぷ・案内', 92, 36); g.font = `700 18px ${FONT}`; g.fillText('Information', 94, 70);
});

// ---------------------------------------------------------------------
//  形と当たり判定
// ---------------------------------------------------------------------
{
  const IN = 'stIn', OUT = 'stOut', GLOW = 'stGlow';
  const bx = (key, x0, x1, y0, y1, z0, z1, col) => box(key, x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, col);
  const solid = (x0, x1, y0, y1, z0, z1, col, tag = 'bldg', key = IN) => { addVol(x0, x1, z0, z1, y1, y0, tag); bx(key, x0, x1, y0, y1, z0, z1, col); };
  const H = ST_HALL, WALL = 0xe2e0dc;

  // ===== 東口ロータリー =====
  addSidewalk(-112, -106, ROT.z0, ROT.z1);
  addSidewalk(-106, -70, ROT.z0, ROT.z0 + 3); addSidewalk(-106, -70, ROT.z1 - 3, ROT.z1);
  addSidewalk(-98, -80, -16, 16);
  // 中央の丸い花壇(隠れられる)とモニュメント
  addVol(-93.2, -84.8, -4.2, 4.2, 1.25, 0, 'planter');
  cyl(OUT, 4.6, 4.8, 1.1, -89, 0.55, 0, 0x9a8a7a, 20); cyl(OUT, 4.1, 4.1, 0.2, -89, 1.15, 0, 0x4a3a2a, 20);
  for (let k = 0; k < 22; k++) { const a = k / 22 * Math.PI * 2, r = 3.2 + (k % 2) * 0.5; box('stLeaf', 0.9, 0.5, 0.9, -89 + Math.cos(a) * r, 1.45, Math.sin(a) * r, spick([0xe24a6a, 0xf0d040, 0xb04ad8, 0xf07a30, 0x5ab04a])); }
  for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; box(OUT, 0.5, 2.6, 1.1, -89 + Math.cos(a) * 1.4, 2.4, Math.sin(a) * 1.4, 0xb8bcc4, -a); }
  cyl(OUT, 0.9, 1.1, 1.0, -89, 1.6, 0, 0x8a8e96, 12);
  // 植え込みと街路樹
  for (const [x0, x1, z0, z1] of [[-97.5, -94, -15.5, -9], [-84, -80.5, -15.5, -9], [-97.5, -94, 9, 15.5], [-84, -80.5, 9, 15.5]]) { addVol(x0, x1, z0, z1, 1.0, 0, 'hedge'); bx('stLeaf', x0, x1, 0.15, 1.0, z0, z1, 0x3e7a3a); }
  for (const [x, z] of [[-95.5, -12], [-82, -12], [-95.5, 12], [-82, 12]]) { cyl(OUT, 0.18, 0.25, 4, x, 2.6, z, 0x5a4030, 6); const s = new THREE.IcosahedronGeometry(1.8, 0); s.translate(x, 5.2, z); bag('stLeaf', colorize(s, 0x4a8a3e)); }
  for (const [x, z, a] of [[-109, -18, [1, 0]], [-109, 18, [1, 0]], [-88, -32.5, [0, 1]], [-88, 32.5, [0, -1]], [-74, -32.5, [0, 1]], [-74, 32.5, [0, -1]]]) streetLamp(x, z, a, 7);
  // タクシー乗り場・バス停
  for (const [z, txt, col] of [[-26, 'TAXI', 0xf2c230], [26, 'BUS', 0x2a6ad8]]) {
    addVol(-106.6, -106.2, z - 0.2, z + 0.2, 3, 0, 'pole'); cyl(OUT, 0.08, 0.08, 3, -106.4, 1.5, z, 0x6a6e76);
    bx(GLOW, -106.5, -106.3, 2.6, 3.2, z - 0.6, z + 0.6, col);
  }
  for (const z of [22, 30]) { addVol(-110.5, -110.2, z - 0.15, z + 0.15, 2.6, 0, 'pole'); cyl(OUT, 0.08, 0.08, 2.6, -110.35, 1.3, z, 0x8a8e96); }
  bx(OUT, -111, -108, 2.6, 2.75, 21.5, 30.5, 0xc8ccd4);
  // 車線・横断歩道
  for (const z of [-24, 24]) for (let x = -105; x < -71; x += 5) mark(x, z - 0.08, x + 2.5, z + 0.08);
  for (const x of [-102, -75]) for (let z = -22; z < 22; z += 5) mark(x - 0.08, z, x + 0.08, z + 2.5);
  for (const [xa, xb] of [[-106, -98], [-80, -70]]) for (const zc of [-20, 20]) for (let k = -1.6; k < 1.7; k += 0.9) mark(xa + 0.3, zc + k, xb - 0.3, zc + k + 0.45);

  // ===== 駅舎の外側(東の面)=====
  const OPEN = [[-30, -20], [-6, 6], [20, 30]];
  const facadeSegs = [[H.z0 - 1, -30], [-20, -6], [6, 20], [30, H.z1 + 1]];
  for (const [a, b] of facadeSegs) {
    addVol(-113, -112, a, b, ST_CEIL, 0, 'bldg');
    bx(OUT, -113, -112, 0, 0.6, a, b, 0x5a5e66); bx(GLOW, -112.9, -112.05, 0.6, 5.2, a, b, 0x9cc6dc); bx(OUT, -113, -112, 5.2, ST_CEIL, a, b, 0x3a3e48);
    for (let z = a + 2.5; z < b - 0.5; z += 2.5) bx(OUT, -112.2, -111.95, 0.6, 5.2, z - 0.07, z + 0.07, 0x4a4e58);
  }
  for (const [a, b] of OPEN) { bx(OUT, -113.1, -111.9, 5.2, ST_CEIL, a, b, 0x2a2e38); bx(OUT, -112.2, -111.9, 0, 5.2, a - 0.2, a, 0x2a2e38); bx(OUT, -112.2, -111.9, 0, 5.2, b, b + 0.2, 0x2a2e38); }
  { const s = new THREE.Mesh(new THREE.PlaneGeometry(20, 3.1), new THREE.MeshBasicMaterial({ map: ST_EXIT_TEX })); s.position.set(-111.85, 6.4, 0); s.rotation.y = Math.PI / 2; scene.add(s); }
  // 駅ビル(2階より上)
  addVol(-121, -112, H.z0, H.z1, 36, ST_CEIL, 'bldg');
  addBuildingBox(FACADES[1], -121, -112, H.z0, H.z1, 26, ST_CEIL);
  for (const F of FACADES) if (F.geos.length) { scene.add(new THREE.Mesh(mergeGeometries(F.geos, false), F.mat)); F.geos = []; }
  { const s = new THREE.Mesh(new THREE.PlaneGeometry(22, 5.5), new THREE.MeshBasicMaterial({ map: ST_MALL_TEX })); s.position.set(-111.9, 29, 0); s.rotation.y = Math.PI / 2; scene.add(s); }
  bx(OUT, -112.1, -111.6, ST_CEIL, ST_CEIL + 0.5, H.z0, H.z1, 0xd8d8dc);

  // ===== 1階コンコース =====
  floorQuad('stFloor', H.x0, H.z0, H.x1, H.z1, 0.03, [0, 0, (H.x1 - H.x0) / 4, (H.z1 - H.z0) / 4]);
  const ceils = subRects({ x0: H.x0, x1: H.x1, z0: H.z0, z1: H.z1 }, ST_HOLES);
  for (const r of ceils) { addVol(r.x0, r.x1, r.z0, r.z1, ST_F2, ST_CEIL, 'ceil'); floorQuad('stCeil', r.x0, r.z0, r.x1, r.z1, ST_CEIL - 0.02, [r.x0 / 5, r.z0 / 5, r.x1 / 5, r.z1 / 5]); }
  // 外壁(北・南・西)
  solid(H.x0 - 1, H.x1, 0, ST_CEIL, H.z0 - 1, H.z0, WALL); solid(H.x0 - 1, H.x1, 0, ST_CEIL, H.z1, H.z1 + 1, WALL); solid(H.x0 - 1, H.x0, 0, ST_CEIL, H.z0, H.z1, WALL);
  for (const [x0, x1] of [[H.x0, H.x1]]) for (const z of [H.z0, H.z1]) bx(IN, x0, x1, 0, 0.35, z - 0.05, z + 0.05, 0x6a6e76);
  // 改札の仕切り(改札の上は黒い帯と発車案内)
  for (const [a, b] of [[H.z0, -30], [-14, 14], [30, H.z1]]) solid(-130, -129, 0, ST_CEIL, a, b, WALL);
  for (const G0 of ST_GATES) {
    solid(-130.2, -128.8, 4.6, ST_CEIL, G0.z0, G0.z1, 0x18181c, 'bldg');
    const zc = (G0.z0 + G0.z1) / 2;
    for (const s of [1, -1]) quad('stGate', -129.5 + s * 0.72, 6.45, zc, s, 0, 4.8, 0.9, [0, ST_GATES.indexOf(G0) ? 0 : 0.5, 1, ST_GATES.indexOf(G0) ? 0.5 : 1]);
    for (const dz of [-4.5, 0, 4.5]) quad('stLed', -128.75, 5.3, zc + dz, 1, 0, 3.6, 1.1, null);
    // 自動改札機(低いので隠れられない・通れる)
    for (let z = G0.z0 + 0.8; z < G0.z1; z += 1.6) {
      addVol(-131, -128, z - 0.18, z + 0.18, 1.1, 0, 'gate');
      bx(IN, -131, -128, 0, 1.0, z - 0.18, z + 0.18, 0xd2d6dc); bx(IN, -130.9, -128.1, 1.0, 1.1, z - 0.2, z + 0.2, 0x2a2e38);
      bx(GLOW, -128.15, -128.05, 0.75, 0.95, z - 0.12, z + 0.12, 0x3ad0ff); bx(GLOW, -130.95, -130.85, 0.75, 0.95, z - 0.12, z + 0.12, 0x3aff7a);
      bx(GLOW, -128.6, -128.2, 1.11, 1.13, z - 0.14, z + 0.14, 0x4ab8ff);
    }
    for (let z = G0.z0 + 1.6; z < G0.z1 - 0.5; z += 1.6) floorQuad('stTact', -128, z - 0.25, -125, z + 0.25, 0.045, [0, 0, 6, 1]);
  }
  // 仕切りの表側:お店とインフォメーション
  for (const [z, cell] of [[-40, 'glass'], [-35, 'ramen'], [35, 'karaoke'], [40, 'glass'], [-10, 'glass'], [10, 'izakaya']]) quad('stSf', -128.95, SHOP_H / 2, z, 1, 0, 4.8, SHOP_H, atlasUV(SF, spick(sfCells[cell])));
  solid(-128.95, -126.6, 0, 1.1, -4.5, 4.5, 0x8a6a4a, 'counter', IN); bx(IN, -129, -126.4, 1.1, 1.18, -4.7, 4.7, 0xe8e2d8);
  quad('stInfo', -128.95, 3.3, 0, 1, 0, 4.2, 1.6, null);
  // 光る柱(広告つき・隠れられる)
  const PILLARS = [[-122.5, -12], [-122.5, 12], [-117, -38], [-117, 38], [-146, -20], [-146, 0], [-146, 20], [-143, -40], [-143, 40]];
  for (const [x, z] of PILLARS) {
    solid(x - 0.75, x + 0.75, 0, ST_CEIL, z - 0.75, z + 0.75, 0xf4f4f2, 'pillar', GLOW);
    for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) quad('stAd', x + nx * 0.77, 2.6, z + nz * 0.77, nx, nz, 1.1, 2.2, adUV((srand() * 4) | 0));
  }
  // 床の赤い誘導帯と点字ブロック
  floorQuad('stLane', -119.2, H.z0 + 2, -117.8, H.z1 - 2, 0.04, [0, 0, (H.z1 - H.z0 - 4) / 2.8, 1]);
  { const q = QUADS.get('stLane'), n = q.u.length; const u1 = q.u[n - 6]; q.u.splice(n - 8, 8, 0, 0, 0, 1, u1, 1, u1, 0); }
  floorQuad('stTact', -114.6, H.z0 + 1, -114.1, H.z1 - 1, 0.045, [0, 0, 1, (H.z1 - H.z0) / 1.0]);
  floorQuad('stTact', -136.6, -45, -136.1, -36, 0.045, [0, 0, 1, 9]); floorQuad('stTact', -136.6, 36, -136.1, 45, 0.045, [0, 0, 1, 9]);
  // 黄色い案内板(天井から)
  for (const [x, z, k, nx] of [[-120, -25, 0, 1], [-120, 25, 0, 1], [-124, 0, 1, -1], [-133, -40, 0, 1], [-133, 40, 0, 1]]) {
    bx(IN, x - 0.03, x + 0.03, 6.3, ST_CEIL, z - 0.03, z + 0.03, 0x8a8e96);
    for (const s of [1, -1]) quad('stYel', x + s * nx * 0.03, 5.6, z, s * nx, 0, 3.6, 1.0, yelUV(k));
  }
  // 階段(上がると2階のホーム)
  for (const S of ST_STAIRS) {
    addVol(S.x0, S.x1, S.z0, S.z1, (x, z) => stairTop(S, z), 0, 'stair');
    const n = 26;
    for (let k = 0; k < n; k++) {
      const za = S.dir > 0 ? S.z0 + k * (S.z1 - S.z0) / n : S.z1 - (k + 1) * (S.z1 - S.z0) / n, zb = za + (S.z1 - S.z0) / n + 0.01, hh = ST_F2 * (k + 1) / n;
      bx(IN, S.x0, S.x1, Math.max(0, hh - 0.9), hh, za, zb, k % 2 ? 0xb8b4ac : 0xc4c0b8);
      bx(GLOW, S.x0, S.x1, hh - 0.02, hh + 0.005, S.dir > 0 ? za : zb - 0.12, S.dir > 0 ? za + 0.12 : zb, 0xf0c018);
    }
    for (const x of [S.x0 - 0.15, S.x1]) {
      addVol(x, x + 0.15, S.z0, S.z1, (xx, z) => stairTop(S, z) + 1.1, 0, 'rail');
      for (let k = 0; k < 10; k++) { const za = S.z0 + k * (S.z1 - S.z0) / 10, zb = za + (S.z1 - S.z0) / 10, hm = stairTop(S, (za + zb) / 2); bx(IN, x, x + 0.15, 0, hm + 1.0, za, zb, 0xd8d8de); }
    }
    quad('stLine', (S.x0 + S.x1) / 2, 4.4, S.dir > 0 ? S.z0 - 0.4 : S.z1 + 0.4, 0, -S.dir, 3.6, 1.35, S.dir > 0 ? [0, 0.5, 1, 1] : [0, 0, 1, 0.5]);
    bx(IN, (S.x0 + S.x1) / 2 - 0.03, (S.x0 + S.x1) / 2 + 0.03, 5.1, ST_CEIL, S.dir > 0 ? S.z0 - 0.45 : S.z1 + 0.35, S.dir > 0 ? S.z0 - 0.35 : S.z1 + 0.45, 0x8a8e96);
  }
  // 天井の照明の帯
  for (let x = H.x0 + 4; x < H.x1; x += 8) for (const r of subRects({ x0: x - 0.25, x1: x + 0.25, z0: H.z0 + 1, z1: H.z1 - 1 }, ST_HOLES)) bx(GLOW, r.x0, r.x1, ST_CEIL - 0.08, ST_CEIL - 0.02, r.z0, r.z1, 0xfffaf0);

  // ===== 2階:ホーム・線路・屋根 =====
  const RAILTOP = 7.45;
  // 高架(ホール外)
  for (const [z0, z1] of [[-320, H.z0], [H.z1, 320]]) {
    bx(OUT, -183, -120, 6.0, 7.0, z0, z1, 0x6a6660);
    for (let z = Math.ceil(z0 / 20) * 20; z < z1; z += 20) {
      if ((z > -95 && z < -65) || (z > 64 && z < 92) || Math.abs(z) < 50) continue;
      for (const x of [-180, -162, -144, -126]) bx(OUT, x - 0.8, x + 0.8, 0, 6.0, z - 0.8, z + 0.8, 0x7a766e);
    }
  }
  for (const T of ST_TRACKS) {
    bx(OUT, T.x - 2.4, T.x + 2.4, 7.0, 7.2, -320, 320, 0x4a4440);
    for (const s of [-0.75, 0.75]) bx(OUT, T.x + s - 0.06, T.x + s + 0.06, 7.2, RAILTOP, -320, 320, 0xa8a8b0);
    for (let z = -60; z < 60; z += 1.2) bx(OUT, T.x - 1.3, T.x + 1.3, 7.18, 7.26, z, z + 0.3, 0x6a5a4a);
  }
  // ホーム(入れるのは ST_PLAT だけ)
  const platVis = (x0, x1, z0, z1, top = ST_F2) => {
    bx(OUT, x0, x1, 7.0, top, z0, z1, 0x8e8c88);
    floorQuad('stPlatTop', x0, z0, x1, z1, top + 0.01, null, 0x9c9a96);
    for (const [a, b] of [[x0, x0 + 0.35], [x1 - 0.35, x1]]) floorQuad('stPlatTop', a, z0, b, z1, top + 0.02, null, 0xf0f0ec);
    for (const [a, b] of [[x0 + 0.9, x0 + 1.4], [x1 - 1.4, x1 - 0.9]]) floorQuad('stTact', a, z0, b, z1, top + 0.025, [0, 0, 1, (z1 - z0) / 0.5]);
  };
  for (const r of subRects(ST_PLAT, ST_HOLES)) addVol(r.x0, r.x1, r.z0, r.z1, ST_F2, ST_CEIL, 'deck');
  for (const r of subRects({ x0: ST_PLAT.x0, x1: ST_PLAT.x1, z0: ST_PLAT.z0, z1: ST_PLAT.z1 }, ST_HOLES)) {
    bx(OUT, r.x0, r.x1, 7.0, ST_F2, r.z0, r.z1, 0x8e8c88);
    floorQuad('stPlatTop', r.x0, r.z0, r.x1, r.z1, ST_F2 + 0.01, null, 0x9c9a96);
  }
  for (const [a, b] of [[ST_PLAT.x0, ST_PLAT.x0 + 0.35], [ST_PLAT.x1 - 0.35, ST_PLAT.x1]]) floorQuad('stPlatTop', a, ST_PLAT.z0, b, ST_PLAT.z1, ST_F2 + 0.02, null, 0xf0f0ec);
  for (const [a, b] of [[ST_PLAT.x0 + 0.9, ST_PLAT.x0 + 1.4], [ST_PLAT.x1 - 1.4, ST_PLAT.x1 - 0.9]]) floorQuad('stTact', a, ST_PLAT.z0, b, ST_PLAT.z1, ST_F2 + 0.025, [0, 0, 1, (ST_PLAT.z1 - ST_PLAT.z0) / 0.5]);
  for (const V of ST_VPLATS) platVis(V.x0, V.x1, -62, 62);
  // ホームの端(落ちないための見えない柵)・階段の穴の手すり
  const edge = (x0, x1, z0, z1) => addVol(x0, x1, z0, z1, ST_F2 + 1.2, ST_F2, 'edge');
  edge(ST_PLAT.x0 - 0.3, ST_PLAT.x0, ST_PLAT.z0 - 0.3, ST_PLAT.z1 + 0.3);
  edge(ST_PLAT.x1, ST_PLAT.x1 + 0.3, ST_PLAT.z0 - 0.3, ST_CATWALK.z0); edge(ST_PLAT.x1, ST_PLAT.x1 + 0.3, ST_CATWALK.z1, ST_PLAT.z1 + 0.3);
  for (const z of [ST_PLAT.z0 - 0.3, ST_PLAT.z1]) { addVol(ST_PLAT.x0, ST_PLAT.x1, z, z + 0.3, ST_F2 + 1.2, ST_F2, 'rail'); bx(OUT, ST_PLAT.x0, ST_PLAT.x1, ST_F2, ST_F2 + 1.1, z + 0.1, z + 0.2, 0xd8d8de); }
  for (const h of ST_HOLES) {
    const southEnd = h.z0 < 0, endZ = southEnd ? h.z0 : h.z1;
    const rails = [[h.x0 - 0.15, h.x0, h.z0, h.z1], [h.x1, h.x1 + 0.15, h.z0, h.z1], [h.x0 - 0.15, h.x1 + 0.15, endZ - (southEnd ? 0.15 : 0), endZ + (southEnd ? 0 : 0.15)]];
    for (const [a, b, c, d] of rails) { addVol(a, b, c, d, ST_F2 + 1.1, ST_F2, 'rail'); bx(OUT, a, b, ST_F2, ST_F2 + 1.05, c, d, 0xe0e0e6); }
    bx(OUT, h.x0 - 0.2, h.x1 + 0.2, ST_F2 - 0.02, ST_F2 + 0.02, southEnd ? h.z1 - 0.2 : h.z0, southEnd ? h.z1 : h.z0 + 0.2, 0xf0c018);
  }
  // ホームの柱・屋根・ベンチ・自販機・駅名標・のりば案内
  const ROOF = ST_F2 + ST_CEIL; // 1階と同じ天井の高さ
  const cols = [[-136, -50], [-136, -35], [-136, 0], [-136, 35], [-136, 50]];
  for (const [x, z] of cols) solid(x - 0.35, x + 0.35, ST_F2, ROOF, z - 0.35, z + 0.35, 0xe8e8ec, 'pillar', OUT);
  for (const V of ST_VPLATS) { const cx = (V.x0 + V.x1) / 2; for (let z = -50; z <= 50; z += 16.6) bx(OUT, cx - 0.35, cx + 0.35, ST_F2, ROOF, z - 0.35, z + 0.35, 0xe8e8ec); }
  for (const r of [{ x0: ST_PLAT.x0 - 1, x1: ST_PLAT.x1 + 1 }, ...ST_VPLATS.map((V) => ({ x0: V.x0 - 1, x1: V.x1 + 1 }))]) {
    bx(OUT, r.x0, r.x1, ROOF, ROOF + 0.3, -62, 62, 0x7a7e88);
    bx(GLOW, (r.x0 + r.x1) / 2 - 0.9, (r.x0 + r.x1) / 2 + 0.9, ROOF - 0.02, ROOF + 0.31, -60, 60, 0xe8f2ff);
    for (let z = -60; z <= 60; z += 6) bx(OUT, r.x0, r.x1, ROOF - 0.6, ROOF, z - 0.08, z + 0.08, 0x5a5e68);
    for (let k = 0; k < 2; k++) bx(OUT, r.x0 + k * (r.x1 - r.x0 - 0.2), r.x0 + k * (r.x1 - r.x0 - 0.2) + 0.2, ROOF - 0.6, ROOF, -62, 62, 0x5a5e68);
  }
  // 大屋根(ホールの上)
  const BR = ROOF + 3.4;
  bx(OUT, -183, -121, BR, BR + 0.3, H.z0, H.z1, 0x6a6e78);
  for (let x = -180; x < -121; x += 6) bx(GLOW, x - 0.6, x + 0.6, BR - 0.02, BR + 0.32, H.z0 + 2, H.z1 - 2, 0xdfe9f2);
  for (let z = H.z0; z <= H.z1; z += 9.2) for (const x of [-183, -121]) bx(OUT, x - 0.3, x + 0.3, ST_F2, BR, z - 0.3, z + 0.3, 0x6a6e78);
  for (let z = H.z0; z <= H.z1; z += 9.2) bx(OUT, -183, -121, BR - 0.8, BR, z - 0.1, z + 0.1, 0x4a4e58);
  // 屋根の当たり(カメラが屋根の上に出ないように)
  addVol(ST_PLAT.x0 - 1, ST_PLAT.x1 + 1, ST_PLAT.z0, ST_PLAT.z1, ROOF + 0.3, ROOF - 0.6, 'ceil');
  for (const [x, z] of [[-139.3, -28], [-139.3, -44], [-139.3, 28], [-139.3, 44]]) { solid(x - 0.4, x + 0.4, ST_F2, ST_F2 + 0.5, z - 1.6, z + 1.6, 0x3a6ad8, 'bench', OUT); bx(OUT, x - 0.4, x - 0.3, ST_F2 + 0.5, ST_F2 + 1.1, z - 1.6, z + 1.6, 0x3a6ad8); }
  solid(-140.6, -139.6, ST_F2, ST_F2 + 1.9, -7, -5.9, 0xd8302a, 'vend', OUT); quad('vend', -139.58, ST_F2 + 1.15, -6.45, 1, 0, 0.9, 1.2, null);
  for (const z of [-26, 26, -54, 54]) for (const x of [-136]) {
    bx(OUT, x - 0.03, x + 0.03, ST_F2 + 5.2, ROOF - 0.6, z - 0.03, z + 0.03, 0x8a8e96);
    for (const s of [1, -1]) quad('stName', x + s * 0.04, ST_F2 + 4.6, z, s, 0, 4.2, 1.3, null);
  }
  for (const V of ST_VPLATS) for (const z of [-30, 30]) { const x = (V.x0 + V.x1) / 2; for (const s of [1, -1]) quad('stName', x + s * 0.04, ST_F2 + 4.6, z, s, 0, 4.2, 1.3, null); bx(OUT, x - 0.03, x + 0.03, ST_F2 + 5.2, ROOF - 0.6, z - 0.03, z + 0.03, 0x8a8e96); }
  for (const z of [-5, 5, -42, 42]) { for (const s of [1, -1]) quad('stLine', -136, ST_F2 + 5.6, z + s * 0.04, 0, s, 3.4, 1.15, z < 0 ? [0, 0.5, 1, 1] : [0, 0, 1, 0.5]); bx(OUT, -136.03, -135.97, ST_F2 + 6.1, ROOF - 0.6, z - 0.03, z + 0.03, 0x8a8e96); }
  // 業者用の通路(ホームの南の端 → 線路の上の細い通路 → 鉄の階段 → 裏路地)
  const C = ST_CATWALK, S2 = ST_STAIR2;
  addVol(C.x0, C.x1, C.z0, C.z1, ST_F2, ST_F2 - 0.4, 'deck');
  bx(OUT, C.x0, C.x1, ST_F2 - 0.3, ST_F2, C.z0, C.z1, 0x5a5e66);
  const s2top = (x) => ST_F2 * clamp((S2.x0 + (S2.x1 - S2.x0) - x) / (S2.x1 - S2.x0), 0, 1);
  addVol(S2.x0, S2.x1, S2.z0, S2.z1, (x) => s2top(x), 0, 'stair');
  for (let k = 0; k < 20; k++) { const xa = S2.x1 - (k + 1), hh = ST_F2 * (k + 1) / 20; bx(OUT, xa, xa + 1.01, hh - 0.15, hh, S2.z0, S2.z1, 0x6a6e76); }
  for (const [z0, z1] of [[C.z0 - 0.15, C.z0], [C.z1, C.z1 + 0.15]]) {
    addVol(C.x0, C.x1, z0, z1, ST_F2 + 1.1, ST_F2 - 0.4, 'rail'); bx(OUT, C.x0, C.x1, ST_F2 + 0.95, ST_F2 + 1.05, z0, z1, 0xb8bcc4);
    for (let x = C.x0; x <= C.x1; x += 2) bx(OUT, x - 0.04, x + 0.04, ST_F2, ST_F2 + 1.0, z0, z1, 0xb8bcc4);
    addVol(S2.x0, S2.x1, z0, z1, (x) => s2top(x) + 1.1, 0, 'rail');
    for (let k = 0; k < 10; k++) { const xa = S2.x0 + k * 2, hm = s2top(xa + 1); bx(OUT, xa, xa + 2, hm + 0.95, hm + 1.05, z0, z1, 0xb8bcc4); bx(OUT, xa - 0.04, xa + 0.04, 0, hm + 1.0, z0, z1, 0x8a8e96); }
  }
  quad('stStaff', ST_PLAT.x1 - 0.05, ST_F2 + 3.55, (C.z0 + C.z1) / 2, -1, 0, 1.2, 0.6, null);
  bx(OUT, ST_PLAT.x1 - 0.1, ST_PLAT.x1 + 0.1, ST_F2, ST_F2 + 3.9, C.z0 - 0.2, C.z0, 0x8a8e96); bx(OUT, ST_PLAT.x1 - 0.1, ST_PLAT.x1 + 0.1, ST_F2, ST_F2 + 3.9, C.z1, C.z1 + 0.2, 0x8a8e96);
  bx(OUT, ST_PLAT.x1 - 0.1, ST_PLAT.x1 + 0.1, ST_F2 + 3.1, ST_F2 + 3.25, C.z0 - 0.2, C.z1 + 0.2, 0x8a8e96);
  // 裏路地(配管・室外機・鉄の扉)
  floorQuad('stAlley', ALLEY.x0, ALLEY.z0, ALLEY.x1, ALLEY.z1, 0.025, null, 0x4a4a50);
  for (const z of [ALLEY.z0 + 0.12, ALLEY.z1 - 0.12]) { bx(OUT, ALLEY.x0, ALLEY.x1, 3.2, 3.4, z - 0.1, z + 0.1, 0x8a8a84); bx(OUT, ALLEY.x0, ALLEY.x1, 4.0, 4.15, z - 0.08, z + 0.08, 0x6a6a64); }
  for (const x of [-89, -81, -75]) bx(OUT, x - 0.4, x + 0.4, 1.8, 2.5, ALLEY.z0 + 0.05, ALLEY.z0 + 0.5, 0xc8c8c0);
  bx(OUT, -70.4, -70.2, 0, 3.0, ALLEY.z0, ALLEY.z0 + 0.25, 0x5a5e66); bx(OUT, -70.4, -70.2, 0, 3.0, ALLEY.z1 - 0.25, ALLEY.z1, 0x5a5e66); bx(OUT, -70.4, -70.2, 2.8, 3.0, ALLEY.z0, ALLEY.z1, 0x5a5e66);
  quad('stStaff', -70.15, 2.2, ALLEY.z0 + 0.6, 1, 0, 0.7, 0.35, null);
  bx(GLOW, -71, -70.6, 2.6, 2.75, ALLEY.z0 + 1.2, ALLEY.z1 - 1.2, 0xfff0d0);
  // 線路ぞいの遠くのビル
  for (let z = -230; z < 330; z += 17) { if ((z > -100 && z < -60) || (z > 60 && z < 96)) continue; const h = srnd(16, 46); bx(OUT, -205, -189, 0, h, z, z + 14, spick([0x4a4658, 0x5a5048, 0x3e4656])); for (let y = 4; y < h - 2; y += 4) bx(GLOW, -189.05, -188.95, y, y + 1.2, z + 1, z + 13, srand() < 0.6 ? 0xffe2a8 : 0x2a2838); }

  // ===== 行けない所との境目 =====
  for (const [z0, z1] of [[-91, -69], [68, 88], [104, 230]]) addVol(-71, -70, z0, z1, 80, 0, 'wall');

  // ===== レーダー用の形 =====
  ST_RADAR.push({ x0: H.x0 - 1, x1: H.x1, z0: H.z0 - 1, z1: H.z0 }, { x0: H.x0 - 1, x1: H.x1, z0: H.z1, z1: H.z1 + 1 }, { x0: H.x0 - 1, x1: H.x0, z0: H.z0, z1: H.z1 },
    ...facadeSegs.map(([a, b]) => ({ x0: -113, x1: -112, z0: a, z1: b })), { x0: -130, x1: -129, z0: H.z0, z1: -30 }, { x0: -130, x1: -129, z0: -14, z1: 14 }, { x0: -130, x1: -129, z0: 30, z1: H.z1 },
    ...PILLARS.map(([x, z]) => ({ x0: x - 0.75, x1: x + 0.75, z0: z - 0.75, z1: z + 0.75 })), { x0: -93.2, x1: -84.8, z0: -4.2, z1: 4.2 });

  // ===== まとめて描画に登録 =====
  const basic = (o = {}) => new THREE.MeshBasicMaterial({ vertexColors: true, ...o });
  flushBag(IN, basic({ color: 0xf0f0f0 }));
  flushBag(OUT, new THREE.MeshLambertMaterial({ vertexColors: true }));
  flushBag(GLOW, basic());
  flushBag('stLeaf', new THREE.MeshLambertMaterial({ vertexColors: true }));
  flushBag('sidewalk', PAVE_MAT);
  flushBag('props', new THREE.MeshLambertMaterial({ vertexColors: true }));
  flushBag('glow', basic());
  flushQuads('marks', new THREE.MeshBasicMaterial({ vertexColors: true, color: 0xb0b0b0, polygonOffset: true, polygonOffsetFactor: -1 }));
  flushQuads('stFloor', new THREE.MeshBasicMaterial({ map: ST_FLOOR_TEX, color: 0xe4e4e4 }));
  flushQuads('stCeil', new THREE.MeshBasicMaterial({ map: ST_CEIL_TEX, side: THREE.DoubleSide }));
  flushQuads('stLane', new THREE.MeshBasicMaterial({ map: ST_LANE_TEX, polygonOffset: true, polygonOffsetFactor: -1 }));
  flushQuads('stTact', new THREE.MeshBasicMaterial({ map: ST_TACT_TEX, color: 0xe8e8e8, polygonOffset: true, polygonOffsetFactor: -2 }));
  flushQuads('stPlatTop', new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -1 }));
  flushQuads('stAlley', new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -1 }));
  flushQuads('stLed', new THREE.MeshBasicMaterial({ map: ST_LED_TEX }));
  flushQuads('stGate', new THREE.MeshBasicMaterial({ map: ST_GATE_TEX }));
  flushQuads('stYel', new THREE.MeshBasicMaterial({ map: ST_YEL_TEX }));
  flushQuads('stLine', new THREE.MeshBasicMaterial({ map: ST_LINE_TEX }));
  flushQuads('stName', new THREE.MeshBasicMaterial({ map: ST_NAME_TEX }));
  flushQuads('stStaff', new THREE.MeshBasicMaterial({ map: ST_STAFF_TEX }));
  flushQuads('stAd', new THREE.MeshBasicMaterial({ map: ST_AD_TEX }));
  flushQuads('stInfo', new THREE.MeshBasicMaterial({ map: ST_INFO_TEX }));
  flushQuads('stSf', new THREE.MeshBasicMaterial({ map: SF_TEX, color: 0xe8e8e8 }));
  flushQuads('vend', new THREE.MeshBasicMaterial({ map: VEND_TEX }));
  QUADS.clear();
}

// ---------------------------------------------------------------------
//  電車(ときどき発着。手前の2本は止まっている間だけ壁になる)
// ---------------------------------------------------------------------
const TRAIN_LEN = 100, TRAIN_RUN = 320;
let TRAIN_T = 0;
function makeTrain(col) {
  const body = [], lit = [];
  const B = (arr, w, h, d, x, y, z, c) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); arr.push(colorize(g, c)); };
  for (let k = 0; k < 5; k++) {
    const zc = -TRAIN_LEN / 2 + 10 + k * 20;
    B(body, 3.0, 3.5, 19.6, 0, 9.35, zc, 0xd6d8dc); B(body, 2.7, 0.35, 19.4, 0, 7.45, zc, 0x2a2a2e);
    B(body, 3.04, 0.32, 19.6, 0, 8.55, zc, col); B(body, 3.04, 0.14, 19.6, 0, 11.0, zc, col);
    B(lit, 3.06, 1.0, 18.6, 0, 9.85, zc, 0xc8e0f4);
    for (const dz of [-7, -2.3, 2.3, 7]) { B(body, 3.07, 2.5, 1.3, 0, 9.1, zc + dz, 0xb8bcc2); B(lit, 3.09, 1.1, 0.5, 0, 9.65, zc + dz, 0xd8ecff); }
    B(body, 2.6, 0.35, 18, 0, 11.27, zc, 0xb0b4ba); B(body, 1.6, 0.4, 3, 0, 11.6, zc - 4, 0x9a9ea4); B(body, 1.6, 0.4, 3, 0, 11.6, zc + 4, 0x9a9ea4);
  }
  for (const s of [-1, 1]) { B(body, 3.02, 3.5, 0.3, 0, 9.35, s * (TRAIN_LEN / 2 - 0.1), 0x2a2e38); B(lit, 2.0, 0.9, 0.32, 0, 9.9, s * (TRAIN_LEN / 2 - 0.1), 0x8fb8d8); for (const x of [-0.95, 0.95]) B(lit, 0.4, 0.22, 0.34, x, 8.3, s * (TRAIN_LEN / 2 - 0.1), 0xfff4d0); }
  const grp = new THREE.Group();
  grp.add(new THREE.Mesh(mergeGeometries(body, false), new THREE.MeshLambertMaterial({ vertexColors: true })));
  grp.add(new THREE.Mesh(mergeGeometries(lit, false), new THREE.MeshBasicMaterial({ vertexColors: true })));
  scene.add(grp); return grp;
}
for (const T of ST_TRACKS) {
  T.mesh = makeTrain(T.col); T.mesh.position.x = T.x; T.z = null;
  if (T.cover) addVol(T.x - 1.5, T.x + 1.5, -55, 55, (x, z) => (T.z !== null && Math.abs(z - T.z) < TRAIN_LEN / 2 ? 11.2 : 0), 7.3, 'train');
}
function trainZ(T, i, t, ev) {
  if (i === 1 && ev && ev.id === 'last') {
    const e = EVENTS.last.dur - ev.t;
    return e < 9 ? -T.dir * TRAIN_RUN * (1 - e / 9) ** 2 : 0;
  }
  const tau = (((t + T.off) % T.P) + T.P) % T.P;
  if (tau < 9) return -T.dir * TRAIN_RUN * (1 - tau / 9) ** 2;
  if (tau < 21) return 0;
  if (tau < 30) return T.dir * TRAIN_RUN * ((tau - 21) / 9) ** 2;
  return null;
}
function updateTrains(dt, t, ev) {
  TRAIN_T = t === undefined || t === null ? TRAIN_T + dt : t;
  ST_TRACKS.forEach((T, i) => {
    T.z = trainZ(T, i, TRAIN_T, ev);
    T.mesh.visible = T.z !== null;
    if (T.z !== null) T.mesh.position.z = T.z;
  });
}
updateTrains(0, 0);

// ---------------------------------------------------------------------
//  CPUの道案内(ロータリー・コンコース・改札・階段・ホーム・秘密の道)
// ---------------------------------------------------------------------
{
  const N = (x, z, y = 0) => addNode(x, z, y);
  const RW1 = N(-102, -22), RW2 = N(-102, 0), RW3 = N(-102, 22), RE1 = N(-75, -22), RE2 = N(-75, 0), RE3 = N(-75, 22);
  link(RW1, RW2); link(RW2, RW3); link(RE1, RE2); link(RE2, RE3); link(RW1, RE1); link(RW3, RE3);
  link(RE2, GRIDN[0][2]); link(RE1, GRIDN[0][2]); link(RE3, GRIDN[0][2]);
  const E1 = N(-110, -25), E2 = N(-110, 0), E3 = N(-110, 25), C1 = N(-119, -25), C2 = N(-119, 0), C3 = N(-119, 25);
  link(RW1, E1); link(RW2, E2); link(RW3, E3); link(E1, C1); link(E2, C2); link(E3, C3); link(C1, C2); link(C2, C3);
  const gate = (zc, Cn) => { const a = N(-126, zc), b = N(-133, zc); link(Cn, a); link(a, b); return b; };
  const P1 = gate(-22, C1), P2 = gate(22, C3);
  const bot1 = N(-133, -37), sb1 = N(-136.25, -37), st1 = N(-136.25, -9, ST_F2), bot2 = N(-133, 37), sb2 = N(-136.25, 37), st2 = N(-136.25, 9, ST_F2);
  link(P1, bot1); link(bot1, sb1); link(sb1, st1); link(P2, bot2); link(bot2, sb2); link(sb2, st2);
  const pm = N(-133.3, 0, ST_F2), pe1 = N(-132.6, -16, ST_F2), pn1 = N(-133.3, -28, ST_F2), pn2 = N(-133.3, -56, ST_F2);
  const pe2 = N(-132.6, 16, ST_F2), ps1 = N(-133.3, 28, ST_F2), ps2 = N(-133.3, 55, ST_F2);
  const t1e = N(-132.8, -9.5, ST_F2), t2e = N(-132.8, 9.5, ST_F2);
  link(st1, pm); link(pm, st2); link(st1, t1e); link(t1e, pe1); link(pe1, pn1); link(pn1, pn2); link(st2, t2e); link(t2e, pe2); link(pe2, ps1); link(ps1, ps2);
  const cw0 = N(-132.4, 59, ST_F2), cw1 = N(-112.8, 59, ST_F2), s2b = N(-91, 59), al = N(-72, 59), street = N(-64, 59);
  link(ps2, cw0); link(cw0, cw1); link(cw1, s2b); link(s2b, al); link(al, street); link(street, GRIDN[0][3]); link(street, GRIDN[0][4]);
  NODES.special.station = [pm, pn2, ps2, C2, RW2];
  NODES.special.platform = [pm, pn1, ps1];
}
function stationPoint() {
  for (let k = 0; k < 40; k++) {
    const r = Math.random();
    let x, z, y;
    if (r < 0.55) { x = rand(ST_PLAT.x0 + 1, ST_PLAT.x1 - 1); z = rand(ST_PLAT.z0 + 2, ST_PLAT.z1 - 2); y = ST_F2; }
    else if (r < 0.85) { x = rand(-150, -114); z = rand(-44, 44); y = 0; }
    else { x = rand(-110, -72); z = rand(-30, 30); y = surfaceAt(x, z, 1); }
    if (ST_HOLES.some((h) => inRect(x, z, h, 0.6)) || ST_STAIRS.some((S) => inRect(x, z, S, 0.8))) continue;
    if (Math.abs(surfaceAt(x, z, y + 0.3) - y) > 0.3) continue;
    if (volsIn(x - 1, x + 1, z - 1, z + 1).some((v) => inRect(x, z, v, 0.7) && v.tag !== 'ceil' && v.tag !== 'deck' && v.tag !== 'sw' && v.tag !== 'train' && topAt(v, x, z) > y + 0.3 && v.y0 < y + 1.8)) continue;
    return { x, z, y };
  }
  return { x: -133.5, z: 0, y: ST_F2 };
}
BOUND.x0 = ST_HALL.x0 - 1;
