
// =====================================================================
//  新宿駅ステージ(街ステージとは別の場所 OX に作り、試合ごとにどちらかを選ぶ)
//  北 = -Z。線路は南北。ホームは島式8本(1〜16番線、東から西へ)。
//  1階:中央通路(北)と南の通路(改札内)、東西のコンコース(改札外)、南口ホール、駅ビル「LUMIRE」1〜3階
//  2階:ホーム8本、ホームの南端をつなぐ南口デッキ、LUMIRE 2階(南改札)
//  外:東口の噴水広場(キッチンカー)と西口ロータリー。まわりは入れない。遠くに新宿の高層ビル
// =====================================================================
const OX = 2400;
const SCEIL = 8.0, SF2 = 9.4, SF3 = 18.8, SROOF = SF2 + 10;
const S_ISL = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => ({ k, X: 92 - 23 * k }));
const S_HW = 6.5, S_TO = 9; // ホームの半分の幅、ホームの中心から線路の中心まで
const S_PX0 = -80.5, S_PX1 = 103.5, S_PZ = 70;
const S_EC = { x0: 106.5, x1: 152 }, S_WC = { x0: -109, x1: -83.5 };
// 東口の駅ビル「LUMIRE EST」(1階は東のコンコース。2・3階はお店。真ん中に吹き抜けと渡り廊下)
const S_EB = { x0: 106.5, x1: 152, z0: -70, z1: 86 };
const S_ATR = { x0: 125, x1: 133, z0: -50, z1: 66 };
const S_BR2 = [{ x0: 125, x1: 133, z0: -12, z1: -6 }, { x0: 125, x1: 133, z0: 18, z1: 24 }];
const S_BR3 = [{ x0: 125, x1: 133, z0: -42, z1: -36 }, { x0: 125, x1: 133, z0: 30, z1: 36 }];
const S_PLZ = { x0: 153, x1: 203, z0: -52, z1: 52 };
const S_DECK = { x0: S_PX0, x1: S_PX1, z0: 70, z1: 86 };
const S_ELEV_K = [1, 5], S_WAIT_K = [2, 5];
const S_LINES = [
  ['1', '埼京線', '大宮・川越方面', '#00ac9a'], ['2', '埼京線', '大宮・川越方面', '#00ac9a'], ['3', '湘南新宿ライン', '大宮・宇都宮方面', '#f68b1e'], ['4', '湘南新宿ライン', '大船・小田原方面', '#f68b1e'],
  ['5', '特急', '成田空港方面', '#c8102e'], ['6', '特急', '成田空港方面', '#c8102e'], ['7', '中央本線', '高尾・甲府方面', '#5a7ac8'], ['8', '中央本線', '高尾・甲府方面', '#5a7ac8'],
  ['9', '特急', '松本・甲府方面', '#5a7ac8'], ['10', '特急', '松本・甲府方面', '#5a7ac8'], ['11', '中央線快速', '高尾方面', '#f15a22'], ['12', '中央線快速', '高尾方面', '#f15a22'],
  ['13', '中央・総武線', '御茶ノ水・千葉方面', '#ffd400'], ['14', '山手線', '渋谷・品川方面', '#80c241'], ['15', '山手線', '池袋・上野方面', '#80c241'], ['16', '中央・総武線', '三鷹方面', '#ffd400'],
];
const S_GATES = [['中央東改札', 'Central East Gate'], ['東改札', 'East Gate'], ['中央西改札', 'Central West Gate'], ['西改札', 'West Gate'], ['南改札', 'South Gate']];
// 階段・上りエスカレーター・床の穴(y0→y1 へ上る。zb が下、zt が上)
const S_STAIRS = [], S_HOLES = [], S_ESC = [], S_DIV = [];
for (const { X } of S_ISL) for (const d of [-1, 1]) {
  const zb = d * 34, zt = d * 58;
  S_STAIRS.push({ x0: X - 5.6, x1: X - 2.0, zb, zt, y0: 0, y1: SF2 });
  S_DIV.push({ x0: X - 2.0, x1: X - 1.0, zb, zt, y0: 0, y1: SF2 });
  S_ESC.push({ x0: X - 1.0, x1: X + 0.8, zb, zt, y0: 0, y1: SF2 });
  S_HOLES.push({ x0: X - 5.8, x1: X + 1.0, z0: d < 0 ? -58 : 49.2, z1: d < 0 ? -49.2 : 58 });
}
S_STAIRS.push({ x0: 126, x1: 129.6, zb: -6, zt: 18, y0: 0, y1: SF2 }, { x0: 126, x1: 129.6, zb: -12, zt: -36, y0: SF2, y1: SF3 });
S_DIV.push({ x0: 129.6, x1: 130.2, zb: -6, zt: 18, y0: 0, y1: SF2 }, { x0: 129.6, x1: 130.2, zb: -12, zt: -36, y0: SF2, y1: SF3 });
S_ESC.push({ x0: 130.2, x1: 132, zb: -6, zt: 18, y0: 0, y1: SF2 }, { x0: 130.2, x1: 132, zb: -12, zt: -36, y0: SF2, y1: SF3 });
const S_SHAFTS = S_ELEV_K.map((k) => { const X = S_ISL[k].X; return { x0: X - 4.8, x1: X - 2.2, z0: -20, z1: -17.2, X }; });
const rampTop = (S, z) => S.y0 + (S.y1 - S.y0) * clamp((z - S.zb) / (S.zt - S.zb), 0, 1);
const S_RADAR = { solid: [], floor2: [], stairs: [] };
const S_ELEVS = [], S_ESC_MESHES = [];
const sAbs = (r) => ({ ...r, x0: r.x0 + OX, x1: r.x1 + OX });
const onStationPlatform = (p) => (p.y || 0) > SF2 - 0.6 && S_ISL.some(({ X }) => inRect(p.x - OX, p.z, { x0: X - S_HW, x1: X + S_HW, z0: -S_PZ, z1: S_PZ }));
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
// 線路(東から順に1〜16番線)。停車中は車内を通り抜けられる(反対側のドアは、隣の線路にも電車が止まっている時だけ開く)
const S_TRACKS = [];
S_ISL.forEach(({ X, k }) => {
  S_TRACKS.push({ x: X + S_TO, no: 2 * k, plat: -1, X });
  S_TRACKS.push({ x: X - S_TO, no: 2 * k + 1, plat: 1, X });
});
for (const T of S_TRACKS) T.nb = S_TRACKS.find((U) => U !== T && Math.abs(U.x - (T.x - T.plat * 5)) < 0.1) || null;
const S_CAR = { len: 20, n: 5, hw: 1.8, top: SF2 + 4.2, doors: [-5, 5] };

beginStage('station', OX);
{
  const V = (x0, x1, z0, z1, top, y0 = 0, tag = 'bldg') => addVol(x0 + OX, x1 + OX, z0, z1, typeof top === 'function' ? (x, z) => top(x - OX, z) : top, y0, tag);
  const IN = 'sIn', OUT = 'sOut', GLOW = 'sGlow';
  const bx = (key, x0, x1, y0, y1, z0, z1, col) => box(key, x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, col);
  const solid = (r, y0, y1, col, tag = 'bldg', key = IN, radar = true) => { V(r.x0, r.x1, r.z0, r.z1, y1, y0, tag); bx(key, r.x0, r.x1, y0, y1, r.z0, r.z1, col); if (radar && y0 < 1) S_RADAR.solid.push(sAbs(r)); };
  const R = (x0, x1, z0, z1) => ({ x0, x1, z0, z1 });
  const WALL = 0xe4e2de;

  // ---------------- 絵 ----------------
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
  const WATER_T = repT(canvasTex(128, 128, (g) => { g.fillStyle = '#3a8ac8'; g.fillRect(0, 0, 128, 128); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 3; for (let i = 0; i < 8; i++) { g.beginPath(); g.arc(64, 64, 8 + i * 9, 0, Math.PI * 2); g.stroke(); } }));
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
  const OTHER = [['東京メトロ 丸ノ内線', 'のりかえ口  Marunouchi Line', '#e60012'], ['京王線', 'のりかえ口  Keio Line', '#c8006e'], ['小田急線', 'のりかえ口  Odakyu Line', '#1e5bc6'], ['都営大江戸線', 'のりかえ口  Oedo Line', '#b6007a']];
  const OTHER_T = canvasTex(512, 96 * 4, (g) => {
    OTHER.forEach(([a, b, col], k) => {
      const y = k * 96; g.fillStyle = '#20242c'; g.fillRect(0, y, 512, 96); g.fillStyle = col; g.beginPath(); g.arc(48, y + 48, 30, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.textAlign = 'left'; fitText(g, a, 92, y + 36, 400, 38, FONT, '900'); g.font = `700 18px ${FONT}`; g.fillText(b, 94, y + 74);
    });
  });
  const otherUV = (k) => [0, 1 - (k + 1) / 4, 1, 1 - k / 4];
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
  const AD_T = canvasTex(1024, 256, (g) => {
    [['#2a6ad8', '#fff', '旅に出よう', '東北へ 2時間'], ['#ff5fa8', '#fff', '二丁目で', '朝まで乾杯'], ['#1fae8a', '#fff', 'NEW OPEN', 'LUMIRE 3F'], ['#ffcf3a', '#222', 'ウコンで', '明日も元気'],
      ['#7a3ad8', '#fff', '夜景ナイト', '展望台 22時まで'], ['#e8433a', '#fff', '冬の駅弁', 'フェア開催中'], ['#1a1a1a', '#ffd400', 'BIG SALE', '最大70%OFF'], ['#3ab0e0', '#fff', '温泉へ', '箱根 1時間半']].forEach(([bg, fg, a, b], i) => {
      const x = i * 128; g.fillStyle = '#fbfbfb'; g.fillRect(x, 0, 128, 256); g.fillStyle = bg; g.fillRect(x + 8, 8, 112, 240);
      g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; fitText(g, a, x + 64, 96, 104, 26, FONT, '900'); fitText(g, b, x + 64, 140, 104, 17, FONT, '800');
      g.globalAlpha = 0.25; g.fillStyle = '#fff'; g.beginPath(); g.arc(x + 64, 200, 26, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1;
    });
  });
  const adUV = (k) => [k / 8, 0, (k + 1) / 8, 1];
  const LOCK_T = canvasTex(128, 128, (g) => {
    g.fillStyle = '#e6e8ec'; g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 3 ? '#d4d8de' : '#c2c8d0'; g.fillRect(i * 32 + 2, j * 32 + 2, 28, 28); g.fillStyle = '#3a6ad8'; g.fillRect(i * 32 + 22, j * 32 + 12, 4, 8); g.fillStyle = '#555'; g.font = `700 9px ${FONT}`; g.fillText(String(100 + i + j * 4), i * 32 + 4, j * 32 + 12); }
  });
  const KIPPU_T = canvasTex(128, 128, (g) => {
    g.fillStyle = '#d8dce2'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#2f9e4a'; g.fillRect(0, 0, 128, 22); g.fillStyle = '#fff'; g.font = `800 14px ${FONT}`; g.textAlign = 'center'; g.fillText('きっぷ', 64, 16);
    g.fillStyle = '#1a2a3a'; g.fillRect(14, 30, 100, 56); g.fillStyle = '#5ab0ff'; g.fillRect(18, 34, 92, 48); g.fillStyle = '#888'; g.fillRect(40, 96, 48, 6); g.fillRect(40, 110, 48, 6);
  });
  const SIGN_T = canvasTex(512, 96 * 8, (g) => {
    [['STATION CAFE', '#6b3f22', 'ひと休み'], ['待合室', '#20406a', 'Waiting Room'], ['コインロッカー', '#2a6ad8', 'Coin Lockers'], ['エレベーター', '#2a6ad8', 'Elevator'],
      ['i  インフォメーション', '#20242c', 'Information Center'], ['カステラ', '#c8902a', '焼きたて 1本 980円'], ['唐揚げ', '#d84a1a', '揚げたて 5個 500円'], ['NewWeeks', '#2f9e4a', '駅の売店  Kiosk']].forEach(([a, bg, b], k) => {
      const y = k * 96; g.fillStyle = bg; g.fillRect(0, y, 512, 92); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
      fitText(g, a, 256, y + 38, 470, 44, FONT, '900'); g.font = `700 20px ${FONT}`; g.fillText(b, 256, y + 76);
    });
  });
  const signUV = (k) => [0, 1 - (k + 1) / 8, 1, 1 - k / 8];
  const SHOPS = [['NewWeeks', '#2f9e4a', 'コンビニ'], ['駅弁屋 まつり', '#c8102e', '駅弁'], ['BAKERY ポム', '#c8902a', 'パン'], ['立ち食いそば 新', '#3a3a3a', 'そば・うどん'],
    ['Café Rail', '#6b3f22', 'カフェ'], ['くすりの虹', '#e8433a', 'ドラッグストア'], ['BOOKS 駅前', '#2a4a8a', '本・雑誌'], ['花屋 ブーケ', '#d8508a', 'フラワー']];
  const SHOP_T = canvasTex(1024, 384, (g) => {
    SHOPS.forEach(([name, col, sub], i) => {
      const x = (i % 4) * 256, y = Math.floor(i / 4) * 192;
      g.fillStyle = '#e8e4dc'; g.fillRect(x, y, 256, 192);
      g.fillStyle = col; g.fillRect(x + 4, y + 4, 248, 44); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; fitText(g, name, x + 128, y + 27, 236, 28, FONT, '900');
      g.fillStyle = '#fff8e8'; g.fillRect(x + 10, y + 56, 236, 128);
      for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) { g.fillStyle = ['#e8433a', '#ffb347', '#5ab04a', '#3a6ad8', '#c8902a', '#d8508a'][(r + c + i) % 6]; g.fillRect(x + 18 + c * 38, y + 66 + r * 38, 30, 26); }
      g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(x + 10, y + 160, 236, 24); g.fillStyle = '#fff'; g.font = `700 15px ${FONT}`; g.fillText(sub, x + 128, y + 172);
    });
  });
  const shopUV = (i) => { i = ((i % 8) + 8) % 8; const c = i % 4, r = Math.floor(i / 4); return [c / 4 + 0.002, 1 - (r + 1) / 2 + 0.003, (c + 1) / 4 - 0.002, 1 - r / 2 - 0.003]; };
  const WALLP_T = repT(canvasTex(256, 256, (g) => {
    g.fillStyle = '#eceae6'; g.fillRect(0, 0, 256, 256);
    for (let x = 0; x < 256; x += 64) { g.fillStyle = '#d2cec8'; g.fillRect(x, 0, 3, 256); g.fillStyle = '#f8f6f2'; g.fillRect(x + 3, 0, 2, 256); }
    g.fillStyle = '#dad6d0'; g.fillRect(32, 0, 1, 256); g.fillRect(96, 0, 1, 256); g.fillRect(160, 0, 1, 256); g.fillRect(224, 0, 1, 256);
    g.fillStyle = '#8a8680'; g.fillRect(0, 232, 256, 24); g.fillStyle = '#b8b4ae'; g.fillRect(0, 230, 256, 3);
  }));
  const PSIGN_T = canvasTex(512, 96 * 3, (g) => {
    [['中央通路', 'Central Passage'], ['南口・甲州街道', 'South Exit'], ['東口・西口', 'East / West Exit']].forEach(([a, b], k) => {
      const y = k * 96; g.fillStyle = '#2f9e4a'; g.fillRect(0, y, 512, 92); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = `700 18px ${FONT}`; g.fillText('新宿駅  Shinjuku Station', 256, y + 20); fitText(g, a, 256, y + 52, 470, 36, FONT, '900'); g.font = `700 16px ${FONT}`; g.fillText(b, 256, y + 80);
    });
  });
  const psUV = (k) => [0, 1 - (k + 1) / 3, 1, 1 - k / 3];
  const CLOCK_T = canvasTex(128, 128, (g) => {
    g.fillStyle = '#2a2e38'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#f8f8f4'; g.beginPath(); g.arc(64, 64, 56, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#222'; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; g.fillRect(64 + Math.sin(a) * 46 - 2, 64 - Math.cos(a) * 46 - 4, 4, 8); }
    g.strokeStyle = '#222'; g.lineWidth = 6; g.beginPath(); g.moveTo(64, 64); g.lineTo(64 + 26, 64 - 18); g.stroke(); g.lineWidth = 4; g.beginPath(); g.moveTo(64, 64); g.lineTo(64 - 8, 64 - 42); g.stroke();
  });

  // ---------------- 地面・外 ----------------
  { const gr = new THREE.Mesh(new THREE.PlaneGeometry(900, 700), new THREE.MeshLambertMaterial({ color: 0x3a3a40 })); gr.rotation.x = -Math.PI / 2; gr.position.set(10, -0.01, 30); scene.add(gr); }
  // 東口:左(南)に噴水の広場とキッチンカー、右(北)にタクシー・バス・一般車の乗り場(ひさしと街灯)
  {
    const P = S_PLZ;
    addSidewalk(P.x0, P.x1, 6, P.z1, false); V(P.x0, P.x1, 6, P.z1, SW_H, 0, 'sw');
    addSidewalk(P.x0, P.x0 + 6, P.z0, 6, false); V(P.x0, P.x0 + 6, P.z0, 6, SW_H, 0, 'sw');
    addSidewalk(P.x0 + 6, P.x1, P.z0, P.z0 + 4, false); V(P.x0 + 6, P.x1, P.z0, P.z0 + 4, SW_H, 0, 'sw');
    const fc = 180, fz = 29, fr = 7;
    for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; box(OUT, 3.0, 0.9, 0.7, fc + Math.cos(a) * fr, 0.6, fz + Math.sin(a) * fr, 0xb8b0a4, -a + Math.PI / 2); }
    for (const [a0, a1, b0, b1] of [[-fr - 0.4, fr + 0.4, -fr - 0.4, -fr + 1.2], [-fr - 0.4, fr + 0.4, fr - 1.2, fr + 0.4], [-fr - 0.4, -fr + 1.2, -fr, fr], [fr - 1.2, fr + 0.4, -fr, fr]]) V(fc + a0, fc + a1, fz + b0, fz + b1, 1.05, 0, 'planter');
    V(fc - 2, fc + 2, fz - 2, fz + 2, 3.2, 0, 'planter');
    const w = new THREE.Mesh(new THREE.CircleGeometry(fr - 0.3, 32), new THREE.MeshBasicMaterial({ map: WATER_T, transparent: true, opacity: 0.9 })); w.rotation.x = -Math.PI / 2; w.position.set(fc, 0.8, fz); scene.add(w); S_ESC_MESHES.push([w, 0]);
    cyl(OUT, 2.0, 2.4, 1.6, fc, 1.0, fz, 0xc8c0b4, 16); cyl(OUT, 1.1, 1.5, 1.2, fc, 2.2, fz, 0xd8d0c4, 16);
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; cyl(GLOW, 0.08, 0.25, 2.2, fc + Math.cos(a) * 4.2, 1.8, fz + Math.sin(a) * 4.2, 0xd8f0ff, 6); }
    cyl(GLOW, 0.12, 0.5, 3.6, fc, 4.4, fz, 0xe8f6ff, 8);
    for (const a of [0.6, 2.2, 3.8, 5.4]) { const x = fc + Math.cos(a) * 11.5, z = fz + Math.sin(a) * 11.5; if (z < 9) continue; V(x - 1.6, x + 1.6, z - 0.5, z + 0.5, 0.6, 0, 'bench'); box(OUT, 3.2, 0.5, 1.0, x, 0.35, z, 0x8a5a3a, -a + Math.PI / 2); }
    for (const [x, z] of [[163, 46], [197, 46], [197, 12], [163, 12]]) { V(x - 0.4, x + 0.4, z - 0.4, z + 0.4, 5, 0, 'pole'); cyl(OUT, 0.22, 0.3, 4.4, x, 2.2, z, 0x5a4030, 6); const t = new THREE.IcosahedronGeometry(2.4, 0); t.translate(x, 5.8, z); bag('sLeaf', colorize(t, 0x4a8a3e)); }
    for (const [x, z, k, col] of [[165, 24, 5, 0xf0d890], [195, 30, 6, 0xd84a1a]]) {
      V(x - 1.6, x + 1.6, z - 3.4, z + 3.4, 3.4, 0, 'car');
      bx(OUT, x - 1.6, x + 1.6, 0.5, 3.4, z - 3.4, z + 3.4, col); bx(OUT, x - 1.5, x + 1.5, 0.1, 0.6, z - 3.0, z + 3.0, 0x2a2a2a);
      bx(OUT, x - 1.62, x + 1.62, 3.4, 3.6, z - 3.4, z + 3.4, 0xf4f4f0); bx(OUT, x - 1.65, x - 1.6, 1.6, 2.8, z - 2.2, z + 2.2, 0x3a2a1a);
      bx(OUT, x - 2.8, x - 1.6, 2.9, 3.0, z - 2.6, z + 2.6, 0xe8433a); bx(OUT, x - 1.9, x - 1.6, 1.0, 1.1, z - 2.4, z + 2.4, 0xd8d0c4);
      quad('sSign', x - 1.66, 3.95, z, -1, 0, 3.6, 0.68, signUV(k)); quad('sSign', x + 1.63, 2.2, z, 1, 0, 3.6, 0.68, signUV(k));
      for (const s of [-1, 1]) cyl(OUT, 0.45, 0.45, 0.4, x - 1.6, 0.45, z + s * 2.2, 0x1a1a1a, 10);
    }
    // 乗り場の島(ひさし・街灯)と車道
    const ix0 = 172, ix1 = 192, iz0 = -30, iz1 = -18;
    addSidewalk(ix0, ix1, iz0, iz1, false); V(ix0, ix1, iz0, iz1, SW_H, 0, 'sw');
    const canopy = (x0, x1, z0, z1) => {
      bx(OUT, x0, x1, 3.3, 3.5, z0, z1, 0xe8eaec); bx(GLOW, x0 + 0.3, x1 - 0.3, 3.28, 3.3, (z0 + z1) / 2 - 0.2, (z0 + z1) / 2 + 0.2, 0xfff4e0);
      for (let x = x0 + 1; x <= x1 - 1; x += 5) { V(x - 0.12, x + 0.12, (z0 + z1) / 2 - 0.12, (z0 + z1) / 2 + 0.12, 3.4, 0, 'pole'); bx(OUT, x - 0.1, x + 0.1, 0, 3.3, (z0 + z1) / 2 - 0.1, (z0 + z1) / 2 + 0.1, 0x8a8e96); }
    };
    canopy(ix0 + 1, ix1 - 1, iz0 + 2, iz1 - 2); canopy(P.x0 + 0.5, P.x0 + 5.5, -46, 4);
    for (const [x, z, t] of [[ix0 + 4, iz0 + 1, 'TAXI'], [ix1 - 4, iz0 + 1, 'BUS']]) { bx(GLOW, x - 0.8, x + 0.8, 2.4, 3.0, z - 0.06, z + 0.06, t === 'TAXI' ? 0xf2c230 : 0x2a6ad8); }
    const lamp = (x, z) => { V(x - 0.15, x + 0.15, z - 0.15, z + 0.15, 6, 0, 'pole'); cyl(OUT, 0.1, 0.14, 6, x, 3, z, 0x5a5e66, 6); bx(OUT, x - 0.9, x + 0.9, 6.0, 6.2, z - 0.2, z + 0.2, 0x5a5e66); bx(GLOW, x - 0.8, x + 0.8, 5.92, 6.0, z - 0.15, z + 0.15, 0xfff2c8); };
    for (const [x, z] of [[160, -48], [176, -48], [192, -48], [172.5, -24], [191.5, -24], [158, 3], [174, 3], [190, 3]]) lamp(x, z);
    for (const [x, z, col] of [[166, -40, 0x2a2a2a], [166, -34, 0x2a2a2a], [178, -12, 0xd8d8dc], [186, -12, 0x8a2a2a], [198, -40, 0x2a2a2a]]) { V(x - 1.0, x + 1.0, z - 2.3, z + 2.3, 1.6, 0, 'car'); bx(OUT, x - 1.0, x + 1.0, 0.3, 1.15, z - 2.3, z + 2.3, col); bx(OUT, x - 0.9, x + 0.9, 1.15, 1.65, z - 1.3, z + 1.1, 0x1a1a20); if (col === 0x2a2a2a) bx(GLOW, x - 0.2, x + 0.2, 1.65, 1.85, z - 0.2, z + 0.2, 0xffd040); }
    V(182 - 6, 182 + 6, -40, -37.4, 3.4, 0, 'car'); bx(OUT, 176, 188, 0.4, 3.4, -40, -37.4, 0x3a8a5a); bx(GLOW, 176.4, 187.6, 1.8, 2.7, -40.02, -37.38, 0xbfe0f4);
    for (let x = P.x0 + 8; x < P.x1 - 2; x += 5) mark(x, -36.1, x + 2.5, -35.9);
    for (let z = P.z0 + 6; z < 4; z += 5) { mark(168.9, z, 169.1, z + 2.5); mark(194.9, z, 195.1, z + 2.5); }
    for (let k = 0; k < 6; k++) mark(P.x0 + 6.5, -14 + k * 0.9, P.x0 + 14, -13.55 + k * 0.9);
  }
  // 西口:ロータリー
  {
    const ic = -146;
    addSidewalk(-116, -110, -70, 70, false); V(-116, -110, -70, 70, SW_H, 0, 'sw');
    addSidewalk(-176, -116, -70, -64, false); V(-176, -116, -70, -64, SW_H, 0, 'sw'); addSidewalk(-176, -116, 64, 70, false); V(-176, -116, 64, 70, SW_H, 0, 'sw');
    addSidewalk(ic - 10, ic + 10, -18, 18, false); V(ic - 10, ic + 10, -18, 18, SW_H, 0, 'sw');
    V(ic - 5, ic + 5, -5, 5, 1.25, 0, 'planter'); cyl(OUT, 5.4, 5.6, 1.1, ic, 0.55, 0, 0x9a8a7a, 20); cyl(OUT, 4.9, 4.9, 0.2, ic, 1.15, 0, 0x4a3a2a, 20);
    for (let k = 0; k < 22; k++) { const a = k / 22 * Math.PI * 2; box('sLeaf', 0.9, 0.5, 0.9, ic + Math.cos(a) * 4, 1.45, Math.sin(a) * 4, spick([0xe24a6a, 0xf0d040, 0xb04ad8, 0x5ab04a])); }
    for (const z of [-13, 13]) { cyl(OUT, 0.22, 0.3, 4.4, ic, 2.3, z, 0x5a4030, 6); const t = new THREE.IcosahedronGeometry(2.3, 0); t.translate(ic, 5.6, z); bag('sLeaf', colorize(t, 0x4a8a3e)); V(ic - 0.35, ic + 0.35, z - 0.35, z + 0.35, 4.4, 0, 'pole'); }
    for (const [x, z] of [[-126, -40], [-126, -32], [-126, -24], [-166, 28], [-166, 36]]) { V(x - 1.0, x + 1.0, z - 2.3, z + 2.3, 1.6, 0, 'car'); bx(OUT, x - 1.0, x + 1.0, 0.3, 1.15, z - 2.3, z + 2.3, 0x2a2a2a); bx(OUT, x - 0.9, x + 0.9, 1.15, 1.65, z - 1.3, z + 1.1, 0x1a1a20); bx(GLOW, x - 0.2, x + 0.2, 1.65, 1.85, z - 0.2, z + 0.2, 0xffd040); }
    for (const z of [-46, 46]) { V(ic - 7, ic + 7, z - 1.4, z + 1.4, 3.4, 0, 'car'); bx(OUT, ic - 7, ic + 7, 0.4, 3.4, z - 1.4, z + 1.4, 0x3a8a5a); bx(GLOW, ic - 6.6, ic + 6.6, 1.8, 2.7, z - 1.42, z + 1.42, 0xbfe0f4); }
    for (let z = -60; z < 60; z += 6) { mark(ic - 13.2, z, ic - 13.0, z + 3); mark(ic + 13.0, z, ic + 13.2, z + 3); }
  }
  // まわりのビル(入れない)。東口の北に LUMIRE EST、西口の南に LUMIRE 1 のタワー
  for (const r of [R(203, 243, -72, 130), R(153, 203, -110, -52), R(153, 203, 52, 130), R(-216, -176, -72, 130), R(-176, -110, -110, -70), R(-176, -110, 70, 130), R(-110, 153, 87, 140)]) { V(r.x0, r.x1, r.z0, r.z1, 120, 0, 'bldg'); S_RADAR.solid.push(sAbs(r)); }
  for (let z = -70; z < 130; z += 17) addBuildingBox(spick(FACADES.slice(0, 6)), 203, 221, z, z + 15, srnd(14, 26));
  for (let z = -70; z < 130; z += 17) addBuildingBox(spick(FACADES.slice(0, 6)), -194, -176, z, z + 15, srnd(14, 26));
  for (let x = 153; x < 202; x += 12.5) { addBuildingBox(spick(FACADES.slice(0, 6)), x, x + 12, -66, -53, srnd(16, 30)); addBuildingBox(spick(FACADES.slice(0, 6)), x, x + 12, 53, 66, srnd(16, 30)); }
  for (let x = -106; x < 150; x += 16) addBuildingBox(spick(FACADES.slice(0, 6)), x, x + 15, 88, 104, srnd(18, 34));
  addBuildingBox(FACADES[1], -174, -112, 72, 100, 86); quad('sMall', -143, 78, 71.9, 0, -1, 30, 7.5, mallUV(1));
  addBuildingBox(FACADES[4], -174, -112, -108, -72, 34);
  // 遠くの新宿の高層ビル(ホームの端から見える)
  {
    const towers = [[-300, -80, 26, 160], [-300, -20, 30, 120], [-320, 40, 34, 190], [-290, 100, 28, 140], [-340, -140, 40, 210], [-260, -170, 26, 110], [310, -60, 30, 130], [330, 30, 36, 170], [300, 110, 26, 110], [280, -150, 34, 150], [40, -330, 40, 180], [-60, -360, 30, 150], [140, -300, 28, 120], [-160, -300, 32, 140], [60, 300, 34, 130], [-100, 320, 30, 110]];
    const lit = [];
    for (const [x, z, s, h] of towers) {
      addBuildingBox(spick([FACADES[0], FACADES[1], FACADES[3], FACADES[5]]), x - s / 2, x + s / 2, z - s / 2, z + s / 2, h);
      const g = new THREE.BoxGeometry(2, 3, 2); g.translate(x, h + 1.5, z); lit.push(colorize(g, 0xff3030));
    }
    const spire = new THREE.CylinderGeometry(0.6, 6, 70, 8); spire.translate(-320, 225, 40); lit.push(colorize(spire, 0x8a8e96));
    scene.add(new THREE.Mesh(mergeGeometries(lit.map((g) => (g.index ? g.toNonIndexed() : g)), false), new THREE.MeshBasicMaterial({ vertexColors: true })));
  }
  bx(OUT, S_PX0, S_PX1, 0, 7.0, -460, -72, 0x6a6660);

  // ---------------- 1階:構造と壁 ----------------
  const stairwells = S_ISL.flatMap(({ X }) => [R(X - 5.8, X + 1.0, -58, -40), R(X - 5.8, X + 1.0, 40, 58)]);
  for (const r of subRects(R(S_PX0, S_PX1, -72, -40), stairwells)) solid(r, 0, SCEIL, WALL);
  for (const r of subRects(R(S_PX0, S_PX1, 40, 72), stairwells)) solid(r, 0, SCEIL, WALL);
  for (const r of subRects(R(S_PX0, S_PX1, -20, 20), [R(9, 14, -20, 20), ...S_SHAFTS])) solid(r, 0, SCEIL, WALL);
  for (const x of [S_PX1, S_PX0 - 3]) for (const [a, b] of [[-72, -40], [-20, 20], [40, 72]]) solid(R(x, x + 3, a, b), 0, SCEIL, WALL);
  const TOPY = SF3 + 8.6;
  solid(R(S_EC.x0, S_EC.x1 + 1, -71, -70), 0, TOPY, WALL); solid(R(S_WC.x0 - 1, S_WC.x1, -71, -70), 0, SCEIL, WALL);
  // 出口の壁(東は駅ビルの1階、西は西口)
  for (const [s, x] of [[1, S_EC.x1], [-1, S_WC.x0 - 1]]) for (const [a, b] of [[-70, -33], [-21, 21], [33, 86]]) {
    V(x, x + 1, a, b, SCEIL, 0, 'bldg'); S_RADAR.solid.push(sAbs(R(x, x + 1, a, b)));
    bx(OUT, x, x + 1, 0, 0.6, a, b, 0x5a5e66); bx(GLOW, x + 0.1, x + 0.9, 0.6, 6.0, a, b, 0x9cc6dc); bx(OUT, x, x + 1, 6.0, SCEIL, a, b, 0x3a3e48);
    for (let z = a + 2.5; z < b - 0.5; z += 2.5) bx(OUT, x + (s > 0 ? 0.9 : -0.1), x + (s > 0 ? 1.1 : 0.1), 0.6, 6.0, z - 0.07, z + 0.07, 0x4a4e58);
  }
  quad('sExit', S_WC.x0 - 1.05, 7.0, 0, -1, 0, 14, 2.2, exitUV(1));
  { const x0 = S_WC.x0 - 1, x1 = S_WC.x1; bx(OUT, x0, x1, SCEIL, SF2, -71, 86, 0x8a8e96); for (let z = -66; z < 86; z += 12) bx(OUT, x0 + 3, x0 + 6, SF2, SF2 + 1.2, z, z + 4, 0xa8acb4); }
  solid(R(S_WC.x0 - 1, S_EC.x0, 86, 87), 0, SCEIL, WALL); solid(R(S_EC.x0, S_EC.x1 + 1, 86, 87), 0, TOPY, WALL);
  // 東口の駅ビル LUMIRE EST:2・3階の外壁(東はガラス張り)、西の壁(2階は南口デッキからの入口)、上は高いビル
  V(S_EC.x1, S_EC.x1 + 1, -70, 86, TOPY, SCEIL, 'glass'); bx('sGlass', S_EC.x1, S_EC.x1 + 1, SCEIL, TOPY, -70, 86, 0x9cc6dc);
  for (let z = -70; z <= 86; z += 6) bx(OUT, S_EC.x1 - 0.05, S_EC.x1 + 1.05, SCEIL, TOPY, z - 0.15, z + 0.15, 0x3a3e48);
  for (const y of [SF2 - 0.6, SF3 - 0.6]) bx(OUT, S_EC.x1 - 0.05, S_EC.x1 + 1.05, y, y + 1.4, -70, 86, 0x3a3e48);
  solid(R(S_EC.x0, S_EC.x0 + 1, -70, 71), SCEIL, TOPY, WALL, 'bldg', IN, false); solid(R(S_EC.x0, S_EC.x0 + 1, 85, 86), SCEIL, TOPY, WALL, 'bldg', IN, false);
  solid(R(S_EC.x0, S_EC.x0 + 1, 71, 85), SF2 + 6, TOPY, WALL, 'bldg', IN, false); solid(R(S_EC.x0, S_EC.x0 + 1, 71, 85), SF3 - 1.4, TOPY, WALL, 'bldg', IN, false);
  V(S_EC.x0, S_EC.x0 + 1, 71, 85, TOPY, SF3, 'bldg');
  addBuildingBox(FACADES[1], S_EC.x0 - 1, S_EC.x1 + 1, -71, 87, 72, TOPY);
  quad('sMall', S_EC.x1 + 1.1, 52, 8, 1, 0, 46, 11.5, mallUV(0));
  quad('sMall', S_EC.x1 + 1.1, 7.0, 0, 1, 0, 14, 3.5, mallUV(0));
  quad('sExit', S_EC.x1 + 1.08, SCEIL + 0.8, 46, 1, 0, 12, 1.9, exitUV(0)); quad('sExit', S_EC.x1 + 1.08, SCEIL + 0.8, -46, 1, 0, 12, 1.9, exitUV(0));
  for (const F of FACADES) if (F.geos.length) { scene.add(new THREE.Mesh(mergeGeometries(F.geos, false), F.mat)); F.geos = []; }
  // 天井と2階・3階の床(穴以外)
  const holes = [...S_HOLES, ...S_SHAFTS];
  for (const r of subRects(R(S_WC.x0 - 1, S_EC.x1 + 1, -72, 86), [...holes, S_ATR])) V(r.x0, r.x1, r.z0, r.z1, SF2, SCEIL, 'ceil');
  // 駅ビルの2階(吹き抜け以外+渡り廊下)・3階の床・天井
  for (const b of S_BR2) V(b.x0, b.x1, b.z0, b.z1, SF2, SCEIL, 'ceil');
  for (const r of [...subRects(R(S_EC.x0 + 1, S_EC.x1, -70, 86), [S_ATR]), ...S_BR3]) V(r.x0, r.x1, r.z0, r.z1, SF3, SF2 + 8, 'ceil');
  V(S_EC.x0, S_EC.x1 + 1, -70, 86, TOPY, SF3 + 8, 'ceil');
  V(S_PX0, S_PX1, -72, 86, SROOF + 0.4, SROOF, 'ceil');
  // 1階の床・天井(通れる所だけ)
  const floors1 = [R(S_PX0, S_PX1, -40, -20), R(S_PX0, S_PX1, 20, 40), R(9, 14, -20, 20), R(S_PX1, S_EC.x0, -40, -20), R(S_PX1, S_EC.x0, 20, 40), R(S_WC.x1, S_PX0, -40, -20), R(S_WC.x1, S_PX0, 20, 40),
    R(S_EC.x0, S_EC.x1, -70, 86), R(S_WC.x0, S_WC.x1, -70, 86), R(S_WC.x1, S_EC.x0, 72, 86), ...stairwells];
  const ceilQ = (f, y, hs) => { for (const r of subRects(f, hs)) floorQuad('sCeil', r.x0, r.z0, r.x1, r.z1, y, [r.x0 / 5, r.z0 / 5, r.x1 / 5, r.z1 / 5]); };
  for (const f of floors1) { floorQuad('sFloor', f.x0, f.z0, f.x1, f.z1, 0.03, [f.x0 / 4, f.z0 / 4, f.x1 / 4, f.z1 / 4]); ceilQ(f, SCEIL - 0.02, [...holes, S_ATR]); }
  {
    const E = R(S_EC.x0 + 1, S_EC.x1, -70, 86), f2 = [...subRects(E, [S_ATR]), ...S_BR2], f3 = [...subRects(E, [S_ATR]), ...S_BR3];
    for (const r of f2) { floorQuad('sFloor', r.x0, r.z0, r.x1, r.z1, SF2 + 0.012, [r.x0 / 4, r.z0 / 4, r.x1 / 4, r.z1 / 4]); ceilQ(r, SF2 + 8 - 0.02, []); }
    for (const r of f3) { floorQuad('sFloor', r.x0, r.z0, r.x1, r.z1, SF3 + 0.012, [r.x0 / 4, r.z0 / 4, r.x1 / 4, r.z1 / 4]); }
    for (const b of S_BR2) bx(OUT, b.x0, b.x1, SCEIL + 0.4, SF2 - 0.01, b.z0, b.z1, 0xd8d8dc);
    for (const b of S_BR3) bx(OUT, b.x0, b.x1, SF2 + 8.4, SF3 - 0.01, b.z0, b.z1, 0xd8d8dc);
    ceilQ(R(S_EC.x0 + 1, S_EC.x1, -70, 86), SF3 + 8 - 0.02, [S_ATR]);
    bx(GLOW, S_ATR.x0, S_ATR.x1, SF3 + 8.2, SF3 + 8.25, S_ATR.z0, S_ATR.z1, 0xdfeef8);
    for (let z = S_ATR.z0; z <= S_ATR.z1; z += 6) bx(OUT, S_ATR.x0, S_ATR.x1, SF3 + 7.6, SF3 + 8.2, z - 0.1, z + 0.1, 0x8a8e96);
    S_RADAR.floor2.push(sAbs(R(S_EC.x0 + 1, S_ATR.x0, -70, 86)), sAbs(R(S_ATR.x1, S_EC.x1, -70, 86)), ...S_BR2.map(sAbs));
    for (const y of [SF2 + 8, SF3 + 8]) for (const xs of [[110, 122], [136, 148]]) for (const x of xs) bx(GLOW, x - 0.3, x + 0.3, y - 0.08, y - 0.02, -68, 84, 0xfffaf0);
  }
  for (const f of floors1) if (f.x1 - f.x0 > 8) for (let x = f.x0 + 5; x < f.x1; x += 10) for (const r of subRects(R(x - 0.3, x + 0.3, f.z0 + 1, f.z1 - 1), [...holes, S_ATR])) bx(GLOW, r.x0, r.x1, SCEIL - 0.08, SCEIL - 0.02, r.z0, r.z1, 0xfffaf0);
  for (const z of [-27, 27]) { floorQuad('sLane', S_WC.x0, z - 0.8, S_EC.x1, z + 0.8, 0.04, [0, 0, (S_EC.x1 - S_WC.x0) / 3.2, 1]); floorQuad('sTact', S_WC.x0, z + 4.0, S_EC.x1, z + 4.5, 0.045, [0, 0, (S_EC.x1 - S_WC.x0) / 0.5, 1]); }
  for (const x of [S_EC.x0 + 3, S_WC.x1 - 3]) floorQuad('sTact', x - 0.25, -68, x + 0.25, 84, 0.045, [0, 0, 1, 304]);

  // ---------------- 改札 ----------------
  function gm(x0, z) {
    V(x0, x0 + 3, z - 0.18, z + 0.18, 1.1, 0, 'gate');
    bx(IN, x0, x0 + 3, 0, 1.0, z - 0.18, z + 0.18, 0xb8bcc4); bx(GLOW, x0 + 0.1, x0 + 2.9, 1.0, 1.1, z - 0.2, z + 0.2, 0x2fb85a);
    bx(GLOW, x0 + 2.95, x0 + 3.05, 0.75, 0.95, z - 0.12, z + 0.12, 0x3ad0ff); bx(GLOW, x0 - 0.05, x0 + 0.05, 0.75, 0.95, z - 0.12, z + 0.12, 0x3aff7a);
  }
  const gateLine = (x0, z0, z1, k, face) => {
    const zl = (z0 + z1) / 2 < 0 ? -27 : 27;
    for (let z = zl + 0.9; z < z1 - 0.3; z += 1.8) gm(x0, z); for (let z = zl - 0.9; z > z0 + 0.3; z -= 1.8) gm(x0, z);
    solid(R(x0 - 0.1, x0 + 3.1, z0, z1), 5.4, SCEIL, 0x2f9e4a, 'bldg', IN, false);
    for (const s of [1, -1]) quad('sGate', x0 + 1.5 + s * 1.62, 6.7, zl, s, 0, 11, 2.1, gateUV(k));
    for (const dz of [-6, 0, 6]) quad('sLed', face > 0 ? x0 + 3.2 : x0 - 0.2, 4.7, zl + dz, face, 0, 4.4, 1.4, null);
  };
  gateLine(S_PX1, -40, -20, 0, 1); gateLine(S_PX1, 20, 40, 1, 1); gateLine(S_PX0 - 3, -40, -20, 2, -1); gateLine(S_PX0 - 3, 20, 40, 3, -1);
  // 南改札(2階:南口デッキの東の端 → 駅ビル LUMIRE EST 2階)
  for (let m = 0; m <= 5; m++) for (const sg of [-1, 1]) {
    const z = 78 + sg * (0.9 + 1.8 * m); if (z < 71.3 || z > 84.7) continue;
    V(S_PX1, S_PX1 + 3, z - 0.18, z + 0.18, SF2 + 1.1, SF2, 'gate');
    bx(IN, S_PX1, S_PX1 + 3, SF2, SF2 + 1.0, z - 0.18, z + 0.18, 0xb8bcc4); bx(GLOW, S_PX1 + 0.1, S_PX1 + 2.9, SF2 + 1.0, SF2 + 1.1, z - 0.2, z + 0.2, 0x2fb85a);
  }
  solid(R(S_PX1, S_PX1 + 3, 70, 71), SF2, SF2 + 8, WALL, 'bldg', IN, false); solid(R(S_PX1, S_PX1 + 3, 85, 86), SF2, SF2 + 8, WALL, 'bldg', IN, false);
  solid(R(S_PX1 - 0.1, S_PX1 + 3.1, 71, 85), SF2 + 5.4, SF2 + 8, 0x2f9e4a, 'bldg', IN, false);
  for (const s of [1, -1]) quad('sGate', S_PX1 + 1.5 + s * 1.62, SF2 + 6.7, 78, s, 0, 11, 2.1, gateUV(4));
  // ほかの路線ののりかえ口(入れない。ガラスの向こうに改札)
  const other = (x0, x1, z, face, k) => {
    V(x0, x1, z - 0.15, z + 0.15, SCEIL, 0, 'glass'); bx('sGlass', x0, x1, 0, 5.2, z - 0.1, z + 0.1, 0xa8d8ee);
    bx(IN, x0, x1, 5.2, SCEIL, z - 0.3, z + 0.3, 0x20242c); quad('sOther', (x0 + x1) / 2, 6.1, z + face * 0.32, 0, face, Math.min(12, x1 - x0 - 1), 2.2, otherUV(k));
    for (let x = x0 + 1.2; x < x1 - 1; x += 1.8) { bx(IN, x - 0.18, x + 0.18, 0, 1.0, Math.min(z - face * 3.4, z - face * 0.4), Math.max(z - face * 3.4, z - face * 0.4), 0xb8bcc4); bx(GLOW, x - 0.2, x + 0.2, 1.0, 1.1, Math.min(z - face * 3.3, z - face * 0.5), Math.max(z - face * 3.3, z - face * 0.5), 0x3a8ad8); }
  };
  other(S_EC.x0 + 3, S_EC.x0 + 17, -69.8, 1, 0);
  other(S_WC.x0 + 1, -97, -69.8, 1, 1); other(-96, S_WC.x1 - 1, -69.8, 1, 2);
  other(S_EC.x0 + 3, S_EC.x0 + 17, 85.8, -1, 3);

  // ---------------- 構内の飾り ----------------
  const shopQ = (x, y, z, nx, nz, w, i) => quad('sShop', x, y, z, nx, nz, w, w * 0.75, shopUV(i));
  const ad = (x, y, z, nx, nz) => quad('sAd', x, y, z, nx, nz, 1.6, 3.2, adUV((srand() * 8) | 0));
  const faceDeco = (z, nz, skip) => {
    for (let x = S_PX0 + 4; x < S_PX1 - 3; x += 7) {
      if (skip(x)) continue;
      if (srand() < 0.55) shopQ(x, 3.0, z + nz * 0.02, 0, nz, 6.4, (srand() * 8) | 0);
      else { ad(x - 1.8, 3.4, z + nz * 0.02, 0, nz); ad(x, 3.4, z + nz * 0.02, 0, nz); ad(x + 1.8, 3.4, z + nz * 0.02, 0, nz); }
      quad('sLed', x, 6.6, z + nz * 0.03, 0, nz, 3.4, 1.1, null);
    }
  };
  const inShaft = (x) => S_SHAFTS.some((sh) => x > sh.x0 - 4 && x < sh.x1 + 4) || (x > 6 && x < 17);
  const inWell = (x) => S_ISL.some(({ X }) => x > X - 9.5 && x < X + 4.5);
  const lockAt = (x) => S_ISL.some(({ X }) => x > X + 5.5 && x < X + 15.5);
  faceDeco(-20, -1, (x) => inShaft(x) || lockAt(x)); faceDeco(20, 1, (x) => inShaft(x) || lockAt(x));
  faceDeco(-40, 1, inWell); faceDeco(40, -1, inWell);
  // 壁:縦のラインが入ったパネル(お店や広告はこの上に貼る)
  const wallP = (x0, x1, z, nz) => { if (x1 - x0 > 0.3) quad('sWallP', (x0 + x1) / 2, SCEIL / 2, z + nz * 0.012, 0, nz, x1 - x0, SCEIL, [x0 / 6, 0, x1 / 6, 1]); };
  const wallPx = (z0, z1, x, nx) => { if (z1 - z0 > 0.3) quad('sWallP', x + nx * 0.012, SCEIL / 2, (z0 + z1) / 2, nx, 0, z1 - z0, SCEIL, [z0 / 6, 0, z1 / 6, 1]); };
  for (const [z, nz] of [[-20, -1], [20, 1]]) for (const r of subRects(R(S_PX0, S_PX1, -1, 1), [R(9, 14, -2, 2), ...S_SHAFTS.map((sh) => R(sh.x0, sh.x1, -2, 2))])) wallP(r.x0, r.x1, z, nz);
  for (const [z, nz] of [[-40, 1], [40, -1]]) for (const r of subRects(R(S_PX0, S_PX1, -1, 1), stairwells.map((w) => R(w.x0, w.x1, -2, 2)))) wallP(r.x0, r.x1, z, nz);
  for (const { X } of S_ISL) for (const [za, zb] of [[-58, -40], [40, 58]]) { wallPx(za, zb, X - 5.8, 1); wallPx(za, zb, X + 1.0, -1); }
  wallP(S_PX0, S_PX1, 72, 1); wallP(S_WC.x0, S_EC.x0, 86, -1); wallP(S_EC.x0, S_EC.x1, -70, 1); wallP(S_WC.x0, S_WC.x1, -70, 1); wallP(S_EC.x0, S_EC.x1, 86, -1);
  for (const [x, nx] of [[S_PX1 + 3, 1], [S_PX0 - 3, -1]]) for (const [a, b] of [[-70, -40], [-20, 20], [40, 72]]) wallPx(a, b, x, nx);
  for (const [x, nx] of [[S_PX1, -1], [S_PX0, 1]]) for (const [a, b] of [[-72, -40], [-20, 20], [40, 72]]) wallPx(a, b, x, nx);
  // 電光掲示板(通路の天井から何枚もつるす)
  const ledCluster = (x, z0, z1) => {
    bx(IN, x - 0.3, x + 0.3, 6.9, SCEIL, z0, z1, 0x3a3e48);
    for (let z = z0 + 1.6; z < z1 - 1.0; z += 3.2) for (const [y, s] of [[5.4, 1], [5.4, -1], [6.4, 1], [6.4, -1]]) quad('sLed', x + s * 0.32, y, z, s, 0, 3.0, 0.95, null);
    bx(IN, x - 0.3, x + 0.3, 4.85, 4.95, z0, z1, 0x3a3e48); bx(IN, x - 0.31, x + 0.31, 4.95, 6.9, z0 - 0.05, z0 + 0.05, 0x3a3e48); bx(IN, x - 0.31, x + 0.31, 4.95, 6.9, z1 - 0.05, z1 + 0.05, 0x3a3e48);
  };
  for (const { X, k } of S_ISL) if (k % 2) { ledCluster(X - 11.5, -33.5, -21); ledCluster(X - 11.5, 21, 33.5); }
  ledCluster(S_EC.x0 + 8, -40, -14); ledCluster(S_WC.x1 - 8, 14, 40);
  const locker = (x0, x1, z, face) => {
    const r = face > 0 ? R(x0, x1, z, z + 0.8) : R(x0, x1, z - 0.8, z); solid(r, 0, 2.4, 0xdadde2, 'locker');
    for (let x = x0 + 0.5; x < x1; x += 1) quad('sLock', x, 1.2, face > 0 ? z + 0.81 : z - 0.81, 0, face, 1.0, 2.3, null);
    quad('sSign', (x0 + x1) / 2, 3.0, face > 0 ? z + 0.02 : z - 0.02, 0, face, 3.4, 0.64, signUV(2));
  };
  for (const { X } of S_ISL) { locker(X + 7, X + 13, -20, -1); locker(X + 7, X + 13, 20, 1); }
  locker(S_EC.x0 + 6, S_EC.x0 + 14, -70, 1); locker(S_WC.x1 - 14, S_WC.x1 - 6, -70, 1);
  const PILL = [];
  for (const { X } of S_ISL) for (const z of [-33, 33]) PILL.push([X - 11.5, z]);
  PILL.push([118, -45], [118, 60], [-96, -45], [-96, 60], [-40, 82], [40, 82], [-60, 82], [70, 82]);
  PILL.forEach(([x, z], i) => {
    V(x - 0.85, x + 0.85, z - 0.85, z + 0.85, SCEIL, 0, 'pillar'); S_RADAR.solid.push(sAbs(R(x - 0.85, x + 0.85, z - 0.85, z + 0.85)));
    cyl(GLOW, 1.0, 1.0, SCEIL, x, SCEIL / 2, z, 0xf4f4f2, 16); cyl(OUT, 1.08, 1.08, 0.25, x, 0.12, z, 0x8a8e96, 16); cyl(OUT, 1.2, 1.2, 0.6, x, SCEIL - 0.3, z, 0xb8bcc4, 16);
    const k = x > S_EC.x0 || x < S_WC.x1 ? 2 : z > 60 ? 1 : 0;
    for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { quad('sPsign', x + nx * 1.02, 4.4, z + nz * 1.02, nx, nz, 1.5, 0.9, psUV(k)); quad('sAd', x + nx * 1.02, 2.2, z + nz * 1.02, nx, nz, 1.1, 2.2, adUV((i * 3 + nx + nz * 2 + 8) % 8)); }
  });
  for (const { X } of S_ISL) for (const z of [-30, 30]) { bx(IN, X - 3.83, X - 3.77, 5.8, SCEIL, z - 0.03, z + 0.03, 0x8a8e96); for (const s of [1, -1]) quad('sLed', X - 3.8, 5.2, z + s * 0.04, 0, s, 3.6, 1.2, null); }
  for (const { X, k } of S_ISL) for (const d of [-1, 1]) {
    const z = d * 31.5; bx(IN, X - 3.83, X - 3.77, 4.5, 5.0, z - 0.03, z + 0.03, 0x8a8e96);
    for (const s of [1, -1]) quad('sYel', X - 3.8, 4.1, z + s * 0.04, 0, s, 4.0, 0.76, yelUV(k));
  }
  const kiosk = (x, z, rot) => {
    const r = rot ? R(x - 1.4, x + 1.4, z - 2.2, z + 2.2) : R(x - 2.2, x + 2.2, z - 1.4, z + 1.4);
    solid(r, 0, 1.3, 0xe8e2d8, 'kiosk'); bx(OUT, r.x0 - 0.2, r.x1 + 0.2, 2.6, 2.8, r.z0 - 0.2, r.z1 + 0.2, 0x2f9e4a);
    for (const [cx, cz] of [[r.x0, r.z0], [r.x1, r.z0], [r.x0, r.z1], [r.x1, r.z1]]) bx(OUT, cx - 0.06, cx + 0.06, 1.3, 2.6, cz - 0.06, cz + 0.06, 0x8a8e96);
    for (let k = 0; k < 6; k++) bx(GLOW, r.x0 + 0.3 + k * (r.x1 - r.x0 - 0.6) / 6, r.x0 + 0.3 + (k + 0.8) * (r.x1 - r.x0 - 0.6) / 6, 1.3, 1.7, r.z0 + 0.3, r.z1 - 0.3, spick([0xe8433a, 0xffb347, 0x5ab04a, 0x3a6ad8]));
    for (const s of [1, -1]) { if (rot) quad('sSign', x + s * 1.62, 3.3, z, s, 0, 3.4, 0.64, signUV(7)); else quad('sSign', x, 3.3, z + s * 1.62, 0, s, 3.4, 0.64, signUV(7)); }
  };
  for (const { X, k } of S_ISL) if (k % 2 === 0) { kiosk(X - 16, -23, false); kiosk(X - 16, 23, false); }
  kiosk(126, -55, true); kiosk(126, 64, true); kiosk(-90, -55, true); kiosk(-90, 64, true); kiosk(-20, 79, false); kiosk(55, 79, false);
  const clockTower = (x, z) => {
    solid(R(x - 0.9, x + 0.9, z - 0.9, z + 0.9), 0, 6.4, 0x6a6e78, 'pillar', OUT);
    bx(OUT, x - 1.3, x + 1.3, 5.6, 7.6, z - 1.3, z + 1.3, 0x2a2e38);
    for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) quad('sClock', x + nx * 1.32, 6.6, z + nz * 1.32, nx, nz, 1.8, 1.8, null);
    for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) quad('sAd', x + nx * 0.92, 2.6, z + nz * 0.92, nx, nz, 1.4, 2.8, adUV((srand() * 8) | 0));
  };
  clockTower(124, -30); clockTower(-100, 30); clockTower(11.5, 79); clockTower(178, -32);
  for (const x of [119, -96]) {
    solid(R(x - 4, x + 4, -6, 6), 0, 1.2, 0x2a2e38, 'counter'); bx(GLOW, x - 4.1, x + 4.1, 1.2, 1.28, -6.1, 6.1, 0xe8f0ff);
    solid(R(x - 0.5, x + 0.5, -6, 6), 1.28, 4.2, 0x20242c, 'counter', IN, false);
    for (const t of [1, -1]) quad('sSign', x + t * 0.52, 3.6, 0, t, 0, 6, 1.1, signUV(4));
  }
  for (const [xw, s] of [[S_EC.x0, 1], [S_WC.x1, -1]]) for (const z of [-60, -52, 48, 56]) {
    solid(s > 0 ? R(xw, xw + 0.9, z - 2.4, z + 2.4) : R(xw - 0.9, xw, z - 2.4, z + 2.4), 0, 2.2, 0xd8dce2, 'kiosk');
    for (let k = -1.5; k <= 1.5; k++) quad('sKippu', xw + s * 0.92, 1.3, z + k * 1.15, s, 0, 1.05, 1.3, null);
  }
  for (let x = S_WC.x1 + 6; x < S_EC.x0 - 4; x += 8) shopQ(x, 3.0, 85.9, 0, -1, 7.2, (srand() * 8) | 0);
  for (let x = S_PX0 + 4; x < S_PX1 - 3; x += 8) shopQ(x, 3.0, 72.02, 0, 1, 7.2, (srand() * 8) | 0);

  // ---------------- 階段・エスカレーター ----------------
  const zr = (S) => [Math.min(S.zb, S.zt), Math.max(S.zb, S.zt)];
  for (const S of S_STAIRS) {
    const [z0, z1] = zr(S), d = Math.sign(S.zt - S.zb), n = 30;
    V(S.x0, S.x1, z0, z1, (x, z) => rampTop(S, z), S.y0, 'stair');
    for (let k = 0; k < n; k++) { const za = S.zb + d * k * 24 / n, zb2 = za + d * 24 / n, hh = S.y0 + (S.y1 - S.y0) * (k + 1) / n; bx(IN, S.x0, S.x1, Math.max(S.y0, hh - 1.0), hh, Math.min(za, zb2), Math.max(za, zb2) + 0.01, k % 2 ? 0xb8b4ac : 0xc4c0b8); bx(GLOW, S.x0, S.x1, hh - 0.02, hh + 0.005, d > 0 ? za : zb2 - 0.12, d > 0 ? za + 0.12 : zb2, 0xf0c018); }
    V(S.x0 - 0.15, S.x0, z0, z1, (x, z) => rampTop(S, z) + 1.1, S.y0, 'rail');
    for (let k = 0; k < 12; k++) { const za = S.zb + d * k * 2, hm = rampTop(S, za + d); bx(IN, S.x0 - 0.15, S.x0, S.y0, hm + 1.0, Math.min(za, za + 2 * d), Math.max(za, za + 2 * d), 0xd8d8de); }
  }
  for (const D of S_DIV) {
    const [z0, z1] = zr(D), d = Math.sign(D.zt - D.zb);
    V(D.x0, D.x1, z0, z1, (x, z) => rampTop(D, z) + 1.1, D.y0, 'rail');
    for (let k = 0; k < 12; k++) { const za = D.zb + d * k * 2, hm = rampTop(D, za + d); bx(IN, D.x0, D.x1, D.y0, hm + 1.0, Math.min(za, za + 2 * d), Math.max(za, za + 2 * d), 0xd8d8de); }
  }
  for (const E of S_ESC) {
    const [z0, z1] = zr(E), d = Math.sign(E.zt - E.zb), H = E.y1 - E.y0;
    const v = V(E.x0, E.x1, z0, z1, (x, z) => rampTop(E, z), E.y0, 'esc'); v.push = d * 2.6;
    const g = new THREE.PlaneGeometry(E.x1 - E.x0, Math.hypot(24, H)); g.rotateX(-Math.PI / 2); g.rotateX(d > 0 ? -Math.atan2(H, 24) : Math.atan2(H, 24));
    g.translate((E.x0 + E.x1) / 2, E.y0 + H / 2 + 0.02, (E.zb + E.zt) / 2);
    const t = ESC_T.clone(); t.needsUpdate = true; t.repeat.set(1, 14);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: t })); scene.add(m); S_ESC_MESHES.push([m, d]);
    V(E.x1, E.x1 + 0.15, z0, z1, (x, z) => rampTop(E, z) + 1.05, E.y0, 'rail');
    for (let k = 0; k < 12; k++) { const za = E.zb + d * k * 2, hm = rampTop(E, za + d); bx(IN, E.x1, E.x1 + 0.15, E.y0, hm + 1.0, Math.min(za, za + 2 * d), Math.max(za, za + 2 * d), 0x4a4e58); }
  }
  const holeRails = (h, y, openZ1) => {
    const rails = [R(h.x0 - 0.15, h.x0, h.z0, h.z1), R(h.x1, h.x1 + 0.15, h.z0, h.z1), openZ1 ? R(h.x0 - 0.15, h.x1 + 0.15, h.z0 - 0.15, h.z0) : R(h.x0 - 0.15, h.x1 + 0.15, h.z1, h.z1 + 0.15)];
    for (const r of rails) { V(r.x0, r.x1, r.z0, r.z1, y + 1.1, y, 'rail'); bx(OUT, r.x0, r.x1, y, y + 1.05, r.z0, r.z1, 0xe0e0e6); }
  };
  for (const h of S_HOLES) holeRails(h, SF2, h.z0 > 0);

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
  for (const T of S_TRACKS) {
    bx(OUT, T.x - 2.5, T.x + 2.5, 6.8, 7.2, -460, 69, 0x4a4440);
    for (const o of [-0.8, 0.8]) bx(OUT, T.x + o - 0.07, T.x + o + 0.07, 7.2, 7.5, -460, 68.5, 0xa8a8b0);
    for (let z = -70; z < 68; z += 1.2) bx(OUT, T.x - 1.4, T.x + 1.4, 7.18, 7.26, z, z + 0.3, 0x6a5a4a);
    bx(OUT, T.x - 1.5, T.x + 1.5, 7.2, 8.6, 68.6, 69.6, 0xd8302a);
  }
  S_ISL.forEach(({ X, k }) => {
    const P = R(X - S_HW, X + S_HW, -S_PZ, S_PZ);
    for (const r of subRects(P, holes)) { bx(OUT, r.x0, r.x1, 7.0, SF2 - 0.02, r.z0, r.z1, 0x8e8c88); floorQuad('sPlat', r.x0, r.z0, r.x1, r.z1, SF2 + 0.01, null, 0x9c9a96); }
    for (const [a, b] of [[P.x0, P.x0 + 0.4], [P.x1 - 0.4, P.x1]]) floorQuad('sPlat', a, P.z0, b, P.z1, SF2 + 0.02, null, 0xf0f0ec);
    for (const [a, b] of [[P.x0 + 1.0, P.x0 + 1.6], [P.x1 - 1.6, P.x1 - 1.0]]) floorQuad('sTact', a, P.z0, b, P.z1, SF2 + 0.025, [0, 0, 1, 280]);
    S_RADAR.floor2.push(sAbs(P));
    V(P.x0, P.x1, -S_PZ - 0.3, -S_PZ, SF2 + 1.2, SF2, 'rail'); bx(OUT, P.x0, P.x1, SF2, SF2 + 1.1, -S_PZ - 0.25, -S_PZ - 0.1, 0xd8d8de);
    for (const z of [-40, -28, 28, 40]) solid(R(X - 0.45, X + 0.45, z - 0.45, z + 0.45), SF2, SROOF, 0xe8e8ec, 'pillar', OUT, false);
    for (const z of [-12, 12, -34, 34]) { if (S_WAIT_K.includes(k) && Math.abs(z) < 14) continue; solid(R(X - 5.6, X - 4.6, z - 2, z + 2), SF2, SF2 + 0.55, 0x3a6ad8, 'bench', OUT, false); bx(OUT, X - 5.6, X - 5.5, SF2 + 0.55, SF2 + 1.2, z - 2, z + 2, 0x3a6ad8); }
    if (!S_WAIT_K.includes(k)) { solid(R(X - 6.0, X - 4.9, -4, -2.8), SF2, SF2 + 2.0, 0xd8302a, 'vend', OUT, false); quad('vend', X - 4.88, SF2 + 1.2, -3.4, 1, 0, 1.0, 1.3, null); solid(R(X - 6.0, X - 4.9, 2.8, 4), SF2, SF2 + 2.0, 0x2a6ad8, 'vend', OUT, false); quad('vend', X - 4.88, SF2 + 1.2, 3.4, 1, 0, 1.0, 1.3, null); }
    for (const z of [-34, 34, -62, 62]) { bx(OUT, X - 0.03, X + 0.03, SF2 + 6.6, SROOF - 0.8, z - 0.03, z + 0.03, 0x8a8e96); for (const s of [1, -1]) quad('sName', X + s * 0.04, SF2 + 6.0, z, s, 0, 4.6, 1.44, null); }
    for (const z of [-18, 18, -48, 48]) { bx(OUT, X - 0.03, X + 0.03, SF2 + 7.4, SROOF - 0.8, z - 0.03, z + 0.03, 0x8a8e96); quad('sLine', X + 0.04, SF2 + 6.9, z, 1, 0, 4.2, 0.8, lineUV(2 * k)); quad('sLine', X - 0.04, SF2 + 6.9, z, -1, 0, 4.2, 0.8, lineUV(2 * k + 1)); }
    for (const z of [-28, 28]) for (const s of [1, -1]) quad('sAd', X + s * 0.47, SF2 + 2.4, z, s, 0, 0.85, 1.7, adUV((srand() * 8) | 0));
    bx(OUT, X - S_HW - 1.2, X + S_HW + 1.2, SROOF, SROOF + 0.3, -S_PZ - 2, 86, 0x7a7e88);
    bx(GLOW, X - 1.0, X + 1.0, SROOF - 0.02, SROOF + 0.31, -S_PZ, 84, 0xe8f2ff);
    for (let z = -S_PZ; z <= 84; z += 7) bx(OUT, X - S_HW - 1.2, X + S_HW + 1.2, SROOF - 0.7, SROOF, z - 0.09, z + 0.09, 0x5a5e68);
  });
  // ホームの端の柵(電車が止まっている所は電車の壁とドアが柵になる)
  for (const T of S_TRACKS) {
    const ex = T.x + T.plat * S_TO, a = T.plat > 0 ? ex - S_HW - 0.3 : ex + S_HW, b = a + 0.3;
    V(a, b, -S_PZ - 0.3, -50.5, SF2 + 1.2, SF2, 'edge'); V(a, b, 50.5, S_PZ, SF2 + 1.2, SF2, 'edge');
    V(a, b, -50.5, 50.5, () => (T.docked ? 0 : SF2 + 1.2), SF2, 'edge');
  }
  for (const k of S_WAIT_K) {
    const X = S_ISL[k].X - 1.5;
    for (const r of [R(X - 3.5, X - 3.4, -6, 6), R(X - 3.5, X + 3.5, -6.1, -6), R(X - 3.5, X + 3.5, 6, 6.1), R(X + 3.4, X + 3.5, -6, -1.4), R(X + 3.4, X + 3.5, 1.4, 6)]) { V(r.x0, r.x1, r.z0, r.z1, SF2 + 3.2, SF2, 'glass'); bx('sGlass', r.x0, r.x1, SF2, SF2 + 3.2, r.z0, r.z1, 0xa8d8ee); }
    bx(OUT, X - 3.6, X + 3.6, SF2 + 3.2, SF2 + 3.4, -6.2, 6.2, 0x6a6e78); bx(GLOW, X - 3.2, X + 3.2, SF2 + 3.1, SF2 + 3.18, -5.6, 5.6, 0xfff4e0);
    for (const z of [-4.4, 4.4]) solid(R(X - 3.2, X - 2.2, z - 1.2, z + 1.2), SF2, SF2 + 0.5, 0x8a5a3a, 'bench', OUT, false);
    quad('sSign', X + 3.58, SF2 + 3.7, 0, 1, 0, 3.0, 0.56, signUV(1));
  }
  floorQuad('sDeck', S_DECK.x0, S_DECK.z0, S_DECK.x1, S_DECK.z1, SF2 + 0.012, [S_DECK.x0 / 4, S_DECK.z0 / 4, S_DECK.x1 / 4, S_DECK.z1 / 4]);
  bx(OUT, S_DECK.x0, S_DECK.x1, 7.0, SF2 - 0.02, S_DECK.z0, S_DECK.z1, 0x8e8c88);
  S_RADAR.floor2.push(sAbs(S_DECK));
  {
    const gaps = subRects(R(S_PX0, S_PX1, S_DECK.z0, S_DECK.z0 + 0.3), S_ISL.map(({ X }) => R(X - S_HW, X + S_HW, 69, 71)));
    for (const r of [...gaps, R(S_PX0 - 0.3, S_PX0, S_DECK.z0, S_DECK.z1), R(S_PX0, S_PX1, S_DECK.z1 - 0.3, S_DECK.z1)]) { V(r.x0, r.x1, r.z0, r.z1, SF2 + 1.2, SF2, 'rail'); bx(OUT, r.x0, r.x1, SF2, SF2 + 1.1, r.z0, r.z1, 0xd8d8de); }
    for (let x = S_PX0 + 6; x < S_PX1; x += 18) for (const z of [74, 82]) { V(x - 1.6, x + 1.6, z - 0.6, z + 0.6, SF2 + 0.55, SF2, 'bench'); bx(OUT, x - 1.6, x + 1.6, SF2, SF2 + 0.55, z - 0.6, z + 0.6, 0x8a5a3a); }
  }

  // ---------------- LUMIRE EST の中(2・3階:吹き抜けの両側にお店。いくつかは中に入れる) ----------------
  [SF2, SF3].forEach((y, fi) => {
    for (const [sx0, sx1, face] of [[S_EC.x0 + 1, 118, 1], [140, S_EC.x1, -1]]) {
      for (let z = -70; z < 86 - 1; z += 13) {
        const z1 = Math.min(z + 13, 86);
        if (face > 0 && fi === 0 && z1 > 70) continue;
        const ui = Math.round((z + 70) / 13), enter = (ui + fi + (face > 0 ? 0 : 2)) % 4 === 1, fx = face > 0 ? sx1 : sx0;
        if (enter) {
          for (const [a, b] of [[z, z + 0.3], [z1 - 0.3, z1]]) solid(R(sx0, sx1, a, b), y, y + 8, 0xe8e4dc, 'bldg', IN, false);
          bx(IN, fx - 0.2, fx + 0.2, y + 6.2, y + 8, z, z1, 0x2a2e38); quad('sShop', fx + face * 0.22, y + 7.1, (z + z1) / 2, face, 0, 2.3, 1.7, shopUV(ui + fi * 3));
          floorQuad('sWood', sx0, z + 0.3, sx1, z1 - 0.3, y + 0.05, [0, 0, 2, 4]);
          const cx = (sx0 + sx1) / 2;
          for (const [rx, rz, w, d] of [[cx - 2.5, z + 3.5, 1.2, 4], [cx + 2.5, z + 3.5, 1.2, 4], [cx, z + 9.5, 4, 1.2], [cx - 3.5, z + 9.5, 1.4, 1.4]]) {
            solid(R(rx - w / 2, rx + w / 2, rz - d / 2, rz + d / 2), y, y + 1.8, 0xc8b8a0, 'shelf', IN, false);
            for (let k = 0; k < 4; k++) bx(GLOW, rx - w / 2 - 0.02, rx + w / 2 + 0.02, y + 1.0 + (k % 2) * 0.4, y + 1.35 + (k % 2) * 0.4, rz - d / 2 + 0.1 + k * (d - 0.2) / 4, rz - d / 2 + 0.1 + (k + 0.8) * (d - 0.2) / 4, spick([0xe8433a, 0xffb347, 0x5ab04a, 0x3a6ad8, 0xd8508a]));
          }
          shopQ(face > 0 ? sx0 + 0.02 : sx1 - 0.02, y + 3.4, (z + z1) / 2, face, 0, 8, ui + fi);
        } else {
          solid(R(face > 0 ? sx1 - 0.3 : sx0, face > 0 ? sx1 : sx0 + 0.3, z, z1), y, y + 8, 0xe8e4dc, 'bldg', IN, false);
          shopQ(fx + face * 0.02, y + 4.0, (z + z1) / 2, face, 0, 10.4, ui * 3 + fi + (face > 0 ? 0 : 5));
        }
      }
    }
    // 吹き抜けのまわりのガラス(下に落ちない)。渡り廊下と階段の所は開ける
    const brs = fi === 0 ? S_BR2 : S_BR3;
    const glassR = (r) => { V(r.x0, r.x1, r.z0, r.z1, y + 1.2, y, 'glass'); bx('sGlass', r.x0, r.x1, y, y + 1.15, r.z0, r.z1, 0xb8e0f0); bx(OUT, r.x0, r.x1, y + 1.15, y + 1.22, r.z0, r.z1, 0x8a8e96); };
    for (const x of [S_ATR.x0 - 0.12, S_ATR.x1]) for (const r of subRects(R(x, x + 0.12, S_ATR.z0, S_ATR.z1), brs.map((b) => R(x - 1, x + 1, b.z0, b.z1)))) glassR(r);
    glassR(R(S_ATR.x0, S_ATR.x1, S_ATR.z0 - 0.12, S_ATR.z0)); glassR(R(S_ATR.x0, S_ATR.x1, S_ATR.z1, S_ATR.z1 + 0.12));
    for (const b of brs) {
      const openN = fi === 0 ? b.z0 === -12 : false, openS = fi === 0 ? b.z0 === 18 && false : b.z1 === -36;
      const stairOpenAt = fi === 0 ? (b.z0 === -12 ? 'n' : b.z0 === 18 ? 'n' : '') : (b.z1 === -36 ? 's' : '');
      void openN; void openS;
      for (const [edge, zz] of [['n', b.z0 - 0.12], ['s', b.z1]]) {
        const r = R(b.x0, b.x1, zz, zz + 0.12);
        if (stairOpenAt === edge) { glassR(R(b.x0, 126, zz, zz + 0.12)); glassR(R(132, b.x1, zz, zz + 0.12)); } else glassR(r);
      }
    }
    // 吹き抜けのそばのベンチ・植木
    for (const z of [-30, 2, 50]) { solid(R(119, 123, z - 0.6, z + 0.6), y, y + 0.55, 0x8a5a3a, 'bench', OUT, false); solid(R(135, 139, z + 10 - 0.6, z + 10 + 0.6), y, y + 0.55, 0x8a5a3a, 'bench', OUT, false); }
  });
  // ---------------- カフェ(東西のコンコース。酔いがさめる場所) ----------------
  for (const [x, s] of [[S_EC.x1 - 3, 1], [S_WC.x0 + 3, -1]]) {
    solid(R(x - 0.7, x + 0.7, 38, 54), 0, 1.1, 0x6b3f22, 'counter');
    bx(GLOW, x - 0.8, x + 0.8, 1.1, 1.16, 37.9, 54.1, 0xfff0d8);
    quad('sSign', x + s * 2.4 - s * 0.07, 4.2, 46, -s, 0, 6, 1.12, signUV(0));
    bx(IN, x + s * 2.4 - 0.05, x + s * 2.4 + 0.05, 3.6, 4.8, 43, 49, 0x6b3f22);
    floorQuad('sWood', s > 0 ? x - 7 : x + 1, 36, s > 0 ? x - 1 : x + 7, 56, 0.045, [0, 0, 5, 2]);
    for (const z of [40, 52]) { const tx = x - s * 5; solid(R(tx - 0.6, tx + 0.6, z - 0.6, z + 0.6), 0, 0.95, 0x8a5a3a, 'table', OUT); }
  }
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
  flushQuads('sOther', new THREE.MeshBasicMaterial({ map: OTHER_T }));
  flushQuads('sYel', new THREE.MeshBasicMaterial({ map: YEL_T }));
  flushQuads('sLine', new THREE.MeshBasicMaterial({ map: LINE_T }));
  flushQuads('sName', new THREE.MeshBasicMaterial({ map: NAME_T }));
  flushQuads('sMall', new THREE.MeshBasicMaterial({ map: MALL_T }));
  flushQuads('sExit', new THREE.MeshBasicMaterial({ map: EXIT_T }));
  flushQuads('sAd', new THREE.MeshBasicMaterial({ map: AD_T }));
  flushQuads('sShop', new THREE.MeshBasicMaterial({ map: SHOP_T }));
  flushQuads('sClock', new THREE.MeshBasicMaterial({ map: CLOCK_T }));
  flushQuads('sWallP', new THREE.MeshBasicMaterial({ map: WALLP_T }));
  flushQuads('sPsign', new THREE.MeshBasicMaterial({ map: PSIGN_T }));
  flushQuads('sLock', new THREE.MeshBasicMaterial({ map: LOCK_T }));
  flushQuads('sKippu', new THREE.MeshBasicMaterial({ map: KIPPU_T }));
  flushQuads('sSign', new THREE.MeshBasicMaterial({ map: SIGN_T }));
  flushQuads('vend', new THREE.MeshBasicMaterial({ map: VEND_TEX }));
  QUADS.clear();
}

// ---------------------------------------------------------------------
//  電車(北から入ってきて止まり、北へ戻る)
//  走っている間は大きな壁。止まっている間はドアが開き、車内を通ってとなりのホームへ行ける
// ---------------------------------------------------------------------
const S_TRAIN_LEN = S_CAR.len * S_CAR.n, S_TRAIN_RUN = 420;
let S_TRAIN_T = 0;
const S_TRAIN_MAT = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
function makeStationTrain(col) {
  const body = [], lit = [], doors = [];
  const B = (arr, w, h, d, x, y, z, c) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); arr.push(colorize(g, c)); };
  const hw = S_CAR.hw, yb = 7.9, yf = SF2, yt = S_CAR.top;
  for (let k = 0; k < S_CAR.n; k++) {
    const zc = -S_TRAIN_LEN / 2 + S_CAR.len / 2 + k * S_CAR.len, h = S_CAR.len / 2 - 0.2;
    B(body, hw * 2, yf - yb, h * 2, 0, (yb + yf) / 2, zc, 0x3a3a40);
    B(body, hw * 2 - 0.2, 0.06, h * 2, 0, yf + 0.03, zc, 0x9a8a7a);
    B(body, hw * 2, 0.4, h * 2, 0, yt - 0.2, zc, 0xd6d8dc);
    for (const s of [-1, 1]) {
      const segs = [[-h, S_CAR.doors[0] - 0.8], [S_CAR.doors[0] + 0.8, S_CAR.doors[1] - 0.8], [S_CAR.doors[1] + 0.8, h]];
      for (const [a, b] of segs) {
        const zm = zc + (a + b) / 2, L = b - a;
        B(body, 0.12, 1.4, L, s * (hw - 0.06), yf + 0.7, zm, 0xd6d8dc);
        B(body, 0.14, 0.3, L, s * (hw - 0.06), yf + 1.45, zm, col);
        B(lit, 0.1, 1.5, L, s * (hw - 0.06), yf + 2.35, zm, 0x9fc4dc);
        B(body, 0.12, yt - 0.4 - (yf + 3.1), L, s * (hw - 0.06), (yf + 3.1 + yt - 0.4) / 2, zm, 0xd6d8dc);
        B(body, 0.14, 0.16, L, s * (hw - 0.06), yt - 0.6, zm, col);
      }
      for (const dz of S_CAR.doors) { B(body, 0.12, yt - 0.4 - (yf + 2.6), 1.6, s * (hw - 0.06), (yf + 2.6 + yt - 0.4) / 2, zc + dz, 0xd6d8dc); B(doors, 0.1, 2.6, 1.6, s * (hw - 0.05), yf + 1.3, zc + dz, 0xb8bcc2); }
      B(body, hw * 0.5, 0.5, h * 1.6, s * (hw - 0.45), yf + 0.25, zc, 0x5a6aa8);
    }
    for (const e of [-1, 1]) B(body, hw * 2, yt - yb, 0.12, 0, (yb + yt) / 2, zc + e * h, 0xc8ccd2);
    B(lit, hw * 1.2, 0.08, h * 1.8, 0, yt - 0.45, zc, 0xfff8e8);
  }
  for (const s of [-1, 1]) { B(body, hw * 2 + 0.02, yt - yb, 0.3, 0, (yb + yt) / 2, s * (S_TRAIN_LEN / 2 - 0.15), 0x2a2e38); B(lit, 2.2, 1.0, 0.32, 0, yf + 2.4, s * (S_TRAIN_LEN / 2 - 0.15), 0x8fb8d8); }
  const grp = new THREE.Group();
  grp.add(new THREE.Mesh(mergeGeometries(body, false), S_TRAIN_MAT));
  grp.add(new THREE.Mesh(mergeGeometries(lit, false), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })));
  const dm = new THREE.Mesh(mergeGeometries(doors, false), S_TRAIN_MAT); grp.add(dm); grp.userData.doors = dm;
  STAGE_ROOTS.station.add(grp); return grp;
}
// 発車の間隔:ホームとホームの間の2本は、止まっている時間が少し重なるようにする(たまに通り抜けられる)
S_TRACKS.forEach((T, i) => { const pair = Math.floor((i + 1) / 2); T.P = 44 + (pair % 4) * 4; T.off = pair * 11 + (i % 2) * 8; });
for (const T of S_TRACKS) {
  T.mesh = makeStationTrain(S_LINES[T.no][3]); T.mesh.position.x = T.x; T.z = null; T.docked = false;
  const hw = S_CAR.hw, top = S_CAR.top, tz0 = -S_TRAIN_LEN / 2;
  addVol(T.x - hw + OX, T.x + hw + OX, -S_PZ, S_PZ, (x, z) => (T.z !== null && !T.docked && Math.abs(z - T.z) < S_TRAIN_LEN / 2 ? top : 0), 7.4, 'train');
  for (const s of [-1, 1]) {
    const wx0 = s < 0 ? T.x - hw : T.x + hw - 0.15, wx1 = wx0 + 0.15, facesPlat = s === T.plat;
    for (let k = 0; k < S_CAR.n; k++) {
      const zc = tz0 + S_CAR.len / 2 + k * S_CAR.len, h = S_CAR.len / 2;
      for (const [a, b] of [[zc - h, zc + S_CAR.doors[0] - 0.8], [zc + S_CAR.doors[0] + 0.8, zc + S_CAR.doors[1] - 0.8], [zc + S_CAR.doors[1] + 0.8, zc + h]]) addVol(wx0 + OX, wx1 + OX, a, b, () => (T.docked ? top : 0), SF2 - 0.2, 'twall');
      for (const dz of S_CAR.doors) addVol(wx0 + OX, wx1 + OX, zc + dz - 0.8, zc + dz + 0.8, () => (T.docked && !(facesPlat || (T.nb && T.nb.docked)) ? top : 0), SF2 - 0.2, 'twall');
    }
  }
  for (const ez of [tz0, -tz0]) addVol(T.x - hw + OX, T.x + hw + OX, ez - 0.15, ez + 0.15, () => (T.docked ? top : 0), SF2 - 0.2, 'twall');
}
function stationTrainZ(T, t, ev) {
  if (ev && ev.id === 'last') { const e = EVENTS.last.dur - ev.t; return e < 9 ? [-S_TRAIN_RUN * (1 - e / 9) ** 2, false] : [0, true]; }
  const tau = (((t + T.off) % T.P) + T.P) % T.P;
  if (tau < 9) return [-S_TRAIN_RUN * (1 - tau / 9) ** 2, false];
  if (tau < 23) return [0, tau > 9.3 && tau < 22.6];
  if (tau < 32) return [-S_TRAIN_RUN * ((tau - 23) / 9) ** 2, false];
  return [null, false];
}
// 電車・エレベーター・エスカレーター・噴水の動き(試合中は G.t に合わせる)
function updateStation(dt, t, ev, fighters) {
  S_TRAIN_T = t === undefined || t === null ? S_TRAIN_T + dt : t;
  for (const T of S_TRACKS) {
    const [z, dk] = stationTrainZ(T, S_TRAIN_T, ev); T.z = z; T.docked = dk;
    T.mesh.visible = z !== null; if (z !== null) T.mesh.position.z = z;
    T.mesh.userData.doors.visible = !dk;
  }
  for (const e of S_ELEVS) {
    const c = ((S_TRAIN_T % 16) + 16) % 16;
    e.y = c < 5 ? 0 : c < 8 ? SF2 * (c - 5) / 3 : c < 13 ? SF2 : SF2 * (1 - (c - 13) / 3);
    e.mesh.position.y = e.y; e.door1.visible = e.y > 0.05; e.door2.visible = e.y < SF2 - 0.05;
  }
  for (const [m, d] of S_ESC_MESHES) { if (d) m.material.map.offset.y = (S_TRAIN_T * 0.8 * d) % 1; else m.rotation.z = S_TRAIN_T * 0.2; }
  // 電車が出るとき、車内や線路の上に残っていた人は近くのホームへ降ろす
  if (fighters) for (const f of fighters) {
    if (!f.alive || f.pos.y < SF2 - 0.6) continue;
    const lx = f.pos.x - OX;
    if (Math.abs(f.pos.z) > S_PZ || lx < S_PX0 || lx > S_PX1 || onStationPlatform(f.pos) || f.pos.z > S_DECK.z0 - 0.5) continue;
    const T = S_TRACKS.find((U) => Math.abs(lx - U.x) < 2.6);
    if (T && T.docked) continue;
    const X = S_ISL.reduce((b, I) => (Math.abs(I.X - lx) < Math.abs(b - lx) ? I.X : b), S_ISL[0].X);
    f.pos.x = OX + X + Math.sign(lx - X) * (S_HW - 0.6); f.pos.y = SF2;
  }
}
updateStation(0, 0, null, null);
endStage();

// ---------------------------------------------------------------------
//  休憩できる所(カフェ2軒・待合室2つ)
// ---------------------------------------------------------------------
for (const h of [
  { name: 'STATION CAFE 東', zx: S_EC.x1 - 6, zz: 46, nx: -1, nz: 0, zy: 0, sign: { x: S_EC.x1 - 0.7, y: 2.9, z: 46, ry: -Math.PI / 2 } },
  { name: 'STATION CAFE 西', zx: S_WC.x0 + 6, zz: 46, nx: 1, nz: 0, zy: 0, sign: { x: S_WC.x0 + 0.7, y: 2.9, z: 46, ry: Math.PI / 2 } },
  ...S_WAIT_K.map((k) => ({ name: `待合室 ${S_LINES[2 * k][0]}・${S_LINES[2 * k + 1][0]}番線`, zx: S_ISL[k].X - 1.5, zz: 0, nx: 1, nz: 0, zy: SF2, sign: { x: S_ISL[k].X + 2.1, y: SF2 + 2.6, z: 2.4, ry: Math.PI / 2 } })),
]) {
  const hh = { ...h, park: true, station: true, closed: 0, assigned: true, x: h.zx + OX, z: h.zz, zx: h.zx + OX, sign: { ...h.sign, x: h.sign.x + OX } };
  HOTELS.push(hh);
  scene.add = function (...o) { STAGE_ROOTS.station.add(...o); return this; }; buildHotelVisual(hh, OX); delete scene.add;
}

// ---------------------------------------------------------------------
//  CPUの道案内
// ---------------------------------------------------------------------
const S_SPECIAL = {};
{
  const N = (x, z, y = 0) => addNode(x + OX, z, y);
  const chain = (arr) => { for (let i = 1; i < arr.length; i++) link(arr[i - 1], arr[i]); };
  const tops = {};
  for (const d of [-1, 1]) {
    const zl = d * 27, line = [];
    const gE = N(S_PX1 - 1.5, zl), gEo = N(S_EC.x0 + 4, zl), gW = N(S_PX0 + 1.5, zl), gWo = N(S_WC.x1 - 4, zl);
    line.push(gW, gE);
    for (const { X } of S_ISL) {
      const bot = N(X - 3.8, zl), bot2 = N(X - 3.8, d * 32.6), top = N(X - 3.8, d * 59.5, SF2);
      link(bot, bot2); link(bot2, top); line.push(bot); (tops[X] = tops[X] || {})[d] = top;
    }
    const mc = N(11.5, zl); line.push(mc);
    line.sort((a, b) => a.x - b.x); chain(line);
    link(gE, gEo); link(gW, gWo);
    S_SPECIAL['gE' + d] = gEo; S_SPECIAL['gW' + d] = gWo; S_SPECIAL['mc' + d] = mc;
  }
  { const mid = N(11.5, 0); link(S_SPECIAL['mc-1'], mid); link(mid, S_SPECIAL.mc1); }
  const platNodes = [], deck = [];
  for (const { X } of S_ISL) {
    const w = [-64, -45, -24, 0, 24, 45, 64].map((z) => N(X + 3.8, z, SF2)); chain(w);
    const tN = N(X - 3.8, -62, SF2), tS = N(X - 3.8, 62, SF2);
    link(tops[X][-1], tN); link(tN, w[0]); link(tops[X][1], tS); link(tS, w[6]);
    const dk = N(X, 78, SF2); link(w[6], dk); deck.push(dk); platNodes.push(w[3], w[1], w[5]);
  }
  deck.sort((a, b) => a.x - b.x); chain(deck);
  for (const s of [1, -1]) {
    const cx = s > 0 ? S_EC.x0 + 5 : S_WC.x1 - 5;
    const c = [-60, -27, 0, 27, 60, 79].map((z) => N(cx, z)); chain(c);
    link(c[1], S_SPECIAL[(s > 0 ? 'gE' : 'gW') + '-1']); link(c[3], S_SPECIAL[(s > 0 ? 'gE' : 'gW') + '1']);
    const ex = s > 0 ? S_EC.x1 + 6 : S_WC.x0 - 7;
    const d1 = N(ex, -27), d2 = N(ex, 27), dc1 = N(cx + s * 12, -27), dc2 = N(cx + s * 12, 27);
    link(c[1], dc1); link(dc1, d1); link(c[3], dc2); link(dc2, d2);
    const o = s > 0 ? [N(160, -44), N(163, 0), N(198, -44), N(198, -2), N(172, 44)] : [N(-130, -50), N(-128, 0), N(-166, -20), N(-166, 20), N(-130, 50)];
    link(d1, o[0]); link(d1, o[1]); link(d2, o[1]); link(d2, o[4]); link(o[0], o[2]); link(o[2], o[3]); link(o[3], s > 0 ? o[1] : o[4]); if (s > 0) link(o[1], o[4]);
    S_SPECIAL['out' + s] = o[1]; S_SPECIAL['conc' + s] = c[2]; S_SPECIAL['sh' + s] = c[5];
  }
  const sh = [-70, -25, 15, 50, 90].map((x) => N(x, 79)); chain(sh); link(S_SPECIAL['sh-1'], sh[0]); link(S_SPECIAL.sh1, sh[4]);
  // 駅ビル LUMIRE EST(1階の吹き抜けの階段 → 2階 → 3階)、南口デッキの東の南改札
  const e1 = [N(127.8, -9), N(136, 0), N(136, -30), N(136, 40)]; link(S_SPECIAL.conc1, e1[1]); link(e1[1], e1[0]); link(e1[1], e1[2]); link(e1[1], e1[3]);
  const sAt = N(127.8, 21, SF2); link(e1[0], sAt);
  const w2 = [-64, -40, -9, 21, 45, 64, 78].map((z) => N(121.5, z, SF2)), x2 = [-64, -40, -9, 21, 45, 64, 78].map((z) => N(136.5, z, SF2));
  chain(w2); chain(x2); const b2a = N(129, -9, SF2); link(w2[2], b2a); link(b2a, x2[2]); link(w2[3], sAt); link(sAt, x2[3]);
  const gIn = N(110, 78, SF2), gOut = N(100, 78, SF2); link(w2[6], gIn); link(gIn, gOut); link(gOut, deck[0].x > deck[deck.length - 1].x ? deck[0] : deck[deck.length - 1]);
  const sBt = N(127.8, -38.5, SF3); link(b2a, sBt);
  const w3 = [-64, -39, 0, 33, 64, 78].map((z) => N(121.5, z, SF3)), x3 = [-64, -39, 0, 33, 64, 78].map((z) => N(136.5, z, SF3));
  chain(w3); chain(x3); link(w3[1], sBt); link(sBt, x3[1]); const b3b = N(129, 33, SF3); link(w3[3], b3b); link(b3b, x3[3]);
  S_SPECIAL.platform = platNodes; S_SPECIAL.lum = [w2[1], x2[4], w3[4], x3[1]]; S_SPECIAL.deck = deck;
}

// ---------------------------------------------------------------------
//  アイテムの出る所
// ---------------------------------------------------------------------
function stationRoadPoint() {
  for (let k = 0; k < 60; k++) {
    const r = Math.random();
    let x, z, y;
    if (r < 0.34) { const { X } = S_ISL[(Math.random() * 8) | 0]; x = rand(X - S_HW + 0.8, X + S_HW - 0.8); z = rand(-66, 66); y = SF2; }
    else if (r < 0.52) { x = rand(S_PX0, S_PX1); z = Math.random() < 0.5 ? rand(-38, -22) : rand(22, 38); y = 0; }
    else if (r < 0.64) { x = Math.random() < 0.5 ? rand(S_EC.x0 + 1, S_EC.x1 - 1) : rand(S_WC.x0 + 1, S_WC.x1 - 1); z = rand(-68, 84); y = 0; }
    else if (r < 0.8) { x = rand(S_EC.x0 + 2, S_EC.x1 - 1); z = rand(-68, 84); y = [SF2, SF3][(Math.random() * 2) | 0]; }
    else if (r < 0.88) { x = rand(S_PX0, S_PX1); z = rand(71, 85); y = Math.random() < 0.5 ? SF2 : 0; }
    else { x = Math.random() < 0.5 ? rand(155, 201) : rand(-174, -112); z = Math.random() < 0.5 ? rand(-50, 50) : rand(-62, 62); y = 0; }
    const lx = x; x += OX;
    if ([...S_HOLES, S_ATR].some((h) => inRect(lx, z, h, 0.6) && !(y > 1 && [...S_BR2, ...S_BR3].some((b) => inRect(lx, z, b)))) || S_SHAFTS.some((h) => inRect(lx, z, h, 0.8))) continue;
    const s = surfaceAt(x, z, y + 0.3);
    if (Math.abs(s - y) > 0.3) continue;
    if (volsIn(x - 1, x + 1, z - 1, z + 1).some((v) => inRect(x, z, v, 0.7) && !['ceil', 'sw', 'train', 'twall', 'elev', 'edoor', 'edge'].includes(v.tag) && topAt(v, x, z) > s + 0.3 && v.y0 < s + 1.8)) continue;
    return { x, z, y: s };
  }
  return { x: OX + 11.5, z: -27, y: 0 };
}
