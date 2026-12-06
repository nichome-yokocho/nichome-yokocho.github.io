
// =====================================================================
//  新宿駅ステージ(街ステージとは別の場所 OX に作り、試合ごとにどちらかを選ぶ)
//  北 = -Z。線路は南北。ホームは島式4本(1〜8番線、東から西へ)。どのホームも独立した島
//  1階:北と南の通路・真ん中の中央通路(改札内)、東西のコンコース(改札外)、南口ホール、駅ビル「LUMIRE EST」1〜3階と屋上の展望台
//  2階:ホーム4本(真ん中に階段・エスカレーター・エレベーター・ベンチ・自販機)
//  地下:ロッカーの裏とトイレの奥から入れる秘密の地下通路(西のコンコース・改札内・東のコンコースをつなぐ)
//  西は小田急線のりかえ口(入れない。ガラスの向こうに廊下)、東口は噴水の広場とバス・タクシー乗り場
// =====================================================================
const OX = 2400;
const SCEIL = 8.0, SF2 = 9.4, SF3 = 18.8, SROOF = SF2 + 10, TOPY = SF3 + 8.6, SUG = -4;
const S_ISL = [0, 1, 2, 3].map((k) => ({ k, X: 91 - 25 * k }));
const S_HW = 7.5, S_TO = 10; // ホームの半分の幅、ホームの中心から線路の中心まで
const S_PX0 = 3.5, S_PX1 = 103.5, S_PZ = 70, S_LANE = 33;
const S_EC = { x0: 106.5, x1: 152 }, S_WC = { x0: -25, x1: 0.5 };
// 東口の駅ビル「LUMIRE EST」(1階は東のコンコース。2・3階はお店。真ん中に吹き抜けと渡り廊下。屋上は展望台)
const S_EB = { x0: 106.5, x1: 152, z0: -70, z1: 86 };
const S_ATR = { x0: 125, x1: 133, z0: -50, z1: 66 };
const S_BR2 = [{ x0: 125, x1: 133, z0: -12, z1: -6 }, { x0: 125, x1: 133, z0: 18, z1: 24 }];
const S_BR3 = [{ x0: 125, x1: 133, z0: -42, z1: -36 }, { x0: 125, x1: 133, z0: 30, z1: 36 }];
const S_TOWER = { x0: 136, x1: 153, z0: -71, z1: 40 };
const S_PLZ = { x0: 153, x1: 203, z0: -52, z1: 52 };
const S_WAIT_K = [1, 2];
const S_LINES = [
  ['1', '山手線', '渋谷・品川方面', '#80c241'], ['2', '山手線', '池袋・上野方面', '#80c241'], ['3', '中央線快速', '東京方面', '#f15a22'], ['4', '中央線快速', '高尾方面', '#f15a22'],
  ['5', '中央・総武線', '千葉方面', '#ffd400'], ['6', '中央・総武線', '三鷹方面', '#ffd400'], ['7', '埼京線', '大宮・川越方面', '#00ac9a'], ['8', '湘南新宿ライン', '宇都宮・小田原方面', '#f68b1e'],
];
const S_GATES = [['中央東改札', 'Central East Gate'], ['東改札', 'East Gate'], ['中央西改札', 'Central West Gate'], ['西改札', 'West Gate']];
// 地下通路(床は SUG)。入口は西のロッカーの裏・改札内のトイレの奥(掃除用具入れ)・東のロッカーの裏
const S_TUN = { x0: -8, x1: 117, z0: -71, z1: -66 };
const S_UG_ST = [
  { x0: -7, x1: -3, zb: -66, zt: -58, y0: SUG, y1: 0 },
  { x0: 57, x1: 60, zb: -66, zt: -58, y0: SUG, y1: 0 },
  { x0: 112, x1: 116, zb: -66, zt: -58, y0: SUG, y1: 0 },
];
// のりかえ口の奥の通路(入れない):奥行 L、突き当たり手前に地下へ下りるエスカレーターの穴
const S_XFER = [[130, 146, -69.8, 1, 0, 26], [-24, -11, -69.8, 1, 1, 24], [109.5, 123.5, 85.8, -1, 3, 22]].map(([x0, x1, z, face, k, L]) => {
  const d = -face, zf = z + d * L, xm = (x0 + x1) / 2 + 1.5;
  return { x0, x1, z, face, k, L, well: { x0: xm, x1: xm + 3.4, z0: Math.min(zf - d * 10, zf - d * 2), z1: Math.max(zf - d * 10, zf - d * 2) } };
});
const S_WTOI = { x0: -25, x1: -13, z0: -65, z1: -45 }; // 改札外のトイレ(西のコンコース)
const S_ITOI = { x0: 45, x1: 61, z0: -57, z1: -40 }; // 改札内のトイレ(北の通路)
// 階段・上りエスカレーター・床の穴(y0→y1 へ上る。zb が下、zt が上)。ホームの階段は通路からホームの真ん中に向かって上る
const S_STAIRS = [], S_HOLES = [], S_ESC = [], S_MRAIL = [];
for (const { X } of S_ISL) for (const d of [-1, 1]) {
  const zb = d * 26, zt = d * 10;
  S_STAIRS.push({ x0: X - 2.8, x1: X + 0.8, zb, zt, y0: 0, y1: SF2 });
  S_MRAIL.push({ x0: X + 0.8, x1: X + 1.0, zb, zt, y0: 0, y1: SF2 });
  S_ESC.push({ x0: X + 1.0, x1: X + 2.8, zb, zt, y0: 0, y1: SF2 });
  S_HOLES.push({ x0: X - 3.0, x1: X + 3.0, z0: d < 0 ? -16.6 : 10, z1: d < 0 ? -10 : 16.6, y: SF2, open: d < 0 ? 'z1' : 'z0' });
}
// 駅ビルの階段(1→2階、2→3階、3階→屋上の展望台)
S_STAIRS.push({ x0: 126, x1: 129.6, zb: -6, zt: 18, y0: 0, y1: SF2 }, { x0: 126, x1: 129.6, zb: -12, zt: -36, y0: SF2, y1: SF3 }, { x0: 119, x1: 122.6, zb: 40, zt: 62, y0: SF3, y1: TOPY });
S_MRAIL.push({ x0: 129.6, x1: 129.8, zb: -6, zt: 18, y0: 0, y1: SF2 }, { x0: 129.6, x1: 129.8, zb: -12, zt: -36, y0: SF2, y1: SF3 });
S_ESC.push({ x0: 129.8, x1: 132, zb: -6, zt: 18, y0: 0, y1: SF2 }, { x0: 129.8, x1: 132, zb: -12, zt: -36, y0: SF2, y1: SF3 });
const S_ROOF_HOLE = { x0: 118.8, x1: 122.8, z0: 55, z1: 62, y: TOPY, open: 'z1' };
const S_SHAFTS = S_ISL.map(({ X }) => ({ x0: X - 1.3, x1: X + 1.3, z0: -1.3, z1: 1.3, X }));
const rampTop = (S, z) => S.y0 + (S.y1 - S.y0) * clamp((z - S.zb) / (S.zt - S.zb), 0, 1);
const S_RADAR = { solid: [], floor2: [], stairs: [], under: [] };
const S_ELEVS = [], S_ESC_MESHES = [];
const sAbs = (r) => ({ ...r, x0: r.x0 + OX, x1: r.x1 + OX });
const onStationPlatform = (p) => (p.y || 0) > SF2 - 0.6 && (p.y || 0) < SF2 + 3 && S_ISL.some(({ X }) => inRect(p.x - OX, p.z, { x0: X - S_HW, x1: X + S_HW, z0: -S_PZ, z1: S_PZ }));
// 地下の床(この範囲だけ地面が SUG まで下がる)
for (const r of [S_TUN, ...S_UG_ST.map((S) => ({ x0: S.x0, x1: S.x1, z0: Math.min(S.zb, S.zt), z1: Math.max(S.zb, S.zt) }))]) UNDER.push({ x0: r.x0 + OX, x1: r.x1 + OX, z0: r.z0, z1: r.z1, y: SUG });
S_RADAR.under.push(sAbs(S_TUN));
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
// 線路(東から順に1〜8番線)。停車中は車内を通り抜けられる(反対側のドアは、隣の線路にも電車が止まっている時だけ開く)
const S_TRACKS = [];
S_ISL.forEach(({ X, k }) => {
  S_TRACKS.push({ x: X + S_TO, no: 2 * k, plat: -1, X, k });
  S_TRACKS.push({ x: X - S_TO, no: 2 * k + 1, plat: 1, X, k });
});
for (const T of S_TRACKS) T.nb = S_TRACKS.find((U) => U !== T && Math.abs(U.x - (T.x - T.plat * 5)) < 0.1) || null;
const S_CAR = { len: 20, n: 5, hw: 1.8, top: SF2 + 4.2, doors: [-5, 5] };
// 発車する電車に乗っていると、となりのホームへ運ばれる(行き先のホーム)
function stationRideTo(T) {
  const k = T.k, kk = T.plat < 0 ? (k > 0 ? k - 1 : k + 1) : (k < S_ISL.length - 1 ? k + 1 : k - 1);
  return S_ISL[kk];
}

beginStage('station', OX);
{
  const V = (x0, x1, z0, z1, top, y0 = 0, tag = 'bldg') => addVol(x0 + OX, x1 + OX, z0, z1, typeof top === 'function' ? (x, z) => top(x - OX, z) : top, y0, tag);
  const IN = 'sIn', OUT = 'sOut', GLOW = 'sGlow';
  const bx = (key, x0, x1, y0, y1, z0, z1, col) => box(key, x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, col);
  const solid = (r, y0, y1, col, tag = 'bldg', key = IN, radar = true) => { V(r.x0, r.x1, r.z0, r.z1, y1, y0, tag); bx(key, r.x0, r.x1, y0, y1, r.z0, r.z1, col); if (radar && y0 < 1 && y0 > -1) S_RADAR.solid.push(sAbs(r)); };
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
    [['快速', '23:41', '高尾', '4'], ['各停', '23:46', '三鷹', '6'], ['各停', '23:52', '千葉', '5'], ['普通', '00:05', '大宮', '7']].forEach((r, i) => {
      const y = 44 + i * 32; g.font = `800 22px ${FONT}`; g.fillStyle = i % 2 ? '#ff9a2a' : '#5dff6a'; g.fillText(r[0], 10, y);
      g.fillStyle = '#ffb02a'; g.fillText(r[1], 90, y); g.fillText(r[2], 200, y); g.fillStyle = '#5dff6a'; g.fillText(r[3], 450, y);
    });
  });
  const GATE_T = canvasTex(512, 96 * 4, (g) => {
    S_GATES.forEach(([jp, en], k) => {
      const y = k * 96; g.fillStyle = '#2f9e4a'; g.fillRect(0, y, 512, 96); g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.textAlign = 'left';
      fitText(g, '新宿駅', 16, y + 34, 150, 34, FONT, '900'); g.font = `700 16px ${FONT}`; g.fillText('Shinjuku Station', 18, y + 70);
      g.textAlign = 'right'; fitText(g, jp, 496, y + 36, 300, 40, FONT, '900'); g.font = `700 18px ${FONT}`; g.fillText(en, 496, y + 74);
    });
  });
  const gateUV = (k) => [0, 1 - (k + 1) / 4, 1, 1 - k / 4];
  const OTHER = [['東京メトロ 丸ノ内線', 'のりかえ口  Marunouchi Line', '#e60012'], ['京王線', 'のりかえ口  Keio Line', '#c8006e'], ['小田急線', 'のりかえ口  Odakyu Line', '#1e5bc6'], ['都営大江戸線', 'のりかえ口  Oedo Line', '#b6007a']];
  const OTHER_T = canvasTex(512, 96 * 4, (g) => {
    OTHER.forEach(([a, b, col], k) => {
      const y = k * 96; g.fillStyle = '#20242c'; g.fillRect(0, y, 512, 96); g.fillStyle = col; g.beginPath(); g.arc(48, y + 48, 30, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.textAlign = 'left'; fitText(g, a, 92, y + 36, 400, 38, FONT, '900'); g.font = `700 18px ${FONT}`; g.fillText(b, 94, y + 74);
    });
  });
  const otherUV = (k) => [0, 1 - (k + 1) / 4, 1, 1 - k / 4];
  // 架空のブランド(もじり)の看板
  const BRANDS = [['LUMIRE EST', '#ffffff', '#20306a', 'ルミレ エスト'], ['BIG CAMERA', '#ffffff', '#d81e2a', 'ビッグカメラ'], ['YODOBASHO CAMERA', '#ffffff', '#1a1a1a', 'ヨドバショカメラ'], ['UNIKURO', '#ffffff', '#c8102e', 'ユニクロー'], ['ISETEN', '#1a1a1a', '#f4f0e8', '伊勢天'], ['0I0I', '#e8102e', '#ffffff', 'マルイイ'],
    ['DON QUIHOTE', '#ffe600', '#1a1a1a', 'ドン・キホーデ'], ['KINOKUNIKA', '#ffffff', '#1e4a8a', '紀伊国家書店'], ['TAKASHIMAYO', '#ffffff', '#3a2a5a', '高島弥'], ['ABC-MERT', '#ffffff', '#e8432a', 'エービーシーマート'], ['ASAHA SUPER DRAI', '#1a1a1a', '#d8dce4', 'アサハ スーパードライ'], ['KIRAN LAGER', '#ffd23a', '#1a1a1a', 'キラン ラガー']];
  const BRAND_T = canvasTex(512, 128 * BRANDS.length, (g) => {
    BRANDS.forEach(([t, fg, bg, jp], k) => {
      const y = k * 128; g.fillStyle = bg; g.fillRect(0, y, 512, 128); g.strokeStyle = fg; g.lineWidth = 4; g.strokeRect(8, y + 8, 496, 112);
      g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; fitText(g, t, 256, y + 54, 470, 64, FONT, '900'); g.font = `700 20px ${FONT}`; g.fillText(jp, 256, y + 102);
    });
  });
  const brandUV = (k) => [0, 1 - (k + 1) / BRANDS.length + 0.002, 1, 1 - k / BRANDS.length - 0.002];
  const STOP_T = canvasTex(256, 176, (g) => {
    for (let k = 0; k < 2; k++) { const x = k * 128; g.fillStyle = '#ffffff'; g.fillRect(x + 4, 4, 120, 168); g.strokeStyle = '#1a1a1a'; g.lineWidth = 3; g.strokeRect(x + 4, 4, 120, 168);
      if (k === 0) { g.strokeStyle = '#e8102e'; g.lineWidth = 9; g.beginPath(); g.arc(x + 64, 52, 32, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.moveTo(x + 42, 30); g.lineTo(x + 86, 74); g.stroke(); g.fillStyle = '#1a1a1a'; g.textAlign = 'center'; g.font = `900 19px ${FONT}`; g.fillText('係員以外', x + 64, 116); g.fillText('立入禁止', x + 64, 144); }
      else { g.fillStyle = '#ffe600'; g.fillRect(x + 10, 10, 108, 156); g.fillStyle = '#1a1a1a'; g.textAlign = 'center'; g.font = `900 17px ${FONT}`; ['この先は', '線路です', '危険ですので', '入らないで', 'ください'].forEach((l, i) => g.fillText(l, x + 64, 40 + i * 28)); } }
  });
  const stopUV = (k) => [(k % 2) / 2, 0, (k % 2 + 1) / 2, 1];
  const LINE_T = canvasTex(512, 96 * 8, (g) => {
    S_LINES.forEach(([no, name, dest, col], k) => {
      const y = k * 96; g.fillStyle = '#18181c'; g.fillRect(0, y, 512, 96); g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.textAlign = 'center';
      g.font = `900 48px ${FONT}`; g.fillText(no, 50, y + 48); g.fillStyle = col; g.fillRect(100, y + 24, 46, 46);
      g.textAlign = 'left'; g.fillStyle = '#fff'; fitText(g, name, 158, y + 32, 340, 32, FONT, '900'); g.fillStyle = '#ddd'; fitText(g, dest, 158, y + 70, 340, 22, FONT, '700');
    });
  });
  const lineUV = (t) => [0, 1 - (t + 1) / 8, 1, 1 - t / 8];
  const YEL_T = canvasTex(512, 96 * 4, (g) => {
    S_ISL.forEach(({ k }) => {
      const y = k * 96, a = S_LINES[2 * k], b = S_LINES[2 * k + 1];
      g.fillStyle = '#f5d22a'; g.fillRect(0, y, 512, 92); g.fillStyle = '#1a1a1a'; g.textBaseline = 'middle'; g.textAlign = 'left';
      fitText(g, `↑ ${a[0]}・${b[0]}番線`, 16, y + 34, 480, 40, FONT, '900'); fitText(g, a[1] === b[1] ? `${a[1]}  ${a[2]}` : `${a[1]} / ${b[1]}`, 18, y + 72, 480, 22, FONT, '700');
    });
  });
  const yelUV = (k) => [0, 1 - (k + 1) / 4, 1, 1 - k / 4];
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
  const SIGN_T = canvasTex(512, 96 * 12, (g) => {
    [['STATION CAFE', '#6b3f22', 'ひと休み'], ['待合室', '#20406a', 'Waiting Room'], ['コインロッカー', '#2a6ad8', 'Coin Lockers'], ['エレベーター', '#2a6ad8', 'Elevator'],
      ['i  インフォメーション', '#20242c', 'Information Center'], ['カステラ', '#c8902a', '焼きたて 1本 980円'], ['唐揚げ', '#d84a1a', '揚げたて 5個 500円'], ['NewWeeks', '#2f9e4a', '駅の売店  Kiosk'],
      ['トイレ', '#2a4a8a', 'Toilet  🚹 🚺'], ['きっぷうりば', '#2f9e4a', 'Tickets'], ['展望台', '#c8102e', 'Observation Deck  ↑'], ['関係者以外立入禁止', '#3a3a3a', 'Staff Only']].forEach(([a, bg, b], k) => {
      const y = k * 96; g.fillStyle = bg; g.fillRect(0, y, 512, 92); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
      fitText(g, a, 256, y + 38, 470, 44, FONT, '900'); g.font = `700 20px ${FONT}`; g.fillText(b, 256, y + 76);
    });
  });
  const signUV = (k) => [0, 1 - (k + 1) / 12, 1, 1 - k / 12];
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

  const FARE_T = canvasTex(1024, 256, (g) => {
    g.fillStyle = '#f8f8f4'; g.fillRect(0, 0, 1024, 256); g.fillStyle = '#2f9e4a'; g.fillRect(0, 0, 1024, 40);
    g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.font = `900 26px ${FONT}`; g.fillText('きっぷうりば  運賃表  Fares', 18, 21);
    g.strokeStyle = '#80c241'; g.lineWidth = 10; g.beginPath(); g.ellipse(330, 150, 250, 80, 0, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = '#f15a22'; g.lineWidth = 8; g.beginPath(); g.moveTo(40, 150); g.lineTo(980, 150); g.stroke();
    g.strokeStyle = '#ffd400'; g.lineWidth = 6; g.beginPath(); g.moveTo(40, 160); g.lineTo(980, 160); g.stroke();
    [['新宿', 330, 150, '★'], ['代々木', 360, 230, 150], ['渋谷', 160, 205, 170], ['池袋', 230, 78, 170], ['上野', 510, 90, 210], ['品川', 430, 226, 210], ['四ツ谷', 680, 150, 180], ['東京', 830, 150, 210], ['三鷹', 80, 150, 230], ['千葉', 950, 160, 660]].forEach(([n, x, y, f]) => {
      g.fillStyle = '#fff'; g.strokeStyle = '#333'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, 9, 0, Math.PI * 2); g.fill(); g.stroke();
      g.fillStyle = '#222'; g.font = `800 17px ${FONT}`; g.textAlign = 'center'; g.fillText(n, x, y - 22); g.fillStyle = '#c8102e'; g.font = `900 18px ${FONT}`; g.fillText(String(f), x, y + 24);
    });
  });
  const ODA_T = canvasTex(1024, 256, (g) => {
    g.fillStyle = '#1e5bc6'; g.fillRect(0, 0, 1024, 256); g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.textAlign = 'center';
    fitText(g, '小田急線  のりば', 512, 92, 900, 104, FONT, '900'); g.font = `800 34px ${FONT}`; g.fillText('Odakyu Line  →  小田原・箱根・江ノ島方面', 512, 196);
  });

  // ---------------- 地面・外 ----------------
  const UG_OPEN = [...S_UG_ST.map((S) => R(S.x0, S.x1, Math.min(S.zb, S.zt), Math.max(S.zb, S.zt))), ...S_XFER.map((c) => c.well)];
  for (const r of subRects(R(-440, 460, -320, 380), UG_OPEN)) floorQuad('sGround', r.x0, r.z0, r.x1, r.z1, -0.01, null, 0x3a3a40);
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
  // まわりのビル(入れない)。西は小田急線の駅ビル
  for (const r of [R(203, 243, -72, 130), R(153, 203, -110, -52), R(153, 203, 52, 130), R(-30, 153, 87, 140)]) { V(r.x0, r.x1, r.z0, r.z1, 120, 0, 'bldg'); S_RADAR.solid.push(sAbs(r)); }
  for (let z = -70; z < 130; z += 17) addBuildingBox(spick(FACADES.slice(0, 6)), 203, 221, z, z + 15, srnd(14, 26));
  for (let x = 153; x < 202; x += 12.5) { addBuildingBox(spick(FACADES.slice(0, 6)), x, x + 12, -66, -53, srnd(16, 30)); addBuildingBox(spick(FACADES.slice(0, 6)), x, x + 12, 53, 66, srnd(16, 30)); }
  for (let x = -26; x < 150; x += 16) if (x + 15 < -2 || x > 126) addBuildingBox(spick(FACADES.slice(0, 6)), x, x + 15, 88, 104, srnd(18, 34));
  addBuildingBox(FACADES[4], -96, -27, -72, 87, 44, SCEIL);
  addBuildingBox(FACADES[0], -150, -98, -50, 40, 64);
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
  // 南へも線路が続く(南口ホールはなくして高架の下に)
  V(S_WC.x1, S_EC.x0, 72, 86, SCEIL, 0, 'bldg'); S_RADAR.solid.push(sAbs(R(S_WC.x1, S_EC.x0, 72, 86)));
  for (const [a, b] of [[S_WC.x1, S_PX0], [S_PX1, S_EC.x0]]) bx(IN, a, b, 0, SCEIL, 72, 86, WALL);
  // ---------------- 高架橋(駅の外は柱と桁の上に線路。下は道路が通る) ----------------
  {
    const DK = 8.05, CON = 0xa8a49c, CON2 = 0x8a867e;
    for (const [z0, z1] of [[-460, -72], [86, 460]]) {
      bx(OUT, S_PX0, S_PX1, DK - 0.55, DK, z0, z1, CON); // 床版
      for (let x = S_PX0 + 6; x < S_PX1 - 3; x += 12.5) bx(OUT, x - 0.6, x + 0.6, DK - 1.6, DK - 0.55, z0, z1, CON2); // 縦の桁
      for (const [a, b] of [[S_PX0, S_PX0 + 0.35], [S_PX1 - 0.35, S_PX1]]) { bx(OUT, a, b, DK, DK + 1.6, z0, z1, 0xc8c4bc); bx(OUT, a - 0.05, b + 0.05, DK + 1.6, DK + 1.75, z0, z1, 0x8a8e96); }
      for (let z = z0 + 12; z < z1 - 4; z += 24) { // 橋脚と横の梁
        bx(OUT, S_PX0 + 0.5, S_PX1 - 0.5, DK - 2.8, DK - 1.6, z - 1.2, z + 1.2, CON2);
        for (const x of [S_PX0 + 3, 28.5, 53.5, 78.5, S_PX1 - 3]) bx(OUT, x - 1.1, x + 1.1, 0, DK - 2.8, z - 1.1, z + 1.1, CON);
      }
    }
    // 道床(バラスト)・枕木・レール。駅の中も外も全部の電車が走る所に敷く
    for (const T of S_TRACKS) {
      bx(OUT, T.x - 2.4, T.x + 2.4, 7.98, DK + 0.02, -72, 86, 0x6a665e);
      bx(OUT, T.x - 1.7, T.x + 1.7, DK, DK + 0.13, -460, 460, 0x5a544c);
      floorQuad('sTie', T.x - 1.35, -460, T.x + 1.35, 460, DK + 0.15, [0, -460 / 0.9, 1, 460 / 0.9]);
      for (const o of [-0.75, 0.75]) bx(OUT, T.x + o - 0.06, T.x + o + 0.06, DK + 0.15, DK + 0.32, -460, 460, 0xb8b8c0);
      bx(OUT, T.x - 0.02, T.x + 0.02, SF2 + 4.55, SF2 + 4.6, -460, 460, 0x3a3a40); // 架線
    }
    // 架線柱(門型)
    for (let z = -450; z <= 450; z += 30) { if (Math.abs(z) < 74) continue; for (const x of [S_PX0 + 0.6, S_PX1 - 0.6]) bx(OUT, x - 0.2, x + 0.2, DK, SF2 + 5.6, z - 0.2, z + 0.2, 0x7a7e86); bx(OUT, S_PX0 + 0.4, S_PX1 - 0.4, SF2 + 5.2, SF2 + 5.6, z - 0.15, z + 0.15, 0x7a7e86); }
    // 高架のまわりの新宿の街:道路(高架の下をくぐる)とビルの並び、看板
    const roadsN = [-130, -230, -330, -430], roadsS = [160, 260, 360];
    for (const z of [...roadsN, ...roadsS]) {
      floorQuad('sGround', -70, z - 7, 185, z + 7, 0.005, null, 0x2a2a30);
      for (let x = -66; x < 182; x += 6) mark(x, z - 0.1, x + 3, z + 0.1);
      for (const s2 of [-1, 1]) { addSidewalk(-70, 185, s2 < 0 ? z - 10 : z + 7, s2 < 0 ? z - 7 : z + 10, false); }
      for (let k = 0; k < 8; k++) { mark(-2 + k * 0.9, z - 6.5, -1.55 + k * 0.9, z + 6.5); mark(106.5 + k * 0.9, z - 6.5, 106.95 + k * 0.9, z + 6.5); }
    }
    const city = (xs, zFrom, zTo, roads) => {
      const zs = [zFrom, ...roads.filter((r) => r > Math.min(zFrom, zTo) && r < Math.max(zFrom, zTo)).sort((a, b) => a - b), zTo].sort((a, b) => a - b);
      for (let i = 0; i + 1 < zs.length; i++) {
        let a = zs[i] + (roads.includes(zs[i]) ? 10.5 : 0); const b = zs[i + 1] - (roads.includes(zs[i + 1]) ? 10.5 : 0);
        while (b - a > 6) { const w = Math.min(b - a, 9 + srand() * 9); for (const [x0, x1] of xs) addBuildingBox(spick(FACADES.slice(0, 6)), x0, x1, a, a + w - 0.6, srnd(12, 48)); a += w; }
      }
    };
    city([[-34, -4], [-64, -36]], -104, -450, roadsN); city([[108, 128], [130, 150], [152, 176]], -112, -450, roadsN);
    city([[-34, -4], [-64, -36]], 145, 450, roadsS); city([[108, 128], [130, 150], [152, 176]], 145, 450, roadsS);
    // 高架に向いた大きな看板
    for (let z = -120; z > -440; z -= 23) { if (roadsN.some((r) => Math.abs(r - z) < 12)) continue; quad('sAd', -3.9, 15, z, 1, 0, 5, 10, adUV((Math.abs(z) * 3 | 0) % 8)); quad('sAd', 107.9, 14, z - 8, -1, 0, 5, 10, adUV((Math.abs(z) | 0) % 8)); }
    for (let z = 170; z < 440; z += 23) { if (roadsS.some((r) => Math.abs(r - z) < 12)) continue; quad('sAd', -3.9, 15, z, 1, 0, 5, 10, adUV((z * 3 | 0) % 8)); quad('sAd', 107.9, 14, z + 8, -1, 0, 5, 10, adUV((z | 0) % 8)); }
  }

  // ---------------- 1階:構造と壁 ----------------
  const wellsN = S_ISL.map(({ X }) => R(X - 3.0, X + 3.0, -20, -10)), wellsS = S_ISL.map(({ X }) => R(X - 3.0, X + 3.0, 10, 20));
  const MX0 = S_PX0 + 5, MX1 = S_PX1 - 5;
  const UGIN = R(57, 60, -66, -57);
  for (const r of subRects(R(S_PX0, S_PX1, -72, -40), [S_ITOI, UGIN])) solid(r, 0, SCEIL, WALL);
  solid(R(S_PX0, S_PX1, 40, 72), 0, SCEIL, WALL);
  for (const r of subRects(R(MX0, MX1, -20, -4), wellsN)) solid(r, 0, SCEIL, WALL);
  for (const r of subRects(R(MX0, MX1, 4, 20), wellsS)) solid(r, 0, SCEIL, WALL);
  for (const x of [S_PX1, S_PX0 - 3]) for (const [a, b] of [[-72, -40], [-20, 20], [40, 72]]) solid(R(x, x + 3, a, b), 0, SCEIL, WALL);
  // 外壁(のりかえ口の所だけ、ガラスの奥の通路が見えるように下を開ける)
  const XO = S_XFER.map((c) => R(c.x0, c.x1, c.z - 2, c.z + 2));
  const wallCut = (r, y1) => { for (const q of subRects(r, XO)) solid(q, 0, y1, WALL); for (const c of S_XFER) { const q = R(Math.max(r.x0, c.x0), Math.min(r.x1, c.x1), r.z0, r.z1); if (q.x1 > q.x0 && Math.abs(c.z - (r.z0 + r.z1) / 2) < 2) solid(q, 5.2, y1, WALL); } };
  wallCut(R(S_EC.x0, S_EC.x1 + 1, -71, -70), TOPY); wallCut(R(S_WC.x0 - 1, S_WC.x1, -71, -70), SCEIL);
  solid(R(S_WC.x0 - 1, S_EC.x0, 86, 87), 0, SCEIL, WALL); wallCut(R(S_EC.x0, S_EC.x1 + 1, 86, 87), TOPY);
  // 東口(駅ビルの1階):ガラスの壁と2つの出口
  { const x = S_EC.x1; for (const [a, b] of [[-70, -33], [-21, 21], [33, 86]]) {
    V(x, x + 1, a, b, SCEIL, 0, 'bldg'); S_RADAR.solid.push(sAbs(R(x, x + 1, a, b)));
    bx(OUT, x, x + 1, 0, 0.6, a, b, 0x5a5e66); bx(GLOW, x + 0.1, x + 0.9, 0.6, 6.0, a, b, 0x9cc6dc); bx(OUT, x, x + 1, 6.0, SCEIL, a, b, 0x3a3e48);
    for (let z = a + 2.5; z < b - 0.5; z += 2.5) bx(OUT, x + 0.9, x + 1.1, 0.6, 6.0, z - 0.07, z + 0.07, 0x4a4e58);
  } }
  // 西:小田急線のりかえ口(入れない)。ガラスの向こうに小田急の改札と、小田急線のホームへ続く廊下
  const XW = S_WC.x0 - 1;
  for (const [a, b] of [[-70, -14], [14, 86]]) solid(R(XW, XW + 1, a, b), 0, SCEIL, WALL);
  V(XW, XW + 1, -14, 14, SCEIL, 0, 'glass'); S_RADAR.solid.push(sAbs(R(XW, XW + 1, -14, 14)));
  bx('sGlass', XW + 0.4, XW + 0.6, 0.6, 5.4, -14, 14, 0xa8d8ee); bx(OUT, XW, XW + 1, 0, 0.6, -14, 14, 0x5a5e66); bx(IN, XW, XW + 1, 5.4, SCEIL, -14, 14, 0x20242c);
  for (let z = -14; z <= 14.01; z += 3.5) bx(OUT, XW + 0.35, XW + 0.65, 0.6, 5.4, z - 0.07, z + 0.07, 0x4a4e58);
  {
    const c0 = -78, c1 = XW;
    floorQuad('sFloor', c0, -12, c1, 12, 0.03, [c0 / 4, -3, c1 / 4, 3]);
    floorQuad('sCeil', c0, -12, c1, 12, SCEIL - 0.6, [c0 / 5, -2.4, c1 / 5, 2.4]);
    floorQuad('sPlat', c0, -0.6, c1 - 4, 0.6, 0.05, null, 0x2a6ad8);
    for (const [z, nz] of [[-12, 1], [12, -1]]) { bx(IN, c0, c1, 0, SCEIL, nz > 0 ? z - 0.5 : z, nz > 0 ? z : z + 0.5, WALL); quad('sWallP', (c0 + c1) / 2, SCEIL / 2, z + nz * 0.012, 0, nz, c1 - c0, SCEIL, [c0 / 6, 0, c1 / 6, 1]); }
    bx(IN, c0 - 0.5, c0, 0, SCEIL, -12, 12, 0x1e5bc6); quad('sOda', c0 + 0.02, 4.2, 0, 1, 0, 20, 5, null);
    for (let z = -10.9; z <= 11; z += 1.8) { bx(IN, XW - 3.4, XW - 0.7, 0, 1.0, z - 0.18, z + 0.18, 0xb8bcc4); bx(GLOW, XW - 3.3, XW - 0.8, 1.0, 1.1, z - 0.2, z + 0.2, 0x3a8ad8); }
    bx(IN, XW - 3.5, XW - 0.6, 5.4, SCEIL - 0.6, -12, 12, 0x1e5bc6);
    for (let x = c0 + 4; x < XW - 4; x += 6) bx(GLOW, x - 0.3, x + 0.3, SCEIL - 0.68, SCEIL - 0.62, -10.5, 10.5, 0xfffaf0);
    for (const x of [-42, -62]) { bx(IN, x - 0.05, x + 0.05, 5.6, SCEIL - 0.6, -0.05, 0.05, 0x3a3e48); for (const s of [1, -1]) quad('sLed', x + s * 0.06, 5.0, 0, s, 0, 4.4, 1.4, null); }
    for (let x = c0 + 6; x < XW - 8; x += 6) { quad('sAd', x, 3.4, -11.98, 0, 1, 1.6, 3.2, adUV(((x * 7) & 7))); quad('sAd', x + 3, 3.4, 11.98, 0, -1, 1.6, 3.2, adUV(((x * 5) & 7))); }
  }
  quad('sOther', XW + 1.02, 6.7, 0, 1, 0, 14, 2.6, otherUV(2));
  { const x0 = S_WC.x0 - 1, x1 = S_WC.x1; bx(OUT, x0, x1, SCEIL, SF2, -71, 86, 0x8a8e96); for (let z = -66; z < 86; z += 12) bx(OUT, x0 + 3, x0 + 6, SF2, SF2 + 1.2, z, z + 4, 0xa8acb4); }
  // 東口の駅ビル LUMIRE EST:2・3階の外壁(東はガラス張り)。屋上の北東にはビルが続き、残りは展望台
  V(S_EC.x1, S_EC.x1 + 1, -70, 86, TOPY, SCEIL, 'glass'); bx('sGlass', S_EC.x1, S_EC.x1 + 1, SCEIL, TOPY, -70, 86, 0x9cc6dc);
  for (let z = -70; z <= 86; z += 6) bx(OUT, S_EC.x1 - 0.05, S_EC.x1 + 1.05, SCEIL, TOPY, z - 0.15, z + 0.15, 0x3a3e48);
  for (const y of [SF2 - 0.6, SF3 - 0.6]) bx(OUT, S_EC.x1 - 0.05, S_EC.x1 + 1.05, y, y + 1.4, -70, 86, 0x3a3e48);
  solid(R(S_EC.x0, S_EC.x0 + 1, -70, 86), SCEIL, TOPY, WALL, 'bldg', IN, false);
  V(S_TOWER.x0, S_TOWER.x1, S_TOWER.z0, S_TOWER.z1, 72, TOPY, 'bldg');
  addBuildingBox(FACADES[1], S_TOWER.x0, S_TOWER.x1, S_TOWER.z0, S_TOWER.z1, 72, TOPY);
  quad('sMall', S_TOWER.x1 + 0.1, 54, -15.5, 1, 0, 40, 10, mallUV(0));
  quad('sMall', S_EC.x1 + 1.1, 7.0, 0, 1, 0, 14, 3.5, mallUV(0));
  quad('sExit', S_EC.x1 + 1.08, SCEIL + 0.8, 46, 1, 0, 12, 1.9, exitUV(0)); quad('sExit', S_EC.x1 + 1.08, SCEIL + 0.8, -46, 1, 0, 12, 1.9, exitUV(0));
  for (const F of FACADES) if (F.geos.length) { scene.add(new THREE.Mesh(mergeGeometries(F.geos, false), F.mat)); F.geos = []; }
  // 天井と2階・3階の床(穴以外)。地下通路の天井
  const holes = [...S_HOLES, ...S_SHAFTS];
  for (const r of subRects(R(S_WC.x0 - 1, S_EC.x1 + 1, -72, 86), [...holes, S_ATR])) V(r.x0, r.x1, r.z0, r.z1, SF2, SCEIL, 'ceil');
  for (const b of S_BR2) V(b.x0, b.x1, b.z0, b.z1, SF2, SCEIL, 'ceil');
  for (const r of [...subRects(R(S_EC.x0 + 1, S_EC.x1, -70, 86), [S_ATR]), ...S_BR3]) V(r.x0, r.x1, r.z0, r.z1, SF3, SF2 + 8, 'ceil');
  for (const r of subRects(R(S_EC.x0 - 1, S_EC.x1 + 1, -71, 87), [S_ROOF_HOLE])) V(r.x0, r.x1, r.z0, r.z1, TOPY, SF3 + 8, 'ceil');
  V(S_PX0, S_PX1, -72, 86, SROOF + 0.4, SROOF, 'ceil');
  V(S_TUN.x0, S_TUN.x1, S_TUN.z0, S_TUN.z1, 0, -0.3, 'ceil');
  // 1階の床・天井(通れる所だけ)
  const floors1 = [R(S_PX0, S_PX1, -40, -20), R(S_PX0, S_PX1, 20, 40), R(S_PX0, S_PX1, -4, 4), R(S_PX0, MX0, -20, -4), R(S_PX0, MX0, 4, 20), R(MX1, S_PX1, -20, -4), R(MX1, S_PX1, 4, 20),
    R(S_PX1, S_EC.x0, -40, -20), R(S_PX1, S_EC.x0, 20, 40), R(S_WC.x1, S_PX0, -40, -20), R(S_WC.x1, S_PX0, 20, 40),
    R(S_EC.x0, S_EC.x1, -70, 86), R(S_WC.x0, S_WC.x1, -70, 86), ...wellsN, ...wellsS, S_ITOI, R(57, 60, -58, -57)];
  const ceilQ = (f, y, hs) => { for (const r of subRects(f, hs)) floorQuad('sCeil', r.x0, r.z0, r.x1, r.z1, y, [r.x0 / 5, r.z0 / 5, r.x1 / 5, r.z1 / 5]); };
  for (const f of floors1) { for (const r of subRects(f, UG_OPEN)) floorQuad('sFloor', r.x0, r.z0, r.x1, r.z1, 0.03, [r.x0 / 4, r.z0 / 4, r.x1 / 4, r.z1 / 4]); ceilQ(f, SCEIL - 0.02, [...holes, S_ATR]); }
  {
    const E = R(S_EC.x0 + 1, S_EC.x1, -70, 86), f2 = [...subRects(E, [S_ATR]), ...S_BR2], f3 = [...subRects(E, [S_ATR]), ...S_BR3];
    for (const r of f2) { floorQuad('sFloor', r.x0, r.z0, r.x1, r.z1, SF2 + 0.012, [r.x0 / 4, r.z0 / 4, r.x1 / 4, r.z1 / 4]); ceilQ(r, SF2 + 8 - 0.02, []); }
    for (const r of f3) { floorQuad('sFloor', r.x0, r.z0, r.x1, r.z1, SF3 + 0.012, [r.x0 / 4, r.z0 / 4, r.x1 / 4, r.z1 / 4]); }
    for (const b of S_BR2) bx(OUT, b.x0, b.x1, SCEIL + 0.4, SF2 - 0.01, b.z0, b.z1, 0xd8d8dc);
    for (const b of S_BR3) bx(OUT, b.x0, b.x1, SF2 + 8.4, SF3 - 0.01, b.z0, b.z1, 0xd8d8dc);
    ceilQ(R(S_EC.x0 + 1, S_EC.x1, -70, 86), SF3 + 8 - 0.02, [S_ATR, S_ROOF_HOLE]);
    bx(GLOW, S_ATR.x0, S_ATR.x1, SF3 + 8.2, SF3 + 8.25, S_ATR.z0, S_ATR.z1, 0xdfeef8);
    for (let z = S_ATR.z0; z <= S_ATR.z1; z += 6) bx(OUT, S_ATR.x0, S_ATR.x1, SF3 + 7.6, SF3 + 8.2, z - 0.1, z + 0.1, 0x8a8e96);
    S_RADAR.floor2.push(sAbs(R(S_EC.x0 + 1, S_ATR.x0, -70, 86)), sAbs(R(S_ATR.x1, S_EC.x1, -70, 86)), ...S_BR2.map(sAbs));
    for (const y of [SF2 + 8, SF3 + 8]) for (const xs of [[110, 122], [136, 148]]) for (const x of xs) bx(GLOW, x - 0.3, x + 0.3, y - 0.08, y - 0.02, -68, 84, 0xfffaf0);
  }
  for (const f of floors1) if (f.x1 - f.x0 > 8) for (let x = f.x0 + 5; x < f.x1; x += 10) for (const r of subRects(R(x - 0.3, x + 0.3, f.z0 + 1, f.z1 - 1), [...holes, S_ATR])) bx(GLOW, r.x0, r.x1, SCEIL - 0.08, SCEIL - 0.02, r.z0, r.z1, 0xfffaf0);
  for (const z of [-S_LANE, S_LANE]) { floorQuad('sLane', S_WC.x0, z - 0.8, S_EC.x1, z + 0.8, 0.04, [0, 0, (S_EC.x1 - S_WC.x0) / 3.2, 1]); floorQuad('sTact', S_WC.x0, z + Math.sign(z) * 4.0, S_EC.x1, z + Math.sign(z) * 4.5, 0.045, [0, 0, (S_EC.x1 - S_WC.x0) / 0.5, 1]); }
  for (const x of [S_EC.x0 + 3, S_WC.x1 - 3]) floorQuad('sTact', x - 0.25, -54, x + 0.25, 84, 0.045, [0, 0, 1, 276]);
  floorQuad('sTact', S_PX0, -0.25, S_PX1, 0.25, 0.045, [0, 0, (S_PX1 - S_PX0) / 0.5, 1]);

  // ---------------- 改札 ----------------
  function gm(x0, z) {
    V(x0, x0 + 3, z - 0.18, z + 0.18, 1.1, 0, 'gate');
    bx(IN, x0, x0 + 3, 0, 1.0, z - 0.18, z + 0.18, 0xb8bcc4); bx(GLOW, x0 + 0.1, x0 + 2.9, 1.0, 1.1, z - 0.2, z + 0.2, 0x2fb85a);
    bx(GLOW, x0 + 2.95, x0 + 3.05, 0.75, 0.95, z - 0.12, z + 0.12, 0x3ad0ff); bx(GLOW, x0 - 0.05, x0 + 0.05, 0.75, 0.95, z - 0.12, z + 0.12, 0x3aff7a);
  }
  const gateLine = (x0, z0, z1, k, face) => {
    const zl = (z0 + z1) / 2 < 0 ? -S_LANE : S_LANE;
    for (let z = zl + 0.9; z < z1 - 0.3; z += 1.8) gm(x0, z); for (let z = zl - 0.9; z > z0 + 0.3; z -= 1.8) gm(x0, z);
    solid(R(x0 - 0.1, x0 + 3.1, z0, z1), 5.4, SCEIL, 0x2f9e4a, 'bldg', IN, false);
    for (const s of [1, -1]) quad('sGate', x0 + 1.5 + s * 1.62, 6.7, (z0 + z1) / 2, s, 0, 11, 2.1, gateUV(k));
    for (const dz of [-6, 0, 6]) quad('sLed', face > 0 ? x0 + 3.2 : x0 - 0.2, 4.7, (z0 + z1) / 2 + dz, face, 0, 4.4, 1.4, null);
  };
  gateLine(S_PX1, -40, -20, 0, 1); gateLine(S_PX1, 20, 40, 1, 1); gateLine(S_PX0 - 3, -40, -20, 2, -1); gateLine(S_PX0 - 3, 20, 40, 3, -1);
  // ほかの路線ののりかえ口(入れない。ガラスの向こうに改札)
  const other = (x0, x1, z, face, k) => {
    V(x0, x1, z - 0.15, z + 0.15, SCEIL, 0, 'glass'); bx('sGlass', x0, x1, 0, 5.2, z - 0.1, z + 0.1, 0xa8d8ee);
    bx(IN, x0, x1, 5.2, SCEIL, z - 0.3, z + 0.3, 0x20242c); quad('sOther', (x0 + x1) / 2, 6.1, z + face * 0.32, 0, face, Math.min(12, x1 - x0 - 1), 2.2, otherUV(k));
    for (let x = x0 + 1.2; x < x1 - 1; x += 1.8) { bx(IN, x - 0.18, x + 0.18, 0, 1.0, Math.min(z - face * 3.4, z - face * 0.4), Math.max(z - face * 3.4, z - face * 0.4), 0xb8bcc4); bx(GLOW, x - 0.2, x + 0.2, 1.0, 1.1, Math.min(z - face * 3.3, z - face * 0.5), Math.max(z - face * 3.3, z - face * 0.5), 0x3a8ad8); }
  };
  other(130, 146, -69.8, 1, 0); other(S_WC.x0 + 1, -11, -69.8, 1, 1); other(S_EC.x0 + 3, S_EC.x0 + 17, 85.8, -1, 3);
  // のりかえ口の奥:ガラスの向こうに通路が続き、突き当たりで地下のホームへ下りるエスカレーターと階段(入れない)
  for (const c of S_XFER) {
    const { x0, x1, z, face, k, L } = c, d = -face, zf = z + d * L, za = Math.min(z, zf), zb = Math.max(z, zf), CH = 4.6, col = OTHER[k][2];
    for (const r of subRects(R(x0, x1, za, zb), [c.well])) floorQuad('sFloor', r.x0, r.z0, r.x1, r.z1, 0.03, [r.x0 / 4, r.z0 / 4, r.x1 / 4, r.z1 / 4]);
    floorQuad('sPlat', (x0 + x1) / 2 - 0.3, za + 0.5, (x0 + x1) / 2 + 0.3, zb - 0.5, 0.045, null, parseInt(col.slice(1), 16));
    for (const [a, b] of [[x0 - 0.5, x0], [x1, x1 + 0.5]]) bx(IN, a, b, 0, SCEIL, za, zb, 0xe8e6e2);
    bx(IN, x0 - 0.5, x1 + 0.5, CH, SCEIL, za, zb, 0xd8d8dc); bx(IN, x0 - 0.5, x1 + 0.5, 0, SCEIL, face > 0 ? zf - 0.5 : zf, face > 0 ? zf : zf + 0.5, 0xe8e6e2);
    for (let q = za + 3; q < zb - 1; q += 4) bx(GLOW, (x0 + x1) / 2 - 2.6, (x0 + x1) / 2 + 2.6, CH - 0.06, CH - 0.02, q - 0.15, q + 0.15, 0xfffaf0);
    for (let q = za + 5; q < zb - 6; q += 5) { quad('sAd', x0 + 0.02, 2.4, q, 1, 0, 1.4, 2.8, adUV((q | 0) % 8)); quad('sAd', x1 - 0.02, 2.4, q + 2.5, -1, 0, 1.4, 2.8, adUV(((q | 0) + 3) % 8)); }
    bx(IN, x0, x1, 0, 0.35, zf - d * 0.3 - 0.15, zf - d * 0.3 + 0.15, 0xb8bcc4);
    quad('sOther', (x0 + x1) / 2, CH - 0.75, zf - d * 0.52, 0, face, Math.min(10, x1 - x0 - 2), 1.6, otherUV(k)); bx(GLOW, x0 + 0.5, x1 - 0.5, CH - 1.7, CH - 1.62, zf - d * 0.55, zf - d * 0.5, parseInt(col.slice(1), 16));
    // 下りエスカレーターと階段(地下へ)
    const w = c.well, dn = (zz) => -3.6 * Math.max(0, Math.min(1, (d > 0 ? zz - w.z0 : w.z1 - zz) / (w.z1 - w.z0)));
    const n = 14; for (let q = 0; q < n; q++) { const z0 = d > 0 ? w.z0 + q * (w.z1 - w.z0) / n : w.z1 - (q + 1) * (w.z1 - w.z0) / n, z1q = z0 + (w.z1 - w.z0) / n, yy = dn((z0 + z1q) / 2); bx(IN, w.x0, w.x1, yy - 0.3, yy, z0, z1q, q % 2 ? 0x8a8e96 : 0x9aa0a8); }
    for (const x of [w.x0 - 0.12, w.x1, (w.x0 + w.x1) / 2 - 0.06]) bx(IN, x, x + 0.12, -4, 1.0, w.z0, w.z1, 0x3a3e48);
    bx(IN, w.x0 - 0.3, w.x1 + 0.3, -4, 0, d > 0 ? w.z1 : w.z0 - 0.3, d > 0 ? w.z1 + 0.3 : w.z0, 0x2a2e36); bx(GLOW, w.x0, w.x1, -1.8, -1.4, d > 0 ? w.z1 - 0.02 : w.z0, d > 0 ? w.z1 : w.z0 + 0.02, parseInt(col.slice(1), 16));
    for (const x of [w.x0 - 0.4, w.x1 + 0.3]) bx(IN, x, x + 0.1, -4, 0, w.z0, w.z1, 0x5a5e66);
  }

  // ---------------- 構内の飾り ----------------
  const shopQ = (x, y, z, nx, nz, w, i) => quad('sShop', x, y, z, nx, nz, w, w * 0.75, shopUV(i));
  const ad = (x, y, z, nx, nz) => quad('sAd', x, y, z, nx, nz, 1.6, 3.2, adUV((srand() * 8) | 0));
  const faceDeco = (z, nz, x0, x1, skip) => {
    for (let x = x0 + 4; x < x1 - 3; x += 7) {
      if (skip(x)) continue;
      if (srand() < 0.55) shopQ(x, 3.0, z + nz * 0.02, 0, nz, 6.4, (srand() * 8) | 0);
      else { ad(x - 1.8, 3.4, z + nz * 0.02, 0, nz); ad(x, 3.4, z + nz * 0.02, 0, nz); ad(x + 1.8, 3.4, z + nz * 0.02, 0, nz); }
      quad('sLed', x, 6.6, z + nz * 0.03, 0, nz, 3.4, 1.1, null);
    }
  };
  const inWell = (x) => S_ISL.some(({ X }) => x > X - 6.5 && x < X + 6.5);
  const lockAt = (x) => S_ISL.some(({ X, k }) => k > 0 && x > X + 6 && x < X + 18);
  faceDeco(-20, -1, MX0, MX1, (x) => inWell(x) || lockAt(x)); faceDeco(20, 1, MX0, MX1, (x) => inWell(x) || lockAt(x));
  faceDeco(-4, 1, MX0, MX1, inWell); faceDeco(4, -1, MX0, MX1, inWell);
  faceDeco(-40, 1, S_PX0, S_PX1, (x) => x > S_ITOI.x0 - 4 && x < S_ITOI.x1 + 4); faceDeco(40, -1, S_PX0, S_PX1, () => false);
  // 壁:縦のラインが入ったパネル(お店や広告はこの上に貼る)
  const wallP = (x0, x1, z, nz) => { if (x1 - x0 > 0.3) quad('sWallP', (x0 + x1) / 2, SCEIL / 2, z + nz * 0.012, 0, nz, x1 - x0, SCEIL, [x0 / 6, 0, x1 / 6, 1]); };
  const wallPx = (z0, z1, x, nx) => { if (z1 - z0 > 0.3) quad('sWallP', x + nx * 0.012, SCEIL / 2, (z0 + z1) / 2, nx, 0, z1 - z0, SCEIL, [z0 / 6, 0, z1 / 6, 1]); };
  const xCut = (x0, x1, cuts) => subRects(R(x0, x1, -1, 1), cuts.map((c) => R(c.x0, c.x1, -2, 2)));
  for (const [z, nz] of [[-20, -1], [20, 1], [-4, 1], [4, -1]]) for (const r of xCut(MX0, MX1, (Math.abs(z) > 10 ? wellsN : []))) wallP(r.x0, r.x1, z, nz);
  for (const r of xCut(S_PX0, S_PX1, [R(51, 54, 0, 0)])) wallP(r.x0, r.x1, -40, 1);
  wallP(S_PX0, S_PX1, 40, -1);
  for (const { X } of S_ISL) for (const [za, zb] of [[-20, -10], [10, 20]]) { wallPx(za, zb, X - 3.0, 1); wallPx(za, zb, X + 3.0, -1); }
  for (const [za, zb] of [[-20, -4], [4, 20]]) { wallPx(za, zb, MX0, -1); wallPx(za, zb, MX1, 1); }
  wallP(S_WC.x0, S_WC.x1, 86, -1); wallPx(72, 86, S_WC.x1, -1); wallPx(72, 86, S_EC.x0, 1); for (const [a, b, z, nz] of [[S_EC.x0, S_EC.x1, -70, 1], [S_WC.x0, S_WC.x1, -70, 1], [S_EC.x0, S_EC.x1, 86, -1]]) for (const q of subRects(R(a, b, z - 0.5, z + 0.5), XO)) wallP(q.x0, q.x1, z, nz);
  for (const [a, b] of [[-70, -14], [14, 86]]) wallPx(a, b, S_WC.x0, 1);
  for (const [x, nx] of [[S_PX1 + 3, 1], [S_PX0 - 3, -1]]) for (const [a, b] of [[-70, -40], [-20, 20], [40, 72]]) wallPx(a, b, x, nx);
  for (const [x, nx] of [[S_PX1, -1], [S_PX0, 1]]) for (const [a, b] of [[-72, -40], [-20, 20], [40, 72]]) wallPx(a, b, x, nx);
  // 電光掲示板(通路の天井から何枚もつるす)
  const ledCluster = (x, z0, z1) => {
    bx(IN, x - 0.3, x + 0.3, 6.9, SCEIL, z0, z1, 0x3a3e48);
    for (let z = z0 + 1.6; z < z1 - 1.0; z += 3.2) for (const [y, s] of [[5.4, 1], [5.4, -1], [6.4, 1], [6.4, -1]]) quad('sLed', x + s * 0.32, y, z, s, 0, 3.0, 0.95, null);
    bx(IN, x - 0.3, x + 0.3, 4.85, 4.95, z0, z1, 0x3a3e48); bx(IN, x - 0.31, x + 0.31, 4.95, 6.9, z0 - 0.05, z0 + 0.05, 0x3a3e48); bx(IN, x - 0.31, x + 0.31, 4.95, 6.9, z1 - 0.05, z1 + 0.05, 0x3a3e48);
  };
  for (const { X, k } of S_ISL) if (k < 3) { ledCluster(X - 12.5, -38.5, -21.5); ledCluster(X - 12.5, 21.5, 38.5); }
  ledCluster(S_EC.x0 + 8, -40, -14); ledCluster(S_WC.x1 - 8, 14, 40);
  for (const x of [30, 78]) { bx(IN, x - 0.03, x + 0.03, 6.0, SCEIL, -0.03, 0.03, 0x3a3e48); for (const s of [1, -1]) quad('sLed', x + s * 0.04, 5.4, 0, s, 0, 3.6, 1.2, null); }
  const locker = (x0, x1, z, face) => {
    const r = face > 0 ? R(x0, x1, z, z + 0.8) : R(x0, x1, z - 0.8, z); solid(r, 0, 2.4, 0xdadde2, 'locker');
    for (let x = x0 + 0.5; x < x1; x += 1) quad('sLock', x, 1.2, face > 0 ? z + 0.81 : z - 0.81, 0, face, 1.0, 2.3, null);
    quad('sSign', (x0 + x1) / 2, 3.0, face > 0 ? z + 0.02 : z - 0.02, 0, face, 3.4, 0.64, signUV(2));
  };
  for (const { X, k } of S_ISL) if (k > 0) { locker(X + 8, X + 15, -20, -1); locker(X + 8, X + 15, 20, 1); }
  // ロッカーの裏(秘密の地下通路の入口)。西は改札の外、東は駅ビルの1階
  const secretLockers = (lx0, lx1, wx0, wx1, ex0, ex1, sx0, sx1, gx) => {
    solid(R(lx0, lx1, -56, -55.2), 0, 2.4, 0xdadde2, 'locker');
    for (let x = lx0 + 0.5; x < lx1; x += 1) quad('sLock', x, 1.2, -55.19, 0, 1, 1.0, 2.3, null);
    quad('sSign', (lx0 + lx1) / 2, 3.0, -55.18, 0, 1, 3.4, 0.64, signUV(2));
    solid(R(lx0, lx1, -56, -55.2), 2.4, SCEIL, WALL, 'bldg', IN, false);
    solid(R(wx0, wx1, -70, -55.2), 0, SCEIL, WALL);
    for (const r of [R(ex0, sx0, -70, -58), R(sx1, ex1, -70, -58), R(sx0, sx1, -70, -66)]) if (r.x1 - r.x0 > 0.05) solid(r, 0, SCEIL, WALL);
    bx(GLOW, gx - 0.3, gx + 0.3, 2.6, 2.75, -55.6, -55.4, 0x2fb85a);
  };
  secretLockers(-8, -1.2, -8.8, -8, -8, 0.5, -7, -3, -0.35);
  secretLockers(108.2, 121, 121, 121.8, 106.5, 121, 112, 116, 107.35);
  const PILL = [];
  for (const { X, k } of S_ISL) if (k < 3) for (const z of [-29, 29]) PILL.push([X - 8, z]);
  PILL.push([118, -45], [118, 60], [-4, -45], [-4, 62]);
  PILL.forEach(([x, z], i) => {
    V(x - 0.85, x + 0.85, z - 0.85, z + 0.85, SCEIL, 0, 'pillar'); S_RADAR.solid.push(sAbs(R(x - 0.85, x + 0.85, z - 0.85, z + 0.85)));
    cyl(GLOW, 1.0, 1.0, SCEIL, x, SCEIL / 2, z, 0xf4f4f2, 16); cyl(OUT, 1.08, 1.08, 0.25, x, 0.12, z, 0x8a8e96, 16); cyl(OUT, 1.2, 1.2, 0.6, x, SCEIL - 0.3, z, 0xb8bcc4, 16);
    const k = x > S_EC.x0 || x < S_WC.x1 ? 2 : z > 60 ? 1 : 0;
    for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { quad('sPsign', x + nx * 1.02, 4.4, z + nz * 1.02, nx, nz, 1.5, 0.9, psUV(k)); quad('sAd', x + nx * 1.02, 2.2, z + nz * 1.02, nx, nz, 1.1, 2.2, adUV((i * 3 + nx + nz * 2 + 8) % 8)); }
  });
  // 階段の上り口の案内(何番線か)
  for (const { X, k } of S_ISL) for (const d of [-1, 1]) {
    const z = d * 29.5; bx(IN, X - 0.03, X + 0.03, 5.8, SCEIL, z - 0.03, z + 0.03, 0x8a8e96); for (const s of [1, -1]) quad('sLed', X, 5.2, z + s * 0.04, 0, s, 3.6, 1.2, null);
    const z2 = d * 28; bx(IN, X - 0.03, X + 0.03, 4.5, 5.0, z2 - 0.03, z2 + 0.03, 0x8a8e96);
    for (const s of [1, -1]) quad('sYel', X, 4.1, z2 + s * 0.04, 0, s, 5.0, 0.95, yelUV(k));
  }
  const kiosk = (x, z, rot) => {
    const r = rot ? R(x - 1.4, x + 1.4, z - 2.2, z + 2.2) : R(x - 2.2, x + 2.2, z - 1.4, z + 1.4);
    solid(r, 0, 1.3, 0xe8e2d8, 'kiosk'); bx(OUT, r.x0 - 0.2, r.x1 + 0.2, 2.6, 2.8, r.z0 - 0.2, r.z1 + 0.2, 0x2f9e4a);
    for (const [cx, cz] of [[r.x0, r.z0], [r.x1, r.z0], [r.x0, r.z1], [r.x1, r.z1]]) bx(OUT, cx - 0.06, cx + 0.06, 1.3, 2.6, cz - 0.06, cz + 0.06, 0x8a8e96);
    for (let k = 0; k < 6; k++) bx(GLOW, r.x0 + 0.3 + k * (r.x1 - r.x0 - 0.6) / 6, r.x0 + 0.3 + (k + 0.8) * (r.x1 - r.x0 - 0.6) / 6, 1.3, 1.7, r.z0 + 0.3, r.z1 - 0.3, spick([0xe8433a, 0xffb347, 0x5ab04a, 0x3a6ad8]));
    for (const s of [1, -1]) { if (rot) quad('sSign', x + s * 1.62, 3.3, z, s, 0, 3.4, 0.64, signUV(7)); else quad('sSign', x, 3.3, z + s * 1.62, 0, s, 3.4, 0.64, signUV(7)); }
  };
  for (const { X, k } of S_ISL) if (k < 3) { kiosk(X - 12.5, -24, false); kiosk(X - 12.5, 24, false); }
  kiosk(126, -55, true); kiosk(126, 64, true); kiosk(-4, 20, true);
  const clockTower = (x, z) => {
    solid(R(x - 0.9, x + 0.9, z - 0.9, z + 0.9), 0, 6.4, 0x6a6e78, 'pillar', OUT);
    bx(OUT, x - 1.3, x + 1.3, 5.6, 7.6, z - 1.3, z + 1.3, 0x2a2e38);
    for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) quad('sClock', x + nx * 1.32, 6.6, z + nz * 1.32, nx, nz, 1.8, 1.8, null);
    for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) quad('sAd', x + nx * 0.92, 2.6, z + nz * 0.92, nx, nz, 1.4, 2.8, adUV((srand() * 8) | 0));
  };
  clockTower(124, -30); clockTower(-4, -20); clockTower(178, -32);
  for (const x of [119, -4]) {
    solid(R(x - 4, x + 4, -6, 6), 0, 1.2, 0x2a2e38, 'counter'); bx(GLOW, x - 4.1, x + 4.1, 1.2, 1.28, -6.1, 6.1, 0xe8f0ff);
    solid(R(x - 0.5, x + 0.5, -6, 6), 1.28, 4.2, 0x20242c, 'counter', IN, false);
    for (const t of [1, -1]) quad('sSign', x + t * 0.52, 3.6, 0, t, 0, 6, 1.1, signUV(4));
  }
  for (const [xw, s, zs] of [[S_EC.x0, 1, [48, 56, 64]], [S_WC.x1, -1, [-48, 48, 56]]]) for (const z of zs) {
    solid(s > 0 ? R(xw, xw + 0.9, z - 2.4, z + 2.4) : R(xw - 0.9, xw, z - 2.4, z + 2.4), 0, 2.2, 0xd8dce2, 'kiosk');
    for (let k = -1.5; k <= 1.5; k++) quad('sKippu', xw + s * 0.92, 1.3, z + k * 1.15, s, 0, 1.05, 1.3, null);
  }
  // きっぷうりば(西のコンコース。券売機と運賃表、みどりの窓口)
  {
    solid(R(S_WC.x0, S_WC.x0 + 0.9, 62, 80), 0, 2.2, 0xd8dce2, 'kiosk');
    for (let z = 62.6; z < 80; z += 1.15) quad('sKippu', S_WC.x0 + 0.92, 1.3, z, 1, 0, 1.05, 1.3, null);
    bx(IN, S_WC.x0, S_WC.x0 + 0.1, 2.2, SCEIL, 61.5, 80.5, 0x2f9e4a);
    quad('sFare', S_WC.x0 + 0.12, 5.3, 71, 1, 0, 16, 4.0, null); quad('sSign', S_WC.x0 + 0.13, 2.75, 71, 1, 0, 4.2, 0.8, signUV(9));
    solid(R(S_WC.x0, S_WC.x0 + 8, 82, 85.4), 0, 1.1, 0x2a6a3a, 'counter'); bx('sGlass', S_WC.x0, S_WC.x0 + 8, 1.1, 2.6, 82.0, 82.1, 0xcfe6f2);
    quad('sSign', S_WC.x0 + 4, 3.4, 85.98, 0, -1, 4.2, 0.8, signUV(9));
  }
  // トイレ(入ると個室に隠れられる)。改札の外は西のコンコース、改札の中は北の通路
  const stall = (r, h = 2.2) => solid(r, 0, h, 0xd8d0c4, 'stall', IN, false);
  const bowl = (x, z) => { solid(R(x - 0.35, x + 0.35, z - 0.45, z + 0.45), 0, 0.45, 0xf4f4f4, 'toilet', OUT, false); bx(OUT, x - 0.35, x + 0.35, 0.45, 1.0, z - 0.45, z - 0.25, 0xf4f4f4); };
  {
    const T = S_WTOI;
    solid(R(T.x0, T.x1, T.z0 - 1, T.z0), 0, SCEIL, WALL); solid(R(T.x0, T.x1, T.z1, T.z1 + 1), 0, SCEIL, WALL);
    solid(R(T.x1 - 1, T.x1, T.z0, -56.5), 0, SCEIL, WALL); solid(R(T.x1 - 1, T.x1, -53.5, T.z1), 0, SCEIL, WALL); solid(R(T.x1 - 1, T.x1, -56.5, -53.5), 2.6, SCEIL, WALL, 'bldg', IN, false);
    floorQuad('sPlat', T.x0, T.z0, T.x1 - 1, T.z1, 0.04, null, 0xbcc8d4);
    for (let z = T.z0 + 0.1; z < T.z1; z += 2.3) stall(R(T.x0, T.x0 + 4.5, z - 0.06, z + 0.06));
    for (let z = T.z0 + 0.1; z < T.z1 - 2; z += 2.3) { stall(R(T.x0 + 4.4, T.x0 + 4.56, z, z + 0.45)); bowl(T.x0 + 0.6, z + 1.15); }
    for (const z of [-62, -59, -50, -47]) { solid(R(T.x1 - 2.0, T.x1 - 1, z - 0.6, z + 0.6), 0, 0.9, 0xe8e8ec, 'counter', OUT, false); bx(GLOW, T.x1 - 1.04, T.x1 - 1.0, 1.3, 2.5, z - 0.55, z + 0.55, 0xcfe6f2); }
    bx(GLOW, T.x0 + 1, T.x1 - 2, SCEIL - 0.1, SCEIL - 0.04, -55.5, -54.5, 0xfffaf0);
    quad('sSign', T.x1 + 0.02, 3.2, -55, 1, 0, 3.4, 0.64, signUV(8));
  }
  {
    const T = S_ITOI;
    solid(R(T.x0, 51, T.z1 - 1, T.z1), 0, SCEIL, WALL); solid(R(54, T.x1, T.z1 - 1, T.z1), 0, SCEIL, WALL); solid(R(51, 54, T.z1 - 1, T.z1), 2.6, SCEIL, WALL, 'bldg', IN, false);
    floorQuad('sPlat', T.x0, T.z0, T.x1, T.z1 - 1, 0.04, null, 0xbcc8d4);
    for (let x = T.x0 + 2.3; x < 57; x += 2.3) stall(R(x - 0.06, x + 0.06, T.z0, -52.5));
    for (let x = T.x0; x < 56; x += 2.3) { stall(R(x, x + 0.45, -52.6, -52.44)); bowl(x + 1.15, T.z0 + 0.6); }
    // いちばん奥は掃除用具入れ。その奥に秘密の扉(地下通路への階段)
    stall(R(56.5, 57.4, -52.6, -52.44), 2.6); stall(R(60.6, T.x1, -52.6, -52.44), 2.6); stall(R(56.44, 56.56, T.z0, -52.5), 2.6);
    quad('sSign', 59, 3.0, -52.42, 0, 1, 2.6, 0.5, signUV(11));
    for (const [x, z, c] of [[59.8, -55.5, 0xd8402a], [57.6, -54.2, 0x3a6ad8]]) { solid(R(x - 0.35, x + 0.35, z - 0.35, z + 0.35), 0, 0.7, c, 'toilet', OUT, false); }
    bx(OUT, 57, 57.1, 0, 2.6, -57.05, -56.95, 0x3a2a1a); bx(OUT, 59.9, 60, 0, 2.6, -57.05, -56.95, 0x3a2a1a); bx(OUT, 57, 60, 2.5, 2.7, -57.05, -56.95, 0x3a2a1a);
    for (const z of [-49, -47, -45]) { solid(R(T.x1 - 0.5, T.x1, z - 0.3, z + 0.3), 0, 1.3, 0xf4f4f4, 'toilet', OUT, false); }
    solid(R(T.x0, T.x0 + 0.8, -50, -43), 0, 0.9, 0xe8e8ec, 'counter', OUT, false); bx(GLOW, T.x0 + 0.02, T.x0 + 0.06, 1.3, 2.5, -50, -43, 0xcfe6f2);
    bx(GLOW, T.x0 + 1, T.x1 - 1, SCEIL - 0.1, SCEIL - 0.04, -48.5, -47.5, 0xfffaf0);
    quad('sSign', 52.5, 3.2, T.z1 + 0.02, 0, 1, 3.4, 0.64, signUV(8));
  }

  // ---------------- 地下通路 ----------------
  {
    const T = S_TUN, yc = -0.3, TW = 0x8a867e;
    floorQuad('sTunF', T.x0, T.z0, T.x1, T.z1, SUG + 0.02, [T.x0 / 3, T.z0 / 3, T.x1 / 3, T.z1 / 3]);
    floorQuad('sTunC', T.x0, T.z0, T.x1, T.z1, yc - 0.01, null);
    const tw = (r) => { bx(IN, r.x0, r.x1, SUG, yc, r.z0, r.z1, TW); V(r.x0, r.x1, r.z0, r.z1, yc, SUG, 'bldg'); };
    tw(R(T.x0, T.x1, T.z0 - 0.6, T.z0));
    for (const r of subRects(R(T.x0, T.x1, T.z1, T.z1 + 0.6), UG_OPEN.map((o) => R(o.x0, o.x1, T.z1 - 1, T.z1 + 1)))) tw(r);
    tw(R(T.x0 - 0.6, T.x0, T.z0, T.z1)); tw(R(T.x1, T.x1 + 0.6, T.z0, T.z1));
    bx(OUT, T.x0, T.x1, SUG, SUG + 0.5, T.z0, T.z0 + 0.04, 0x2a6ad8);
    bx(OUT, T.x0, T.x1, yc - 0.5, yc - 0.26, T.z0 + 0.1, T.z0 + 0.34, 0x5a6a7a); bx(OUT, T.x0, T.x1, yc - 0.45, yc - 0.3, T.z0 + 0.5, T.z0 + 0.65, 0x9a5a3a);
    for (let x = T.x0 + 3; x < T.x1; x += 7) { bx(GLOW, x - 0.9, x + 0.9, yc - 0.1, yc - 0.02, -68.8, -68.2, 0xfff0c0); bx(GLOW, x + 2.4, x + 3.0, SUG + 2.6, SUG + 2.9, T.z0 + 0.02, T.z0 + 0.06, 0x3ad06a); }
    for (let x = T.x0 + 6; x < T.x1; x += 14) floorQuad('sLane', x - 1.6, -68.9, x + 1.6, -68.1, SUG + 0.04, [0, 0, 1, 1]);
    for (const S of S_UG_ST) {
      for (const x of [S.x0 - 0.3, S.x1]) bx(IN, x, x + 0.3, SUG, 0, S.zb, S.zt, TW);
      quad('sSign', (S.x0 + S.x1) / 2, SUG + 2.6, S.zb - 0.02 - 0.2, 0, -1, 2.6, 0.5, signUV(11));
    }
  }

  // ---------------- 階段・エスカレーター ----------------
  const zr = (S) => [Math.min(S.zb, S.zt), Math.max(S.zb, S.zt)];
  // 階段の傾きに合わせた板(手すり・ガラス・側面)。yb・yt は階段の面からの高さ(関数なら z ごと)
  const shear = (key, x0, x1, S, yb, yt, col) => {
    const [z0, z1] = zr(S), g = new THREE.BoxGeometry(x1 - x0, 1, z1 - z0); g.translate((x0 + x1) / 2, 0.5, (z0 + z1) / 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const z = p.getZ(i), r = rampTop(S, z); p.setY(i, p.getY(i) > 0.5 ? r + yt : (typeof yb === 'function' ? yb(z) : r + yb)); }
    g.computeVertexNormals(); bag(key, colorize(g, col));
  };
  const railSide = (x0, x1, S) => {
    const [z0, z1] = zr(S);
    V(x0, x1, z0, z1, (x, z) => rampTop(S, z) + 1.1, S.y0, 'rail');
    shear(IN, x0, x1, S, () => S.y0, 0.15, 0xc8c8ce);
    shear('sGlass', x0 + 0.03, x1 - 0.03, S, 0.15, 1.0, 0xb8e0f0);
    shear(OUT, x0 - 0.02, x1 + 0.02, S, 1.0, 1.08, 0x3a3e48);
  };
  for (const S of S_STAIRS) {
    const [z0, z1] = zr(S), d = Math.sign(S.zt - S.zb), L = z1 - z0, n = Math.round(L / 0.8);
    V(S.x0, S.x1, z0, z1, (x, z) => rampTop(S, z), S.y0, 'stair');
    for (let k = 0; k < n; k++) { const za = S.zb + d * k * L / n, zb2 = za + d * L / n, hh = S.y0 + (S.y1 - S.y0) * (k + 1) / n; bx(IN, S.x0, S.x1, Math.max(S.y0, hh - 1.0), hh, Math.min(za, zb2), Math.max(za, zb2) + 0.01, k % 2 ? 0xb8b4ac : 0xc4c0b8); bx(GLOW, S.x0, S.x1, hh - 0.02, hh + 0.005, d > 0 ? za : zb2 - 0.12, d > 0 ? za + 0.12 : zb2, 0xf0c018); }
    railSide(S.x0 - 0.15, S.x0, S);
    if (!S_MRAIL.some((M) => Math.abs(M.x0 - S.x1) < 0.01 && M.zb === S.zb)) railSide(S.x1, S.x1 + 0.15, S);
  }
  for (const M of S_MRAIL) railSide(M.x0, M.x1, M);
  for (const E of S_ESC) {
    const [z0, z1] = zr(E), d = Math.sign(E.zt - E.zb), H = E.y1 - E.y0, L = z1 - z0;
    const v = V(E.x0, E.x1, z0, z1, (x, z) => rampTop(E, z), E.y0, 'esc'); v.push = d * 2.6;
    const g = new THREE.PlaneGeometry(E.x1 - E.x0, Math.hypot(L, H)); g.rotateX(-Math.PI / 2); g.rotateX(d > 0 ? -Math.atan2(H, L) : Math.atan2(H, L));
    g.translate((E.x0 + E.x1) / 2, E.y0 + H / 2 + 0.02, (E.zb + E.zt) / 2);
    const t = ESC_T.clone(); t.needsUpdate = true; t.repeat.set(1, Math.round(L * 0.6));
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: t })); scene.add(m); S_ESC_MESHES.push([m, d]);
    railSide(E.x1, E.x1 + 0.15, E);
  }
  // 地下への階段(段だけ。まわりは壁)
  for (const S of S_UG_ST) {
    const [z0, z1] = zr(S), d = Math.sign(S.zt - S.zb), L = z1 - z0, n = Math.round(L / 0.6);
    V(S.x0, S.x1, z0, z1, (x, z) => rampTop(S, z), S.y0, 'stair');
    for (let k = 0; k < n; k++) { const za = S.zb + d * k * L / n, zb2 = za + d * L / n, hh = S.y0 + (S.y1 - S.y0) * (k + 1) / n; bx(IN, S.x0, S.x1, Math.max(S.y0, hh - 0.8), hh, Math.min(za, zb2), Math.max(za, zb2) + 0.01, k % 2 ? 0x8a8680 : 0x9a968e); }
    bx(GLOW, S.x0 + 0.2, S.x1 - 0.2, SCEIL - 0.1, SCEIL - 0.04, (z0 + z1) / 2 - 0.3, (z0 + z1) / 2 + 0.3, 0xffe0a0);
  }
  const holeRails = (h) => {
    const y = h.y, rails = [R(h.x0 - 0.15, h.x0, h.z0, h.z1), R(h.x1, h.x1 + 0.15, h.z0, h.z1), h.open === 'z1' ? R(h.x0 - 0.15, h.x1 + 0.15, h.z0 - 0.15, h.z0) : R(h.x0 - 0.15, h.x1 + 0.15, h.z1, h.z1 + 0.15)];
    for (const r of rails) { V(r.x0, r.x1, r.z0, r.z1, y + 1.1, y, 'rail'); bx('sGlass', r.x0, r.x1, y, y + 1.0, r.z0, r.z1, 0xb8e0f0); bx(OUT, r.x0 - 0.02, r.x1 + 0.02, y + 1.0, y + 1.08, r.z0 - 0.02, r.z1 + 0.02, 0x3a3e48); }
  };
  for (const h of [...S_HOLES, S_ROOF_HOLE]) holeRails(h);

  // ---------------- エレベーター(ホームの真ん中。1階は中央通路) ----------------
  for (const sh of S_SHAFTS) {
    const e = { ...sh, y: 0 };
    V(sh.x0 + 0.05, sh.x1 - 0.05, sh.z0 + 0.05, sh.z1 - 0.05, () => e.y, -1, 'elev');
    V(sh.x0, sh.x1, sh.z0 - 0.2, sh.z0, () => (e.y < 0.05 ? 0 : 2.6), 0, 'edoor');
    V(sh.x0, sh.x1, sh.z0 - 0.2, sh.z0, () => (e.y > SF2 - 0.05 ? 0 : SF2 + 1.3), SF2, 'edoor');
    for (const r of [R(sh.x0 - 0.15, sh.x0, sh.z0, sh.z1 + 0.15), R(sh.x1, sh.x1 + 0.15, sh.z0, sh.z1 + 0.15), R(sh.x0, sh.x1, sh.z1, sh.z1 + 0.15)]) {
      V(r.x0, r.x1, r.z0, r.z1, SF2, 0, 'bldg'); bx(OUT, r.x0, r.x1, 0, SF2, r.z0, r.z1, 0x9aa8b8);
      V(r.x0, r.x1, r.z0, r.z1, SF2 + 2.6, SF2, 'rail'); bx(GLOW, r.x0, r.x1, SF2, SF2 + 2.6, r.z0, r.z1, 0xa8d0e4);
    }
    bx(OUT, sh.x0 - 0.15, sh.x1 + 0.15, SCEIL - 0.6, SCEIL, sh.z0 - 0.25, sh.z0 - 0.05, 0x6a6e78);
    bx(OUT, sh.x0 - 0.15, sh.x1 + 0.15, SF2 + 2.6, SF2 + 2.9, sh.z0 - 0.2, sh.z1 + 0.15, 0x6a6e78);
    const cab = new THREE.Group();
    const cb = new THREE.Mesh(new THREE.BoxGeometry(sh.x1 - sh.x0 - 0.1, 0.3, sh.z1 - sh.z0 - 0.1), new THREE.MeshLambertMaterial({ color: 0x8a8e96 })); cb.position.y = -0.15; cab.add(cb);
    for (const sx of [-1, 1]) { const w = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.4, sh.z1 - sh.z0 - 0.1), new THREE.MeshBasicMaterial({ color: 0xcfe6f2, transparent: true, opacity: 0.35, depthWrite: false })); w.position.set(sx * ((sh.x1 - sh.x0) / 2 - 0.08), 1.2, 0); cab.add(w); }
    cab.position.set((sh.x0 + sh.x1) / 2, 0, (sh.z0 + sh.z1) / 2); scene.add(cab); e.mesh = cab;
    const door = new THREE.Mesh(new THREE.BoxGeometry(sh.x1 - sh.x0, 2.5, 0.08), new THREE.MeshLambertMaterial({ color: 0xa8acb4 })); door.position.set((sh.x0 + sh.x1) / 2, 1.25, sh.z0 - 0.1); scene.add(door); e.door1 = door;
    const door2 = door.clone(); door2.position.y = SF2 + 1.25; scene.add(door2); e.door2 = door2;
    quad('sSign', (sh.x0 + sh.x1) / 2, 3.2, sh.z0 - 0.27, 0, -1, 2.6, 0.5, signUV(3)); quad('sSign', (sh.x0 + sh.x1) / 2, SF2 + 3.2, sh.z0 - 0.22, 0, -1, 2.6, 0.5, signUV(3));
    S_ELEVS.push(e);
  }

  // ---------------- 2階:ホーム・線路・屋根 ----------------
  S_ISL.forEach(({ X, k }) => {
    const P = R(X - S_HW, X + S_HW, -S_PZ, S_PZ);
    for (const r of subRects(P, holes)) { bx(OUT, r.x0, r.x1, 7.0, SF2 - 0.02, r.z0, r.z1, 0x8e8c88); floorQuad('sPlat', r.x0, r.z0, r.x1, r.z1, SF2 + 0.01, null, 0x9c9a96); }
    for (const [a, b] of [[P.x0, P.x0 + 0.4], [P.x1 - 0.4, P.x1]]) floorQuad('sPlat', a, P.z0, b, P.z1, SF2 + 0.02, null, 0xf0f0ec);
    for (const [a, b] of [[P.x0 + 1.0, P.x0 + 1.6], [P.x1 - 1.6, P.x1 - 1.0]]) floorQuad('sTact', a, P.z0, b, P.z1, SF2 + 0.025, [0, 0, 1, 280]);
    S_RADAR.floor2.push(sAbs(P));
    // ホームの端:人が通れない金網の柵と「係員以外立入禁止」の札。柵の向こうは線路へ下りる階段
    for (const e of [-1, 1]) {
      const zf = e * S_PZ, zo = zf + e * 0.15, FH = 1.5, MET = 0xc8ccd4;
      V(P.x0, P.x1, Math.min(zf, zf + e * 0.3), Math.max(zf, zf + e * 0.3), SF2 + 2.4, SF2, 'rail');
      bx(OUT, P.x0, P.x1, SF2 + FH - 0.06, SF2 + FH, zo - 0.04, zo + 0.04, MET); bx(OUT, P.x0, P.x1, SF2 + 0.12, SF2 + 0.18, zo - 0.03, zo + 0.03, MET); bx(OUT, P.x0, P.x1, SF2 + 0.75, SF2 + 0.8, zo - 0.03, zo + 0.03, MET);
      for (let x = P.x0 + 0.05; x <= P.x1; x += 1.25) bx(OUT, x - 0.04, x + 0.04, SF2, SF2 + FH, zo - 0.04, zo + 0.04, MET);
      for (let x = P.x0 + 0.2; x < P.x1; x += 0.16) bx(OUT, x - 0.012, x + 0.012, SF2 + 0.18, SF2 + FH - 0.06, zo - 0.012, zo + 0.012, 0xb0b4bc);
      for (const dx of [-4.2, -1.4, 1.4, 4.2]) quad('sStop', X + dx, SF2 + 1.05, zo - e * 0.06, 0, -e, 0.62, 0.86, stopUV((dx > 0 ? 1 : 0) + (k % 2)));
      // 柵の向こう:少し平らな所と、線路の高さへ下りる階段(手すりつき)
      const z1 = zf + e * 1.6; bx(OUT, X - 2.2, X + 2.2, 7.0, SF2, Math.min(zf, z1), Math.max(zf, z1), 0x8e8c88); floorQuad('sPlat', X - 2.2, Math.min(zf, z1), X + 2.2, Math.max(zf, z1), SF2 + 0.01, null, 0x9c9a96);
      const n = 5; for (let q = 0; q < n; q++) { const za = z1 + e * q * 0.5, zb2 = za + e * 0.5, yy = SF2 - (q + 1) * (SF2 - 8.1) / (n + 1); bx(OUT, X - 1.2, X + 1.2, 7.4, yy, Math.min(za, zb2), Math.max(za, zb2), q % 2 ? 0x9a9890 : 0xa8a69e); bx(OUT, X - 1.2, X + 1.2, yy - 0.02, yy + 0.01, Math.min(za, zb2) + (e > 0 ? 0 : 0.42), Math.min(za, zb2) + (e > 0 ? 0.08 : 0.5), 0xe8c83a); }
      for (const sx of [-1.25, 1.25]) { bx(OUT, X + sx - 0.03, X + sx + 0.03, 8.1, SF2 + 1.0, z1 + e * 2.6 - 0.03, z1 + e * 2.6 + 0.03, MET); const L = Math.hypot(2.6, SF2 - 8.1); const g = new THREE.BoxGeometry(0.05, 0.05, L); g.rotateX(e * Math.atan2(SF2 - 8.1, 2.6)); g.translate(X + sx, (SF2 + 8.1) / 2 + 0.95, z1 + e * 1.3); bag(OUT, colorize(g, MET)); }
      for (const dx of [-2.2, 2.2]) bx(OUT, X + dx - 0.03, X + dx + 0.03, SF2, SF2 + 1.1, Math.min(zf, z1), Math.max(zf, z1), 0x8a8e96);
    }
    for (const z of [-62, -46, -22, 22, 46, 62]) solid(R(X - 0.45, X + 0.45, z - 0.45, z + 0.45), SF2, SROOF, 0xe8e8ec, 'pillar', OUT, false);
    // 真ん中:ベンチ(背中合わせ)・自動販売機・エレベーター
    const bench = (z0, z1) => { solid(R(X - 1.0, X + 1.0, z0, z1), SF2, SF2 + 0.5, 0x3a6ad8, 'bench', OUT, false); bx(OUT, X - 0.08, X + 0.08, SF2 + 0.5, SF2 + 1.25, z0, z1, 0x2a4ab8); };
    bench(3, 9); bench(50, 56); bench(-56, -50);
    solid(R(X - 1.1, X + 1.1, -8.5, -5.5), SF2, SF2 + 2.0, 0xe8e8ec, 'vend', OUT, false);
    for (const s of [-1, 1]) for (const z of [-7.75, -6.25]) quad('vend', X + s * 1.12, SF2 + 1.15, z, s, 0, 1.3, 1.6, null);
    // 電光掲示板(屋根からつるす)
    for (const z of [-19.5, 19.5, -38, 38]) {
      bx(OUT, X - 0.04, X + 0.04, SF2 + 5.2, SROOF - 0.6, z - 0.04, z + 0.04, 0x8a8e96);
      bx(IN, X - 2.8, X + 2.8, SF2 + 3.3, SF2 + 5.2, z - 0.12, z + 0.12, 0x1a1a1e);
      for (const s of [1, -1]) quad('sLed', X, SF2 + 4.25, z + s * 0.13, 0, s, 5.4, 1.75, null);
    }
    for (const z of [-58, 58]) { bx(OUT, X - 0.03, X + 0.03, SF2 + 6.6, SROOF - 0.8, z - 0.03, z + 0.03, 0x8a8e96); for (const s of [1, -1]) quad('sName', X + s * 0.04, SF2 + 6.0, z, s, 0, 4.6, 1.44, null); }
    for (const z of [-30, 30, -66, 66]) { bx(OUT, X - 0.03, X + 0.03, SF2 + 7.4, SROOF - 0.8, z - 0.03, z + 0.03, 0x8a8e96); quad('sLine', X + 0.04, SF2 + 6.9, z, 1, 0, 4.2, 0.8, lineUV(2 * k)); quad('sLine', X - 0.04, SF2 + 6.9, z, -1, 0, 4.2, 0.8, lineUV(2 * k + 1)); }
    for (const z of [-22, 22, -46, 46]) for (const s of [1, -1]) quad('sAd', X + s * 0.47, SF2 + 2.4, z, s, 0, 0.85, 1.7, adUV((srand() * 8) | 0));
    // 屋根:まん中が低いV字(バタフライ)の屋根。パネルの間はすき間をあけて空が見える
    { const RW = S_HW + 1.7, A = 0.12, tilt = (key, w, h, d, cx, cy, cz, col, a) => { const g = new THREE.BoxGeometry(w, h, d); g.rotateZ(a); g.translate(cx, cy, cz); bag(key, colorize(g, col)); };
      const yAt = (dx) => SROOF + Math.abs(dx) * Math.tan(A);
      bx(OUT, X - 0.35, X + 0.35, SROOF - 0.7, SROOF, -S_PZ - 2, S_PZ + 2, 0x4a4e58); bx(OUT, X - 0.5, X + 0.5, SROOF - 0.05, SROOF + 0.12, -S_PZ - 2, S_PZ + 2, 0x6a6e78); // 背骨の梁と雨どい
      for (const s of [-1, 1]) for (const d of [2.6, 5.2, 7.8]) { const y = yAt(d) - 0.35; bx(OUT, X + s * d - 0.1, X + s * d + 0.1, y - 0.2, y, -S_PZ - 2, S_PZ + 2, 0x5a5e68); } // 母屋(たての細い梁)
      for (let z = -S_PZ - 2; z <= S_PZ + 2.01; z += 8) {
        for (const s of [-1, 1]) { tilt(OUT, RW, 0.32, 0.25, X + s * RW / 2, yAt(RW / 2) - 0.5, z, 0x4a4e58, s * A); tilt(OUT, RW * 0.8, 0.08, 0.08, X + s * RW * 0.4, yAt(RW * 0.4) - 1.3, z, 0x6a6e78, s * (A + 0.13)); }
        if (z + 6.2 <= S_PZ + 2.01) for (const s of [-1, 1]) { const cz = z + 3.1; tilt(OUT, RW, 0.14, 5.6, X + s * RW / 2, yAt(RW / 2) + 0.02, cz, 0xb4b8c0, s * A); tilt(GLOW, RW * 0.7, 0.03, 0.25, X + s * RW * 0.45, yAt(RW * 0.45) - 0.1, cz, 0xeaf4ff, s * A); }
      }
      for (const s of [-1, 1]) bx(OUT, X + s * RW - 0.15, X + s * RW + 0.15, yAt(RW) - 0.6, yAt(RW) + 0.25, -S_PZ - 2, S_PZ + 2, 0x8a8e98); // 屋根のふち
    }
  });
  // ホームの端の柵(電車が止まっている所は電車の壁とドアが柵になる)
  for (const T of S_TRACKS) {
    const ex = T.x + T.plat * S_TO, a = T.plat > 0 ? ex - S_HW - 0.3 : ex + S_HW, b = a + 0.3;
    V(a, b, -S_PZ - 0.3, -50.5, SF2 + 1.2, SF2, 'edge'); V(a, b, 50.5, S_PZ + 0.3, SF2 + 1.2, SF2, 'edge');
    V(a, b, -50.5, 50.5, () => (T.docked ? 0 : SF2 + 1.2), SF2, 'edge');
  }
  // 待合室(ガラス張り。中で休める)
  for (const k of S_WAIT_K) {
    const X = S_ISL[k].X, z0 = 28, z1 = 40;
    for (const r of [R(X - 3, X - 2.9, z0, z1), R(X - 3, X + 3, z0, z0 + 0.1), R(X - 3, X + 3, z1 - 0.1, z1), R(X + 2.9, X + 3, z0, 32.6), R(X + 2.9, X + 3, 35.4, z1)]) { V(r.x0, r.x1, r.z0, r.z1, SF2 + 3.2, SF2, 'glass'); bx('sGlass', r.x0, r.x1, SF2, SF2 + 3.2, r.z0, r.z1, 0xa8d8ee); }
    bx(OUT, X - 3.1, X + 3.1, SF2 + 3.2, SF2 + 3.4, z0 - 0.1, z1 + 0.1, 0x6a6e78); bx(GLOW, X - 2.7, X + 2.7, SF2 + 3.1, SF2 + 3.18, z0 + 0.5, z1 - 0.5, 0xfff4e0);
    for (const [a, b] of [[29, 32], [36, 39]]) solid(R(X - 2.6, X - 1.6, a, b), SF2, SF2 + 0.5, 0x8a5a3a, 'bench', OUT, false);
    quad('sSign', X + 3.08, SF2 + 3.7, 34, 1, 0, 3.0, 0.56, signUV(1));
  }

  // ---------------- 高架の上の地面(砂利・ケーブルの溝・保守用の通路)と、まわりのビルの壁面と看板 ----------------
  {
    const DK = 8.05;
    for (const [z0, z1] of [[-460, -S_PZ], [S_PZ, 460]]) {
      floorQuad('sBal', S_PX0 + 0.35, z0, S_PX1 - 0.35, z1, DK + 0.02, [S_PX0 / 3, z0 / 3, S_PX1 / 3, z1 / 3]);
      for (const { X } of S_ISL) { floorQuad('sGrate', X - 0.7, z0, X + 0.7, z1, DK + 0.06, [0, z0 / 1.4, 1, z1 / 1.4]); for (const dx of [-3.4, 3.4]) { bx(OUT, X + dx - 0.35, X + dx + 0.35, DK, DK + 0.3, z0, z1, 0x9a968e); bx(OUT, X + dx - 0.25, X + dx + 0.25, DK + 0.28, DK + 0.31, z0, z1, 0x6a665e); } }
      for (let z = z0 + 20; z < z1; z += 60) for (const T of S_TRACKS) { const sx = T.x + (T.plat > 0 ? 1.9 : -1.9); bx(OUT, sx - 0.06, sx + 0.06, DK, DK + 4.2, z - 0.06, z + 0.06, 0x3a3a40); bx(IN, sx - 0.25, sx + 0.25, DK + 3.4, DK + 4.6, z - 0.12, z + 0.12, 0x1a1a1e); for (const [dy, c] of [[4.3, 0x3aff6a], [3.9, 0xff3a3a]]) bx(GLOW, sx - 0.1, sx + 0.1, DK + dy - 0.1, DK + dy + 0.1, z + (z < 0 ? 0.13 : -0.15), z + (z < 0 ? 0.15 : -0.13), c); }
    }
    // 東のとなり:駅ビル LUMIRE EST の西の壁面(窓の並び)と大きな看板
    quad('sFacW', S_EC.x0 - 0.03, (SCEIL + TOPY) / 2, 8, -1, 0, 156, TOPY - SCEIL, [-70 / 8, 0, 86 / 8, 1]);
    for (const [z, y, w, k] of [[8, 24.6, 26, 0], [-44, 14.5, 18, 1], [44, 14.5, 16, 3], [-12, 14.5, 14, 10], [70, 23.5, 16, 5]]) { quad('sBrand', S_EC.x0 - 0.06, y, z, -1, 0, w, w / 4, brandUV(k)); bx(GLOW, S_EC.x0 - 0.12, S_EC.x0 - 0.05, y - w / 8 - 0.15, y - w / 8 - 0.05, z - w / 2, z + w / 2, 0xffffff); }
    // 西のとなり:小田急の駅ビルとその奥のビルに看板
    for (const [z, y, w, k] of [[-40, 30, 26, 2], [26, 22, 22, 6], [66, 34, 18, 11], [-8, 38, 18, 4]]) quad('sBrand', -26.95, y, z, 1, 0, w, w / 4, brandUV(k));
    for (const [z, y, w, k] of [[-30, 54, 30, 8], [20, 50, 26, 7]]) quad('sBrand', -97.95, y, z, 1, 0, w, w / 4, brandUV(k));
    // 高架のすぐ向こうのビルの低い所(線路から見える高さ)にも看板
    let bk = 0; for (const z of [-118, -152, -186, -205, -262, -296]) { quad('sBrand', -3.92, 10.4, z, 1, 0, 8, 2, brandUV(bk++ % 12)); quad('sBrand', 107.92, 10.4, z - 6, -1, 0, 8, 2, brandUV(bk++ % 12)); }
    for (const z of [176, 210, 240, 285, 320]) { quad('sBrand', -3.92, 10.4, z, 1, 0, 8, 2, brandUV(bk++ % 12)); quad('sBrand', 107.92, 10.4, z + 6, -1, 0, 8, 2, brandUV(bk++ % 12)); }
  }

  // ---------------- 屋上の展望台(LUMIRE EST の屋上。広場とホームが見渡せる) ----------------
  {
    const RT = TOPY, D = R(S_EC.x0 - 1, S_EC.x1 + 1, -71, 87);
    for (const r of subRects(D, [S_TOWER, S_ROOF_HOLE, S_ATR])) floorQuad('sWood', r.x0, r.z0, r.x1, r.z1, RT + 0.02, [r.x0 / 3, r.z0 / 3, r.x1 / 3, r.z1 / 3]);
    bx('sGlass', S_ATR.x0, S_ATR.x1, RT - 0.1, RT + 0.04, S_ATR.z0, S_ATR.z1, 0xbfe6f8);
    for (const r of subRects(R(S_ATR.x0 - 0.3, S_ATR.x1 + 0.3, S_ATR.z0 - 0.3, S_ATR.z1 + 0.3), [S_ATR])) bx(OUT, r.x0, r.x1, RT, RT + 0.12, r.z0, r.z1, 0x8a8e96);
    for (let z = S_ATR.z0; z <= S_ATR.z1; z += 4) bx(OUT, S_ATR.x0, S_ATR.x1, RT + 0.02, RT + 0.1, z - 0.06, z + 0.06, 0x8a8e96);
    const par = (r) => { V(r.x0, r.x1, r.z0, r.z1, RT + 1.3, RT, 'rail'); bx('sGlass', r.x0, r.x1, RT, RT + 1.2, r.z0, r.z1, 0xb8e0f0); bx(OUT, r.x0 - 0.03, r.x1 + 0.03, RT + 1.2, RT + 1.3, r.z0 - 0.03, r.z1 + 0.03, 0x3a3e48); };
    par(R(D.x0, D.x0 + 0.2, D.z0, D.z1)); par(R(D.x0, S_TOWER.x0, D.z0, D.z0 + 0.2)); par(R(D.x0, D.x1, D.z1 - 0.2, D.z1)); par(R(D.x1 - 0.2, D.x1, S_TOWER.z1, D.z1));
    const scope = (x, z, ry) => { solid(R(x - 0.25, x + 0.25, z - 0.25, z + 0.25), RT, RT + 1.1, 0x5a5e66, 'pole', OUT, false); box(OUT, 0.5, 0.45, 1.1, x, RT + 1.35, z, 0x2a6ad8, ry); box(GLOW, 0.3, 0.3, 0.06, x + Math.sin(ry) * 0.56, RT + 1.38, z + Math.cos(ry) * 0.56, 0xbfe6ff, ry); };
    for (const z of [-60, -30, 0, 30, 70]) scope(D.x0 + 1.2, z, -Math.PI / 2);
    for (const z of [52, 66, 80]) scope(D.x1 - 1.2, z, Math.PI / 2);
    for (const x of [112, 126, 142]) scope(x, D.z1 - 1.2, 0);
    for (const [x, z0, z1] of [[114, -40, -34], [114, 10, 16], [140, 62, 68]]) solid(R(x - 0.6, x + 0.6, z0, z1), RT, RT + 0.5, 0x8a5a3a, 'bench', OUT, false);
    for (const [x, z] of [[110, -66], [110, 40], [134, 84], [150, 46]]) { V(x - 0.15, x + 0.15, z - 0.15, z + 0.15, RT + 4.5, RT, 'pole'); bx(OUT, x - 0.1, x + 0.1, RT, RT + 4.4, z - 0.1, z + 0.1, 0x5a5e66); bx(GLOW, x - 0.5, x + 0.5, RT + 4.3, RT + 4.5, z - 0.5, z + 0.5, 0xfff2c8); }
    quad('sSign', S_TOWER.x0 - 0.05, RT + 3.4, 10, -1, 0, 7, 1.3, signUV(10)); quad('sSign', 120.8, SF3 + 3.6, 38.9, 0, -1, 4.0, 0.76, signUV(10));
    S_RADAR.floor2.push(sAbs(R(D.x0, S_TOWER.x0, D.z0, D.z1)));
  }

  // ---------------- LUMIRE EST の中(2・3階:吹き抜けの両側にお店。いくつかは中に入れる) ----------------
  [SF2, SF3].forEach((y, fi) => {
    for (const [sx0, sx1, face] of [[S_EC.x0 + 1, 118, 1], [140, S_EC.x1, -1]]) {
      for (let z = -70; z < 86 - 1; z += 13) {
        const z1 = Math.min(z + 13, 86);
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
    for (const z of (fi ? [-30, 2, 20] : [-30, 2, 50])) { solid(R(119, 123, z - 0.6, z + 0.6), y, y + 0.55, 0x8a5a3a, 'bench', OUT, false); solid(R(135, 139, z + 10 - 0.6, z + 10 + 0.6), y, y + 0.55, 0x8a5a3a, 'bench', OUT, false); }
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
  flushBag('sGlass', basic({ transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide }));
  flushBag('sLeaf', new THREE.MeshLambertMaterial({ vertexColors: true }));
  flushBag('sidewalk', PAVE_MAT);
  flushBag('props', new THREE.MeshLambertMaterial({ vertexColors: true }));
  flushQuads('sGround', new THREE.MeshLambertMaterial({ vertexColors: true }));
  flushQuads('marks', new THREE.MeshBasicMaterial({ vertexColors: true, color: 0xb0b0b0, polygonOffset: true, polygonOffsetFactor: -1 }));
  flushQuads('sFloor', new THREE.MeshBasicMaterial({ map: FLOOR_T, color: 0xe4e4e4 }));
  flushQuads('sTunF', new THREE.MeshBasicMaterial({ map: FLOOR_T, color: 0x8a8a90 }));
  flushQuads('sTunC', new THREE.MeshBasicMaterial({ color: 0x5a5a62, side: THREE.DoubleSide }));
  flushQuads('sCeil', new THREE.MeshBasicMaterial({ map: CEIL_T, side: THREE.DoubleSide }));
  flushQuads('sWood', new THREE.MeshBasicMaterial({ map: WOOD_T, polygonOffset: true, polygonOffsetFactor: -1 }));
  flushQuads('sLane', new THREE.MeshBasicMaterial({ map: LANE_T, polygonOffset: true, polygonOffsetFactor: -1 }));
  flushQuads('sBrand', new THREE.MeshBasicMaterial({ map: BRAND_T }));
  flushQuads('sStop', new THREE.MeshBasicMaterial({ map: STOP_T }));
  flushQuads('sFacW', new THREE.MeshLambertMaterial({ map: repT(canvasTex(256, 512, (g) => { g.fillStyle = '#cfc8bc'; g.fillRect(0, 0, 256, 512); for (let r = 0; r < 6; r++) { const y = 20 + r * 82; g.fillStyle = '#3a4a5a'; g.fillRect(8, y, 240, 52); g.fillStyle = 'rgba(160,200,230,.55)'; for (let c = 0; c < 6; c++) g.fillRect(14 + c * 40, y + 6, 32, 40); g.fillStyle = '#a8a094'; g.fillRect(0, y + 58, 256, 6); } })) }));
  flushQuads('sBal', new THREE.MeshLambertMaterial({ map: repT(canvasTex(128, 128, (g) => { g.fillStyle = '#6a6258'; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 900; i++) { const v = 70 + ((i * 37) % 80); g.fillStyle = `rgb(${v},${v - 6},${v - 14})`; g.fillRect((i * 53) % 128, (i * 97) % 128, 3 + (i % 3), 2 + (i % 2)); } })), polygonOffset: true, polygonOffsetFactor: -1 }));
  flushQuads('sGrate', new THREE.MeshLambertMaterial({ map: repT(canvasTex(64, 64, (g) => { g.fillStyle = '#5a5e66'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#2a2c30'; for (let y = 4; y < 64; y += 8) g.fillRect(4, y, 56, 3); })), polygonOffset: true, polygonOffsetFactor: -2 }));
  flushQuads('sTie', new THREE.MeshLambertMaterial({ map: repT(canvasTex(64, 64, (g) => { g.fillStyle = '#4a4238'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#8a8478'; g.fillRect(0, 18, 64, 28); g.fillStyle = '#6a645a'; g.fillRect(0, 44, 64, 2); })), transparent: false, polygonOffset: true, polygonOffsetFactor: -1 }));
  flushQuads('sTact', new THREE.MeshBasicMaterial({ map: TACT_T, color: 0xe8e8e8, polygonOffset: true, polygonOffsetFactor: -2 }));
  flushQuads('sPlat', new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -1 }));
  flushQuads('sLed', new THREE.MeshBasicMaterial({ map: LED_T }));
  flushQuads('sGate', new THREE.MeshBasicMaterial({ map: GATE_T }));
  flushQuads('sOther', new THREE.MeshBasicMaterial({ map: OTHER_T }));
  flushQuads('sOda', new THREE.MeshBasicMaterial({ map: ODA_T }));
  flushQuads('sFare', new THREE.MeshBasicMaterial({ map: FARE_T }));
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
//  電車(南北に通り抜ける)
//  走っている間は大きな壁。止まっている間はドアが開き、車内を通ってとなりのホームへ行ける
// ---------------------------------------------------------------------
const S_TRAIN_LEN = S_CAR.len * S_CAR.n, S_TRAIN_RUN = 420;
let S_TRAIN_T = 0;
const S_TRAIN_MAT = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
function makeStationTrain(col) {
  const body = [], lit = [], doors = [];
  const B = (arr, w, h, d, x, y, z, c) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); arr.push(colorize(g, c)); };
  const hw = S_CAR.hw, yb = 8.42, yf = SF2, yt = S_CAR.top;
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
// 電車は通り抜け:片方から入ってきて止まり、反対側へ出ていく(線路ごとに向きが逆)
function stationTrainZ(T, t, ev) {
  const D = T.no % 2 ? -1 : 1, RUN = S_TRAIN_RUN;
  if (ev && ev.id === 'last') { const e = EVENTS.last.dur - ev.t; return e < 9 ? [-D * RUN * (1 - e / 9) ** 2, false] : [0, true]; }
  // 遅延のお知らせ:全部の電車がホームに止まったまま(最後にいっせいに発車)
  if (ev && ev.id === 'delay') {
    const e = EVENTS.delay.dur - ev.t;
    if (ev.t < 9) return [D * RUN * ((9 - ev.t) / 9) ** 2, false];
    const [z0, d0] = stationTrainZ(T, t - e, null);
    if (z0 === 0) return [0, d0 || e > 0.4];
    return e < 9 ? [-D * RUN * (1 - e / 9) ** 2, false] : [0, true];
  }
  const tau = (((t + T.off) % T.P) + T.P) % T.P;
  if (tau < 9) return [-D * RUN * (1 - tau / 9) ** 2, false];
  if (tau < 23) return [0, tau > 9.3 && tau < 22.6];
  if (tau < 32) return [D * RUN * ((tau - 23) / 9) ** 2, false];
  return [null, false];
}
// 電車・エレベーター・エスカレーター・噴水の動き(試合中は G.t に合わせる)。電車で運ばれた人を返す
function updateStation(dt, t, ev, fighters) {
  S_TRAIN_T = t === undefined || t === null ? S_TRAIN_T + dt : t;
  const rides = [];
  for (const T of S_TRACKS) {
    const [z, dk] = stationTrainZ(T, S_TRAIN_T, ev);
    // 発車:車内にいた人は、となりのホームで降ろす
    if (T.docked && !dk && fighters) for (const f of fighters) {
      if (!f.alive || f.pos.y < SF2 - 0.6 || f.pos.y > SF2 + 3 || Math.abs(f.pos.x - OX - T.x) > S_CAR.hw + 0.25 || Math.abs(f.pos.z) > S_TRAIN_LEN / 2 - 0.2) continue;
      const I = stationRideTo(T), s = I.X > T.x ? -1 : 1;
      f.pos.x = OX + I.X + s * (S_HW - 1.4); f.pos.z = clamp(f.pos.z, -48, 48); f.pos.y = SF2; f.vy = 0;
      rides.push(f);
    }
    T.z = z; T.docked = dk;
    T.mesh.visible = z !== null; if (z !== null) T.mesh.position.z = z;
    T.mesh.userData.doors.visible = !dk;
  }
  for (const e of S_ELEVS) {
    const c = ((S_TRAIN_T % 16) + 16) % 16;
    e.y = c < 5 ? 0 : c < 8 ? SF2 * (c - 5) / 3 : c < 13 ? SF2 : SF2 * (1 - (c - 13) / 3);
    e.mesh.position.y = e.y; e.door1.visible = e.y > 0.05; e.door2.visible = e.y < SF2 - 0.05;
  }
  for (const [m, d] of S_ESC_MESHES) { if (d) m.material.map.offset.y = (S_TRAIN_T * 0.8 * d) % 1; else m.rotation.z = S_TRAIN_T * 0.2; }
  // 線路の上(電車のいない所)に残っていた人は近くのホームへ戻す
  if (fighters) for (const f of fighters) {
    if (!f.alive || f.pos.y < SF2 - 0.6 || f.pos.y > SF2 + 3) continue;
    const lx = f.pos.x - OX;
    if (Math.abs(f.pos.z) > S_PZ || lx < S_PX0 || lx > S_PX1 || onStationPlatform(f.pos)) continue;
    const T = S_TRACKS.find((U) => Math.abs(lx - U.x) < 2.6);
    if (T && T.docked) continue;
    const X = S_ISL.reduce((b, I) => (Math.abs(I.X - lx) < Math.abs(b - lx) ? I.X : b), S_ISL[0].X);
    f.pos.x = OX + X + Math.sign(lx - X) * (S_HW - 0.6); f.pos.y = SF2;
  }
  return rides;
}
updateStation(0, 0, null, null);
endStage();

// ---------------------------------------------------------------------
//  休憩できる所(カフェ2軒・待合室2つ)
// ---------------------------------------------------------------------
for (const h of [
  { name: 'STATION CAFE 東', zx: S_EC.x1 - 6, zz: 46, nx: -1, nz: 0, zy: 0, sign: { x: S_EC.x1 - 0.7, y: 2.9, z: 46, ry: -Math.PI / 2 } },
  { name: 'STATION CAFE 西', zx: S_WC.x0 + 6, zz: 46, nx: 1, nz: 0, zy: 0, sign: { x: S_WC.x0 + 0.7, y: 2.9, z: 46, ry: Math.PI / 2 } },
  ...S_WAIT_K.map((k) => ({ name: `待合室 ${S_LINES[2 * k][0]}・${S_LINES[2 * k + 1][0]}番線`, zx: S_ISL[k].X, zz: 34, nx: 1, nz: 0, zy: SF2, sign: { x: S_ISL[k].X + 3.6, y: SF2 + 2.6, z: 31.4, ry: Math.PI / 2 } })),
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
  const tops = {}, lines = {};
  for (const d of [-1, 1]) {
    const zl = d * S_LANE, line = [];
    const gE = N(S_PX1 - 1.5, zl), gEo = N(S_EC.x0 + 4, zl), gW = N(S_PX0 + 1.5, zl), gWo = N(S_WC.x1 - 4, zl);
    line.push(gW, gE);
    for (const { X } of S_ISL) {
      const bot = N(X - 1, zl), bot2 = N(X - 1, d * 27.6), top = N(X - 1, d * 9.2, SF2);
      link(bot, bot2); link(bot2, top); line.push(bot); (tops[X] = tops[X] || {})[d] = top;
    }
    line.sort((a, b) => a.x - b.x); chain(line); lines[d] = line;
    link(gE, gEo); link(gW, gWo);
    S_SPECIAL['gE' + d] = gEo; S_SPECIAL['gW' + d] = gWo; S_SPECIAL['lE' + d] = gE; S_SPECIAL['lW' + d] = gW;
  }
  // 中央通路(エレベーターの前)
  const mid = [S_PX0 + 2.5, ...S_ISL.map(({ X }) => X).sort((a, b) => a - b), S_PX1 - 2.5].map((x) => N(x, -2.7)); chain(mid);
  link(mid[0], S_SPECIAL['lW-1']); link(mid[0], S_SPECIAL.lW1); link(mid[mid.length - 1], S_SPECIAL['lE-1']); link(mid[mid.length - 1], S_SPECIAL.lE1);
  // ホーム(両側を歩く。真ん中に階段・ベンチ・自販機・エレベーター)
  const platNodes = [];
  for (const { X, k } of S_ISL) {
    const zs = [-64, -45, -24, -9.2, 0, 9.2, 24, 34, 45, 64];
    const E = zs.map((z) => N(X + 5, z, SF2)), W = zs.map((z) => N(X - 5, z, SF2)); chain(E); chain(W);
    link(E[0], W[0]); link(E[9], W[9]);
    link(tops[X][-1], E[3]); link(tops[X][-1], W[3]); link(tops[X][1], E[5]); link(tops[X][1], W[5]);
    if (S_WAIT_K.includes(k)) link(E[7], N(X, 34, SF2));
    platNodes.push(E[4], W[4], E[1], W[8]);
  }
  // 東西のコンコース
  const wc = [-54.5, -33, 0, 33, 50, 79].map((z) => N(-12, z)); chain(wc);
  link(wc[1], S_SPECIAL['gW-1']); link(wc[3], S_SPECIAL.gW1);
  link(wc[0], N(-17.5, -55));
  const ec = [-52, -33, 0, 33, 60, 79].map((z) => N(S_EC.x0 + 5, z)); chain(ec);
  link(ec[1], S_SPECIAL['gE-1']); link(ec[3], S_SPECIAL.gE1);
  {
    const cx = S_EC.x0 + 5, ex = S_EC.x1 + 6;
    const d1 = N(ex, -27), d2 = N(ex, 27), dc1 = N(cx + 12, -27), dc2 = N(cx + 12, 27);
    link(ec[1], dc1); link(dc1, d1); link(ec[3], dc2); link(dc2, d2);
    const o = [N(160, -44), N(163, 0), N(198, -44), N(198, -2), N(172, 44)];
    link(d1, o[0]); link(d1, o[1]); link(d2, o[1]); link(d2, o[4]); link(o[0], o[2]); link(o[2], o[3]); link(o[3], o[1]); link(o[1], o[4]);
    S_SPECIAL.out1 = o[1];
  }
  S_SPECIAL.conc1 = ec[2]; S_SPECIAL['conc-1'] = wc[2];
  // 秘密の地下通路(西のロッカーの裏・改札内のトイレの奥・東のロッカーの裏)
  const tun = [-5, 14, 34, 58.5, 80, 100, 114].map((x) => N(x, -68.5, SUG)); chain(tun);
  { const a = N(-5, -57), b = N(-0.35, -57), c = N(-0.35, -53); link(tun[0], a); link(a, b); link(b, c); link(c, wc[0]); }
  { const a = N(114, -57), b = N(107.35, -57), c = N(107.35, -53); link(tun[6], a); link(a, b); link(b, c); link(c, ec[0]); }
  { const a = N(58.5, -57.5), b = N(58.5, -50), c = N(52.5, -44), dd = N(52.5, -37); link(tun[3], a); link(a, b); link(b, c); link(c, dd); for (const n of lines[-1].slice().sort((a, b) => Math.abs(a.x - OX - 52.5) - Math.abs(b.x - OX - 52.5)).slice(0, 2)) link(dd, n); }
  // 駅ビル LUMIRE EST(1階の吹き抜けの階段 → 2階 → 3階 → 屋上の展望台)
  const e1 = [N(127.8, -9), N(136, 0), N(136, -30), N(136, 40)]; link(S_SPECIAL.conc1, e1[1]); link(e1[1], e1[0]); link(e1[1], e1[2]); link(e1[1], e1[3]);
  const sAt = N(127.8, 21, SF2); link(e1[0], sAt);
  const w2 = [-64, -40, -9, 21, 45, 64, 78].map((z) => N(123.8, z, SF2)), x2 = [-64, -40, -9, 21, 45, 64, 78].map((z) => N(134.1, z, SF2));
  chain(w2); chain(x2); const b2a = N(129, -9, SF2); link(w2[2], b2a); link(b2a, x2[2]); link(w2[3], sAt); link(sAt, x2[3]);
  const sBt = N(127.8, -38.5, SF3); link(b2a, sBt);
  const w3 = [-64, -39, 0, 20, 33, 64, 78].map((z) => N(123.8, z, SF3)), x3 = [-64, -39, 0, 33, 64, 78].map((z) => N(134.1, z, SF3));
  chain(w3); chain(x3); link(w3[1], sBt); link(sBt, x3[1]); const b3b = N(129, 33, SF3); link(w3[4], b3b); link(b3b, x3[3]);
  const rS = N(120.8, 38.4, SF3), rT = N(120.8, 63.4, TOPY); link(w3[4], rS); link(rS, rT);
  const roof = [N(128, -60, TOPY), N(115, -30, TOPY), N(115, 0, TOPY), N(113, 70, TOPY), N(128, 80, TOPY), N(145, 70, TOPY)]; chain(roof); link(rT, roof[3]); link(rT, roof[4]);
  S_SPECIAL.platform = platNodes; S_SPECIAL.lum = [w2[1], x2[4], w3[5], x3[1]]; S_SPECIAL.roof = [roof[0], roof[3], roof[5]]; S_SPECIAL.tun = [tun[2], tun[4]];
}

// ---------------------------------------------------------------------
//  アイテムの出る所
// ---------------------------------------------------------------------
function stationRoadPoint() {
  for (let k = 0; k < 60; k++) {
    const r = Math.random();
    let x, z, y;
    if (r < 0.32) { const { X } = S_ISL[(Math.random() * 4) | 0]; x = X + (Math.random() < 0.5 ? -1 : 1) * rand(3.6, S_HW - 0.8); z = rand(-66, 66); y = SF2; }
    else if (r < 0.48) { x = rand(S_PX0, S_PX1); z = Math.random() < 0.5 ? rand(-39, -27) : rand(27, 39); y = 0; }
    else if (r < 0.54) { x = rand(S_PX0 + 1, S_PX1 - 1); z = rand(-3.6, -1.8); y = 0; }
    else if (r < 0.66) { x = Math.random() < 0.5 ? rand(S_EC.x0 + 1, S_EC.x1 - 1) : rand(S_WC.x0 + 1, S_WC.x1 - 1); z = rand(-54, 84); y = 0; }
    else if (r < 0.8) { x = rand(S_EC.x0 + 2, S_EC.x1 - 1); z = rand(-68, 84); y = [SF2, SF3][(Math.random() * 2) | 0]; }
    else if (r < 0.84) { x = rand(108, 134); z = rand(-68, 84); y = TOPY; }
    else if (r < 0.88) { x = rand(S_TUN.x0 + 1, S_TUN.x1 - 1); z = rand(-70, -67); y = SUG; }
    else if (r < 0.93) { x = Math.random() < 0.5 ? rand(S_EC.x0 + 1, S_EC.x1 - 1) : rand(S_WC.x0 + 1, S_WC.x1 - 1); z = rand(60, 84); y = 0; }
    else { x = rand(155, 201); z = rand(-50, 50); y = 0; }
    const lx = x; x += OX;
    if ([...S_HOLES, S_ATR, S_ROOF_HOLE].some((h) => inRect(lx, z, h, 0.6) && !(y > 1 && [...S_BR2, ...S_BR3].some((b) => inRect(lx, z, b)))) || S_SHAFTS.some((h) => inRect(lx, z, h, 0.8))) continue;
    const s = surfaceAt(x, z, y + 0.3);
    if (Math.abs(s - y) > 0.3) continue;
    if (volsIn(x - 1, x + 1, z - 1, z + 1).some((v) => inRect(x, z, v, 0.7) && !['ceil', 'sw', 'train', 'twall', 'elev', 'edoor', 'edge'].includes(v.tag) && topAt(v, x, z) > s + 0.3 && v.y0 < s + 1.8)) continue;
    return { x, z, y: s };
  }
  return { x: OX + 30, z: -S_LANE, y: 0 };
}
