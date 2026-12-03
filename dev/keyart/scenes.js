// タイトル画像(ドット絵の背景 320x180 を3倍に拡大し、その上にロゴを描く)
import { personCanvas, heartCanvas } from '../sugoroku/src/pix.js';

const BW = 320, BH = 180, K = 3;
let c, x;
const R = (a, b, w, h, col) => { x.fillStyle = col; x.fillRect(Math.round(a), Math.round(b), Math.round(w), Math.round(h)); };
let seed = 1; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const pick = (a) => a[Math.floor(rnd() * a.length)];
// 縦グラデーションを段々に(ドットらしく)
function sky(cols, y0 = 0, y1 = BH) { const n = cols.length, h = (y1 - y0) / n; cols.forEach((col, i) => { R(0, y0 + i * h, BW, h + 1, col); if (i < n - 1) for (let k = 0; k < BW; k += 2) R(k + (i % 2), y0 + (i + 1) * h - 1, 1, 1, cols[i + 1]); }); }
function stars(n, y1) { for (let i = 0; i < n; i++) R(rnd() * BW, rnd() * y1, 1, 1, rnd() < .3 ? '#ffe7a8' : '#cfd4ff'); }
function moon(mx, my, r, col) { for (let yy = -r; yy <= r; yy++) for (let xx = -r; xx <= r; xx++) if (xx * xx + yy * yy <= r * r) R(mx + xx, my + yy, 1, 1, col); }
function building(bx, by, w, h, col, win, lit = .5) {
  R(bx, by, w, h, col); R(bx, by, w, 1, shade(col, 1.25));
  for (let yy = by + 3; yy < by + h - 3; yy += 5) for (let xx = bx + 2; xx < bx + w - 3; xx += 4) R(xx, yy, 2, 3, rnd() < lit ? win : shade(col, .7));
}
function shade(hex, f) { const n = parseInt(hex.slice(1), 16); const ch = (v) => Math.max(0, Math.min(255, Math.round(v * f))); return '#' + [ch(n >> 16), ch((n >> 8) & 255), ch(n & 255)].map((v) => v.toString(16).padStart(2, '0')).join(''); }
function neon(bx, by, w, h, col) { R(bx - 1, by - 1, w + 2, h + 2, shade(col, .45)); R(bx, by, w, h, '#1a1030'); R(bx, by, w, 1, col); R(bx, by + h - 1, w, 1, col); R(bx, by, 1, h, col); R(bx + w - 1, by, 1, h, col); }
function glow(gx, gy, r, col, a = .35) { const g = x.createRadialGradient(gx, gy, 0, gx, gy, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); x.globalAlpha = a; x.fillStyle = g; x.fillRect(gx - r, gy - r, r * 2, r * 2); x.globalAlpha = 1; }
function guy(look, pose, gx, gy, s = 1, flip = false) {
  const p = personCanvas(look, pose); x.save(); x.translate(Math.round(gx), Math.round(gy));
  if (flip) x.scale(-1, 1); x.drawImage(p, Math.round(-p.width * s / 2), Math.round(-p.height * s), p.width * s, p.height * s); x.restore();
}
function shadow(gx, gy, w) { x.globalAlpha = .35; R(gx - w / 2, gy - 1, w, 2, '#000'); R(gx - w / 2 + 2, gy - 2, w - 4, 1, '#000'); x.globalAlpha = 1; }
function mug(mx, my, s = 1) { // ビールジョッキ
  const P = (a, b, w, h, col) => R(mx + a * s, my + b * s, w * s, h * s, col);
  P(0, 0, 7, 9, '#3a2a10'); P(1, 2, 5, 6, '#ffb52a'); P(1, 1, 5, 2, '#fff8e8'); P(0, -1, 7, 2, '#fff8e8'); P(7, 2, 2, 1, '#3a2a10'); P(8, 2, 1, 5, '#3a2a10'); P(7, 6, 2, 1, '#3a2a10'); P(2, 3, 1, 4, '#ffe08a');
}
function bottle(bx, by, s = 1, col = '#5a3a10') {
  const P = (a, b, w, h, cc) => R(bx + a * s, by + b * s, w * s, h * s, cc);
  P(2, 0, 2, 5, '#1a1a1a'); P(1, 5, 4, 2, col); P(0, 7, 6, 12, col); P(1, 10, 4, 5, '#f4ecd0'); P(2, 11, 2, 3, '#c02030'); P(1, 7, 1, 10, shade(col, 1.6));
}
function splash(sx, sy, col = '#ffd84a') { for (let i = 0; i < 10; i++) { const a = rnd() * Math.PI * 2, d = 2 + rnd() * 7; R(sx + Math.cos(a) * d, sy + Math.sin(a) * d * .7, rnd() < .5 ? 2 : 1, 1, i % 3 ? col : '#fff'); } }
function heart(hx, hy, s = 1) { const h = heartCanvas(false); x.drawImage(h, hx, hy, h.width * s, h.height * s); }
const TXT = [];
function txt(s, tx, ty, size, col, font = 'DotGothic16', stroke) { TXT.push([s, tx, ty, size, col, font, stroke]); }
function txtNow(s, tx, ty, size, col, font = 'DotGothic16', stroke) { x.font = `${size}px "${font}"`; x.textAlign = 'center'; x.textBaseline = 'middle'; if (stroke) { x.lineWidth = size * .28; x.lineJoin = 'round'; x.strokeStyle = stroke; x.strokeText(s, tx, ty); } x.fillStyle = col; x.fillText(s, tx, ty); }
function bubble(bx, by, w, h, s, tail = 1) { R(bx - 1, by, w + 2, h, '#1a1030'); R(bx, by - 1, w, h + 2, '#1a1030'); R(bx, by, w, h, '#fffaf0'); R(bx + 4, by + h, 3, 2, '#1a1030'); R(bx + 5, by + h, 1, 1, '#fffaf0'); txt(s, bx + w / 2, by + h / 2 + .5, 7.5, '#1a1030'); }
function lines(cx, cy, n, col) { for (let i = 0; i < n; i++) { const a = rnd() * Math.PI * 2, r0 = 60 + rnd() * 40; const l = 10 + rnd() * 30; for (let t = 0; t < l; t++) R(cx + Math.cos(a) * (r0 + t), cy + Math.sin(a) * (r0 + t) * .6, 1, 1, col); } }

// ---------- シーン ----------
const SCENES = {
  nomase() {
    seed = 11; sky(['#0c0824', '#160e36', '#24164a', '#3a1d58', '#5a2462']); stars(50, 70); moon(270, 22, 9, '#fff4d8');
    // 奥のビル
    for (let i = 0; i < 18; i++) building(i * 19 - 4, 58 + rnd() * 30, 18, 120, pick(['#241a44', '#2a1d50', '#1e1640']), pick(['#ffd890', '#ff9ad8', '#9af0ff']), .45);
    // 両側の店と看板
    const cols = ['#ff4fa3', '#2fe0d0', '#ffe14a', '#ff4a5a', '#a070ff'];
    for (const [bx, w] of [[0, 70], [250, 70]]) { building(bx, 70, w, 110, '#2a1c3a', '#ffcf7a', .6); }
    [[8, 80, 26, 10], [40, 96, 22, 9], [262, 82, 26, 10], [292, 100, 20, 9], [10, 116, 18, 8], [270, 120, 22, 8]].forEach(([a, b, w, h], i) => { neon(a, b, w, h, cols[i % 5]); glow(a + w / 2, b + h / 2, 24, cols[i % 5], .25); txt(['BAR', '酒場', 'LOVE', 'BAR', '♥', 'SNACK'][i], a + w / 2, b + h / 2 + .5, h - 3, cols[i % 5]); });
    // 地面
    R(0, 150, BW, 30, '#2a2040'); for (let i = 0; i < BW; i += 16) R(i, 150, 8, 1, '#3a2c58'); R(0, 162, BW, 18, '#1e1830');
    for (let i = 0; i < 8; i++) { const gx = 30 + i * 38; R(gx, 168, 18, 1, '#3a2c58'); }
    // 観客
    ['npc1', 'npc2', 'npc3', 'npc4', 'kuma', 'suit', 'npc2', 'npc1'].forEach((k, i) => guy(k, i % 2 ? 'jump' : 'flex', 78 + i * 22, 140 - (i % 2) * 4, 1, i > 3));
    R(0, 136, BW, 0, '#000');
    // 主役2人
    glow(100, 150, 50, '#ff4fa3', .3); glow(220, 150, 50, '#2fe0d0', .3);
    shadow(100, 176, 30); shadow(220, 176, 30);
    guy('gachi', 'flex', 100, 176, 2);
    guy('drag', 'wink', 222, 176, 2, true);
    // 飛び交うお酒
    mug(140, 112, 2); splash(170, 116); bottle(184, 96, 1.5, '#2a6a3a'); splash(160, 100, '#9af0ff');
    mug(60, 70, 1); mug(258, 64, 1); bottle(120, 70, 1); splash(126, 66);
    // VS
    txt('VS', 160, 150, 22, '#ffe14a', 'Dela Gothic One', '#1a1030');
  },
  shuuden() {
    seed = 21; sky(['#0a0820', '#120e30', '#1c1440', '#2a1a52']); stars(40, 40);
    // 奥へ続く路地(一点透視)
    const VX = 160, VY = 70;
    R(0, VY, BW, BH - VY, '#1a1630');
    x.fillStyle = '#2a2644'; x.beginPath(); x.moveTo(VX - 6, VY); x.lineTo(VX + 6, VY); x.lineTo(BW * .86, BH); x.lineTo(BW * .14, BH); x.fill();
    for (let i = 0; i < 9; i++) { const t = (i + 1) / 10, y = VY + (BH - VY) * t * t, hw = 6 + (BW * .36) * t * t; R(VX - hw, y, hw * 2, 1, '#3a3658'); }
    // 両側のビルの壁(一点透視)
    const L = (a1, b1, t) => a1 + (b1 - a1) * t;
    for (const side of [-1, 1]) {
      const fx = (t) => side < 0 ? L(VX - 10, -30, t) : L(VX + 10, BW + 30, t);
      const top = (t) => L(VY - 46, -60, t), base = (t) => L(VY + 2, BH + 10, t);
      x.fillStyle = side < 0 ? '#241a44' : '#2a1d4e'; x.beginPath(); x.moveTo(fx(0), top(0)); x.lineTo(fx(1), top(1)); x.lineTo(fx(1), base(1)); x.lineTo(fx(0), base(0)); x.fill();
      // 窓(奥から手前へ)
      for (let i = 0; i < 26; i++) {
        const t0 = Math.pow(i / 26, 1.6), t1 = Math.pow((i + .55) / 26, 1.6);
        const xa = fx(t0), xb = fx(t1), w = Math.abs(xb - xa); if (w < 1) continue;
        for (let r = 0; r < 6; r++) { const fy = (r + .3) / 7; const ya = L(top(t0), base(t0), fy), yb = L(top(t0), base(t0), fy + .07); if (rnd() < .55) R(Math.min(xa, xb), ya, w, Math.max(1, yb - ya), pick(['#ffd890', '#ff9ad8', '#9af0ff', '#ffcf7a'])); }
      }
      // 突き出した看板
      for (let i = 0; i < 7; i++) {
        const t = Math.pow((i + .5) / 7, 1.5), xx = fx(t), k = .15 + t;
        const sw = 4 + 12 * k, sh = 10 + 34 * k, y = L(top(t), base(t), .28);
        const nc = pick(['#ff4fa3', '#2fe0d0', '#ffe14a', '#ff4a5a', '#a070ff']);
        const sx = side < 0 ? xx : xx - sw; neon(sx, y, sw, sh, nc); glow(sx + sw / 2, y + sh / 2, 10 + 26 * k, nc, .25);
        if (k > .6) txt(pick(['BAR', '酒', '♥', 'GAY', '呑']), sx + sw / 2, y + sh / 2, Math.min(sw - 2, 9), nc);
      }
      // 店先の明かり
      for (let i = 0; i < 10; i++) { const t = Math.pow((i + .3) / 10, 1.5), xx = fx(t), yb = base(t); glow(xx, yb - 4, 6 + 20 * t, '#ffcf7a', .2); }
    }
    // 雨
    for (let i = 0; i < 160; i++) { const rx = rnd() * BW, ry = rnd() * BH; R(rx, ry, 1, 3, 'rgba(180,200,255,.35)'); }
    // 水たまりのネオン
    glow(120, 150, 30, '#ff4fa3', .25); glow(210, 160, 30, '#2fe0d0', .2);
    // 誘ってくる人たち
    guy('npc1', 'stand', 140, 104, .9); guy('kuma', 'wink', 196, 120, 1.2, true); guy('drag', 'wink', 104, 136, 1.4);
    bubble(116, 58, 46, 11, 'もう一軒!'); bubble(186, 68, 46, 11, 'お兄さん♡'); bubble(66, 96, 40, 11, 'カラオケ!');
    // 走る主人公(手前・中央)
    for (let i = 0; i < 10; i++) R(140 + rnd() * 40, 150 + rnd() * 26, 1, 4 + rnd() * 6, '#cfd4ff');
    shadow(160, 178, 32); guy('hoso', 'walk1', 160, 178, 2.1);
    // 時計とハート(終電までの時間)
    R(8, 8, 60, 16, '#14082a'); R(9, 9, 58, 14, '#0a0618'); txt('23:58', 38, 16.5, 11, '#ff5a5a', 'Dela Gothic One');
    R(252, 10, 60, 12, '#14082a'); txt('新宿駅まで 320m', 282, 16.5, 7.5, '#9af0ff');
    R(276, 26, 36, 9, '#14082a'); txt('♥♥♥', 294, 31, 8, '#ff4fa3');
  },
  bin() {
    seed = 31; sky(['#2a160c', '#3a2010', '#4a2a14', '#5a3418']);
    // 棚
    for (let s = 0; s < 3; s++) { R(0, 28 + s * 26, BW, 3, '#7a4a20'); for (let i = 0; i < 22; i++) bottle(6 + i * 14 + rnd() * 4, 28 + s * 26 - 20, 1, pick(['#5a3a10', '#2a6a3a', '#7a2a2a', '#3a3a6a'])); }
    glow(160, 60, 120, '#ffb347', .35);
    // カウンター
    R(0, 130, BW, 8, '#8a5a2a'); R(0, 138, BW, 42, '#5a3416'); R(0, 130, BW, 1, '#c8904a');
    for (let i = 0; i < 6; i++) { const sx = 18 + i * 56; R(sx, 158, 26, 5, '#c02a3a'); R(sx + 1, 157, 24, 1, '#e8506a'); R(sx + 11, 163, 4, 17, '#2a1a10'); R(sx + 5, 176, 16, 2, '#2a1a10'); }
    for (let i = 0; i < 9; i++) R(0, 141 + i * 0, 0, 0, '#000');
    mug(30, 120, 1); mug(92, 121, 1); mug(214, 121, 1); mug(290, 120, 1); bottle(250, 110, 1, '#6a4210'); bottle(60, 110, 1, '#2a6a3a');
    // 盛り上がる人たち
    guy('drag', 'jump', 42, 130, 1.5); guy('kuma', 'flex', 80, 130, 1.5); guy('npc4', 'jump', 252, 130, 1.5, true); guy('suit', 'sad', 286, 130, 1.5, true);
    bubble(20, 66, 48, 11, 'いけいけ!'); bubble(254, 66, 52, 11, 'あふれる〜!'); txt('ギリギリ…!', 148, 66, 10, '#fff4c0', 'Dela Gothic One', '#5a2a08');
    // グラス
    const gx = 128, gy = 86, gw = 40, gh = 44;
    R(gx - 2, gy, 2, gh, '#e8f4ff'); R(gx + gw, gy, 2, gh, '#e8f4ff'); R(gx - 2, gy + gh, gw + 4, 3, '#e8f4ff');
    R(gx, gy + 14, gw, gh - 14, '#ffb52a'); for (let i = 0; i < 8; i++) R(gx + 4 + rnd() * 32, gy + 20 + rnd() * 30, 1, 1, '#fff2c0'); R(gx + 4, gy + 16, 3, gh - 18, '#ffd36a');
    // あふれそうな泡
    R(gx - 3, gy + 2, gw + 6, 14, '#fff8e8'); for (let i = 0; i < 9; i++) moon(gx - 2 + i * 5.3, gy + 2, 3, '#fffdf6');
    R(gx - 4, gy + 10, 2, 8, '#fff8e8'); R(gx + gw + 2, gy + 6, 2, 12, '#fff8e8'); R(gx + gw + 2, gy + 18, 2, 4, '#fff8e8');
    // 大きな瓶(右上から注ぐ)
    x.save(); x.translate(176, 74); x.rotate(-Math.PI * .72);
    const P = (a, b, w, h, col) => R(a * 2.4 - 8.4, b * 2.4, w * 2.4, h * 2.4, col);
    P(1, -1, 5, 10, '#14082a'); P(-1, 8, 9, 28, '#14082a'); P(2, 0, 3, 8, '#e8e0c8'); P(1, 8, 5, 3, '#b07a20'); P(0, 11, 7, 24, '#c08420'); P(1, 17, 5, 9, '#fff4dc'); P(2, 19, 3, 4, '#d02030'); P(1, 12, 1, 20, '#f0c060'); P(5, 12, 1, 22, '#8a5810');
    x.restore();
    // 注がれるビール
    for (let t = 0; t < 12; t++) R(172 - t * 1.1, 76 + t * 1.2, 3, 2, t % 4 ? '#ffb52a' : '#ffd36a');
    // 汗とビックリ
    txt('!!', 112, 92, 14, '#ff5a5a', 'Dela Gothic One', '#1a1030');
  },
  miseko() {
    seed = 41; sky(['#120c26', '#1a1236', '#221844', '#2a1d50']);
    // 奥の壁:ネオンと棚とドア
    neon(120, 8, 80, 20, '#ff4fa3'); glow(160, 18, 70, '#ff4fa3', .35); txt('BAR 灯', 160, 18.5, 12, '#ffd0ea');
    neon(26, 12, 24, 20, '#2fe0d0'); txt('♥', 38, 22, 13, '#2fe0d0'); neon(268, 12, 26, 20, '#ffe14a'); txt('Y', 281, 22, 11, '#ffe14a', 'Dela Gothic One');
    R(292, 40, 22, 46, '#3a2414'); R(294, 42, 18, 44, '#5a3820'); R(306, 62, 2, 3, '#ffd84a'); txt('OPEN', 303, 36, 6, '#4ad07a');
    moon(230, 6, 5, '#c8ccd8'); for (let i = 0; i < 10; i++) R(226 + rnd() * 8, 2 + rnd() * 8, 1, 1, '#fff');
    R(0, 44, 288, 2, '#6a4a2a'); for (let i = 0; i < 23; i++) bottle(4 + i * 12, 26, .85, pick(['#5a3a10', '#2a6a3a', '#7a2a2a', '#3a3a6a', '#7a5aff']));
    // お客さん(カウンターに座ってこちら向き)
    [['gachi', 50], ['npc4', 118], ['kuma', 196], ['hoso', 262]].forEach(([k, gx], i) => guy(k, i === 2 ? 'wink' : 'stand', gx, 112, 1.35, i > 1));
    bubble(24, 52, 48, 11, 'いつもの!'); bubble(92, 52, 52, 11, 'ハイボール!'); bubble(172, 52, 50, 11, '濃いめで♡'); bubble(244, 52, 40, 11, 'お水〜');
    // カウンター
    R(0, 100, BW, 6, '#a06a32'); R(0, 100, BW, 1, '#e0a860'); R(0, 106, BW, 22, '#4a2a14');
    mug(64, 92, 1); mug(206, 92, 1);
    // 手前の通路
    R(0, 128, BW, 52, '#24183a'); for (let i = 0; i < BW; i += 20) R(i, 128, 10, 52, '#2a1d44');
    // 作業台とサーバー
    R(0, 160, BW, 20, '#3a3a4a'); R(0, 160, BW, 1, '#6a6a7a');
    for (let i = 0; i < 9; i++) { const sx = 14 + i * 34; R(sx, 146, 12, 14, ['#c89a3a', '#e8e0d0', '#7ad0ff', '#ffd84a', '#ffe680', '#bfe8ff', '#8a5a2a', '#c8f0ff', '#e8f4ff'][i]); R(sx + 4, 141, 4, 5, '#2a2a3a'); R(sx + 1, 147, 10, 1, '#fff'); }
    // 店子(サーバーへ急ぐ)とママ(寄ってくる)
    for (let i = 0; i < 6; i++) R(120 + i * 3, 150 + i, 10, 1, '#cfd4ff');
    shadow(150, 162, 26); guy('mae', 'walk1', 150, 160, 1.6);
    guy('drag', 'flex', 268, 166, 1.7, true);
    R(214, 120, 50, 12, '#1a1030'); R(215, 121, 48, 10, '#ffd0ea'); txt('ママにも一杯!', 239, 126.5, 7.5, '#5a1a4a');
  },
  sugoroku() {
    seed = 51; sky(['#5ab0f0', '#6cc0f6', '#86cef8', '#a4dcfa', '#c4e8fa']);
    // 雲
    for (const [cx, cy, w] of [[40, 22, 40], [200, 14, 50], [280, 34, 30]]) { R(cx, cy, w, 8, '#fff'); R(cx + 6, cy - 5, w - 14, 6, '#fff'); R(cx + 2, cy + 8, w - 4, 2, '#e4f2fc'); }
    // 新宿の高層ビル
    for (let i = 0; i < 14; i++) { const h = 40 + rnd() * 50; building(i * 24 + rnd() * 6, 130 - h, 20, h + 10, pick(['#8a9ab8', '#a0aec8', '#7a8aa8']), '#d8f0ff', .6); }
    // 都庁っぽいツイン
    building(30, 40, 18, 100, '#c8ccd8', '#8ab0d8', .7); building(52, 40, 18, 100, '#c8ccd8', '#8ab0d8', .7); R(30, 36, 40, 4, '#a8acb8');
    // 虹
    ['#ff4a6a', '#ffb347', '#ffe14a', '#4ad07a', '#3a9dff', '#a070ff'].forEach((col, i) => { x.strokeStyle = col; x.lineWidth = 4; x.beginPath(); x.arc(250, 150, 80 - i * 4, Math.PI, Math.PI * 2); x.stroke(); });
    // 地面と道
    R(0, 128, BW, 52, '#6ac05a'); for (let i = 0; i < 60; i++) R(rnd() * BW, 130 + rnd() * 50, 2, 1, '#4a9a4a');
    // マスの道(手前から奥へ)
    const path = [[30, 172], [62, 166], [92, 158], [120, 150], [150, 146], [182, 144], [210, 140], [236, 136], [258, 132]];
    const sqc = ['#3a9dff', '#ff4a5a', '#4ad07a', '#3a9dff', '#ffe14a', '#a070ff', '#3a9dff', '#ff4a5a', '#ff9ad8'];
    path.forEach(([px2, py], i) => { const s = 1.6 - i * .11; const w = 18 * s, h = 7 * s; R(px2 - w / 2, py - h / 2 + 2, w, h, '#c8c0b0'); R(px2 - w / 2 + 1, py - h / 2, w - 2, h, '#fffaf0'); R(px2 - w / 2 + 3, py - h / 2 + 1, w - 6, h - 2, sqc[i]); });
    // ハート
    heart(236, 96, 2.2); glow(250, 108, 30, '#ffd0f0', .5);
    // キャラ
    shadow(62, 168, 24); guy('drag', 'jump', 62, 160, 1.6);
    shadow(120, 152, 22); guy('gachi', 'flex', 120, 148, 1.5);
    shadow(182, 146, 20); guy('mae', 'jump', 182, 138, 1.3, true);
    guy('aunt', 'wink', 290, 176, 1.6, true);
    // 星とサイコロ
    R(146, 100, 14, 14, '#fff'); R(146, 100, 14, 1, '#c8c0b0'); [[149, 103], [155, 103], [149, 109], [155, 109], [152, 106]].forEach(([a, b]) => R(a, b, 2, 2, '#e8433a'));
  },
};

// ---------- ロゴ ----------
const LOGO = {
  nomase: { sub: '呑ませろ！', main: ['二丁目アルコール', '大乱闘'], col: '#ff4a5a', col2: '#ffd84a', y: .2 },
  shuuden: { sub: '間に合え！', main: ['終電ダッシュ'], col: '#8a6aff', col2: '#9af0ff', y: .2 },
  bin: { sub: 'あふれたら負け！', main: ['ギリギリ瓶ビール'], col: '#ffb52a', col2: '#fff4c0', y: .04 },
  miseko: { sub: 'てんてこ舞い！', main: ['店子ラッシュ'], col: '#2fe0d0', col2: '#ffd0ea', y: .8, x: .5 },
  sugoroku: { sub: '大迷宮！', main: ['新宿レインボー', 'すごろく'], col: '#ff4fa3', col2: '#fff', y: .2, rainbow: 1 },
};
function logo(L) {
  const W = BW * K, H = BH * K;
  const lines = L.main;
  let size = 76; x.font = `${size}px "Dela Gothic One"`;
  const maxW = W * .86; for (const s of lines) { const w = x.measureText(s).width; if (w > maxW) size = Math.min(size, Math.floor(76 * maxW / w)); }
  const lh = size * 1.08, subS = Math.round(size * .62);
  const total = subS * 1.1 + lh * lines.length;
  let cy = H * L.y + (L.y > .5 ? -total / 2 : 0);
  const cx = W * (L.x || .5);
  const draw3d = (s, yy, sz, face, side, ow) => {
    x.font = `${sz}px "Dela Gothic One"`; x.textAlign = 'center'; x.textBaseline = 'top'; x.lineJoin = 'round';
    const d = Math.max(4, Math.round(sz * .1));
    x.lineWidth = ow; x.strokeStyle = '#14082a';
    for (let i = d; i >= 0; i--) { x.strokeText(s, cx + i * .6, yy + i); }
    for (let i = d; i >= 1; i--) { x.fillStyle = side; x.fillText(s, cx + i * .6, yy + i); }
    if (face === 'rainbow') { const g = x.createLinearGradient(0, yy, 0, yy + sz); ['#ff4a6a', '#ffb347', '#ffe14a', '#4ad07a', '#3a9dff', '#a070ff'].forEach((col, i) => g.addColorStop(i / 5, col)); x.fillStyle = g; }
    else { const g = x.createLinearGradient(0, yy, 0, yy + sz); g.addColorStop(0, '#ffffff'); g.addColorStop(.45, face); g.addColorStop(1, shade(face, .8)); x.fillStyle = g; }
    x.fillText(s, cx, yy);
    x.globalAlpha = .35; x.fillStyle = '#fff'; x.save(); x.beginPath(); x.rect(0, yy, W, sz * .3); x.clip(); x.fillText(s, cx, yy); x.restore(); x.globalAlpha = 1;
  };
  draw3d(L.sub, cy, subS, L.col2, shade(L.col, .5), Math.round(subS * .22)); cy += subS * 1.1;
  for (const s of lines) { draw3d(s, cy, size, L.rainbow ? 'rainbow' : L.col, shade(L.col, .45), Math.round(size * .2)); cy += lh; }
}

export async function render(id, withLogo = false) {
  await document.fonts.load('40px "Dela Gothic One"', '呑ませろ！二丁目アルコール大乱闘間に合え終電ダッシュあふれたら負けギリギリ瓶ビールてんてこ舞い店子ラッシュ大迷宮新宿レインボーすごろくVS');
  await document.fonts.load('10px "DotGothic16"', '新宿駅もう一軒お兄さんいけいけあふれる〜急いでいつものハイボールお水BAR灯23:59');
  const base = document.createElement('canvas'); base.width = BW; base.height = BH; c = base; x = base.getContext('2d'); x.imageSmoothingEnabled = false;
  SCENES[id]();
  const out = document.getElementById('out'); out.width = BW * K; out.height = BH * K;
  const o = out.getContext('2d'); o.imageSmoothingEnabled = false; o.drawImage(base, 0, 0, BW * K, BH * K);
  x = o; for (const [s2, tx, ty, size, col, font, st] of TXT) txtNow(s2, tx * K, ty * K, size * K, col, font, st); TXT.length = 0;
  if (withLogo) logo(LOGO[id]);
}
window.render = render;
