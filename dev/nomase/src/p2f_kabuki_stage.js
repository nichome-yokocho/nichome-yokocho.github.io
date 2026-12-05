
// =====================================================================
//  歌舞伎町タワーステージ(x+4800 に作る)。北 = -Z、東(+X)にシネシティ広場
//  1F:屋外貫通通路・クレーンゲームの迷路・ホテルエントランス
//  2F:ガチャガチャの迷路「nanco TOKYO」・フードホール「新宿カブ吉hall」(KABUKI CAFE)
//  3F:ゲームセンター(BIG CRANE)  4F:ホテル受付・展示室  5F:Y PLACE と屋外テラスのプール
//  6F・7F:映画館 KABU CINEMAS(大きなスクリーンと段々の座席)
//  西にエスカレーター(1→7F)、真ん中にエレベーター2基、北東と南東の端に階段。3〜5F は吹き抜け
// =====================================================================
const KX = 4800, KFL = 7, KLV = [0, 8, 16, 24, 32, 43, 54], KTOP = 62;
const KL = (j) => (j >= KFL ? KTOP : KLV[Math.max(0, j)]);
const KH = (j) => KL(j + 1) - KL(j);
const K_YP = 3, K_OBS = 6; // 4F:Y PLACE(プール)、7F:展望フロア。映画館は5F・6F
const K_B = { x0: 0, x1: 64, z0: 0, z1: 80 };
const K_ATR = { x0: 30, x1: 50, z0: 30, z1: 50 };
// エレベーター:南の外壁ぞいに大きいかご2基(数人乗れる。南はガラスで新宿の景色が見える)
const K_SHAFTS = [{ x0: 19, x1: 24, z0: 74.6, z1: 79.6 }, { x0: 26, x1: 31, z0: 74.6, z1: 79.6 }];
const K_EWALLS = [{ x0: 18.4, x1: 19, z0: 74.4, z1: 80 }, { x0: 24, x1: 26, z0: 74.4, z1: 80 }, { x0: 31, x1: 31.6, z0: 74.4, z1: 80 }];
const K_TERR = { x0: 64, x1: 72, z0: 42, z1: 78 }; // 4F の屋外テラス
const K_DECK = { x0: 64, x1: 74, z0: 12, z1: 24 }; // 広場から外のエスカレーターで上がる2Fのデッキ
const K_STAGEZ = { x0: 76, x1: 90, z0: 54, z1: 70 }; // 広場の屋外ステージ
const K_PLZ = { x0: 65, x1: 112, z0: -6, z1: 86 };
const K_GACHA = { x0: 2, z0: 1, cell: 3.2, C: 14, R: 8 };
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
    if (ev) { K_FLIGHTS.push({ kind: 'stair', x0: 53.8, x1: 57.4, zb: 3 + dz, zt: 15 + dz, y0, y1, railL: true }); K_HOLES[f + 1].push({ x0: 53.6, x1: 57.45, z0: 10 + dz, z1: 15 + dz, open: 'z1' }); }
    else { K_FLIGHTS.push({ kind: 'stair', x0: 57.8, x1: 61.4, zb: 15 + dz, zt: 3 + dz, y0, y1, railR: true }); K_HOLES[f + 1].push({ x0: 57.75, x1: 61.6, z0: 3 + dz, z1: 8 + dz, open: 'z0' }); }
  }
}
// 広場から2Fのデッキへ直接上がる外のエスカレーターと階段
K_FLIGHTS.push({ kind: 'stair', x0: 67, x1: 70.6, zb: 46, zt: 24, y0: 0, y1: KL(1), railL: true, out: true }, { kind: 'mrail', x0: 70.6, x1: 70.8, zb: 46, zt: 24, y0: 0, y1: KL(1) }, { kind: 'esc', x0: 70.8, x1: 72.6, zb: 46, zt: 24, y0: 0, y1: KL(1), railR: true, out: true });
for (let j = 1; j < KFL; j++) { K_HOLES[j].push(...K_SHAFTS.map((s) => ({ ...s, shaft: true }))); if (j >= 2 && j <= 3) K_HOLES[j].push({ ...K_ATR, atr: true }); }
const kRamp = (S, z) => S.y0 + (S.y1 - S.y0) * clamp((z - S.zb) / (S.zt - S.zb), 0, 1);
const kFloorOf = (y) => { y = y || 0; for (let j = KFL - 1; j > 0; j--) if (y >= KL(j) - 1.5) return j; return 0; };
const kNearStage = (p) => p.x - KX > 70 && p.x - KX < 104 && p.z > 44 && p.z < 80 && (p.y || 0) < 3;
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
  // 外観:下の低層部はピンクベージュのうろこ模様、上はガラスのタワー(段ごとに白い波の帯)
  const POD_T = repT(canvasTex(256, 256, (g) => {
    g.fillStyle = '#c8a49a'; g.fillRect(0, 0, 256, 256);
    for (let r = 0; r < 9; r++) for (let c = 0; c < 9; c++) { const x = c * 32 + (r % 2) * 16, y = r * 30; const gr = g.createRadialGradient(x, y + 8, 2, x, y + 8, 18); gr.addColorStop(0, '#e8cfc4'); gr.addColorStop(1, '#b08a80'); g.fillStyle = gr; g.beginPath(); g.arc(x, y + 10, 15, Math.PI, 0); g.lineTo(x + 15, y + 26); g.arc(x, y + 26, 15, 0, Math.PI, true); g.fill(); g.strokeStyle = 'rgba(120,80,70,.5)'; g.stroke(); }
  }));
  const TOWER2_T = repT(canvasTex(128, 128, (g) => {
    g.fillStyle = '#9ab8d8'; g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const x = i * 32 + 4, y = j * 64 + 6; const gr = g.createLinearGradient(x, 0, x + 24, 0); gr.addColorStop(0, '#5a86b8'); gr.addColorStop(0.5, '#cfe4f8'); gr.addColorStop(1, '#4a76a8'); g.fillStyle = gr; g.beginPath(); g.roundRect ? g.roundRect(x, y, 24, 54, 8) : g.rect(x, y, 24, 54); g.fill(); if (srand() < 0.25) { g.fillStyle = 'rgba(255,236,190,.55)'; g.fillRect(x + 3, y + 6, 18, 42); } }
  }));
  const WAVE_T = repT(canvasTex(256, 64, (g) => {
    g.clearRect(0, 0, 256, 64); g.fillStyle = 'rgba(245,250,255,.95)';
    g.beginPath(); g.moveTo(0, 64); for (let x = 0; x <= 256; x += 4) g.lineTo(x, 34 - Math.abs(Math.sin(x / 256 * Math.PI * 4)) * 30 + Math.sin(x * 0.7) * 2); g.lineTo(256, 64); g.fill();
    g.fillStyle = 'rgba(200,225,250,.6)'; g.fillRect(0, 50, 256, 14);
  }));
  const OBSF_T = repT(canvasTex(128, 128, (g) => { g.fillStyle = '#d8c8b0'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#cbb9a0'; for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) if ((i + j) % 2) g.fillRect(i * 64, j * 64, 64, 64); g.fillStyle = '#b8a68e'; g.fillRect(0, 63, 128, 2); g.fillRect(63, 0, 2, 128); }));
  const OBSC_T = repT(canvasTex(128, 128, (g) => { g.fillStyle = '#e8e0d4'; g.fillRect(0, 0, 128, 128); const gr = g.createRadialGradient(64, 64, 2, 64, 64, 16); gr.addColorStop(0, '#fffaf0'); gr.addColorStop(1, 'rgba(232,224,212,0)'); g.fillStyle = gr; g.fillRect(48, 48, 32, 32); }));
  const PWOOD_T = repT(canvasTex(64, 128, (g) => { g.fillStyle = '#8a6a4a'; g.fillRect(0, 0, 64, 128); for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#7a5a3a' : '#9a7a58'; g.fillRect(i * 8, 0, 7, 128); } }));
  const FRAME_T = canvasTex(512, 128, (g) => {
    ['#d84a3a', '#2a6ad8', '#e8c83a', '#3a9a6a', '#b84ad8', '#ff8a3a', '#1a1a2a', '#e86aa8'].forEach((col, k) => {
      const x = k * 64; g.fillStyle = '#f4efe6'; g.fillRect(x, 0, 64, 128); g.fillStyle = '#c8b898'; g.fillRect(x + 2, 2, 60, 124); g.fillStyle = '#fbf8f2'; g.fillRect(x + 6, 6, 52, 116);
      g.fillStyle = col; g.fillRect(x + 12, 14, 40, 70); g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.arc(x + 32, 48, 10 + (k % 3) * 4, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#333'; g.fillRect(x + 14, 92, 36, 4); g.fillRect(x + 18, 100, 28, 3);
    });
  });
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
  const PTITLE = ['二丁目の夜明け', '終電を逃して', '歌舞伎町ゾンビ', '恋するテキーラ', '新宿デッドヒート', 'ネオンの彼方へ', 'ハイボール大作戦', 'シャンパンタワー'];
  const POSTER_T = canvasTex(1024, 192, (g) => {
    PTITLE.forEach((t, k) => {
      const x = k * 128, c1 = ['#ff4f7a', '#2a3a8a', '#1a1a1a', '#ff9a3a', '#c83a3a', '#7a3fff', '#2a8a6a', '#e8c83a'][k], c2 = ['#2a0a3a', '#ffb070', '#7aff6a', '#ff3a8a', '#1a1a2a', '#26e8ff', '#ffe66a', '#3a1a4a'][k];
      const gr = g.createLinearGradient(x, 0, x, 192); gr.addColorStop(0, c1); gr.addColorStop(1, c2); g.fillStyle = gr; g.fillRect(x, 0, 128, 192);
      g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.arc(x + 64, 92, 34 + (k % 3) * 6, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.ellipse(x + 64, 80, 14, 18, 0, 0, Math.PI * 2); g.fill(); g.fillRect(x + 46, 98, 36, 40);
      g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; fitText(g, t, x + 64, 158, 116, 18, FONT, '900'); g.font = `700 9px ${FONT}`; g.fillText('KABU CINEMAS', x + 64, 180); g.fillStyle = '#ffe66a'; g.font = `900 12px ${FONT}`; g.fillText('NOW SHOWING', x + 64, 16);
    });
  });
  const posterUV = (k) => [(k % 8) / 8, 0, (k % 8 + 1) / 8, 1];
  const gachaUV = (k) => [k / 4, 0, (k + 1) / 4, 1];
  const NEONS = [['新宿カブ吉hall', '#ffd23a'], ['KABUKI CAFE', '#ff4fb8'], ['nanco TOKYO', '#ffffff'], ['BIG CRANE', '#26e8ff'], ['クレーンゲーム', '#ff4fd8'], ['ガチャ天国', '#ffd23a'], ['GAME ZONE', '#26e8ff'], ['HOTEL MOVE', '#ffe0a0'],
    ['Y PLACE', '#ffffff'], ['KABU CINEMAS', '#ffd23a'], ['THEATER 1', '#ffffff'], ['THEATER 2', '#ffffff'], ['THEATER 3', '#ffffff'], ['THEATER 4', '#ffffff'], ['THEATER 5', '#ffffff'], ['THEATER 6', '#ffffff'],
    ['焼肉', '#ff5a3a'], ['餃子', '#ffd23a'], ['ラーメン', '#ff4f7a'], ['たこ焼き', '#ffa23a'], ['もつ焼', '#ff5a3a'], ['中華', '#ff3a3a'], ['LIVE STAGE', '#ff4fd8'], ['歌舞伎町タワー', '#ffffff'],
    ['ELEVATOR', '#9ad8ff'], ['STAIRS 階段', '#7aff9a'], ['EXIT', '#7aff9a'], ['PRIZE', '#ffd23a'], ['POOL', '#26e8ff'], ['LOUNGE', '#ffe0a0'], ['1F', '#ffffff'], ['2F', '#ffffff'], ['3F', '#ffffff'], ['4F', '#ffffff'],
    ['5F', '#ffffff'], ['6F', '#ffffff'], ['7F', '#ffffff'], ['飲み放題', '#ff4fb8'], ['カラオケ', '#26e8ff'], ['ネオン横丁', '#ff4fd8'], ['FIRST STAGE', '#ffd23a'], ['ホテル受付 RECEPTION', '#ffe0a0'], ['KABUKICHO TOWER', '#f4e8d8'], ['展望フロア OBSERVATION', '#ffe0a0'], ['ポップコーン', '#ffd23a'], ['TICKET チケット', '#26e8ff'], ['POPCORN & DRINK', '#ffd23a'], ['GOODS グッズ', '#ff4fd8'], ['NOW SHOWING', '#ffffff'], ['POOL BAR', '#26e8ff'], ['MUSIC GAME', '#ff4fd8'], ['SKY RESTAURANT 天空', '#ffe0a0'], ['BAR', '#ffd23a'], ['WINE', '#ff6a8a']];
  const NN = NEONS.length;
  const NEON_T = canvasTex(512, 80 * NN, (g) => {
    NEONS.forEach(([t, col], k) => {
      const y = k * 80; g.clearRect(0, y, 512, 80); g.textAlign = 'center'; g.textBaseline = 'middle';
      glowText(g, col, 16, () => { g.fillStyle = col; fitText(g, t, 256, y + 42, 480, 56, FONT, '900'); });
    });
  });
  const NI = (t) => NEONS.findIndex((n) => n[0] === t);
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
  for (const [x, z] of [[78, 4], [88, 4], [96, 82], [72, 80], [100, -2]]) { V(x - 0.4, x + 0.4, z - 0.4, z + 0.4, 5, 0, 'pole'); cyl(OUT, 0.22, 0.3, 4.4, x, 2.2, z, 0x5a4030, 6); const t = new THREE.IcosahedronGeometry(2.3, 0); t.translate(x, 5.6, z); bag('kLeaf', colorize(t, 0x3a7a3e)); }
  for (const [x, z] of [[84, 20], [84, 34], [84, 44]]) solid(R(x - 1.6, x + 1.6, z - 0.5, z + 0.5), 0, 0.55, 0x8a5a3a, 'bench', OUT);
  for (const [x, z] of [[70, 10], [94, 10], [70, 70], [94, 40]]) { V(x - 0.15, x + 0.15, z - 0.15, z + 0.15, 6, 0, 'pole'); cyl(OUT, 0.1, 0.14, 6, x, 3, z, 0x5a5e66, 6); bx(GLOW, x - 0.5, x + 0.5, 6.0, 6.3, z - 0.5, z + 0.5, 0xfff2c8); }
  // 遠くの新宿の高層ビル
  {
    const lit = [];
    for (const [x, z, s, h] of [[-120, -100, 30, 140], [-140, 60, 34, 170], [230, -80, 30, 120], [240, 60, 36, 150], [60, -220, 40, 180], [-40, 260, 30, 130], [150, 240, 34, 160], [-200, -10, 40, 200],
      [-110, 150, 26, 120], [-170, 120, 30, 190], [-230, 40, 36, 230], [-200, -120, 30, 160], [-90, -200, 28, 130], [20, -260, 34, 150], [180, -160, 30, 110], [300, 10, 40, 140], [120, 300, 30, 120], [-120, 300, 28, 100]]) {
      addBuildingBox(spick([FACADES[0], FACADES[1], FACADES[3], FACADES[5]]), x - s / 2, x + s / 2, z - s / 2, z + s / 2, h);
      const g = new THREE.BoxGeometry(2, 3, 2); g.translate(x, h + 1.5, z); lit.push(colorize(g, 0xff3030));
    }
    { // 繭のような形の高層ビル
      const pts = []; for (let k = 0; k <= 16; k++) { const t = k / 16; pts.push(new THREE.Vector2(14 * Math.sin(Math.PI * Math.min(1, t * 1.05)) ** 0.8 + 2, t * 200)); }
      const g = new THREE.LatheGeometry(pts, 20); g.translate(-160, 0, 0); scene.add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: 0x5a7aa8 })));
      const w = new THREE.Mesh(new THREE.LatheGeometry(pts.map((v) => new THREE.Vector2(v.x + 0.3, v.y)), 10), new THREE.MeshBasicMaterial({ color: 0xd8e8ff, wireframe: true })); w.position.x = -160; scene.add(w);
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
  const PT = KL(K_OBS); // 低層部(うろこ模様)の上の端。その上は展望フロアのガラス
  quad('kPod', 32, PT / 2, -1.05, 0, -1, 66.1, PT, [0, 0, 66 / 8, PT / 8]);
  quad('kPod', -1.05, PT / 2, 40, -1, 0, 82.1, PT, [0, 0, 82 / 8, PT / 8]);
  for (const [a, b] of [[-1.05, 18.4], [31.6, 65.05]]) quad('kPod', (a + b) / 2, PT / 2, 81.05, 0, 1, b - a, PT, [a / 8, 0, b / 8, PT / 8]);
  for (let j = 1; j < K_OBS; j++) {
    const y0 = KL(j), y1 = KL(j + 1);
    const segs = j === 1 ? [[-1, 16], [22, 81]] : j === K_YP ? [[-1, 48], [54, 66], [72, 81]] : [[-1, 81]];
    for (const [a, b] of segs) quad('kPod', 65.05, (y0 + y1) / 2, (a + b) / 2, 1, 0, b - a, y1 - y0, [a / 8, y0 / 8, b / 8, y1 / 8]);
  }
  quad('kPod', 65.05, KL(1) / 2, 9, 1, 0, 20, KL(1), [0, 0, 2.5, 1]);
  // 南のエレベーターのガラスの壁(外からかごが見える)
  bx(GL, 18.4, 31.6, 0, KTOP, 80.6, 80.8, 0x8ad0ff); for (const x of [18.4, 25, 31.6]) bx(OUT, x - 0.15, x + 0.15, 0, KTOP, 80.5, 81.1, 0x3a3e48);
  for (let j = 1; j <= KFL; j++) bx(OUT, 18.4, 31.6, KL(j) - 0.5, KL(j), 80.5, 81.1, 0x3a3e48);
  // 東の面:左に大型ビジョン、右に3つのアーチ、上に KABUKICHO TOWER の文字
  quad('kVision', 65.12, 18, 20, 1, 0, 34, 17, null);
  bx(OUT, 65.05, 65.4, 9, 9.5, 2.5, 37.5, 0x2a2a30); bx(OUT, 65.05, 65.4, 26.5, 27, 2.5, 37.5, 0x2a2a30);
  {
    const am = new THREE.MeshBasicMaterial({ color: 0x1a2030 }), fm = new THREE.MeshBasicMaterial({ color: 0xe8d0c4 }), gm = new THREE.MeshBasicMaterial({ color: 0xffc890 });
    for (const zc of [47, 59, 71]) {
      const r = 5, yb = 9, yt = 28;
      const rect = new THREE.Mesh(new THREE.PlaneGeometry(2 * r, yt - yb), am); rect.rotation.y = Math.PI / 2; rect.position.set(65.14, (yb + yt) / 2, zc); scene.add(rect);
      const top = new THREE.Mesh(new THREE.CircleGeometry(r, 24, 0, Math.PI), am); top.rotation.y = Math.PI / 2; top.position.set(65.14, yt, zc); scene.add(top);
      const ring = new THREE.Mesh(new THREE.RingGeometry(r, r + 0.7, 24, 1, 0, Math.PI), fm); ring.rotation.y = Math.PI / 2; ring.position.set(65.16, yt, zc); scene.add(ring);
      for (let y = yb + 3; y < yt; y += 4) bx(OUT, 65.12, 65.2, y, y + 0.12, zc - r, zc + r, 0x3a3e48);
      for (const y of [yb + 6, yb + 12]) { const l = new THREE.Mesh(new THREE.PlaneGeometry(2 * r - 1, 0.25), gm); l.rotation.y = Math.PI / 2; l.position.set(65.17, y, zc); scene.add(l); }
    }
  }
  neon(42, 65.2, 32.5, 40, 1, 0, 32);
  // 低層部の屋上(緑)とタワー
  floorQuad('kRoof', -1.05, -1.05, 65.05, 81.05, KTOP + 0.62, [0, 0, 8, 10]);
  for (const [x0, x1, z0, z1] of [[-1, 65, -1, 2], [-1, 65, 78, 81], [-1, 2, -1, 81], [62, 65, -1, 81]]) { bx(OUT, x0, x1, KTOP + 0.6, KTOP + 1.2, z0, z1, 0x3a3640); for (let k = 0; k < 6; k++) { const t = new THREE.IcosahedronGeometry(0.9, 0); t.translate(x0 + (x1 - x0) * (k + 0.5) / 6, KTOP + 1.6, z0 + (z1 - z0) * (k + 0.5) / 6); bag('kLeaf', colorize(t, 0x3a7a3e)); } }
  for (const [x0, x1, z0, z1, y0, y1] of [[5, 59, 7, 73, KTOP + 1, 140], [9, 55, 11, 69, 140, 205]]) {
    shell('kTower', x0, x1, y0, y1, z0, z1, 8);
    for (const [nx, nz, cx, cz, w] of [[0, -1, (x0 + x1) / 2, z0 - 0.15, x1 - x0], [0, 1, (x0 + x1) / 2, z1 + 0.15, x1 - x0], [-1, 0, x0 - 0.15, (z0 + z1) / 2, z1 - z0], [1, 0, x1 + 0.15, (z0 + z1) / 2, z1 - z0]]) quad('kWave', cx, y1 - 5, cz, nx, nz, w, 10, [0, 0, w / 16, 1]);
  }
  neon(23, 32, KTOP + 8, 6.8, 0, -1, 30);
  // ---------------- 床・天井(各階) ----------------
  const FL_KEY = ['kFloor', 'kCarpet', 'kFloor', 'kWoodF', 'kCarpet', 'kCarpet', 'kObsF'];
  for (let j = 0; j < KFL; j++) {
    const y = KL(j), hs = K_HOLES[j];
    const area = j === 0 ? [R(0, 64, 28, 80), R(49, 64, 0, 18)] : [R(0, 64, 0, 80)];
    if (j > 0) for (const r of subRects(R(0, 64, 0, 80), hs)) V(r.x0, r.x1, r.z0, r.z1, y, y - 0.5, 'ceil');
    for (const a of area) for (const r of subRects(a, hs)) floorQuad(FL_KEY[j], r.x0, r.z0, r.x1, r.z1, y + 0.02, [r.x0 / 4, r.z0 / 4, r.x1 / 4, r.z1 / 4]);
    for (const r of subRects(R(0, 64, 0, 80), K_HOLES[j + 1] || [])) floorQuad(j === K_OBS ? 'kObsC' : 'kCeil', r.x0, r.z0, r.x1, r.z1, KL(j + 1) - 0.52, [r.x0 / 5, r.z0 / 5, r.x1 / 5, r.z1 / 5]);
    // 天井のネオンライン
    if (j !== K_OBS) for (let x = 6; x < 64; x += 12) bx(GLOW, x - 0.12, x + 0.12, KL(j + 1) - 0.62, KL(j + 1) - 0.54, 2, 78, j % 2 ? 0xff4fd8 : 0x26e8ff);
  }
  floorQuad('kAsph', 0, 18, 64, 28, 0.02, [0, 3, 10, 5]);
  V(0, 64, 0, 80, KTOP + 0.6, KTOP, 'ceil');
  // 外壁(西・北・南は壁。南のエレベーターの所はガラス。東は1Fがガラスと入口、2Fはデッキ、4Fはテラスへの出口。7Fは四方ガラスの展望フロア)
  const glassW = (r, y0, y1, col = 0x9a4fd8) => { V(r.x0, r.x1, r.z0, r.z1, y1, y0, 'glass'); bx(GL, (r.x0 + r.x1) / 2 - 0.15, (r.x0 + r.x1) / 2 + 0.15, y0, y1, r.z0, r.z1, col); };
  for (let j = 0; j < KFL; j++) {
    const y0 = KL(j), y1 = KL(j + 1) - 0.5;
    if (j === K_OBS) {
      for (const r of [R(-1, 0, -1, 81), R(64, 65, -1, 81)]) { glassW(r, y0, y1, 0xbfe0f8); for (let z = 0; z <= 80; z += 5) bx(OUT, r.x0 + 0.3, r.x1 - 0.3, y0, y1, z - 0.2, z + 0.2, 0x2a2a30); }
      for (const r of [R(-1, 65, -1, 0), R(-1, 65, 80, 81)]) { V(r.x0, r.x1, r.z0, r.z1, y1, y0, 'glass'); bx(GL, r.x0, r.x1, y0, y1, r.z0 + 0.35, r.z1 - 0.35, 0xbfe0f8); for (let x = 0; x <= 64; x += 5) bx(OUT, x - 0.2, x + 0.2, y0, y1, r.z0 + 0.3, r.z1 - 0.3, 0x2a2a30); }
      for (const [x0, x1, z0, z1] of [[0.4, 0.55, 0, 80], [63.45, 63.6, 0, 80], [0, 64, 0.4, 0.55], [0, 64, 79.45, 79.6]]) bx(GLOW, x0, x1, y0 + 1.0, y0 + 1.08, z0, z1, 0xc8a050);
      continue;
    }
    solid(R(-1, 0, -1, 81), y0, y1, DARK); solid(R(-1, 65, -1, 0), y0, y1, DARK); solid(R(-1, 18.4, 80, 81), y0, y1, DARK); solid(R(31.6, 65, 80, 81), y0, y1, DARK);
    V(18.4, 31.6, 80, 81, y1, y0, 'glass');
    for (const r of K_EWALLS) solid(r, y0, y1, DARK2);
    if (j === 0) {
      solid(R(64, 65, 0, 18), y0, y1, DARK);
      for (const [a, b] of [[28, 36], [42, 66], [72, 80]]) { V(64, 65, a, b, y1, y0, 'glass'); bx(GL, 64.3, 64.7, y0, y1, a, b, 0x9a4fd8); bx(GLOW, 64.2, 64.8, y0 + 4.4, y0 + 4.6, a, b, 0xff4fd8); K_RADAR.floors[0].push(kAbs(R(64, 65, a, b))); }
      neon(26, 64.9, 4.4, 39, 1, 0, 3); neon(26, 64.9, 4.4, 69, 1, 0, 3);
    } else if (j === 1 || j === K_YP) {
      const gaps = j === 1 ? [[16, 22]] : [[48, 54], [66, 72]];
      let z = 0; for (const [a, b] of gaps) { solid(R(64, 65, z, a), y0, y1, DARK); bx(GLOW, 64, 65, y0 + 3.0, y0 + 3.2, a, b, 0x26e8ff); z = b; } solid(R(64, 65, z, 80), y0, y1, DARK);
    } else solid(R(64, 65, 0, 80), y0, y1, DARK);
    for (let z = 4; z < 78; z += 8) bx(GLOW, 0.02, 0.08, y0 + 0.3, y1 - 0.4, z - 0.06, z + 0.06, (z / 8) % 2 ? 0xff4fd8 : 0x26e8ff);
  }
  // 2F の外のデッキ(外のエスカレーターの上)とガラスの屋根
  {
    const D = K_DECK, y = KL(1);
    V(D.x0, D.x1, D.z0, D.z1, y, y - 0.5, 'ceil'); bx(OUT, D.x0, D.x1, y - 0.5, y, D.z0, D.z1, 0x8a8e96); floorQuad('kTile', D.x0, D.z0, D.x1, D.z1, y + 0.02, [0, 0, 2, 2]);
    for (const r of [R(D.x1 - 0.2, D.x1, D.z0, D.z1), R(D.x0, D.x1, D.z0, D.z0 + 0.2), R(D.x0, 66.85, D.z1 - 0.2, D.z1), R(72.75, D.x1, D.z1 - 0.2, D.z1)]) { V(r.x0, r.x1, r.z0, r.z1, y + 1.2, y, 'rail'); bx(GL, r.x0, r.x1, y, y + 1.1, r.z0, r.z1, 0xbfe0f8); bx(OUT, r.x0 - 0.03, r.x1 + 0.03, y + 1.1, y + 1.18, r.z0 - 0.03, r.z1 + 0.03, 0xd8d8de); }
    for (const [x, z] of [[73.4, 12.6], [73.4, 23.4]]) { V(x - 0.3, x + 0.3, z - 0.3, z + 0.3, y, 0, 'pole'); bx(OUT, x - 0.3, x + 0.3, 0, y - 0.5, z - 0.3, z + 0.3, 0xe8e8ec); }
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
    if (S.out && S.kind === 'esc') { shear(GL, 66.4, 73.2, S, 3.2, 3.32, 0xd8f0ff); for (const z of [28, 36, 44]) { const yy = kRamp(S, z); for (const x of [66.5, 73.0]) bx(OUT, x - 0.12, x + 0.12, 0, yy + 3.25, z - 0.12, z + 0.12, 0xe8e8ec); } }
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
  // 最上階(7F)への階段・エスカレーターは横に落ちないよう、ガラスの壁で天井までふさぐ
  { const y0 = KL(K_OBS - 1), y1 = KL(K_OBS);
    const tallGlass = (r, a, b) => { V(r.x0, r.x1, r.z0, r.z1, b, a, 'glass'); bx(GL, r.x0, r.x1, a, b, r.z0, r.z1, 0x8a4fd8); bx(GLOW, r.x0 - 0.02, r.x1 + 0.02, b - 0.08, b, r.z0, r.z1, 0x26e8ff); };
    for (const h of K_HOLES[K_OBS]) if (!h.shaft) { tallGlass(R(h.x0 - 0.15, h.x0, h.z0, h.z1), y1, KTOP); tallGlass(R(h.x1, h.x1 + 0.15, h.z0, h.z1), y1, KTOP); if (h.open === 'z0') tallGlass(R(h.x0 - 0.15, h.x1 + 0.15, h.z1, h.z1 + 0.15), y1, KTOP); else tallGlass(R(h.x0 - 0.15, h.x1 + 0.15, h.z0 - 0.15, h.z0), y1, KTOP); }
    for (const S of K_FLIGHTS) if (S.y1 === y1 && S.kind !== 'mrail') { const [z0, z1] = zr(S); if (S.railL) tallGlass(R(S.x0 - 0.3, S.x0 - 0.15, z0, z1), y0, y1); if (S.railR) tallGlass(R(S.x1 + 0.15, S.x1 + 0.3, z0, z1), y0, y1); } }
  for (let j = 0; j < KFL; j++) { neon(24, 25, KL(j) + 3.6, 74.3, 0, -1, 6); neon(30 + j, 10, KL(j) + 4.6, 31.5, 0, 1, 3); neon(25, 50.8, KL(j) + 3.2, 9, -1, 0, 4); neon(25, 50.8, KL(j) + 3.2, 69, -1, 0, 4); }

  // ---------------- エレベーター(2基。数人乗れる大きなかご。奥はガラスで新宿の景色) ----------------
  K_SHAFTS.forEach((sh, i) => {
    const e = { ...sh, y: 0, off: i * 22.2, doors: [] }, W = sh.x1 - sh.x0, Dp = sh.z1 - sh.z0;
    V(sh.x0 + 0.05, sh.x1 - 0.05, sh.z0 + 0.05, sh.z1 - 0.05, () => e.y, -1, 'elev');
    const cab = new THREE.Group();
    const add = (geo, col, x, y, z, o = {}) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: col, ...o })); m.position.set(x, y, z); cab.add(m); return m; };
    add(new THREE.BoxGeometry(W - 0.1, 0.3, Dp - 0.1), 0x4a4a52, 0, -0.15, 0);
    add(new THREE.BoxGeometry(W - 0.1, 0.12, Dp - 0.1), 0xffb070, 0, 3.0, 0);
    for (const sx of [-1, 1]) { add(new THREE.BoxGeometry(0.08, 2.9, Dp - 0.2), 0xb8bcc4, sx * (W / 2 - 0.1), 1.45, 0); add(new THREE.BoxGeometry(0.06, 0.06, Dp - 0.6), 0x3a3a40, sx * (W / 2 - 0.25), 0.95, 0); }
    add(new THREE.BoxGeometry(W - 0.3, 0.9, 0.06), 0xb8bcc4, 0, 0.45, Dp / 2 - 0.1);
    add(new THREE.BoxGeometry(W - 0.3, 2.0, 0.04), 0xcfe8ff, 0, 1.9, Dp / 2 - 0.1, { transparent: true, opacity: 0.25, depthWrite: false });
    add(new THREE.BoxGeometry(0.25, 2.0, 0.08), 0x8a5a3a, 0, 1.9, Dp / 2 - 0.12); add(new THREE.BoxGeometry(1.2, 0.12, 0.1), 0x8a5a3a, 0, 2.2, Dp / 2 - 0.14);
    cab.position.set((sh.x0 + sh.x1) / 2, 0, (sh.z0 + sh.z1) / 2); scene.add(cab); e.mesh = cab;
    for (let j = 0; j < KFL; j++) {
      const Lv = KL(j);
      V(sh.x0, sh.x1, sh.z0 - 0.2, sh.z0, () => (Math.abs(e.y - Lv) < 0.05 ? Lv : Lv + 3.0), Lv, 'edoor');
      const door = new THREE.Mesh(new THREE.BoxGeometry(W, 3.0, 0.08), new THREE.MeshBasicMaterial({ color: 0x6a6e78 })); door.position.set((sh.x0 + sh.x1) / 2, Lv + 1.5, sh.z0 - 0.1); scene.add(door); e.doors.push(door);
      bx(GLOW, sh.x0 - 0.1, sh.x1 + 0.1, Lv + 3.05, Lv + 3.2, sh.z0 - 0.25, sh.z0 - 0.15, 0x9ad8ff);
    }
    K_ELEVS.push(e);
  });

  // ---------------- 大きい機械を組み立てる道具(rot:0=+z 1=+x 2=-z 3=-x が正面) ----------------
  const KLOC = (x, y, z, rot) => {
    const th = rot * Math.PI / 2, cs = Math.cos(th), sn = Math.sin(th);
    const put = (g, col, lx, ly, lz, key) => { g.rotateY(th); g.translate(x + lx * cs + lz * sn, y + ly, z - lx * sn + lz * cs); bag(key, colorize(g, col)); };
    return {
      b: (lx0, lx1, y0, y1, lz0, lz1, col, key = OUT) => put(new THREE.BoxGeometry(lx1 - lx0, y1 - y0, lz1 - lz0), col, (lx0 + lx1) / 2, (y0 + y1) / 2, (lz0 + lz1) / 2, key),
      c: (r, h, lx, ly, lz, col, seg = 10, key = OUT) => put(new THREE.CylinderGeometry(r, r, h, seg), col, lx, ly, lz, key),
      s: (r, lx, ly, lz, col, key = OUT) => put(new THREE.IcosahedronGeometry(r, 0), col, lx, ly, lz, key),
      q: (lx, ly, lz, w, h, uv, key) => { const nx = sn, nz = cs; quad(key, x + lx * cs + lz * sn, y + ly, z - lx * sn + lz * cs, nx, nz, w, h, uv); },
    };
  };
  const PLUSH = [0xff9ab8, 0xffd23a, 0x9ad8ff, 0xffffff, 0xffa24a, 0xb89aff, 0x9aff9a, 0xff6a6a];
  // 人より大きいクレーンゲーム(幅2.2・奥行2.4・高さ3.15)。正面に操作パネル
  const bigCrane = (x, z, y, k, rot) => {
    const W = 1.1, D = 1.2, H = 3.15, r = rot % 2 === 0 ? R(x - W, x + W, z - D, z + D) : R(x - D, x + D, z - W, z + W);
    V(r.x0, r.x1, r.z0, r.z1, y + H, y, 'crane'); K_RADAR.floors[kFloorOf(y)].push(kAbs(r));
    const L = KLOC(x, y, z, rot), c = NEON_COLS[k % NEON_COLS.length], body = [0xf4f2f8, 0xffe4f0, 0xe4f2ff][k % 3], trim = [0xff6ab0, 0x4ab8ff, 0xffa23a, 0x9a6aff][k % 4];
    L.b(-W, W, 0, 1.05, -D, D, body, IN); L.b(-W + 0.06, W - 0.06, 0.1, 0.8, D, D + 0.02, trim, IN);
    L.b(-0.8, 0.8, 0.9, 1.12, D, D + 0.42, body, IN); L.b(-0.75, 0.75, 1.12, 1.14, D + 0.03, D + 0.4, 0x2a2a34, IN);
    L.c(0.025, 0.2, -0.38, 1.24, D + 0.22, 0x222228, 8); L.s(0.07, -0.38, 1.36, D + 0.22, 0xff3a3a); L.c(0.08, 0.05, 0.1, 1.16, D + 0.22, trim, 12, GLOW); L.b(0.35, 0.72, 1.12, 1.4, D + 0.05, D + 0.12, 0x5ac8ff, GLOW);
    L.b(-W + 0.04, W - 0.04, 1.05, 2.75, -D + 0.04, D - 0.04, 0xd8f0ff, GL);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) L.b(sx * W - 0.05, sx * W + 0.05, 1.05, 2.75, sz * D - 0.05, sz * D + 0.05, sz > 0 ? c : 0xe8e8f0, sz > 0 ? GLOW : IN);
    L.b(-W + 0.05, W - 0.05, 1.05, 1.12, -D + 0.05, D - 0.05, 0xffffff, IN); L.b(0.35, 0.95, 1.12, 1.6, 0.4, 1.12, 0xffffff, GL);
    for (let q = 0; q < 7; q++) L.s(0.2 + (q % 3) * 0.03, -0.75 + (q % 4) * 0.36, 1.32 + Math.floor(q / 4) * 0.3, -0.75 + ((q * 5) % 7) * 0.2, PLUSH[(k + q) % PLUSH.length]);
    L.c(0.012, 0.5, -0.2, 2.45, -0.1, 0xc8c8d0, 6); L.s(0.12, -0.2, 2.15, -0.1, 0xd8d8e0);
    L.b(-W, W, 2.75, H, -D, D, body, IN); L.b(-W + 0.08, W - 0.08, 2.8, H - 0.05, D, D + 0.03, c, GLOW);
  };
  // 縦に3段積んだガチャ(背中合わせ。幅1.45・奥行1.0・高さ3.3)
  const GH3 = 3.3;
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
  const gacha = (x, z, y, k, alongX) => { // 背中合わせの2台を3段に積む(厚さ1.0、幅1.45、高さ3.3)
    const w = 0.72, d = 0.5, H = GH3; K_RADAR.floors[kFloorOf(y)].push(kAbs(alongX ? R(x - w, x + w, z - d, z + d) : R(x - d, x + d, z - w, z + w)));
    const hs = [0.55, 1.6, 2.65];
    if (alongX) { V(x - w, x + w, z - d, z + d, y + H, y, 'gacha'); bx(IN, x - w, x + w, y, y + H, z - d, z + d, 0xd8d8e0); for (const s of [1, -1]) hs.forEach((h, t) => quad('kGacha', x, y + h, z + s * (d + 0.01), 0, s, 1.4, 0.88, gachaUV((k + t + (s > 0 ? 2 : 0)) % 4))); for (const t of [1.08, 2.13]) bx(GLOW, x - w - 0.01, x + w + 0.01, y + t, y + t + 0.04, z - d - 0.01, z + d + 0.01, NEON_COLS[(k + 2) % NEON_COLS.length]); }
    else { V(x - d, x + d, z - w, z + w, y + H, y, 'gacha'); bx(IN, x - d, x + d, y, y + H, z - w, z + w, 0xd8d8e0); for (const s of [1, -1]) hs.forEach((h, t) => quad('kGacha', x + s * (d + 0.01), y + h, z, s, 0, 1.4, 0.88, gachaUV((k + t + (s > 0 ? 2 : 0)) % 4))); for (const t of [1.08, 2.13]) bx(GLOW, x - d - 0.01, x + d + 0.01, y + t, y + t + 0.04, z - w - 0.01, z + w + 0.01, NEON_COLS[(k + 2) % NEON_COLS.length]); }
    bx(GLOW, x - (alongX ? w : d) - 0.02, x + (alongX ? w : d) + 0.02, y + H, y + H + 0.12, z - (alongX ? d : w) - 0.02, z + (alongX ? d : w) + 0.02, NEON_COLS[k % NEON_COLS.length]);
    quad('kGacha', x, y + H + 0.45, z, alongX ? 0 : 1, alongX ? 1 : 0, 1.2, 0.5, gachaUV(k % 4)); quad('kGacha', x, y + H + 0.45, z, alongX ? 0 : -1, alongX ? -1 : 0, 1.2, 0.5, gachaUV((k + 1) % 4));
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
    solid(R(0, 49, 0, 18), 0, KH(0) - 0.5, DARK);
    [[16, 6], [17, 14], [18, 22], [19, 30], [20, 38]].forEach(([k, x]) => { neon(k, x, 4.2, 18.02, 0, 1, 6); bx(GLOW, x - 3, x + 3, 0, 3.2, 18.0, 18.05, 0x3a1a2a); });
    for (const [a, b] of [[0, 6], [12, 24], [28, 40], [44, 64]]) { V(a, b, 27.8, 28.2, KH(0) - 0.5, 0, 'glass'); bx(GL, a, b, 0, KH(0) - 0.5, 27.85, 28.15, 0x9a4fd8); bx(GLOW, a, b, 4.4, 4.6, 27.8, 28.2, 0xff4fd8); K_RADAR.floors[0].push(kAbs(R(a, b, 27.8, 28.2))); }
    neon(4, 34, 5.4, 28.25, 0, -1, 12); neon(4, 34, 5.4, 27.75, 0, 1, 12);
    V(24, 36, 19.5, 22.1, 3.2, 0, 'car'); bx(OUT, 24, 36, 0.4, 3.2, 19.5, 22.1, 0x2a6a4a); bx(GLOW, 24.4, 35.6, 1.8, 2.6, 22.12, 22.14, 0xbfe0f4);
    for (let x = 2; x < 64; x += 6) floorQuad('kNeonFloor', x, 22.8, x + 3, 23.2, 0.04, null, 0xffd23a);
    // 人より大きいクレーンゲームでフロアを埋める(写真のように通路をはさんで向かい合う列。壁ぎわにも並べる)
    let ck = 0;
    for (const a of [19.6, 27.6, 35.6, 43.6, 51.6]) for (const [z0, z1] of [[33.6, 50.6], [53.4, a > 50 ? 59.6 : 69.4]]) for (let z = z0 + 1.1; z + 1.1 <= z1 + 1e-6; z += 2.2) { bigCrane(a + 1.2, z, y, ck++, 3); bigCrane(a + 3.6, z, y, ck++, 1); }
    for (const [x0, x1] of [[12.4, 23.6], [28.4, 39.6], [44.4, 61.4]]) for (let x = x0 + 1.1; x + 1.1 <= x1 + 1e-6; x += 2.2) bigCrane(x, 29.4, y, ck++, 0);
    for (const [z0, z1] of [[30.8, 36], [42, 60]]) for (let z = z0 + 1.1; z + 1.1 <= z1 + 1e-6; z += 2.2) bigCrane(62.8, z, y, ck++, 3);
    for (let z = 59.1; z + 1.1 <= 68.2; z += 2.2) { bigCrane(9.2, z, y, ck++, 3); bigCrane(11.6, z, y, ck++, 1); bigCrane(1.2, z, y, ck++, 1); }
    for (const z of [43, 63]) neon(NI('クレーンゲーム'), 19.55, 3.9, z, -1, 0, 4);
    // ホテルのエントランス(1F 南西)
    neon(7, 8, 4.4, 79.95, 0, -1, 10); solid(R(2, 8, 74, 76), 0, 0.6, 0x5a2a3a, 'bench'); bx(GLOW, 2, 14, 5.6, 5.8, 70, 79, 0xffe0a0);
    neon(27, 60, 3.6, 29.5, -1, 0, 4);
  }
  // ---------------- 2F:ガチャの迷路・フードホール ----------------
  {
    const y = KL(1);
    buildMaze(K_GACHA, y, 2202, () => false, 0.2, gacha, 2);
    { let k = 500; for (let x = 2.8; x < 46.6; x += 1.6) gacha(x, 0.5, y, k++, true); for (let z = 1.8; z < 26.4; z += 1.6) gacha(0.5, z, y, k++, false); for (const [z0, z1] of [[3, 13.4], [17, 26]]) for (let z = z0 + 0.8; z < z1; z += 1.6) gacha(50.2, z, y, k++, false); }
    neon(2, 24, y + 4.8, 29.3, 0, 1, 14); neon(5, 24, y + 4.8, 0.05, 0, 1, 10);
    for (let x = 4; x < 46; x += 6) bx(GLOW, x - 0.15, x + 0.15, y + 5.6, y + 5.9, 1, 28, 0x26e8ff);
    // KABUKI CAFE(休憩所)とホールの看板・LEDの壁
    solid(R(30, 50, 30, 30.6), y, y + 5.8, 0x120e1a); solid(R(30, 50, 31.4, 32.6), y, y + 1.1, 0x5a1a3a, 'counter');
    bx(GLOW, 30, 50, y + 1.1, y + 1.18, 31.3, 32.7, 0xff4fb8); for (let x = 31; x < 50; x += 1.2) bx(GLOW, x, x + 0.6, y + 1.6, y + 2.4, 30.62, 30.7, NEON_COLS[(x | 0) % 6]);
    neon(1, 40, y + 3.2, 30.66, 0, 1, 9); neon(0, 40, y + 5.0, 30.67, 0, 1, 16);
    quad('kLed', 1.05, y + 5.3, 14, 1, 0, 24, 3, [0, 0, 6, 1]);
    // 屋台(東と南)
    for (let z = 34, k = 0; z < 58; z += 6, k++) { solid(R(57, 58.2, z, z + 5), y, y + 1.1, 0x3a1a1a, 'counter'); solid(R(58.2, 64, z, z + 5), y, y + 5.8, 0x1a1218); neon(16 + k, 57.98, y + 3.6, z + 2.5, -1, 0, 4.2); for (let q = 0; q < 3; q++) bx(GLOW, 56.6, 57.0, y + 4.4, y + 4.9, z + 0.8 + q * 1.6, z + 1.2 + q * 1.6, 0xff5a3a); }
    for (let x = 36, k = 4; x < 52; x += 8, k++) { solid(R(x, x + 7, 75, 76.2), y, y + 1.1, 0x3a1a1a, 'counter'); solid(R(x, x + 7, 76.2, 80), y, y + 5.8, 0x1a1218); neon(16 + (k % 6), x + 3.5, y + 3.6, 75.98, 0, -1, 4.2); }
    for (let x = 22; x <= 52; x += 6) for (let z = 40; z <= 52; z += 6) { solid(R(x - 0.7, x + 0.7, z - 0.7, z + 0.7), y, y + 0.8, 0x8a3a5a, 'table', OUT); for (const [dx, dz] of [[1.1, 0], [-1.1, 0], [0, 1.1], [0, -1.1]]) bx(OUT, x + dx - 0.25, x + dx + 0.25, y, y + 0.9, z + dz - 0.25, z + dz + 0.25, 0xc8a86a); }
    solid(R(36, 46, 62, 70), y, y + 0.6, 0x2a2232, 'stage'); floorQuad('kNeonFloor', 36, 62, 46, 70, y + 0.62, null, 0x26e8ff); neon(40, 41, y + 3.4, 61.95, 0, -1, 7);
    // フードホールの太い柱(ネオンの提灯)と、追加のテーブル
    for (const [x, z] of [[20, 60], [30, 60], [52, 61], [16.5, 68], [49.5, 70], [33.5, 56]]) { solid(R(x - 0.8, x + 0.8, z - 0.8, z + 0.8), y, y + KH(1) - 0.5, 0x1a1218); for (const t of [1.2, 2.8, 4.4]) bx(GLOW, x - 0.84, x + 0.84, y + t, y + t + 0.12, z - 0.84, z + 0.84, t > 2 ? 0xff4f7a : 0xffa23a); for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) quad('kGacha', x + nx * 0.82, y + 2.0, z + nz * 0.82, nx, nz, 1.3, 0.8, gachaUV((x + z) % 4 | 0)); }
    for (const x of [40, 46]) { const z = 57.5; solid(R(x - 0.7, x + 0.7, z - 0.7, z + 0.7), y, y + 1.05, 0x3a2a3a, 'table', OUT); for (const dx of [-1.1, 1.1]) bx(OUT, x + dx - 0.25, x + dx + 0.25, y, y + 1.0, z - 0.25, z + 0.25, 0xc8a86a); }
    for (let k = 0; k < 14; k++) { const x = 20 + (k % 7) * 6, z = 38 + Math.floor(k / 7) * 14; cyl(GLOW, 0.35, 0.35, 0.6, x, y + 5.2, z, k % 2 ? 0xff4a3a : 0xffa23a, 10); }
  }
  // ---------------- 3F:ゲームセンター ----------------
  {
    const y = KL(2);
    solid(R(18, 30, 5, 17), y, y + 1.2, 0x1e1a2a, 'crane'); V(18, 30, 5, 17, y + 5.4, y + 1.2, 'crane'); bx(GL, 18.2, 29.8, y + 1.2, y + 5.0, 5.2, 16.8, 0xa8d8ff); bx(GLOW, 17.9, 30.1, y + 5.0, y + 5.6, 4.9, 17.1, 0xff4fd8);
    for (let q = 0; q < 10; q++) bx(GLOW, 19 + (q % 5) * 2.1, 20.2 + (q % 5) * 2.1, y + 1.2, y + 2.2, 7 + Math.floor(q / 5) * 5, 9 + Math.floor(q / 5) * 5, NEON_COLS[q % 6]);
    neon(3, 24, y + 5.9, 17.15, 0, 1, 10);
    // 大きいゲーム機(高さ2.7)。rot は正面の向き
    const cab = (x, z, k, face) => { const L = KLOC(x, y, z, face > 0 ? 0 : 2); V(x - 0.7, x + 0.7, z - 0.9, z + 0.9, y + 2.7, y, 'cab'); K_RADAR.floors[2].push(kAbs(R(x - 0.7, x + 0.7, z - 0.9, z + 0.9)));
      L.b(-0.7, 0.7, 0, 2.7, -0.9, 0.3, 0x1e1a2a, IN); L.b(-0.7, 0.7, 0, 1.0, 0.3, 0.9, 0x26222f, IN); L.b(-0.62, 0.62, 1.0, 1.1, 0.3, 0.85, 0x3a3448, IN); L.b(-0.55, 0.55, 1.35, 2.25, 0.3, 0.32, NEON_COLS[k % 6], GLOW); L.b(-0.7, 0.7, 2.35, 2.7, 0.3, 0.34, NEON_COLS[(k + 3) % 6], GLOW);
      L.c(0.03, 0.16, -0.25, 1.18, 0.6, 0x222228, 8); L.s(0.06, -0.25, 1.28, 0.6, 0xff3a3a); for (let q = 0; q < 3; q++) L.c(0.05, 0.04, 0.1 + q * 0.16, 1.12, 0.6, NEON_COLS[(k + q) % 6], 10, GLOW); };
    for (const zr2 of [6, 13, 20]) for (let x = 34, k = 0; x < 48.5; x += 1.45, k++) { if (k === 5) continue; cab(x, zr2 - 0.9, k, -1); cab(x, zr2 + 0.9, k + 2, 1); }
    // 東:音楽ゲームの列(壁ぎわ)と、大きいクレーンゲームの島
    { let k = 900; for (let z = 19.5; z < 56.5; z += 1.5) { const L = KLOC(63.0, y, z, 3); V(62.1, 63.9, z - 0.7, z + 0.7, y + 2.8, y, 'cab'); K_RADAR.floors[2].push(kAbs(R(62.1, 63.9, z - 0.7, z + 0.7))); L.b(-0.7, 0.7, 0, 2.8, -0.9, 0.2, 0x1a1626, IN); L.b(-0.65, 0.65, 0.9, 1.05, 0.2, 0.9, 0x2a2438, IN); for (let q = 0; q < 4; q++) L.c(0.1, 0.03, -0.45 + q * 0.3, 1.07, 0.55, NEON_COLS[(k + q) % 6], 12, GLOW); L.b(-0.6, 0.6, 1.3, 2.4, 0.2, 0.23, NEON_COLS[k % 6], GLOW); L.b(-0.72, 0.72, 2.8, 2.9, -0.9, 0.9, NEON_COLS[(k + 2) % 6], GLOW); k++; }
      neon(NI('MUSIC GAME'), 61.2, y + 4.4, 38, -1, 0, 5);
      for (let z = 20.6; z + 1.1 <= 55.2; z += 2.2) { bigCrane(54.2, z, y, k++, 3); bigCrane(56.6, z, y, k++, 1); } }
    for (const zr2 of [58.5, 66]) for (let x = 17, k = 3; x < 30; x += 1.45, k++) { cab(x, zr2 - 0.9, k, -1); cab(x, zr2 + 0.9, k + 1, 1); }
    for (const [x, z] of [[20, 36], [24, 44], [20, 52]]) { V(x - 1.6, x + 1.6, z - 1.6, z + 1.6, y + 1.1, y, 'cab'); cyl(IN, 1.6, 1.6, 1.1, x, y + 0.55, z, 0x2a2240, 16); cyl(GLOW, 1.65, 1.65, 0.1, x, y + 1.1, z, 0xffd23a, 16); }
    for (const x of [36, 42, 48]) { solid(R(x - 1.4, x + 1.4, 74, 79), y, y + 2.4, 0x1e1a2a, 'booth'); bx(GLOW, x - 1.4, x + 1.4, y + 2.4, y + 2.6, 74, 79, 0xff4fd8); }
    for (const [x, z] of [[38, 58], [44, 58], [50, 58], [38, 66], [44, 66], [50, 66]]) cab(x, z, (x + z) | 0, 1);
    neon(6, 40, y + 4.6, 0.05, 0, 1, 12);
    quad('kLed', 40, y + 5, 50.02, 0, 1, 20, 1.6, [0, 0, 5, 1]); quad('kLed', 50.02, y + 5, 40, 1, 0, 20, 1.6, [0, 0, 5, 1]); quad('kLed', 29.98, y + 5, 40, -1, 0, 20, 1.6, [0, 0, 5, 1]);
  }
  // ---------------- 4F:Y PLACE と屋外テラス(プール) ----------------
  {
    const y = KL(K_YP), T = K_TERR;
    V(T.x0, T.x1, T.z0, T.z1, y, y - 0.5, 'ceil'); bx(OUT, T.x0, T.x1, y - 0.5, y, T.z0, T.z1, 0x3a3640); floorQuad('kWoodF', T.x0, T.z0, T.x1, T.z1, y + 0.02, [0, 0, 3, 14]);
    for (const r of [R(T.x1 - 0.2, T.x1, T.z0, T.z1), R(T.x0, T.x1, T.z0, T.z0 + 0.2), R(T.x0, T.x1, T.z1 - 0.2, T.z1)]) { V(r.x0, r.x1, r.z0, r.z1, y + 1.3, y, 'rail'); bx(GL, r.x0, r.x1, y, y + 1.2, r.z0, r.z1, 0x8ad8ff); bx(GLOW, r.x0 - 0.02, r.x1 + 0.02, y + 1.2, y + 1.28, r.z0 - 0.02, r.z1 + 0.02, 0x26e8ff); }
    solid(R(66, 70.5, 51, 69), y, y + 0.25, 0xd8e8f0, 'pool', OUT); floorQuad('kWater', 66.3, 51.3, 70.2, 68.7, y + 0.27, [0, 0, 1, 4]);
    for (const z of [43.5, 46]) { solid(R(68, 70.5, z, z + 1), y, y + 0.45, 0xf0f0f0, 'bench', OUT); bx(OUT, 70.2, 70.5, y + 0.45, y + 1.1, z, z + 1, 0xf0f0f0); }
    neon(28, 65.2, y + 4.6, 60, 1, 0, 6); neon(8, 40, y + 4.4, 0.05, 0, 1, 10);
    solid(R(18, 26, 33, 34.2), y, y + 1.1, 0xe8e8f0, 'counter');
    for (const [x, z0, z1] of [[22, 40, 52], [44, 56, 70], [56, 24, 50]]) { solid(R(x - 0.5, x + 0.5, z0, z1), y, y + 1.0, 0x2a4a3a, 'planter'); for (let z = z0 + 1; z < z1; z += 2) { const t = new THREE.IcosahedronGeometry(0.7, 0); t.translate(x, y + 1.5, z); bag('kLeaf', colorize(t, 0x3a8a4e)); } }
    for (const [x, z] of [[24, 10], [34, 10], [44, 10], [24, 20], [34, 20], [44, 20]]) solid(R(x - 1.2, x + 1.2, z - 0.6, z + 0.6), y, y + 0.5, 0xe8e8f0, 'bench', OUT);
    // ヤシの木、デッキチェア、パラソル、カバナ、プールバー
    const palm = (x, z) => { V(x - 0.35, x + 0.35, z - 0.35, z + 0.35, y + 6, y, 'pole'); K_RADAR.floors[K_YP].push(kAbs(R(x - 0.5, x + 0.5, z - 0.5, z + 0.5))); solid(R(x - 0.8, x + 0.8, z - 0.8, z + 0.8), y, y + 0.7, 0x5a4a3a, 'planter', OUT); for (let k = 0; k < 6; k++) cyl(OUT, 0.26 - k * 0.02, 0.3 - k * 0.02, 1.0, x + Math.sin(k * 0.5) * 0.12, y + 1.2 + k * 0.95, z, k % 2 ? 0x8a6a4a : 0x7a5a3a, 8); for (let k = 0; k < 7; k++) { const a = k * 0.9, t = new THREE.ConeGeometry(0.5, 2.6, 4); t.rotateZ(Math.PI / 2 + 0.5); t.rotateY(a); t.translate(x + Math.cos(a) * 1.1, y + 6.3, z - Math.sin(a) * 1.1); bag('kLeaf', colorize(t, k % 2 ? 0x2a8a4e : 0x3aa05a)); } };
    for (const [x, z] of [[16.5, 26], [16.5, 62], [30, 58], [52, 58], [28, 3], [52, 26]]) palm(x, z);
    const lounger = (x, z, c) => { solid(R(x - 0.42, x + 0.42, z - 1.0, z + 1.0), y, y + 0.42, c, 'bench', OUT); bx(OUT, x - 0.42, x + 0.42, y + 0.42, y + 1.05, z - 1.0, z - 0.75, c); bx(OUT, x - 0.38, x + 0.38, y + 0.44, y + 0.5, z - 0.7, z + 0.9, 0xf4f4f4); };
    for (const x of [17.5, 20.5, 23.5, 26.5]) for (const z of [64.5, 69.5]) lounger(x, z, (x | 0) % 2 ? 0x26a8d8 : 0xf4f4f4);
    const umb = (x, z, c) => { cyl(OUT, 0.05, 0.05, 2.6, x, y + 1.3, z, 0xe8e8e8, 6); const g = new THREE.ConeGeometry(1.7, 0.7, 8); g.translate(x, y + 2.8, z); bag(OUT, colorize(g, c)); solid(R(x - 0.6, x + 0.6, z - 0.6, z + 0.6), y, y + 0.75, 0xf4f4f4, 'table', OUT); for (const [dx, dz] of [[1.1, 0], [-1.1, 0]]) bx(OUT, x + dx - 0.25, x + dx + 0.25, y, y + 0.85, z + dz - 0.25, z + dz + 0.25, 0xe8d8b8); };
    umb(36, 60, 0xff6a8a); umb(38, 68, 0x26c8e8); umb(48, 64, 0xffd23a); umb(36, 6, 0xff6a8a); umb(46, 15, 0x26c8e8);
    const cabana = (x, z) => { for (const [dx, dz] of [[-1.8, -1.8], [1.8, -1.8], [-1.8, 1.8], [1.8, 1.8]]) { V(x + dx - 0.1, x + dx + 0.1, z + dz - 0.1, z + dz + 0.1, y + 3.2, y, 'pole'); bx(OUT, x + dx - 0.08, x + dx + 0.08, y, y + 3.2, z + dz - 0.08, z + dz + 0.08, 0xe8e0d0); } bx(OUT, x - 2.1, x + 2.1, y + 3.2, y + 3.45, z - 2.1, z + 2.1, 0xf4f0e8); for (const s of [-1, 1]) bx(GL, x - 1.9, x + 1.9, y + 0.6, y + 3.2, z + s * 1.85 - 0.03, z + s * 1.85 + 0.03, 0xfff4e8); solid(R(x - 1.3, x + 1.3, z - 1.0, z + 1.0), y, y + 0.55, 0xf4f4f4, 'bench', OUT); bx(OUT, x - 1.3, x + 1.3, y + 0.55, y + 0.75, z - 0.9, z + 0.9, 0x26a8d8); K_RADAR.floors[K_YP].push(kAbs(R(x - 1.3, x + 1.3, z - 1, z + 1))); };
    cabana(60, 30); cabana(60, 40); cabana(60, 50);
    solid(R(34, 48, 75, 76.2), y, y + 1.1, 0x1a4a5a, 'counter'); bx(GLOW, 34, 48, y + 1.1, y + 1.18, 74.9, 76.3, 0x26e8ff); solid(R(34, 48, 79, 80), y, y + 3.2, 0x14202a); for (let x = 34.5; x < 47.5; x += 0.5) bx(GLOW, x, x + 0.25, y + 1.6 + ((x * 3) % 2) * 0.6, y + 2.0 + ((x * 3) % 2) * 0.6, 78.7, 79, NEON_COLS[(x * 2 | 0) % 6]); neon(NI('POOL BAR'), 41, y + 4.0, 78.95, 0, -1, 6);
    for (let x = 35, k = 0; x < 48; x += 2, k++) { cyl(OUT, 0.25, 0.25, 0.75, x, y + 0.375, 73.6, 0xe8e8e8, 10); V(x - 0.3, x + 0.3, 73.3, 73.9, y + 0.75, y, 'chair'); }
  }
  // ---------------- 5F・6F:映画館 KABU CINEMAS(天井が高い) ----------------
  for (const j of [4, 5]) {
    const y = KL(j), WC = 0x0c0a12;
    solid(R(17, 22, 32, 40), y, y + 1.1, 0x2a1a24, 'counter'); bx(GLOW, 17, 22, y + 1.1, y + 1.18, 32, 40, 0xffd23a); neon(9, 19.5, y + 6.0, 31.95, 0, -1, 9);
    neon(29, 44, y + 4.6, 46.0, 0, -1, 6);
    for (const [x, z] of [[40, 38], [48, 38], [56, 38]]) { solid(R(x - 1.5, x + 1.5, z - 0.5, z + 0.5), y, y + 0.55, 0x5a1a2a, 'bench', OUT); }
    // シアター:x0〜x1・z0〜z1、スクリーンは sz 側(-1:北 / 1:南)、入口は反対側の両端
    const theater = (x0, x1, z0, z1, sz, num) => {
      const doorZ = sz < 0 ? z1 : z0, screenZ = sz < 0 ? z0 : z1, H = KH(j) - 0.5;
      for (const r of [R(x0, x1, z0, z0 + 0.5), R(x0, x1, z1 - 0.5, z1), R(x0, x0 + 0.5, z0, z1), R(x1 - 0.5, x1, z0, z1)]) {
        const isDoor = Math.abs((r.z0 + r.z1) / 2 - doorZ) < 0.5;
        if (isDoor) { for (const s of subRects(r, [R(x0 + 0.5, x0 + 2.4, r.z0 - 1, r.z1 + 1), R(x1 - 2.4, x1 - 0.5, r.z0 - 1, r.z1 + 1)])) solid(s, y, y + H, WC, 'bldg', TH); solid(R(x0 + 0.5, x0 + 2.4, r.z0, r.z1), y + 2.7, y + H, WC, 'bldg', TH); solid(R(x1 - 2.4, x1 - 0.5, r.z0, r.z1), y + 2.7, y + H, WC, 'bldg', TH); }
        else solid(r, y, y + H, WC, 'bldg', TH);
      }
      floorQuad('kRed', x0 + 0.5, z0 + 0.5, x1 - 0.5, z1 - 0.5, y + 0.03, [0, 0, (x1 - x0) / 3, (z1 - z0) / 3]);
      const sw = x1 - x0 - 2, scr = quad('kScreen', (x0 + x1) / 2, y + 5.2, screenZ - sz * 0.55, 0, -sz, sw, Math.min(8, sw * 0.5), null);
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
      neon(10 + num, (x0 + x1) / 2, y + 6.5, doorZ + (sz < 0 ? 0.05 : -0.05), 0, -sz, 6);
    };
    const o = j === 4 ? 0 : 3;
    theater(17, 33, 1, 28, -1, o); theater(34, 48, 1, 28, -1, o + 1); theater(34, 52, 48, 79, 1, o + 2);
    solid(R(18, 31, 50, 51.4), y, y + 1.1, 0x3a1a24, 'counter'); bx(GLOW, 18, 31, y + 1.1, y + 1.18, 49.9, 51.5, 0xffd23a); neon(44, 24.5, y + 4.2, 49.8, 0, -1, 8);
    for (let x = 19.5; x < 31; x += 3) cyl(GLOW, 0.45, 0.45, 1.0, x, y + 1.7, 50.7, 0xfff0a0, 10);
    for (let z = 52; z < 72; z += 4) quad('kScreen', 16.6, y + 4, z, 1, 0, 2.4, 3.4, null);
    quad('kLed', 52.02, y + 3, 56, 1, 0, 12, 3.4, [0, 0, 4, 1]);
    // ポスター(シアターの外の壁)
    let pk = j * 3;
    const poster = (px, pz, nx, nz, s = 1) => { quad('kPoster', px, y + 2.3 * s, pz, nx, nz, 1.6 * s, 2.4 * s, posterUV(pk++)); const hw = 0.9 * s; if (nz) bx(GLOW, px - hw, px + hw, y + 2.3 * s - 1.3 * s, y + 2.3 * s + 1.3 * s, pz - nz * 0.03, pz - nz * 0.01, 0xfff2d8); else bx(GLOW, px - nx * 0.03, px - nx * 0.01, y + 2.3 * s - 1.3 * s, y + 2.3 * s + 1.3 * s, pz - hw, pz + hw, 0xfff2d8); };
    for (let x = 21; x <= 29; x += 2.6) poster(x, 28.03, 0, 1); for (const x of [38.5, 41, 43.5]) poster(x, 28.03, 0, 1);
    for (let x = 38.5; x <= 47; x += 2.4) poster(x, 47.97, 0, -1); for (let z = 55; z <= 77; z += 2.4) poster(33.97, z, -1, 0); for (let z = 4; z <= 26; z += 2.4) poster(48.03, z, 1, 0);
    // 立て看板のポスター(両面。障害物)
    for (const [x, z, ax] of [[37, 33, 0], [50.5, 33, 0], [37.5, 43.5, 1], [43, 42.5, 0], [51, 44.5, 1], [58, 44, 0]]) { const r = ax ? R(x - 0.12, x + 0.12, z - 0.9, z + 0.9) : R(x - 0.9, x + 0.9, z - 0.12, z + 0.12); solid(r, y, y + 2.9, 0x1a1420, 'board', OUT); if (ax) { quad('kPoster', x + 0.13, y + 1.6, z, 1, 0, 1.6, 2.4, posterUV(pk++)); quad('kPoster', x - 0.13, y + 1.6, z, -1, 0, 1.6, 2.4, posterUV(pk++)); } else { quad('kPoster', x, y + 1.6, z + 0.13, 0, 1, 1.6, 2.4, posterUV(pk++)); quad('kPoster', x, y + 1.6, z - 0.13, 0, -1, 1.6, 2.4, posterUV(pk++)); } bx(GLOW, r.x0 - 0.02, r.x1 + 0.02, y + 2.9, y + 2.96, r.z0 - 0.02, r.z1 + 0.02, 0xffd23a); }
    // チケット売り場(カウンター、上映スケジュールのLED、券売機、行列のロープ)
    solid(R(52, 64, 21.6, 22.2), y, y + KH(j) - 0.5, 0x120e1a); solid(R(52.6, 63.4, 24.8, 26.0), y, y + 1.1, 0x2a1a3a, 'counter'); bx(GLOW, 52.6, 63.4, y + 1.1, y + 1.18, 24.7, 26.1, 0x26e8ff);
    for (let x = 53.5; x < 63; x += 3) { quad('kLed', x + 0.8, y + 3.4, 22.23, 0, 1, 2.6, 1.4, [0, 0, 1, 1]); bx(OUT, x + 0.3, x + 0.9, y + 1.1, y + 1.5, 25.0, 25.3, 0x1a1a20); }
    neon(NI('TICKET チケット'), 58, y + 5.4, 22.25, 0, 1, 6);
    for (let x = 54; x <= 62; x += 2) { V(x - 0.4, x + 0.4, 30.2, 30.9, y + 1.9, y, 'kiosk'); bx(IN, x - 0.4, x + 0.4, y, y + 1.9, 30.2, 30.9, 0xe8e8f0); bx(GLOW, x - 0.3, x + 0.3, y + 1.0, y + 1.6, 30.18, 30.2, 0x3ab8ff); bx(GLOW, x - 0.4, x + 0.4, y + 1.9, y + 2.0, 30.2, 30.9, 0xffd23a); K_RADAR.floors[j].push(kAbs(R(x - 0.4, x + 0.4, 30.2, 30.9))); }
    for (const z of [27.6]) { for (let x = 53; x <= 63.01; x += 2) { V(x - 0.12, x + 0.12, z - 0.12, z + 0.12, y + 1.0, y, 'rail'); cyl(OUT, 0.05, 0.05, 1.0, x, y + 0.5, z, 0xc8a050, 8); cyl(OUT, 0.18, 0.18, 0.04, x, y + 0.02, z, 0xc8a050, 10); } for (const [a, b] of [[53, 57], [59, 63]]) { V(a, b, z - 0.05, z + 0.05, y + 0.95, y + 0.75, 'rail'); bx(OUT, a, b, y + 0.8, y + 0.9, z - 0.03, z + 0.03, 0x8a1a2a); } }
    // ポップコーンとドリンクの売店(後ろの棚にドリンクの機械とメニュー)
    solid(R(18, 31, 54.4, 55.2), y, y + 3.2, 0x1a1218); solid(R(18, 31, 53.4, 54.4), y, y + 1.0, 0x3a1a24, 'counter');
    for (let x = 19; x < 31; x += 1.6) { bx(IN, x, x + 0.9, y + 1.0, y + 1.9, 53.6, 54.3, 0xd8d8e0); bx(GLOW, x + 0.1, x + 0.8, y + 1.5, y + 1.8, 53.58, 53.6, NEON_COLS[(x | 0) % 6]); }
    for (let x = 18.5; x < 31; x += 4.2) quad('kLed', x + 1.8, y + 2.6, 53.38, 0, 1, 3.6, 1.1, [0, 0, 1, 1]);
    for (const x of [20.5, 28.5]) { bx(GL, x - 0.5, x + 0.5, y + 1.18, y + 2.2, 50.2, 51.2, 0xfff4c0); for (let q = 0; q < 8; q++) { const g = new THREE.IcosahedronGeometry(0.12, 0); g.translate(x - 0.3 + (q % 4) * 0.2, y + 1.3 + Math.floor(q / 4) * 0.15, 50.5 + (q % 2) * 0.3); bag(OUT, colorize(g, 0xffe08a)); } bx(GLOW, x - 0.52, x + 0.52, y + 2.2, y + 2.3, 50.18, 51.22, 0xff4f4f); }
    neon(NI('POPCORN & DRINK'), 24.5, y + 4.6, 53.37, 0, 1, 7);
    // グッズ売り場(棚の列とレジ)
    for (const x of [19, 23, 27]) { solid(R(x - 0.5, x + 0.5, 59, 66), y, y + 1.9, 0x2a2432, 'shelf', OUT); for (const sx of [-1, 1]) for (let lv = 0; lv < 3; lv++) for (let z = 59.3; z < 65.8; z += 0.55) bx(OUT, x + sx * 0.5 - (sx > 0 ? 0 : 0.12), x + sx * 0.5 + (sx > 0 ? 0.12 : 0), y + 0.3 + lv * 0.55, y + 0.7 + lv * 0.55, z, z + 0.4, [0xff4f7a, 0xffd23a, 0x26e8ff, 0xffffff, 0x9a6aff, 0x7aff6a][(lv + (z * 2 | 0) + x) % 6]); bx(GLOW, x - 0.52, x + 0.52, y + 1.9, y + 1.98, 59, 66, 0xff4fd8); }
    solid(R(26, 30, 69, 70.2), y, y + 1.1, 0x2a1a3a, 'counter'); bx(GLOW, 26, 30, y + 1.1, y + 1.16, 68.9, 70.3, 0xff4fd8); neon(NI('GOODS グッズ'), 23, y + 4.2, 57.6, 0, -1, 6);
  }

  // ---------------- 7F:展望フロア(四方ガラス。新宿の景色) ----------------
  {
    const y = KL(K_OBS), WOODK = 'kPWood';
    const wcol = (x, z) => { V(x - 0.8, x + 0.8, z - 0.8, z + 0.8, y + 7.5, y, 'pillar'); K_RADAR.floors[K_OBS].push(kAbs(R(x - 0.8, x + 0.8, z - 0.8, z + 0.8))); for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) quad(WOODK, x + nx * 0.8, y + 3.75, z + nz * 0.8, nx, nz, 1.6, 7.5, [0, 0, 1, 3]); };
    for (const [x, z] of [[24, 22], [40, 22], [24, 62], [40, 62], [48, 42]]) wcol(x, z);
    solid(R(22, 42, 41.4, 42.6), y, y + 6.4, 0xf2ede4, 'bldg', OUT);
    for (const [nz, zf] of [[-1, 41.38]]) for (let c = 0; c < 9; c++) for (let r = 0; r < 3; r++) quad('kFrame', 23.2 + c * 2.2, y + 1.4 + r * 1.75, zf, 0, nz, 1.4, 1.6, [((c * 3 + r) % 8) / 8, 0, ((c * 3 + r) % 8 + 1) / 8, 1]);
    for (let c = 0; c < 9; c++) bx(GLOW, 23.0 + c * 2.2, 23.4 + c * 2.2, y + 6.3, y + 6.4, 40.8, 43.2, 0xfff2d8);
    for (const [x0, x1, z0, z1] of [[57, 58, 24, 32], [57, 58, 32.5, 39]]) solid(R(x0, x1, z0, z1), y, y + 0.5, 0x8a6a4a, 'bench', OUT);
    neon(43, 32, y + 6.9, 41.3, 0, -1, 12);
    // 望遠鏡、ソファ、植木
    const scope = (x, z) => { V(x - 0.3, x + 0.3, z - 0.3, z + 0.3, y + 1.5, y, 'pole'); cyl(OUT, 0.07, 0.07, 1.1, x, y + 0.55, z, 0x3a3a42, 8); cyl(OUT, 0.25, 0.3, 0.08, x, y + 0.04, z, 0x3a3a42, 10); bx(OUT, x - 0.35, x + 0.35, y + 1.1, y + 1.5, z - 0.22, z + 0.22, 0xc8a050); };
    for (const z of [10, 26]) { scope(2.2, z); scope(61.8, z); } for (let x = 10; x < 60; x += 16) scope(x, 2.2);
    const sofa = (x, z, c) => { solid(R(x - 1.8, x + 1.8, z - 0.5, z + 0.5), y, y + 0.5, c, 'bench', OUT); bx(OUT, x - 1.8, x + 1.8, y + 0.5, y + 1.1, z - 0.5, z - 0.25, c); bx(OUT, x - 1.8, x - 1.55, y + 0.5, y + 0.8, z - 0.5, z + 0.5, c); bx(OUT, x + 1.55, x + 1.8, y + 0.5, y + 0.8, z - 0.5, z + 0.5, c); solid(R(x - 0.7, x + 0.7, z + 1.1, z + 1.9), y, y + 0.45, 0x5a4030, 'table', OUT); };
    for (const [x, z] of [[12, 20], [52, 20], [32, 30], [12, 32], [52, 30]]) sofa(x, z, 0x3a2a20);
    for (const [x, z] of [[18, 30], [46, 30], [32, 12], [6, 38], [60, 14]]) { solid(R(x - 0.7, x + 0.7, z - 0.7, z + 0.7), y, y + 0.9, 0x5a4a3a, 'planter', OUT); for (let k = 0; k < 4; k++) { const t = new THREE.IcosahedronGeometry(0.55, 0); t.translate(x + (k % 2 - 0.5) * 0.5, y + 1.3 + Math.floor(k / 2) * 0.6, z + (k % 2 ? 0.2 : -0.2)); bag('kLeaf', colorize(t, 0x3a8a4e)); } }
    // ---------- 展望エリアとレストランを壁で分ける(北:展望エリア/南:高級展望レストラン) ----------
    const TOPY = KTOP - 0.5;
    for (const [x0, x1] of [[0, 16], [20, 22], [42, 52], [56, 64]]) { solid(R(x0, x1, 41.4, 42.6), y, TOPY, 0xf2ede4, 'bldg', OUT); quad('kPWood', (x0 + x1) / 2, y + 3.6, 42.62, 0, 1, x1 - x0, 7.2, [0, 0, (x1 - x0) / 1.6, 3]); }
    solid(R(22, 42, 41.4, 42.6), y + 6.4, TOPY, 0xf2ede4, 'bldg', OUT); quad('kPWood', 32, y + 3.6, 42.62, 0, 1, 20, 7.2, [0, 0, 12.5, 3]);
    for (const [g0, g1] of [[16, 20], [52, 56]]) { bx(GLOW, g0 - 0.12, g0, y, y + 4.2, 41.3, 42.7, 0xffd890); bx(GLOW, g1, g1 + 0.12, y, y + 4.2, 41.3, 42.7, 0xffd890); bx(OUT, g0, g1, y + 4.2, TOPY, 41.4, 42.6, 0x2a1e14); bx(GLOW, g0, g1, y + 4.1, y + 4.2, 41.3, 42.7, 0xffd890);
      for (const s2 of [-1, 1]) { const g = new THREE.BoxGeometry(1.0, 3.9, 0.05); g.translate(s2 * 0.5, 0, 0); g.rotateY(s2 * 1.2); g.translate(s2 > 0 ? g1 - 0.05 : g0 + 0.05, y + 2.0, 42.7); bag(GL, colorize(g, 0xfff4d8)); }
      neon(NI('SKY RESTAURANT 天空'), (g0 + g1) / 2, y + 5.2, 41.35, 0, -1, 5); neon(NI('SKY RESTAURANT 天空'), (g0 + g1) / 2, y + 5.2, 42.65, 0, 1, 5); }
    // じゅうたん
    for (const r of subRects(R(0, 64, 42.6, 80), K_HOLES[K_OBS])) floorQuad('kRest', r.x0, r.z0, r.x1, r.z1, y + 0.03, [r.x0 / 3, r.z0 / 3, r.x1 / 3, r.z1 / 3]);
    // テーブルの上:白いクロス、お皿、ワイングラス、ワインのボトル、キャンドル
    const GLASS = 0xe8f4ff, WINE = [0x5a0a1a, 0x1a3a1a, 0x3a1a0a];
    const wineGlass = (x, z, h, full) => { cyl(OUT, 0.06, 0.06, 0.01, x, h + 0.005, z, GLASS, 8); cyl(OUT, 0.008, 0.008, 0.12, x, h + 0.07, z, GLASS, 6); const g = new THREE.CylinderGeometry(0.055, 0.035, 0.1, 8); g.translate(x, h + 0.18, z); bag(GL, colorize(g, GLASS)); if (full) cyl(OUT, 0.04, 0.03, 0.04, x, h + 0.15, z, 0x8a0a2a, 8); };
    const bottle = (x, z, h, k) => { cyl(OUT, 0.045, 0.045, 0.24, x, h + 0.12, z, WINE[k % 3], 8); cyl(OUT, 0.015, 0.03, 0.1, x, h + 0.29, z, WINE[k % 3], 6); cyl(OUT, 0.016, 0.016, 0.03, x, h + 0.355, z, 0xc8a050, 6); bx(OUT, x - 0.03, x + 0.03, h + 0.07, h + 0.15, z + 0.044, z + 0.048, 0xf4ecd8); };
    const chair = (x, z, nx, nz) => { V(x - 0.25, x + 0.25, z - 0.25, z + 0.25, y + 1.05, y, 'chair'); bx(OUT, x - 0.24, x + 0.24, y + 0.45, y + 0.52, z - 0.24, z + 0.24, 0x5a1a24); for (const [dx, dz] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) bx(OUT, x + dx - 0.025, x + dx + 0.025, y, y + 0.45, z + dz - 0.025, z + dz + 0.025, 0x3a2414);
      const bxp = x - nx * 0.22, bzp = z - nz * 0.22; bx(OUT, bxp - (nz ? 0.24 : 0.03), bxp + (nz ? 0.24 : 0.03), y + 0.52, y + 1.05, bzp - (nx ? 0.24 : 0.03), bzp + (nx ? 0.24 : 0.03), 0x3a2414); bx(GLOW, bxp - (nz ? 0.24 : 0.035), bxp + (nz ? 0.24 : 0.035), y + 1.02, y + 1.05, bzp - (nx ? 0.24 : 0.035), bzp + (nx ? 0.24 : 0.035), 0xc8a050); };
    let wk = 0;
    const rtable = (x, z) => {
      V(x - 0.8, x + 0.8, z - 0.8, z + 0.8, y + 0.8, y, 'table'); K_RADAR.floors[K_OBS].push(kAbs(R(x - 0.8, x + 0.8, z - 0.8, z + 0.8)));
      cyl(OUT, 0.35, 0.45, 0.05, x, y + 0.025, z, 0x2a1e14, 12); cyl(OUT, 0.06, 0.06, 0.7, x, y + 0.4, z, 0xc8a050, 8); cyl(OUT, 0.8, 0.8, 0.04, x, y + 0.77, z, 0xfaf8f2, 20); cyl(OUT, 0.81, 0.86, 0.3, x, y + 0.62, z, 0xf2efe6, 20);
      for (let q = 0; q < 4; q++) { const a = q * Math.PI / 2 + Math.PI / 4, cx = x + Math.cos(a) * 1.2, cz = z + Math.sin(a) * 1.2; chair(cx, cz, Math.abs(Math.cos(a)) > 0.7 ? -Math.sign(Math.cos(a)) : 0, Math.abs(Math.cos(a)) > 0.7 ? 0 : -Math.sign(Math.sin(a))); const px = x + Math.cos(a) * 0.5, pz = z + Math.sin(a) * 0.5; cyl(OUT, 0.17, 0.17, 0.015, px, y + 0.8, pz, 0xffffff, 12); wineGlass(px + Math.cos(a + 1.1) * 0.22, pz + Math.sin(a + 1.1) * 0.22, y + 0.79, q % 2 === 0); }
      bottle(x + 0.12, z - 0.08, y + 0.79, wk++); cyl(OUT, 0.03, 0.03, 0.1, x - 0.12, y + 0.84, z + 0.1, 0xfff4e0, 6); bx(GLOW, x - 0.14, x - 0.1, y + 0.89, y + 0.93, z + 0.08, z + 0.12, 0xffb040);
      bx(GLOW, x - 0.5, x + 0.5, TOPY - 0.9, TOPY - 0.85, z - 0.05, z + 0.05, 0xffe0a0); bx(GLOW, x - 0.05, x + 0.05, TOPY - 0.9, TOPY - 0.85, z - 0.5, z + 0.5, 0xffe0a0); cyl(OUT, 0.01, 0.01, 0.85, x, TOPY - 0.43, z, 0xc8a050, 4); for (let q = 0; q < 6; q++) { const a = q * Math.PI / 3; cyl(GLOW, 0.05, 0.05, 0.12, x + Math.cos(a) * 0.45, TOPY - 0.8, z + Math.sin(a) * 0.45, 0xfff0c0, 6); }
    };
    for (const x of [18, 24.5, 31, 37.5, 44, 50.5]) for (const z of [47.5, 53.5, 59.5, 65.5]) { if (x === 24.5 && z === 59.5) continue; rtable(x, z); }
    // 窓ぎわのテーブル席(2人がけ)
    const wtable = (x, z, ax) => { V(x - 0.45, x + 0.45, z - 0.45, z + 0.45, y + 0.78, y, 'table'); bx(OUT, x - 0.45, x + 0.45, y + 0.74, y + 0.78, z - 0.45, z + 0.45, 0xfaf8f2); bx(OUT, x - 0.05, x + 0.05, y, y + 0.74, z - 0.05, z + 0.05, 0xc8a050);
      for (const s2 of [-1, 1]) { if (ax === 'z') chair(x + s2 * 0.8, z, -s2, 0); else chair(x, z + s2 * 0.8, 0, -s2); wineGlass(x + (ax === 'z' ? s2 * 0.2 : 0.15), z + (ax === 'z' ? 0.15 : s2 * 0.2), y + 0.78, true); }
      bottle(x, z, y + 0.78, wk++); cyl(GLOW, 0.03, 0.03, 0.08, x - 0.15, y + 0.82, z - 0.15, 0xffb040, 6); };
    for (const z of [45.5, 50, 54.5]) { wtable(62.6, z, 'x'); wtable(1.4, z, 'x'); }
    for (const z of [71, 75.5]) wtable(62.6, z, 'x');
    for (let x = 35; x < 58; x += 4.5) wtable(x, 78.6, 'z');
    // バー(西の窓ぎわ):カウンター、後ろの棚にワインとグラス、スツール、グラスを吊るす棚
    solid(R(0.3, 1.4, 58, 74), y, y + 3.4, 0x2a1a10); for (let lv = 0; lv < 4; lv++) { bx(OUT, 1.4, 1.55, y + 0.5 + lv * 0.7, y + 0.54 + lv * 0.7, 58, 74, 0xc8a050); for (let z = 58.3; z < 73.8; z += 0.22) ((z * 10 | 0) % 3 === 0 ? (lv % 2 ? wineGlass : (a, b2, c) => bottle(a, b2, c, lv + (z * 3 | 0))) : (a, b2, c) => bottle(a, b2, c, lv + (z * 7 | 0)))(1.35, z, y + 0.54 + lv * 0.7, true); }
    for (let lv = 0; lv < 4; lv++) bx(GLOW, 1.4, 1.44, y + 1.1 + lv * 0.7, y + 1.14 + lv * 0.7, 58, 74, 0xffb070); neon(NI('BAR'), 1.5, y + 4.2, 66, 1, 0, 3); neon(NI('WINE'), 1.5, y + 3.6, 61, 1, 0, 2);
    solid(R(4.2, 5.4, 58.5, 73.5), y, y + 1.1, 0x3a2414, 'counter'); bx(OUT, 4.1, 5.5, y + 1.1, y + 1.16, 58.4, 73.6, 0xf2ede4); bx(GLOW, 4.12, 4.16, y + 0.1, y + 1.0, 58.5, 73.5, 0xffb040);
    for (let z = 59.2; z < 73.2; z += 1.4) { wineGlass(4.6, z, y + 1.16, true); if ((z * 10 | 0) % 2) bottle(5.0, z + 0.4, y + 1.16, z | 0); }
    for (let z = 59.4; z < 73; z += 1.4) { V(6.15, 6.65, z - 0.25, z + 0.25, y + 0.85, y, 'chair'); cyl(OUT, 0.04, 0.04, 0.8, 6.4, y + 0.4, z, 0xc8a050, 6); cyl(OUT, 0.24, 0.24, 0.08, 6.4, y + 0.82, z, 0x5a1a24, 12); cyl(OUT, 0.2, 0.25, 0.03, 6.4, y + 0.015, z, 0xc8a050, 10); }
    bx(OUT, 3.6, 5.6, y + 2.9, y + 3.0, 58.5, 73.5, 0x2a1a10); for (let z = 58.8; z < 73.4; z += 0.3) for (const x of [3.9, 4.4, 4.9, 5.3]) { const g = new THREE.CylinderGeometry(0.035, 0.055, 0.1, 8); g.translate(x, y + 2.8, z); bag(GL, colorize(g, GLASS)); }
    // ワインセラー(仕切りの壁のレストラン側。ガラスの棚にワインを並べる)
    solid(R(23, 41, 42.6, 43.4), y, y + 2.8, 0x2a1a10); bx(GL, 23, 41, y + 0.1, y + 2.7, 43.4, 43.46, 0xd8e8f0); for (let lv = 0; lv < 5; lv++) { bx(OUT, 23, 41, y + 0.2 + lv * 0.52, y + 0.23 + lv * 0.52, 42.7, 43.38, 0x8a6a3a); for (let x = 23.2; x < 40.9; x += 0.2) bottle(x, 43.05, y + 0.23 + lv * 0.52, lv + (x * 5 | 0)); }
    bx(GLOW, 23, 41, y + 2.75, y + 2.8, 43.36, 43.42, 0xffb070); neon(NI('WINE'), 32, y + 3.6, 43.42, 0, 1, 3);
    // ウェイティングのワゴン(ワインクーラー)と鉢植え
    for (const [x, z] of [[13, 62], [56, 50], [44, 72]]) { V(x - 0.5, x + 0.5, z - 0.35, z + 0.35, y + 1.0, y, 'table'); bx(OUT, x - 0.5, x + 0.5, y + 0.8, y + 0.85, z - 0.35, z + 0.35, 0xc8a050); for (const dx of [-0.45, 0.45]) bx(OUT, x + dx - 0.03, x + dx + 0.03, y, y + 0.85, z - 0.03, z + 0.03, 0xc8a050); cyl(OUT, 0.16, 0.13, 0.3, x, y + 1.0, z, 0xd8dce4, 12); bottle(x + 0.03, z, y + 0.92, x | 0); bottle(x - 0.06, z + 0.05, y + 0.92, (x | 0) + 1); }

  }

  // ---------------- 広場で見る屋外ライブの人とスポットライト(イベントの時だけ) ----------------
  {
    const geos = [];
    for (let k = 0; k < 46; k++) {
      const x = 92.6 + (k % 5) * 1.15 + ((k * 7) % 5) * 0.08, z = 48 + Math.floor(k / 5) * 3.2 + ((k * 3) % 4) * 0.3;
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
  flushQuads('kPod', new THREE.MeshBasicMaterial({ map: POD_T }));
  flushQuads('kTower', new THREE.MeshBasicMaterial({ map: TOWER2_T }));
  flushQuads('kWave', new THREE.MeshBasicMaterial({ map: WAVE_T, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  flushQuads('kRoof', new THREE.MeshLambertMaterial({ color: 0x2a2a30 }));
  reg(flushQuads('kObsF', new THREE.MeshBasicMaterial({ map: OBSF_T, polygonOffset: true, polygonOffsetFactor: -1 })), K_DIM.mats);
  reg(flushQuads('kObsC', new THREE.MeshBasicMaterial({ map: OBSC_T, side: THREE.DoubleSide })), K_DIM.mats);
  flushQuads('kPWood', new THREE.MeshBasicMaterial({ map: PWOOD_T }));
  flushQuads('kFrame', new THREE.MeshBasicMaterial({ map: FRAME_T }));
  K_ANIM.push(flushQuads('kVision', new THREE.MeshBasicMaterial({ map: VISION_T })));
  K_ANIM.push(flushQuads('kLed', new THREE.MeshBasicMaterial({ map: LEDBAR_T, side: THREE.DoubleSide })));
  K_DIM.screens.push(flushQuads('kScreen', new THREE.MeshBasicMaterial({ map: SCREEN_T, color: 0x8a8a8a })));
  flushQuads('kGacha', new THREE.MeshBasicMaterial({ map: GACHA_T }));
  reg(flushQuads('kRest', new THREE.MeshBasicMaterial({ map: repT(canvasTex(128, 128, (g) => { g.fillStyle = '#3a1218'; g.fillRect(0, 0, 128, 128); g.strokeStyle = 'rgba(200,160,80,.45)'; g.lineWidth = 2; for (const [cx, cy] of [[0, 0], [128, 0], [0, 128], [128, 128], [64, 64]]) { g.beginPath(); g.arc(cx, cy, 26, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.arc(cx, cy, 12, 0, Math.PI * 2); g.stroke(); } })), polygonOffset: true, polygonOffsetFactor: -2 })), K_DIM.mats);
  reg(flushQuads('kPoster', new THREE.MeshBasicMaterial({ map: POSTER_T })), K_DIM.mats);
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
  { name: 'Y PLACE プールサイド', zx: 68, zz: 74, nx: -1, nz: 0, zy: KL(K_YP), sign: { x: 71.6, y: KL(K_YP) + 2.0, z: 74, ry: -Math.PI / 2 } },
  { name: 'KABU CINEMAS ラウンジ', zx: 48, zz: 41, nx: 0, nz: -1, zy: KL(4), sign: { x: 52, y: KL(4) + 2.4, z: 45.4, ry: Math.PI } },
  { name: '展望ラウンジ', zx: 32, zz: 35, nx: 0, nz: -1, zy: KL(K_OBS), sign: { x: 36, y: KL(K_OBS) + 2.4, z: 37.6, ry: Math.PI } },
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
    const y = KL(j), step = j === 1 ? 1.6 : j === 0 || j === 2 ? 2 : 4, x0 = j === 1 ? 0.4 : j === 0 || j === 2 ? 2 : 3, z0 = j === 1 ? 1.0 : 0;
    const list = grid(x0, j === K_YP ? 70 : j === 1 ? 73 : 63, z0, 79, step, y);
    floors.push(list);
  }
  const plaza = grid(67, 110, -4, 84, 5, 0); K_SPECIAL.plaza = plaza.filter((_, i) => i % 4 === 0);
  for (const n of plaza) for (const m of near(floors[0], n, 6.5)) link(n, m);
  for (const S of K_FLIGHTS) {
    if (S.kind === 'mrail' || S.kind === 'esc' && false) continue;
    const d = Math.sign(S.zt - S.zb), cx = (S.x0 + S.x1) / 2 + KX;
    const B = { x: cx, z: S.zb - d * 1.2, y: S.y0 }, T = { x: cx, z: S.zt + d * 1.3, y: S.y1 };
    const fb = S.out ? plaza.concat(floors[0]) : floors[kFloorOf(S.y0)], ft = floors[kFloorOf(S.y1)];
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
  K_SPECIAL.stage = plaza.filter((n) => n.x - KX > 90 && n.x - KX < 98 && n.z > 48 && n.z < 78);
}
// アイテムの出る所
function kabukiPoint(j = -1) {
  for (let k = 0; k < 60; k++) {
    const f = j >= 0 ? j : Math.random() < 0.14 ? -1 : (Math.random() * KFL) | 0;
    let x, z, y;
    if (f < 0) { x = rand(67, 108); z = rand(-4, 84); y = 0; }
    else { x = rand(1, f === K_YP ? 71 : f === 1 ? 73 : 63); z = rand(f === 0 && Math.random() < 0.3 ? 19 : 1, 79); y = KL(f); }
    const X = x + KX;
    const s = surfaceAt(X, z, y + 0.3);
    if (Math.abs(s - y) > 0.3) continue;
    if (volsIn(X - 1, X + 1, z - 1, z + 1).some((v) => inRect(X, z, v, 0.7) && !['ceil', 'elev', 'edoor'].includes(v.tag) && topAt(v, X, z) > s + 0.3 && v.y0 < s + 1.8)) continue;
    if (!kReach({ x: X, z, y: s })) continue;
    return { x: X, z, y: s };
  }
  return { x: KX + 88, z: 30, y: 0 };
}
