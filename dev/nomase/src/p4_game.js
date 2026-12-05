
// =====================================================================
//  ゲーム本体
// =====================================================================
const G = {
  mode: 'title', t: 0, countdown: 0, diff: 'normal', fighters: [], projs: [], items: [], itemTimer: 0,
  lastOrder: false, camYaw: 0, camPitch: -0.12, over: false, me: null, myIdx: 0, shake: 0,
  event: { id: null, t: 0, king: -1 }, nextEvent: EVENT_FIRST, lastEventId: null,
  myRank: 0, resultT: 0, matchEnded: false, spectating: false, projSeq: 1, itemSeq: 1,
  ui: { cd: 0, lo: false, ev: null }, aim: null,
};
window.__game = G;
const tagsEl = $('tags');
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const cleanName = (s) => String(s || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 8);
const hex = (c) => '#' + c.toString(16).padStart(6, '0');
const dist2 = (a, b) => (a.x - b.x) ** 2 + (a.z - b.z) ** 2;
const fwdOf = (yaw) => ({ x: Math.sin(yaw), z: Math.cos(yaw) });
const rightOf = (yaw) => ({ x: -Math.cos(yaw), z: Math.sin(yaw) });
function lerpAngle(a, b, t) { return a + angDiff(a, b) * Math.min(1, t); }
const easeOut = (t) => 1 - (1 - t) * (1 - t);

class Fighter {
  constructor(def, idx, ctrl, human, name) {
    this.def = def; this.idx = idx; this.ctrl = ctrl; this.human = human;
    this.name = name || def.name;
    this.model = makeChar(def);
    this.pos = { x: 0, y: 0, z: 0, vy: 0 }; this.vel = { x: 0, z: 0 }; this.yaw = 0; this.net = null;
    this.drunk = 0; this.alive = true; this.cd = 0; this.lastHit = -99; this.lastHitBy = null; this.lastDrink = 'beer';
    this.weapon = 'beer'; this.ammo = Infinity; this.ukon = 0; this.kills = 0; this.hits = 0; this.diedAt = 0;
    this.hidden = false; this.hotelT = 0; this.hotel = null; this.aimT = 0; this.rockets = 0; this.rcd = 0; this.lastKoT = -99; this.chami = 0; this.stam = STAMINA; this.runT = 9; this.running = false;
    this.walk = rand(0, 6); this.throwAnim = 0; this.koT = 0; this.seed = rand(0, 10); this.flash = 0;
    this.cmd = null;
    this.ai = null; if (ctrl === 'cpu') this.makeAI();
    this.tag = document.createElement('div'); this.tag.className = 'tag';
    tagsEl.appendChild(this.tag); this.renderTag();
  }
  makeAI() { this.ai = { path: [], think: 0, goal: null, goalType: null, strafe: 1, strafeT: 0, react: 0, target: null, stuckT: 0, lastPos: { x: this.pos.x, z: this.pos.z }, repath: 0, seen: null }; }
  renderTag() {
    this.tag.className = 'tag';
    this.tag.innerHTML = `<span style="color:${hex(this.def.color)}">${esc(this.name)}</span><i><s></s></i>`;
    this.tagBar = this.tag.querySelector('s');
  }
  setWeapon(id) { this.weapon = id; this.ammo = DRINKS[id].ammo; }
  setBottle(id) {
    if (this.model.bottleId === id) return;
    this.model.bottleId = id;
    const old = this.model.bottle, parent = old.parent;
    const nb = makeBottle(DRINKS[id].color); nb.position.copy(old.position); nb.rotation.copy(old.rotation);
    if (id === 'tequila') nb.scale.set(0.8, 0.8, 0.8);
    if (id === 'champagne') nb.scale.set(1.15, 1.3, 1.15);
    parent.remove(old); parent.add(nb); this.model.bottle = nb;
  }
  dispose() { scene.remove(this.model.g); this.tag.remove(); }
}
const drinkOf = (f) => (G.event.id === 'champ' ? 'champagne' : f.weapon);
const targetable = (f) => f.alive && !f.hidden;
const chest = (f) => ({ x: f.pos.x, y: f.pos.y + 1.25, z: f.pos.z });
const eye = (f) => ({ x: f.pos.x, y: f.pos.y + 1.8, z: f.pos.z });
const canSee = (a, b) => los3(a.x, a.y, a.z, b.x, b.y, b.z);

// ---------------------------------------------------------------------
//  アイテム
// ---------------------------------------------------------------------
function weightedItem(drinksOnly = false) {
  const keys = ITEM_IDS.filter((k) => !drinksOnly || ITEMS[k].kind === 'drink'), tot = keys.reduce((s, k) => s + ITEMS[k].w, 0);
  let r = Math.random() * tot;
  for (const k of keys) { r -= ITEMS[k].w; if (r <= 0) return k; }
  return keys[0];
}
function itemLabelTex(text, col) {
  return canvasTex(256, 64, (g) => {
    g.fillStyle = 'rgba(20,10,40,.8)'; g.beginPath(); g.roundRect ? g.roundRect(4, 8, 248, 48, 24) : g.rect(4, 8, 248, 48); g.fill();
    g.strokeStyle = col; g.lineWidth = 4; g.stroke();
    g.fillStyle = '#fff'; g.font = `900 28px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 128, 33, 230);
  });
}
const itemTexCache = {};
function spawnItem(type, at, id) {
  const p = at || randomRoadPoint();
  const y = p.y !== undefined ? surfaceAt(p.x, p.z, p.y + 0.3) : surfaceAt(p.x, p.z, 0.3);
  const g = new THREE.Group(); g.position.set(p.x, y, p.z);
  const info = ITEMS[type];
  const col = info.kind === 'drink' ? DRINKS[type].color : type === 'ukon' ? 0xffd21f : type === 'rocket' ? 0xff5a3a : type === 'present' ? 0xff3a5a : type === 'chamisul' ? 0x5fd08a : 0x6fc8ff;
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.75, 28), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.85, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.05; g.add(ring);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 2.4, 16, 1, true), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
  beam.position.y = 1.2; g.add(beam);
  const holder = new THREE.Group(); holder.position.y = 0.9; g.add(holder);
  if (info.kind === 'drink') {
    const b = makeBottle(col); b.scale.setScalar(2.2); b.position.y = -0.3; holder.add(b);
    if (type === 'champagne') { for (const s of [-1, 1]) { const b2 = makeBottle(col); b2.scale.setScalar(1.5); b2.position.set(s * 0.38, -0.35, 0); holder.add(b2); } }
  } else if (type === 'rocket') {
    const r = makeRocketMesh(0xf2a531); r.scale.setScalar(1.3); r.rotation.x = -0.6; holder.add(r);
  } else if (type === 'chamisul') {
    const b = makeBottle(0x5fd08a); b.scale.setScalar(2.4); b.position.y = -0.3; holder.add(b);
    const lb = new THREE.Mesh(new THREE.CylinderGeometry(0.245, 0.245, 0.3, 12), toon(0xf4f4f4)); lb.position.y = -0.3; holder.add(lb);
  } else if (type === 'present') {
    holder.add(new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.6, 0.7), toon(0xe8303a)));
    holder.add(new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.62, 0.16), toon(0xffe14f)));
    holder.add(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.62, 0.72), toon(0xffe14f)));
  } else if (type === 'ukon') {
    holder.add(new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.46, 14), toon(0xffd21f, { emissive: 0xffa000, emissiveIntensity: 0.4 })));
    holder.add(new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.185, 0.14, 14), toon(0xff5d2a)));
  } else {
    holder.add(new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.5, 14), toon(0xa8e4ff, { transparent: true, opacity: 0.85, emissive: 0x3aa0ff, emissiveIntensity: 0.3 })));
    const capm = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.09, 10), toon(0x2f6bff)); capm.position.y = 0.32; holder.add(capm);
  }
  if (!itemTexCache[type]) itemTexCache[type] = itemLabelTex(info.label, '#' + new THREE.Color(col).getHexString());
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: itemTexCache[type], depthWrite: false }));
  sp.scale.set(2.0, 0.5, 1); sp.position.y = 1.8; g.add(sp);
  scene.add(g);
  const it = { id: id || G.itemSeq++, type, x: p.x, y, z: p.z, g, holder, t: rand(0, 6) };
  G.items.push(it);
  return it;
}
function removeItem(i) { scene.remove(G.items[i].g); G.items.splice(i, 1); }

// ---------------------------------------------------------------------
//  エフェクトの共有(ホストで起きたことをゲストにも伝える)
// ---------------------------------------------------------------------
function fx(ev) { applyFx(ev); if (NET.role === 'host') NET.outEv.push(ev); }
const nearMe = (x, z, r) => G.me && dist2({ x, z }, G.me.pos) < r * r;
const colName = (i) => { const f = G.fighters[i]; if (!f) return '?'; return `<span style="color:${hex(f.def.color)}">${f.idx === G.myIdx ? 'あなた' : esc(f.name)}</span>`; };
let dmgT = 0;
function applyFx(ev) {
  switch (ev.k) {
    case 'thr': if (nearMe(ev.x, ev.z, 24)) SFX.throw(); break;
    case 'rkt': if (nearMe(ev.x, ev.z, 40)) { noise(0.5, 0.18, 400, 0.6); tone(180, 0.4, 'sawtooth', 0.05, 0.5); } break;
    case 'boom': {
      const c = DRINKS[DRINK_IDS[ev.d]].color;
      burst(ev.x, ev.y + 0.5, ev.z, c, 40, 7); burst(ev.x, ev.y + 0.5, ev.z, 0xffe08a, 16, 5); puddle(ev.x, ev.z, c, 2.4, surfaceAt(ev.x, ev.z, ev.y + 0.5));
      shockwave(ev.x, ev.y, ev.z, c);
      const d = G.me ? Math.hypot(G.me.pos.x - ev.x, G.me.pos.z - ev.z) : 99;
      if (d < 60) { noise(0.9, 0.35 * (1 - d / 60) + 0.05, 160, 0.5); tone(70, 0.7, 'sine', 0.25 * (1 - d / 60), 0.5); }
      if (d < 14) G.shake = Math.max(G.shake, 0.4);
      break;
    }
    case 'fizz': burst(ev.x, ev.y + 0.3, ev.z, 0x999999, 12, 2); if (nearMe(ev.x, ev.z, 20)) tone(240, 0.25, 'square', 0.05, 0.4); break;
    case 'chami': if (nearMe(ev.x, ev.z, 20)) { tone(880, 0.08, 'triangle', 0.12); tone(1320, 0.14, 'triangle', 0.12, 1, 0.06); } break;
    case 'streak': feed(`🔥 ${colName(ev.i)} が${ev.n}連続で酔い潰した!`); break;
    case 'gift': if (ev.i === G.myIdx) feed(`🎁 中身は ${esc(ev.s)}!`); break;
    case 'hit': {
      const c = DRINKS[DRINK_IDS[ev.d]].color, y = ev.y || 0;
      burst(ev.x, y + 1.5, ev.z, c, 18, 3.2); puddle(ev.x, ev.z, c, 0.9, y);
      if (ev.i === G.myIdx) {
        G.shake = 0.25; SFX.hurt(); SFX.splash(1.2); $('flash').style.opacity = 1; setTimeout(() => ($('flash').style.opacity = 0), 90);
        if (ev.ox !== undefined) { const a = Math.atan2(ev.ox - ev.x, ev.oz - ev.z); $('dmg').style.transform = `rotate(${-angDiff(G.camYaw, a)}rad)`; $('dmg').style.opacity = 1; dmgT = 0.9; }
      } else if (nearMe(ev.x, ev.z, 24)) SFX.splash(0.7);
      const f = G.fighters[ev.i]; if (f) f.flash = 0.25;
      break;
    }
    case 'brk': {
      const c = DRINKS[DRINK_IDS[ev.d]].color;
      if (ev.g) { burst(ev.x, ev.y + 0.2, ev.z, c, 8, 2.2); puddle(ev.x, ev.z, c, 0.6, ev.y); if (nearMe(ev.x, ev.z, 16)) SFX.glass(0.35); }
      else { burst(ev.x, ev.y, ev.z, c, 10, 3); if (nearMe(ev.x, ev.z, 20)) SFX.glass(0.6); }
      break;
    }
    case 'pick':
      burst(ev.x, (ev.y || 0) + 1.0, ev.z, 0xffffff, 10, 2.5);
      if (ev.i === G.myIdx) { SFX.pick(); feed(`${ITEMS[ITEM_IDS[ev.t]].label.split(' ')[0]} をゲット!`); }
      break;
    case 'ko':
      feed(ev.a >= 0 && ev.a !== ev.b ? `${colName(ev.a)} が ${colName(ev.b)} を${DRINKS[DRINK_IDS[ev.d]].name}で酔い潰した!` : `${colName(ev.b)} が飲みすぎて酔い潰れた…`);
      { const f = G.fighters[ev.b]; if (f) { f.tag.className = 'tag ko'; f.tag.innerHTML = '💤'; if (nearMe(f.pos.x, f.pos.z, 30)) SFX.ko(); } }
      break;
    case 'hotelIn':
      feed(`${colName(ev.i)} が${esc(HOTELS[ev.h].name)}で休憩中…🏨`);
      if (ev.i === G.myIdx) SFX.beep(440);
      break;
    case 'hotelOut':
      burst(HOTELS[ev.h].zx, HOTELS[ev.h].zy + 1.2, HOTELS[ev.h].zz, 0xff9ad6, 16, 3);
      if (ev.i === G.myIdx) { SFX.pick(); feed('すっきり!酔いが0%になった✨'); }
      break;
    case 'king': feed(ev.ok ? `👑 王様 ${colName(ev.i)} が逃げ切った!酔い0%+テキーラ` : '👑 王様ゲーム終了'); break;
    case 'left': feed(`${colName(ev.i)} が帰った(ここからはCPUが代わりに参加)`); break;
    case 'out': if (ev.i === G.myIdx) onMyOut(ev.r); break;
    case 'end':
      G.matchEnded = true;
      if (G.mode === 'play' && !G.myRank && G.me && G.me.alive) onMyOut(1);
      refreshResultButtons();
      if (G.spectating) { G.spectating = false; showResult(); }
      break;
  }
}

// ---------------------------------------------------------------------
//  試合の開始・終了
// ---------------------------------------------------------------------
// ---------------------------------------------------------------------
//  ステージ(試合ごとにランダム)。最初の4か所のスタート地点は人間に毎回ランダムで割り当て、残りはCPUへ
// ---------------------------------------------------------------------
const OP = (x, z, yaw, y = 0) => ({ x: x + OX, z, yaw, y });
const KP = (x, z, yaw, y = 0) => ({ x: x + KX, z, yaw, y });
const GP = (x, z, yaw, y = 0) => ({ x: x + GX, z, yaw, y });
const STAGES = {
  city: {
    name: '二丁目の街', sub: '仲通り・二丁目大通り・新宿御苑',
    bound: { x0: -70, x1: 58, z0: -91, z1: 230 },
    spawns: [{ x: 0, z: -58, yaw: 0 }, { x: 0, z: 58, yaw: Math.PI }, { x: -40, z: 150, yaw: Math.PI / 2 }, { x: 28, z: -60, yaw: 0 },
      { x: -60, z: -20, yaw: Math.PI / 2 }, { x: 54, z: 15, yaw: -Math.PI / 2 }, { x: 30, z: 150, yaw: Math.PI }, { x: 41, z: 200, yaw: Math.PI }, { x: -4, z: 190, yaw: Math.PI }, { x: -28, z: 40, yaw: Math.PI }],
    events: ['happy', 'champ', 'king', 'tequila', 'full', 'rain', 'santa'],
    tequila: { x: 0, z: -2, y: 0 },
    items: () => [[{ x: 0, z: 40 }, 'highball'], [{ x: 0, z: -44 }, 'highball'], [{ x: -60, z: 6 }, 'champagne'], [{ x: 54, z: -30 }, 'champagne'], [{ x: 0, z: -2 }, 'water'], [{ x: -28, z: 20 }, 'ukon'], [{ x: 28, z: -20 }, 'highball'],
      [{ x: -14, z: -80, y: BRIDGE.top }, 'rocket'], [{ x: 12, z: 8.5, y: PLAZA.h }, 'tequila'], [{ x: -30, z: 145 }, 'rocket'], [{ x: 22, z: 196, y: 0.3 }, 'tequila'], [{ x: 46, z: 184, y: 3.5 }, 'rocket'],
      [{ x: 22, z: 130 }, 'champagne'], [{ x: -30, z: 200 }, 'highball'], [{ x: -64, z: 150 }, 'water'], [{ x: 54, z: 214 }, 'ukon'], [{ x: CORNERS[0].xOpen - 3, z: CORNERS[0].zOpen - 3, y: 4.6 }, 'chamisul']],
    roadPoint: () => cityRoadPoint(),
    special: () => NODES.special.park.concat([NODES.special.deck, NODES.special.plaza], NODES.special.sky),
  },
  station: {
    name: '新宿駅', sub: '4本のホーム・地下通路・LUMIREと屋上展望台',
    bound: { x0: OX - 26, x1: OX + 203, z0: -72, z1: 87 },
    spawns: [OP(165, -8, -Math.PI / 2), OP(-12, 10, -Math.PI / 2), OP(140, 40, Math.PI, SF2), OP(71, 20, Math.PI, SF2),
      OP(112, -40, Math.PI), OP(-12, 50, 0), OP(28, -S_LANE, -Math.PI / 2), OP(78, S_LANE, Math.PI / 2), OP(123.8, -50, 0, SF3), OP(36, -30, 0, SF2)],
    events: ['happy', 'champ', 'king', 'tequila', 'full', 'last', 'delay', 'lost'],
    tequila: { x: OX + 30, z: -S_LANE, y: 0 },
    items: () => [[OP(96, -45, 0, SF2), 'rocket'], [OP(120, 75, 0, TOPY), 'rocket'], [OP(46, 24, 0, SF2), 'chamisul'], [OP(21, -45, 0, SF2), 'tequila'], [OP(71, 45, 0, SF2), 'champagne'],
      [OP(28, -S_LANE, 0), 'highball'], [OP(78, S_LANE, 0), 'highball'], [OP(112, 20, 0), 'water'], [OP(-12, -20, 0), 'ukon'], [OP(136, 30, 0), 'champagne'], [OP(123.8, 50, 0, SF2), 'rocket'],
      [OP(50, -68.5, 0, SUG), 'tequila'], [OP(100, -68.5, 0, SUG), 'rocket'], [OP(170, 2, 0), 'highball'], [OP(52.5, -48, 0), 'water'], [OP(123.8, 10, 0, SF3), 'rocket'], [OP(134.1, -20, 0, SF3), 'chamisul'], [OP(-17, -60, 0), 'ukon']],
    roadPoint: () => stationRoadPoint(),
    special: () => [...S_SPECIAL.platform, ...S_SPECIAL.lum, ...S_SPECIAL.roof, ...S_SPECIAL.tun, S_SPECIAL.out1, S_SPECIAL.conc1, S_SPECIAL['conc-1']],
    zone: { id: 'last', in: (p) => onStationPlatform(p), nodes: () => S_SPECIAL.platform },
  },
  kabuki: {
    name: '歌舞伎町タワー', sub: '1〜7階・クレーンとガチャの迷路・映画館・展望フロア・シネシティ広場',
    bound: { x0: KX - 1, x1: KX + 112, z0: -6, z1: 86 },
    spawns: [KP(43, 52, Math.PI), KP(44, 60, Math.PI, KL(1)), KP(90, 30, Math.PI / 2), KP(44, 35, 0, KL(4)),
      KP(40, 26, 0, KL(2)), KP(40, 56, Math.PI, KL(3)), KP(71, 62, Math.PI / 2, KL(3)), KP(34.2, 50.5, 0, KL(6)), KP(56, 23, -Math.PI / 2), KP(23.5, 14.5, 0, KL(1))],
    events: ['happy', 'champ', 'king', 'tequila', 'full', 'black', 'gacha', 'movie', 'live'],
    tequila: { x: KX + 88, z: 30, y: 0 },
    items: () => [[KP(60, 23, 0), 'highball'], [KP(43, 52, 0), 'champagne'], [KP(88, 30, 0), 'highball'], [KP(104, 40, 0, 1.0), 'ukon'], [KP(23.5, 14.5, 0, KL(1)), 'chamisul'], [KP(40, 46, 0, KL(1)), 'highball'],
      [KP(56, 70, 0, KL(1)), 'tequila'], [KP(70, 18, 0, KL(1)), 'rocket'], [KP(40, 10, 0, KL(2)), 'rocket'], [KP(20, 44, 0, KL(2)), 'water'], [KP(24, 14, 0, KL(3)), 'champagne'], [KP(40, 64, 0, KL(3)), 'ukon'], [KP(68, 48, 0, KL(3)), 'rocket'],
      [KP(40, 24, 0, KL(3)), 'highball'], [KP(18.5, 10, 0, KL(4)), 'tequila'], [KP(44, 38, 0, KL(4)), 'water'], [KP(35.4, 70, 0, KL(5)), 'rocket'], [KP(28, 38, 0, KL(5)), 'champagne'], [KP(34, 52, 0), 'chamisul'], [KP(12, 74, 0, KL(6)), 'chamisul'], [KP(50, 30, 0, KL(6)), 'tequila']],
    roadPoint: () => kabukiPoint(),
    special: () => [...K_SPECIAL.floors.flat(), ...K_SPECIAL.plaza],
    zone: { id: 'live', in: (p) => kNearStage(p), nodes: () => K_SPECIAL.stage },
  },
  gym: {
    name: 'SOMETIME FITNESS', sub: 'ジム・ロッカー・サウナ・銭湯・駐車場',
    bound: { x0: GX - 10, x1: GX + 104, z0: -6, z1: 104 },
    spawns: [GP(44, 70, Math.PI), GP(63.5, 34, 0), GP(52, 8, 0), GP(70, 52, -Math.PI / 2), GP(30, 53, 0), GP(11, 32, 0), GP(96, 30, Math.PI / 2), GP(80, 85, Math.PI), GP(44, 27.6, 0), GP(84, 8, 0)],
    events: ['happy', 'champ', 'king', 'tequila', 'full', 'night', 'crowd', 'protein'],
    tequila: { x: GX + 63.5, z: 32, y: 0 },
    items: () => [[GP(27, 8, 0), 'rocket'], [GP(84, 6, 0), 'rocket'], [GP(87, 9, 0), 'tequila'], [GP(96, 15, 0), 'champagne'], [GP(44, 58, 0), 'water'], [GP(63.5, 30, 0), 'highball'], [GP(46, 7.5, 0), 'chamisul'],
      [GP(70, 10, 0), 'highball'], [GP(30, 30, 0), 'ukon'], [GP(11, 30, 0), 'water'], [GP(17, 48, 0), 'champagne'], [GP(17, 56, 0), 'highball'], [GP(6, 58, 0), 'ukon'], [GP(74, 26.3, 0), 'tequila'], [GP(70, 58, 0), 'highball'],
      [GP(20, 85, 0), 'chamisul'], [GP(60, 85, 0), 'rocket'], [GP(97, 45, 0), 'highball'], [GP(30, 18, 0), 'champagne'], [GP(36.1, 66, 0, -4), 'rocket']],
    roadPoint: () => gymPoint(),
    special: () => G_SPECIAL.all,
  },
};
const STAGE_IDS = Object.keys(STAGES);
let STAGE = STAGES.city;
G.stageId = 'city';
function setStage(id) {
  if (!STAGES[id]) id = 'city';
  STAGE = STAGES[id]; G.stageId = id;
  Object.assign(BOUND, STAGE.bound);
  for (const k of STAGE_IDS) STAGE_ROOTS[k].visible = k === id;
  for (const h of HOTELS) if (h.ring) { const on = (h.stage || (h.station ? 'station' : 'city')) === id; h.ring.visible = h.fill.visible = h.status.visible = on; if (!on) h.beam.visible = false; }
}
setStage('city');
const SPAWNS = { get length() { return STAGE.spawns.length; } };
const shuffled = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
function spawnOrder(slots) {
  const main = shuffled([0, 1, 2, 3]), extra = shuffled([4, 5, 6, 7, 8, 9]).slice(0, STAGE.spawns.length - 4);
  const hum = slots.filter((s) => s.human).length, rest = shuffled(main.slice(hum).concat(extra));
  let h = 0, c = 0;
  return slots.map((s) => (s.human ? main[h++] : rest[c++]));
}
const MAX_FIGHTERS = 10, MAX_HUMANS = 4;
function clearMatch() {
  for (const f of G.fighters) f.dispose();
  for (const p of G.projs) scene.remove(p.mesh);
  for (const it of G.items) scene.remove(it.g);
  G.fighters = []; G.projs = []; G.items = [];
  $('feed').innerHTML = '';
}
function resetCommon(myIdx) {
  clearMatch();
  G.t = 0; G.countdown = 3.2; G.lastOrder = false; G.over = false; G.itemTimer = 0; G.matchEnded = false;
  G.event = { id: null, t: 0, king: -1 }; G.nextEvent = EVENT_FIRST; G.lastEventId = null;
  G.myIdx = myIdx; G.myRank = 0; G.resultT = 0; G.spectating = false;
  G.ui = { cd: 0, lo: false, ev: null };
  G.clock = 16.8;
  for (const h of HOTELS) h.closed = 0;
}
function buildFighters(slots) {
  slots.forEach((s, i) => {
    const f = new Fighter(lookDef(s.look, i, s.name), i, s.ctrl, s.human, s.name);
    const sp = STAGE.spawns[s.sp ?? i] || STAGE.spawns[i];
    f.pos.x = sp.x; f.pos.z = sp.z; f.pos.y = surfaceAt(f.pos.x, f.pos.z, (sp.y || 0) + 0.5); f.yaw = sp.yaw;
    if (f.ai) f.ai.lastPos = { x: f.pos.x, z: f.pos.z };
    G.fighters.push(f);
  });
  G.me = G.fighters[G.myIdx];
  G.camYaw = G.me.yaw; G.camPitch = -0.1;
  G.me.model.ring.visible = false;
}
function enterPlayScreen() {
  for (const id of ['title', 'result', 'lobby', 'profile']) $(id).classList.add('hidden'); $('hud').classList.remove('hidden');
  $('lo').style.display = 'none'; $('evline').textContent = '';
  showControls(true);
  G.mode = 'play';
  resetInput();
}
function startMatch() {
  audioInit();
  setStage(G.forceStage || (STAGES[G.pickStage] ? G.pickStage : STAGE_IDS[(Math.random() * STAGE_IDS.length) | 0]));
  resetCommon(0);
  const slots = [{ name: PROFILE.name, look: PROFILE.look, human: true, ctrl: 'local' }];
  const guests = NET.role === 'host' ? [...NET.guests.values()].filter((g) => g.ready).slice(0, MAX_HUMANS - 1) : [];
  guests.forEach((g, k) => { g.slot = k + 1; g.inGame = true; slots.push({ name: g.name, look: g.look, human: true, ctrl: 'remote' }); });
  if (NET.role === 'host') for (const g of NET.guests.values()) if (!guests.includes(g)) { g.slot = -1; g.inGame = false; }
  for (let k = 0; slots.length < MAX_FIGHTERS; k++) { const [look, name] = CPU_ROSTER[k % CPU_ROSTER.length]; slots.push({ name, look, human: false, ctrl: 'cpu' }); }
  spawnOrder(slots).forEach((sp, i) => { slots[i].sp = sp; });
  buildFighters(slots);
  for (const g of guests) { g.fighter = G.fighters[g.slot]; }
  for (const [p, type] of STAGE.items()) spawnItem(type, p);
  if (NET.role === 'host') {
    const pub = slots.map((s) => ({ name: s.name, human: s.human, look: s.look, sp: s.sp }));
    for (const g of guests) sendTo(g, { t: 'start', idx: g.slot, slots: pub, diff: G.diff, stage: G.stageId });
    for (const g of NET.guests.values()) if (!guests.includes(g)) sendTo(g, { t: 'busy' });
  }
  enterPlayScreen();
}
function startMatchGuest(msg) {
  audioInit();
  setStage(msg.stage);
  resetCommon(msg.idx | 0);
  const slots = (msg.slots || []).slice(0, MAX_FIGHTERS).map((s, i) => ({ name: cleanName(s.name) || 'CPU', look: LOOKS[s.look] ? s.look : 'normal', human: !!s.human, ctrl: 'net', sp: (s.sp | 0) >= 0 && (s.sp | 0) < SPAWNS.length ? s.sp | 0 : i }));
  while (slots.length < MAX_FIGHTERS) slots.push({ name: 'CPU', look: 'normal', human: false, ctrl: 'net' });
  buildFighters(slots);
  enterPlayScreen();
}
function feed(html) {
  const d = document.createElement('div'); d.innerHTML = html; $('feed').prepend(d);
  setTimeout(() => d.remove(), 3800);
  while ($('feed').children.length > 3) $('feed').lastChild.remove();
}
let bannerT = 0;
function banner(html, dur = 1.4) { const b = $('banner'); b.innerHTML = html; b.classList.add('on'); bannerT = dur; }

function knockOut(f) {
  f.alive = false; f.diedAt = G.t; f.drunk = 100; f.hidden = false;
  const k = f.lastHitBy;
  if (k && k !== f) { k.kills++; k.streak = G.t - k.lastKoT < 15 ? (k.streak || 1) + 1 : 1; k.lastKoT = G.t; if (k.streak >= 2 && k.alive) fx({ k: 'streak', i: k.idx, n: k.streak }); }
  fx({ k: 'ko', a: k ? k.idx : -1, b: f.idx, d: DRINK_IDS.indexOf(f.lastDrink) });
  const alive = G.fighters.filter((x) => x.alive);
  if (f.human) fx({ k: 'out', i: f.idx, r: alive.length + 1 });
  if (alive.length <= 1 || !alive.some((x) => x.human)) {
    G.over = true;
    const w = alive.length === 1 ? alive[0] : null;
    if (w && w.human) fx({ k: 'out', i: w.idx, r: 1 });
    fx({ k: 'end', w: w ? w.idx : -1 });
  }
}
function onMyOut(rank) {
  if (G.myRank) return;
  G.myRank = rank; G.resultT = rank === 1 ? 2.2 : 2.6;
  showControls(false); resetInput();
  if (rank === 1) { banner('🏆 優勝!<small>最後まで立っていた!</small>', 2.4); SFX.win(); }
  else banner('💤 酔い潰れた…', 2.2);
}
const WIN_COMMENTS = [
  '二丁目の夜を制したのはあなた。今夜の会計は全部みんな持ちです。',
  '最後まで立っていた!ママから「あんた強いわね」の称号をもらった。',
  '全員を酔い潰して優勝。でも明日の朝が一番怖い。',
  '歩道橋の上から見た仲通りは、勝者だけの景色だった。',
];
const LOSE_COMMENTS = [
  (d) => `記憶は${d}の${(Math.random() * 3 + 2) | 0}杯目まで。気づいたら仲通りのベンチで朝だった。`,
  (d) => `${d}を浴びて撃沈。始発まで、あと4時間。`,
  () => '知らないバーのソファで目が覚めた。隣でママが優しく笑っている。',
  () => '「まだ飲める」が最後の言葉だった。',
  (d) => `${d}にやられて、スマホの充電もあなたの体力も残り1%。`,
  () => 'ホテルまであと10歩だった。二丁目の夜はまだ終わらない。',
  () => '歩道橋の階段で力尽きた。見上げた空がやけにきれいだった。',
];
function fmtTime(s) { s = Math.max(0, s | 0); return `${(s / 60) | 0}:${String(s % 60).padStart(2, '0')}`; }
function refreshResultButtons() {
  const guest = NET.role === 'guest';
  $('retry').classList.toggle('hidden', guest);
  $('retry').disabled = !G.matchEnded; $('retry').style.opacity = G.matchEnded ? 1 : 0.45;
  $('retry').textContent = G.matchEnded ? 'もう一杯(再戦)' : '再戦は決着してから';
  $('waitHost').classList.toggle('hidden', !guest);
  $('waitHost').textContent = G.matchEnded ? 'ホストの再戦を待っています…' : 'まだ試合が続いています';
  $('spectate').classList.toggle('hidden', G.matchEnded);
}
function showResult() {
  G.mode = 'play';
  if (document.pointerLockElement) document.exitPointerLock?.();
  const p = G.me, r = G.myRank || 4, n = G.fighters.length;
  $('rHead').textContent = r === 1 ? 'YOU WIN' : 'RESULT';
  $('rRank').innerHTML = `${r}<small>位 / ${n}人</small>`;
  const dname = DRINKS[p.lastDrink].name;
  const c = r === 1 ? WIN_COMMENTS[(Math.random() * WIN_COMMENTS.length) | 0] : LOSE_COMMENTS[(Math.random() * LOSE_COMMENTS.length) | 0](dname);
  $('rComment').textContent = c;
  $('rKills').textContent = p.kills; $('rHits').textContent = p.hits;
  $('rTime').textContent = fmtTime(p.alive ? G.t : p.diedAt);
  const humans = G.fighters.filter((f) => f.human).length;
  G.shareText = `【呑ませろ！二丁目アルコール大乱闘】${r}位/${n}人(${humans > 1 ? `${humans}人で通信対戦` : `CPU:${{ easy: 'やさしい', normal: 'ふつう', hard: 'つよい' }[G.diff]}`})\n酔い潰した数 ${p.kills}人/当てた杯数 ${p.hits}杯\n「${c}」`;
  refreshResultButtons();
  $('hud').classList.add('hidden'); $('result').classList.remove('hidden');
}

// ---------------------------------------------------------------------
//  投げる・当たる(ホストだけが判定)
// ---------------------------------------------------------------------
// 手元から目標地点へ、放物線で届くように投げる
function throwDrink(f, target) {
  const id = drinkOf(f), D = DRINKS[id];
  if (f.cd > 0 || !f.alive || f.hidden) return false;
  const ox = f.pos.x + Math.sin(f.yaw) * 0.45, oy = f.pos.y + 1.65, oz = f.pos.z + Math.cos(f.yaw) * 0.45;
  let dx = target.x - ox, dy = target.y - oy, dz = target.z - oz;
  let L = Math.hypot(dx, dy, dz);
  if (L < 0.5) { dx = Math.sin(f.yaw); dz = Math.cos(f.yaw); dy = 0; L = 1; }
  if (L > D.range) { const s = D.range / L; dx *= s; dy *= s; dz *= s; L = D.range; }
  f.cd = D.cd * (f.ctrl === 'cpu' ? DIFF[G.diff].cdMul : 1) * (G.event.id === 'happy' ? 0.7 : 1);
  const tt = Math.max(0.12, L / D.speed);
  const wob = (Math.random() - 0.5) * (f.drunk / 100) * 0.22;
  for (let k = 0; k < D.count; k++) {
    const a = wob + (k - (D.count - 1) / 2) * D.spread, ca = Math.cos(a), sa = Math.sin(a);
    const rx = dx * ca + dz * sa, rz = -dx * sa + dz * ca;
    addProj({ id: G.projSeq++, x: ox, y: oy, z: oz, sx: ox, sy: oy, sz: oz, vx: rx / tt, vy: dy / tt + 0.5 * GRAV * tt, vz: rz / tt, age: 0, life: tt * 1.6 + 0.5, owner: f, drink: id });
  }
  f.yaw = Math.atan2(dx, dz); f.throwAnim = 0.25; f.aimT = 0.6;
  if (G.event.id !== 'champ' && f.ammo !== Infinity) { f.ammo--; if (f.ammo <= 0) f.setWeapon('beer'); }
  fx({ k: 'thr', x: +f.pos.x.toFixed(1), z: +f.pos.z.toFixed(1) });
  return true;
}
// チャミスル:すぐ近くの相手に必ず当たる(遠いと使えない)
function chamiTarget(f) {
  let best = null, bd = CHAMI_R;
  for (const e of G.fighters) {
    if (e === f || !targetable(e)) continue;
    const d = Math.hypot(e.pos.x - f.pos.x, e.pos.z - f.pos.z, e.pos.y - f.pos.y);
    if (d < bd && canSee(eye(f), chest(e))) { bd = d; best = e; }
  }
  return best;
}
function throwChami(f) {
  if (f.chami <= 0 || f.cd > 0 || !f.alive || f.hidden) return false;
  const t = chamiTarget(f); if (!t) return false;
  const ox = f.pos.x, oy = f.pos.y + 1.6, oz = f.pos.z, c = chest(t);
  f.chami--; f.cd = DRINKS.chamisul.cd;
  f.yaw = Math.atan2(c.x - ox, c.z - oz); f.throwAnim = 0.25; f.aimT = 0.6;
  addProj({ id: G.projSeq++, x: ox, y: oy, z: oz, sx: ox, sy: oy, sz: oz, vx: 0, vy: 0, vz: 0, age: 0, life: 2, owner: f, drink: 'chamisul', home: t });
  fx({ k: 'chami', x: +f.pos.x.toFixed(1), z: +f.pos.z.toFixed(1) });
  return true;
}
// ロケットランチャー:持っているお酒を弾にして遠くへ
function throwRocket(f, target) {
  if (f.rockets <= 0 || f.rcd > 0 || !f.alive || f.hidden) return false;
  const id = drinkOf(f);
  const ox = f.pos.x + Math.sin(f.yaw) * 0.5, oy = f.pos.y + 1.75, oz = f.pos.z + Math.cos(f.yaw) * 0.5;
  let dx = target.x - ox, dy = target.y - oy, dz = target.z - oz, L = Math.hypot(dx, dy, dz);
  if (L < 0.5) { dx = Math.sin(f.yaw); dz = Math.cos(f.yaw); dy = 0; L = 1; }
  if (L > ROCKET.range) { const s = ROCKET.range / L; dx *= s; dy *= s; dz *= s; L = ROCKET.range; }
  const tt = Math.max(0.1, L / ROCKET.speed);
  f.rockets--; f.rcd = ROCKET.cd * (f.ctrl === 'cpu' ? 1.3 : 1);
  addProj({ id: G.projSeq++, rocket: 1, x: ox, y: oy, z: oz, sx: ox, sy: oy, sz: oz, vx: dx / tt, vy: dy / tt + 0.5 * ROCKET.grav * tt, vz: dz / tt, age: 0, life: ROCKET.range / ROCKET.speed + 0.6, owner: f, drink: id });
  f.yaw = Math.atan2(dx, dz); f.throwAnim = 0.25; f.aimT = 0.8;
  fx({ k: 'rkt', x: +f.pos.x.toFixed(1), z: +f.pos.z.toFixed(1) });
  return true;
}
const ROCKET_BODY = new THREE.CylinderGeometry(0.16, 0.16, 0.9, 10), ROCKET_NOSE = new THREE.ConeGeometry(0.16, 0.35, 10), ROCKET_FIN = new THREE.BoxGeometry(0.5, 0.25, 0.04);
const ROCKET_MAT = toon(0xd8402a, { emissive: 0x401008 }), FIN_MAT = toon(0xf0f0f0);
function makeRocketMesh(color) {
  const g = new THREE.Group(), inner = new THREE.Group(); g.add(inner); inner.rotation.x = Math.PI / 2;
  inner.add(new THREE.Mesh(ROCKET_BODY, ROCKET_MAT));
  const n = new THREE.Mesh(ROCKET_NOSE, ROCKET_MAT); n.position.y = 0.62; inner.add(n);
  for (let k = 0; k < 2; k++) { const fn = new THREE.Mesh(ROCKET_FIN, FIN_MAT); fn.position.y = -0.38; fn.rotation.y = k * Math.PI / 2; inner.add(fn); }
  const b = makeBottle(color); b.scale.setScalar(1.4); b.position.set(0, 0.05, 0.2); inner.add(b);
  const fl = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.6, 8), new THREE.MeshBasicMaterial({ color: 0xffb040 })); fl.position.y = -0.75; fl.rotation.x = Math.PI; inner.add(fl);
  return g;
}
function addProj(p) {
  if (p.rocket) { p.mesh = makeRocketMesh(DRINKS[p.drink].color); p.spin = 0; }
  else { p.mesh = makeBottle(DRINKS[p.drink].color); p.mesh.scale.setScalar(p.drink === 'tequila' ? 1.0 : 1.3); p.spin = rand(10, 16); }
  scene.add(p.mesh); G.projs.push(p); return p;
}
// 爆風:半径内の全員(自分も半分)に、離れるほど弱く
function explode(p, x, y, z) {
  const trav = Math.hypot(x - p.sx, y - p.sy, z - p.sz);
  const D = DRINKS[p.drink];
  if (trav < ROCKET.arm) { fx({ k: 'fizz', x: +x.toFixed(1), y: +y.toFixed(2), z: +z.toFixed(1), d: DRINK_IDS.indexOf(p.drink) }); return false; }
  fx({ k: 'boom', x: +x.toFixed(1), y: +y.toFixed(2), z: +z.toFixed(1), d: DRINK_IDS.indexOf(p.drink) });
  for (const f of G.fighters) {
    if (!targetable(f)) continue;
    const c = chest(f), d = Math.hypot(c.x - x, c.y - y, c.z - z);
    if (d > ROCKET.radius) continue;
    if (!los3(x, y + 0.3, z, c.x, c.y, c.z, 0.5)) continue;
    let dmg = (ROCKET.base + D.dmg * ROCKET.mul) * (1 - 0.6 * d / ROCKET.radius);
    if (f === p.owner) dmg *= 0.5;
    const kx = (f.pos.x - x) / Math.max(0.5, d), kz = (f.pos.z - z) / Math.max(0.5, d);
    damage(f, p.owner, p.drink, dmg, { kx: kx * 9, kz: kz * 9 });
  }
  return true;
}
function applyHit(target, proj) {
  const D = DRINKS[proj.drink];
  const trav = Math.hypot(proj.x - proj.sx, proj.y - proj.sy, proj.z - proj.sz), near = D.range * 0.55;
  const fall = trav <= near ? 1 : lerp(1, 0.5, clamp((trav - near) / (D.range - near), 0, 1));
  damage(target, proj.owner, proj.drink, D.dmg * fall, { kx: proj.vx * 0.06, kz: proj.vz * 0.06 });
}
function damage(target, owner, drink, base, kb) {
  const king = G.event.id === 'king' && G.event.king === target.idx;
  const dmg = base * BASE_TOL * (target.ukon > 0 ? UKON_MUL : 1) * (G.lastOrder ? 1.35 : 1) * (king ? 1.6 : 1);
  target.drunk = Math.min(100, target.drunk + dmg);
  target.lastHit = G.t; target.lastHitBy = owner; target.lastDrink = drink;
  if (kb) { target.vel.x += kb.kx; target.vel.z += kb.kz; }
  if (owner !== target) owner.hits++;
  if (target.ai && owner !== target) target.ai.seen = { x: owner.pos.x, z: owner.pos.z, y: owner.pos.y, t: G.t };
  fx({ k: 'hit', i: target.idx, d: DRINK_IDS.indexOf(drink), x: +target.pos.x.toFixed(1), y: +target.pos.y.toFixed(2), z: +target.pos.z.toFixed(1), ox: +owner.pos.x.toFixed(1), oz: +owner.pos.z.toFixed(1) });
  if (target.drunk >= 100 && target.alive) knockOut(target);
}

// ---------------------------------------------------------------------
//  イベント
// ---------------------------------------------------------------------
function startEvent() {
  let pool = STAGE.events.filter((e) => e !== G.lastEventId);
  if (G.lastOrder) pool = pool.filter((e) => e !== 'full');
  if (G.lastEventId === null) pool = pool.filter((e) => e !== 'rain' && e !== 'full');
  const id = pool[(Math.random() * pool.length) | 0];
  G.event = { id, t: EVENTS[id].dur, king: -1 }; G.lastEventId = id;
  if (id === 'happy') for (let k = 0; k < 8; k++) spawnItem(weightedItem(true));
  if (id === 'tequila') for (const [dx, dz] of [[-1.6, 0], [1.6, 0], [0, 1.6]]) spawnItem('tequila', { x: STAGE.tequila.x + dx, z: STAGE.tequila.z + dz, y: STAGE.tequila.y });
  if (id === 'full') for (const h of HOTELS) h.closed = Math.max(h.closed, EVENTS.full.dur);
  if (id === 'king') { const c = G.fighters.filter(targetable).sort((a, b) => a.drunk - b.drunk)[0]; G.event.king = c ? c.idx : -1; }
  if (id === 'santa') for (let k = 0; k < 7; k++) spawnItem('present', lawnPoint());
  const platItem = () => { const I = S_ISL[(Math.random() * S_ISL.length) | 0]; spawnItem(weightedItem(), { x: OX + I.X + (Math.random() < 0.5 ? -1 : 1) * rand(3.8, S_HW - 0.8), z: rand(-64, 64), y: SF2 }); };
  if (id === 'last') for (let k = 0; k < 4; k++) platItem();
  if (id === 'lost') for (let k = 0; k < 12; k++) platItem();
  if (id === 'protein') for (let k = 0; k < 12; k++) spawnItem(weightedItem(), gymPoint('lobby'));
  if (id === 'gacha') for (let k = 0; k < 12; k++) { const n = K_SPECIAL.gacha[(Math.random() * K_SPECIAL.gacha.length) | 0]; spawnItem(weightedItem(), { x: n.x, z: n.z, y: n.y }); }
}
function endEvent() {
  const e = G.event;
  if (e.id === 'king') {
    const k = G.fighters[e.king];
    if (k && k.alive) { k.drunk = 0; k.setWeapon('tequila'); fx({ k: 'king', i: k.idx, ok: 1 }); }
    else fx({ k: 'king', i: -1, ok: 0 });
  }
  G.event = { id: null, t: 0, king: -1 };
}

// ---------------------------------------------------------------------
//  入力:左=移動スティック/右側をなぞる=視点/🍺ボタン=投げる/PCはマウスで視点
// ---------------------------------------------------------------------
const input = { mx: 0, my: 0, fire: false, rocket: false, chami: false, run: false, keys: {}, lookDX: 0, lookDY: 0 };
const touches = { move: null, look: null };
const STICK_R = 52;
const stickL = $('stickL'), fireBtn = $('fireBtn'), modesEl = $('modes'), cross = $('cross');
const modeBtn = (m) => modesEl.querySelector(`[data-m="${m}"]`);
// 攻撃は1つのボタン。横の小さいボタンで「ふつう・チャミスル・ロケラン」を切り替える
let atkMode = 'drink';
function setAtkMode(m) {
  atkMode = m; input.fire = input.rocket = false; fireBtn.classList.remove('on');
  for (const b of modesEl.querySelectorAll('button')) b.classList.toggle('on', b.dataset.m === m);
  fireBtn.classList.toggle('m-chami', m === 'chami'); fireBtn.classList.toggle('m-rocket', m === 'rocket');
}
function placeStick(el, x, y) { el.style.left = x + 'px'; el.style.top = y + 'px'; }
function stickHome() { placeStick(stickL, 90, innerHeight - 120); stickL.querySelector('.knob').style.transform = ''; }
let isTouch = false, pointerLocked = false, lockFailed = false;
const canControl = () => G.mode === 'play' && G.me && G.me.alive && !G.myRank;
function showControls(on) {
  stickL.classList.toggle('hidden', !(on && isTouch));
  fireBtn.classList.toggle('hidden', !(on && isTouch));
  modesEl.classList.toggle('hidden', !(on && isTouch));
  if (on) setAtkMode('drink');
  cross.classList.toggle('on', !!on);
  $('lookHint').classList.toggle('hidden', !(on && isTouch));
  if (on && isTouch) setTimeout(() => $('lookHint').classList.add('hidden'), 6000);
  stickHome();
}
function resetInput() { input.mx = input.my = 0; input.fire = false; input.rocket = false; input.chami = false; input.run = false; stickL.classList.remove('run'); input.lookDX = input.lookDY = 0; touches.move = touches.look = null; stickL.classList.remove('on'); fireBtn.classList.remove('on'); stickHome(); }
const touchEl = $('touch');
const lastMoveTap = { t: 0, x: 0, y: 0 };
const LOOK_SENS_TOUCH = 0.0065, LOOK_SENS_MOUSE = 0.0024;
touchEl.addEventListener('pointerdown', (e) => {
  audioInit();
  if (G.mode !== 'play') return;
  if (e.pointerType === 'mouse') {
    if (!pointerLocked && !lockFailed && canvas.requestPointerLock) {
      try { const r = canvas.requestPointerLock(); if (r && r.catch) r.catch(() => { lockFailed = true; }); } catch (err) { lockFailed = true; }
    }
    if (pointerLocked && e.button === 0) input.fire = true;
    if (pointerLocked && e.button === 2) input.rocket = true;
    if (!pointerLocked) touches.look = { id: e.pointerId, x: e.clientX, y: e.clientY, mouse: true };
    return;
  }
  if (!isTouch) { isTouch = true; showControls(canControl()); }
  e.preventDefault();
  if (e.clientX < innerWidth * 0.45) {
    if (touches.move) return;
    // 2回続けてタップして、そのまま動かすと走る
    const now = performance.now(), dbl = now - lastMoveTap.t < 340 && Math.hypot(e.clientX - lastMoveTap.x, e.clientY - lastMoveTap.y) < 90;
    lastMoveTap.t = dbl ? 0 : now; lastMoveTap.x = e.clientX; lastMoveTap.y = e.clientY;
    touches.move = { id: e.pointerId, ox: e.clientX, oy: e.clientY, run: dbl };
    if (dbl) { input.run = true; stickL.classList.add('run'); $('stickLbl').textContent = 'ダッシュ!'; }
    placeStick(stickL, e.clientX, e.clientY); stickL.classList.add('on');
  } else {
    if (touches.look) return;
    touches.look = { id: e.pointerId, x: e.clientX, y: e.clientY };
  }
  touchEl.setPointerCapture?.(e.pointerId);
});
touchEl.addEventListener('pointermove', (e) => {
  if (e.pointerType === 'mouse' && pointerLocked) { input.lookDX += e.movementX * LOOK_SENS_MOUSE; input.lookDY += e.movementY * LOOK_SENS_MOUSE; return; }
  const m = touches.move;
  if (m && m.id === e.pointerId) {
    let dx = e.clientX - m.ox, dy = e.clientY - m.oy; const d = Math.hypot(dx, dy);
    if (d > STICK_R) { dx *= STICK_R / d; dy *= STICK_R / d; }
    stickL.querySelector('.knob').style.transform = `translate(${dx}px,${dy}px)`;
    input.mx = dx / STICK_R; input.my = dy / STICK_R;
  }
  const l = touches.look;
  if (l && l.id === e.pointerId) {
    const k = l.mouse ? LOOK_SENS_MOUSE * 1.6 : LOOK_SENS_TOUCH;
    input.lookDX += (e.clientX - l.x) * k; input.lookDY += (e.clientY - l.y) * k; l.x = e.clientX; l.y = e.clientY;
  }
});
document.addEventListener('mousemove', (e) => { if (pointerLocked && e.target !== touchEl) { input.lookDX += e.movementX * LOOK_SENS_MOUSE; input.lookDY += e.movementY * LOOK_SENS_MOUSE; } });
function endTouch(e) {
  if (e.pointerType === 'mouse') { if (e.button === 2) input.rocket = false; else input.fire = false; if (touches.look && touches.look.mouse) touches.look = null; return; }
  if (touches.move && touches.move.id === e.pointerId) { if (touches.move.run) { input.run = false; stickL.classList.remove('run'); $('stickLbl').textContent = '移動・2回タップで走る'; } touches.move = null; input.mx = input.my = 0; stickL.classList.remove('on'); stickHome(); }
  if (touches.look && touches.look.id === e.pointerId) touches.look = null;
}
touchEl.addEventListener('pointerup', endTouch);
touchEl.addEventListener('pointercancel', endTouch);
touchEl.addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('pointerlockchange', () => { pointerLocked = document.pointerLockElement === canvas; if (!pointerLocked) input.fire = false; });
document.addEventListener('pointerlockerror', () => { lockFailed = true; });
// 投げるボタン(押している間は連続で投げる。押したまま指をずらすと視点も動く)。モードによってチャミスル・ロケランになる
let fireTouch = null;
fireBtn.addEventListener('pointerdown', (e) => {
  e.preventDefault(); e.stopPropagation(); audioInit();
  if (atkMode === 'chami') input.chami = true; else if (atkMode === 'rocket') input.rocket = true; else input.fire = true;
  fireBtn.classList.add('on'); fireTouch = { id: e.pointerId, x: e.clientX, y: e.clientY }; fireBtn.setPointerCapture?.(e.pointerId);
});
fireBtn.addEventListener('pointermove', (e) => { if (fireTouch && fireTouch.id === e.pointerId) { input.lookDX += (e.clientX - fireTouch.x) * LOOK_SENS_TOUCH * 0.8; input.lookDY += (e.clientY - fireTouch.y) * LOOK_SENS_TOUCH * 0.8; fireTouch.x = e.clientX; fireTouch.y = e.clientY; } });
const fireUp = () => { input.fire = false; input.rocket = false; fireBtn.classList.remove('on'); fireTouch = null; };
fireBtn.addEventListener('pointerup', fireUp); fireBtn.addEventListener('pointercancel', fireUp);
for (const b of modesEl.querySelectorAll('button')) b.addEventListener('pointerdown', (e) => {
  e.preventDefault(); e.stopPropagation(); audioInit();
  const p = G.me, m = b.dataset.m;
  if (!p || (m === 'rocket' && p.rockets <= 0) || (m === 'chami' && p.chami <= 0)) { toast(m === 'rocket' ? '🚀 ロケランを拾うと使える' : '🍶 チャミスルを拾うと使える'); return; }
  setAtkMode(atkMode === m ? 'drink' : m);
});
// 視点の切り替え:近い3人称 → 遠い3人称 → 1人称
const VIEWS = [{ name: '3人称', back: 4.7, right: 0, up: 2.25 }, { name: '遠め', back: 8.5, right: 0, up: 3.3 }, { name: '1人称', back: -0.25, right: 0, up: 1.95, fp: true }];
G.view = 0;
function cycleView() { G.view = (G.view + 1) % VIEWS.length; $('viewBtn').textContent = '👁 ' + VIEWS[G.view].name; try { localStorage.setItem('nomase-view', G.view); } catch (e) { /* 何もしない */ } }
try { const v = +localStorage.getItem('nomase-view'); if (v >= 0 && v < 3) G.view = v; } catch (e) { /* 何もしない */ }
$('viewBtn').textContent = '👁 ' + VIEWS[G.view].name;
$('viewBtn').addEventListener('click', cycleView);
addEventListener('keydown', (e) => {
  if (e.target && e.target.tagName === 'INPUT') return;
  input.keys[e.code] = true;
  if (G.mode === 'play' && (e.code === 'Space' || e.code === 'KeyF')) { input.fire = true; e.preventDefault(); }
  if (G.mode === 'play' && e.code === 'KeyR') input.rocket = true;
  if (G.mode === 'play' && e.code === 'KeyC') input.chami = true;
  if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') input.run = true;
  if (G.mode === 'play' && e.code === 'KeyV') cycleView();
  if (G.mode === 'play' && e.code === 'KeyQ') input.lookDX -= 0.35;
  if (G.mode === 'play' && e.code === 'KeyE') input.lookDX += 0.35;
});
addEventListener('keyup', (e) => { input.keys[e.code] = false; if (e.code === 'Space' || e.code === 'KeyF') input.fire = false; if (e.code === 'KeyR') input.rocket = false; if (e.code === 'KeyC') input.chami = false; if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') input.run = false; });
addEventListener('blur', () => { input.keys = {}; resetInput(); });
function setBgm(on) { BGM.on = on; try { localStorage.setItem('nomase-bgm', on ? 'on' : 'off'); } catch (e) { /* 何もしない */ } syncSoundBtns(); bgmStart(); bgmVol(); }
function setSfx(on) { muted = !on; try { localStorage.setItem('nomase-sfx', on ? 'on' : 'off'); } catch (e) { /* 何もしない */ } syncSoundBtns(); }
function syncSoundBtns() {
  $('titleBgm').textContent = `🎵 BGM:${BGM.on ? 'オン' : 'オフ'}`;
  $('pBgm').textContent = `🎵 BGM ${BGM.on ? 'オン' : 'オフ'}`; $('pBgm').classList.toggle('off', !BGM.on);
  $('pSfx').textContent = `${muted ? '🔇' : '🔊'} 効果音 ${muted ? 'オフ' : 'オン'}`; $('pSfx').classList.toggle('off', muted);
  $('pView').textContent = `👁 視点:${VIEWS[G.view].name}`;
}
$('titleBgm').addEventListener('click', () => setBgm(!BGM.on));
setTimeout(syncSoundBtns, 0);
// ---------------------------------------------------------------------
//  ポーズ(右上のボタン・Esc・P)。1人プレイは時間が止まる。オンライン対戦中は止まらない
// ---------------------------------------------------------------------
G.paused = false;
function openPause() {
  if (G.mode !== 'play' || G.paused) return;
  G.paused = true; G.pausedAt = performance.now(); resetInput(); syncSoundBtns();
  $('pNote').textContent = NET.role ? 'オンライン対戦中は試合は止まりません' : '';
  $('pause').classList.remove('hidden');
  if (document.pointerLockElement) document.exitPointerLock?.();
}
function closePause() { if (!G.paused) return; G.paused = false; $('pause').classList.add('hidden'); resetInput(); }
$('pauseBtn').addEventListener('click', (e) => { e.stopPropagation(); openPause(); });
$('pauseBtn').addEventListener('pointerdown', (e) => e.stopPropagation());
$('pResume').addEventListener('click', closePause);
$('pBgm').addEventListener('click', () => setBgm(!BGM.on));
$('pSfx').addEventListener('click', () => setSfx(muted));
$('pView').addEventListener('click', () => { cycleView(); syncSoundBtns(); });
$('pQuit').addEventListener('click', () => { closePause(); leaveNet(); goTitle(); });
addEventListener('keydown', (e) => { if ((e.code === 'Escape' || e.code === 'KeyP') && G.mode === 'play') { if (!G.paused) openPause(); else if (performance.now() - G.pausedAt > 400) closePause(); } });
document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && G.mode === 'play' && !G.paused && !G.matchEnded && G.me && G.me.alive) openPause(); });
addEventListener('pointerdown', () => { audioInit(); bgmStart(); }, { once: true });

// ---------------------------------------------------------------------
//  照準:画面の真ん中の先にある地点を探す(相手の近くなら少し吸い付く)
// ---------------------------------------------------------------------
const camFwd = () => { const cp = Math.cos(G.camPitch); return { x: Math.sin(G.camYaw) * cp, y: Math.sin(G.camPitch), z: Math.cos(G.camYaw) * cp }; };
function computeAim() {
  const f = G.me; if (!f) return null;
  const o = { x: camera.position.x, y: camera.position.y, z: camera.position.z }, d = camFwd();
  // 吸い付き
  let best = null, bestA = isTouch ? 0.085 : 0.05;
  for (const e of G.fighters) {
    if (e === f || !targetable(e)) continue;
    const c = chest(e), vx = c.x - o.x, vy = c.y - o.y, vz = c.z - o.z, L = Math.hypot(vx, vy, vz);
    if (L > (f.rockets > 0 ? ROCKET.range : DRINKS[drinkOf(f)].range + 8)) continue;
    const a = Math.acos(clamp((vx * d.x + vy * d.y + vz * d.z) / L, -1, 1));
    if (a < bestA && canSee(o, c)) { bestA = a; best = e; }
  }
  if (best) { const c = chest(best); return { x: c.x + best.vel.x * 0.12, y: c.y, z: c.z + best.vel.z * 0.12, lock: true }; }
  const maxS = f.rockets > 0 ? 90 : 48;
  for (let s = 1.5; s < maxS; s += s < 30 ? 0.5 : 1) {
    const x = o.x + d.x * s, y = o.y + d.y * s, z = o.z + d.z * s;
    if (pointBlocked(x, y, z)) return { x, y, z, lock: false };
    for (const e of G.fighters) {
      if (e === f || !targetable(e)) continue;
      if ((x - e.pos.x) ** 2 + (z - e.pos.z) ** 2 < 0.36 && y > e.pos.y && y < e.pos.y + 2.4) return { x, y, z, lock: true };
    }
  }
  return { x: o.x + d.x * maxS, y: o.y + d.y * maxS, z: o.z + d.z * maxS, lock: false };
}
function buildLocalCmd(dt) {
  const f = G.me;
  const cmd = { mx: 0, mz: 0, yaw: G.camYaw, fire: 0, rocket: 0, chami: 0, run: 0, ax: 0, ay: 0, az: 0 };
  // 視点
  const lk = canControl() || G.spectating || (G.me && !G.me.alive);
  if (lk) {
    G.camYaw -= input.lookDX; G.camPitch = clamp(G.camPitch - input.lookDY, -0.8, 0.5);
    const k = input.keys;
    if (k.ArrowLeft) G.camYaw += dt * 2.2; if (k.ArrowRight) G.camYaw -= dt * 2.2;
  }
  input.lookDX = input.lookDY = 0;
  if (!f || !canControl() || G.countdown > 0 || f.hidden) { cross.classList.remove('lock'); return cmd; }
  let mx = input.mx, my = input.my;
  const k = input.keys;
  if (k.KeyW || k.ArrowUp) my -= 1; if (k.KeyS || k.ArrowDown) my += 1;
  if (k.KeyA) mx -= 1; if (k.KeyD) mx += 1;
  const ml = Math.hypot(mx, my); if (ml > 1) { mx /= ml; my /= ml; }
  const F = fwdOf(G.camYaw), R = rightOf(G.camYaw);
  cmd.mx = R.x * mx - F.x * my; cmd.mz = R.z * mx - F.z * my;
  G.aim = computeAim();
  cross.classList.toggle('lock', !!(G.aim && G.aim.lock));
  if (G.aim) { cmd.ax = G.aim.x; cmd.ay = G.aim.y; cmd.az = G.aim.z; }
  cmd.fire = input.fire ? 1 : 0;
  cmd.rocket = input.rocket ? 1 : 0;
  cmd.chami = input.chami ? 1 : 0; input.chami = false;
  cmd.run = input.run ? 1 : 0;
  return cmd;
}

// ---------------------------------------------------------------------
//  人(この端末・通信相手)とCPUの動き(ホスト側)
// ---------------------------------------------------------------------
function updateHuman(f, dt, cmd) {
  if (!cmd) cmd = { mx: 0, mz: 0, yaw: f.yaw, fire: 0 };
  let wx = clamp(+cmd.mx || 0, -1, 1), wz = clamp(+cmd.mz || 0, -1, 1);
  const moving = Math.hypot(wx, wz) > 0.12;
  const dr = f.drunk / 100;
  if (moving && dr > 0.2) { const sway = Math.sin(G.t * 2.6 + f.seed) * dr * 0.5; const px = -wz, pz = wx; wx += px * sway; wz += pz * sway; }
  f.running = !!cmd.run && moving && f.stam > 0.05;
  const speed = 6.0 * (1 - dr * 0.25) * (f.running ? RUN_MUL : 1);
  f.vel.x = lerp(f.vel.x, wx * speed, Math.min(1, dt * 12));
  f.vel.z = lerp(f.vel.z, wz * speed, Math.min(1, dt * 12));
  f.aimT -= dt;
  if (cmd.chami) throwChami(f);
  if (cmd.rocket && (cmd.ax || cmd.az)) { f.yaw = +cmd.yaw || 0; throwRocket(f, { x: +cmd.ax, y: +cmd.ay, z: +cmd.az }); }
  if (cmd.fire) {
    f.yaw = lerpAngle(f.yaw, +cmd.yaw || 0, dt * 20);
    const t = (cmd.ax || cmd.az) ? { x: +cmd.ax, y: +cmd.ay, z: +cmd.az } : { x: f.pos.x + Math.sin(f.yaw) * 10, y: f.pos.y + 1.5, z: f.pos.z + Math.cos(f.yaw) * 10 };
    throwDrink(f, t);
  } else if (f.aimT > 0) f.yaw = lerpAngle(f.yaw, +cmd.yaw || 0, dt * 14);
  else if (moving) f.yaw = lerpAngle(f.yaw, Math.atan2(wx, wz), dt * 10);
}

function updateAI(f, dt) {
  const ai = f.ai, P = DIFF[G.diff];
  ai.think -= dt; ai.repath -= dt; ai.strafeT -= dt; ai.react -= dt;
  const kingIdx = G.event.id === 'king' ? G.event.king : -1;
  let tgt = null, td = 1e9, tscore = 1e9;
  const E = eye(f);
  for (const e of G.fighters) {
    if (e === f || !targetable(e)) continue;
    const d = Math.hypot(e.pos.x - f.pos.x, e.pos.z - f.pos.z, e.pos.y - f.pos.y);
    const isKing = e.idx === kingIdx;
    const sight = P.sight * (isKing ? 1.4 : 1) * (f.rockets > 0 ? 2.4 : 1) * (G.event.id === 'rain' ? 0.6 : (G.event.id === 'black' || G.event.id === 'night') ? 0.55 : 1);
    const score = d * (isKing ? 0.5 : 1);
    if (d < sight && score < tscore && canSee(E, chest(e))) { tscore = score; td = d; tgt = e; }
  }
  if (tgt !== ai.target) { if (tgt && !ai.target) ai.react = P.react * rand(0.8, 1.3); ai.target = tgt; }
  if (tgt) ai.seen = { x: tgt.pos.x, z: tgt.pos.z, y: tgt.pos.y, t: G.t };
  if (ai.think <= 0) {
    ai.think = rand(0.6, 1.0);
    let goal = null, gt = null, gd = 1e9;
    for (const it of G.items) {
      const d = Math.hypot(it.x - f.pos.x, it.z - f.pos.z);
      let want = 0;
      if (it.type === 'water') want = f.drunk > 45 ? 3 : f.drunk > 25 ? 0.6 : 0;
      else if (it.type === 'ukon') want = f.ukon > 0 ? 0 : 0.9;
      else if (it.type === 'rocket') want = f.rockets < 2 ? 1.5 : 0.2;
      else if (it.type === 'present') want = 1.8;
      else if (it.type === 'chamisul') want = f.chami < 2 ? 1.6 : 0.1;
      else want = f.weapon === 'beer' ? (it.type === 'tequila' ? 1.6 : 1.2) : 0.3;
      if (want <= 0) continue;
      const score = d / want;
      if (score < gd && d < 50) { gd = score; goal = { x: it.x, z: it.z, y: it.y }; gt = 'item'; }
    }
    if (f.drunk > 55) for (const h of HOTELS) {
      if (h.closed > 0) continue;
      const d = Math.hypot(h.zx - f.pos.x, h.zz - f.pos.z), score = d / (f.drunk > 75 ? 5 : 3.5);
      if (score < gd && d < 70) { gd = score; goal = { x: h.zx, z: h.zz, y: h.zy }; gt = 'hotel'; }
    }
    if (STAGE.zone && G.event.id === STAGE.zone.id && f.drunk > 30 && !STAGE.zone.in(f.pos)) {
      const P = STAGE.zone.nodes(), n = P.reduce((b, q) => (Math.hypot(q.x - f.pos.x, q.z - f.pos.z) < Math.hypot(b.x - f.pos.x, b.z - f.pos.z) ? q : b), P[f.idx % P.length]), d = Math.hypot(n.x - f.pos.x, n.z - f.pos.z), score = d / 3.5;
      if (score < gd && d < 90) { gd = score; goal = { x: n.x, z: n.z, y: n.y }; gt = 'hotel'; }
    }
    if (!goal) {
      const recent = ai.seen && G.t - ai.seen.t < 8 ? ai.seen : null;
      const king = kingIdx >= 0 && G.fighters[kingIdx] && G.fighters[kingIdx].alive && kingIdx !== f.idx ? G.fighters[kingIdx] : null;
      if (king) { goal = { x: king.pos.x, z: king.pos.z, y: king.pos.y }; gt = 'hunt'; }
      else if (recent && Math.random() < 0.8) { goal = { x: recent.x, z: recent.z, y: recent.y }; gt = 'hunt'; }
      else if (Math.random() < 0.3) { const sp = STAGE.special(); const n = sp[(Math.random() * sp.length) | 0]; goal = { x: n.x, z: n.z, y: n.y }; gt = 'wander'; }
      else if (Math.random() < 0.3) {
        // 相手がいそうな方へ(だいたいの方向だけ)
        let ne = null, nd = 1e9;
        for (const e of G.fighters) { if (e === f || !targetable(e)) continue; const d = dist2(f.pos, e.pos); if (d < nd) { nd = d; ne = e; } }
        if (ne) { goal = { x: ne.pos.x + rand(-18, 18), z: ne.pos.z + rand(-18, 18), y: 0 }; goal = nearestNode(goal); goal = { x: goal.x, z: goal.z, y: goal.y }; gt = 'hunt'; }
      }
      if (!goal) { goal = randomRoadPoint(); gt = 'wander'; }
    }
    const changed = !ai.goal || Math.hypot(goal.x - ai.goal.x, goal.z - ai.goal.z) > 4 || gt !== ai.goalType;
    if (ai.goalType === 'wander' && gt === 'wander' && ai.path.length > 1) { /* 寄り道は最後まで */ }
    else {
      ai.goal = goal; ai.goalType = gt;
      if (changed || ai.repath <= 0 || !ai.path.length) { ai.path = findPath(f.pos, goal); ai.repath = 2.5; }
    }
  }
  let mx = 0, mz = 0;
  const fleeing = f.drunk > 65 && (ai.goalType === 'hotel' || (ai.goalType === 'item' && G.items.some((it) => it.type === 'water')));
  const D = DRINKS[drinkOf(f)];
  if (tgt && !fleeing) {
    const hd = Math.max(0.1, Math.hypot(tgt.pos.x - f.pos.x, tgt.pos.z - f.pos.z));
    const dx = (tgt.pos.x - f.pos.x) / hd, dz = (tgt.pos.z - f.pos.z) / hd;
    const want = f.rockets > 0 && td > D.range ? Math.min(td, 30) : D.range * (f.weapon === 'tequila' ? 0.7 : f.weapon === 'champagne' ? 0.5 : 0.55);
    if (ai.strafeT <= 0) { ai.strafe = Math.random() < 0.5 ? -1 : 1; ai.strafeT = rand(0.7, 1.8); }
    const sx = -dz * ai.strafe, sz = dx * ai.strafe;
    if (td > want + 3) { mx = dx * 0.85 + sx * 0.45; mz = dz * 0.85 + sz * 0.45; }
    else if (td < want - 4) { mx = -dx * 0.7 + sx * 0.6; mz = -dz * 0.7 + sz * 0.6; }
    else { mx = sx; mz = sz; }
    if (ai.react <= 0 && f.chami > 0 && td < CHAMI_R) throwChami(f);
    if (ai.react <= 0 && f.rockets > 0 && td > 18 && f.rcd <= 0) {
      const c = chest(tgt), lead = P.lead * (td / ROCKET.speed), e = P.err * td * 0.7;
      throwRocket(f, { x: c.x + tgt.vel.x * lead + rand(-e, e), y: tgt.pos.y + 0.6, z: c.z + tgt.vel.z * lead + rand(-e, e) });
    }
    if (ai.react <= 0 && td < D.range * 0.95) {
      const lead = P.lead * (td / D.speed);
      const c = chest(tgt), e = P.err * td;
      throwDrink(f, { x: c.x + tgt.vel.x * lead + rand(-e, e), y: c.y + rand(-e, e) * 0.5, z: c.z + tgt.vel.z * lead + rand(-e, e) });
    }
    f.yaw = lerpAngle(f.yaw, Math.atan2(dx, dz), dt * 10);
  } else if (ai.path.length) {
    while (ai.path.length > 1 && Math.abs(ai.path[1].y - f.pos.y) < 0.8 && Math.abs(ai.path[0].y - f.pos.y) < 0.8 && losNav(f.pos, ai.path[1]) && flatTo(f.pos, ai.path[1])) ai.path.shift();
    const p = ai.path[0];
    const dx = p.x - f.pos.x, dz = p.z - f.pos.z, d = Math.hypot(dx, dz);
    if (d < (ai.path.length === 1 && ai.goalType === 'hotel' ? 0.3 : 0.9) && Math.abs(p.y - f.pos.y) < 1.2) ai.path.shift();
    else if (d > 0.01) { mx = dx / d; mz = dz / d; }
    if (mx || mz) f.yaw = lerpAngle(f.yaw, Math.atan2(mx, mz), dt * 8);
    if (fleeing && tgt && ai.react <= 0 && td < D.range * 0.8 && Math.random() < 0.5) {
      const c = chest(tgt), e = P.err * td * 1.5;
      throwDrink(f, { x: c.x + rand(-e, e), y: c.y, z: c.z + rand(-e, e) });
    }
  }
  ai.stuckT += dt;
  if (ai.stuckT > 1) {
    const moved = Math.hypot(f.pos.x - ai.lastPos.x, f.pos.z - ai.lastPos.z);
    if (moved < 0.4 && (mx || mz)) { ai.strafe *= -1; ai.path = findPath(f.pos, ai.goal || randomRoadPoint()); ai.think = 0.3; ai.unstick = 0.5; ai.unDir = Math.random() * Math.PI * 2; }
    ai.lastPos = { x: f.pos.x, z: f.pos.z }; ai.stuckT = 0;
  }
  if (ai.unstick > 0) { ai.unstick -= dt; mx = Math.sin(ai.unDir); mz = Math.cos(ai.unDir); }
  const dr = f.drunk / 100;
  if (dr > 0.2 && (mx || mz)) { const sway = Math.sin(G.t * 2.4 + f.seed) * dr * 0.45; const px = -mz, pz = mx; mx += px * sway; mz += pz * sway; }
  const ml = Math.hypot(mx, mz); if (ml > 1) { mx /= ml; mz /= ml; }
  const far = ai.goal ? Math.hypot(ai.goal.x - f.pos.x, ai.goal.z - f.pos.z) : 0;
  f.running = (mx || mz) && f.stam > (f.running ? 0.1 : 2.5) && (fleeing || (!tgt && far > 22) || (ai.goalType === 'item' && far > 10));
  const speed = 5.7 * (1 - dr * 0.25) * (f.running ? RUN_MUL : 1);
  f.vel.x = lerp(f.vel.x, mx * speed, Math.min(1, dt * 10));
  f.vel.z = lerp(f.vel.z, mz * speed, Math.min(1, dt * 10));
}

function updateLogic(f, dt, localCmd) {
  if (!f.alive) return;
  f.cd -= dt; f.rcd -= dt;
  if (f.ukon > 0) f.ukon -= dt;
  if (f.hidden) {
    f.hotelT -= dt; f.vel.x = f.vel.z = 0;
    if (f.hotelT <= 0) {
      const h = HOTELS[f.hotel];
      f.hidden = false; f.drunk = 0; f.lastHit = G.t;
      f.pos.x = h.zx + h.nx * 0.9; f.pos.z = h.zz + h.nz * 0.9; f.pos.y = surfaceAt(f.pos.x, f.pos.z, h.zy + 0.3); f.yaw = Math.atan2(h.nx, h.nz);
      if (f.ai) { f.ai.path = []; f.ai.think = 0; }
      fx({ k: 'hotelOut', i: f.idx, h: f.hotel });
    }
    return;
  }
  if (G.lastOrder) f.drunk += dt * 0.9;
  else if (G.t - f.lastHit > 3) f.drunk = Math.max(0, f.drunk - dt * (G.event.id === 'rain' ? 3.6 : 2.2));
  if (STAGE.zone && G.event.id === STAGE.zone.id && STAGE.zone.in(f.pos)) f.drunk = Math.max(0, f.drunk - dt * 3.2);
  if (f.drunk >= 100) { knockOut(f); return; }
  if (G.countdown > 0) { f.vel.x = f.vel.z = 0; }
  else if (f.ctrl === 'local') updateHuman(f, dt, localCmd);
  else if (f.ctrl === 'remote') updateHuman(f, dt, f.cmd);
  else updateAI(f, dt);
  f.pos.x += f.vel.x * dt; f.pos.z += f.vel.z * dt;
  for (const v of volsAt(f.pos.x, f.pos.z)) if (v.tag === 'esc' && f.pos.x > v.x0 && f.pos.x < v.x1 && f.pos.z > v.z0 && f.pos.z < v.z1 && Math.abs(topAt(v, f.pos.x, f.pos.z) - f.pos.y) < 0.4) f.pos.z += v.push * dt;
  resolveChar(f.pos, 0.45);
  followGround(f.pos, dt);
  if (f.running) { f.stam = Math.max(0, f.stam - dt); f.runT = 0; } else { f.runT += dt; if (f.runT > 0.8) f.stam = Math.min(STAMINA, f.stam + dt * 0.7); }
  for (let i = G.items.length - 1; i >= 0; i--) {
    const it = G.items[i];
    if (dist2(f.pos, it) < 1.2 * 1.2 && Math.abs(f.pos.y - it.y) < 1.6) { pickItem(f, it); removeItem(i); }
  }
  if (f.drunk > 8) for (let hi = 0; hi < HOTELS.length; hi++) {
    const h = HOTELS[hi];
    if (h.closed > 0) continue;
    if (Math.hypot(h.zx - f.pos.x, h.zz - f.pos.z) < 0.9 && Math.abs(f.pos.y - h.zy) < 1) {
      h.closed = HOTEL_COOLDOWN; f.hidden = true; f.hotelT = HOTEL_REST; f.hotel = hi;
      fx({ k: 'hotelIn', i: f.idx, h: hi });
      break;
    }
  }
}
function pickItem(f, it) {
  const info = ITEMS[it.type];
  let type = it.type;
  if (type === 'present') {
    type = ['rocket', 'tequila', 'champagne', 'ukon', 'water', 'rocket', 'chamisul'][(Math.random() * 7) | 0];
    fx({ k: 'gift', i: f.idx, s: ITEMS[type].label.split(' ')[0] });
  }
  if (ITEMS[type].kind === 'drink') f.setWeapon(type);
  else if (type === 'ukon') f.ukon = UKON_TIME;
  else if (type === 'water') f.drunk = Math.max(0, f.drunk - 32);
  else if (type === 'rocket') f.rockets = Math.min(ROCKET.max, f.rockets + ROCKET.pick);
  else if (type === 'chamisul') f.chami = Math.min(CHAMI_MAX, f.chami + CHAMI_PICK);
  fx({ k: 'pick', i: f.idx, t: ITEM_IDS.indexOf(it.type), x: +it.x.toFixed(1), y: +it.y.toFixed(2), z: +it.z.toFixed(1) });
}

function updateVisual(f, dt) {
  const M = f.model;
  M.g.visible = !f.hidden;
  M.crown.visible = G.event.id === 'king' && G.event.king === f.idx && f.alive;
  M.g.position.set(f.pos.x, f.pos.y, f.pos.z);
  if (!f.alive) {
    f.koT = Math.min(1, f.koT + dt * 2.5);
    M.inner.rotation.x = -Math.PI / 2 * easeOut(f.koT); M.inner.position.y = 0.25 * f.koT; M.inner.rotation.z = 0;
    M.ring.material.opacity = 0.25; M.buffRing.visible = false;
    return;
  }
  f.koT = 0;
  f.throwAnim = Math.max(0, f.throwAnim - dt); f.flash = Math.max(0, f.flash - dt);
  f.setBottle(drinkOf(f));
  const sp = Math.hypot(f.vel.x, f.vel.z);
  f.walk += sp * dt * 2.2;
  const sw = Math.sin(f.walk) * Math.min(1, sp / 4);
  M.legs[0].rotation.x = sw * 0.7; M.legs[1].rotation.x = -sw * 0.7;
  M.arms[0].rotation.x = -sw * 0.6;
  M.arms[1].rotation.x = f.throwAnim > 0 ? -2.6 * (f.throwAnim / 0.25) : sw * 0.6;
  M.inner.position.y = Math.abs(Math.sin(f.walk)) * 0.08 * Math.min(1, sp / 4);
  const dr = f.drunk / 100;
  M.inner.rotation.z = Math.sin(G.t * 2.3 + f.seed) * dr * 0.22;
  M.inner.rotation.x = Math.sin(G.t * 1.7 + f.seed) * dr * 0.1;
  M.g.rotation.y = f.yaw;
  M.cheekM.opacity = Math.min(0.9, dr * 1.1);
  M.skinM.color.copy(M.skin).lerp(new THREE.Color(0xff8a8a), dr * 0.55);
  if (f.flash > 0) M.skinM.color.lerp(new THREE.Color(0xffffff), f.flash * 2);
  M.buffRing.visible = f.ukon > 0;
  if (f.ukon > 0) { M.buffRing.rotation.z += dt * 3; M.buffRing.position.y = 0.4 + Math.sin(G.t * 4) * 0.15; }
  if (M.crown.visible) M.crown.rotation.y += dt * 2;
  // 自分のキャラがカメラに近すぎるときは少し透かす
  M.launcher.visible = f.rockets > 0;
  if (f.idx === G.myIdx) { const d = camera.position.distanceTo(new THREE.Vector3(f.pos.x, f.pos.y + 1.4, f.pos.z)); M.g.visible = !f.hidden && d > 1.1 && !VIEWS[G.view].fp; }
}

function updateProjectiles(dt) {
  for (let i = G.projs.length - 1; i >= 0; i--) {
    const p = G.projs[i];
    let dead = false;
    const sp = Math.hypot(p.vx, p.vy, p.vz);
    const steps = Math.max(1, Math.ceil(sp * dt / 0.4));
    const di = DRINK_IDS.indexOf(p.drink), g = p.rocket ? ROCKET.grav : GRAV;
    for (let s = 0; s < steps && !dead; s++) {
      const h = dt / steps;
      if (p.home) {
        if (targetable(p.home)) { const c = chest(p.home), dx = c.x - p.x, dy = c.y - p.y, dz = c.z - p.z, L = Math.hypot(dx, dy, dz) || 1, v = DRINKS.chamisul.speed; p.vx = dx / L * v; p.vy = dy / L * v; p.vz = dz / L * v; }
        else p.home = null;
      }
      p.x += p.vx * h; p.y += p.vy * h; p.z += p.vz * h; if (!p.home) p.vy -= g * h; p.age += h;
      for (const f of G.fighters) {
        if (f === p.owner || !targetable(f)) continue;
        if ((p.x - f.pos.x) ** 2 + (p.z - f.pos.z) ** 2 < 0.62 * 0.62 && p.y > f.pos.y - 0.1 && p.y < f.pos.y + 2.4) {
          if (p.rocket) { if (!explode(p, p.x, p.y, p.z)) damage(f, p.owner, p.drink, DRINKS[p.drink].dmg * 0.4, { kx: p.vx * 0.05, kz: p.vz * 0.05 }); }
          else applyHit(f, p);
          dead = true; break;
        }
      }
      if (dead) break;
      if (p.home) continue;
      const gy = surfaceAt(p.x, p.z, p.y + 0.3);
      const hitG = p.y <= gy + 0.05, hitW = !hitG && pointBlocked(p.x, p.y, p.z), timeUp = p.age > p.life;
      if (hitG || hitW || timeUp) {
        dead = true;
        if (p.rocket) explode(p, p.x, Math.max(p.y, gy + 0.1), p.z);
        else fx({ k: 'brk', x: +p.x.toFixed(1), y: +(hitW ? p.y : gy).toFixed(2), z: +p.z.toFixed(1), d: di, g: hitW ? 0 : 1 });
        break;
      }
    }
    placeProj(p, dt);
    if (dead) { scene.remove(p.mesh); G.projs.splice(i, 1); }
  }
}
function placeProj(p, dt) {
  p.mesh.position.set(p.x, p.y, p.z);
  if (p.rocket) {
    p.mesh.rotation.set(0, Math.atan2(p.vx, p.vz), 0); p.mesh.children[0].rotation.x = Math.PI / 2 - Math.atan2(p.vy, Math.hypot(p.vx, p.vz));
    p.trailT = (p.trailT || 0) - dt; if (p.trailT <= 0) { p.trailT = 0.03; burst(p.x - p.vx * 0.02, p.y, p.z - p.vz * 0.02, 0xbbbbbb, 2, 0.6); }
  } else { p.mesh.rotation.x += p.spin * dt; p.mesh.rotation.y = Math.atan2(p.vx, p.vz); }
}
const WAVES = [];
for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.RingGeometry(0.8, 1.0, 32), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })); m.rotation.x = -Math.PI / 2; m.visible = false; scene.add(m); const fl = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffe0a0, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); fl.visible = false; scene.add(fl); WAVES.push({ m, fl, t: 0 }); }
let waveIdx = 0;
function shockwave(x, y, z, col) { const w = WAVES[waveIdx++ % WAVES.length]; w.m.position.set(x, y + 0.3, z); w.fl.position.set(x, y + 0.8, z); w.m.material.color.set(col); w.t = 0.6; w.m.visible = w.fl.visible = true; }
function updateFx(dt) {
  for (const w of WAVES) { if (w.t <= 0) continue; w.t -= dt; const k = 1 - w.t / 0.6; w.m.scale.setScalar(1 + k * ROCKET.radius * 1.2); w.m.material.opacity = (1 - k) * 0.9; w.fl.scale.setScalar(0.5 + k * ROCKET.radius * 0.8); w.fl.material.opacity = (1 - k) * 0.6; if (w.t <= 0) w.m.visible = w.fl.visible = false; }
  for (const p of particles) {
    if (p.life <= 0) continue;
    p.life -= dt; p.v.y -= 14 * dt;
    p.m.position.addScaledVector(p.v, dt);
    p.m.material.opacity = Math.max(0, p.life / p.max);
    if (p.life <= 0) p.m.visible = false;
  }
  for (const p of puddles) {
    if (p.life <= 0) continue;
    p.life -= dt; p.m.material.opacity = Math.min(0.38, p.life / 3);
    if (p.life <= 0) p.m.visible = false;
  }
  for (const it of G.items) { it.t += dt; it.holder.position.y = 0.9 + Math.sin(it.t * 3) * 0.12; it.holder.rotation.y += dt * 1.8; }
}

function hostStep(dt, cmd) {
  if (G.countdown > 0) { G.countdown -= dt; for (const f of G.fighters) { f.vel.x = f.vel.z = 0; } return; }
  const sdt = G.over ? dt * 0.4 : dt;
  if (!G.over) {
    G.t += dt;
    G.clock = (G.clock + dt / (isNight(G.clock) ? 9 : 16)) % 24;
    if (!G.lastOrder && G.t >= LAST_ORDER) G.lastOrder = true;
    for (const h of HOTELS) h.closed = G.lastOrder ? 999 : Math.max(0, h.closed - dt);
    if (G.event.id) { G.event.t -= dt; const k = G.fighters[G.event.king]; if (G.event.t <= 0 || (G.event.id === 'king' && k && !k.alive)) endEvent(); }
    else if (G.t >= G.nextEvent) { startEvent(); G.nextEvent = G.t + EVENT_EVERY; }
    G.itemTimer -= dt;
    if (G.itemTimer <= 0) { G.itemTimer = G.lastOrder ? 3.2 : 4; if (G.items.length < 11) spawnItem(weightedItem()); }
  }
  for (const f of G.fighters) updateLogic(f, sdt, cmd);
  const fs = G.fighters.filter(targetable);
  for (let i = 0; i < fs.length; i++) for (let j = i + 1; j < fs.length; j++) {
    const a = fs[i].pos, b = fs[j].pos, dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz);
    if (d < 0.9 && d > 1e-4 && Math.abs(a.y - b.y) < 1.5) { const push = (0.9 - d) / 2; a.x -= dx / d * push; a.z -= dz / d * push; b.x += dx / d * push; b.z += dz / d * push; }
  }
  updateProjectiles(sdt);
}

// ---------------------------------------------------------------------
//  通信対戦(PeerJS:4けたの部屋番号でつなぐ。ホストが判定し、ゲストは操作を送る)
// ---------------------------------------------------------------------
const NET = { role: null, peer: null, code: '', name: '', guests: new Map(), hostConn: null, outEv: [], sendT: 0, inT: 0, gid: 1 };
const ID_PREFIX = 'nichome-nomase3-';
function makePeer(id) {
  const opts = { debug: 0, config: { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun1.l.google.com:19302' }] } };
  try {
    const q = new URLSearchParams(location.search);
    if (q.get('peerhost')) { opts.host = q.get('peerhost'); opts.port = +q.get('peerport') || 9000; opts.path = q.get('peerpath') || '/'; opts.secure = q.get('peersecure') === '1'; }
  } catch (e) { /* 何もしない */ }
  return id ? new Peer(id, opts) : new Peer(opts);
}
function lbStatus(t) { $('lbStatus').textContent = t || ''; }
function netError(err) {
  const type = err && err.type;
  const m = {
    'peer-unavailable': 'その番号の部屋が見つかりません。番号を確かめてね。',
    'network': '通信サーバーにつながりませんでした。電波を確かめてね(claude.ai上のプレビューでは通信対戦は使えません)。',
    'server-error': '通信サーバーにつながりませんでした。少し待って試してね。',
    'socket-error': '通信サーバーにつながりませんでした。',
    'browser-incompatible': 'このブラウザは通信対戦に対応していません。',
    'webrtc': 'この画面では通信対戦が使えません。公開したページで遊んでね。',
  }[type];
  return m || 'つながりませんでした。公開したページ(外部サイト)で開いて試してね。';
}
function leaveNet(msg) {
  const p = NET.peer;
  NET.role = null; NET.peer = null; NET.hostConn = null; NET.guests.clear(); NET.outEv = [];
  try { p && p.destroy(); } catch (e) { /* 何もしない */ }
  if (msg) toast(msg);
}
function sendTo(g, msg) { try { if (g.conn && g.conn.open) g.conn.send(msg); } catch (e) { /* 何もしない */ } }
function renderMembers() {
  const box = $('members'); box.innerHTML = '';
  const list = NET.role === 'host' ? lobbyList() : NET.lobby || [];
  for (let i = 0; i < MAX_FIGHTERS; i++) {
    const d = document.createElement('div'), m = list[i];
    if (m) d.textContent = `${i === 0 ? '👑' : '🍻'} ${(LOOKS[m.l] || LOOKS.normal).emoji} ${m.n}`; else { d.textContent = '🤖 CPU'; d.className = 'cpu'; }
    box.appendChild(d);
  }
}
const lobbyList = () => [{ n: PROFILE.name, l: PROFILE.look }, ...[...NET.guests.values()].filter((g) => g.ready).map((g) => ({ n: g.name, l: g.look }))];
function broadcastLobby() {
  const members = lobbyList();
  for (const g of NET.guests.values()) sendTo(g, { t: 'lobby', members });
  renderMembers();
}
function showRoomUI(code, host) {
  $('lbStart').classList.add('hidden'); $('lbRoom').classList.remove('hidden');
  $('roomCode').textContent = code;
  $('hostOnly').classList.toggle('hidden', !host); $('guestWait').classList.toggle('hidden', host);
  renderMembers();
}
// ---------------------------------------------------------------------
//  名前とキャラ選択(部屋に入った後/ひとりで対戦の前)
// ---------------------------------------------------------------------
const PROFILE = { name: 'あなた', look: 'normal' };
try { const p = JSON.parse(localStorage.getItem('nomase-prof') || 'null'); if (p) { PROFILE.name = cleanName(p.name) || PROFILE.name; if (PLAYABLE.includes(p.look)) PROFILE.look = p.look; } } catch (e) { /* 何もしない */ }
let profDone = null, pickLook = PROFILE.look;
function getNick() { return PROFILE.name; }
function openProfile(done, inRoom) {
  profDone = done;
  $('pfHead').textContent = inRoom ? `ROOM ${NET.code}` : 'PROFILE';
  $('nick').value = PROFILE.name === 'あなた' ? '' : PROFILE.name;
  pickLook = PROFILE.look; renderChars();
  $('pfStep1').classList.remove('hidden'); $('pfStep2').classList.add('hidden'); $('pfStatus').textContent = '';
  for (const id of ['title', 'lobby', 'result']) $(id).classList.add('hidden');
  $('profile').classList.remove('hidden');
  setTimeout(() => { try { $('nick').focus(); } catch (e) { /* 何もしない */ } }, 50);
}
function renderChars() {
  const box = $('charList'); box.innerHTML = '';
  for (const id of PLAYABLE) {
    const L = LOOKS[id], b = document.createElement('button');
    b.className = id === pickLook ? 'on' : ''; b.setAttribute('aria-pressed', id === pickLook);
    b.innerHTML = `<b>${L.emoji}</b><span>${L.name}</span><small>${L.desc}</small>`;
    b.addEventListener('click', () => { pickLook = id; renderChars(); SFX.beep(700); });
    box.appendChild(b);
  }
}
$('pfNext').addEventListener('click', () => {
  const n = cleanName($('nick').value);
  if (!n) { $('pfStatus').textContent = '名前を入れてね'; return; }
  PROFILE.name = n; $('pfStatus').textContent = '';
  $('pfStep1').classList.add('hidden'); $('pfStep2').classList.remove('hidden');
});
$('nick').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('pfNext').click(); });
$('pfBack').addEventListener('click', () => { $('pfStep2').classList.add('hidden'); $('pfStep1').classList.remove('hidden'); });
$('pfDone').addEventListener('click', () => {
  PROFILE.look = pickLook;
  try { localStorage.setItem('nomase-prof', JSON.stringify(PROFILE)); } catch (e) { /* 何もしない */ }
  $('profile').classList.add('hidden');
  const d = profDone; profDone = null; if (d) d();
});
function showLobby() { $('lobby').classList.remove('hidden'); renderMembers(); }
function sendProf() { try { NET.hostConn && NET.hostConn.open && NET.hostConn.send({ t: 'prof', name: PROFILE.name, look: PROFILE.look }); } catch (e) { /* 何もしない */ } }
$('editProf').addEventListener('click', () => openProfile(() => { showLobby(); if (NET.role === 'host') broadcastLobby(); else sendProf(); }, true));
function createRoom(tries = 0) {
  leaveNet();
  NET.name = getNick();
  const code = String(1000 + ((Math.random() * 9000) | 0));
  lbStatus('部屋を作っています…');
  let peer;
  try { peer = makePeer(ID_PREFIX + code); } catch (e) { lbStatus(netError({ type: 'webrtc' })); return; }
  NET.peer = peer; NET.role = 'host'; NET.code = code;
  const to = setTimeout(() => { if (NET.peer === peer && !peer.open) { lbStatus(netError({ type: 'network' })); leaveNet(); } }, 12000);
  peer.on('open', () => { clearTimeout(to); lbStatus(''); showRoomUI(code, true); openProfile(() => { showLobby(); broadcastLobby(); }, true); });
  peer.on('error', (err) => {
    clearTimeout(to);
    if (err.type === 'unavailable-id' && tries < 4) { createRoom(tries + 1); return; }
    if (NET.peer !== peer) return;
    if (!peer.open) { lbStatus(netError(err)); leaveNet(); }
  });
  peer.on('connection', (conn) => {
    const g = { id: NET.gid++, lastSeen: performance.now(), conn, name: 'ゲスト', ready: false, slot: -1, inGame: false };
    conn.on('open', () => {
      const count = [...NET.guests.values()].filter((x) => x.ready).length;
      if (count >= MAX_HUMANS - 1) { sendTo(g, { t: 'full' }); setTimeout(() => conn.close(), 500); return; }
      NET.guests.set(g.id, g);
    });
    conn.on('data', (msg) => hostOnData(g, msg));
    conn.on('close', () => hostLost(g));
    conn.on('error', () => hostLost(g));
  });
  peer.on('disconnected', () => { try { peer.reconnect(); } catch (e) { /* 何もしない */ } });
}
function hostOnData(g, msg) {
  g.lastSeen = performance.now();
  if (!msg || typeof msg !== 'object') return;
  if (msg.t === 'prof') { g.name = cleanName(msg.name) || g.name; g.look = LOOKS[msg.look] && PLAYABLE.includes(msg.look) ? msg.look : g.look; broadcastLobby(); return; }
  if (msg.t === 'hello') {
    g.name = cleanName(msg.name) || 'ゲスト'; g.look = PLAYABLE.includes(msg.look) ? msg.look : 'normal'; g.ready = true;
    sendTo(g, { t: 'welcome', code: NET.code });
    broadcastLobby();
    if (G.mode === 'play' && G.fighters.length) sendTo(g, { t: 'busy' });
  } else if (msg.t === 'i' && g.inGame && g.fighter) {
    g.fighter.cmd = { mx: +msg.mx || 0, mz: +msg.mz || 0, yaw: +msg.yaw || 0, fire: msg.f ? 1 : 0, rocket: msg.r ? 1 : 0, chami: msg.c ? 1 : 0, run: msg.u ? 1 : 0, ax: +msg.ax || 0, ay: +msg.ay || 0, az: +msg.az || 0 };
  }
}
function hostLost(g) {
  if (!NET.guests.has(g.id)) return;
  NET.guests.delete(g.id);
  const f = g.fighter;
  if (f && g.inGame && G.fighters.includes(f) && f.ctrl === 'remote') {
    f.ctrl = 'cpu'; f.human = false; f.makeAI(); f.cmd = null;
    fx({ k: 'left', i: f.idx });
    if (f.alive && !G.fighters.some((x) => x.alive && x.human)) { G.over = true; fx({ k: 'end', w: -1 }); }
  }
  broadcastLobby();
}
function joinRoom() {
  const code = ($('codeIn').value || '').replace(/\D/g, '');
  if (code.length !== 4) { lbStatus('4けたの番号を入れてね'); return; }
  leaveNet();
  NET.name = getNick();
  lbStatus('部屋をさがしています…');
  let peer;
  try { peer = makePeer(); } catch (e) { lbStatus(netError({ type: 'webrtc' })); return; }
  NET.peer = peer; NET.role = 'guest'; NET.code = code;
  const to = setTimeout(() => { if (NET.peer === peer && !(NET.hostConn && NET.hostConn.open)) { lbStatus('つながりませんでした。番号と電波を確かめてね。'); leaveNet(); } }, 15000);
  peer.on('open', () => {
    const conn = peer.connect(ID_PREFIX + code, { reliable: true, serialization: 'json' });
    NET.hostConn = conn;
    conn.on('open', () => { clearTimeout(to); NET.lastHost = performance.now(); conn.send({ t: 'hello', name: PROFILE.name, look: PROFILE.look }); lbStatus(''); });
    conn.on('data', guestOnData);
    conn.on('close', () => guestLost());
    conn.on('error', () => guestLost());
  });
  peer.on('error', (err) => { clearTimeout(to); if (NET.peer !== peer) return; if (!(NET.hostConn && NET.hostConn.open)) { lbStatus(netError(err)); leaveNet(); } });
}
function guestLost() {
  if (NET.role !== 'guest') return;
  leaveNet('ホストとの通信が切れました');
  goTitle();
}
function guestOnData(msg) {
  NET.lastHost = performance.now();
  if (!msg || typeof msg !== 'object') return;
  switch (msg.t) {
    case 'welcome': showRoomUI(NET.code, false); openProfile(() => { showLobby(); sendProf(); }, true); break;
    case 'lobby': NET.lobby = (msg.members || []).slice(0, MAX_HUMANS).map((m) => ({ n: cleanName(m && m.n), l: m && LOOKS[m.l] ? m.l : 'normal' })); renderMembers(); break;
    case 'full': lbStatus('この部屋は満員です'); leaveNet(); break;
    case 'busy': lbStatus('いま対戦中です。次の試合から参加できます'); break;
    case 'start': lbStatus(''); startMatchGuest(msg); break;
    case 's': if (G.mode === 'play' && G.fighters.length) applySnapshot(msg); break;
  }
}
setInterval(() => {
  const now = performance.now();
  if (NET.role === 'host') {
    for (const g of [...NET.guests.values()]) {
      if (now - g.lastSeen > 8000) { hostLost(g); try { g.conn.close(); } catch (e) { /* 何もしない */ } }
      else if (!g.inGame || G.mode !== 'play') sendTo(g, { t: 'ping' });
    }
  } else if (NET.role === 'guest' && NET.hostConn && NET.hostConn.open) {
    try { NET.hostConn.send({ t: 'ping' }); } catch (e) { /* 何もしない */ }
    if (NET.lastHost && now - NET.lastHost > 8000) guestLost();
  }
}, 1500);
const r1 = (v) => Math.round(v * 10) / 10, r2 = (v) => Math.round(v * 100) / 100;
function makeSnapshot() {
  return {
    t: 's', tm: r1(G.t), cd: r2(G.countdown), lo: G.lastOrder ? 1 : 0, ck: r2(G.clock),
    ev: [G.event.id ? EVENT_IDS.indexOf(G.event.id) : -1, r1(G.event.t), G.event.king],
    f: G.fighters.map((f) => [r2(f.pos.x), r2(f.pos.z), r2(f.yaw), r1(f.drunk), f.alive ? 1 : 0, DRINK_IDS.indexOf(f.weapon), f.ammo === Infinity ? -1 : f.ammo, r1(f.ukon), f.hidden ? 1 : 0, f.throwAnim > 0.15 ? 1 : 0, r1(f.vel.x), r1(f.vel.z), f.kills, f.hits, DRINK_IDS.indexOf(f.lastDrink), r1(f.diedAt), r2(f.pos.y), f.rockets, f.chami, r1(f.stam), f.running ? 1 : 0]),
    p: G.projs.map((p) => [p.id, r2(p.x), r2(p.y), r2(p.z), r1(p.vx), r1(p.vy), r1(p.vz), DRINK_IDS.indexOf(p.drink), p.rocket ? 1 : 0]),
    it: G.items.map((it) => [it.id, ITEM_IDS.indexOf(it.type), r1(it.x), r1(it.z), r2(it.y)]),
    h: HOTELS.map((h) => r1(h.closed)),
    e: NET.outEv.splice(0),
  };
}
function hostBroadcast(dt) {
  NET.sendT -= dt;
  if (NET.sendT > 0) return;
  NET.sendT = 0.05;
  const snap = makeSnapshot();
  for (const g of NET.guests.values()) if (g.inGame) sendTo(g, snap);
}
function applySnapshot(s) {
  G.t = +s.tm || 0; G.countdown = +s.cd || 0; G.lastOrder = !!s.lo; if (s.ck !== undefined) G.clock = +s.ck;
  const ev = s.ev || [-1, 0, -1];
  G.event = { id: ev[0] >= 0 ? EVENT_IDS[ev[0]] : null, t: +ev[1] || 0, king: ev[2] | 0 };
  (s.f || []).forEach((a, i) => {
    const f = G.fighters[i]; if (!f || !Array.isArray(a)) return;
    f.net = { x: +a[0], z: +a[1], y: +a[16] || 0 };
    if (!f.netInit) { f.pos.x = f.net.x; f.pos.z = f.net.z; f.pos.y = f.net.y; f.netInit = true; }
    f.yawT = +a[2]; f.drunk = +a[3]; f.alive = !!a[4];
    f.weapon = DRINK_IDS[a[5]] || 'beer'; f.ammo = a[6] < 0 ? Infinity : a[6] | 0; f.ukon = +a[7]; f.hidden = !!a[8];
    if (a[9]) f.throwAnim = Math.max(f.throwAnim, 0.25);
    f.rockets = a[17] | 0; f.chami = a[18] | 0; f.stam = +a[19]; f.running = !!a[20];
    f.vel.x = +a[10]; f.vel.z = +a[11]; f.kills = a[12] | 0; f.hits = a[13] | 0; f.lastDrink = DRINK_IDS[a[14]] || 'beer'; f.diedAt = +a[15];
  });
  const seen = new Set();
  for (const a of s.p || []) {
    const id = a[0]; seen.add(id);
    let p = G.projs.find((q) => q.id === id);
    if (!p) p = addProj({ id, x: +a[1], y: +a[2], z: +a[3], vx: +a[4], vy: +a[5], vz: +a[6], drink: DRINK_IDS[a[7]] || 'beer', rocket: a[8] ? 1 : 0, owner: null });
    else { p.x = +a[1]; p.y = +a[2]; p.z = +a[3]; p.vy = +a[5]; }
  }
  for (let i = G.projs.length - 1; i >= 0; i--) if (!seen.has(G.projs[i].id)) { scene.remove(G.projs[i].mesh); G.projs.splice(i, 1); }
  const seenI = new Set();
  for (const a of s.it || []) {
    seenI.add(a[0]);
    if (!G.items.some((it) => it.id === a[0])) spawnItem(ITEM_IDS[a[1]] || 'water', { x: +a[2], z: +a[3], y: +a[4] || 0 }, a[0]);
  }
  for (let i = G.items.length - 1; i >= 0; i--) if (!seenI.has(G.items[i].id)) removeItem(i);
  (s.h || []).forEach((v, i) => { if (HOTELS[i]) HOTELS[i].closed = +v; });
  for (const e of s.e || []) if (e && typeof e === 'object') applyFx(e);
}
function guestStep(dt) {
  for (const f of G.fighters) {
    if (f.net) {
      f.pos.x = lerp(f.pos.x, f.net.x + f.vel.x * 0.05, Math.min(1, dt * 14));
      f.pos.z = lerp(f.pos.z, f.net.z + f.vel.z * 0.05, Math.min(1, dt * 14));
      f.pos.y = lerp(f.pos.y, f.net.y, Math.min(1, dt * 14));
      if (f.yawT !== undefined) f.yaw = lerpAngle(f.yaw, f.yawT, dt * 14);
    }
  }
  for (const p of G.projs) { p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vy -= (p.rocket ? ROCKET.grav : GRAV) * dt; placeProj(p, dt); }
  const cmd = buildLocalCmd(dt);
  NET.inT -= dt;
  if (NET.inT <= 0 && NET.hostConn && NET.hostConn.open) {
    NET.inT = 0.05;
    try { NET.hostConn.send({ t: 'i', mx: r2(cmd.mx), mz: r2(cmd.mz), yaw: r2(cmd.yaw), f: cmd.fire, r: cmd.rocket, c: cmd.chami, u: cmd.run, ax: r2(cmd.ax), ay: r2(cmd.ay), az: r2(cmd.az) }); } catch (e) { /* 何もしない */ }
  }
}

// ---------------------------------------------------------------------
//  カメラ:肩ごしの3人称(目線はビルの1階くらい)
// ---------------------------------------------------------------------
function camFocus() {
  if (G.me && (G.me.alive || !G.spectating)) return G.me;
  return G.fighters.filter((f) => f.alive).sort((a, b) => a.drunk - b.drunk)[0] || G.me;
}
const camTmp = new THREE.Vector3();
const CAM_SOLID = new Set(['bldg', 'deck', 'stair', 'plaza', 'pillar', 'hill', 'island', 'ceil', 'glass']);
function camBlocked(x, y, z) {
  for (const [ox, oz] of [[0, 0], [0.32, 0], [-0.32, 0], [0, 0.32], [0, -0.32]]) {
    const xx = x + ox, zz = z + oz;
    for (const v of volsAt(xx, zz)) {
      if (!CAM_SOLID.has(v.tag) || xx < v.x0 || xx > v.x1 || zz < v.z0 || zz > v.z1) continue;
      if (y >= v.y0 - 0.25 && y <= topAt(v, xx, zz) + 0.2) return true;
    }
  }
  return false;
}
function updateCamera(dt, f) {
  const d = camFwd(), R = rightOf(G.camYaw);
  const V = VIEWS[(f === G.me || G.view !== 2) ? G.view : 0];
  const px = f.pos.x, py = f.pos.y + V.up, pz = f.pos.z;
  let back = V.back, right = V.right;
  // 肩の横が壁なら横のずらしを小さく
  if (!V.fp) for (let k = 4; k >= 0; k--) { const rr = V.right * k / 4; if (!camBlocked(px + R.x * rr, py, pz + R.z * rr)) { right = rr; break; } if (k === 0) right = 0; }
  const want = (b) => ({ x: px - d.x * b + R.x * right, y: py - d.y * b + (V.fp ? 0 : 0.25), z: pz - d.z * b + R.z * right });
  // 壁・天井の中に入らないように近づける(木や竹では引っかからない)
  if (!V.fp) for (let k = 1; k <= 16; k++) {
    const t = k / 16, w = want(V.back * t);
    if (camBlocked(w.x, w.y, w.z)) { back = Math.max(0.35, V.back * (t - 0.08)); break; }
  }
  // 近づくのはすぐ、離れるのはゆっくり(カクつき防止)
  G.camBack = back < (G.camBack ?? back) ? back : lerp(G.camBack ?? back, back, Math.min(1, dt * 4));
  const w = want(G.camBack);
  let sx = 0, sy = 0;
  if (G.shake > 0) { G.shake -= dt; sx = rand(-0.08, 0.08); sy = rand(-0.08, 0.08); }
  camera.position.set(w.x + sx, w.y + sy, w.z);
  camTmp.set(w.x + d.x * 10, w.y + d.y * 10, w.z + d.z * 10);
  camera.lookAt(camTmp);
  const p = G.me;
  if (p && p.alive) {
    const dr = p.drunk / 100;
    camera.rotation.z += Math.sin(G.t * 1.3) * dr * 0.05;
    const fovT = (innerHeight > innerWidth ? 72 : 62) + Math.sin(G.t * 1.9) * dr * 3;
    if (Math.abs(camera.fov - fovT) > 0.05) { camera.fov = fovT; camera.updateProjectionMatrix(); }
  }
}

// ---------------------------------------------------------------------
//  レーダー:近くの円に入った相手だけ映る
// ---------------------------------------------------------------------
const radar = $('radar'), rctx = radar.getContext('2d');
const RW = radar.width, RC = RW / 2, RVIEW = 40, RS = (RC - 6) / RVIEW;
function drawRadar() {
  const me = camFocus(); if (!me) return;
  const yaw = G.camYaw, F = fwdOf(yaw), R = rightOf(yaw);
  const tr = (x, z) => { const dx = x - me.pos.x, dz = z - me.pos.z; return [RC + (dx * R.x + dz * R.z) * RS, RC - (dx * F.x + dz * F.z) * RS]; };
  rctx.clearRect(0, 0, RW, RW);
  rctx.save();
  rctx.beginPath(); rctx.arc(RC, RC, RC - 2, 0, Math.PI * 2); rctx.clip();
  rctx.fillStyle = 'rgba(40,36,56,.85)'; rctx.fillRect(0, 0, RW, RW);
  // 建物(道は空いた所)
  rctx.fillStyle = 'rgba(120,96,170,.9)';
  for (const r of SOLIDS) {
    if (Math.abs((r.x0 + r.x1) / 2 - me.pos.x) > 70 || Math.abs((r.z0 + r.z1) / 2 - me.pos.z) > 70) continue;
    const pts = [tr(r.x0, r.z0), tr(r.x1, r.z0), tr(r.x1, r.z1), tr(r.x0, r.z1)];
    rctx.beginPath(); rctx.moveTo(...pts[0]); for (const p of pts.slice(1)) rctx.lineTo(...p); rctx.closePath(); rctx.fill();
  }
  const poly = (r, col) => { const pts = [tr(r.x0, r.z0), tr(r.x1, r.z0), tr(r.x1, r.z1), tr(r.x0, r.z1)]; rctx.fillStyle = col; rctx.beginPath(); rctx.moveTo(...pts[0]); for (const p of pts.slice(1)) rctx.lineTo(...p); rctx.closePath(); rctx.fill(); };
  if (G.stageId === 'station') {
    const near = (r) => Math.abs((r.x0 + r.x1) / 2 - me.pos.x) < 90 && Math.abs((r.z0 + r.z1) / 2 - me.pos.z) < 90;
    for (const r of S_RADAR.solid) if (near(r)) poly(r, 'rgba(120,96,170,.9)');
    const up = me.pos.y > SF2 - 1;
    for (const r of S_RADAR.floor2) if (near(r)) poly(r, up ? 'rgba(120,170,255,.75)' : 'rgba(120,170,255,.22)');
    for (const r of S_RADAR.stairs) if (near(r)) poly(r, 'rgba(240,200,60,.75)');
    if (me.pos.y < -1) for (const r of S_RADAR.under) poly(r, 'rgba(90,220,140,.6)');
  } else if (G.stageId === 'gym') {
    const near = (r) => Math.abs((r.x0 + r.x1) / 2 - me.pos.x) < 90 && Math.abs((r.z0 + r.z1) / 2 - me.pos.z) < 90;
    poly({ x0: GX, x1: GX + 90, z0: 0, z1: 64 }, 'rgba(70,50,120,.55)');
    for (const r of G_RADAR.solid) if (near(r)) poly(r, 'rgba(160,110,230,.95)');
  } else if (G.stageId === 'kabuki') {
    const near = (r) => Math.abs((r.x0 + r.x1) / 2 - me.pos.x) < 90 && Math.abs((r.z0 + r.z1) / 2 - me.pos.z) < 90;
    const j = kFloorOf(me.pos.y), Bx = KX;
    for (const r of K_RADAR.plaza) if (near(r)) poly(r, 'rgba(120,96,170,.9)');
    poly({ x0: Bx, x1: Bx + 64, z0: 0, z1: 80 }, j === 0 && me.pos.x - KX > 64 ? 'rgba(120,96,170,.9)' : 'rgba(70,60,110,.55)');
    if (j === K_YP) poly({ x0: Bx + 64, x1: Bx + 72, z0: 42, z1: 78 }, 'rgba(70,60,110,.55)');
    if (j === 1) poly({ x0: Bx + 64, x1: Bx + 74, z0: 12, z1: 24 }, 'rgba(70,60,110,.55)');
    if (j === 0) poly({ x0: Bx, x1: Bx + 49, z0: 0, z1: 18 }, 'rgba(120,96,170,.9)');
    for (const r of K_RADAR.floors[j]) if (near(r)) poly(r, 'rgba(150,110,210,.95)');
    for (const r of K_RADAR.stairs[j]) if (near(r)) poly(r, 'rgba(240,200,60,.75)');
  } else {
    // 新宿御苑(芝生・竹林・池)
    if (me.pos.z > 40) {
      poly(PARK, 'rgba(70,120,60,.9)'); poly({ x0: 6, x1: 57, z0: 112, z1: 172 }, 'rgba(40,80,40,.95)');
      for (const r of [...POND_A, ...POND_B]) poly(r, 'rgba(80,150,220,.95)');
      for (const r of [GREENHOUSE, RESTHOUSE, ...HEDGE_AREAS]) poly(r, 'rgba(120,96,170,.7)');
    }
    // 歩道橋と広場
    for (const r of [BRIDGE, PLAZA]) poly(r, 'rgba(120,170,255,.8)');
  }
  // 索敵の円
  rctx.strokeStyle = 'rgba(127,246,255,.55)'; rctx.lineWidth = 2;
  rctx.beginPath(); rctx.arc(RC, RC, RADAR_R * RS, 0, Math.PI * 2); rctx.stroke();
  rctx.strokeStyle = 'rgba(127,246,255,.25)'; rctx.beginPath(); rctx.arc(RC, RC, RADAR_R * RS / 2, 0, Math.PI * 2); rctx.stroke();
  // ホテル
  for (const h of HOTELS) {
    const [x, y] = tr(h.zx, h.zz);
    rctx.fillStyle = h.closed > 0 ? '#777' : '#ff4fb8'; rctx.fillRect(x - 8, y - 8, 16, 16);
    rctx.fillStyle = '#fff'; rctx.font = 'bold 13px sans-serif'; rctx.textAlign = 'center'; rctx.textBaseline = 'middle'; rctx.fillText('H', x, y + 1);
  }
  for (const it of G.items) {
    if (dist2(me.pos, it) > RVIEW * RVIEW) continue;
    const [x, y] = tr(it.x, it.z); rctx.fillStyle = it.type === 'water' ? '#6fc8ff' : it.type === 'ukon' ? '#ffd21f' : '#ffffff';
    rctx.beginPath(); rctx.arc(x, y, 4, 0, Math.PI * 2); rctx.fill();
  }
  // 相手(円の中だけ)
  for (const f of G.fighters) {
    if (f === me || f.hidden || !f.alive) continue;
    const king = G.event.id === 'king' && G.event.king === f.idx;
    if (!king && Math.hypot(f.pos.x - me.pos.x, f.pos.z - me.pos.z) > RADAR_R) continue;
    const [x, y] = tr(f.pos.x, f.pos.z);
    rctx.fillStyle = hex(f.def.color); rctx.beginPath(); rctx.arc(x, y, 8, 0, Math.PI * 2); rctx.fill();
    rctx.strokeStyle = king ? '#ffd21f' : '#fff'; rctx.lineWidth = king ? 4 : 2; rctx.stroke();
    const dy = f.pos.y - me.pos.y;
    if (Math.abs(dy) > 2) { rctx.fillStyle = '#fff'; rctx.font = 'bold 14px sans-serif'; rctx.textAlign = 'center'; rctx.fillText(dy > 0 ? '▲' : '▼', x, y - 14); }
  }
  // 自分
  rctx.fillStyle = '#7ff6ff'; rctx.beginPath(); rctx.moveTo(RC, RC - 12); rctx.lineTo(RC + 8, RC + 8); rctx.lineTo(RC, RC + 3); rctx.lineTo(RC - 8, RC + 8); rctx.closePath(); rctx.fill();
  rctx.restore();
  rctx.strokeStyle = 'rgba(255,255,255,.6)'; rctx.lineWidth = 3; rctx.beginPath(); rctx.arc(RC, RC, RC - 2, 0, Math.PI * 2); rctx.stroke();
}

// ---------------------------------------------------------------------
//  HUD
// ---------------------------------------------------------------------
const DRUNK_WORDS = [[0, 'しらふ'], [20, 'ほろ酔い'], [45, 'いい感じ'], [65, 'ベロベロ'], [85, '限界寸前!']];
const projV = new THREE.Vector3();
let tagTick = 0;
function updateHUD(dt) {
  const p = G.me;
  const d = Math.round(p.drunk);
  $('gFill').style.width = d + '%';
  let w = 'しらふ'; for (const [v, s] of DRUNK_WORDS) if (d >= v) w = s;
  $('gText').textContent = p.hidden ? '🏨 ホテルで休憩中…' : `酔い度 ${d}% ${w}`;
  const id = drinkOf(p), D = DRINKS[id];
  $('wName').textContent = D.name; $('wAbv').textContent = D.abv + '%';
  $('wAmmo').textContent = (G.event.id === 'champ' ? '飲み放題' : p.ammo === Infinity ? '∞' : `残り${p.ammo}杯`) + (p.rockets > 0 ? ` 🚀×${p.rockets}` : '');
  $('clock').textContent = `${isNight(G.clock) ? '🌙' : G.clock < 7 || G.clock > 17.4 ? '🌇' : '☀️'} ${fmtClock(G.clock)}`;
  const cRdy = p.chami > 0 && p.alive && !!chamiTarget(p);
  if ((atkMode === 'rocket' && p.rockets <= 0) || (atkMode === 'chami' && p.chami <= 0)) setAtkMode('drink');
  modeBtn('rocket').classList.toggle('empty', p.rockets <= 0); $('mRocket').textContent = `×${p.rockets}`;
  modeBtn('chami').classList.toggle('empty', p.chami <= 0); modeBtn('chami').classList.toggle('ready', cRdy && atkMode !== 'chami'); $('mChami').textContent = `×${p.chami}`;
  const ico = id === 'champagne' ? '🍾' : id === 'tequila' ? '🌵' : id === 'highball' ? '🥃' : id === 'water' ? '💧' : '🍺';
  $('mDrinkIco').textContent = ico;
  if (atkMode === 'chami') { $('fireIco').textContent = '🍶'; $('fireTxt').textContent = cRdy ? '必中!' : '近づいて'; }
  else if (atkMode === 'rocket') { $('fireIco').textContent = '🚀'; $('fireTxt').textContent = '発射'; }
  else { $('fireIco').textContent = ico; $('fireTxt').textContent = '投げる'; }
  $('stamBar').style.width = (p.stam / STAMINA * 100) + '%';
  if (p.chami > 0) $('wAmmo').textContent += ` 🍶×${p.chami}`;
  $('buff').textContent = p.ukon > 0 ? `💛 ウコン効果 あと${Math.ceil(p.ukon)}秒` : (G.event.id === 'king' && G.event.king === p.idx ? '👑 あなたが王様!逃げ切れ!' : '');
  $('alive').textContent = `残り ${G.fighters.filter((f) => f.alive).length}人`;
  $('timer').textContent = G.lastOrder ? fmtTime(G.t) : `L.O.まで ${fmtTime(LAST_ORDER - G.t)}`;
  $('lo').style.display = G.lastOrder ? 'block' : 'none';
  if (G.event.id) { const E = EVENTS[G.event.id]; $('evline').textContent = `${E.icon} ${E.name} あと${Math.ceil(G.event.t)}秒`; }
  else $('evline').textContent = NET.role === 'guest' || G.countdown > 0 ? '' : `次のイベントまで ${fmtTime(Math.max(0, G.nextEvent - G.t))}`;
  $('vig').style.opacity = p.alive ? Math.max(0, (p.drunk - 35) / 65) : 0;
  if (dmgT > 0) { dmgT -= dt; if (dmgT <= 0) $('dmg').style.opacity = 0; }
  // 名前札は見えている相手だけ(壁ごしには出さない)
  tagTick -= dt;
  const checkLos = tagTick <= 0; if (checkLos) tagTick = 0.15;
  const cp = { x: camera.position.x, y: camera.position.y, z: camera.position.z };
  for (const f of G.fighters) {
    if (f.idx === G.myIdx) { f.tag.style.display = 'none'; continue; }
    projV.set(f.pos.x, f.pos.y + (f.alive ? 2.75 : 1.0), f.pos.z).project(camera);
    let vis = !f.hidden && projV.z < 1 && Math.abs(projV.x) < 1.1 && Math.abs(projV.y) < 1.1 && dist2(f.pos, camera.position) < 45 * 45;
    if (vis && checkLos) f.tagSeen = canSee(cp, { x: f.pos.x, y: f.pos.y + 1.6, z: f.pos.z });
    vis = vis && f.tagSeen;
    f.tag.style.display = vis ? '' : 'none';
    if (vis) {
      f.tag.style.left = ((projV.x + 1) / 2 * innerWidth) + 'px';
      f.tag.style.top = ((1 - projV.y) / 2 * innerHeight) + 'px';
      if (f.alive && f.tagBar) f.tagBar.style.width = f.drunk + '%';
    }
  }
}
function uiTick() {
  if (G.countdown > 0) {
    const n = Math.ceil(G.countdown);
    if (n !== G.ui.cd) { G.ui.cd = n; banner(`${n}<small>ステージ:${STAGE.name}</small>`, 0.9); SFX.beep(520); }
  } else if (G.ui.cd !== 0) { G.ui.cd = 0; banner('乾杯!🍻<small>最後まで立っていた人の勝ち</small>', 1.3); SFX.beep(880); }
  if (G.lastOrder && !G.ui.lo) { G.ui.lo = true; banner('🍸 ラストオーダー!<small>ホテルは閉店。ここから全員どんどん酔っていく</small>', 2.2); SFX.beep(990); }
  if (G.event.id !== G.ui.ev) {
    G.ui.ev = G.event.id;
    if (G.event.id) {
      const E = EVENTS[G.event.id];
      let sub = E.desc;
      if (G.event.id === 'king') sub = G.event.king === G.myIdx ? 'あなたが王様!20秒逃げ切れ!(レーダーに全員から映る)' : `王様は ${esc(G.fighters[G.event.king]?.name || '?')}。レーダーに映るので狙え!`;
      banner(`${E.icon} ${E.name}<small>${sub}</small>`, 2.4);
      SFX.win();
    }
  }
}

// ---------------------------------------------------------------------
//  昼と夜:時間が自動で進む(夕方→夜→明け方→昼)
// ---------------------------------------------------------------------
function lawnPoint() {
  for (let k = 0; k < 40; k++) {
    const x = rand(-60, -8), z = rand(114, 182);
    if (volsIn(x - 1.2, x + 1.2, z - 1.2, z + 1.2).some((v) => v.top > 0.5 && inRect(x, z, v, 1.0))) continue;
    return { x, z, y: 0 };
  }
  return { x: -30, z: 145, y: 0 };
}
G.clock = 18.6;
const C = (h) => new THREE.Color(h);
const ENV_KEYS = [
  [0, C(0x161230), C(0x221a3c), C(0x7a76b8), C(0x2a2030), 1.15, C(0x8890c8), 0.5, 0.3, 1.0, 1],
  [4.4, C(0x1a1636), C(0x262040), C(0x7a76b8), C(0x2a2030), 1.15, C(0x8890c8), 0.5, 0.3, 1.0, 1],
  [5.6, C(0xd88a6a), C(0xb08a90), C(0xc0a8c8), C(0x5a4a40), 1.6, C(0xffb080), 1.4, 0.45, 0.6, 0.5],
  [7, C(0x9ccaf0), C(0xc0d4e8), C(0xe0ecff), C(0x6a6a5a), 2.1, C(0xfff0d8), 2.4, 0.55, 0.15, 0],
  [16, C(0x9ccaf0), C(0xc0d4e8), C(0xe0ecff), C(0x6a6a5a), 2.1, C(0xfff0d8), 2.4, 0.55, 0.15, 0],
  [17.4, C(0xe8a070), C(0xc89a90), C(0xd8b0b8), C(0x5a4a40), 1.7, C(0xffa060), 1.6, 0.45, 0.5, 0.4],
  [18.7, C(0x3a2a5a), C(0x3a2c50), C(0x8a80c0), C(0x2a2030), 1.3, C(0x9a90d0), 0.7, 0.35, 0.95, 1],
  [24, C(0x161230), C(0x221a3c), C(0x7a76b8), C(0x2a2030), 1.15, C(0x8890c8), 0.5, 0.3, 1.0, 1],
];
const envTmp = { sky: new THREE.Color(), fog: new THREE.Color(), hs: new THREE.Color(), hg: new THREE.Color(), sc: new THREE.Color() };
const TOWER_NIGHT = C(0x141020), TOWER_DAY = C(0x7a8aa4), RAIN_SKY = C(0x4a4e5a);
let rainMix = 0;
function applyEnv(hour, dt) {
  let i = 0; while (i < ENV_KEYS.length - 2 && hour >= ENV_KEYS[i + 1][0]) i++;
  const A = ENV_KEYS[i], B = ENV_KEYS[i + 1], t = clamp((hour - A[0]) / (B[0] - A[0]), 0, 1);
  rainMix = lerp(rainMix, G.event.id === 'rain' && G.mode === 'play' ? 1 : 0, Math.min(1, dt * 1.5));
  envTmp.sky.copy(A[1]).lerp(B[1], t).lerp(RAIN_SKY, rainMix * 0.6);
  envTmp.fog.copy(A[2]).lerp(B[2], t).lerp(RAIN_SKY, rainMix * 0.6);
  scene.background.copy(envTmp.sky); scene.fog.color.copy(envTmp.fog);
  const day = lerp(A[10] < 0.5 ? 1 : 0, B[10] < 0.5 ? 1 : 0, t);
  scene.fog.near = lerp(lerp(45, 70, day), 18, rainMix); scene.fog.far = lerp(lerp(150, 260, day), 75, rainMix);
  if (G.stageId === 'kabuki') { scene.fog.near *= 2.2; scene.fog.far *= 2.4; }
  HEMI.color.copy(A[3]).lerp(B[3], t); HEMI.groundColor.copy(A[4]).lerp(B[4], t); HEMI.intensity = lerp(A[5], B[5], t) * (1 - rainMix * 0.3);
  SUN.color.copy(A[6]).lerp(B[6], t); SUN.intensity = lerp(A[7], B[7], t) * (1 - rainMix * 0.6);
  const ang = (hour - 6) / 12 * Math.PI; SUN.position.set(Math.cos(ang) * -80, Math.max(15, Math.sin(ang) * 90 + 20), 30);
  AMB.intensity = lerp(A[8], B[8], t);
  const emi = lerp(A[9], B[9], t);
  for (const F of FACADES) F.mat.emissiveIntensity = emi;
  const pool = lerp(A[10], B[10], t);
  if (POOL_MESH) POOL_MESH.material.opacity = 0.22 * pool;
  if (PARK_POOL_MESH) PARK_POOL_MESH.material.opacity = 0.22 * pool;
  TOWER_MAT.color.copy(TOWER_NIGHT).lerp(TOWER_DAY, day);
  RAIN.visible = rainMix > 0.05; RAIN.material.opacity = 0.45 * rainMix;
}
const RAIN = (() => {
  const n = 900, pos = new Float32Array(n * 6);
  for (let i = 0; i < n; i++) { const x = rand(-30, 30), y = rand(0, 24), z = rand(-30, 30); pos.set([x, y, z, x + 0.05, y - 0.9, z], i * 6); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xb8c8e8, transparent: true, opacity: 0, depthWrite: false }));
  m.frustumCulled = false; m.visible = false; scene.add(m); return m;
})();
function updateRain(dt) {
  if (!RAIN.visible) return;
  const p = RAIN.geometry.attributes.position, a = p.array;
  for (let i = 0; i < a.length; i += 6) {
    a[i + 1] -= dt * 28; a[i + 4] -= dt * 28;
    if (a[i + 4] < 0) { const y = 24 + rand(0, 4); a[i + 1] = y; a[i + 4] = y - 0.9; }
  }
  p.needsUpdate = true;
  RAIN.position.set(Math.round(camera.position.x / 4) * 4, 0, Math.round(camera.position.z / 4) * 4);
}
const fmtClock = (h) => `${String(Math.floor(h) % 24).padStart(2, '0')}:${String(Math.floor((h % 1) * 60)).padStart(2, '0')}`;
const isNight = (h) => h >= 18.7 || h < 5.6;

// ---------------------------------------------------------------------
//  メインループ
// ---------------------------------------------------------------------
let last = performance.now(), titleT = 0;
function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.fov = innerHeight > innerWidth ? 72 : 62;
  camera.updateProjectionMatrix();
  stickHome();
}
addEventListener('resize', resize); resize();

function step(dt) {
  if (G.mode === 'play' && G.fighters.length) {
    if (G.stageId === 'station') { for (const f of updateStation(dt, G.t, G.event, NET.role === 'guest' ? null : G.fighters)) if (f === G.me) toast('🚃 電車に乗って、となりのホームへ!'); } else if (G.stageId === 'kabuki') updateKabuki(dt, G.t, G.event); else if (G.stageId === 'gym') updateGym(dt, G.t, G.event); else updateDoors(dt, G.fighters);
    if (NET.role === 'guest') guestStep(dt);
    else { const cmd = buildLocalCmd(dt); hostStep(dt, cmd); if (NET.role === 'host') hostBroadcast(dt); }
    for (const f of G.fighters) updateVisual(f, dt);
    updateHotelVisuals(G.t);
    updateFx(dt); applyEnv(G.clock, dt); updateRain(dt);
    BGM.mode = G.lastOrder ? 'lo' : 'play';
    uiTick();
    if (G.resultT > 0) { G.resultT -= dt; if (G.resultT <= 0 && !G.spectating) showResult(); }
    updateCamera(dt, camFocus());
    updateHUD(dt); drawRadar();
  } else if (G.mode === 'title') {
    titleT += dt;
    const z = 50 - ((titleT * 3) % 90);
    camera.position.set(Math.sin(titleT * 0.3) * 1.2, 3.0, z);
    camera.lookAt(Math.sin(titleT * 0.2) * 3, 4.5, z - 12);
    if (G.stageId !== 'city') setStage('city');
    updateHotelVisuals(titleT); updateDoors(dt, []);
    updateFx(dt); applyEnv(G.clock, dt); BGM.mode = 'title';
  }
  if (bannerT > 0) { bannerT -= dt; if (bannerT <= 0) $('banner').classList.remove('on'); }
}
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (G.paused && G.mode !== 'play') closePause();
  if (!(G.paused && !NET.role)) step(dt);
  renderer.render(scene, camera);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
setInterval(() => {
  if (NET.role === 'host' && G.mode === 'play' && document.hidden) { const cmd = buildLocalCmd(0.05); hostStep(0.05, cmd); hostBroadcast(0.05); }
}, 50);
Object.assign(G, { step, render: () => renderer.render(scene, camera), input, startMatch, NET, HOTELS, renderer, camera, computeAim, findPath, nearestNode, surfaceAt, S_TRACKS });

// ---------------------------------------------------------------------
//  画面のボタン
// ---------------------------------------------------------------------
document.querySelectorAll('.diffseg button').forEach((b) => b.addEventListener('click', () => {
  G.diff = b.dataset.d;
  document.querySelectorAll('.diffseg button').forEach((x) => x.classList.toggle('on', x.dataset.d === G.diff));
}));
G.pickStage = 'random';
try { const v = localStorage.getItem('nomase.stage'); if (v && (v === 'random' || STAGES[v])) G.pickStage = v; } catch (e) {}
const syncStageSeg = () => document.querySelectorAll('.stageseg button').forEach((x) => x.classList.toggle('on', x.dataset.s === G.pickStage));
syncStageSeg();
document.querySelectorAll('.stageseg button').forEach((b) => b.addEventListener('click', () => {
  G.pickStage = b.dataset.s; syncStageSeg(); try { localStorage.setItem('nomase.stage', G.pickStage); } catch (e) {}
}));
function goTitle() {
  G.paused = false; $('pause').classList.add('hidden');
  clearMatch(); G.mode = 'title'; G.me = null; G.myRank = 0;
  for (const id of ['result', 'hud', 'lobby', 'profile']) $(id).classList.add('hidden');
  $('title').classList.remove('hidden'); showControls(false);
  if (document.pointerLockElement) document.exitPointerLock?.();
}
$('start').addEventListener('click', () => { audioInit(); bgmStart(); leaveNet(); isTouch = isTouch || matchMedia('(pointer:coarse)').matches; openProfile(() => startMatch(), false); });
$('online').addEventListener('click', () => {
  audioInit();
  isTouch = isTouch || matchMedia('(pointer:coarse)').matches;
  bgmStart();
  $('title').classList.add('hidden'); $('lobby').classList.remove('hidden');
  $('lbStart').classList.remove('hidden'); $('lbRoom').classList.add('hidden'); lbStatus('');
});
$('mkRoom').addEventListener('click', () => createRoom());
$('joinRoom').addEventListener('click', () => joinRoom());
$('codeIn').addEventListener('keydown', (e) => { if (e.key === 'Enter') joinRoom(); });
$('hostStart').addEventListener('click', () => { if (NET.role === 'host') startMatch(); });
$('lbBack').addEventListener('click', () => { leaveNet(); goTitle(); });
$('retry').addEventListener('click', () => { if (NET.role !== 'guest' && G.matchEnded) startMatch(); });
$('spectate').addEventListener('click', () => {
  G.spectating = true; $('result').classList.add('hidden'); $('hud').classList.remove('hidden'); cross.classList.remove('on');
});
$('toTitle').addEventListener('click', () => { leaveNet(); goTitle(); });
function toast(msg) { const t = $('toast'); t.textContent = msg; t.style.opacity = 1; setTimeout(() => (t.style.opacity = 0), 2200); }
$('share').addEventListener('click', async () => {
  const text = G.shareText || '';
  const url = location.href.startsWith('http') ? location.href.split('?')[0] : '';
  try { if (navigator.share) { await navigator.share({ text, url: url || undefined }); return; } }
  catch (e) { if (e && e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(text + (url ? '\n' + url : '')); toast('結果をコピーしました'); }
  catch (e) { toast('コピーできませんでした'); }
});
