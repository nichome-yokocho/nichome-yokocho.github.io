import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Peer } from 'peerjs';

// =====================================================================
//  呑ませろ！二丁目アルコール大乱闘  v3 — 人の目線の3人称視点・リアルな夜の二丁目
// =====================================================================
const $ = (id) => document.getElementById(id);
let SEED = 20261201;
const srand = () => { SEED = (SEED * 1664525 + 1013904223) >>> 0; return SEED / 4294967296; }; // 街並みを毎回同じにするための乱数
const rand = (a = 0, b = 1) => a + Math.random() * (b - a);
const srnd = (a = 0, b = 1) => a + srand() * (b - a);
const spick = (arr) => arr[(srand() * arr.length) | 0];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const angDiff = (a, b) => { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };

// ---------------------------------------------------------------------
//  お酒と装備・ルール
// ---------------------------------------------------------------------
const DRINKS = {
  // 手で投げるお酒は近〜中距離向け。遠いほど威力が落ちる(射程の55%から先は最大で半分まで)
  beer: { name: 'ビール', abv: 5, dmg: 8, cd: 0.38, speed: 22, range: 15, color: 0xf2a531, ammo: Infinity, count: 1, spread: 0 },
  highball: { name: 'ハイボール', abv: 9, dmg: 12, cd: 0.34, speed: 24, range: 18, color: 0xf6e27a, ammo: 16, count: 1, spread: 0 },
  champagne: { name: 'シャンパン', abv: 12, dmg: 7, cd: 0.65, speed: 20, range: 11, color: 0x7fd65a, ammo: 8, count: 5, spread: 0.11 },
  tequila: { name: 'テキーラ', abv: 40, dmg: 20, cd: 0.6, speed: 28, range: 21, color: 0xbff0ff, ammo: 6, count: 1, spread: 0 },
  // チャミスル:すぐ近く(4.5以内)の相手にだけ使える必中の一杯(レア)
  chamisul: { name: 'チャミスル', abv: 20, dmg: 30, cd: 0.8, speed: 24, range: 6, color: 0x5fd08a, ammo: 0, count: 1, spread: 0 },
};
const ITEMS = {
  highball: { kind: 'drink', w: 3, label: 'ハイボール 9%' },
  champagne: { kind: 'drink', w: 2, label: 'シャンパン 12%' },
  tequila: { kind: 'drink', w: 1.4, label: 'テキーラ 40%' },
  ukon: { kind: 'buff', w: 1.6, label: 'ウコン 酔いに強く' },
  water: { kind: 'heal', w: 2.2, label: 'お水 酔いさまし' },
  rocket: { kind: 'rocket', w: 1.3, label: 'ロケラン 遠距離用' },
  chamisul: { kind: 'chami', w: 0.35, label: 'チャミスル 至近距離で必中' },
  present: { kind: 'present', w: 0, label: 'プレゼント 中身は?' },
};
// ロケットランチャー:今持っているお酒を弾にして遠くまで飛ばす。近すぎると不発、爆風は自分にも当たる
const ROCKET = { speed: 40, range: 85, cd: 1.5, arm: 10, radius: 4.8, base: 22, mul: 0.9, pick: 4, max: 8, grav: 2.5 };
const UKON_TIME = 22, UKON_MUL = 0.55;
const DIFF = {
  easy: { err: 0.17, react: 0.8, lead: 0, cdMul: 1.8, sight: 22 },
  normal: { err: 0.11, react: 0.5, lead: 0.5, cdMul: 1.35, sight: 26 },
  hard: { err: 0.06, react: 0.3, lead: 0.9, cdMul: 1.1, sight: 30 },
};
const LAST_ORDER = 180;          // 3分でラストオーダー
const BASE_TOL = 0.75;           // 基本の酔い耐性(受ける酔いを25%カット)
const HOTEL_REST = 3, HOTEL_COOLDOWN = 35;
const EVENT_FIRST = 45, EVENT_EVERY = 60;
const RADAR_R = 24;
const CHAMI_R = 4.5, CHAMI_PICK = 2, CHAMI_MAX = 3;
const RUN_MUL = 1.6, STAMINA = 5;              // この距離に入った相手だけレーダーに映る
const GRAV = 12;                 // 投げたお酒にかかる重力
const STEP = 0.55;               // 乗り越えられる段差
const DRINK_IDS = Object.keys(DRINKS), ITEM_IDS = Object.keys(ITEMS);
const EVENTS = {
  happy: { name: 'ハッピーアワー', icon: '🍻', dur: 20, desc: '街中にお酒が追加!投げる速さもアップ' },
  champ: { name: 'シャンパンコール', icon: '🍾', dur: 14, desc: '全員シャンパン飲み放題(3方向)' },
  king: { name: '王様ゲーム', icon: '👑', dur: 20, desc: '王様は1.6倍酔う。逃げ切れば酔い0%+テキーラ' },
  tequila: { name: 'テキーラ投下', icon: '🌵', dur: 10, desc: '仲通りの交差点にテキーラが落ちてきた!' },
  full: { name: 'ホテル全館満室', icon: '🏨', dur: 18, desc: 'しばらくホテルと休憩所に入れない' },
  rain: { name: 'ゲリラ豪雨', icon: '☔', dur: 22, desc: '視界が悪くなり、雨で酔いが少しさめる' },
  santa: { name: 'サンタのプレゼント', icon: '🎅', dur: 16, desc: '新宿御苑の大芝生にプレゼントが落ちてきた!' },
  last: { name: '終電到着', icon: '🚃', dur: 18, desc: '新宿駅のホームに終電が来た!ホームにいる間は酔いがさめていく' },
  delay: { name: '遅延のお知らせ', icon: '📢', dur: 26, desc: '全部の電車が止まった!止まった電車を通って、ホームからホームへ自由に渡れる' },
  lost: { name: '忘れ物のお知らせ', icon: '🎒', dur: 14, desc: 'ホームに忘れ物(アイテム)がたくさん落ちている!' },
  black: { name: 'ブラックライトタイム', icon: '🟣', dur: 20, desc: '照明が落ちてネオンだけに!相手が見えにくい' },
  gacha: { name: 'ガチャ大当たり', icon: '🎰', dur: 14, desc: '2階のガチャからアイテムがたくさん出てきた!' },
  movie: { name: '上映開始', icon: '🎬', dur: 24, desc: '映画館が暗くなり、スクリーンの光だけで戦う' },
  live: { name: '屋外ライブ', icon: '🎤', dur: 20, desc: 'シネシティ広場のステージでライブ!近くにいると酔いがさめていく' },
  night: { name: '夜間の無人タイム', icon: '🌙', dur: 20, desc: 'スタッフがいない時間。照明が落ちて紫のライトだけに!相手が見えにくい' },
  crowd: { name: '混雑タイム', icon: '🏋️', dur: 20, desc: '仕事帰りの利用者でジムが混雑!通路がふさがる' },
  protein: { name: 'プロテイン配布', icon: '🥤', dur: 14, desc: '受付のまわりにアイテムがたくさん!' },
};
const EVENT_IDS = Object.keys(EVENTS);

// ---------------------------------------------------------------------
//  描画の準備
// ---------------------------------------------------------------------
const canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
const scene = new THREE.Scene();
// ステージごとの入れ物。作っている間は scene.add をそのステージの入れ物に向ける
const STAGE_ROOTS = {};
function beginStage(id, ox = 0) {
  const g = new THREE.Group(); g.name = 'stage-' + id; g.position.x = ox;
  THREE.Object3D.prototype.add.call(scene, g); STAGE_ROOTS[id] = g;
  scene.add = function (...o) { g.add(...o); return this; };
}
function endStage() { delete scene.add; }
const SKY = 0x1b1436;
scene.background = new THREE.Color(SKY);
scene.fog = new THREE.Fog(0x2a1d45, 45, 150);
const camera = new THREE.PerspectiveCamera(66, 1, 0.1, 600);
const HEMI = new THREE.HemisphereLight(0x8a86c8, 0x2a2030, 1.35); scene.add(HEMI);
const AMB = new THREE.AmbientLight(0xffffff, 0.35); scene.add(AMB);
const SUN = new THREE.DirectionalLight(0xc8d0ff, 0.9);
SUN.position.set(-30, 80, 20);
scene.add(SUN);

const GRAD = (() => {
  const t = new THREE.DataTexture(new Uint8Array([110, 190, 255]), 3, 1, THREE.RedFormat);
  t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t;
})();
const toon = (color, extra = {}) => new THREE.MeshToonMaterial({ color, gradientMap: GRAD, ...extra });
const MAXANI = Math.min(8, renderer.capabilities.getMaxAnisotropy());
function canvasTex(w, h, draw, srgb = true) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = MAXANI;
  return t;
}
const FONT = '"Hiragino Sans","Hiragino Kaku Gothic ProN","Noto Sans JP","Yu Gothic",Meiryo,sans-serif';
const FONT_M = '"Hiragino Mincho ProN","Yu Mincho","Noto Serif JP",serif';
const FONT_R = '"Hiragino Maru Gothic ProN","M PLUS Rounded 1c","Hiragino Sans","Noto Sans JP",sans-serif';
