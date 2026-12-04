
// =====================================================================
//  新宿駅ステージ(街ステージとは別の場所 OX に作り、試合ごとにどちらかを選ぶ)
//  北 = -Z。線路は南北。ホームは島式8本(1〜16番線、東から西へ)。
//  1階:中央通路(北)と南の通路(改札内)、東西のコンコース、南口ホール、駅ビル「LUMIRE」1階
//  2階:ホーム8本、ホームの南端をつなぐ南口デッキ、LUMIRE 2階(南改札)
//  外:東口の広場と西口ロータリー(まわりのビルは入れない)
// =====================================================================
const OX = 2400;
const SF2 = 8.4, SCEIL = 7.0, SROOF = 15.4;
const S_ISL = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => ({ k, X: 66 - 18 * k }));
const S_PX0 = -69, S_PX1 = 75;
const S_LUM = { x0: -40, x1: 60, z0: 74, z1: 104 };
const S_DECK = { x0: S_PX0, x1: S_PX1, z0: 60, z1: 74 };
const S_ELEV_K = [1, 5], S_WAIT_K = [2, 5];
const S_LINES = [
  ['1', '埼京線', '大宮・川越方面', '#00ac9a'], ['2', '埼京線', '大宮・川越方面', '#00ac9a'], ['3', '湘南新宿ライン', '大宮・宇都宮方面', '#f68b1e'], ['4', '湘南新宿ライン', '大船・小田原方面', '#f68b1e'],
  ['5', '特急', '成田空港方面', '#c8102e'], ['6', '特急', '成田空港方面', '#c8102e'], ['7', '中央本線', '高尾・甲府方面', '#5a7ac8'], ['8', '中央本線', '高尾・甲府方面', '#5a7ac8'],
  ['9', '特急', '松本・甲府方面', '#5a7ac8'], ['10', '特急', '松本・甲府方面', '#5a7ac8'], ['11', '中央線快速', '高尾方面', '#f15a22'], ['12', '中央線快速', '高尾方面', '#f15a22'],
  ['13', '中央・総武線', '御茶ノ水・千葉方面', '#ffd400'], ['14', '山手線', '渋谷・品川方面', '#80c241'], ['15', '山手線', '池袋・上野方面', '#80c241'], ['16', '中央・総武線', '三鷹方面', '#ffd400'],
];
const S_GATES = [['中央東改札', 'Central East Gate'], ['東改札', 'East Gate'], ['中央西改札', 'Central West Gate'], ['西改札', 'West Gate'], ['南改札', 'South Gate']];
// 階段・エスカレーター(上り)・ホームの穴
const S_STAIRS = [], S_HOLES = [], S_ESC = [];
for (const { X } of S_ISL) for (const d of [-1, 1]) {
  const zb = d * 30, zt = d * 50;
  S_STAIRS.push({ x0: X - 3.9, x1: X - 0.9, zb, zt });
  S_ESC.push({ x0: X + 0.3, x1: X + 1.7, zb, zt });
  S_HOLES.push({ x0: X - 4.1, x1: X + 1.9, z0: d < 0 ? -50 : 41.5, z1: d < 0 ? -41.5 : 50 });
}
S_STAIRS.push({ x0: 52, x1: 55, zb: 78, zt: 98 }, { x0: -37, x1: -34, zb: 98, zt: 78 });
S_ESC.push({ x0: 48.5, x1: 50, zb: 78, zt: 98 }, { x0: -32, x1: -30.5, zb: 98, zt: 78 });
S_HOLES.push({ x0: 48.3, x1: 55.2, z0: 89.5, z1: 98 }, { x0: -37.2, x1: -30.3, z0: 78, z1: 86.5 });
const S_SHAFTS = S_ELEV_K.map((k) => { const X = S_ISL[k].X; return { x0: X - 1.25, x1: X + 1.25, z0: -16, z1: -13.5, X }; });
const rampTop = (S, z) => SF2 * clamp((z - S.zb) / (S.zt - S.zb), 0, 1);
const S_RADAR = { solid: [], floor2: [], stairs: [] };
const S_TRAINS = [];
const S_ESC_MESHES = [];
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
const S_ELEVS = [];
const sAbs = (r) => ({ ...r, x0: r.x0 + OX, x1: r.x1 + OX });
const onStationPlatform = (p) => (p.y || 0) > SF2 - 0.6 && S_ISL.some(({ X }) => inRect(p.x - OX, p.z, { x0: X - 4.5, x1: X + 4.5, z0: -60, z1: 60 }));

beginStage('station', OX);
{
  const V = (x0, x1, z0, z1, top, y0 = 0, tag = 'bldg') => addVol(x0 + OX, x1 + OX, z0, z1, typeof top === 'function' ? (x, z) => top(x - OX, z) : top, y0, tag);
  const IN = 'sIn', OUT = 'sOut', GLOW = 'sGlow';
  const bx = (key, x0, x1, y0, y1, z0, z1, col) => box(key, x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, col);
  const solid = (r, y0, y1, col, tag = 'bldg', key = IN, radar = true) => { V(r.x0, r.x1, r.z0, r.z1, y1, y0, tag); bx(key, r.x0, r.x1, y0, y1, r.z0, r.z1, col); if (radar && y0 < 1) S_RADAR.solid.push(sAbs(r)); };
  const R = (x0, x1, z0, z1) => ({ x0, x1, z0, z1 });
  const WALL = 0xe4e2de;

  // ---------------- 絵(看板・床・天井) ----------------
  const repT = (t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  const FLOOR_T = repT(canvasTex(256, 256, (g) => {
    g.fillStyle = '#dcd8d0'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? '#d4d0c8' : '#e2ded6'; g.fillRect(i * 64 + 1, j * 64 + 1, 62, 62); }
    g.fillStyle = '#c2bdb4'; for (let k = 0; k <= 4; k++) { g.fillRect(k * 64 - 1, 0, 2, 256); g.fillRect(0, k * 64 - 1, 256, 2); }
  }));
  const CEIL_T = repT(canvasTex(256, 256, (g) => {
    g.fillStyle = '#f1f0ec'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#c9c8c4'; g.fillRect(0, 126, 256, 4); g.fillRect(126, 0, 4, 256);
    for (const [x, y] of [[64, 64], [192, 64], [64, 192], [192, 192]]) { const gr = g.createRadialGradient(x, y, 2, x, y, 26); gr.addColorStop(0, '#fffef4'); gr.addColorStop(1, 'rgba(241,240,236,0)'); g.fillStyle = gr; g.fillRect(x - 26, y - 26, 52, 52); g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 9, 0, Math.PI * 2); g.fill(); }
  }));
  const WOOD_T = repT(canvasTex(256, 64, (g) => { g.fillStyle = '#b88a5a'; g.fillRect(0, 0, 256, 64); for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#a87a4a' : '#c4966a'; g.fillRect(i * 16, 0, 14, 64); } }));
  const LANE_T = repT(canvasTex(128, 64, (g) => { g.fillStyle = '#d8342c'; g.fillRect(0, 0, 128, 64); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(30, 18); g.lineTo(78, 18); g.lineTo(78, 8); g.lineTo(100, 32); g.lineTo(78, 56); g.lineTo(78, 46); g.lineTo(30, 46); g.closePath(); g.fill(); }));
  const TACT_T = repT(canvasTex(64, 64, (g) => { g.fillStyle = '#f0c018'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#d8a810'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.beginPath(); g.arc(8 + i * 16, 8 + j * 16, 4, 0, Math.PI * 2); g.fill(); } }));
  const ESC_T = repT(canvasTex(64, 64, (g) => { g.fillStyle = '#5a5e66'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#8a8e96'; for (let i = 0; i < 8; i++) g.fillRect(i * 8, 0, 3, 64); g.fillStyle = '#f0c018'; g.fillRect(0, 0, 64, 4); }));
  const LED_T = canvasTex(512, 160, (g) => {
    g.fillStyle = '#0c0c0e'; g.fillRect(0, 0, 512, 160); g.fillStyle = '#2a2a30'; g.fillRect(0, 0, 512, 26);
    g.font = `800 16px ${FONT}`; g.fillStyle = '#e8e8e8'; g.textBaseline = 'middle'; g.fillText('発車 Departures', 10, 13); g.fillText('のりば', 440, 13);
    [['快速', '23:41', '高尾', '11'], ['普通', '23:46', '三鷹', '16'], ['各停', '23:52', '千葉', '13'], ['普通', '00:05', '大宮', '1']].forEach((r, i) => {
      const y = 44 + i * 32; g.font = `800 22px ${FONT}`; g.fillStyle = i % 2 ? '#ff9a2a' : '#5dff6a'; g.fillText(r[0], 10, y);
      g.fillStyle = '#ffb02a'; g.fillText(r[1], 90, y); g.fillText(r[2], 200, y); g.fillStyle = '#5dff6a'; g.fillText(r[3], 450, y);
    });
  });
  const GATE_T = canvasTex(512, 96 * 5, (g) => {
    S_GATES.forEach(([jp, en], k) => {
      const y = k * 96; g.fillStyle = '#2f9e4a'; g.fillRect(0, y, 512, 96); g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.textAlign = 'left';
      fitText(g, '新宿駅', 16, y + 34, 150, 34, FONT, '900'); g.font = `700 16px ${FONT}`; g.fillText('Shinjuku Station', 18, y + 70);
      g.textAlign = 'right'; fitText(g, jp, 496, y + 36, 300, 40, FONT, '900'); g.font = `700 18px ${FONT}`; g.fillText(en, 496, y + 74);
    });
  });
  const gateUV = (k) => [0, 1 - (k + 1) / 5, 1, 1 - k / 5];
  const LINE_T = canvasTex(512, 96 * 16, (g) => {
    S_LINES.forEach(([no, name, dest, col], k) => {
      const y = k * 96; g.fillStyle = '#18181c'; g.fillRect(0, y, 512, 96); g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.textAlign = 'center';
      g.font = `900 48px ${FONT}`; g.fillText(no, 50, y + 48); g.fillStyle = col; g.fillRect(100, y + 24, 46, 46);
      g.textAlign = 'left'; g.fillStyle = '#fff'; fitText(g, name, 158, y + 32, 340, 32, FONT, '900'); g.fillStyle = '#ddd'; fitText(g, dest, 158, y + 70, 340, 22, FONT, '700');
    });
  });
  const lineUV = (t) => [0, 1 - (t + 1) / 16, 1, 1 - t / 16];
  const YEL_T = canvasTex(512, 96 * 8, (g) => {
    S_ISL.forEach(({ k }) => {
      const y = k * 96, a = S_LINES[2 * k], b = S_LINES[2 * k + 1];
      g.fillStyle = '#f5d22a'; g.fillRect(0, y, 512, 92); g.fillStyle = '#1a1a1a'; g.textBaseline = 'middle'; g.textAlign = 'left';
      fitText(g, `↑ ${a[0]}・${b[0]}番線`, 16, y + 34, 480, 40, FONT, '900'); fitText(g, a[1] === b[1] ? `${a[1]}  ${a[2]}` : `${a[1]} / ${b[1]}`, 18, y + 72, 480, 22, FONT, '700');
    });
  });
  const yelUV = (k) => [0, 1 - (k + 1) / 8, 1, 1 - k / 8];
  const NAME_T = canvasTex(512, 160, (g) => {
    g.fillStyle = '#f8f8f6'; g.fillRect(0, 0, 512, 160); g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#111'; g.font = `900 64px ${FONT}`; g.fillText('新 宿', 256, 52); g.font = `700 18px ${FONT}`; g.fillText('しんじゅく  Shinjuku', 256, 96);
    g.fillStyle = '#3a8a4a'; g.fillRect(0, 114, 512, 46); g.fillStyle = '#fff'; g.font = `800 20px ${FONT}`; g.textAlign = 'left'; g.fillText('◀ 代々木 Yoyogi', 12, 137); g.textAlign = 'right'; g.fillText('新大久保 Shin-Okubo ▶', 500, 137);
  });
  const MALL_T = canvasTex(512, 384, (g) => {
    ['LUMIRE EST', 'LUMIRE 1', 'LUMIRE 2'].forEach((t, k) => {
      const y = k * 128; g.fillStyle = '#1b3f86'; g.fillRect(0, y, 512, 128); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
      fitText(g, t, 256, y + 56, 470, 66, '"Futura","Avenir Next","Helvetica Neue",Arial,sans-serif', '700'); g.font = `700 18px ${FONT}`; g.fillText('ルミール新宿  10:00 - 21:00', 256, y + 106);
    });
  });
  const mallUV = (k) => [0, 1 - (k + 1) / 3, 1, 1 - k / 3];
  const EXIT_T = canvasTex(1024, 320, (g) => {
    ['東口  East Exit', '西口  West Exit'].forEach((t, k) => {
      const y = k * 160; g.fillStyle = '#f4f6f2'; g.fillRect(0, y, 1024, 160); g.fillStyle = '#2f9e4a'; g.fillRect(0, y + 140, 1024, 20);
      g.fillStyle = '#2f9e4a'; g.textAlign = 'center'; g.textBaseline = 'middle'; fitText(g, '新宿駅', 330, y + 70, 420, 96, FONT, '900'); g.fillStyle = '#333'; fitText(g, t, 740, y + 70, 420, 56, FONT, '800');
    });
  });
  const exitUV = (k) => [0, k ? 0 : 0.5, 1, k ? 0.5 : 1];
  const AD_T = canvasTex(512, 256, (g) => {
    [['#2a6ad8', '#fff', '旅に出よう', '東北へ 2時間'], ['#ff5fa8', '#fff', '二丁目で', '朝まで乾杯'], ['#1fae8a', '#fff', 'NEW OPEN', 'LUMIRE 3F'], ['#ffcf3a', '#222', 'ウコンで', '明日も元気']].forEach(([bg, fg, a, b], i) => {
      const x = i * 128; g.fillStyle = '#fbfbfb'; g.fillRect(x, 0, 128, 256); g.fillStyle = bg; g.fillRect(x + 8, 8, 112, 240);
      g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; fitText(g, a, x + 64, 96, 104, 26, FONT, '900'); fitText(g, b, x + 64, 140, 104, 17, FONT, '800');
    });
  });
  const adUV = (k) => [k / 4, 0, (k + 1) / 4, 1];
  const LOCK_T = canvasTex(128, 128, (g) => {
    g.fillStyle = '#e6e8ec'; g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 3 ? '#d4d8de' : '#c2c8d0'; g.fillRect(i * 32 + 2, j * 32 + 2, 28, 28); g.fillStyle = '#3a6ad8'; g.fillRect(i * 32 + 22, j * 32 + 12, 4, 8); g.fillStyle = '#555'; g.font = `700 9px ${FONT}`; g.fillText(String(100 + i + j * 4), i * 32 + 4, j * 32 + 12); }
  });
  const KIPPU_T = canvasTex(128, 128, (g) => {
    g.fillStyle = '#d8dce2'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#2f9e4a'; g.fillRect(0, 0, 128, 22); g.fillStyle = '#fff'; g.font = `800 14px ${FONT}`; g.textAlign = 'center'; g.fillText('きっぷ', 64, 16);
    g.fillStyle = '#1a2a3a'; g.fillRect(14, 30, 100, 56); g.fillStyle = '#5ab0ff'; g.fillRect(18, 34, 92, 48); g.fillStyle = '#888'; g.fillRect(40, 96, 48, 6); g.fillRect(40, 110, 48, 6);
  });
  const SIGN_T = canvasTex(512, 96 * 4, (g) => {
    [['STATION CAFE', '#6b3f22', 'ひと休み'], ['待合室', '#20406a', 'Waiting Room'], ['コインロッカー', '#2a6ad8', 'Coin Lockers'], ['エレベーター', '#2a6ad8', 'Elevator']].forEach(([a, bg, b], k) => {
      const y = k * 96; g.fillStyle = bg; g.fillRect(0, y, 512, 92); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
      fitText(g, a, 256, y + 38, 470, 44, FONT, '900'); g.font = `700 20px ${FONT}`; g.fillText(b, 256, y + 76);
    });
  });
  const signUV = (k) => [0, 1 - (k + 1) / 4, 1, 1 - k / 4];

  // ---------------- 地面・外 ----------------
  {
    const gr = new THREE.Mesh(new THREE.PlaneGeometry(700, 600), new THREE.MeshLambertMaterial({ color: 0x3a3a40 }));
    gr.rotation.x = -Math.PI / 2; gr.position.set(0, -0.01, 30); scene.add(gr);
  }
  // 東口の広場・西口ロータリー
  for (const s of [1, -1]) {
    const x0 = s > 0 ? 96 : -136, x1 = s > 0 ? 136 : -90, xf = s > 0 ? 96 : -90;
    addSidewalk(s > 0 ? 96 : -96, s > 0 ? 102 : -90, -50, 50, false); V(s > 0 ? 96 : -96, s > 0 ? 102 : -90, -50, 50, SW_H, 0, 'sw');
    addSidewalk(x0, x1, -50, -46, false); V(x0, x1, -50, -46, SW_H, 0, 'sw'); addSidewalk(x0, x1, 46, 50, false); V(x0, x1, 46, 50, SW_H, 0, 'sw');
    const ic = s * 118;
    addSidewalk(ic - 7, ic + 7, -12, 12, false); V(ic - 7, ic + 7, -12, 12, SW_H, 0, 'sw');
    V(ic - 4, ic + 4, -4, 4, 1.25, 0, 'planter'); cyl(OUT, 4.4, 4.6, 1.1, ic, 0.55, 0, 0x9a8a7a, 18); cyl(OUT, 3.9, 3.9, 0.2, ic, 1.15, 0, 0x4a3a2a, 18);
    for (let k = 0; k < 18; k++) { const a = k / 18 * Math.PI * 2; box('sLeaf', 0.8, 0.5, 0.8, ic + Math.cos(a) * 3.2, 1.45, Math.sin(a) * 3.2, spick([0xe24a6a, 0xf0d040, 0xb04ad8, 0x5ab04a])); }
    for (const z of [-9, 9]) { cyl(OUT, 0.2, 0.26, 4, ic, 2.1, z, 0x5a4030, 6); const t = new THREE.IcosahedronGeometry(1.9, 0); t.translate(ic, 5, z); bag('sLeaf', colorize(t, 0x4a8a3e)); V(ic - 0.3, ic + 0.3, z - 0.3, z + 0.3, 4, 0, 'pole'); }
    for (const [x, z] of [[ic - 12, -30], [ic - 12, -22], [ic + 12, 26], [ic + 12, 34]]) { V(x - 0.9, x + 0.9, z - 2.2, z + 2.2, 1.5, 0, 'car'); bx(OUT, x - 0.9, x + 0.9, 0.3, 1.1, z - 2.2, z + 2.2, 0x2a2a2a); bx(OUT, x - 0.8, x + 0.8, 1.1, 1.55, z - 1.2, z + 1.0, 0x1a1a20); bx(GLOW, x - 0.2, x + 0.2, 1.55, 1.75, z - 0.2, z + 0.2, 0xffd040); }
    for (const z of [-40, 40]) { V(ic - 6, ic + 6, z - 1.3, z + 1.3, 3.2, 0, 'car'); bx(OUT, ic - 6, ic + 6, 0.4, 3.2, z - 1.3, z + 1.3, 0x3a8a5a); bx(GLOW, ic - 5.6, ic + 5.6, 1.7, 2.5, z - 1.32, z + 1.32, 0xbfe0f4); }
    for (const z of [-24, 24]) for (let x = Math.min(xf, ic) + 2; x < Math.max(xf, ic) - 8; x += 1) mark(x + 0.5, z - 2.4 + (x % 2) * 0, x + 1, z + 2.4);
    for (let z = -44; z < 44; z += 6) { mark(ic - 9.2, z, ic - 9.0, z + 3); mark(ic + 9.0, z, ic + 9.2, z + 3); }
    // まわりのビル(入れない)
    const outer = s > 0 ? [R(136, 170, -62, 104), R(97, 136, -62, -50), R(97, 136, 50, 104)] : [R(-170, -136, -62, 104), R(-136, -91, -62, -50), R(-136, -91, 50, 104)];
    for (const r of outer) { V(r.x0, r.x1, r.z0, r.z1, 80, 0, 'bldg'); S_RADAR.solid.push(sAbs(r)); }
    for (let z = -62; z < 104; z += 16) addBuildingBox(spick(FACADES.slice(0, 6)), s > 0 ? 136 : -152, s > 0 ? 152 : -136, z, z + 15, srnd(18, 48));
    for (const [za, zb] of [[-62, -50], [50, 104]]) for (let x = s > 0 ? 97 : -136; x < (s > 0 ? 136 : -91) - 4; x += 13) addBuildingBox(spick(FACADES.slice(0, 6)), x, x + 12, za, zb, srnd(16, 40));
    for (const [x, z, k] of [[s > 0 ? 136 : -136, -20, 1], [s > 0 ? 136 : -136, 20, 3]]) quad('sf', x - s * 0.05, SHOP_H / 2, z, -s, 0, 10, SHOP_H, atlasUV(SF, spick(sfCells[k === 1 ? 'izakaya' : 'karaoke'])));
  }
  // 北(線路が続く)と南の外側
  for (let x = -66; x < 74; x += 14) addBuildingBox(spick(FACADES.slice(0, 6)), x, x + 13, 106, 120, srnd(18, 40));
  bx(OUT, S_PX0, S_PX1, 0, 7.0, -420, -62, 0x6a6660);

  // ---------------- 1階:壁・構造 ----------------
  const holesN = S_HOLES.slice(0, 16);
  const stairwells = S_ISL.flatMap(({ X }) => [R(X - 4.1, X + 1.9, -50, -34), R(X - 4.1, X + 1.9, 34, 50)]);
  for (const r of subRects(R(S_PX0, S_PX1, -62, -34), stairwells)) solid(r, 0, SCEIL, WALL);
  for (const r of subRects(R(S_PX0, S_PX1, 34, 62), stairwells)) solid(r, 0, SCEIL, WALL);
  for (const r of subRects(R(S_PX0, S_PX1, -16, 16), [R(1, 7, -16, 16), ...S_SHAFTS])) solid(r, 0, SCEIL, WALL);
  for (const x of [75, -72]) for (const [a, b] of [[-62, -34], [-16, 16], [34, 62]]) solid(R(x, x + 3, a, b), 0, SCEIL, WALL);
  // 東西のコンコースの外壁(出口)・南の壁
  solid(R(78, 97, -61, -60), 0, SCEIL, WALL); solid(R(-91, -72, -61, -60), 0, SCEIL, WALL);
  for (const [s, x] of [[1, 96], [-1, -91]]) for (const [a, b] of [[-60, -28], [-18, 18], [28, 74]]) {
    V(x, x + 1, a, b, SCEIL, 0, 'bldg'); S_RADAR.solid.push(sAbs(R(x, x + 1, a, b)));
    bx(OUT, x, x + 1, 0, 0.6, a, b, 0x5a5e66); bx(GLOW, x + 0.1, x + 0.9, 0.6, 5.2, a, b, 0x9cc6dc); bx(OUT, x, x + 1, 5.2, SCEIL, a, b, 0x3a3e48);
    for (let z = a + 2.5; z < b - 0.5; z += 2.5) bx(OUT, x + (s > 0 ? 0.9 : -0.1), x + (s > 0 ? 1.1 : 0.1), 0.6, 5.2, z - 0.07, z + 0.07, 0x4a4e58);
  }
  for (const [s, x] of [[1, 97.05], [-1, -91.05]]) quad('sExit', x, 6.0, 0, s, 0, 12, 1.9, exitUV(s > 0 ? 0 : 1));
  for (const [a, b] of [[-91, -40], [60, 97]]) solid(R(a, b, 74, 75), 0, SCEIL, WALL);
  // 駅ビル(東西のコンコースの上)
  for (const [x0, x1, k, s] of [[78, 97, 0, 1], [-91, -72, 1, -1]]) {
    V(x0, x1, -60, 74, 36, SCEIL, 'bldg');
    addBuildingBox(FACADES[1], x0, x1, -60, 74, 32, SCEIL);
    quad('sMall', s > 0 ? x1 + 0.06 : x0 - 0.06, 26, 0, s, 0, 18, 4.5, mallUV(k));
  }
  for (const F of FACADES) if (F.geos.length) { scene.add(new THREE.Mesh(mergeGeometries(F.geos, false), F.mat)); F.geos = []; }
  // LUMIRE(1階・2階)
  const L = S_LUM;
  for (const [a, b] of [[L.x0, -30], [-12, 12], [30, 40], [46, L.x1]]) solid(R(a, b, 74, 75), 0, SCEIL, WALL);
  for (const r of [R(L.x0 - 1, L.x0, 74, L.z1 + 1), R(L.x1, L.x1 + 1, 74, L.z1 + 1), R(L.x0 - 1, L.x1 + 1, L.z1, L.z1 + 1)]) solid(r, 0, SROOF, WALL);
  for (const [a, b] of [[L.x0, 2], [18, L.x1]]) solid(R(a, b, 74, 75), SF2, SROOF, WALL, 'bldg', IN, false);
  quad('sMall', 0, 5.6, 73.94, 0, -1, 9, 2.25, mallUV(2));
  // 天井・2階の床(穴以外)
  const holes = [...S_HOLES, ...S_SHAFTS];
  for (const r of subRects(R(-91, 97, -61, 75), holes)) V(r.x0, r.x1, r.z0, r.z1, SF2, SCEIL, 'ceil');
  for (const r of subRects(R(L.x0, L.x1, 75, L.z1), holes)) V(r.x0, r.x1, r.z0, r.z1, SF2, SCEIL, 'ceil');
  V(S_PX0, S_PX1, -60, 74, SROOF + 0.4, SROOF, 'ceil'); V(L.x0, L.x1, 74, L.z1, SROOF + 0.4, SROOF, 'ceil');
  // 1階の床・天井の見た目(通れる所だけ)
  const floors1 = [R(S_PX0, S_PX1, -34, -16), R(S_PX0, S_PX1, 16, 34), R(1, 7, -16, 16), R(75, 78, -34, -16), R(75, 78, 16, 34), R(-72, -69, -34, -16), R(-72, -69, 16, 34),
    R(78, 96, -60, 74), R(-90, -72, -60, 74), R(-72, 78, 62, 74), R(L.x0, L.x1, 75, L.z1), ...stairwells];
  for (const f of floors1) {
    floorQuad('sFloor', f.x0, f.z0, f.x1, f.z1, 0.03, [f.x0 / 4, f.z0 / 4, f.x1 / 4, f.z1 / 4]);
    for (const r of subRects(f, holes)) floorQuad('sCeil', r.x0, r.z0, r.x1, r.z1, SCEIL - 0.02, [r.x0 / 5, r.z0 / 5, r.x1 / 5, r.z1 / 5]);
  }
  // 中央通路・南通路の赤い誘導帯と点字ブロック
  for (const z of [-25, 25]) {
    floorQuad('sLane', -88, z - 0.7, 95, z + 0.7, 0.04, [0, 0, 183 / 2.8, 1]);
    floorQuad('sTact', -88, z + 3.2, 95, z + 3.6, 0.045, [0, 0, 183 / 0.5, 1]);
  }
  // 改札(通路の東西の端)
  const gateLine = (x0, z0, z1, k, face) => {
    const zc = (z0 + z1) / 2, zl = zc < 0 ? -22.5 : 22.5;
    for (let z = zl + 0.8; z < z1 - 0.3; z += 1.6) gm(x0, z); for (let z = zl - 0.8; z > z0 + 0.3; z -= 1.6) gm(x0, z);
    solid(R(x0 - 0.1, x0 + 3.1, z0, z1), 4.6, SCEIL, 0x2f9e4a, 'bldg', IN, false);
    for (const s of [1, -1]) quad('sGate', x0 + 1.5 + s * 1.62, 5.8, zc, s, 0, 10, 1.9, gateUV(k));
    for (const dz of [-6, 0, 6]) quad('sLed', face > 0 ? x0 + 3.2 : x0 - 0.2, 4.0, zc + dz, face, 0, 4.2, 1.3, null);
  };
  function gm(x0, z) {
    V(x0, x0 + 3, z - 0.18, z + 0.18, 1.1, 0, 'gate');
    bx(IN, x0, x0 + 3, 0, 1.0, z - 0.18, z + 0.18, 0xb8bcc4); bx(GLOW, x0 + 0.1, x0 + 2.9, 1.0, 1.1, z - 0.2, z + 0.2, 0x2fb85a);
    bx(GLOW, x0 + 2.95, x0 + 3.05, 0.75, 0.95, z - 0.12, z + 0.12, 0x3ad0ff); bx(GLOW, x0 - 0.05, x0 + 0.05, 0.75, 0.95, z - 0.12, z + 0.12, 0x3aff7a);
  }
  gateLine(75, -34, -16, 0, 1); gateLine(75, 16, 34, 1, 1); gateLine(-72, -34, -16, 2, -1); gateLine(-72, 16, 34, 3, -1);
  // 南改札(2階:南口デッキ → LUMIRE 2階)
  for (let m = -4; m <= 4; m++) for (const sg of [-1, 1]) {
    const x = 10 + sg * (0.8 + 1.6 * m); if (m < 0 || x < 2.5 || x > 17.5) continue;
    V(x - 0.18, x + 0.18, 73, 76, SF2 + 1.1, SF2, 'gate');
    bx(IN, x - 0.18, x + 0.18, SF2, SF2 + 1.0, 73, 76, 0xb8bcc4); bx(GLOW, x - 0.2, x + 0.2, SF2 + 1.0, SF2 + 1.1, 73.1, 75.9, 0x2fb85a);
  }
  solid(R(2, 18, 74, 75), SF2 + 4.6, SROOF, 0x2f9e4a, 'bldg', IN, false);
  quad('sGate', 10, SF2 + 5.8, 73.94, 0, -1, 10, 1.9, gateUV(4));
  // 券売機・コインロッカー・案内
  for (const [xw, s] of [[78, 1], [-72, -1]]) for (const z of [-44, -40, 40, 44]) {
    solid(s > 0 ? R(xw, xw + 0.8, z - 1.6, z + 1.6) : R(xw - 0.8, xw, z - 1.6, z + 1.6), 0, 2.0, 0xd8dce2, 'kiosk');
    for (let k = -1; k <= 1; k++) quad('sKippu', xw + s * 0.82, 1.2, z + k, s, 0, 0.95, 1.2, null);
  }
  const locker = (x0, x1, z, face) => {
    const r = face > 0 ? R(x0, x1, z, z + 0.7) : R(x0, x1, z - 0.7, z); solid(r, 0, 2.1, 0xdadde2, 'locker');
    for (let x = x0 + 0.5; x < x1; x += 1) quad('sLock', x, 1.05, face > 0 ? z + 0.71 : z - 0.71, 0, face, 1.0, 2.0, null);
    quad('sSign', (x0 + x1) / 2, 2.6, face > 0 ? z + 0.02 : z - 0.02, 0, face, 3.0, 0.56, signUV(2));
  };
  for (const { X, k } of S_ISL) { if (k % 2) locker(X + 4, X + 8, -16, -1); else locker(X + 4, X + 8, 16, 1); }
  locker(84, 90, -60, 1); locker(-86, -80, -60, 1);
  // 通路の柱(広告つき)とお店
  const PILL = [];
  for (const { X } of S_ISL) for (const z of [-28, 28]) PILL.push([X - 9, z]);
  PILL.push([82, -12], [82, 40], [-77, -12], [-77, 40], [-30, 71.5], [30, 71.5], [-55, 71.5], [55, 71.5], [-10, 90], [30, 90]);
  for (const [x, z] of PILL) {
    solid(R(x - 0.7, x + 0.7, z - 0.7, z + 0.7), 0, SCEIL, 0xf4f4f2, 'pillar', GLOW);
    for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) quad('sAd', x + nx * 0.72, 2.6, z + nz * 0.72, nx, nz, 1.1, 2.2, adUV((srand() * 4) | 0));
  }
  for (let x = S_PX0 + 3; x < S_PX1 - 3; x += 6) {
    if (S_SHAFTS.some((sh) => Math.abs(sh.X - x) < 3) || (x > -2 && x < 10)) continue;
    const lockN = S_ISL.some(({ X, k }) => k % 2 && x > X + 1.5 && x < X + 10.5), lockS = S_ISL.some(({ X, k }) => !(k % 2) && x > X + 1.5 && x < X + 10.5);
    if (!lockN) quad('sf', x, SHOP_H / 2, -15.98, 0, -1, 5.4, SHOP_H, atlasUV(SF, spick(sfCells.glass.concat(sfCells.ramen, sfCells.izakaya))));
    if (!lockS) quad('sf', x, SHOP_H / 2, 15.98, 0, 1, 5.4, SHOP_H, atlasUV(SF, spick(sfCells.glass.concat(sfCells.karaoke, sfCells.bar))));
  }
  for (let x = L.x0 + 4; x < L.x1 - 3; x += 7) for (const y of [0, SF2]) { if (y === 0 || !(x > 44)) quad('sf', x, y + SHOP_H / 2, L.z1 - 0.02, 0, -1, 6.2, SHOP_H, atlasUV(SF, spick(sfCells.glass.concat(sfCells.club, sfCells.karaoke)))); }
  for (let z = 80; z < 102; z += 7) for (const y of [0, SF2]) { quad('sf', L.x0 + 0.02, y + SHOP_H / 2, z, 1, 0, 6.2, SHOP_H, atlasUV(SF, spick(sfCells.glass))); quad('sf', L.x1 - 0.02, y + SHOP_H / 2, z, -1, 0, 6.2, SHOP_H, atlasUV(SF, spick(sfCells.glass.concat(sfCells.ramen)))); }
  for (const [x, z] of [[-14, 94], [14, 86]]) for (const y of [0, SF2]) { solid(R(x - 2.2, x + 2.2, z - 1.2, z + 1.2), y, y + 1.1, 0xe8e2d8, 'counter', IN, y === 0); bx(GLOW, x - 2.3, x + 2.3, y + 1.1, y + 1.16, z - 1.3, z + 1.3, 0xfff4e0); }
  // 黄色い案内(階段の下)
  for (const { X, k } of S_ISL) for (const d of [-1, 1]) {
    const z = d * 27.5; bx(IN, X - 2.43, X - 2.37, 4.6, SCEIL, z - 0.03, z + 0.03, 0x8a8e96);
    for (const s of [1, -1]) quad('sYel', X - 2.4, 4.0, z + s * 0.04, 0, s, 3.6, 0.68, yelUV(k));
  }
  // 天井の照明の帯
  for (const f of floors1) if (f.x1 - f.x0 > 8) for (let x = f.x0 + 4; x < f.x1; x += 10) for (const r of subRects(R(x - 0.25, x + 0.25, f.z0 + 1, f.z1 - 1), holes)) bx(GLOW, r.x0, r.x1, SCEIL - 0.08, SCEIL - 0.02, r.z0, r.z1, 0xfffaf0);

  // ---------------- 階段・エスカレーター ----------------
  for (const S of S_STAIRS) {
    const d = Math.sign(S.zt - S.zb), top = (x, z) => rampTop(S, z);
    V(S.x0, S.x1, Math.min(S.zb, S.zt), Math.max(S.zb, S.zt), top, 0, 'stair');
    const n = 26;
    for (let k = 0; k < n; k++) { const za = S.zb + d * k * 20 / n, zb2 = za + d * 20 / n, hh = SF2 * (k + 1) / n; bx(IN, S.x0, S.x1, Math.max(0, hh - 0.9), hh, Math.min(za, zb2), Math.max(za, zb2) + 0.01, k % 2 ? 0xb8b4ac : 0xc4c0b8); bx(GLOW, S.x0, S.x1, hh - 0.02, hh + 0.005, d > 0 ? za : zb2 - 0.12, d > 0 ? za + 0.12 : zb2, 0xf0c018); }
  }
  for (const E of S_ESC) {
    const d = Math.sign(E.zt - E.zb);
    const v = V(E.x0, E.x1, Math.min(E.zb, E.zt), Math.max(E.zb, E.zt), (x, z) => rampTop(E, z), 0, 'esc'); v.push = d * 2.4;
    const g = new THREE.PlaneGeometry(E.x1 - E.x0, Math.hypot(20, SF2)); g.rotateX(-Math.PI / 2); g.rotateX(d > 0 ? -Math.atan2(SF2, 20) : Math.atan2(SF2, 20));
    g.translate((E.x0 + E.x1) / 2, SF2 / 2 + 0.02, (E.zb + E.zt) / 2);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: ESC_T.clone() })); m.material.map.needsUpdate = true; m.material.map.repeat.set(1, 12); scene.add(m); S_ESC_MESHES.push([m, d]);
    // 手すり(左右)と、階段との仕切り
    for (const [a, b] of [[E.x0 - 0.15, E.x0], [E.x1, E.x1 + 0.15]]) {
      V(a, b, Math.min(E.zb, E.zt), Math.max(E.zb, E.zt), (x, z) => rampTop(E, z) + 1.05, 0, 'rail');
      for (let k = 0; k < 10; k++) { const za = E.zb + d * k * 2, hm = rampTop(E, za + d); bx(IN, a, b, 0, hm + 1.0, Math.min(za, za + 2 * d), Math.max(za, za + 2 * d), 0x4a4e58); }
    }
  }
  for (const S of S_STAIRS) for (const [a, b] of [[S.x0 - 0.15, S.x0], [S.x1, S.x1 + 0.15]]) {
    if (S_ESC.some((E) => Math.abs(E.x0 - 0.15 - a) < 0.6 || Math.abs(E.x1 - b) < 0.6)) continue;
    const d = Math.sign(S.zt - S.zb);
    V(a, b, Math.min(S.zb, S.zt), Math.max(S.zb, S.zt), (x, z) => rampTop(S, z) + 1.1, 0, 'rail');
    for (let k = 0; k < 10; k++) { const za = S.zb + d * k * 2, hm = rampTop(S, za + d); bx(IN, a, b, 0, hm + 1.0, Math.min(za, za + 2 * d), Math.max(za, za + 2 * d), 0xd8d8de); }
  }
  // 階段とエスカレーターの間の仕切り
  for (const { X } of S_ISL) for (const d of [-1, 1]) {
    const S = { zb: d * 30, zt: d * 50 };
    V(X - 0.9, X + 0.15, Math.min(S.zb, S.zt), Math.max(S.zb, S.zt), (x, z) => rampTop(S, z) + 1.1, 0, 'rail');
    for (let k = 0; k < 10; k++) { const za = S.zb + d * k * 2, hm = rampTop(S, za + d); bx(IN, X - 0.9, X + 0.15, 0, hm + 1.0, Math.min(za, za + 2 * d), Math.max(za, za + 2 * d), 0xd8d8de); }
  }
  for (const [x0, x1, zb, zt] of [[50, 52, 78, 98], [-34, -32, 98, 78]]) {
    const S = { zb, zt }, d = Math.sign(zt - zb);
    V(x0, x1, Math.min(zb, zt), Math.max(zb, zt), (x, z) => rampTop(S, z) + 1.1, 0, 'rail');
    for (let k = 0; k < 10; k++) { const za = zb + d * k * 2, hm = rampTop(S, za + d); bx(IN, x0, x1, 0, hm + 1.0, Math.min(za, za + 2 * d), Math.max(za, za + 2 * d), 0xd8d8de); }
  }
  // 2階の穴のまわりの手すり(上り口は開ける)
  for (const h of S_HOLES) {
    const isPlat = h.z1 < 0 || h.z0 > 0 && h.z0 < 60, up = isPlat ? (h.z1 < 0 ? 'z0' : 'z1') : (h.x0 > 0 ? 'z1' : 'z0');
    const rails = [R(h.x0 - 0.15, h.x0, h.z0, h.z1), R(h.x1, h.x1 + 0.15, h.z0, h.z1)];
    rails.push(up === 'z0' ? R(h.x0 - 0.15, h.x1 + 0.15, h.z1, h.z1 + 0.15) : R(h.x0 - 0.15, h.x1 + 0.15, h.z0 - 0.15, h.z0));
    for (const r of rails) { V(r.x0, r.x1, r.z0, r.z1, SF2 + 1.1, SF2, 'rail'); bx(OUT, r.x0, r.x1, SF2, SF2 + 1.05, r.z0, r.z1, 0xe0e0e6); }
  }

  // ---------------- エレベーター ----------------
  for (const sh of S_SHAFTS) {
    const e = { ...sh, y: 0 };
    V(sh.x0 + 0.05, sh.x1 - 0.05, sh.z0 + 0.05, sh.z1 - 0.05, () => e.y, -1, 'elev');
    V(sh.x0, sh.x1, sh.z0 - 0.2, sh.z0, () => (e.y < 0.05 ? 0 : 2.6), 0, 'edoor');
    V(sh.x0, sh.x1, sh.z0 - 0.2, sh.z0, () => (e.y > SF2 - 0.05 ? 0 : SF2 + 1.3), SF2, 'edoor');
    for (const r of [R(sh.x0 - 0.15, sh.x0, sh.z0, sh.z1), R(sh.x1, sh.x1 + 0.15, sh.z0, sh.z1), R(sh.x0 - 0.15, sh.x1 + 0.15, sh.z1, sh.z1 + 0.15)]) { V(r.x0, r.x1, r.z0, r.z1, SF2 + 2.6, SF2, 'rail'); bx(GLOW, r.x0, r.x1, SF2, SF2 + 2.6, r.z0, r.z1, 0xa8d0e4); }
    bx(OUT, sh.x0 - 0.15, sh.x1 + 0.15, SF2 + 2.6, SF2 + 2.9, sh.z0 - 0.2, sh.z1 + 0.15, 0x6a6e78);
    const cab = new THREE.Group();
    const cb = new THREE.Mesh(new THREE.BoxGeometry(sh.x1 - sh.x0 - 0.1, 0.3, sh.z1 - sh.z0 - 0.1), new THREE.MeshLambertMaterial({ color: 0x8a8e96 })); cb.position.y = -0.15; cab.add(cb);
    for (const sx of [-1, 1]) { const w = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.4, sh.z1 - sh.z0 - 0.1), new THREE.MeshBasicMaterial({ color: 0xcfe6f2, transparent: true, opacity: 0.35, depthWrite: false })); w.position.set(sx * ((sh.x1 - sh.x0) / 2 - 0.08), 1.2, 0); cab.add(w); }
    cab.position.set((sh.x0 + sh.x1) / 2, 0, (sh.z0 + sh.z1) / 2); scene.add(cab); e.mesh = cab;
    const door = new THREE.Mesh(new THREE.BoxGeometry(sh.x1 - sh.x0, 2.5, 0.08), new THREE.MeshLambertMaterial({ color: 0xa8acb4 })); door.position.set((sh.x0 + sh.x1) / 2, 1.25, sh.z0 - 0.1); scene.add(door); e.door1 = door;
    const door2 = door.clone(); door2.position.y = SF2 + 1.25; scene.add(door2); e.door2 = door2;
    quad('sSign', (sh.x0 + sh.x1) / 2, 3.2, sh.z0 - 0.22, 0, -1, 2.6, 0.5, signUV(3)); quad('sSign', (sh.x0 + sh.x1) / 2, SF2 + 3.2, sh.z0 - 0.22, 0, -1, 2.6, 0.5, signUV(3));
    S_ELEVS.push(e);
  }

  // ---------------- 2階:ホーム・線路・屋根 ----------------
  const RAILTOP = 7.45;
  S_ISL.forEach(({ X, k }) => {
    for (const s of [1, -1]) {
      const tx = X + s * 6.75, no = 2 * k + (s > 0 ? 0 : 1);
      bx(OUT, tx - 2.25, tx + 2.25, 6.8, 7.2, -420, 59, 0x4a4440);
      for (const o of [-0.75, 0.75]) bx(OUT, tx + o - 0.06, tx + o + 0.06, 7.2, RAILTOP, -420, 58.5, 0xa8a8b0);
      for (let z = -60; z < 58; z += 1.2) bx(OUT, tx - 1.3, tx + 1.3, 7.18, 7.26, z, z + 0.3, 0x6a5a4a);
      bx(OUT, tx - 1.4, tx + 1.4, 7.2, 8.4, 58.6, 59.6, 0xd8302a);
      S_TRAINS.push({ x: tx, no, col: S_LINES[no][3], P: 40 + ((no * 7) % 22), off: (no * 13) % 37 });
    }
    // ホームの床
    const P = R(X - 4.5, X + 4.5, -60, 60);
    for (const r of subRects(P, holes)) bx(OUT, r.x0, r.x1, 7.0, SF2 - 0.02, r.z0, r.z1, 0x8e8c88);
    for (const r of subRects(P, holes)) floorQuad('sPlat', r.x0, r.z0, r.x1, r.z1, SF2 + 0.01, null, 0x9c9a96);
    for (const [a, b] of [[P.x0, P.x0 + 0.35], [P.x1 - 0.35, P.x1]]) floorQuad('sPlat', a, P.z0, b, P.z1, SF2 + 0.02, null, 0xf0f0ec);
    for (const [a, b] of [[P.x0 + 0.9, P.x0 + 1.4], [P.x1 - 1.4, P.x1 - 0.9]]) floorQuad('sTact', a, P.z0, b, P.z1, SF2 + 0.025, [0, 0, 1, 240]);
    S_RADAR.floor2.push(sAbs(P));
    // 端(落ちないための見えない柵)
    for (const [a, b] of [[P.x0 - 0.3, P.x0], [P.x1, P.x1 + 0.3]]) V(a, b, -60.3, 60, SF2 + 1.2, SF2, 'edge');
    V(P.x0, P.x1, -60.3, -60, SF2 + 1.2, SF2, 'rail'); bx(OUT, P.x0, P.x1, SF2, SF2 + 1.1, -60.25, -60.1, 0xd8d8de);
    // 柱・ベンチ・自販機・駅名標・のりば案内
    for (const z of [-30, -22, 22, 30]) solid(R(X - 0.35, X + 0.35, z - 0.35, z + 0.35), SF2, SROOF, 0xe8e8ec, 'pillar', OUT, false);
    for (const z of [-10, 10, -36, 36]) { if (S_WAIT_K.includes(k) && Math.abs(z) < 12) continue; solid(R(X - 4.0, X - 3.2, z - 1.6, z + 1.6), SF2, SF2 + 0.5, 0x3a6ad8, 'bench', OUT, false); bx(OUT, X - 4.0, X - 3.9, SF2 + 0.5, SF2 + 1.1, z - 1.6, z + 1.6, 0x3a6ad8); }
    if (!S_WAIT_K.includes(k)) { solid(R(X - 1.0, X, -1.6, -0.6), SF2, SF2 + 1.9, 0xd8302a, 'vend', OUT, false); quad('vend', X + 0.02, SF2 + 1.15, -1.1, 1, 0, 0.9, 1.2, null); }
    for (const z of [-26, 26]) { bx(OUT, X - 0.03, X + 0.03, SF2 + 5.2, SROOF - 0.6, z - 0.03, z + 0.03, 0x8a8e96); for (const s of [1, -1]) quad('sName', X + s * 0.04, SF2 + 4.6, z, s, 0, 4.2, 1.3, null); }
    for (const z of [-8, 8]) { bx(OUT, X - 0.03, X + 0.03, SF2 + 6.1, SROOF - 0.6, z - 0.03, z + 0.03, 0x8a8e96); quad('sLine', X + 0.04, SF2 + 5.6, z, 1, 0, 3.6, 0.68, lineUV(2 * k)); quad('sLine', X - 0.04, SF2 + 5.6, z, -1, 0, 3.6, 0.68, lineUV(2 * k + 1)); }
    // 屋根
    bx(OUT, X - 5.5, X + 5.5, SROOF, SROOF + 0.3, -62, 74, 0x7a7e88);
    bx(GLOW, X - 0.9, X + 0.9, SROOF - 0.02, SROOF + 0.31, -60, 72, 0xe8f2ff);
    for (let z = -60; z <= 72; z += 6) bx(OUT, X - 5.5, X + 5.5, SROOF - 0.6, SROOF, z - 0.08, z + 0.08, 0x5a5e68);
  });
  // 待合室(酔いがさめる場所)
  for (const k of S_WAIT_K) {
    const X = S_ISL[k].X;
    for (const r of [R(X - 2.6, X - 2.5, -5, 5), R(X - 2.6, X + 2.6, -5.1, -5), R(X - 2.6, X + 2.6, 5, 5.1), R(X + 2.5, X + 2.6, -5, -1.3), R(X + 2.5, X + 2.6, 1.3, 5)]) { V(r.x0, r.x1, r.z0, r.z1, SF2 + 3, SF2, 'glass'); bx('sGlass', r.x0, r.x1, SF2, SF2 + 3, r.z0, r.z1, 0xa8d8ee); }
    bx(OUT, X - 2.7, X + 2.7, SF2 + 3, SF2 + 3.2, -5.2, 5.2, 0x6a6e78); bx(GLOW, X - 2.4, X + 2.4, SF2 + 2.9, SF2 + 2.98, -4.8, 4.8, 0xfff4e0);
    for (const z of [-3.6, 3.6]) solid(R(X - 2.3, X - 1.5, z - 1.0, z + 1.0), SF2, SF2 + 0.5, 0x8a5a3a, 'bench', OUT, false);
    quad('sSign', X + 2.68, SF2 + 3.45, 0, 1, 0, 2.6, 0.5, signUV(1));
  }
  // 南口デッキ(ホームの南端をつなぐ2階の広場)
  floorQuad('sDeck', S_DECK.x0, 60, S_DECK.x1, 74, SF2 + 0.012, [S_DECK.x0 / 4, 60 / 4, S_DECK.x1 / 4, 74 / 4]);
  bx(OUT, S_DECK.x0, S_DECK.x1, 7.0, SF2 - 0.02, 60, 74, 0x8e8c88);
  S_RADAR.floor2.push(sAbs(S_DECK));
  {
    const gaps = subRects(R(S_PX0, S_PX1, 60, 60.3), S_ISL.map(({ X }) => R(X - 4.5, X + 4.5, 59, 61)));
    for (const r of [...gaps, R(S_PX0 - 0.3, S_PX0, 60, 74), R(S_PX1, S_PX1 + 0.3, 60, 74), R(S_PX0, L.x0, 73.7, 74), R(L.x1, S_PX1, 73.7, 74)]) { V(r.x0, r.x1, r.z0, r.z1, SF2 + 1.2, SF2, 'rail'); bx(OUT, r.x0, r.x1, SF2, SF2 + 1.1, r.z0, r.z1, 0xd8d8de); }
  }
  // LUMIRE 2階の床
  for (const r of subRects(R(L.x0, L.x1, 75, L.z1), holes)) floorQuad('sFloor', r.x0, r.z0, r.x1, r.z1, SF2 + 0.012, [r.x0 / 4, r.z0 / 4, r.x1 / 4, r.z1 / 4]);
  S_RADAR.floor2.push(sAbs(R(L.x0, L.x1, 75, L.z1)));
  for (const r of subRects(R(L.x0, L.x1, 75, L.z1), holes)) floorQuad('sCeil', r.x0, r.z0, r.x1, r.z1, SROOF - 0.02, [r.x0 / 5, r.z0 / 5, r.x1 / 5, r.z1 / 5]);
  for (let x = L.x0 + 5; x < L.x1; x += 10) bx(GLOW, x - 0.25, x + 0.25, SROOF - 0.08, SROOF - 0.02, 76, L.z1 - 1, 0xfffaf0);
  // カフェ(東西のコンコース)
  for (const [x, s] of [[93, 1], [-87, -1]]) {
    solid(R(x - 0.6, x + 0.6, -6, 6), 0, 1.1, 0x6b3f22, 'counter');
    bx(GLOW, x - 0.7, x + 0.7, 1.1, 1.16, -6.1, 6.1, 0xfff0d8);
    quad('sSign', x + s * 2.4 - s * 0.07, 3.6, 0, -s, 0, 5, 0.95, signUV(0));
    bx(IN, x + s * 2.4 - 0.05, x + s * 2.4 + 0.05, 3.1, 4.1, -2.6, 2.6, 0x6b3f22);
    floorQuad('sWood', s > 0 ? x - 6 : x + 1, -7, s > 0 ? x - 1 : x + 6, 7, 0.045, [0, 0, 5, 1]);
  }
  // 天井(LUMIRE 1階の入口の上の看板以外)・LUMIREのサイン
  for (const S of [...S_STAIRS, ...S_ESC]) S_RADAR.stairs.push(sAbs(R(S.x0, S.x1, Math.min(S.zb, S.zt), Math.max(S.zb, S.zt))));

  // ---------------- まとめて描画に登録 ----------------
  const basic = (o = {}) => new THREE.MeshBasicMaterial({ vertexColors: true, ...o });
  flushBag(IN, basic({ color: 0xf0f0f0 }));
  flushBag(OUT, new THREE.MeshLambertMaterial({ vertexColors: true }));
  flushBag(GLOW, basic());
  flushBag('sGlass', basic({ transparent: true, opacity: 0.3, depthWrite: false }));
  flushBag('sLeaf', new THREE.MeshLambertMaterial({ vertexColors: true }));
  flushBag('sidewalk', PAVE_MAT);
  flushBag('props', new THREE.MeshLambertMaterial({ vertexColors: true }));
  flushQuads('marks', new THREE.MeshBasicMaterial({ vertexColors: true, color: 0xb0b0b0, polygonOffset: true, polygonOffsetFactor: -1 }));
  flushQuads('sFloor', new THREE.MeshBasicMaterial({ map: FLOOR_T, color: 0xe4e4e4 }));
  flushQuads('sDeck', new THREE.MeshLambertMaterial({ map: FLOOR_T, color: 0xb8b4ae }));
  flushQuads('sCeil', new THREE.MeshBasicMaterial({ map: CEIL_T, side: THREE.DoubleSide }));
  flushQuads('sWood', new THREE.MeshBasicMaterial({ map: WOOD_T, polygonOffset: true, polygonOffsetFactor: -1 }));
  flushQuads('sLane', new THREE.MeshBasicMaterial({ map: LANE_T, polygonOffset: true, polygonOffsetFactor: -1 }));
  flushQuads('sTact', new THREE.MeshBasicMaterial({ map: TACT_T, color: 0xe8e8e8, polygonOffset: true, polygonOffsetFactor: -2 }));
  flushQuads('sPlat', new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -1 }));
  flushQuads('sLed', new THREE.MeshBasicMaterial({ map: LED_T }));
  flushQuads('sGate', new THREE.MeshBasicMaterial({ map: GATE_T }));
  flushQuads('sYel', new THREE.MeshBasicMaterial({ map: YEL_T }));
  flushQuads('sLine', new THREE.MeshBasicMaterial({ map: LINE_T }));
  flushQuads('sName', new THREE.MeshBasicMaterial({ map: NAME_T }));
  flushQuads('sMall', new THREE.MeshBasicMaterial({ map: MALL_T }));
  flushQuads('sExit', new THREE.MeshBasicMaterial({ map: EXIT_T }));
  flushQuads('sAd', new THREE.MeshBasicMaterial({ map: AD_T }));
  flushQuads('sLock', new THREE.MeshBasicMaterial({ map: LOCK_T }));
  flushQuads('sKippu', new THREE.MeshBasicMaterial({ map: KIPPU_T }));
  flushQuads('sSign', new THREE.MeshBasicMaterial({ map: SIGN_T }));
  flushQuads('sf', new THREE.MeshBasicMaterial({ map: SF_TEX, color: 0xe8e8e8 }));
  flushQuads('vend', new THREE.MeshBasicMaterial({ map: VEND_TEX }));
  QUADS.clear();
}

// ---------------------------------------------------------------------
//  電車(北から入ってきて止まり、北へ戻っていく。止まっている間は線路の向こうから撃たれない)
// ---------------------------------------------------------------------
const S_TRAIN_LEN = 100, S_TRAIN_RUN = 380;
let S_TRAIN_T = 0;
function makeStationTrain(col) {
  const body = [], lit = [];
  const B = (arr, w, h, d, x, y, z, c) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); arr.push(colorize(g, c)); };
  for (let k = 0; k < 5; k++) {
    const zc = -S_TRAIN_LEN / 2 + 10 + k * 20;
    B(body, 3.0, 3.5, 19.6, 0, 9.35, zc, 0xd6d8dc); B(body, 2.7, 0.35, 19.4, 0, 7.45, zc, 0x2a2a2e);
    B(body, 3.04, 0.32, 19.6, 0, 8.55, zc, col); B(body, 3.04, 0.14, 19.6, 0, 11.0, zc, col);
    B(lit, 3.06, 1.0, 18.6, 0, 9.85, zc, 0xc8e0f4);
    for (const dz of [-7, -2.3, 2.3, 7]) { B(body, 3.07, 2.5, 1.3, 0, 9.1, zc + dz, 0xb8bcc2); B(lit, 3.09, 1.1, 0.5, 0, 9.65, zc + dz, 0xd8ecff); }
    B(body, 2.6, 0.35, 18, 0, 11.27, zc, 0xb0b4ba);
  }
  for (const s of [-1, 1]) { B(body, 3.02, 3.5, 0.3, 0, 9.35, s * (S_TRAIN_LEN / 2 - 0.1), 0x2a2e38); B(lit, 2.0, 0.9, 0.32, 0, 9.9, s * (S_TRAIN_LEN / 2 - 0.1), 0x8fb8d8); }
  const grp = new THREE.Group();
  grp.add(new THREE.Mesh(mergeGeometries(body, false), new THREE.MeshLambertMaterial({ vertexColors: true })));
  grp.add(new THREE.Mesh(mergeGeometries(lit, false), new THREE.MeshBasicMaterial({ vertexColors: true })));
  STAGE_ROOTS.station.add(grp); return grp;
}
for (const T of S_TRAINS) {
  T.mesh = makeStationTrain(T.col); T.mesh.position.x = T.x; T.z = null;
  addVol(T.x - 1.5 + OX, T.x + 1.5 + OX, -55, 55, (x, z) => (T.z !== null && Math.abs(z - T.z) < S_TRAIN_LEN / 2 ? 11.2 : 0), 7.3, 'train');
}
function stationTrainZ(T, t, ev) {
  if (ev && ev.id === 'last') { const e = EVENTS.last.dur - ev.t; return e < 9 ? -S_TRAIN_RUN * (1 - e / 9) ** 2 : 0; }
  const tau = (((t + T.off) % T.P) + T.P) % T.P;
  if (tau < 9) return -S_TRAIN_RUN * (1 - tau / 9) ** 2;
  if (tau < 21) return 0;
  if (tau < 30) return -S_TRAIN_RUN * ((tau - 21) / 9) ** 2;
  return null;
}
// 電車・エレベーター・エスカレーターの動き(試合中は G.t に合わせる)
function updateStation(dt, t, ev) {
  S_TRAIN_T = t === undefined || t === null ? S_TRAIN_T + dt : t;
  for (const T of S_TRAINS) { T.z = stationTrainZ(T, S_TRAIN_T, ev); T.mesh.visible = T.z !== null; if (T.z !== null) T.mesh.position.z = T.z; }
  for (const e of S_ELEVS) {
    const c = ((S_TRAIN_T % 16) + 16) % 16;
    e.y = c < 5 ? 0 : c < 8 ? SF2 * (c - 5) / 3 : c < 13 ? SF2 : SF2 * (1 - (c - 13) / 3);
    e.mesh.position.y = e.y; e.door1.visible = e.y > 0.05; e.door2.visible = e.y < SF2 - 0.05;
  }
  for (const [m, d] of S_ESC_MESHES) m.material.map.offset.y = (S_TRAIN_T * 0.8 * d) % 1;
}
updateStation(0, 0, null);
endStage();

// ---------------------------------------------------------------------
//  休憩できる所(カフェ2軒・待合室2つ)
// ---------------------------------------------------------------------
for (const h of [
  { name: 'STATION CAFE 東', x: 90.5, z: 0, nx: -1, nz: 0, zx: 90.5, zz: 0, zy: 0, sign: { x: 95.3, y: 2.7, z: 0, ry: -Math.PI / 2 } },
  { name: 'STATION CAFE 西', x: -84.5, z: 0, nx: 1, nz: 0, zx: -84.5, zz: 0, zy: 0, sign: { x: -89.3, y: 2.7, z: 0, ry: Math.PI / 2 } },
  ...S_WAIT_K.map((k) => ({ name: `待合室 ${S_LINES[2 * k][0]}・${S_LINES[2 * k + 1][0]}番線`, x: S_ISL[k].X, z: 0, nx: 1, nz: 0, zx: S_ISL[k].X, zz: 0, zy: SF2, sign: { x: S_ISL[k].X + 2.7, y: SF2 + 2.6, z: 1.8, ry: Math.PI / 2 } })),
]) {
  const hh = { ...h, park: true, station: true, closed: 0, assigned: true, x: h.x + OX, zx: h.zx + OX, sign: { ...h.sign, x: h.sign.x + OX } };
  HOTELS.push(hh);
  { const add = scene.add; scene.add = function (...o) { STAGE_ROOTS.station.add(...o); return this; }; buildHotelVisual(hh, OX); delete scene.add; void add; }
}

// ---------------------------------------------------------------------
//  CPUの道案内
// ---------------------------------------------------------------------
const S_SPECIAL = {};
{
  const N = (x, z, y = 0) => addNode(x + OX, z, y);
  const chain = (arr) => { for (let i = 1; i < arr.length; i++) link(arr[i - 1], arr[i]); };
  const plat = [];
  for (const d of [-1, 1]) {
    const zl = d * 22.5, line = [];
    const gE = N(73, zl), gEo = N(81, zl), gW = N(-67, zl), gWo = N(-75, zl);
    line.push(gW);
    for (const { X } of [...S_ISL].reverse()) {
      const bot = N(X - 2.4, zl), bot2 = N(X - 2.4, d * 28.8), top = N(X - 2.4, d * 52, SF2);
      link(bot, bot2); link(bot2, top); line.push(bot);
      if (d < 0) plat.push({ X, topN: top }); else plat.find((p) => p.X === X).topS = top;
    }
    line.push(gE);
    line.sort((a, b) => a.x - b.x); chain(line);
    const mc = N(4, zl); const nb = line.reduce((b, n) => (Math.abs(n.x - mc.x) < Math.abs(b.x - mc.x) ? n : b)); link(mc, nb);
    S_SPECIAL['pass' + d] = mc;
    link(gE, gEo); link(gW, gWo);
    S_SPECIAL['gE' + d] = gEo; S_SPECIAL['gW' + d] = gWo;
  }
  { const mid = N(4, 0); link(S_SPECIAL['pass-1'], mid); link(mid, S_SPECIAL.pass1); }
  // ホーム
  const platNodes = [], deck = [];
  for (const p of plat) {
    const w = [-55, -38, -20, 0, 20, 38, 55].map((z) => N(p.X + 3.2, z, SF2)); chain(w);
    link(p.topN, w[0]); link(p.topS, w[6]);
    const dk = N(p.X, 67, SF2); link(w[6], dk); deck.push(dk); platNodes.push(w[3], w[1], w[5]);
  }
  deck.sort((a, b) => a.x - b.x); chain(deck);
  // 東西のコンコース・外
  for (const s of [1, -1]) {
    const cx = s > 0 ? 87 : -81, ox = s > 0 ? 104 : -98, ic = s * 118;
    const c = [-50, -22.5, 0, 22.5, 50, 68].map((z) => N(cx, z)); chain(c);
    link(c[1], S_SPECIAL[(s > 0 ? 'gE' : 'gW') + '-1']); link(c[3], S_SPECIAL[(s > 0 ? 'gE' : 'gW') + '1']);
    const d1 = N(ox, -23), d2 = N(ox, 23); link(c[1], d1); link(c[3], d2);
    const o = [N(ic - s * 10, -32), N(ic, -20), N(ic + s * 12, -30), N(ic + s * 12, 30), N(ic, 20), N(ic - s * 10, 32)];
    link(d1, o[0]); link(o[0], o[1]); link(o[0], o[2]); link(o[2], o[3]); link(o[3], o[5]); link(o[5], o[4]); link(o[5], d2); link(o[1], d1); link(o[4], d2);
    S_SPECIAL['out' + s] = o[1]; S_SPECIAL['conc' + s] = c[2];
    S_SPECIAL['sh' + s] = c[5];
  }
  // 南口ホール・LUMIRE
  const sh = [-55, -21, 0, 21, 43, 66].map((x) => N(x, 68)); chain(sh); link(S_SPECIAL['sh-1'], sh[0]); link(S_SPECIAL.sh1, sh[5]);
  const l1 = { a: N(-21, 80), b: N(21, 80), c: N(43, 79), d: N(-21, 96), e: N(21, 96), f: N(0, 100) };
  link(sh[1], l1.a); link(sh[3], l1.b); link(sh[4], l1.c); link(l1.a, l1.d); link(l1.b, l1.e); link(l1.d, l1.f); link(l1.e, l1.f); link(l1.a, l1.b); link(l1.b, l1.c);
  const ls1b = N(53.5, 76.6), ls1t = N(53.5, 99.6, SF2), ls2b = N(-35.5, 99.6), ls2t = N(-35.5, 76.4, SF2);
  link(l1.c, ls1b); link(ls1b, ls1t); link(l1.d, ls2b); link(ls2b, ls2t);
  const l2 = { a: N(-20, 80, SF2), b: N(10, 79, SF2), c: N(30, 80, SF2), d: N(0, 100, SF2), e: N(40, 100, SF2), f: N(-20, 100, SF2) };
  link(ls2t, l2.a); link(l2.a, l2.b); link(l2.b, l2.c); link(l2.c, l2.e); link(l2.e, ls1t); link(l2.e, l2.d); link(l2.d, l2.f); link(l2.f, l2.a);
  const gS = N(10, 70, SF2); link(l2.b, gS); const nd = deck.reduce((b, n) => (Math.abs(n.x - gS.x) < Math.abs(b.x - gS.x) ? n : b)); link(gS, nd);
  S_SPECIAL.platform = platNodes; S_SPECIAL.lum = [l1.f, l2.d]; S_SPECIAL.deck = deck;
}

// ---------------------------------------------------------------------
//  ステージの情報(アイテムの出る所・スタート地点・イベント)
// ---------------------------------------------------------------------
function stationRoadPoint() {
  for (let k = 0; k < 60; k++) {
    const r = Math.random();
    let x, z, y;
    if (r < 0.36) { const { X } = S_ISL[(Math.random() * 8) | 0]; x = rand(X - 4, X + 4); z = rand(-58, 58); y = SF2; }
    else if (r < 0.56) { x = rand(-68, 74); z = Math.random() < 0.5 ? rand(-31, -18) : rand(18, 31); y = 0; }
    else if (r < 0.68) { x = Math.random() < 0.5 ? rand(79, 95) : rand(-89, -73); z = rand(-58, 72); y = 0; }
    else if (r < 0.82) { x = rand(S_LUM.x0 + 1, S_LUM.x1 - 1); z = rand(76, 103); y = Math.random() < 0.5 ? 0 : SF2; }
    else if (r < 0.9) { x = rand(-68, 74); z = rand(61, 73); y = Math.random() < 0.5 ? SF2 : 0; }
    else { x = (Math.random() < 0.5 ? 1 : -1) * rand(100, 134); z = rand(-44, 44); y = 0; }
    x += OX;
    if (S_HOLES.some((h) => inRect(x - OX, z, h, 0.6)) || S_SHAFTS.some((h) => inRect(x - OX, z, h, 0.8))) continue;
    const s = surfaceAt(x, z, y + 0.3);
    if (Math.abs(s - y) > 0.3) continue;
    if (volsIn(x - 1, x + 1, z - 1, z + 1).some((v) => inRect(x, z, v, 0.7) && !['ceil', 'sw', 'train', 'elev', 'edoor'].includes(v.tag) && topAt(v, x, z) > s + 0.3 && v.y0 < s + 1.8)) continue;
    return { x, z, y: s };
  }
  return { x: OX + 4, z: -22.5, y: 0 };
}
