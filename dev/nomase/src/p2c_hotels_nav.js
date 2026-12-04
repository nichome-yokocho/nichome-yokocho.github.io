// ---------------------------------------------------------------------
//  ホテルの入口(床の円に入ると休憩)・縦の大看板・空室/満室
// ---------------------------------------------------------------------
const hotelVTex = (name) => canvasTex(128, 960, (g) => {
  g.fillStyle = '#1a0612'; g.fillRect(0, 0, 128, 960);
  g.strokeStyle = '#ff4fb8'; g.lineWidth = 6; glowText(g, '#ff4fb8', 16, () => g.strokeRect(8, 8, 112, 944));
  g.fillStyle = '#ffd1ec'; g.textAlign = 'center'; g.textBaseline = 'middle';
  glowText(g, '#ff4fb8', 18, () => { g.font = `900 34px ${FONT}`; g.fillText('HOTEL', 64, 60); });
  g.fillStyle = '#fff'; glowText(g, '#ff7ad0', 16, () => vText(g, name.replace('HOTEL ', ''), 64, 470, 640, 92, FONT_M, '900', 96));
  g.fillStyle = '#ff4fb8'; glowText(g, '#ff4fb8', 14, () => { g.font = `900 64px ${FONT}`; g.fillText('♥', 64, 880); });
});
const statusTex = (txt, col) => canvasTex(128, 64, (g) => {
  g.fillStyle = '#140a20'; g.fillRect(0, 0, 128, 64); g.fillStyle = col; g.font = `900 40px ${FONT}`;
  g.textAlign = 'center'; g.textBaseline = 'middle'; glowText(g, col, 12, () => g.fillText(txt, 64, 34));
});
const TEX_OPEN = statusTex('空室', '#6bff9e'), TEX_FULL = statusTex('満室', '#ff4f4f');
for (const h of HOTELS) buildHotelVisual(h);
// ox:ステージの入れ物のずれ(新宿駅ステージは離れた所に作る)
function buildHotelVisual(h, ox = 0) {
  if (!h.park) { h.zx = h.x + h.nx * 1.15; h.zz = h.z + h.nz * 1.15; }
  if (h.zy === undefined) h.zy = surfaceAt(h.zx, h.zz, 1);
  const zx = h.zx - ox;
  const rot = Math.atan2(h.nx, h.nz);
  h.status = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.45), new THREE.MeshBasicMaterial({ map: TEX_OPEN }));
  if (h.park) { h.status.position.set(h.sign.x - ox, h.sign.y, h.sign.z); h.status.rotation.y = h.sign.ry; }
  else h.status.position.set(h.x + h.nx * 0.07 - h.nz * 1.6, 2.2, h.z + h.nz * 0.07 + h.nx * 1.6);
  if (!h.park) h.status.rotation.y = rot;
  scene.add(h.status);
  if (h.vsign) {
    const t = hotelVTex(h.name), m = new THREE.MeshBasicMaterial({ map: t });
    for (const s of [1, -1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 11.25), m); p.position.set(h.vsign.x + h.vsign.rx * s * 0.17, SHOP_H + 6.4, h.vsign.z + h.vsign.rz * s * 0.17); p.rotation.y = Math.atan2(h.vsign.rx * s, h.vsign.rz * s); scene.add(p); }
    const fr = new THREE.Mesh(new THREE.BoxGeometry(h.nx ? 1.5 : 0.3, 11.4, h.nz ? 1.5 : 0.3), new THREE.MeshLambertMaterial({ color: 0x2a1a24 })); fr.position.set(h.vsign.x, SHOP_H + 6.4, h.vsign.z); scene.add(fr);
  }
  h.ring = new THREE.Mesh(new THREE.RingGeometry(0.75, 1.0, 32), new THREE.MeshBasicMaterial({ color: 0xff4fb8, transparent: true, opacity: 0.8, depthWrite: false }));
  h.ring.rotation.x = -Math.PI / 2; h.ring.position.set(zx, h.zy + 0.04, h.zz); scene.add(h.ring);
  h.fill = new THREE.Mesh(new THREE.CircleGeometry(0.75, 24), new THREE.MeshBasicMaterial({ color: 0xff4fb8, transparent: true, opacity: 0.2, depthWrite: false }));
  h.fill.rotation.x = -Math.PI / 2; h.fill.position.set(zx, h.zy + 0.035, h.zz); scene.add(h.fill);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 3.5, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0xff4fb8, transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
  beam.position.set(zx, h.zy + 1.75, h.zz); scene.add(beam); h.beam = beam;
  h.wasFull = false;
}
function updateHotelVisuals(t) {
  for (const h of HOTELS) {
    const full = h.closed > 0;
    if (full !== h.wasFull) { h.status.material.map = full ? TEX_FULL : TEX_OPEN; h.status.material.needsUpdate = true; h.wasFull = full; }
    h.ring.material.color.set(full ? 0x777788 : 0xff4fb8);
    h.ring.material.opacity = full ? 0.35 : 0.6 + Math.sin(t * 4) * 0.25;
    h.fill.material.opacity = full ? 0.05 : 0.2;
    h.beam.visible = !full;
  }
}

// ---------------------------------------------------------------------
//  移動の目印(CPUの道案内):交差点+歩道橋+広場
// ---------------------------------------------------------------------
const NODES = [];
const addNode = (x, z, y = 0) => { const n = { x, z, y, n: [], id: NODES.length }; NODES.push(n); return n; };
const link = (a, b) => { a.n.push(b); b.n.push(a); };
const GRIDN = [];
for (let i = 0; i < XR.length; i++) { GRIDN[i] = []; for (let j = 0; j < ZR.length; j++) GRIDN[i][j] = addNode(XR[i].c, ZR[j].c, 0); }
for (let i = 0; i < XR.length; i++) for (let j = 0; j < ZR.length; j++) {
  if (i + 1 < XR.length) link(GRIDN[i][j], GRIDN[i + 1][j]);
  if (j + 1 < ZR.length) link(GRIDN[i][j], GRIDN[i][j + 1]);
}
{
  const B = BRIDGE, T = B.top, sz = (B.sBand[0] + B.sBand[1]) / 2, nz = (B.nBand[0] + B.nBand[1]) / 2;
  const sBot = addNode(-27, sz, 0), sTop = addNode(B.x0 - 0.6, sz, T), sLand = addNode(-14, sz, T), mid = addNode(-14, -80, T);
  const nLand = addNode(-14, nz, T), nTop = addNode(B.x0 - 0.6, nz, T), nBot = addNode(-27, nz, 0);
  link(GRIDN[1][0], sBot); link(sBot, sTop); link(sTop, sLand); link(sLand, mid); link(mid, nLand); link(nLand, nTop); link(nTop, nBot); link(nBot, GRIDN[1][0]);
  const wBot = addNode(3.6, 28, SW_H), wTop = addNode(8.4, 28, PLAZA.h), pc = addNode(11, 26.5, PLAZA.h), s2Top = addNode(12, 29.4, PLAZA.h), s2Bot = addNode(12, 34.2, 0);
  link(GRIDN[2][2], wBot); link(GRIDN[2][3], wBot); link(wBot, wTop); link(wTop, pc); link(pc, s2Top); link(s2Top, s2Bot); link(s2Bot, GRIDN[2][3]); link(s2Bot, GRIDN[3][3]);
  // 角ビルと連絡橋
  const U = [];
  for (const c of CORNERS) {
    const Wp = (a, b, y) => addNode(c.xOpen - c.ox * a, c.zOpen - c.oz * b, y);
    const g = Wp(2.5, 2.5, 0), s0 = Wp(0.6, 6.1, 0), s1 = Wp(6.5, 6.1, 4.5), l = Wp(6.8, 4.4, 4.6), u = Wp(2.5, 2.5, 4.6);
    const dOut = Wp(-1.4, 3.3, 0), dIn = Wp(1.2, 3.3, 0), eOut = Wp(3.3, -1.4, 0), eIn = Wp(3.3, 1.2, 0);
    link(GRIDN[2][2], dOut); link(dOut, dIn); link(dIn, g); link(GRIDN[2][2], eOut); link(eOut, eIn); link(eIn, g); link(g, s0); link(s0, s1); link(s1, l); link(l, u); U.push(u);
  }
  const midW = (w) => addNode((w.x0 + w.x1) / 2, (w.z0 + w.z1) / 2, 4.6);
  const [nwU, neU, swU, seU] = U, [wN, wS, wW, wE] = SKYWALKS.map(midW);
  link(nwU, wN); link(wN, neU); link(swU, wS); link(wS, seU); link(nwU, wW); link(wW, swU); link(neU, wE); link(wE, seU);
  var SKY_NODES = [wN, wS, wW, wE];
  NODES.special = { deck: mid, plaza: pc, sky: SKY_NODES };
}
buildParkNodes();
const losNav = (a, b) => los3(a.x, a.y + 1.0, a.z, b.x, b.y + 1.0, b.z, 0.5) && los3(a.x, a.y + 0.35, a.z, b.x, b.y + 0.35, b.z, 0.5);
function nearestNode(p) {
  let cands = NODES.filter((n) => Math.abs(n.y - (p.y || 0)) < 1.3).map((n) => [n, Math.hypot(n.x - p.x, n.z - p.z)]).sort((a, b) => a[1] - b[1]);
  if (!cands.length || cands[0][1] > 40) cands = NODES.map((n) => [n, Math.hypot(n.x - p.x, n.z - p.z, (n.y - (p.y || 0)) * 2)]).sort((a, b) => a[1] - b[1]);
  for (const [n] of cands.slice(0, 8)) if (losNav(p, n)) return n;
  return (cands[0] || [NODES[0]])[0];
}
// 途中の床の高さが同じか(階段の穴や段差を飛ばして近道しないように)
function flatTo(a, b) {
  const dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz), n = Math.max(2, Math.ceil(L / 0.7)), px = L ? -dz / L * 0.45 : 0, pz = L ? dx / L * 0.45 : 0, y = b.y || 0;
  for (let k = 1; k < n; k++) {
    const t = k / n, x = a.x + dx * t, z = a.z + dz * t;
    for (const s of [0, 1, -1]) if (Math.abs(surfaceAt(x + px * s, z + pz * s, y + 0.5) - y) > 0.45) return false;
  }
  return true;
}
function findPath(from, to) {
  const s = nearestNode(from), g = nearestNode(to);
  const dist = new Map([[s, 0]]), prev = new Map(), open = [s], done = new Set();
  while (open.length) {
    open.sort((a, b) => dist.get(a) - dist.get(b));
    const u = open.shift();
    if (u === g) break;
    done.add(u);
    for (const v of u.n) {
      if (done.has(v)) continue;
      const nd = dist.get(u) + Math.hypot(u.x - v.x, u.z - v.z, (u.y - v.y) * 2);
      if (!dist.has(v) || nd < dist.get(v)) { dist.set(v, nd); prev.set(v, u); if (!open.includes(v)) open.push(v); }
    }
  }
  const path = [];
  let c = g;
  while (c) { path.unshift({ x: c.x, z: c.z, y: c.y }); c = prev.get(c); }
  path.push({ x: to.x, z: to.z, y: to.y || 0 });
  return path;
}
// 車道の上のランダムな地点(アイテムを置く場所)
const CARRIAGES = [];
for (const r of XR) CARRIAGES.push({ x0: r.c - r.w / 2 + r.sw + 0.8, x1: r.c + r.w / 2 - r.sw - 0.8, z0: BOUND.z0 + 3, z1: 85 });
for (const r of ZR) CARRIAGES.push({ x0: BOUND.x0 + 3, x1: BOUND.x1 - 3, z0: r.c - r.w / 2 + r.sw + 0.8, z1: r.c + r.w / 2 - r.sw - 0.8 });
const randomRoadPoint = () => STAGE.roadPoint();
function cityRoadPoint() {
  if (Math.random() < 0.38) return parkPoint();
  if (Math.random() < 0.1) { const k = Math.random(); return k < 0.33 ? { x: -14, z: rand(-84, -76), y: BRIDGE.top } : k < 0.66 ? { x: rand(9, 14), z: rand(25, 28), y: PLAZA.h } : (() => { const w = SKYWALKS[(Math.random() * 4) | 0]; return { x: (w.x0 + w.x1) / 2, z: (w.z0 + w.z1) / 2, y: 4.6 }; })(); }
  for (let k = 0; k < 60; k++) {
    const r = CARRIAGES[(Math.random() * CARRIAGES.length) | 0];
    const x = rand(r.x0, r.x1), z = rand(r.z0, r.z1);
    if (volsIn(x - 1.2, x + 1.2, z - 1.2, z + 1.2).some((v) => v.top > 0.3 && v.tag !== 'deck' && inRect(x, z, v, 1.0))) continue;
    if (inRect(x, z, BRIDGE, 1) && Math.random() < 0.5) continue;
    return { x, z, y: 0 };
  }
  return { x: 0, z: -2, y: 0 };
}
endStage();
