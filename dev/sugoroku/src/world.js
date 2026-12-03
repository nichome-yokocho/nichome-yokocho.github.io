// ============================================================
//  3Dの新宿(ドット調のテクスチャで、低い解像度で描いて拡大する)
// ============================================================
import * as THREE from 'three';
import { SCALE as S, areaOf } from './data.js';
import { tex, facadeCanvas, groundCanvas, squareCanvas, flagCanvas, signCanvas, RB } from './pix.js';

// 四角形をまとめて1つのメッシュにする道具
class Batch {
  constructor() { this.p = []; this.n = []; this.uv = []; this.c = []; this.i = []; }
  quad(a, b, c, d, nrm, uv, col) {
    const base = this.p.length / 3;
    for (const v of [a, b, c, d]) this.p.push(v[0], v[1], v[2]);
    for (let k = 0; k < 4; k++) this.n.push(nrm[0], nrm[1], nrm[2]);
    this.uv.push(...(uv || [0, 0, 1, 0, 1, 1, 0, 1]));
    if (col) for (let k = 0; k < 4; k++) this.c.push(col.r, col.g, col.b);
    this.i.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  tri(a, b, c, nrm, col) {
    const base = this.p.length / 3;
    for (const v of [a, b, c]) this.p.push(v[0], v[1], v[2]);
    for (let k = 0; k < 3; k++) this.n.push(nrm[0], nrm[1], nrm[2]);
    this.uv.push(0, 0, 1, 0, 0, 1);
    if (col) for (let k = 0; k < 3; k++) this.c.push(col.r, col.g, col.b);
    this.i.push(base, base + 1, base + 2);
  }
  mesh(mat) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    if (this.c.length) g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setIndex(this.i); g.computeBoundingSphere();
    return new THREE.Mesh(g, mat);
  }
}
function rtex(canvas, rx, ry) { const t = tex(canvas); t.wrapS = t.wrapT = THREE.RepeatWrapping; if (rx) t.repeat.set(rx, ry); return t; }

export function buildWorld(scene, G) {
  const { nodes, roads, paradiseRoads, bridgeRoad } = G;
  let seed = 4242; const r = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const world = new THREE.Group(); scene.add(world);
  const out = { sq: [], paradise: new THREE.Group(), bridge: new THREE.Group(), fence: new THREE.Group(), anim: [] };

  // ---------- 空・光 ----------
  scene.background = new THREE.Color('#9ad4f8');
  scene.fog = new THREE.Fog('#bfe4fa', 110, 260);
  scene.add(new THREE.HemisphereLight('#ffffff', '#8a8070', 1.15));
  const sun = new THREE.DirectionalLight('#fff4e0', 1.5); sun.position.set(-40, 80, 50); scene.add(sun);

  // ---------- 地面 ----------
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(520, 420), new THREE.MeshLambertMaterial({ map: rtex(groundCanvas('concrete'), 130, 105) }));
  ground.rotation.x = -Math.PI / 2; ground.position.set(60, 0, 33); world.add(ground);
  const flat = (shape, mat, y) => { const m = new THREE.Mesh(new THREE.ShapeGeometry(shape), mat); m.rotation.x = Math.PI / 2; m.position.y = y; world.add(m); return m; };
  const grassMat = new THREE.MeshLambertMaterial({ map: rtex(groundCanvas('grass'), 1, 1), side: THREE.DoubleSide });
  grassMat.map.repeat.set(.5, .5);
  const shapeFrom = (pts) => { const sh = new THREE.Shape(); pts.forEach(([x, y], i) => (i ? sh.lineTo(x * S, y * S) : sh.moveTo(x * S, y * S))); return sh; };
  // 中央公園と御苑
  flat(shapeFrom([[60, 390], [270, 390], [270, 830], [60, 830]]), grassMat, 0.015);
  flat(shapeFrom([[1130, 920], [1700, 870], [1790, 920], [1790, 1310], [1140, 1310], [1115, 1100]]), grassMat, 0.015);
  const water = new THREE.MeshLambertMaterial({ color: '#4aa0d8', side: THREE.DoubleSide });
  const ell = (cx, cy, rx, ry, mat, y) => { const sh = new THREE.Shape(); sh.absellipse(cx * S, cy * S, rx * S, ry * S, 0, Math.PI * 2); return flat(sh, mat, y); };
  ell(1450, 1110, 60, 32, water, 0.03); ell(1530, 1240, 70, 26, water, 0.03); ell(140, 620, 40, 26, water, 0.03);
  // 虹の楽園の地面
  const rbGround = new THREE.MeshLambertMaterial({ map: rtex(groundCanvas('rainbow'), 1, 1), side: THREE.DoubleSide }); rbGround.map.repeat.set(.4, .4);
  flat(shapeFrom([[1840, 330], [2560, 330], [2600, 620], [2560, 980], [1840, 980], [1820, 620]]), rbGround, 0.015);
  // 線路
  const gravel = new THREE.Mesh(new THREE.PlaneGeometry(7.5, 340), new THREE.MeshLambertMaterial({ map: rtex(groundCanvas('gravel'), 4, 170) }));
  gravel.rotation.x = -Math.PI / 2; gravel.position.set(38.5, 0.02, 33); world.add(gravel);
  const railB = new Batch(); const railCol = new THREE.Color('#9a9aa0');
  for (let x = 35.6; x < 41.5; x += 0.8) { railB.quad([x, .06, -137], [x + .12, .06, -137], [x + .12, .06, 203], [x, .06, 203], [0, 1, 0], null, railCol); }
  world.add(railB.mesh(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })));

  // ---------- 道 ----------
  const side = new Batch(), asph = new Batch(), dash = new Batch(), ped = new Batch();
  const cS = new THREE.Color('#ddd6c8'), cA = new THREE.Color('#5a5e68'), cD = new THREE.Color('#f4ecd0'), cP = new THREE.Color('#e8c8a8');
  const ribbon = (b, pts, w, y, col) => {
    for (let i = 1; i < pts.length; i++) {
      const [x0, z0] = pts[i - 1], [x1, z1] = pts[i]; const L = Math.hypot(x1 - x0, z1 - z0) || 1; const nx = (z1 - z0) / L * w / 2, nz = -(x1 - x0) / L * w / 2;
      b.quad([x0 - nx, y, z0 - nz], [x1 - nx, y, z1 - nz], [x1 + nx, y, z1 + nz], [x0 + nx, y, z0 + nz], [0, 1, 0], null, col);
    }
    for (const [x, z] of pts) { const seg = 10; for (let k = 0; k < seg; k++) { const a0 = k / seg * Math.PI * 2, a1 = (k + 1) / seg * Math.PI * 2; b.tri([x, y, z], [x + Math.cos(a0) * w / 2, y, z + Math.sin(a0) * w / 2], [x + Math.cos(a1) * w / 2, y, z + Math.sin(a1) * w / 2], [0, 1, 0], col); } }
  };
  const allRoads = roads.concat([bridgeRoad], paradiseRoads);
  for (const rd of allRoads) {
    const pts = rd.pts.map(([x, y]) => [x * S, y * S]);
    const isPar = rd.par;
    if (rd.under) { ribbon(ped, pts, 0.8, 0.09, cP); continue; }
    ribbon(isPar ? ped : side, pts, rd.w * S + (isPar ? 0.6 : 1.4), isPar ? 0.025 : 0.025, isPar ? new THREE.Color('#fff0f8') : cS);
    if (!isPar) ribbon(asph, pts, rd.w * S, 0.035, cA);
    if (!isPar && rd.w >= 26) {
      for (let i = 1; i < pts.length; i++) {
        const [x0, z0] = pts[i - 1], [x1, z1] = pts[i]; const L = Math.hypot(x1 - x0, z1 - z0); const ux = (x1 - x0) / L, uz = (z1 - z0) / L;
        for (let t = 0.6; t < L - 0.6; t += 1.6) { const ax = x0 + ux * t, az = z0 + uz * t, bx = ax + ux * .8, bz = az + uz * .8, nx = uz * .06, nz = -ux * .06; dash.quad([ax - nx, .045, az - nz], [bx - nx, .045, bz - nz], [bx + nx, .045, bz + nz], [ax + nx, .045, az + nz], [0, 1, 0], null, cD); }
      }
    }
  }
  const vmat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  world.add(side.mesh(vmat), asph.mesh(vmat), dash.mesh(vmat), ped.mesh(vmat));
  // 横断歩道
  const zebra = new Batch(); const cZ = new THREE.Color('#f8f4ea');
  for (const n of nodes) if (n.j && n.adj.length >= 3 && !n.par) { for (let k = -2; k <= 2; k++) { const x = n.wx - 1.6, z = n.wz + k * .35; zebra.quad([x, .05, z], [x + .5, .05, z], [x + .5, .05, z + .18], [x, .05, z + .18], [0, 1, 0], null, cZ); } }
  world.add(zebra.mesh(vmat));

  // ---------- ビル ----------
  const KINDS = ['office', 'glass', 'apart', 'brick', 'white', 'neon', 'pink', 'dark'];
  const walls = {}; KINDS.forEach((k) => { walls[k] = new Batch(); });
  const roofs = new Batch();
  const ROOF = ['#9a9ea8', '#8a8e98', '#a8aab0', '#b8b4aa', '#7a7e88'];
  function box(x, z, w, d, h, kind, roofCol, b) {
    const x0 = x, x1 = x + w, z0 = z, z1 = z + d, B = b || walls[kind], u = w / 2, uz = d / 2, v = h / 2.4;
    B.quad([x0, 0, z1], [x1, 0, z1], [x1, h, z1], [x0, h, z1], [0, 0, 1], [0, 0, u, 0, u, v, 0, v]);
    B.quad([x1, 0, z0], [x0, 0, z0], [x0, h, z0], [x1, h, z0], [0, 0, -1], [0, 0, u, 0, u, v, 0, v]);
    B.quad([x1, 0, z1], [x1, 0, z0], [x1, h, z0], [x1, h, z1], [1, 0, 0], [0, 0, uz, 0, uz, v, 0, v]);
    B.quad([x0, 0, z0], [x0, 0, z1], [x0, h, z1], [x0, h, z0], [-1, 0, 0], [0, 0, uz, 0, uz, v, 0, v]);
    const rc = new THREE.Color(roofCol || ROOF[Math.floor(r() * ROOF.length)]);
    roofs.quad([x0, h, z1], [x1, h, z1], [x1, h, z0], [x0, h, z0], [0, 1, 0], null, rc);
    if (h > 6 && r() < .5) { const rw = Math.min(w, d) * .4, rx = x0 + w * .3, rz = z0 + d * .3, hh = h + .8; const c2 = rc.clone().multiplyScalar(.85); roofs.quad([rx, hh, rz + rw], [rx + rw, hh, rz + rw], [rx + rw, hh, rz], [rx, hh, rz], [0, 1, 0], null, c2); }
  }
  // 道路からの距離
  const segs = []; for (const rd of allRoads) { if (rd.under) continue; for (let i = 1; i < rd.pts.length; i++) segs.push([rd.pts[i - 1][0], rd.pts[i - 1][1], rd.pts[i][0], rd.pts[i][1], rd.w]); }
  const sd = (px, py, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy; let t = l ? ((px - ax) * dx + (py - ay) * dy) / l : 0; t = Math.max(0, Math.min(1, t)); return Math.hypot(px - ax - dx * t, py - ay - dy * t); };
  const nearRoad = (x, y, m) => segs.some((s) => sd(x, y, s[0], s[1], s[2], s[3]) < s[4] / 2 + m);
  const inR = (x, y, a) => x > a[0] && x < a[2] && y > a[1] && y < a[3];
  const NOBUILD = [[50, 380, 280, 840], [690, -2000, 850, 4000], [320, 440, 480, 640], [660, 400, 880, 880], [380, 640, 640, 760], [960, 610, 1090, 710], [1820, 320, 2600, 990], [1560, 570, 1840, 630]];
  const inGyoen = (x, y) => x > 1110 && y > 880 && x < 1800 && y < 1320;
  for (let y = -10; y < 1340; y += 32) for (let x = -10; x < 1820; x += 32) {
    const w = 20 + r() * 22, d = 18 + r() * 22, bx = x + r() * 8, by = y + r() * 8;
    if (NOBUILD.some((z) => inR(bx + w / 2, by + d / 2, z)) || inGyoen(bx + w / 2, by + d / 2)) continue;
    if ([[bx, by], [bx + w, by], [bx, by + d], [bx + w, by + d], [bx + w / 2, by + d / 2]].some(([a, b]) => nearRoad(a, b, 9))) continue;
    const ar = areaOf(bx, by); let h, kind;
    if (ar === '西新宿') { h = 9 + r() * 20; kind = r() < .6 ? 'glass' : 'office'; }
    else if (ar === '歌舞伎町') { h = 3.5 + r() * 7; kind = r() < .6 ? 'neon' : 'dark'; }
    else if (ar === '新宿二丁目') { h = 2.4 + r() * 3.6; kind = r() < .45 ? 'pink' : r() < .6 ? 'neon' : 'apart'; }
    else if (ar === '新大久保') { h = 2.6 + r() * 4; kind = r() < .5 ? 'brick' : 'apart'; }
    else if (ar === '新宿三丁目' || ar === '新宿五〜七丁目') { h = 3.5 + r() * 7; kind = pick(r, ['office', 'white', 'apart', 'brick', 'dark']); }
    else { h = 3 + r() * 6; kind = pick(r, ['office', 'apart', 'brick', 'white']); }
    box(bx * S, by * S, w * S, d * S, h, kind);
  }
  // まわりの街(360度ぐるっと)
  for (let y = -900; y < 2300; y += 46) for (let x = -900; x < 3100; x += 46) {
    if (x > -40 && x < 1830 && y > -40 && y < 1340) continue;
    if (x > 1800 && x < 2620 && y > 300 && y < 1000) continue;
    if (x > 680 && x < 860) continue;
    if ((Math.abs(((x + 900) % 230) - 0) < 40) || (Math.abs(((y + 900) % 230) - 0) < 40)) continue;
    const w = 26 + r() * 16, d = 26 + r() * 16, far = Math.hypot(x - 900, y - 660);
    const west = x < 300 && y < 1300 && y > -200;
    const h = west ? 12 + r() * 22 : 3 + r() * (far > 1600 ? 5 : 7);
    box(x * S, y * S, w * S, d * S, h, west ? (r() < .6 ? 'glass' : 'office') : pick(r, ['office', 'apart', 'brick', 'white', 'dark']));
  }
  // ---------- 名所 ----------
  // 都庁(ツインタワー)
  box(340 * S, 520 * S, 120 * S, 100 * S, 9, 'white', '#c8ccd4');
  box(345 * S, 470 * S, 50 * S, 45 * S, 34, 'office', '#d8dce4'); box(405 * S, 470 * S, 50 * S, 45 * S, 34, 'office', '#d8dce4');
  box(355 * S, 478 * S, 30 * S, 28 * S, 38, 'white', '#e8ecf4'); box(415 * S, 478 * S, 30 * S, 28 * S, 38, 'white', '#e8ecf4');
  // 新宿駅
  box(670 * S, 410 * S, 196 * S, 470 * S, 2.2, 'white', '#b8bcc6');
  for (let z = 420; z < 880; z += 40) roofs.quad([680 * S, 2.6, (z + 24) * S], [856 * S, 2.6, (z + 24) * S], [856 * S, 2.6, z * S], [680 * S, 2.6, z * S], [0, 1, 0], null, new THREE.Color('#d8dce4'));
  box(870 * S, 560 * S, 0.1, 0.1, 0.1, 'white');
  // 三丁目のデパート
  box(970 * S, 620 * S, 110 * S, 80 * S, 8, 'white', '#c8b8a0');
  // ビルをまとめて追加
  const fmats = {}; KINDS.forEach((k) => { fmats[k] = new THREE.MeshLambertMaterial({ map: rtex(facadeCanvas(k)) }); world.add(walls[k].mesh(fmats[k])); });
  world.add(roofs.mesh(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })));
  // コクーン風のタワーと白いドーム
  const lat = rtex(facadeCanvas('glass'), 6, 10);
  const pts = []; for (let i = 0; i <= 12; i++) { const t = i / 12; pts.push(new THREE.Vector2(Math.sin(Math.PI * (t * .85 + .08)) * 2.4 + .3, t * 28)); }
  const cocoon = new THREE.Mesh(new THREE.LatheGeometry(pts, 12), new THREE.MeshLambertMaterial({ map: lat, color: '#d0e8ff' })); cocoon.position.set(420 * S, 0, 700 * S); world.add(cocoon);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(2.6, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#f4f4f0', flatShading: true })); dome.position.set(560 * S, 0, 700 * S); world.add(dome);
  // 歌舞伎町のゲート
  const red = new THREE.MeshLambertMaterial({ color: '#d0202a' });
  const gate = new THREE.Group();
  gate.add(mesh(new THREE.BoxGeometry(.3, 4.2, .3), red, -1.4, 2.1, 0), mesh(new THREE.BoxGeometry(.3, 4.2, .3), red, 1.4, 2.1, 0));
  const gs = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1, .3), [red, red, red, red, new THREE.MeshBasicMaterial({ map: tex(signCanvas('歌舞伎町一番街', '#d0202a', '#ffe7a8')) }), new THREE.MeshBasicMaterial({ map: tex(signCanvas('歌舞伎町一番街', '#d0202a', '#ffe7a8')) })]);
  gs.position.y = 4.4; gate.add(gs); gate.position.set(925 * S, 0, 325 * S); world.add(gate);
  // ネオン看板(歌舞伎町・二丁目)
  const neonCols = ['#ff4fa3', '#2fe0d0', '#ffe14a', '#ff4a5a', '#a070ff', '#4ad07a'];
  for (let i = 0; i < 70; i++) {
    const kab = i < 45; const x = kab ? 800 + r() * 270 : 1200 + r() * 300, y = kab ? 160 + r() * 190 : 580 + r() * 280;
    if (nearRoad(x, y, 2) || !nearRoad(x, y, 16)) continue;
    const s = new THREE.Mesh(new THREE.BoxGeometry(.25, .9 + r() * 1.6, .7), new THREE.MeshBasicMaterial({ color: neonCols[Math.floor(r() * neonCols.length)] }));
    s.position.set(x * S, 2.5 + r() * 3, y * S); world.add(s);
  }
  // 二丁目の虹の旗
  const flagM = new THREE.MeshBasicMaterial({ map: tex(flagCanvas()), side: THREE.DoubleSide });
  for (const [x, y] of [[1270, 640], [1310, 680], [1270, 760], [1310, 800], [1360, 728], [1410, 724], [1460, 700], [1300, 590], [1240, 610]]) {
    const pole = mesh(new THREE.BoxGeometry(.08, 3, .08), new THREE.MeshLambertMaterial({ color: '#ddd' }), x * S, 1.5, y * S);
    const f = new THREE.Mesh(new THREE.PlaneGeometry(1.2, .8), flagM); f.position.set(x * S + .6, 2.6, y * S);
    world.add(pole, f);
  }
  // 大温室と茶屋
  const glassM = new THREE.MeshLambertMaterial({ color: '#bfe8f8', transparent: true, opacity: .75 });
  const gh = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.6, 2.2, 8, 1, false, 0, Math.PI), glassM); gh.rotation.z = Math.PI / 2; gh.rotation.y = Math.PI / 2; gh.position.set(1710 * S, 1.2, 1020 * S); world.add(gh);
  const ch = new THREE.Group(); ch.add(mesh(new THREE.BoxGeometry(2, 1.2, 1.6), new THREE.MeshLambertMaterial({ color: '#c8a878' }), 0, .6, 0)); const roof = new THREE.Mesh(new THREE.ConeGeometry(1.7, 1, 4), new THREE.MeshLambertMaterial({ color: '#5a4a3a', flatShading: true })); roof.position.y = 1.7; roof.rotation.y = Math.PI / 4; ch.add(roof); ch.position.set(1540 * S, 0, 1080 * S); world.add(ch);

  // ---------- 木 ----------
  const trees = [];
  const addTree = (x, y, kind) => trees.push([x * S, y * S, kind, .7 + r() * .6]);
  for (let i = 0; i < 1500; i++) {
    const x = r() * 1800, y = r() * 1320;
    const park = inR(x, y, [70, 400, 260, 820]) || (inGyoen(x, y) && x > 1130);
    if (!park || nearRoad(x, y, 34)) continue;
    if (Math.hypot(x - 1450, y - 1110) < 70 || Math.hypot(x - 1530, y - 1240) < 75 || Math.hypot(x - 140, y - 620) < 50 || Math.hypot(x - 1320, y - 1040) < 90 || Math.hypot(x - 1710, y - 1020) < 60 || Math.hypot(x - 1540, y - 1080) < 40) continue;
    addTree(x, y, r() < .3 ? 1 : r() < .15 ? 3 : 0);
  }
  // 街路樹
  for (const rd of roads) { if (rd.under || rd.w < 28) continue; for (let i = 1; i < rd.pts.length; i++) { const [x0, y0] = rd.pts[i - 1], [x1, y1] = rd.pts[i]; const L = Math.hypot(x1 - x0, y1 - y0); const nx = (y1 - y0) / L, ny = -(x1 - x0) / L; for (let t = 30; t < L - 30; t += 70) for (const sg of [-1, 1]) { const x = x0 + (x1 - x0) * t / L + nx * sg * (rd.w / 2 + 12), y = y0 + (y1 - y0) * t / L + ny * sg * (rd.w / 2 + 12); if (x > 690 && x < 850) continue; addTree(x, y, 2); } } }
  // 虹の楽園の木(ピンクのまるい木)
  for (let i = 0; i < 320; i++) { const x = 1850 + r() * 700, y = 340 + r() * 630; if (nearRoad(x, y, 46) || Math.hypot(x - 2400, y - 660) < 110 || Math.hypot(x - 2180, y - 690) < 60) continue; addTree(x, y, 3); }
  const trunkG = new THREE.CylinderGeometry(.12, .16, .8, 5), roundG = new THREE.IcosahedronGeometry(.9, 0), pineG = new THREE.ConeGeometry(.9, 2.2, 6), smallG = new THREE.IcosahedronGeometry(.6, 0);
  const tm = { trunk: new THREE.MeshLambertMaterial({ color: '#7a5a3a', flatShading: true }), round: new THREE.MeshLambertMaterial({ color: '#4a9a4a', flatShading: true }), pine: new THREE.MeshLambertMaterial({ color: '#2f7a46', flatShading: true }), street: new THREE.MeshLambertMaterial({ color: '#5aaa4a', flatShading: true }), pink: new THREE.MeshLambertMaterial({ color: '#f08ad0', flatShading: true }) };
  const inst = (geo, mat, list, y, sc) => { const m = new THREE.InstancedMesh(geo, mat, Math.max(1, list.length)); const o = new THREE.Object3D(); list.forEach(([x, z, , s], i) => { o.position.set(x, y * s, z); o.scale.setScalar(s * (sc || 1)); o.rotation.y = i; o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.count = list.length; world.add(m); };
  inst(trunkG, tm.trunk, trees, .4);
  inst(roundG, tm.round, trees.filter((t) => t[2] === 0), 1.3);
  inst(pineG, tm.pine, trees.filter((t) => t[2] === 1), 1.6);
  inst(smallG, tm.street, trees.filter((t) => t[2] === 2), 1.1);
  inst(roundG, tm.pink, trees.filter((t) => t[2] === 3), 1.3, .95);

  // ---------- 虹の楽園の飾り ----------
  const gx = 2400 * S, gz = 660 * S;
  const arch = new THREE.Group();
  RB.forEach((c, i) => { const t = new THREE.Mesh(new THREE.TorusGeometry(4.6 - i * .45, .22, 4, 16, Math.PI), new THREE.MeshBasicMaterial({ color: c })); arch.add(t); });
  arch.position.set(gx, 0, gz); arch.rotation.y = Math.PI / 2; world.add(arch);
  const fount = new THREE.Group(); fount.add(mesh(new THREE.CylinderGeometry(1.6, 1.8, .5, 10), new THREE.MeshLambertMaterial({ color: '#f8f0ff' }), 0, .25, 0), mesh(new THREE.CylinderGeometry(1.3, 1.3, .2, 10), new THREE.MeshLambertMaterial({ color: '#7ad0ff' }), 0, .5, 0), mesh(new THREE.CylinderGeometry(.2, .25, 1.6, 6), new THREE.MeshLambertMaterial({ color: '#f8f0ff' }), 0, 1.1, 0));
  fount.position.set(2180 * S, 0, 690 * S); world.add(fount);
  // 入口の柵(解放されると消える)
  const fenceM = new THREE.MeshLambertMaterial({ color: '#8a7a9a' });
  for (let k = -3; k <= 3; k++) out.fence.add(mesh(new THREE.BoxGeometry(.25, 2.2, .25), fenceM, 1820 * S, 1.1, 600 * S + k * .7));
  out.fence.add(mesh(new THREE.BoxGeometry(.2, .3, 4.6), fenceM, 1820 * S, 1.8, 600 * S), mesh(new THREE.BoxGeometry(.2, .3, 4.6), fenceM, 1820 * S, .7, 600 * S));
  const q = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.6), new THREE.MeshBasicMaterial({ map: tex(signCanvas('???', '#5a3a7a', '#ffe14a')), side: THREE.DoubleSide })); q.position.set(1818 * S, 3, 600 * S); q.rotation.y = Math.PI / 2; out.fence.add(q);
  world.add(out.fence);

  // ---------- マス ----------
  const sqGeo = new THREE.CylinderGeometry(.9, .95, .22, 20);
  const topMats = {}, sideMats = {};
  const topMat = (t) => topMats[t] || (topMats[t] = new THREE.MeshLambertMaterial({ map: tex(squareCanvas(t)) }));
  const sideMat = (t) => sideMats[t] || (sideMats[t] = new THREE.MeshLambertMaterial({ color: t === 'station' ? '#9aa8c0' : '#f4f0e6' }));
  // つなぎの道(マリオパーティ風の白い帯)
  const link = new Batch(), linkP = new Batch(), linkB = new Batch(); const cL = new THREE.Color('#fff8e8'), cLp = new THREE.Color('#ffd0f0');
  const done = new Set();
  for (const n of nodes) for (const m of n.adjAll) {
    const k = Math.min(n.id, m) + ':' + Math.max(n.id, m); if (done.has(k)) continue; done.add(k);
    const a = nodes[m]; const L = Math.hypot(a.wx - n.wx, a.wz - n.wz), ux = (a.wx - n.wx) / L, uz = (a.wz - n.wz) / L, nx = uz * .22, nz = -ux * .22;
    const B = (n.br || a.br) ? linkB : (n.par || a.par) ? linkP : link;
    B.quad([n.wx - nx, .07, n.wz - nz], [a.wx - nx, .07, a.wz - nz], [a.wx + nx, .07, a.wz + nz], [n.wx + nx, .07, n.wz + nz], [0, 1, 0], null, (n.par || a.par || n.br || a.br) ? cLp : cL);
  }
  world.add(link.mesh(vmat)); out.paradise.add(linkP.mesh(vmat)); out.bridge.add(linkB.mesh(vmat));
  for (const n of nodes) {
    const m = new THREE.Mesh(sqGeo, [sideMat(n.type), topMat(n.type), sideMat(n.type)]);
    m.position.set(n.wx, .13, n.wz); m.rotation.y = -Math.PI / 2;
    (n.br ? out.bridge : n.par ? out.paradise : world).add(m); out.sq[n.id] = m;
  }
  out.paradise.visible = false; out.bridge.visible = false;
  world.add(out.paradise, out.bridge);
  out.topMat = topMat; out.world = world;
  return out;
}
function mesh(geo, mat, x, y, z) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); return m; }
function pick(r, a) { return a[Math.floor(r() * a.length)]; }
