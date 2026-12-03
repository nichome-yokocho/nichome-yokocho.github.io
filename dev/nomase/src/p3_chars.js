//  ボトル・キャラクター
// ---------------------------------------------------------------------
const BOTTLE_BODY = new THREE.CylinderGeometry(0.1, 0.1, 0.32, 10);
const BOTTLE_NECK = new THREE.CylinderGeometry(0.035, 0.06, 0.16, 8);
const bottleMats = {};
function bottleMat(color) {
  if (!bottleMats[color]) bottleMats[color] = toon(color, { emissive: color, emissiveIntensity: 0.35 });
  return bottleMats[color];
}
function makeBottle(color) {
  const g = new THREE.Group();
  const m = bottleMat(color);
  const b = new THREE.Mesh(BOTTLE_BODY, m); g.add(b);
  const n = new THREE.Mesh(BOTTLE_NECK, m); n.position.y = 0.24; g.add(n);
  return g;
}

// キャラの見た目(プレイヤーが選べるのは5種類)
const LOOKS = {
  normal: { name: '普通の人', emoji: '🙂', desc: 'クセのない万能タイプ', shirt: 0x37d6e0, skin: 0xffd2b0, hair: 0x2a2030, style: 'normal', bw: 1.0 },
  gachi: { name: 'ガチムチお兄さん', emoji: '💪', desc: '広い背中が頼もしい', shirt: 0xff5d5d, skin: 0xe8a878, hair: 0x1a1418, style: 'buzz', bw: 1.32 },
  hosomacho: { name: '細マッチョ大学生', emoji: '🏃', desc: 'タンクトップの体育会系', shirt: 0xf4f4f4, skin: 0xd89a6a, hair: 0x5a3a22, style: 'spiky', bw: 1.04 },
  suit: { name: 'スーツリーマン', emoji: '👔', desc: '仕事帰りのサラリーマン', shirt: 0x2a3456, skin: 0xffe0c8, hair: 0x1a1a22, style: 'suit', bw: 1.0, legs: 0x262c40 },
  drag: { name: 'ドラァグクイーン', emoji: '👑', desc: '盛り髪とドレスの女王', shirt: 0x2a1a3a, skin: 0xffe8d8, hair: 0xfff0a0, style: 'wig', bw: 1.0 },
  maegami: { name: '前髪くん', shirt: 0xb48bff, skin: 0xffe0c8, hair: 0x6b4a3a, style: 'bangs', bw: 0.82 },
  mama: { name: 'ミミママ', shirt: 0xff7cd0, skin: 0xffd8c0, hair: 0xb04bd6, style: 'mama', bw: 1.08 },
  hige: { name: 'ヒゲ熊さん', shirt: 0x5a7a3a, skin: 0xd89a6a, hair: 0x2a1e16, style: 'beard', bw: 1.4 },
  megane: { name: 'メガネ先輩', shirt: 0x3a5aa8, skin: 0xffe0c8, hair: 0x1a1a22, style: 'glasses', bw: 0.95 },
};
const PLAYABLE = ['normal', 'gachi', 'hosomacho', 'suit', 'drag'];
const CPU_ROSTER = [['gachi', 'ガチムチ兄さん'], ['maegami', '前髪くん'], ['mama', 'ミミママ'], ['hige', 'ヒゲ熊さん'], ['suit', 'スーツ部長'], ['hosomacho', '筋トレ大学生'], ['drag', 'ドラァグのルル'], ['megane', 'メガネ先輩'], ['gachi', 'タンクトップ兄貴'], ['maegami', '韓国風くん']];
const SLOT_COLORS = [0x37f0ff, 0xff6a6a, 0xc49bff, 0xff8ad8, 0x9ad86a, 0x6a9aff, 0xffd24d, 0xff9a3a, 0x4affc0, 0xe0e0e0];
const lookDef = (look, slot, name) => ({ ...(LOOKS[look] || LOOKS.normal), look: LOOKS[look] ? look : 'normal', color: SLOT_COLORS[slot % SLOT_COLORS.length], name: name || (LOOKS[look] || LOOKS.normal).name });

const CAPS = { leg: new THREE.CapsuleGeometry(0.14, 0.3, 4, 8), arm: new THREE.CapsuleGeometry(0.11, 0.36, 4, 8) };
function makeChar(o) {
  const g = new THREE.Group(); g.rotation.order = 'YXZ';
  const inner = new THREE.Group(); g.add(inner);
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 0.42, 4, 12), toon(o.shirt));
  body.position.y = 0.92; body.scale.set(o.bw, 1, 0.8 + (o.bw - 1) * 0.5); inner.add(body);
  const legM = toon(o.legs || 0x2c2848);
  const legs = [-1, 1].map((s) => {
    const p = new THREE.Group(); p.position.set(s * 0.18 * o.bw, 0.55, 0);
    const l = new THREE.Mesh(CAPS.leg, legM); l.position.y = -0.27; p.add(l); inner.add(p); return p;
  });
  const skinM = toon(o.skin);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.44, 20, 16), skinM); head.position.y = 1.78; inner.add(head);
  const eyeM = new THREE.MeshBasicMaterial({ color: 0x1a1020 });
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), eyeM); e.position.set(s * 0.15, 0.04, 0.4); e.scale.y = 1.4; head.add(e); }
  const cheekM = new THREE.MeshBasicMaterial({ color: 0xff3d6e, transparent: true, opacity: 0, depthWrite: false });
  for (const s of [-1, 1]) { const c = new THREE.Mesh(new THREE.CircleGeometry(0.09, 12), cheekM); c.position.set(s * 0.25, -0.08, 0.375); c.rotation.y = s * 0.55; head.add(c); }
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.018, 6, 10, Math.PI), eyeM); mouth.position.set(0, -0.12, 0.41); mouth.rotation.z = Math.PI; head.add(mouth);
  const hairM = toon(o.hair);
  const cap = (r, col, thetaLen = Math.PI * 0.42) => new THREE.Mesh(new THREE.SphereGeometry(r, 18, 10, 0, Math.PI * 2, 0, thetaLen), col);
  if (o.style === 'buzz') { const h = cap(0.455, hairM, Math.PI * 0.38); h.rotation.x = -0.18; head.add(h); }
  if (o.style === 'bangs') {
    const h = cap(0.47, hairM, Math.PI * 0.5); h.rotation.x = -0.1; head.add(h);
    const f = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.2, 0.2), hairM); f.position.set(0.04, 0.2, 0.33); f.rotation.set(0.35, 0, -0.18); head.add(f);
  }
  if (o.style === 'mama') {
    const h = new THREE.Mesh(new THREE.SphereGeometry(0.56, 16, 12), hairM); h.position.set(0, 0.18, -0.14); h.scale.set(1.05, 0.95, 0.9); head.add(h);
    const boa = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.13, 8, 18), toon(0xffe14f)); boa.position.y = 1.34; boa.rotation.x = Math.PI / 2; inner.add(boa);
    const lip = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff2d6a })); lip.position.set(0, -0.13, 0.41); lip.scale.set(1.6, 0.8, 0.6); head.add(lip);
  }
  if (o.style === 'normal') {
    const h = cap(0.465, hairM, Math.PI * 0.44); h.rotation.x = -0.15; head.add(h);
    const hood = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.1, 8, 16), toon(o.shirt)); hood.position.set(0, 1.36, -0.08); hood.rotation.x = Math.PI / 2 - 0.3; inner.add(hood);
  }
  if (o.style === 'suit') {
    const h = cap(0.462, hairM, Math.PI * 0.42); h.rotation.set(-0.12, 0, 0.12); head.add(h);
    const sh = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.42, 0.04), toon(0xf4f4f4)); sh.position.set(0, 1.08, 0.33 * o.bw); inner.add(sh);
    const tie = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.36, 0.05), toon(0xc8283a)); tie.position.set(0, 1.04, 0.35 * o.bw); inner.add(tie);
    const bag = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.32, 0.1), toon(0x2a1a12)); bag.position.set(-0.62, 0.62, 0); inner.add(bag);
  }
  if (o.style === 'beard') {
    const h = cap(0.455, hairM, Math.PI * 0.36); h.rotation.x = -0.2; head.add(h);
    const bd = new THREE.Mesh(new THREE.SphereGeometry(0.36, 14, 10, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55), hairM); bd.position.set(0, -0.08, 0.08); bd.scale.set(1.05, 1.1, 1); head.add(bd);
  }
  if (o.style === 'glasses') {
    const h = cap(0.47, hairM, Math.PI * 0.46); h.rotation.x = -0.12; head.add(h);
    const gm = new THREE.MeshBasicMaterial({ color: 0x111111 });
    for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.022, 6, 14), gm); r.position.set(s * 0.15, 0.05, 0.42); head.add(r); }
    const br = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.02, 0.02), gm); br.position.set(0, 0.06, 0.43); head.add(br);
  }
  if (o.style === 'spiky') {
    for (let k = 0; k < 9; k++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.3, 5), hairM); const a = (k / 9) * Math.PI * 2; c.position.set(Math.sin(a) * 0.25, 0.36, Math.cos(a) * 0.22 - 0.04); c.rotation.set(Math.cos(a) * 0.5, 0, -Math.sin(a) * 0.5); head.add(c); }
    const h = cap(0.45, hairM, Math.PI * 0.34); head.add(h);
  }
  if (o.style === 'wig') {
    const h = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 12), hairM); h.position.set(0, 0.38, -0.08); h.scale.set(1.1, 1.5, 1.0); head.add(h);
    for (const s of [-1, 1]) { const c = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), hairM); c.position.set(s * 0.42, -0.1, -0.1); c.scale.y = 1.6; head.add(c); }
    const lip = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), new THREE.MeshBasicMaterial({ color: 0xd8106a })); lip.position.set(0, -0.13, 0.41); lip.scale.set(1.6, 0.8, 0.6); head.add(lip);
    const gown = new THREE.Mesh(new THREE.ConeGeometry(0.6, 0.9, 14), toon(0xd8306a)); gown.position.y = 0.55; inner.add(gown);
  }
  if (o.style === 'cap') {
    const cm = toon(o.cap);
    const h = cap(0.47, cm, Math.PI * 0.45); head.add(h);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.05, 14, 1, false, -Math.PI / 2, Math.PI), cm); brim.position.set(0, 0.17, 0.3); brim.scale.z = 1.3; head.add(brim);
  }
  const armM = toon(o.shirt);
  const arms = [-1, 1].map((s) => {
    const p = new THREE.Group(); p.position.set(s * (0.42 * o.bw + 0.06), 1.22, 0);
    const a = new THREE.Mesh(CAPS.arm, armM); a.position.y = -0.24; p.add(a);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), skinM); hand.position.y = -0.5; p.add(hand);
    inner.add(p); return p;
  });
  const bottle = makeBottle(DRINKS.beer.color); bottle.position.set(0, -0.56, 0.05); bottle.rotation.x = Math.PI * 0.85; arms[1].add(bottle);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.75, 32), new THREE.MeshBasicMaterial({ color: o.color, transparent: true, opacity: 0.85, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.04; g.add(ring);
  const buffRing = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.05, 6, 32), new THREE.MeshBasicMaterial({ color: 0xffe14f }));
  buffRing.rotation.x = Math.PI / 2; buffRing.position.y = 0.5; buffRing.visible = false; g.add(buffRing);
  const crown = new THREE.Group();
  const gold = toon(0xffd21f, { emissive: 0xffa000, emissiveIntensity: 0.5 });
  const cb = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.26, 0.2, 10, 1, true), gold); crown.add(cb);
  for (let k = 0; k < 5; k++) { const sp = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.2, 6), gold); const a = k / 5 * Math.PI * 2; sp.position.set(Math.sin(a) * 0.27, 0.18, Math.cos(a) * 0.27); crown.add(sp); }
  crown.position.y = 2.42; crown.visible = false; inner.add(crown);
  const launcher = new THREE.Group();
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 1.3, 10), toon(0x4a5a3a)); tube.rotation.x = Math.PI / 2; launcher.add(tube);
  const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.13, 0.18, 10), toon(0xd8402a)); tip.rotation.x = Math.PI / 2; tip.position.z = 0.7; launcher.add(tip);
  launcher.position.set(0.25 * o.bw, 1.45, -0.42); launcher.rotation.x = -0.5; launcher.visible = false; inner.add(launcher);
  scene.add(g);
  return { g, launcher, crown, inner, body, head, skinM, skin: new THREE.Color(o.skin), cheekM, arms, legs, bottle, ring, buffRing };
}

// ---------------------------------------------------------------------
