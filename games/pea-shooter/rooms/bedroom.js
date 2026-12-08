// =====================================================================
//  KEVIN'S BEDROOM — level 2's room. Layout (items, guns, coffee table) is levels/bedroom.json.
//  Purple and dark, blinds shut, posters, clutter everywhere. No written clues.
//  Puzzles:
//    📺 TV      — hit each of the TV's two feet 3 times: both snap and the TV topples off its unit
//    🐠 Fish bowl — the bowl can't be moved; the trophy is at the far end of the long shelf above it and only slides
//                 along it: shoot the things in its way off, then shoot it all the way along and off the end onto the bowl
//    💻 Computer — knock the energy drink off the shelf above the desk onto the computer
//    💡 / 🛎️ Lamp — pop the pendant bulb, swing the shade
//    🪟 Blinds  — keep hitting the window blinds until they come down (daylight floods in)
//    🖼️ Posters — two hits and a poster comes off the wall; get them all
//    🎸 Guitar  — hangs by its strap on the east wall (between the window and the wardrobes): shoot both sides of the strap and it smashes on the floor;
//                 3 hits on the strings in a row and it plays a riff
//    🧊 Slushie — the machine on the bedside table: 3 hits on the right-hand side of its lid unscrew it (a quarter turn
//                 anticlockwise each) and it pops off; then every hit on the machine = 3 frozen peas (∞)
//    🌀 Fan     — "The Rexys" poster is pinned to the east wall, the tower fan stands just along from it. Shoot out the fan's
//                 3 feet and it falls on its face in front of the poster; then shoot the poster's 4 pins: it's sucked onto
//                 the fan's back, shredded to confetti and the fan blows up (+£250). Poster down first: the fan just blows
//                 it away across the room (+£30)
//    🪑 Chair   — the swivel chair in front of the desk: peas spin it, the 2nd frozen pea tips it over into the desk
//    🗄️ Drawers — the desk drawers slide open when shot (harmless). Open one, then tip the chair into it: it's smashed
//                 off and spills its books, wallet and phone on the floor (+£100). Then smash the fish bowl: the water
//                 ruins the lot (+£150)
//    👖 Clothes — jeans and jumpers on the wardrobe rails: shoot each one off its hanger (+£30 each)
//    🔴 Neon    — the Rexy Arcade sign over the TV: every letter can be shot out; all ten for the bonus
//  Wardrobe doors: a frozen pea on the handle opens them (hidden valuables inside).
//  Clappy: on a wardrobe's top shelf, behind two storage boxes (every wardrobe has a pair; 3 frozen peas knock one off).
// =====================================================================
let X = null;                      // the game's toolkit, kept from build()
const S = {};                      // puzzle state
const texCache = new Map();
const once = (k, f) => { if (!texCache.has(k)) texCache.set(k, f()); return texCache.get(k); };

// ---------- textures ----------
function posterTex(X, kind) {
  return once('poster:' + kind, () => X.canvasTex(256, 360, (g, w, h) => {
    const font = (s, f = 'Arial Black, Impact, sans-serif') => { g.font = `900 ${s}px ${f}`; g.textAlign = 'center'; g.textBaseline = 'middle'; };
    if (kind === 'neon') {                    // synthwave sunset
      const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#1a0638'); gr.addColorStop(0.6, '#6a1b8a'); gr.addColorStop(1, '#ff4fa0');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      const sg = g.createLinearGradient(0, 120, 0, 250); sg.addColorStop(0, '#ffe14a'); sg.addColorStop(1, '#ff3d8a'); g.fillStyle = sg;
      g.beginPath(); g.arc(w / 2, 200, 70, Math.PI, 0); g.fill();
      g.fillStyle = '#1a0638'; for (let i = 0; i < 6; i++) g.fillRect(50, 150 + i * 9 + i * i, w - 100, 2 + i);
      g.strokeStyle = '#ff7bd5'; g.lineWidth = 2; for (let i = -6; i <= 6; i++) { g.beginPath(); g.moveTo(w / 2 + i * 10, 205); g.lineTo(w / 2 + i * 60, h); g.stroke(); }
      for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(0, 215 + i * i * 9); g.lineTo(w, 215 + i * i * 9); g.stroke(); }
      font(44); g.fillStyle = '#7ff3ff'; g.shadowColor = '#7ff3ff'; g.shadowBlur = 14; g.fillText('NEON VOID', w / 2, 52); g.shadowBlur = 0;
      font(16, 'Arial, sans-serif'); g.fillStyle = '#ffd6f2'; g.fillText('WORLD TOUR', w / 2, 88);
    } else if (kind === 'skull') {
      g.fillStyle = '#0c0c0f'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#f2efe6'; g.beginPath(); g.arc(w / 2, 165, 70, 0, 7); g.fill(); g.fillRect(w / 2 - 42, 200, 84, 60);
      g.fillStyle = '#0c0c0f'; g.beginPath(); g.arc(w / 2 - 28, 165, 20, 0, 7); g.arc(w / 2 + 28, 165, 20, 0, 7); g.fill();
      g.beginPath(); g.moveTo(w / 2, 190); g.lineTo(w / 2 - 9, 208); g.lineTo(w / 2 + 9, 208); g.fill();
      for (let i = -2; i <= 2; i++) g.fillRect(w / 2 + i * 16 - 2, 230, 4, 30);
      font(46); g.fillStyle = '#e0222b'; g.fillText('SKULL', w / 2, 46); g.fillText('HOUSE', w / 2, 92);
      font(15, 'Arial, sans-serif'); g.fillStyle = '#aaa'; g.fillText('LIVE · ONE NIGHT ONLY', w / 2, 320);
    } else if (kind === 'glitch') {
      g.fillStyle = '#101418'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 40; i++) { g.fillStyle = ['#00e5d4', '#ff2fb4', '#f5f5f5'][i % 3]; g.globalAlpha = 0.25; g.fillRect(Math.random() * w, Math.random() * h, Math.random() * 120, 3 + Math.random() * 8); }
      g.globalAlpha = 1; font(52);
      g.fillStyle = '#ff2fb4'; g.fillText('GLITCH', w / 2 - 4, 150); g.fillText('KIDS', w / 2 - 4, 210);
      g.fillStyle = '#00e5d4'; g.fillText('GLITCH', w / 2 + 4, 154); g.fillText('KIDS', w / 2 + 4, 214);
      g.fillStyle = '#fff'; g.fillText('GLITCH', w / 2, 152); g.fillText('KIDS', w / 2, 212);
    } else if (kind === 'battery') {
      g.fillStyle = '#16121c'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#ffd400'; g.lineWidth = 10; g.strokeRect(70, 110, 116, 190); g.fillStyle = '#ffd400'; g.fillRect(108, 92, 40, 18);
      g.fillStyle = '#e0222b'; g.fillRect(84, 270, 88, 18);
      font(34); g.fillStyle = '#ffd400'; g.fillText('DEAD', w / 2, 40); g.fillText('BATTERIES', w / 2, 76);
    } else if (kind === 'moth') {
      const gr = g.createRadialGradient(w / 2, 170, 10, w / 2, 170, 200); gr.addColorStop(0, '#5b3f8c'); gr.addColorStop(1, '#120a1e'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.fillStyle = '#e8d9ff';
      for (const s of [-1, 1]) { g.beginPath(); g.ellipse(w / 2 + s * 42, 150, 46, 32, s * 0.5, 0, 7); g.fill(); g.beginPath(); g.ellipse(w / 2 + s * 30, 205, 26, 22, -s * 0.4, 0, 7); g.fill(); }
      g.fillStyle = '#120a1e'; g.fillRect(w / 2 - 6, 125, 12, 105);
      font(40); g.fillStyle = '#e8d9ff'; g.fillText('MOTH CLUB', w / 2, 300);
    } else {                                     // 'static'
      g.fillStyle = '#2a0f3d'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 2600; i++) { const v = Math.random() * 255 | 0; g.fillStyle = `rgb(${v * 0.8 | 0},${v * 0.4 | 0},${v})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
      g.fillStyle = 'rgba(20,0,30,.75)'; g.fillRect(0, 140, w, 90);
      font(40); g.fillStyle = '#d7a6ff'; g.fillText('PURPLE', w / 2, 168); g.fillText('STATIC', w / 2, 206);
    }
  }));
}
const tvScreenTex = X => once('tv', () => X.canvasTex(256, 160, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2b1a6a'); gr.addColorStop(1, '#0a3a5a'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.fillStyle = '#ffe14a'; for (let i = 0; i < 30; i++) g.fillRect(Math.random() * w, Math.random() * 70, 2, 2);
  g.fillStyle = '#3cd070'; g.fillRect(0, 128, w, 32); g.fillStyle = '#2a9a50'; for (let x = 0; x < w; x += 16) g.fillRect(x, 128, 8, 6);
  g.fillStyle = '#ff4f6a'; g.fillRect(60, 104, 18, 24); g.fillStyle = '#fff'; g.fillRect(64, 108, 4, 4);
  g.fillStyle = '#9b7bff'; g.fillRect(170, 92, 40, 36);
  g.font = 'bold 14px monospace'; g.fillStyle = '#fff'; g.fillText('SCORE 004520', 8, 18); g.fillText('♥♥♥', 210, 18);
}));
const crackedTex = X => once('cracked', () => X.canvasTex(256, 160, (g, w, h) => {
  g.fillStyle = '#050508'; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(220,220,255,.7)'; g.lineWidth = 1.2;
  const cx = w * 0.45, cy = h * 0.5;
  for (let i = 0; i < 16; i++) { let x = cx, y = cy, a = Math.random() * 6.3; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { a += (Math.random() - 0.5) * 0.8; x += Math.cos(a) * 22; y += Math.sin(a) * 22; g.lineTo(x, y); } g.stroke(); }
  for (let r = 10; r < 50; r += 14) { g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke(); }
}));
const pcScreenTex = X => once('pc', () => X.canvasTex(256, 150, (g, w, h) => {
  g.fillStyle = '#120a24'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#2a1950'; g.fillRect(0, 0, w, 14); g.fillStyle = '#b07bff'; g.fillRect(4, 4, 30, 6);
  for (let i = 0; i < 9; i++) { g.fillStyle = ['#7ff3ff', '#ff7bd5', '#c9b8ff'][i % 3]; g.fillRect(10, 24 + i * 13, 40 + Math.random() * 150, 5); }
  g.fillStyle = '#3cd070'; g.fillRect(190, 110, 50, 30);
}));
function labelCan(X) {
  return once('can', () => X.canvasTex(128, 64, (g, w, h) => {
    g.fillStyle = '#16161a'; g.fillRect(0, 0, w, h); g.fillStyle = '#8cff2e';
    g.beginPath(); g.moveTo(70, 6); g.lineTo(48, 36); g.lineTo(62, 36); g.lineTo(52, 60); g.lineTo(82, 26); g.lineTo(67, 26); g.closePath(); g.fill();
    g.font = '900 16px Arial Black, sans-serif'; g.fillText('VOLT', 4, 40); g.fillText('VOLT', 88, 40);
  }));
}
function coverTex(X, color, title) {
  return once('cover:' + color + title, () => X.canvasTex(64, 80, (g, w, h) => {
    g.fillStyle = '#' + color.toString(16).padStart(6, '0'); g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, 0, w, 12); g.fillStyle = '#fff'; g.font = '900 11px Arial Black, sans-serif'; g.textAlign = 'center';
    g.fillText(title, w / 2, 48); g.beginPath(); g.arc(w / 2, 62, 8, 0, 7); g.fill();
  }));
}

// ---------- puzzles ----------
function wob(t) { return Math.sin(t * 40) * Math.exp(-t * 6); }

function buildTV(X, unitH) {
  const { THREE, std, addMesh, staticBody, mats, scene, world, rnd } = X;
  const tvW = 1.0, tvH = 0.6, footH = 0.07, z = -2.56;
  const tv = new THREE.Group(); tv.position.set(0, unitH + footH, z); scene.add(tv);
  const shell = std(0x15131a, { roughness: 0.35 });
  const box = addMesh(new THREE.BoxGeometry(tvW, tvH, 0.06), shell, 0, tvH / 2, 0, { parent: tv });
  const scr = new THREE.MeshBasicMaterial({ map: tvScreenTex(X) });
  const screen = addMesh(new THREE.PlaneGeometry(tvW - 0.04, tvH - 0.04), scr, 0, tvH / 2, 0.031, { parent: tv, cast: false });
  addMesh(new THREE.BoxGeometry(0.1, 0.012, 0.004), std(0xb07bff, { emissive: 0x6a2bd0 }), 0, 0.012, 0.031, { parent: tv, cast: false });
  const body = staticBody(tvW, tvH, 0.06, 0, unitH + footH + tvH / 2, z, mats.mWall); body.decalParent = box; body.label = 'TV';
  body.onPea = () => { S.tvT = 0; return true; };
  const glow = new THREE.PointLight(0x5a7aff, 1.6, 3, 1.6); glow.position.set(0, unitH + 0.4, -2.2); scene.add(glow);
  S.tv = { tv, body, screen, glow, feet: [], down: 0, z, unitH, tvW, tvH, fallen: false };
  for (const side of [-1, 1]) {
    const fx = side * 0.34, fmat = std(0x2a2830, { roughness: 0.4 });
    const m = addMesh(new THREE.BoxGeometry(0.16, footH, 0.2), fmat, fx, unitH + footH / 2, z);
    const fb = staticBody(0.16, footH, 0.2, fx, unitH + footH / 2, z, mats.mWall); fb.decalParent = m; fb.label = 'TV foot';
    const F = { m, fb, side, hits: 0, broken: false, t: 9, x0: fx };
    fb.onPea = (p, pt) => {
      if (F.broken) return false;
      F.hits++; F.t = 0; S.tvT = 0; X.sfx.clunk();
      for (let i = 0; i < 6; i++) X.addDebris(X.geoShard, X.dmat(0x2a2830), pt, rnd(0.004, 0.009), new THREE.Vector3(rnd(-1, 1), rnd(0.3, 1.2), rnd(0.2, 1.2)), { sy: 0.4 });
      fmat.color.setHex([0x2a2830, 0x4a3a42, 0x6a3a3a][Math.min(F.hits, 2)]);
      if (F.hits >= 3) snapFoot(F, pt);
      return true;
    };
    S.tv.feet.push(F);
  }
}
function snapFoot(F, pt) {
  const { THREE, rnd } = X, T = S.tv;
  F.broken = true; X.world.removeBody(F.fb); X.scene.remove(F.m);
  for (let i = 0; i < 14; i++) X.addDebris(X.geoShard, X.dmat(0x2a2830), F.m.position, rnd(0.008, 0.02), new THREE.Vector3(rnd(-1, 1), rnd(0.4, 1.6), rnd(0, 1.4)), { sy: 0.5 });
  X.sfx.crunch(); X.shake = Math.max(X.shake, 0.12);
  T.down++;
  if (T.down === 1) { T.tv.rotation.z = F.side * 0.07; T.tv.position.y -= 0.035; T.tv.position.x += F.side * 0.01; X.syncBodyTo(T.body, T.tv.children[0]); }
  else toppleTV();
}
function toppleTV() {
  const T = S.tv; T.fallen = true;
  X.world.removeBody(T.body); X.scene.remove(T.tv);
  const it = X.spawn({ t: 'tvset', x: 0, y: T.unitH, z: T.z, rot: 0, optional: true });
  it.lastOwner = X.actor; it.body.wakeUp();
  it.body.velocity.set(0, 0.4, 1.3); it.body.angularVelocity.set(3.2, 0, 0);
  it.screen = it.g.userData.screen; T.item = it; X.sfx.creak();
}
function tvLanded() {
  const T = S.tv, it = T.item, p = it.body.position, { THREE, rnd } = X;
  T.done = true; X.actor = it.lastOwner || X.actor;
  it.screen.material = new THREE.MeshBasicMaterial({ map: crackedTex(X) });
  T.glow.intensity = 0;
  for (let i = 0; i < 26; i++) X.addDebris(X.geoShard, X.dmat(0x223044, { op: 0.6 }), p, rnd(0.008, 0.025), new THREE.Vector3(rnd(-1.6, 1.6), rnd(0.4, 1.8), rnd(-1.6, 1.6)), { sy: 0.3 });
  for (let i = 0; i < 40; i++) X.spark(p, 0xaee2ff);
  X.flash(p, 0x9fd8ff, 20); X.sfx.shatter(); X.sfx.zap(); X.shake = 0.35;
  X.secret('tv', 1500, '📺 TV TOPPLED! +£150');
}

function buildFishBowl(X, top) {
  const { THREE, CANNON, std, addMesh, mats, scene, world } = X;
  const c = new THREE.Vector3(2.3, top + 0.17, -2.555), r = 0.19;
  const grp = new THREE.Group(); grp.position.copy(c); scene.add(grp);
  const glassM = new THREE.MeshStandardMaterial({ color: 0xdff4ff, transparent: true, opacity: 0.28, roughness: 0.05, side: THREE.DoubleSide, depthWrite: false });
  const glass = addMesh(new THREE.SphereGeometry(r, 30, 20, 0, Math.PI * 2, 0.6, Math.PI - 0.6 - 0.46), glassM, 0, 0, 0, { parent: grp, cast: false });
  const waterM = new THREE.MeshStandardMaterial({ color: 0x3aa6e8, transparent: true, opacity: 0.45, roughness: 0.1, depthWrite: false });
  const water = addMesh(new THREE.SphereGeometry(r * 0.95, 26, 16, 0, Math.PI * 2, 1.05, Math.PI - 1.05 - 0.5), waterM, 0, 0, 0, { parent: grp, cast: false });
  const surf = addMesh(new THREE.CircleGeometry(r * 0.95 * Math.sin(1.05), 26), waterM, 0, r * 0.95 * Math.cos(1.05), 0, { parent: grp, cast: false, rx: -Math.PI / 2 });
  addMesh(new THREE.CylinderGeometry(0.1, 0.1, 0.03, 20), std(0x8a6ad0, { roughness: 1 }), 0, -0.15, 0, { parent: grp, cast: false });   // purple gravel
  const castle = addMesh(new THREE.BoxGeometry(0.05, 0.07, 0.05), std(0x9a8f86), 0.05, -0.1, -0.03, { parent: grp });
  addMesh(new THREE.ConeGeometry(0.035, 0.04, 4), std(0x6a2b8a), 0, 0.055, 0, { parent: castle });
  const fish = new THREE.Group(); grp.add(fish);
  const orange = std(0xff8a1f, { roughness: 0.35, emissive: 0x401800 });
  const fb = addMesh(new THREE.SphereGeometry(0.024, 12, 8), orange, 0, 0, 0, { parent: fish }); fb.scale.set(1.5, 1, 0.7);
  addMesh(new THREE.ConeGeometry(0.018, 0.03, 8), orange, -0.045, 0, 0, { parent: fish, rz: Math.PI / 2 });
  const body = new CANNON.Body({ mass: 0, material: mats.mWall, shape: new CANNON.Sphere(r) }); body.position.set(c.x, c.y, c.z); world.addBody(body);
  body.decalParent = glass; body.label = 'Fish bowl';
  body.onPea = () => { S.bowl.dart = 1.5; X.sfx.tick(); return true; };
  S.bowl = { c, r, grp, glass, water, surf, fish, body, a: 0, dart: 0, broken: false, top };
}
function smashBowl(trophy) {
  const B = S.bowl, { THREE, rnd } = X, c = B.c;
  B.broken = true; X.actor = trophy.lastOwner || X.actor;
  X.world.removeBody(B.body); B.glass.visible = B.water.visible = B.surf.visible = B.fish.visible = false;
  for (let i = 0; i < 28; i++) X.addDebris(X.geoShard, X.dmat(0xdff4ff, { op: 0.5 }), c, rnd(0.01, 0.03), new THREE.Vector3(rnd(-1.5, 1.5), rnd(0.4, 1.8), rnd(-0.2, 1.8)), { sy: 0.3 });
  for (let i = 0; i < 50; i++) X.addDebris(X.geoBall, X.dmat(0x5ab8f0, { op: 0.6 }), c, rnd(0.006, 0.014), new THREE.Vector3(rnd(-1.4, 1.4), rnd(0.3, 2), rnd(0, 2)));
  X.puddle(c.x, c.z, 0x3aa6e8, 0.28, 0.6, B.top + 0.05);                // water across the cabinet top…
  X.puddle(c.x - 0.05, -2.15, 0x3aa6e8, 0.42, 0.6, 0.3);               // …and dripping down onto the carpet
  X.puddle(c.x + 0.2, -1.95, 0x3aa6e8, 0.16, 0.6, 0.3);
  X.sfx.shatter(); X.sfx.splash(); X.shake = Math.max(X.shake, 0.15);
  const f = X.spawn({ t: 'goldfish', x: c.x, y: B.top, z: c.z + 0.05, rot: Math.random() * 6, optional: true });
  f.lastOwner = X.actor; S.fish = { it: f, t: 0, next: 0.3 };
  X.secret('fishbowl', 2000, '🐠 FISH BOWL SMASHED! +£200');
  soakSpill();
}

function buildComputer(X, top) {
  const { THREE, std, addMesh, staticBox, staticBody, mats, scene } = X;
  const dark = std(0x18161e, { roughness: 0.35 });
  // monitor on a stand, screen facing into the room (−x)
  addMesh(new THREE.BoxGeometry(0.16, 0.012, 0.24), dark, 2.84, top + 0.006, -1.2);
  addMesh(new THREE.BoxGeometry(0.03, 0.14, 0.05), dark, 2.86, top + 0.08, -1.2);
  const mon = addMesh(new THREE.BoxGeometry(0.035, 0.36, 0.62), dark, 2.84, top + 0.31, -1.2);
  const scrM = new THREE.MeshBasicMaterial({ map: pcScreenTex(X) });
  const scr = addMesh(new THREE.PlaneGeometry(0.58, 0.32), scrM, 2.82, top + 0.31, -1.2, { ry: -Math.PI / 2, cast: false });
  const mb = staticBody(0.035, 0.36, 0.62, 2.84, top + 0.31, -1.2, mats.mWall); mb.decalParent = mon; mb.label = 'Monitor';
  staticBody(0.15, 0.49, 0.64, 2.925, top + 0.245, -1.2, mats.mWall);   // fills the gap behind the monitor so nothing gets lost there
  // keyboard + mouse
  staticBox(0.16, 0.022, 0.46, 2.52, top + 0.011, -1.2, std(0x22202a, { roughness: 0.5 }));
  addMesh(new THREE.BoxGeometry(0.13, 0.004, 0.42), std(0xb07bff, { emissive: 0x7a3bff, emissiveIntensity: 0.8 }), 2.52, top + 0.024, -1.2, { cast: false });
  // tower with a glowing front
  staticBox(0.36, 0.42, 0.22, 2.8, top + 0.21, -0.67, dark, mats.mWall);
  const led = addMesh(new THREE.PlaneGeometry(0.2, 0.3), new THREE.MeshBasicMaterial({ color: 0xc28bff }), 2.619, top + 0.22, -0.67, { ry: -Math.PI / 2, cast: false });
  const glow = new THREE.PointLight(0x8a6aff, 1.4, 2.6, 1.6); glow.position.set(2.55, top + 0.45, -1.0); scene.add(glow);
  S.pc = { scr, led, glow, fried: false, smoke: 0 };
}
function fryComputer(can) {
  const P = S.pc, { THREE, rnd } = X, at = new THREE.Vector3(2.8, 1.0, -1.15);
  P.fried = true; P.smoke = 7; X.actor = can.lastOwner || X.actor;
  X.puddle(can.body.position.x, can.body.position.z, 0x9cff3a, 0.12, 0.7, 0.9);
  X.explode(at, { power: 2.2, radius: 0.9, fire: 24, smoke: 30, sparks: 100, sparkColor: 0xaee2ff, flashColor: 0x9f7aff, flash: 45, shake: 0.45, white: 0.45 });
  P.scr.material = new THREE.MeshBasicMaterial({ map: crackedTex(X) });
  P.led.material = new THREE.MeshBasicMaterial({ color: 0x1a1420 }); P.glow.intensity = 0;
  X.sfx.zap(); X.sfx.splash();
  X.secret('computer', 2500, '💻 COMPUTER FRIED! +£250');
}

function buildLamp(X) {
  const { THREE, CANNON, std, addMesh, mats, scene, world, syncBodyTo, rnd } = X;
  const pivot = new THREE.Group(); pivot.position.set(0, 2.5, -1.0); scene.add(pivot);
  addMesh(new THREE.CylinderGeometry(0.005, 0.005, 0.5, 6), std(0x111111), 0, -0.25, 0, { cast: false, parent: pivot });
  const shade = addMesh(new THREE.ConeGeometry(0.2, 0.2, 6, 1, true), std(0x6a2b8a, { side: THREE.DoubleSide, roughness: 0.5 }), 0, -0.6, 0, { cast: false, parent: pivot });
  const bulb = addMesh(new THREE.SphereGeometry(0.05, 12, 8), new THREE.MeshBasicMaterial({ color: 0xfff2c4 }), 0, -0.71, 0, { cast: false, parent: pivot });
  const light = new THREE.PointLight(0xffd9b0, 5, 7, 1.5); light.position.set(0, -0.74, 0); pivot.add(light);
  const sb = new CANNON.Body({ mass: 0, material: mats.mWall, shape: new CANNON.Sphere(0.16) }); world.addBody(sb);
  const bb = new CANNON.Body({ mass: 0, material: mats.mWall, shape: new CANNON.Sphere(0.055) }); world.addBody(bb);
  const L = { pivot, shade, bulb, light, sb, bb, ax: 0, az: 0, wx: 0, wz: 0, broken: false };
  sb.decalParent = shade; sb.label = 'Lampshade'; bb.label = 'Light bulb';
  sb.onPea = (p, pt, n, P) => {
    const v = p.body.velocity, k = 0.12 * Math.sqrt(P.mass / X.PEA.mass);
    L.wz += v.x * k; L.wx -= v.z * k; X.sfx.swing();
    if (!X.secret('swing', 250, '🛎️ LAMPSHADE SWING! +£25')) X.award(20, pt);
    return true;
  };
  bb.onPea = (p, pt) => {
    if (L.broken) return false;
    L.broken = true; bulb.visible = false; light.intensity = 0; world.removeBody(bb);
    for (let i = 0; i < 18; i++) X.addDebris(X.geoShard, X.dmat(0xfffbe8, { op: 0.6 }), pt, rnd(0.006, 0.016), new THREE.Vector3(rnd(-1, 1), rnd(-0.5, 1), rnd(-1, 1)), { sy: 0.3 });
    X.flash(pt, 0xfff2c4, 8); X.sfx.pop(); X.sfx.shatter();
    if (!X.secret('bulb', 300, '💡 BULB POPPED! +£30')) X.award(300, pt);
    return false;
  };
  pivot.updateMatrixWorld(true); syncBodyTo(sb, shade); syncBodyTo(bb, bulb);
  S.lamp = L;
}
function updateLamp(dt) {
  const L = S.lamp, k = 9.82 / 0.62;
  if (Math.abs(L.wx) + Math.abs(L.wz) + Math.abs(L.ax) + Math.abs(L.az) < 1e-4) return;
  L.wx += (-k * Math.sin(L.ax) - 0.35 * L.wx) * dt; L.ax += L.wx * dt;
  L.wz += (-k * Math.sin(L.az) - 0.35 * L.wz) * dt; L.az += L.wz * dt;
  L.pivot.rotation.set(L.ax, 0, L.az);
  X.syncBodyTo(L.sb, L.shade); if (!L.broken) X.syncBodyTo(L.bb, L.bulb);
}

function buildBlinds(X, W) {
  const { THREE, std, addMesh, staticBody, mats, scene } = X;
  const L = W.y1 - W.y0 + 0.02, pivot = new THREE.Group(); pivot.position.set(W.x - 0.05, W.y1 + 0.02, W.zc); scene.add(pivot);
  const slatM = std(0xc8bcd6, { roughness: 0.5 });
  addMesh(new THREE.BoxGeometry(0.05, 0.04, W.w + 0.04), std(0xe8e0f0), 0, -0.02, 0, { parent: pivot });
  const n = Math.round((L - 0.06) / 0.045);
  for (let i = 0; i < n; i++) addMesh(new THREE.BoxGeometry(0.004, 0.04, W.w), slatM, 0, -0.07 - i * 0.045, 0, { parent: pivot, rz: 0.35, cast: false });
  addMesh(new THREE.BoxGeometry(0.03, 0.02, W.w + 0.02), std(0xe8e0f0), 0, -L, 0, { parent: pivot });
  addMesh(new THREE.CylinderGeometry(0.002, 0.002, L * 0.8, 4), std(0xeeeeee), 0.01, -L * 0.4, W.w / 2 - 0.05, { parent: pivot, cast: false });
  const body = staticBody(0.05, L, W.w, W.x - 0.05, W.y1 + 0.02 - L / 2, W.zc, mats.mWall); body.decalParent = pivot.children[1]; body.label = 'Blinds';
  const Bl = { pivot, body, L, hits: 0, rz: 0, wz: 0, state: 'up', vy: 0, phi: 0, wphi: 0, bottom: new THREE.Vector3(W.x - 0.06, 0.02, W.zc), y: pivot.position.y };
  body.onPea = (p, pt) => {
    if (Bl.state !== 'up') return false;
    Bl.hits += p.kind === 'f' ? 2 : 1; Bl.wz -= p.kind === 'f' ? 2.2 : 1.2; X.sfx.clunk();
    if (Bl.hits >= 6) dropBlinds();
    return true;
  };
  S.blinds = Bl;
}
function dropBlinds() {
  const Bl = S.blinds; Bl.state = 'fall'; X.world.removeBody(Bl.body); X.sfx.creak();
  X.secret('blinds', 600, '🪟 BLINDS DOWN! +£60');
  S.daylight = 0;
}
function updateBlinds(dt) {
  const Bl = S.blinds;
  if (Bl.state === 'up') {
    if (Math.abs(Bl.wz) + Math.abs(Bl.rz) < 1e-4) return;
    Bl.wz += (-14 * Bl.rz - 1.6 * Bl.wz) * dt; Bl.rz += Bl.wz * dt;
    Bl.pivot.rotation.z = Math.min(0, Bl.rz) * 0.6;   // can only swing out into the room (the glass is behind it)
  } else if (Bl.state === 'fall') {
    Bl.vy -= 9.82 * dt; Bl.y += Bl.vy * dt;
    if (Bl.y - Bl.L <= Bl.bottom.y) { Bl.y = Bl.bottom.y + Bl.L; Bl.state = 'lean'; X.sfx.slam(); Bl.wphi = 0.4; }
    Bl.pivot.position.y = Bl.y;
  } else if (Bl.state === 'lean') {
    Bl.wphi += 9.82 / Bl.L * Math.sin(Bl.phi + 0.05) * dt; Bl.phi += Bl.wphi * dt;
    if (Bl.phi >= 1.42) { Bl.phi = 1.42; Bl.state = 'down'; X.sfx.slam(); X.shake = Math.max(X.shake, 0.1); }
    Bl.pivot.rotation.z = Bl.phi;
    Bl.pivot.position.set(Bl.bottom.x - Math.sin(Bl.phi) * Bl.L, Bl.bottom.y + Math.cos(Bl.phi) * Bl.L, Bl.bottom.z);
  }
}
function updateDaylight(dt) {
  if (S.daylight == null || S.daylight >= 1) return;
  S.daylight = Math.min(1, S.daylight + dt / 1.5);
  const k = S.daylight * S.daylight * (3 - 2 * S.daylight);
  X.sun.intensity = 0.5 + k * 1.5; X.sun.color.lerpColors(S.sunNight, S.sunDay, k);
  X.hemi.intensity = 0.8 + k * 0.4; S.beam.intensity = k * 14;
  S.viewMat.color.setScalar(0.35 + k * 0.65);
}

// ---------- posters: two hits and they come off the wall ----------
// First hit tears a corner (it hangs skew), the second and it flutters down onto whatever is below.
function posterTarget(m, nx, nz) {
  const { width: w, height: h } = m.geometry.parameters;
  const body = X.staticBody(w, h, 0.012, m.position.x + nx * 0.006, m.position.y, m.position.z + nz * 0.006, X.mats.mWall);
  body.quaternion.setFromEuler(0, m.rotation.y, 0); body.aabbNeedsUpdate = true; body.decalParent = m; body.label = 'Poster';
  const P = { m, body, nx, nz, hits: 0, state: 'up' };
  body.onPea = (p, pt) => {
    if (P.state !== 'up') return false;
    P.hits += p.kind === 'f' ? 2 : 1;
    if (P.hits < 2) { m.rotation.z += (Math.random() < 0.5 ? -1 : 1) * 0.14; X.sfx.tick(); X.sfx.swing(); return true; }
    P.state = 'fall'; X.world.removeBody(body); X.sfx.creak();
    Object.assign(P, { vy: 0, t: 0, y0: m.position.y, q0: m.quaternion.clone(), spin: X.rnd(-1, 1) });
    X.award(200, pt);
    if (S.posters.every(q => q.state !== 'up')) X.secret('posters', 1000, '🖼️ EVERY POSTER DOWN! +£100');
    return true;
  };
  (S.posters ||= []).push(P);
}
function updatePosters(dt) {
  const { THREE } = X;
  for (const P of S.posters || []) {
    if (P.state !== 'fall') continue;
    const m = P.m; P.t += dt;
    P.vy = Math.max(-1.3, P.vy - 9.8 * 0.35 * dt);                         // paper: slow, floaty
    m.position.y += P.vy * dt;
    const out = Math.max(0, 0.3 - P.t * 0.3) * dt;                          // drifts off the wall first
    m.position.x += P.nx * out + Math.sin(P.t * 5) * 0.08 * dt * P.nz; m.position.z += P.nz * out + Math.sin(P.t * 5) * 0.08 * dt * P.nx;
    if (!P.q1) { P.land = X.surfaceAt(m.position.x + P.nx * 0.25, m.position.z + P.nz * 0.25, m.position.y) + 0.006; P.q1 = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, m.rotation.y + P.spin, 0, 'YXZ')); }
    const k = Math.min(1, (P.y0 - m.position.y) / Math.max(0.2, P.y0 - P.land));
    m.quaternion.slerpQuaternions(P.q0, P.q1, k * k);
    if (m.position.y <= P.land) { m.position.y = P.land; m.quaternion.copy(P.q1); P.state = 'down'; X.sfx.tick(); }
  }
}

// ---------- the trophy shelf over the fish bowl ----------
// The trophy sits at the far end of a long shelf and only slides along it (each hit nudges it towards the open end
// over the bowl). Things in its way stop it dead: shoot them off the shelf first.
const TSHELF = { x0: 1.0, x1: 2.14, y: 1.3, z: -2.65 };
function updateShelfTrophy(dt) {
  const T = S.tro;
  if (T === undefined) {   // first tick: find it and put it on its rail
    S.tro = X.items.find(it => it.def && it.def.t === 'shelftrophy') || null;
    if (S.tro) { const b = S.tro.body; b.fixedRotation = true; b.linearDamping = 0.8; b.updateMassProperties(); S.tro.rail = true; }
    return;
  }
  if (!T || T.gone || !T.rail) return;
  const b = T.body, p = b.position;
  if (p.x > TSHELF.x1 + 0.03 || p.y < TSHELF.y - 0.05) {   // off the end: let it fall (onto the bowl, with luck)
    T.rail = false; b.fixedRotation = false; b.linearDamping = 0.04; b.updateMassProperties();
    b.velocity.x = Math.max(b.velocity.x, 0.35); b.wakeUp(); return;
  }
  p.z = TSHELF.z; b.velocity.z = 0;
  if (b.velocity.y > 0.2) b.velocity.y = 0.2;            // no hopping off the rail
  if (T.push > 0) {                                      // each hit slides it a set way along (friction doesn't get a say)
    const v = Math.min(0.7, T.push * 5 + 0.1), step = Math.min(T.push, v * dt);
    p.x += step * T.dir; b.velocity.x = v * T.dir; T.push -= step; b.wakeUp();   // (velocity too, so the blocker check sees which way)
    if (T.push <= 0) { T.push = 0; b.velocity.x = 0; }
  } else b.velocity.x *= 0.5;
  const vx = b.velocity.x; if (Math.abs(vx) < 0.01) return;
  for (const it of X.items) {                             // blocked by anything still on the shelf in front of it
    if (it === T || it.gone) continue;
    const q = it.body.position, ahead = (q.x - p.x) * Math.sign(vx);
    if (q.y > TSHELF.y - 0.02 && q.y < TSHELF.y + 0.4 && q.z > -2.75 && q.z < -2.52 && ahead > 0 && ahead < 0.13) {
      b.velocity.x = -Math.sign(vx) * 0.05; T.push = 0; it.body.wakeUp(); X.sfx.tink(); break;
    }
  }
}

// ---------- the guitar: sounds + model (it hangs by its strap: see buildStrapGuitar) ----------
const NOTE = n => 440 * Math.pow(2, (n - 69) / 12);
function pluck(midi, delay = 0, vol = 0.07, dur = 0.9) {
  X.tone(NOTE(midi), dur, { type: 'sawtooth', vol, delay }); X.tone(NOTE(midi) * 2, dur * 0.6, { type: 'triangle', vol: vol * 0.6, delay });
}
const CHORDS = [[40, 47, 52, 56, 59, 64], [45, 52, 57, 61, 64], [38, 45, 50, 54, 57]];   // E, A, D
function strum(k) { CHORDS[k % 3].forEach((n, i) => pluck(n, i * 0.018, 0.045)); X.noise(0.05, { vol: 0.15, freq: 3000, q: 1 }); }
function riff() {
  const seq = [[52, 0], [55, 0.16], [57, 0.32], [59, 0.48], [57, 0.64], [55, 0.8], [52, 0.96], [50, 1.2], [52, 1.36], [55, 1.52], [57, 1.68]];
  for (const [n, t] of seq) pluck(n, t, 0.08, 0.35);
  CHORDS[0].forEach((n, i) => pluck(n, 1.9 + i * 0.03, 0.06, 1.8));
}
function stringHit(pt) {
  const G = S.guitar, now = S.time;
  G.streak = now - G.lastStrum < 2.5 ? G.streak + 1 : 1; G.lastStrum = now;
  strum(G.streak - 1);
  for (let i = 0; i < 6; i++) X.spark(pt, 0xfff2c4);
  if (G.streak >= 3) {
    G.streak = 0; riff();
    for (const c of [0xff3d8a, 0xffd400, 0x7ff3ff]) X.flash(pt, c, 6);
    if (!X.secret('riff', 1000, '🎸 GUITAR SOLO! +£100')) X.award(200, pt);
  }
}
function guitarModel(X) {   // length along local x (headstock at +x), face towards local +z
  const { THREE, std, addMesh } = X, g = new THREE.Group();
  const red = std(0xc8202a, { roughness: 0.25, metalness: 0.1 }), white = std(0xf4f0ea, { roughness: 0.4 }), dark = std(0x2a1a12, { roughness: 0.6 });
  const chrome = std(0xdfe3e8, { metalness: 0.9, roughness: 0.25 });
  for (const [x, r] of [[-0.32, 0.19], [-0.1, 0.15]]) addMesh(new THREE.CylinderGeometry(r, r, 0.045, 28), red, x, 0, 0, { parent: g, rx: Math.PI / 2 });
  addMesh(new THREE.CylinderGeometry(0.12, 0.12, 0.004, 22), white, -0.24, -0.04, 0.024, { parent: g, rx: Math.PI / 2, cast: false });   // pickguard
  addMesh(new THREE.BoxGeometry(0.47, 0.055, 0.028), dark, 0.17, 0, 0.008, { parent: g });                                              // neck
  for (let i = 1; i < 12; i++) addMesh(new THREE.BoxGeometry(0.003, 0.055, 0.002), chrome, 0.4 - i * 0.034, 0, 0.023, { parent: g, cast: false });
  addMesh(new THREE.BoxGeometry(0.17, 0.08, 0.02), red, 0.49, 0.01, 0.005, { parent: g });                                              // headstock
  for (let i = 0; i < 6; i++) addMesh(new THREE.CylinderGeometry(0.007, 0.007, 0.03, 6), chrome, 0.43 + (i % 3) * 0.05, i < 3 ? 0.055 : -0.035, 0.005, { parent: g, cast: false });
  for (const x of [-0.27, -0.17]) addMesh(new THREE.BoxGeometry(0.035, 0.075, 0.012), std(0x111111), x, 0, 0.027, { parent: g, cast: false });   // pickups
  addMesh(new THREE.BoxGeometry(0.03, 0.08, 0.012), chrome, -0.37, 0, 0.027, { parent: g, cast: false });                               // bridge
  for (const [x, y] of [[-0.42, -0.1], [-0.36, -0.13]]) addMesh(new THREE.CylinderGeometry(0.012, 0.012, 0.018, 10), std(0xf2c84a, { metalness: 0.6 }), x, y, 0.03, { parent: g, rx: Math.PI / 2, cast: false });
  const strM = std(0xf0f0f0, { metalness: 0.8, roughness: 0.3, emissive: 0x333333 });
  for (let i = 0; i < 6; i++) addMesh(new THREE.BoxGeometry(0.78, 0.0018, 0.0018), strM, 0.02, -0.0175 + i * 0.007, 0.034, { parent: g, cast: false });
  return g;
}
// a fallen guitar still strums when you hit its strings
function guitarItemHit(it, p, pt) {
  const l = it.g.worldToLocal(new X.THREE.Vector3(pt.x, pt.y, pt.z));
  if (l.z > 0.012 && Math.abs(l.y) < 0.045 && l.x > -0.4 && l.x < 0.42) stringHit(pt);
  else S.guitar.streak = 0;
}
function flyAway(obj, v) { X.scene.attach(obj); (S.fly ||= []).push({ m: obj, v, av: new X.THREE.Vector3(X.rnd(-9, 9), X.rnd(-9, 9), X.rnd(-9, 9)) }); }
function updateFly(dt) {
  for (const f of S.fly || []) {
    if (f.rest) continue;
    const p = f.m.position; f.v.y -= 9.8 * dt; p.addScaledVector(f.v, dt);
    f.m.rotation.x += f.av.x * dt; f.m.rotation.y += f.av.y * dt; f.m.rotation.z += f.av.z * dt;
    p.x = Math.max(-2.97, Math.min(2.97, p.x)); p.z = Math.max(-2.72, Math.min(2.72, p.z));
    const fl = X.surfaceAt(p.x, p.z, p.y) + 0.015;
    if (p.y <= fl && f.v.y < 0) {
      p.y = fl;
      if (f.v.y < -1.2) { f.v.y *= -0.3; f.v.x *= 0.5; f.v.z *= 0.5; f.av.multiplyScalar(0.4); }
      else { f.rest = true; f.m.rotation.x = 0; f.m.rotation.z = Math.PI / 2; }
    }
  }
}

// ---------- the neon Rexy Arcade sign over the TV ----------
// Every letter is its own tube: shoot it and it flickers and dies. All ten: bonus.
function neonTex(X, ch, script, lit) {
  return once(`neon:${ch}:${script}:${lit}`, () => X.canvasTex(160, 160, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const big = script && ch !== 'R' ? 170 : 128;   // lowercase script letters drawn bigger so they read at a distance
    g.font = script ? `italic 700 ${big}px "Brush Script MT", "Segoe Script", "Lucida Handwriting", cursive` : '900 112px "Arial Rounded MT Bold", "Arial Black", sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    const col = script ? '#ff3d8a' : '#ffd400', y = script ? (ch === 'R' ? 78 : 66) : 84;
    if (lit) {
      g.shadowColor = col; g.shadowBlur = 22; g.strokeStyle = col; g.lineWidth = 14; g.strokeText(ch, w / 2, y);
      g.shadowBlur = 10; g.lineWidth = 9; g.strokeText(ch, w / 2, y);
      g.shadowBlur = 0; g.strokeStyle = script ? '#ffe0ee' : '#fffbe0'; g.lineWidth = 4; g.strokeText(ch, w / 2, y);
    } else {
      g.strokeStyle = script ? '#4a2434' : '#4a4224'; g.lineWidth = 10; g.strokeText(ch, w / 2, y);
      g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 1.5; g.strokeText(ch, w / 2, y);
    }
  }));
}
function buildNeon(X) {
  const { THREE, std, addMesh, staticBody, mats, scene } = X, z = -2.75;
  addMesh(new THREE.BoxGeometry(1.12, 0.76, 0.012), new THREE.MeshStandardMaterial({ color: 0x0c0a12, roughness: 0.7 }), 0, 1.62, z + 0.016, { cast: false });
  for (const [x, y] of [[-0.52, 1.97], [0.52, 1.97], [-0.52, 1.27], [0.52, 1.27]]) addMesh(new THREE.CylinderGeometry(0.012, 0.012, 0.03, 10), std(0xcfd3d8, { metalness: 0.9, roughness: 0.25 }), x, y, z + 0.02, { rx: Math.PI / 2, cast: false });
  const pink = new THREE.PointLight(0xff3d8a, 1.6, 3.2, 1.6); pink.position.set(0, 1.72, z + 0.35); scene.add(pink);
  const yellow = new THREE.PointLight(0xffd400, 0.9, 2.6, 1.6); yellow.position.set(0, 1.4, z + 0.35); scene.add(yellow);
  const N = S.neon = { letters: [], pink, yellow };
  const letter = (ch, x, y, s, script) => {
    const mat = new THREE.MeshBasicMaterial({ map: neonTex(X, ch, script, true), transparent: true, depthWrite: false, toneMapped: false });
    const m = addMesh(new THREE.PlaneGeometry(s, s), mat, x, y, z + 0.03, { cast: false });
    const body = staticBody(s * 0.62, s * (script ? 0.7 : 0.62), 0.03, x, y, z + 0.035, mats.mWall); body.label = 'Neon letter';
    const L = { ch, m, mat, body, script, dead: false, t: 9 };
    body.onPea = (p, pt) => {
      if (L.dead) return true;
      L.dead = true; L.t = 0;
      for (let i = 0; i < 14; i++) X.spark(pt, script ? 0xff7bd5 : 0xffe14a);
      for (let i = 0; i < 10; i++) X.addDebris(X.geoShard, X.dmat(script ? 0xff9ad0 : 0xfff0a0, { op: 0.6 }), pt, X.rnd(0.004, 0.01), new THREE.Vector3(X.rnd(-0.8, 0.8), X.rnd(0, 1), X.rnd(0.3, 1.2)), { sy: 0.3 });
      X.flash(pt, script ? 0xff3d8a : 0xffd400, 5); X.sfx.pop(); X.sfx.shatter(); X.tone(120, 0.3, { type: 'sawtooth', vol: 0.06, to: 60 });
      X.award(100, pt);
      if (N.letters.every(q => q.dead)) X.secret('neon', 2000, '🔴 NEON SIGN SMASHED! Every letter! +£200');
      return true;
    };
    N.letters.push(L);
  };
  [['R', -0.34, 1.78, 0.38], ['e', -0.13, 1.71, 0.28], ['x', 0.05, 1.71, 0.28], ['y', 0.24, 1.69, 0.3]].forEach(([c, x, y, s]) => letter(c, x, y, s, true));
  addMesh(new THREE.PlaneGeometry(0.06, 0.04), new THREE.MeshBasicMaterial({ map: neonTex(X, 'TM', false, true), transparent: true, depthWrite: false }), 0.43, 1.9, z + 0.03, { cast: false });
  'arcade'.split('').forEach((c, i) => letter(c, -0.3 + i * 0.12, 1.42, 0.17, false));
}
function updateNeon(dt) {
  const N = S.neon; if (!N) return;
  let pinkOn = 0, yelOn = 0;
  for (const L of N.letters) {
    if (L.dead && L.t < 0.7) {   // flickers, then out
      L.t += dt; const on = L.t < 0.7 && Math.sin(L.t * 70) * Math.sin(L.t * 23) > 0.1;
      L.mat.map = neonTex(X, L.ch, L.script, on); if (L.t >= 0.7) L.mat.map = neonTex(X, L.ch, L.script, false);
      L.mat.needsUpdate = true;
    }
    if (!L.dead) L.script ? pinkOn++ : yelOn++;
  }
  N.pink.intensity = 1.6 * pinkOn / 4; N.yellow.intensity = 0.9 * yelOn / 6;
}

// ---------- the wardrobes' top shelves: two stacked storage boxes in each, Clappy behind one pair ----------
// Every box rattles the same when hit; it takes 3 frozen peas to knock one off the shelf (no clues which).
function buildShelfBoxes(X, ux, z0, k, withClappy) {
  const { THREE, std, addMesh, staticBody, mats } = X, x = ux + 0.8, d = 0.18, zc = z0 + 0.02 + d / 2;   // the right-hand end (an open door would hide the left from the guns)
  const card = std(0xb8925a, { roughness: 0.9 }), tape = std(0xd8c8a0, { roughness: 0.6 });
  const mk = (y0, h, label) => {
    const g = new THREE.Group(); g.position.set(x, y0 + h / 2, zc); X.scene.add(g);
    addMesh(new THREE.BoxGeometry(0.3, h, d), card, 0, 0, 0, { parent: g });
    addMesh(new THREE.BoxGeometry(0.31, 0.03, 0.004), tape, 0, h / 2 - 0.03, -d / 2 - 0.002, { parent: g, cast: false });
    addMesh(new THREE.PlaneGeometry(0.12, 0.05), std(0xffffff, { map: boxLabel(X, label), roughness: 0.8 }), 0.05, -0.02, -d / 2 - 0.003, { parent: g, ry: Math.PI, cast: false });
    const b = staticBody(0.3, h, d, x, y0 + h / 2, zc, mats.mWall); b.label = 'Storage box'; b.decalParent = g;
    const Bx = { g, b, h, y0, z: zc, hits: 0, t: 9, off: false };
    b.onPea = (p) => { shelfBoxHit(Bx, p); return true; };
    return Bx;
  };
  const lo = mk(1.6, 0.17, ['LEGO', 'CABLES', 'OLD GAMES'][k]), hi = mk(1.77, 0.18, ['XMAS', 'CARDS', 'MISC'][k]);
  lo.above = hi;
  (S.sboxes ||= []).push(lo, hi);
  if (withClappy) {   // he stands on an old shoebox at the back, just high enough to be seen once the boxes are gone
    addMesh(new THREE.BoxGeometry(0.26, 0.08, 0.16), std(0x2a2a2a, { roughness: 0.8 }), x, 1.64, z0 + 0.3);
    const C = X.hideClappy(x, 1.81, z0 + 0.27, Math.PI, 0.22);
    lo.clappy = hi.clappy = C;
  }
}
const boxLabel = (X, t) => once('blabel' + t, () => X.canvasTex(128, 52, (g, w, h) => { g.fillStyle = '#f4efe2'; g.fillRect(0, 0, w, h); g.fillStyle = '#222'; g.font = 'bold 22px Marker Felt, Comic Sans MS, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, w / 2, h / 2); }));
function shelfBoxHit(Bx, p) {
  if (Bx.off) return;
  Bx.t = 0; X.sfx.clunk();
  if (p.kind !== 'f' || ++Bx.hits < 3) return;
  knockBox(Bx, p.body.velocity);
}
function knockBox(Bx, v) {
  Bx.off = true; X.world.removeBody(Bx.b); X.scene.remove(Bx.g);
  const it = X.spawn({ t: 'storebox', x: Bx.g.position.x, y: Bx.y0 + 0.003, z: Bx.z, rot: 0, o: { h: Bx.h }, optional: true });
  if (it) { it.body.velocity.set(v.x * 0.08, 0.6, -1.1); it.body.angularVelocity.set(-3, X.rnd(-1, 1), 0); it.lastOwner = X.actor; }
  X.sfx.pop();
  if (Bx.clappy) Bx.clappy.reveal();
  if (Bx.above && !Bx.above.off) knockBox(Bx.above, { x: 0 });   // the top box comes down with it
}
function updateShelfBoxes(dt) {
  for (const Bx of S.sboxes || []) if (!Bx.off && Bx.t < 0.4) { Bx.t += dt; const k = 1 - Bx.t / 0.4; Bx.g.rotation.y = Math.sin(Bx.t * 55) * 0.05 * k; Bx.g.position.z = Bx.z + Math.abs(Math.sin(Bx.t * 30)) * 0.008 * k; }
}

// ---------- 🧊 the slushie machine on the bedside table ----------
// Unscrew its lid: each hit on the right-hand side of it (as you see it) turns it a quarter turn anticlockwise; on the
// third it pops off. After that every hit on the machine gives 3 frozen peas (∞, a quarter-second apart).
function buildSlushie(X, x, y, z) {
  const { THREE, std, addMesh, staticBody, mats } = X;
  const G = new THREE.Group(); G.position.set(x, y, z); G.rotation.y = Math.PI / 2; X.scene.add(G);   // front faces +x, into the room
  const o = { parent: G }, dark = std(0x1b1b24, { roughness: 0.4 });
  addMesh(new THREE.BoxGeometry(0.24, 0.13, 0.22), dark, 0, 0.065, 0, o);
  addMesh(new THREE.BoxGeometry(0.16, 0.012, 0.06), std(0x9aa0aa, { metalness: 0.7, roughness: 0.3 }), 0, 0.006, 0.13, o);    // drip tray
  addMesh(new THREE.CylinderGeometry(0.012, 0.012, 0.05, 8), std(0xe0283a), 0, 0.12, 0.125, o);                                // tap
  const lbl = once('slushLbl', () => X.canvasTex(128, 40, (g, w, h) => { g.fillStyle = '#0a3a8a'; g.fillRect(0, 0, w, h); g.fillStyle = '#7ff3ff'; g.font = '900 26px Arial Black, Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('SLUSH!', w / 2, h / 2 + 1); }));
  addMesh(new THREE.PlaneGeometry(0.16, 0.05), std(0xffffff, { map: lbl, emissive: 0x0a2a5a }), 0, 0.075, 0.111, { ...o, cast: false });
  addMesh(new THREE.BoxGeometry(0.18, 0.19, 0.15), std(0x2f8cff, { roughness: 0.6, emissive: 0x0a3a8a, emissiveIntensity: 0.8 }), 0, 0.23, 0, o);
  addMesh(new THREE.BoxGeometry(0.2, 0.26, 0.17), std(0xd8f0ff, { roughness: 0.05, transparent: true, opacity: 0.3, depthWrite: false }), 0, 0.26, 0, { ...o, cast: false });
  const paddle = new THREE.Group(); paddle.position.set(0, 0.26, 0); G.add(paddle);
  addMesh(new THREE.BoxGeometry(0.15, 0.015, 0.004), std(0xffffff), 0, 0, 0, { parent: paddle, cast: false });
  const lid = new THREE.Group(); lid.position.set(0, 0.405, 0); G.add(lid);
  addMesh(new THREE.BoxGeometry(0.215, 0.035, 0.185), std(0xf4f4f8, { roughness: 0.3 }), 0, 0, 0, { parent: lid });
  addMesh(new THREE.CylinderGeometry(0.02, 0.025, 0.03, 12), std(0x2f8cff), 0, 0.03, 0, { parent: lid });
  addMesh(new THREE.BoxGeometry(0.075, 0.004, 0.02), std(0x2f8cff), 0.06, 0.0195, 0, { parent: lid, cast: false });   // a blue stripe: you can see it turn
  addMesh(new THREE.TorusGeometry(0.1, 0.004, 4, 24), std(0xb8c0cc, { metalness: 0.6 }), 0, -0.016, 0, { parent: lid, rx: Math.PI / 2, cast: false });   // the thread
  const glow = new THREE.PointLight(0x4aa8ff, 0.6, 1.2, 1.5); glow.position.set(0, 0.3, 0.15); G.add(glow);
  const tank = staticBody(0.22, 0.36, 0.24, x, y + 0.18, z, mats.mWall); tank.label = 'Slushie machine'; tank.decalParent = G;
  const lb = staticBody(0.24, 0.075, 0.26, x, y + 0.405, z, mats.mWall); lb.label = 'Slushie lid';   // (a touch bigger than the lid: it's the target)
  const Sl = S.slush = { G, lid, paddle, lb, x, z, lidOff: false, cool: 0, turns: 0, turn: null, wob: 9 };
  lb.onPea = (p, pt) => {
    if (Sl.lidOff) return false;
    // which side did it hit, as the shooter sees it? right of centre turns it (a quarter turn anticlockwise)
    const v = p.body.velocity, rl = Math.hypot(v.x, v.z) || 1, side = ((pt.x - x) * -v.z + (pt.z - z) * v.x) / rl;
    if (side < 0.012 || Sl.turn) { Sl.wob = 0; X.sfx.tick(); return true; }
    Sl.turns++; Sl.turn = { t: 0, from: lid.rotation.y }; Sl.popV = v.clone(); X.sfx.creak(); X.award(50, pt, ['', '🧊 ¼ turn…', '🧊 ½ turn…', '🧊 ¾…'][Sl.turns] || '');
    return true;
  };
  tank.onPea = (p, pt) => {
    if (!Sl.lidOff || Sl.cool > 0) { X.sfx.clunk(); return true; }
    Sl.cool = 0.25;
    const who = p.owner || X.players[0];
    for (let i = 0; i < 3; i++) who.ammo.unshift('f');
    X.floatText('+3 ❄', pt, 'big'); X.sfx.frost(); X.renderPod(who);
    for (let i = 0; i < 6; i++) X.puff(pt, 0x7fc8ff, 0.03, 0.8, new THREE.Vector3(X.rnd(0, 0.5), X.rnd(0.1, 0.5), X.rnd(-0.3, 0.3)));
    return true;
  };
}
function updateSlushie(dt) {
  const Sl = S.slush; if (!Sl) return; Sl.cool -= dt; Sl.paddle.rotation.y += dt * 3;
  if (Sl.lidOff) return;
  if (Sl.turn) {   // a quarter turn anticlockwise (seen from above), rising a touch up its thread
    const T = Sl.turn; T.t += dt; const k = Math.min(1, T.t / 0.3), e = 1 - (1 - k) * (1 - k);
    Sl.lid.rotation.y = T.from + Math.PI / 2 * e; Sl.lid.position.y = 0.405 + (Sl.turns - 1 + e) * 0.005;
    if (k >= 1) { Sl.turn = null; if (Sl.turns >= 3) popSlushLid(); }
  }
  if (Sl.wob < 0.4) { Sl.wob += dt; Sl.lid.rotation.z = Math.sin(Sl.wob * 50) * 0.03 * (1 - Sl.wob / 0.4); }
}
function popSlushLid() {
  const Sl = S.slush, { THREE } = X, v = Sl.popV || new THREE.Vector3(), pt = Sl.lid.getWorldPosition(new THREE.Vector3());
  Sl.lidOff = true; X.world.removeBody(Sl.lb);
  flyAway(Sl.lid, new THREE.Vector3(v.x * 0.1 + 0.3, X.rnd(1.3, 1.8), v.z * 0.1));
  X.sfx.pop(); for (let i = 0; i < 10; i++) X.puff(pt, 0xcfeaff, 0.03, 0.8, new THREE.Vector3(X.rnd(-0.3, 0.3), X.rnd(0.3, 0.8), X.rnd(-0.3, 0.3)));
  X.secret('slushie', 500, '🧊 SLUSHIE MACHINE OPEN! ∞ frozen peas! +£50');
}

// ---------- 👖🧶 clothes on the wardrobe rails: jeans and jumpers on hangers. Shoot one off its hanger: +£30 ----------
const hex = c => '#' + c.toString(16).padStart(6, '0');
const knitTex = (X, col, stripe) => once('knit' + col + stripe, () => X.canvasTex(64, 64, (g, w, h) => {
  g.fillStyle = hex(col); g.fillRect(0, 0, w, h);
  for (let x = 0; x < w; x += 4) { g.fillStyle = 'rgba(0,0,0,.14)'; g.fillRect(x, 0, 1, h); g.fillStyle = 'rgba(255,255,255,.06)'; g.fillRect(x + 2, 0, 1, h); }
  if (stripe) { g.fillStyle = stripe; g.fillRect(0, 22, w, 8); g.fillRect(0, 36, w, 4); }
}));
const denimTex = (X, col) => once('denim' + col, () => X.canvasTex(64, 128, (g, w, h) => {
  g.fillStyle = hex(col); g.fillRect(0, 0, w, h);
  for (let i = 0; i < 900; i++) { g.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.08)'; g.fillRect(Math.random() * w, Math.random() * h, 2, 1); }
  const gr = g.createRadialGradient(w / 2, h * 0.45, 2, w / 2, h * 0.45, 30); gr.addColorStop(0, 'rgba(255,255,255,.18)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);   // faded knee
  g.strokeStyle = 'rgba(230,170,60,.7)'; g.setLineDash([3, 2]); g.lineWidth = 1; g.beginPath(); g.moveTo(5, 0); g.lineTo(5, h); g.moveTo(w - 5, 0); g.lineTo(w - 5, h); g.moveTo(0, h - 8); g.lineTo(w, h - 8); g.stroke();
}));
function buildGarment(X, kind, col, x, z, ry, stripe) {
  const { THREE, std, addMesh, staticBody, mats } = X, rail = 1.45;
  const hg = new THREE.Group(); hg.position.set(x, rail, z); hg.rotation.y = ry; X.scene.add(hg);   // the hanger (stays on the rail)
  const wire = std(0xcfd3d8, { metalness: 0.8, roughness: 0.3 });
  addMesh(new THREE.TorusGeometry(0.022, 0.003, 4, 10, Math.PI * 1.2), wire, 0, 0.0, 0, { parent: hg, rz: -0.3, cast: false });
  addMesh(new THREE.BoxGeometry(0.38, 0.008, 0.008), wire, 0, -0.075, 0, { parent: hg, cast: false });
  for (const s of [-1, 1]) addMesh(new THREE.BoxGeometry(0.2, 0.006, 0.006), wire, s * 0.095, -0.047, 0, { parent: hg, rz: s * -0.33, cast: false });
  const g = new THREE.Group(); g.position.set(x, rail, z); g.rotation.y = ry; X.scene.add(g);      // the garment (falls)
  const o = { parent: g };
  if (kind === 'jumper') {
    const m = std(0xffffff, { map: knitTex(X, col, stripe), roughness: 1 }), rib = std(new THREE.Color(col).multiplyScalar(0.7), { roughness: 1 });
    addMesh(new THREE.BoxGeometry(0.38, 0.46, 0.03), m, 0, -0.31, 0, o);
    for (const s of [-1, 1]) {
      addMesh(new THREE.BoxGeometry(0.085, 0.46, 0.028), m, s * 0.235, -0.31, 0, { ...o, rz: s * 0.06 });
      addMesh(new THREE.BoxGeometry(0.085, 0.04, 0.03), rib, s * 0.25, -0.555, 0, { ...o, rz: s * 0.06 });
    }
    addMesh(new THREE.BoxGeometry(0.38, 0.05, 0.034), rib, 0, -0.56, 0, o);
    addMesh(new THREE.TorusGeometry(0.06, 0.012, 6, 14, Math.PI), rib, 0, -0.075, 0.012, { ...o, rz: Math.PI });   // neckline
  } else {
    const m = std(0xffffff, { map: denimTex(X, col), roughness: 0.95 });
    addMesh(new THREE.CylinderGeometry(0.022, 0.022, 0.36, 10), m, 0, -0.08, 0, { ...o, rz: Math.PI / 2 });   // folded over the bar
    for (const s of [-1, 1]) addMesh(new THREE.BoxGeometry(0.17, 0.46, 0.04), m, s * 0.09, -0.32, 0, o);
    addMesh(new THREE.BoxGeometry(0.01, 0.46, 0.042), std(new THREE.Color(col).multiplyScalar(0.6)), 0, -0.32, 0, { ...o, cast: false });
  }
  const at = new THREE.Object3D(); at.position.set(0, -0.31, 0); g.add(at); g.updateMatrixWorld(true);
  const b = staticBody(0.46, 0.5, 0.05, 0, 0, 0, mats.mStatic); X.syncBodyTo(b, at); b.label = kind === 'jumper' ? 'Jumper' : 'Jeans'; b.decalParent = g;
  const Gm = { g, b, at, kind, state: 'hung', vy: 0 };
  b.onPea = (p, pt) => {
    if (Gm.state !== 'hung') return false;
    Gm.state = 'fall'; X.world.removeBody(b); X.sfx.swing();
    X.award(300, pt, (kind === 'jumper' ? '🧶' : '👖') + ' +£30');
    return true;
  };
  (S.clothes ||= []).push(Gm);
}
function updateClothes(dt) {
  for (const Gm of S.clothes || []) {
    if (Gm.state !== 'fall') continue;
    Gm.vy -= 9.8 * dt; Gm.g.position.y += Gm.vy * dt;
    Gm.g.rotation.x = Math.min(0.5, Gm.g.rotation.x + dt * 0.8);
    if (Gm.g.position.y - 0.6 <= 0.1) {   // in a heap on the wardrobe floor
      Gm.state = 'down'; Gm.g.position.y = 0.13; Gm.g.rotation.set(-Math.PI / 2 + X.rnd(-0.2, 0.2), Gm.g.rotation.y + X.rnd(-0.6, 0.6), 0, 'YXZ');
      Gm.g.scale.set(0.9, 0.55, 1); X.sfx.tick();
    }
  }
}

// ---------- 🌀 the tower fan + "The Rexys" poster on the east wall just along from it ----------
// The fan stands on three feet, blowing towards the poster: shoot all three out and it falls on its face in front of the
// poster (still running: now it sucks in through its back). The poster is pinned at its four corners: shoot all four pins
// and it comes down. Fan down first: the poster's sucked onto its back, shredded to confetti all over the room and the
// fan blows up (+£250). Poster down first: the fan just blows it away across the room (+£30).
function buildFan(X, x, z) {
  const { THREE, std, addMesh, staticBody, mats } = X;
  const G = new THREE.Group(); G.position.set(x, 0, z - 0.07); X.scene.add(G);   // pivot: the front edge of the base (it falls on its face)
  const F = new THREE.Group(); F.position.set(0, 0, 0.07); F.rotation.y = Math.PI; G.add(F);   // the fan itself, front (+z local) facing -z
  const o = { parent: F }, body = std(0xeeeef2, { roughness: 0.35 }), grey = std(0xb8b8c4, { roughness: 0.5 }), led = new THREE.MeshBasicMaterial({ color: 0x6ae0ff });
  addMesh(new THREE.CylinderGeometry(0.02, 0.025, 0.12, 10), grey, 0, 0.12, 0, o);                       // neck
  const col = addMesh(new THREE.CapsuleGeometry(0.085, 0.66, 6, 16), body, 0, 0.6, 0, o); col.scale.z = 0.8;
  const grille = std(0x5a5a68, { metalness: 0.5, roughness: 0.4 });
  for (let i = -3; i <= 3; i++) addMesh(new THREE.BoxGeometry(0.008, 0.6, 0.01), grille, i * 0.018, 0.6, 0.066, { ...o, cast: false });
  addMesh(new THREE.BoxGeometry(0.13, 0.6, 0.004), std(0x0a0a10), 0, 0.6, 0.058, { ...o, cast: false });
  addMesh(new THREE.BoxGeometry(0.06, 0.012, 0.03), led, 0, 1.01, 0.03, { ...o, cast: false });
  const ribbons = [];
  for (const yy of [0.4, 0.6, 0.8]) {   // streamers tied to the grille, blowing in its breeze
    const r = addMesh(new THREE.PlaneGeometry(0.02, 0.16), new THREE.MeshBasicMaterial({ color: [0xff4fa0, 0x6ae0ff, 0xffd400][ribbons.length], side: THREE.DoubleSide }), 0, yy, 0.075, { ...o, cast: false });
    r.geometry.translate(0, -0.08, 0); r.rotation.x = -1.2; ribbons.push(r);
  }
  const at = new THREE.Object3D(); at.position.set(0, 0.6, 0); F.add(at);
  const feet = [];
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 2 / 3, fx = Math.sin(a) * 0.14, fz = Math.cos(a) * 0.14;
    const leg = new THREE.Group(); F.add(leg);
    addMesh(new THREE.BoxGeometry(0.025, 0.02, 0.16), grey, fx / 2, 0.05, fz / 2, { parent: leg, ry: a });
    addMesh(new THREE.SphereGeometry(0.022, 10, 8), std(0x111111, { roughness: 0.9 }), fx, 0.022, fz, { parent: leg });
    feet.push({ leg, fx, fz, off: false });
  }
  G.updateMatrixWorld(true);
  const cb = staticBody(0.18, 0.84, 0.15, 0, 0, 0, mats.mWall); X.syncBodyTo(cb, at); cb.label = 'Tower fan'; cb.decalParent = F;
  const Fn = S.fan = { G, F, at, cb, feet, ribbons, state: 'up', a: 0, av: 0, lean: 0, wob: 9, x, z, dead: false };
  cb.onPea = () => { if (Fn.state === 'up') Fn.wob = 0; X.sfx.clunk(); return true; };
  for (const f of feet) {
    const w = new THREE.Vector3(f.fx, 0.03, f.fz); F.localToWorld(w);
    const b = staticBody(0.09, 0.12, 0.09, w.x, 0.06, w.z, mats.mWall); b.label = 'Fan foot'; f.b = b;   // (taller than the foot: a fair target)
    b.onPea = (p, pt) => {
      if (f.off || Fn.state !== 'up') return false;
      f.off = true; X.world.removeBody(b); flyAway(f.leg, new THREE.Vector3(X.rnd(-0.6, 0.6), X.rnd(0.6, 1.1), X.rnd(-0.6, 0.6)));
      X.sfx.clunk(); X.award(100, pt); Fn.wob = 0;
      const n = feet.filter(q => q.off).length;
      if (n === 3) { Fn.state = 'fall'; Fn.av = 0.4; X.sfx.creak(); } else Fn.lean = n * 0.05;
      return true;
    };
  }
}
function updateFan(dt) {
  const Fn = S.fan; if (!Fn) return;
  if (!Fn.dead) for (const [i, r] of Fn.ribbons.entries()) r.rotation.x = -1.25 + Math.sin(S.time * 23 + i * 2) * 0.18;
  if (Fn.state === 'up') {
    if (Fn.wob < 1) Fn.wob += dt;
    Fn.G.rotation.x = -(Fn.lean + wob(Fn.wob) * 0.06);
  } else if (Fn.state === 'fall') {
    Fn.av += (2.5 + Math.sin(Fn.a) * 14) * dt; Fn.a += Fn.av * dt;   // tips forward slowly, then crashes down on its face
    if (Fn.a >= Math.PI / 2) {
      Fn.a = Math.PI / 2; Fn.state = 'down'; X.sfx.crash(0.6); X.shake = Math.max(X.shake || 0, 0.15);
      for (let i = 0; i < 10; i++) X.puff(new X.THREE.Vector3(Fn.x + X.rnd(-0.1, 0.1), 0.05, Fn.z - X.rnd(0.2, 0.9)), 0x5a4a6a, X.rnd(0.04, 0.08), X.rnd(0.6, 1.1), new X.THREE.Vector3(X.rnd(-0.4, 0.4), X.rnd(0.1, 0.3), X.rnd(-0.4, 0.4)), { grow: 3, lift: 0.2 });
    }
    Fn.G.rotation.x = -Fn.a;
  }
  if (Fn.state !== 'up' && !Fn.dead) { Fn.G.updateMatrixWorld(true); X.syncBodyTo(Fn.cb, Fn.at); }
}
// the middle of the fallen fan's back (where the poster gets sucked onto)
const fanSpot = () => { const Fn = S.fan; return new X.THREE.Vector3(Fn.x, 0.15, Fn.z - 0.67); };
const rexysTex = X => once('rexys', () => X.canvasTex(256, 360, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#1a0a2a'); gr.addColorStop(1, '#4a0a3a'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 14; i++) { g.strokeStyle = `rgba(255,${80 + i * 10},200,.25)`; g.lineWidth = 2; g.beginPath(); g.moveTo(w / 2, 150); g.lineTo(i * 20 - 10, h); g.stroke(); }   // stage lights
  g.textAlign = 'center'; g.fillStyle = '#ffd400'; g.font = '900 30px Arial Black, Impact, sans-serif'; g.fillText('THE', w / 2, 46);
  g.font = '900 62px Arial Black, Impact, sans-serif'; g.lineWidth = 6; g.strokeStyle = '#ff2a7a'; g.strokeText('REXYS', w / 2, 108); g.fillStyle = '#7ff3ff'; g.fillText('REXYS', w / 2, 108);
  const cols = ['#5ad84a', '#ff8a1f', '#c070ff', '#ff4a6a'];   // four little dino rockers
  for (let i = 0; i < 4; i++) {
    const cx = 40 + i * 58, cy = 250; g.fillStyle = cols[i];
    g.beginPath(); g.ellipse(cx, cy, 20, 32, 0, 0, 7); g.fill();
    g.beginPath(); g.ellipse(cx + 8, cy - 40, 16, 12, 0, 0, 7); g.fill();
    g.fillRect(cx - 14, cy + 26, 9, 26); g.fillRect(cx + 5, cy + 26, 9, 26);
    g.beginPath(); g.moveTo(cx - 18, cy + 10); g.lineTo(cx - 36, cy + 34); g.lineTo(cx - 14, cy + 24); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(cx + 14, cy - 44, 3, 0, 7); g.fill();
    g.fillStyle = '#ffd400'; g.fillRect(cx - 16, cy - 2, 34, 6);
  }
  g.fillStyle = '#fff'; g.font = 'bold 18px Arial, sans-serif'; g.fillText('WORLD ROAR TOUR', w / 2, h - 14);
}));
function buildRexysPoster(X, z, y) {
  const { THREE, std, addMesh, staticBody, mats } = X, w = 0.5, h = 0.7;
  const P = new THREE.Group(); P.position.set(3 - 0.006, y, z); X.scene.add(P);
  P.rotation.order = 'YXZ'; P.rotation.y = -Math.PI / 2;   // on the east wall facing into the room (rotation.x tips it over as it comes down)
  const m = addMesh(new THREE.PlaneGeometry(w, h), std(0xffffff, { map: rexysTex(X), roughness: 0.7, side: THREE.DoubleSide }), 0, 0, 0, { parent: P, cast: false });
  const R = S.rexys = { P, m, pins: [], state: 'up', t: 0 };
  const at = new THREE.Object3D(); P.add(at); P.updateMatrixWorld(true);
  R.body = staticBody(w, h, 0.01, 0, 0, 0, mats.mStatic); X.syncBodyTo(R.body, at); R.body.label = 'The Rexys poster';
  R.body.onPea = () => { X.sfx.tick(); return true; };
  [[-1, -1, 0xe0283a], [1, -1, 0xffd400], [-1, 1, 0x2f8cff], [1, 1, 0x5ad84a]].forEach(([sx, sy, c]) => {
    const pin = addMesh(new THREE.SphereGeometry(0.016, 10, 8), std(c, { roughness: 0.3 }), sx * (w / 2 - 0.025), sy * (h / 2 - 0.025), 0.014, { parent: P, cast: false });
    P.updateMatrixWorld(true); const wp = pin.getWorldPosition(new THREE.Vector3());
    const b = staticBody(0.06, 0.06, 0.06, wp.x - 0.012, wp.y, wp.z, mats.mWall); b.label = 'Drawing pin';
    const Pn = { pin, b, off: false, sx, sy }; R.pins.push(Pn);
    b.onPea = (p, pt) => {
      if (Pn.off || R.state !== 'up') return false;
      Pn.off = true; X.world.removeBody(b); flyAway(pin, new THREE.Vector3(X.rnd(-0.5, 0.5), -0.5, X.rnd(-0.5, 0.5)));
      X.sfx.tick(); X.award(50, pt);
      if (!R.pins.some(q => !q.off)) {   // down it comes: onto the fallen fan's back, or blown away by the standing one
        const Fn = S.fan; R.state = 'fall'; R.t = 0; X.world.removeBody(R.body); X.sfx.swing();
        R.mode = Fn.state === 'down' && !Fn.dead ? 'suck' : 'blow';
        R.v = new THREE.Vector3(-1.5, 0.9, -1.7); R.y0 = P.position.y;
      }
      else { m.rotation.x += sy * 0.06; m.rotation.y -= sx * 0.06; m.position.z -= 0.012; }   // the loose corner droops
      return true;
    };
  });
}
function updateRexys(dt) {
  const R = S.rexys; if (!R || R.state !== 'fall') return;
  const P = R.P; R.t += dt;
  if (R.mode === 'suck') {   // slides down the wall and gets pulled flat onto the fan's back
    const tgt = fanSpot(), k = Math.min(1, R.t * 1.3);
    P.position.y = Math.max(tgt.y, P.position.y - dt * (0.6 + R.t * 2.2));
    P.position.x += (tgt.x - P.position.x) * Math.min(1, dt * 4 * k); P.position.z += (tgt.z - P.position.z) * Math.min(1, dt * 4 * k);
    P.rotation.x = -Math.PI / 2 * Math.min(1, (R.y0 - P.position.y) / Math.max(0.3, R.y0 - tgt.y)) ** 0.6;
    R.m.rotation.x *= 1 - Math.min(1, dt * 6); R.m.rotation.y *= 1 - Math.min(1, dt * 6); R.m.position.z *= 1 - Math.min(1, dt * 6);
    if (P.position.y <= tgt.y + 0.001) { P.rotation.x = -Math.PI / 2; R.m.rotation.set(0, 0, 0); R.m.position.z = 0; R.state = 'down'; X.sfx.tick(); shredRexys(); }
  } else {                   // blown off across the room by the fan, fluttering down
    R.v.y -= 9.8 * 0.22 * dt; R.v.multiplyScalar(1 - Math.min(0.9, dt * 0.9));
    P.position.addScaledVector(R.v, dt); P.position.x += Math.sin(R.t * 3.1) * 0.2 * dt;
    P.position.x = Math.max(-2.7, Math.min(2.95, P.position.x)); P.position.z = Math.max(-2.45, Math.min(2.45, P.position.z));
    P.rotation.x = Math.max(-Math.PI / 2, P.rotation.x - dt * 2.4); R.m.rotation.x = Math.sin(R.t * 3.7) * 0.3; R.m.rotation.y = Math.sin(R.t * 2.9) * 0.25;
    const fl = X.surfaceAt(P.position.x, P.position.z, P.position.y) + 0.006;
    if (P.position.y <= fl && R.v.y < 0) {
      P.position.y = fl; P.rotation.x = -Math.PI / 2; R.m.rotation.set(0, 0, 0); R.m.position.z = 0; R.state = 'down'; X.sfx.tick();
      X.award(300, P.position.clone(), '🌀 The fan blew The Rexys across the room! +£30');
    }
  }
}
// 🎉 the poster goes through the fan: confetti everywhere, then the fan blows up
function shredRexys() {
  const Fn = S.fan, R = S.rexys, { THREE } = X;
  Fn.dead = true; R.state = 'gone'; R.P.visible = false;
  const at = new THREE.Vector3(Fn.x, 0.2, Fn.z - 0.67);
  const geo = once('confGeo', () => new THREE.PlaneGeometry(0.03, 0.02));
  const cols = [0x7ff3ff, 0xffd400, 0xff2a7a, 0x5ad84a, 0xff8a1f, 0xc070ff, 0x1a0a2a, 0xffffff];
  S.conf = [];
  for (let i = 0; i < 220; i++) {
    const m = new THREE.Mesh(geo, once('conf' + (i % 8), () => new THREE.MeshStandardMaterial({ color: cols[i % 8], side: THREE.DoubleSide, roughness: 0.8 })));
    m.position.copy(at); X.scene.add(m);
    S.conf.push({ m, v: new THREE.Vector3(X.rnd(-1.6, 1.6), X.rnd(3, 6.5), X.rnd(-1.6, 1.6)), av: new THREE.Vector3(X.rnd(-12, 12), X.rnd(-12, 12), X.rnd(-12, 12)), ph: X.rnd(0, 6), rest: false });
  }
  X.noise(0.6, { vol: 0.5, freq: 1800, q: 0.6 });   // shredding
  S.fanBoom = 0.9;
  X.secret('fan', 2500, '🎉 THE REXYS GOT SHREDDED! FAN BLEW UP! +£250');
}
function updateConfetti(dt) {
  const { THREE } = X;
  if (S.fanBoom > 0) {
    S.fanBoom -= dt;
    if (Math.random() < dt * 30) X.spark(new THREE.Vector3(S.fan.x + X.rnd(-0.08, 0.08), 0.15, S.fan.z - X.rnd(0.2, 0.9)), 0xaee2ff);
    if (S.fanBoom <= 0) {   // bang
      const Fn = S.fan, pos = new THREE.Vector3(Fn.x, 0.2, Fn.z - 0.67);
      X.explode(pos, { radius: 0.8, power: 1.6, fire: 18, smoke: 24, sparks: 40, flash: 10, white: 0.25, shake: 0.4 });
      Fn.F.traverse(o => { if (o.isMesh && o.material.color) { o.material = o.material.clone(); o.material.color.multiplyScalar(0.25); } });
      for (const r of Fn.ribbons) r.visible = false;
      for (let i = 0; i < 8; i++) X.addDebris(X.geoShard, X.dmat(0x2a2a32), pos, X.rnd(0.02, 0.05), new THREE.Vector3(X.rnd(-2, 2), X.rnd(1, 3), X.rnd(-2, 2)));
      S.fanSmoke = 6;
    }
  }
  if (S.fanSmoke > 0) { S.fanSmoke -= dt; if (Math.random() < dt * 6) X.puff(new THREE.Vector3(S.fan.x, 0.25, S.fan.z - 0.6), 0x3a3a3a, X.rnd(0.04, 0.07), X.rnd(1.5, 2.5), new THREE.Vector3(X.rnd(-0.1, 0.1), X.rnd(0.3, 0.5), X.rnd(-0.1, 0.1)), { grow: 3, lift: 0.4 }); }
  for (const c of S.conf || []) {
    if (c.rest) continue;
    const p = c.m.position; c.ph += dt * 6;
    c.v.y -= 9.8 * dt; c.v.multiplyScalar(1 - Math.min(0.9, dt * 3.2));                // paper: big drag, flutters
    p.addScaledVector(c.v, dt); p.x += Math.sin(c.ph) * 0.15 * dt; p.z += Math.cos(c.ph * 0.8) * 0.15 * dt;
    if (p.y > 2.48) { p.y = 2.48; c.v.y = -Math.abs(c.v.y) * 0.3; }
    p.x = Math.max(-2.98, Math.min(2.98, p.x)); p.z = Math.max(-2.73, Math.min(2.73, p.z));
    c.m.rotation.x += c.av.x * dt; c.m.rotation.y += c.av.y * dt; c.m.rotation.z += c.av.z * dt;
    const fl = X.surfaceAt(p.x, p.z, p.y) + 0.004;
    if (p.y <= fl) { p.y = fl; c.rest = true; c.m.rotation.set(-Math.PI / 2, 0, X.rnd(0, 6)); }
  }
}

// ---------- 🎸 the guitar hanging by its strap on the east wall ----------
// The strap loops over a hook; shoot one side and the guitar swings round on the other. Shoot both: down it comes
// and smashes on the floor (+£150). While it's up, three hits on the strings in a row = a riff (bonus).
function buildStrapGuitar(X, zc) {
  const { THREE, std, addMesh, staticBody, mats, scene } = X, wx = 3 - 0.06, cy = 1.45;
  const G = guitarModel(X); scene.add(G); G.position.set(wx, cy, zc);
  G.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, -1), new THREE.Vector3(-1, 0, 0)));   // headstock up, face into the room
  const hit = [];
  const hb = (sx, sy, sz, lx, ly, lz, label, onPea) => {
    const o = new THREE.Object3D(); o.position.set(lx, ly, lz); G.add(o);
    const b = staticBody(sx, sy, sz, 0, 0, 0, mats.mWall); b.label = label; b.onPea = onPea; b.decalParent = G; hit.push([o, b]); return b;
  };
  const Gt = S.guitar = { G, hit, state: 'up', streak: 0, lastStrum: -9, straps: [], a: 0, av: 0, pv: null };
  hb(0.8, 0.07, 0.03, 0.02, 0, 0.035, 'Guitar strings', (p, pt) => { stringHit(pt); return true; });
  hb(0.56, 0.38, 0.045, -0.24, 0, 0, 'Guitar', () => { Gt.streak = 0; X.sfx.clunk(); pluck(40, 0, 0.03, 0.5); return true; });
  hb(0.64, 0.056, 0.03, 0.26, 0, 0.005, 'Guitar neck', () => { Gt.streak = 0; X.sfx.tick(); return true; });
  // the hook, and the strap (black with a red stripe): one end on the button at the bottom of the body, one on the upper horn
  const hook = new THREE.Vector3(2.99, 2.28, zc + 0.12);
  addMesh(new THREE.CylinderGeometry(0.008, 0.008, 0.05, 8), std(0xcfd3d8, { metalness: 0.9, roughness: 0.25 }), 2.975, hook.y + 0.01, hook.z, { rz: Math.PI / 2 });
  const strapM = std(0xffffff, { map: once('strap', () => X.canvasTex(16, 64, (g, w, h) => { g.fillStyle = '#141414'; g.fillRect(0, 0, w, h); g.fillStyle = '#c8202a'; g.fillRect(6, 0, 4, h); })), roughness: 0.8 });
  for (const [lx, ly, back] of [[-0.04, -0.13, false], [-0.51, 0, true]]) {
    const btn = new THREE.Object3D(); btn.position.set(lx, ly, back ? -0.03 : -0.01); G.add(btn);
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.008, 1, 0.045), strapM); scene.add(m);
    const St = { btn, m, back, off: false };
    St.b = staticBody(0.02, 1, 0.05, 0, 0, 0, mats.mWall); St.b.label = 'Guitar strap';
    St.b.onPea = (p, pt) => {
      if (St.off || Gt.state === 'fall' || Gt.state === 'smashed') return false;
      St.off = true; X.world.removeBody(St.b); m.visible = false; X.sfx.tick(); pluck(64, 0, 0.04, 0.3); X.award(100, pt);
      for (let i = 0; i < 4; i++) X.addDebris(X.geoShard, X.dmat(0x141414), pt, X.rnd(0.01, 0.02), new THREE.Vector3(X.rnd(-0.5, 0.5), X.rnd(0, 0.6), X.rnd(-0.5, 0.5)), { sy: 0.3 });
      const left = Gt.straps.filter(q => !q.off);
      if (left.length) {   // swings round to hang from the other button
        const k = left[0], pw = k.btn.getWorldPosition(new THREE.Vector3());
        Gt.pv = new THREE.Group(); Gt.pv.position.copy(pw); scene.add(Gt.pv); Gt.pv.attach(G);
        const com = G.localToWorld(new THREE.Vector3(-0.2, -0.02, 0)).sub(pw);   // the guitar's weight is in its body
        let t = Math.PI - Math.atan2(com.z, com.y); if (t > Math.PI) t -= 2 * Math.PI;
        Gt.state = 'swing'; Gt.target = t; Gt.a = 0; Gt.av = Math.sign(t) * 1.5; X.sfx.creak(); pluck(40, 0, 0.05, 0.8);
      } else {
        Gt.state = 'fall'; Gt.vy = 0; Gt.spin = X.rnd(-1.5, 1.5);
        for (const [, b] of Gt.hit) X.world.removeBody(b);
        X.scene.attach(G); X.sfx.creak(); CHORDS[0].forEach((n, i) => pluck(n - 1 + (i % 2), i * 0.01, 0.04, 0.6));
      }
      return true;
    };
    Gt.straps.push(St);
  }
  Gt.hook = hook; syncGuitar();
}
function syncGuitar() {
  const Gt = S.guitar, { THREE } = X; Gt.G.updateMatrixWorld(true);
  if (Gt.state === 'up' || Gt.state === 'swing') for (const [o, b] of Gt.hit) X.syncBodyTo(b, o);
  for (const St of Gt.straps) {
    if (St.off) continue;
    const a = St.btn.getWorldPosition(new THREE.Vector3()); if (St.back) a.x = 2.985;
    const d = Gt.hook.clone().sub(a), L = d.length(), mid = a.clone().addScaledVector(d, 0.5); d.normalize();
    const zA = new THREE.Vector3(1, 0, 0).cross(d).normalize(), xA = d.clone().cross(zA);
    St.m.position.copy(mid); St.m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(xA, d, zA)); St.m.scale.y = L;
    St.b.position.set(mid.x - 0.005, mid.y, mid.z); St.b.quaternion.set(St.m.quaternion.x, St.m.quaternion.y, St.m.quaternion.z, St.m.quaternion.w);
    St.b.shapes[0].halfExtents.y = L / 2; St.b.shapes[0].updateConvexPolyhedronRepresentation(); St.b.updateBoundingRadius(); St.b.aabbNeedsUpdate = true;
  }
}
function updateGuitar(dt) {
  const Gt = S.guitar; if (!Gt) return;
  if (Gt.state === 'swing') {
    Gt.av += (-(Gt.a - Gt.target) * 22 - Gt.av * 1.6) * dt; Gt.a += Gt.av * dt;
    Gt.pv.rotation.x = Gt.a; syncGuitar();
  } else if (Gt.state === 'fall') {
    const { THREE } = X;
    Gt.vy -= 9.8 * dt; Gt.G.position.y += Gt.vy * dt; Gt.G.position.x -= dt * 0.25; Gt.G.rotateOnWorldAxis(new THREE.Vector3(1, 0, 0), Gt.spin * dt);
    Gt.G.updateMatrixWorld(true);
    const low = Math.min(...[[-0.51, 0, 0], [0.575, 0, 0], [-0.32, 0.19, 0], [-0.32, -0.19, 0]].map(p => Gt.G.localToWorld(new THREE.Vector3(...p)).y));
    if (low <= 0.01) smashGuitar();
  }
}
function smashGuitar() {
  const Gt = S.guitar, { THREE } = X, G = Gt.G; Gt.state = 'smashed';
  const p = G.getWorldPosition(new THREE.Vector3()); p.y = 0.08;
  X.scene.remove(G);
  for (let i = 0; i < 22; i++) X.addDebris(X.geoShard, X.dmat([0xc8202a, 0xc8202a, 0xf4f0ea, 0x2a1a12][i % 4]), p.clone().add(new THREE.Vector3(0, 0, X.rnd(-0.35, 0.35))), X.rnd(0.02, 0.06), new THREE.Vector3(X.rnd(-1.6, 0.4), X.rnd(0.8, 2.4), X.rnd(-1.4, 1.4)));
  // the neck snaps off and the body bounces away, both still recognisable
  const neck = new THREE.Group(); neck.position.copy(p); X.scene.add(neck);
  X.addMesh(new THREE.BoxGeometry(0.47, 0.055, 0.028), X.std(0x2a1a12, { roughness: 0.6 }), 0, 0, 0, { parent: neck });
  X.addMesh(new THREE.BoxGeometry(0.17, 0.08, 0.02), X.std(0xc8202a, { roughness: 0.25 }), 0.31, 0.01, 0, { parent: neck });
  flyAway(neck, new THREE.Vector3(-0.9, 1.6, X.rnd(-0.6, 0.6)));
  const bod = new THREE.Group(); bod.position.copy(p); X.scene.add(bod);
  X.addMesh(new THREE.CylinderGeometry(0.19, 0.19, 0.045, 20, 1, false, 0, Math.PI * 1.4), X.std(0xc8202a, { roughness: 0.25 }), 0, 0, 0, { parent: bod });
  flyAway(bod, new THREE.Vector3(-0.6, 1.1, X.rnd(-0.5, 0.5)));
  X.sfx.crash(1); X.sfx.shatter(); X.shake = Math.max(X.shake || 0, 0.25);
  CHORDS[0].forEach((n, i) => pluck(n - 2 + (i % 3), i * 0.012, 0.06, 1.4));   // one last horrible chord
  X.secret('guitar', 1500, '🎸 GUITAR SMASHED! +£150');
}

// ---------- 🪑 the swivel chair in front of the desk + 🗄️ the desk drawers ----------
// Peas spin the chair round on its column; frozen peas rock it, and the 2nd tips it over forwards into the desk.
// The three drawers slide open when shot: harmless. But if one's open when the chair goes over (or you open
// one with the chair already lying against it), it's smashed off its runners and spills its books, wallet and phone
// across the floor (+£100). Smash the fish bowl after that and the water runs across the floor and ruins the lot (+£150).
function buildChair(X, cx, cz) {
  const { THREE, CANNON, std, addMesh, mats } = X, seat = 0.51, R = 0.25;
  const cloth = std(0x6a3d9a, { roughness: 0.8 }), blk = std(0x34343c, { roughness: 0.5 });
  const piv = new THREE.Group(); piv.position.set(cx + R, 0, cz); X.scene.add(piv);   // it tips over the front of its base (+x, into the desk)
  const ch = new THREE.Group(); ch.position.x = -R; piv.add(ch);
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * Math.PI * 2 + 0.3;
    addMesh(new THREE.BoxGeometry(0.24, 0.025, 0.04), blk, Math.cos(a) * 0.12, 0.05, -Math.sin(a) * 0.12, { parent: ch, ry: a });
    addMesh(new THREE.SphereGeometry(0.024, 8, 6), blk, Math.cos(a) * 0.23, 0.024, -Math.sin(a) * 0.23, { parent: ch });   // castors
  }
  addMesh(new THREE.CylinderGeometry(0.025, 0.025, seat - 0.1, 8), std(0x9aa0aa, { metalness: 0.7, roughness: 0.3 }), 0, (seat - 0.07) / 2 + 0.05, 0, { parent: ch });
  const top = new THREE.Group(); ch.add(top);   // the seat and back swivel on the column
  addMesh(new THREE.BoxGeometry(0.46, 0.07, 0.46), cloth, 0, seat - 0.035, 0, { parent: top });
  addMesh(new THREE.BoxGeometry(0.06, 0.55, 0.46), cloth, -0.24, seat + 0.3, 0, { parent: top });   // back to the room, facing the desk
  addMesh(new THREE.BoxGeometry(0.02, 0.06, 0.3), std(0xc070ff, { roughness: 0.6, emissive: 0x3a1a6a }), -0.272, seat + 0.45, 0, { parent: top, cast: false });   // a purple stripe on the back
  for (const s of [-1, 1]) {   // arms
    addMesh(new THREE.BoxGeometry(0.03, 0.18, 0.03), blk, -0.05, seat + 0.09, s * 0.21, { parent: top });
    addMesh(new THREE.BoxGeometry(0.26, 0.025, 0.06), blk, -0.05, seat + 0.18, s * 0.21, { parent: top });
  }
  const parts = [];
  const hb = (sx, sy, sz, lx, ly, lz, par) => {
    const o = new THREE.Object3D(); o.position.set(lx, ly, lz); par.add(o);
    const b = new CANNON.Body({ mass: 0, material: mats.mWall, shape: new CANNON.Box(new CANNON.Vec3(sx / 2, sy / 2, sz / 2)) }); X.world.addBody(b);
    b.label = 'Desk chair'; b.decalParent = par; b.onPea = chairHit; parts.push([o, b]);
  };
  hb(0.46, 0.07, 0.46, 0, seat - 0.035, 0, top); hb(0.06, 0.55, 0.46, -0.24, seat + 0.3, 0, top);
  hb(0.06, seat - 0.1, 0.06, 0, (seat - 0.07) / 2 + 0.05, 0, ch); hb(0.48, 0.07, 0.48, 0, 0.035, 0, ch);
  S.chair = { piv, ch, top, parts, x: cx, z: cz, av: 0, frozen: 0, state: 'up', a: 0, tv: 0, wob: 9, hitDrawers: false };
  syncChair();
}
function syncChair() { const Ch = S.chair; Ch.piv.updateMatrixWorld(true); for (const [o, b] of Ch.parts) X.syncBodyTo(b, o); }
function chairHit(p, pt) {
  const Ch = S.chair, v = p.body.velocity;
  if (Ch.state !== 'up') { X.sfx.clunk(); return true; }
  // the push round the column: hit it off-centre and it whizzes round
  const rx = pt.x - Ch.x, rz = pt.z - Ch.z; let kick = (rz * v.x - rx * v.z) * 0.9;
  if (Math.abs(kick) < 1.2) kick = (Math.sign(kick) || 1) * 1.2;
  Ch.av = Math.max(-14, Math.min(14, Ch.av + kick)); Ch.wob = 0; X.sfx.tick(); X.sfx.creak();
  if (p.kind === 'f' && ++Ch.frozen >= 2) { Ch.state = 'tip'; Ch.tv = 0.5; X.award(300, pt, '🪑 Chair over! +£30'); }
  return true;
}
function updateChair(dt) {
  const Ch = S.chair; if (!Ch) return;
  if (Ch.av) { Ch.top.rotation.y += Ch.av * dt; Ch.av *= Math.max(0, 1 - dt * 0.7); if (Math.abs(Ch.av) < 0.05) Ch.av = 0; }
  if (Ch.state === 'up') {
    if (Ch.wob < 1) { Ch.wob += dt; Ch.piv.rotation.z = -Math.abs(wob(Ch.wob)) * 0.06 * (1 + Ch.frozen * 2); }   // rocks forward on its castors
  } else if (Ch.state === 'tip') {
    // it swings round to face the desk as it goes over (so the back comes over the top)
    Ch.av *= 1 - Math.min(1, dt * 8);
    const r = Ch.top.rotation.y, tgt = Math.round(r / (2 * Math.PI)) * 2 * Math.PI; Ch.top.rotation.y += (tgt - r) * Math.min(1, dt * 7);
    Ch.tv += (2.5 + Math.sin(Ch.a) * 9) * dt; Ch.a += Ch.tv * dt;
    if (!Ch.hitDrawers && Ch.a > 0.42) {   // the seat's front edge reaches the drawers
      Ch.hitDrawers = true;
      const open = S.drawers.filter(d => d.open && !d.broken);
      if (open.length) { for (const d of open) breakDrawer(d); Ch.tv *= 0.5; }
    }
    if (Ch.a >= 0.8) {   // and it comes to rest leaning on the desk
      Ch.a = 0.8; Ch.state = 'down'; Ch.av = 0; Ch.top.rotation.y = Math.round(Ch.top.rotation.y / (2 * Math.PI)) * 2 * Math.PI;
      X.sfx.crash(0.5); X.shake = Math.max(X.shake || 0, 0.12);
      for (const it of X.items) if (!it.gone && it.body.position.distanceTo(Ch.piv.position) < 1) it.body.wakeUp();
    }
    Ch.piv.rotation.z = -Ch.a;
  }
  if (Ch.state !== 'down' || !Ch.synced) { syncChair(); if (Ch.state === 'down') Ch.synced = true; }
}

const DRAWER_STUFF = [   // what's in each drawer (local to the drawer: x in from the front, z across)
  [['book', 0.15, -0.075, { color: 0x2f5a8a }], ['book', 0.37, -0.07, { color: 0x8a1f3a }], ['wallet', 0.16, 0.09, { color: 0x5a3418 }], ['phone', 0.37, 0.085, { color: 0x3a7aff }]],
  [['book', 0.14, 0.07, { color: 0xe8721c }], ['book', 0.36, 0.075, { color: 0x2a6a4a }], ['wallet', 0.38, -0.085, { color: 0x1a1a1a }], ['phone', 0.15, -0.08, { color: 0xff4fa0 }]],
  [['book', 0.15, -0.07, { color: 0xc8a03a }], ['book', 0.37, 0.07, { color: 0x6a2b8a }], ['wallet', 0.37, -0.085, { color: 0x7a2418 }], ['phone', 0.15, 0.085, { color: 0x5ad84a }]],
];
function stuffMesh(X, t, o) {   // the drawer's contents as plain meshes, lying flat (the real props replace them when they spill)
  const { THREE, std } = X, g = new THREE.Group();
  if (t === 'book') {
    const cover = std(o.color, { roughness: 0.7 }), pages = std(0xefe6d2, { roughness: 0.9 });
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.035, 0.15), [cover, cover, cover, cover, pages, pages]); m.position.y = 0.0175; g.add(m);
  } else if (t === 'wallet') {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.022, 0.11), std(o.color, { roughness: 0.65 })); m.position.y = 0.011; g.add(m);
  } else {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.009, 0.155), std(0x111116, { roughness: 0.25 })); m.position.y = 0.0045; g.add(m);
    const sc = new THREE.Mesh(new THREE.PlaneGeometry(0.066, 0.14), new THREE.MeshBasicMaterial({ color: o.color })); sc.rotation.x = -Math.PI / 2; sc.position.y = 0.0095; g.add(sc);
  }
  return g;
}
function buildDrawers(X, top) {
  const { THREE, std, addMesh, staticBox, mats } = X, fx = 2.388, z0 = -1.88, z1 = -1.48, zc = (z0 + z1) / 2, hh = top - 0.04;
  const wood = std(0x1e1826, { roughness: 0.55 }), inner = std(0x2e2638, { roughness: 0.8 }), handle = std(0xb07bff, { emissive: 0x3a1a6a });
  for (const z of [z0 + 0.01, z1 - 0.01]) staticBox(0.6, hh, 0.02, 2.69, hh / 2, z, wood, mats.mWall);   // the unit: sides, back, plinth
  staticBox(0.02, hh, 0.4, 2.98, hh / 2, zc, wood, mats.mWall);
  staticBox(0.6, 0.04, 0.38, 2.69, 0.02, zc, wood);
  addMesh(new THREE.BoxGeometry(0.56, 0.02, 0.36), inner, 2.7, 0.03, zc, { cast: false });
  S.drawers = [[0.05, 0.255], [0.265, 0.47], [0.48, 0.705]].map(([y0, y1], i) => {
    const h = y1 - y0, g = new THREE.Group(); g.position.set(fx, y0, zc); X.scene.add(g);
    const o = { parent: g };
    addMesh(new THREE.BoxGeometry(0.02, h, 0.38), wood, 0.01, h / 2, 0, o);                              // front
    addMesh(new THREE.BoxGeometry(0.5, 0.012, 0.34), inner, 0.27, 0.006, 0, o);                          // bottom
    for (const s of [-1, 1]) addMesh(new THREE.BoxGeometry(0.5, h * 0.7, 0.012), inner, 0.27, h * 0.35, s * 0.165, o);
    addMesh(new THREE.BoxGeometry(0.012, h * 0.7, 0.34), inner, 0.514, h * 0.35, 0, o);                 // back
    addMesh(new THREE.BoxGeometry(0.012, 0.02, 0.14), handle, -0.004, h * 0.72, 0, { ...o, cast: false });
    const contents = DRAWER_STUFF[i].map(([t, lx, lz, oo]) => { const m = stuffMesh(X, t, oo); m.position.set(lx, 0.012, lz); m.rotation.y = X.rnd(-0.2, 0.2); g.add(m); return { t, m, o: oo }; });
    const at = new THREE.Object3D(); at.position.set(0.012, h / 2, 0); g.add(at);
    const b = X.staticBody(0.03, h, 0.38, 0, 0, 0, mats.mWall); b.label = 'Desk drawer'; b.decalParent = g;
    const D = { g, at, b, h, i, contents, open: false, k: 0, broken: false };
    b.onPea = () => {
      if (D.broken) return false;
      if (D.open) { X.sfx.tick(); return true; }   // (it only opens: a stray pea off the chair mustn't shut it again)
      D.open = true; X.sfx.clunk(); X.sfx.tick();
      if (D.open && S.chair && S.chair.state === 'down') { D.g.position.x = 2.24; D.g.updateMatrixWorld(true); breakDrawer(D); }   // it jams into the fallen chair and comes off
      return true;
    };
    g.updateMatrixWorld(true); X.syncBodyTo(b, at);
    return D;
  });
}
function breakDrawer(D) {
  const { THREE, rnd } = X; D.broken = true; D.open = false; if (D.b.world) X.world.removeBody(D.b);
  D.v = new THREE.Vector3(rnd(-0.9, -0.6), rnd(0.4, 0.8), rnd(-0.3, 0.3)); D.spin = rnd(-2.5, 2.5);
  const at = D.g.localToWorld(new THREE.Vector3(0.1, D.h / 2, 0));
  for (let i = 0; i < 12; i++) X.addDebris(X.geoShard, X.dmat(i % 2 ? 0x1e1826 : 0x2e2638), at, rnd(0.01, 0.03), new THREE.Vector3(rnd(-1.4, -0.2), rnd(0.3, 1.4), rnd(-0.8, 0.8)));
  // out comes the stuff (the real thing now: it can be shot about)
  D.g.updateMatrixWorld(true);
  for (const c of D.contents) {
    const w = c.m.getWorldPosition(new THREE.Vector3()); c.m.visible = false;
    const it = X.spawn({ t: c.t, x: Math.min(w.x, 2.3) - 0.1, y: w.y + 0.02, z: w.z - 0.1, rot: rnd(0, 6), o: c.o, optional: true });
    if (!it) continue;
    it.body.velocity.set(rnd(-0.8, -0.3), rnd(0.6, 1.2), rnd(-1.7, -1.0));   // out and along towards the fish bowl cabinet it.body.angularVelocity.set(rnd(-7, 7), rnd(-4, 4), rnd(-7, 7)); it.body.wakeUp();
    it.lastOwner = X.actor; (S.spilled ||= []).push(it);
  }
  X.sfx.crash(0.7); X.sfx.crunch(); X.shake = Math.max(X.shake || 0, 0.15);
  X.secret('drawer', 1000, '🗄️ DRAWER SMASHED OFF! Stuff all over the floor! +£100');
}
function updateDrawers(dt) {
  for (const D of S.drawers || []) {
    if (D.broken) {   // the drawer itself drops to the floor
      if (D.rest) continue;
      D.v.y -= 9.8 * dt; D.g.position.addScaledVector(D.v, dt); D.g.rotation.z += D.spin * dt * 0.4; D.g.rotation.y += D.spin * dt * 0.3;
      if (D.g.position.y <= 0) { D.g.position.y = 0; D.g.rotation.z = 0; D.rest = true; X.sfx.clunk(); }
      continue;
    }
    const k = Math.max(0, Math.min(1, D.k + (D.open ? dt : -dt) * 4));
    if (k !== D.k) { D.k = k; D.g.position.x = 2.388 - 0.3 * k * (2 - k); D.g.updateMatrixWorld(true); X.syncBodyTo(D.b, D.at); }
  }
}
// 💦 the fish bowl's water runs across the floor: anything that spilled out of the drawers near it is ruined
function soakSpill() {
  const { THREE } = X;
  const wet = (S.spilled || []).filter(it => !it.gone && it.body.position.y < 0.35 && Math.hypot(it.body.position.x - 2.15, it.body.position.z + 2.0) < 1.4);
  if (!wet.length) return;
  X.puddle(1.95, -1.75, 0x3aa6e8, 0.5, 0.55, 0.3);
  for (const it of wet) {
    it.g.traverse(o => { if (o.isMesh && o.material) { o.material = (Array.isArray(o.material) ? o.material : [o.material]).map(m => { const c = m.clone(); if (c.color) c.color.multiplyScalar(it.name === 'Phone' ? 0.15 : 0.45); return c; }); if (o.material.length === 1) o.material = o.material[0]; } });
    X.puddle(it.body.position.x, it.body.position.z, 0x3aa6e8, 0.14, 0.6, 0.3);
  }
  S.soak = { t: 0, phones: wet.filter(it => it.name === 'Phone') };
  if (S.soak.phones.length) X.sfx.zap();
  X.secret('soaked', 1500, '💦 PHONE, WALLET AND BOOKS RUINED! +£150');
}
function updateSoak(dt) {
  const Sk = S.soak; if (!Sk || Sk.t > 3) return;
  Sk.t += dt;
  for (const it of Sk.phones) if (Math.random() < dt * 10) { { const q = it.body.position; X.spark(new X.THREE.Vector3(q.x, q.y + 0.02, q.z), 0xaee2ff); } if (Math.random() < 0.2) X.sfx.crackle(); }
}

// ---------- furniture helpers ----------
function wardrobeHit(D, p, along, ly, P, pt) {
  if (D.isOpen) return;
  const onHandle = along > D.w * 0.6;
  if (p.kind === 'f' && onHandle) { D.openDoor(); X.award(100, pt); }
  else if (onHandle) D.peek();
  else D.rattle();
}

export default {
  noun: 'bedroom',
  goal: 'off the shelves, desk, bed and sofa',   // menu: "Knock everything ___ and onto the floor"
  bounds: { x0: -3, x1: 3, z0: -2.75, z1: 2.75 },
  secrets: { tv: '📺 TV toppled', fishbowl: '🐠 Fish bowl smashed', computer: '💻 Computer fried', bulb: '💡 Bulb popped', swing: '🛎️ Lampshade swung', blinds: '🪟 Blinds down',
    posters: '🖼️ Every poster off the wall', guitar: '🎸 Guitar smashed (both sides of its strap shot)', riff: '🎸 Guitar solo (3 strums in a row)', neon: '🔴 Every neon letter shot out',
    slushie: '🧊 Slushie machine lid unscrewed', fan: '🎉 The Rexys poster shredded by the fan', drawer: '🗄️ A desk drawer smashed off by the chair',
    soaked: '💦 The spilled phone, wallet and books ruined by the fish bowl' },
  sun: { pos: [2, 6, 1.5], target: [0, 0, 0], intensity: 0.5, color: 0xb59cff },
  hemi: { sky: 0x8a6ab8, ground: 0x2a1838, intensity: 0.8 },
  background: 0x0d0a14,
  tour: { c: [0, -0.3], r: 1.3, h: 1.5, corner: [2.45, 1.9, 1.75], look: [-1.0, 0.35, -1.3] },

  props: {
    shelftrophy(o, X) {   // the trophy on the long shelf: same cup as the kitchen's, but it rides along the shelf (see updateShelfTrophy)
      const { THREE, CANNON, std, M } = X, g = new THREE.Group();
      const pts = [[0, 0], [.03, 0], [.012, .02], [.01, .09], [.05, .12], [.06, .2], [.055, .2], [.045, .13], [0, .11]].map(p => new THREE.Vector2(p[0], p[1]));
      const cup = new THREE.Mesh(new THREE.LatheGeometry(pts, 24), std(0xf2c14e, { metalness: 1, roughness: .2, side: THREE.DoubleSide })); cup.position.y = -0.08; g.add(cup);
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.03, 0.08), std(0x3a2414)); plinth.position.y = -0.095; g.add(plinth);
      for (const x of [-1, 1]) { const h = new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.005, 6, 12, Math.PI), M.gold); h.position.set(x * 0.06, 0.07, 0); h.rotation.z = -x * Math.PI / 2; g.add(h); }
      return { g, shapes: [[new CANNON.Cylinder(0.05, 0.05, 0.22, 10)]], mass: 0.5, base: 0.11, name: 'Trophy', pts: 750, metal: true,
        hit(it, p, pt, P) {   // each hit shoves it along the shelf (only along: it's on a rail while it's up there)
          if (!it.rail) return;
          const k = P.mass > X.PEA.mass ? 1.6 : 1;   // a frozen pea shoves it further
          it.dir = Math.sign(p.body.velocity.x || 1); it.push = (it.push || 0) + 0.15 * k; it.body.wakeUp();
        } };
    },
    guitar(o, X) {   // the guitar once it's off the wall (built by guitarModel, same as the one hanging up)
      const { CANNON } = X, g = guitarModel(X);
      return { g, shapes: [[new CANNON.Box(new CANNON.Vec3(0.28, 0.19, 0.0225)), [-0.24, 0, 0]], [new CANNON.Box(new CANNON.Vec3(0.32, 0.04, 0.015)), [0.26, 0, 0.005]]],
        mass: 1.2, base: 0.19, name: 'Guitar', pts: 500, hit: guitarItemHit };
    },
    book(o, X) {
      const { THREE, CANNON, std } = X, w = o.w || 0.035, h = o.h || 0.21, d = o.d || 0.15, col = o.color ?? 0x6a2b8a;
      const cover = std(col, { roughness: 0.7 }), pages = std(0xefe6d2, { roughness: 0.9 });
      const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [cover, cover, pages, pages, cover, pages]));
      const band = new THREE.Mesh(new THREE.BoxGeometry(w + 0.002, 0.018, 0.002), std(0xf2c14e)); band.position.set(0, h * 0.25, d / 2); g.add(band);
      return { g, shapes: [[new CANNON.Box(new CANNON.Vec3(w / 2, h / 2, d / 2))]], mass: 0.35, base: h / 2, slide: true, name: 'Book', pts: 60 };
    },
    figurine(o, X) {
      const { THREE, CANNON, std } = X, col = std(o.color ?? 0x3cd0c0, { roughness: 0.35 }), g = new THREE.Group();
      const m = (geo, mat, x, y, z) => { const k = new THREE.Mesh(geo, mat); k.position.set(x, y, z); g.add(k); return k; };
      m(new THREE.CylinderGeometry(0.032, 0.035, 0.012, 16), std(0x111111), 0, -0.064, 0);
      for (const s of [-1, 1]) m(new THREE.CylinderGeometry(0.009, 0.009, 0.045, 8), col, s * 0.012, -0.035, 0);
      m(new THREE.BoxGeometry(0.042, 0.045, 0.026), col, 0, 0.008, 0);
      for (const s of [-1, 1]) m(new THREE.CylinderGeometry(0.007, 0.007, 0.04, 8), col, s * 0.028, 0.005, 0);
      const head = o.kind === 'robot' ? m(new THREE.BoxGeometry(0.034, 0.03, 0.03), std(0xcfd3d8, { metalness: 0.7, roughness: 0.3 }), 0, 0.048, 0)
                                       : m(new THREE.SphereGeometry(0.02, 12, 10), std(o.head ?? 0xf0c9a0), 0, 0.05, 0);
      for (const s of [-1, 1]) m(new THREE.SphereGeometry(0.004, 6, 4), std(0x111111), s * 0.008, 0.052, 0.016);
      if (o.kind === 'alien') for (const s of [-1, 1]) m(new THREE.CylinderGeometry(0.002, 0.002, 0.025, 4), col, s * 0.01, 0.075, 0);
      return { g, shapes: [[new CANNON.Cylinder(0.034, 0.034, 0.14, 10)]], mass: 0.15, base: 0.07, name: 'Figurine', pts: 300 };
    },
    drink(o, X) {
      const { THREE, CANNON, std, M } = X, r = 0.033, h = 0.122, g = new THREE.Group();
      g.add(new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 20), [std(0xffffff, { map: labelCan(X), roughness: 0.3, metalness: 0.4 }), M.metal, M.metal]));
      return { g, shapes: [[new CANNON.Cylinder(r, r, h, 12)]], mass: 0.35, base: h / 2, name: 'Energy drink', pts: 150, metal: true };
    },
    clothes(o, X) {
      const { THREE, CANNON, std } = X, cols = o.colors || [0x2b2b33, 0x6a2b8a, 0x8a1f3a], g = new THREE.Group();
      let y = -0.04;
      cols.forEach((c, i) => {
        const k = new THREE.Mesh(new THREE.BoxGeometry(0.3 - i * 0.04, 0.035, 0.24 - i * 0.03), std(c, { roughness: 1 }));
        k.position.set((i % 2 ? 0.02 : -0.015), y + 0.0175, (i % 2 ? -0.015 : 0.01)); k.rotation.y = (i - 1) * 0.35; g.add(k); y += 0.032;
      });
      const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.22, 8), std(cols[0], { roughness: 1 })); sleeve.rotation.z = 1.2; sleeve.position.set(0.12, -0.02, 0.1); g.add(sleeve);
      return { g, shapes: [[new CANNON.Box(new CANNON.Vec3(0.15, 0.05, 0.12))]], mass: 0.45, base: 0.05, slide: true, name: 'Clothes pile', pts: 60 };
    },
    slushie(o, X) {
      const { THREE, CANNON, std } = X, g = new THREE.Group();
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.032, 0.13, 18), std(0xffffff, { roughness: 0.4 })); g.add(cup);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.0425, 0.039, 0.04, 18), std(0x2f8cff)); band.position.y = 0.01; g.add(band);
      const ice = new THREE.Mesh(new THREE.SphereGeometry(0.042, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), std(0x7fd8ff, { roughness: 0.3, emissive: 0x1d6aa0, emissiveIntensity: 0.5 })); ice.position.y = 0.065; g.add(ice);
      const straw = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.13, 6), std(0xff3d8a)); straw.position.set(0.012, 0.11, 0); straw.rotation.z = -0.25; g.add(straw);
      return { g, shapes: [[new CANNON.Cylinder(0.042, 0.032, 0.13, 12)]], mass: 0.3, base: 0.065, name: 'Slushie', pts: 150, brk: { spill: 0x58c8ff, spillR: 0.11 } };
    },
    lavalamp(o, X) {
      const { THREE, CANNON, std, M } = X, g = new THREE.Group(), col = o.color ?? 0xff3d8a;
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.08, 18), M.metal); base.position.y = -0.1; g.add(base);
      const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.042, 0.17, 18), new THREE.MeshStandardMaterial({ color: 0x6a1b8a, transparent: true, opacity: 0.55, roughness: 0.1, emissive: 0x3a0a50 })); glass.position.y = 0.025; g.add(glass);
      const blobM = new THREE.MeshBasicMaterial({ color: col });
      for (const [y, s] of [[-0.03, 0.022], [0.02, 0.014], [0.07, 0.011]]) { const b = new THREE.Mesh(new THREE.SphereGeometry(s, 10, 8), blobM); b.position.y = y; b.scale.y = 1.3; g.add(b); }
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.022, 0.035, 14), M.metal); cap.position.y = 0.125; g.add(cap);
      const light = new THREE.PointLight(col, 0.9, 1.6, 1.6); light.position.y = 0.03; g.add(light);
      return { g, shapes: [[new CANNON.Cylinder(0.04, 0.05, 0.28, 12)]], mass: 0.9, base: 0.14, name: 'Lava lamp', pts: 450,
        brk: { glass: true, shard: 0x8a3ab0, n: 16, spill: col, spillR: 0.13 } };
    },
    controller(o, X) {
      const { THREE, CANNON, std } = X, g = new THREE.Group(), c = std(o.color ?? 0x1a1a1f, { roughness: 0.4 });
      g.add(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.03, 0.065), c));
      for (const s of [-1, 1]) { const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.018, 0.06, 10), c); grip.rotation.x = Math.PI / 2; grip.position.set(s * 0.06, -0.003, 0.02); g.add(grip); }
      for (const [x, cc] of [[0.03, 0xff3d8a], [0.045, 0x3cd0c0], [-0.035, 0x888888]]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.008, 8), std(cc)); b.position.set(x, 0.017, 0); g.add(b); }
      return { g, shapes: [[new CANNON.Box(new CANNON.Vec3(0.08, 0.016, 0.042))]], mass: 0.22, base: 0.016, slide: true, name: 'Controller', pts: 200 };
    },
    gamecase(o, X) {
      const { THREE, CANNON, std } = X, g = new THREE.Group(), col = o.color ?? 0x2f8cff;
      const front = std(0xffffff, { map: coverTex(X, col, o.title || 'GAME') }), edge = std(col);
      g.add(new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.17, 0.016), [edge, edge, edge, edge, front, edge]));
      return { g, shapes: [[new CANNON.Box(new CANNON.Vec3(0.0675, 0.085, 0.008))]], mass: 0.1, base: 0.085, slide: true, name: 'Game', pts: 80 };
    },
    headphones(o, X) {
      const { THREE, CANNON, std } = X, g = new THREE.Group(), c = std(o.color ?? 0x1a1a1f, { roughness: 0.35 });
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.008, 8, 20, Math.PI), c); band.position.y = -0.005; g.add(band);
      for (const s of [-1, 1]) { const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.03, 16), c); cup.rotation.z = Math.PI / 2; cup.position.set(s * 0.08, -0.02, 0); g.add(cup);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.004, 6, 16), std(0xb07bff, { emissive: 0x7a3bff })); ring.rotation.y = Math.PI / 2; ring.position.set(s * 0.096, -0.02, 0); g.add(ring); }
      return { g, shapes: [[new CANNON.Box(new CANNON.Vec3(0.1, 0.06, 0.04)), [0, 0.0, 0]]], mass: 0.3, base: 0.06, slide: true, name: 'Headphones', pts: 350 };
    },
    trainer(o, X) {
      const { THREE, CANNON, std } = X, g = new THREE.Group();
      const sole = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.03, 0.27), std(0xf4f4f4)); sole.position.y = -0.03; g.add(sole);
      const up = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.06, 0.2), std(o.color ?? 0x8a1f3a)); up.position.set(0, 0.012, -0.03); g.add(up);
      const toe = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), std(o.color ?? 0x8a1f3a)); toe.position.set(0, -0.015, 0.08); toe.scale.set(1, 0.8, 1.2); g.add(toe);
      return { g, shapes: [[new CANNON.Box(new CANNON.Vec3(0.05, 0.045, 0.135))]], mass: 0.4, base: 0.045, slide: true, name: 'Trainer', pts: 120 };
    },
    pizzabox(o, X) {
      const { THREE, CANNON, std, canvasTex } = X, g = new THREE.Group();
      const lid = std(0xffffff, { map: once('pizza', () => canvasTex(128, 128, (c, w, h) => {
        c.fillStyle = '#e9d8b4'; c.fillRect(0, 0, w, h); c.fillStyle = '#c0281f'; c.beginPath(); c.arc(w / 2, h / 2 - 8, 34, 0, 7); c.fill();
        c.fillStyle = '#fff'; c.font = '900 20px Arial Black, sans-serif'; c.textAlign = 'center'; c.fillText('PIZZA', w / 2, h / 2 - 2);
        c.fillStyle = '#7a4a1f'; c.font = '12px Arial'; c.fillText('HOT · FRESH · LATE', w / 2, h - 18);
      })) }), card = std(0xd9c49a, { roughness: 0.9 });
      g.add(new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.04, 0.3), [card, card, lid, card, card, card]));
      return { g, shapes: [[new CANNON.Box(new CANNON.Vec3(0.15, 0.02, 0.15))]], mass: 0.35, base: 0.02, slide: true, name: 'Pizza box', pts: 100 };
    },
    console(o, X) {
      const { THREE, CANNON, std } = X, g = new THREE.Group();
      g.add(new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.07, 0.22), std(0x111116, { roughness: 0.3 })));
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.006, 0.004), new THREE.MeshBasicMaterial({ color: 0xc28bff })); strip.position.set(0, 0.01, 0.111); g.add(strip);
      return { g, shapes: [[new CANNON.Box(new CANNON.Vec3(0.15, 0.035, 0.11))]], mass: 0.9, base: 0.035, slide: true, name: 'Games console', pts: 900 };
    },
    plush(o, X) {
      const { THREE, CANNON, std } = X, g = new THREE.Group(), f = std(o.color ?? 0x8a5ad0, { roughness: 1 });
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.07, 14, 10), f); b.scale.set(1, 1.1, 0.85); b.position.y = -0.02; g.add(b);
      const hd = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 10), f); hd.position.y = 0.08; g.add(hd);
      for (const s of [-1, 1]) {
        const e = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.05, 8), f); e.position.set(s * 0.035, 0.14, 0); g.add(e);
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 6), std(0xffffff)); eye.position.set(s * 0.02, 0.09, 0.048); g.add(eye);
        const arm = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), f); arm.position.set(s * 0.07, -0.01, 0.02); g.add(arm);
      }
      const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.006, 0.004), std(0x111111)); mouth.position.set(0, 0.065, 0.054); g.add(mouth);
      return { g, shapes: [[new CANNON.Sphere(0.08), [0, -0.01, 0]], [new CANNON.Sphere(0.055), [0, 0.08, 0]]], mass: 0.25, base: 0.09, name: 'Plushie', pts: 150 };
    },
    storebox(o, X) {   // a cardboard storage box (Kevin's wardrobe shelves)
      const { THREE, CANNON, std } = X, h = o.h || 0.17, g = new THREE.Group();
      g.add(new THREE.Mesh(new THREE.BoxGeometry(0.3, h, 0.18), std(0xb8925a, { roughness: 0.9 })));
      const t = new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.03, 0.184), std(0xd8c8a0, { roughness: 0.6 })); t.position.y = h / 2 - 0.03; g.add(t);
      return { g, shapes: [[new CANNON.Box(new CANNON.Vec3(0.15, h / 2, 0.09))]], mass: 0.4, base: h / 2, slide: true, name: 'Storage box', pts: 80 };
    },
    shoebox(o, X) {
      const { THREE, CANNON, std } = X, g = new THREE.Group(), c = std(o.color ?? 0xe0222b, { roughness: 0.8 });
      g.add(new THREE.Mesh(new THREE.BoxGeometry(0.33, 0.12, 0.2), c));
      const lid = new THREE.Mesh(new THREE.BoxGeometry(0.335, 0.03, 0.205), std(0xf4f4f4, { roughness: 0.8 })); lid.position.y = 0.05; g.add(lid);
      return { g, shapes: [[new CANNON.Box(new CANNON.Vec3(0.165, 0.065, 0.1))]], mass: 0.5, base: 0.065, slide: true, name: 'Shoe box', pts: 60 };
    },
    ball(o, X) {
      const { THREE, CANNON, std, canvasTex } = X, r = 0.1;
      const t = once('ball', () => canvasTex(128, 64, (c, w, h) => { c.fillStyle = '#e8721c'; c.fillRect(0, 0, w, h); c.strokeStyle = '#2a1408'; c.lineWidth = 2;
        c.beginPath(); c.moveTo(0, h / 2); c.lineTo(w, h / 2); c.moveTo(w / 4, 0); c.lineTo(w / 4, h); c.moveTo(w * 3 / 4, 0); c.lineTo(w * 3 / 4, h); c.stroke(); }));
      const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), std(0xffffff, { map: t, roughness: 0.8 })));
      return { g, shapes: [[new CANNON.Sphere(r)]], mass: 0.6, base: r, name: 'Basketball', pts: 150 };
    },
    wallet(o, X) {
      const { THREE, CANNON, std } = X, g = new THREE.Group();
      g.add(new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.022, 0.09), std(o.color ?? 0x5a3418, { roughness: 0.65 })));
      const note = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.012, 0.055), std(0x9ad08a, { roughness: 0.9 })); note.position.x = 0.03; g.add(note);   // a tenner poking out
      return { g, shapes: [[new CANNON.Box(new CANNON.Vec3(0.055, 0.011, 0.045))]], mass: 0.12, base: 0.011, slide: true, name: 'Wallet', pts: 300 };
    },
    phone(o, X) {
      const { THREE, CANNON, std } = X, g = new THREE.Group();
      g.add(new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.009, 0.155), std(0x111116, { roughness: 0.25 })));
      const s = new THREE.Mesh(new THREE.PlaneGeometry(0.066, 0.14), new THREE.MeshBasicMaterial({ color: o.color ?? 0x5a3aa8 })); s.rotation.x = -Math.PI / 2; s.position.y = 0.0047; g.add(s);
      return { g, shapes: [[new CANNON.Box(new CANNON.Vec3(0.0375, 0.0045, 0.0775))]], mass: 0.2, base: 0.0045, slide: true, name: 'Phone', pts: 300 };
    },
    goldfish(o, X) {
      const { THREE, CANNON, std } = X, g = new THREE.Group(), orange = std(0xff8a1f, { roughness: 0.3, emissive: 0x401800 });
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 8), orange); b.scale.set(1.5, 1, 0.7); g.add(b);
      const t = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.035, 8), orange); t.rotation.z = Math.PI / 2; t.position.x = -0.058; g.add(t);
      return { g, shapes: [[new CANNON.Box(new CANNON.Vec3(0.045, 0.012, 0.02))]], mass: 0.05, base: 0.012, name: 'Goldfish', pts: 500 };
    },
    tvset(o, X) {
      const { THREE, CANNON, std } = X, g = new THREE.Group(), w = 1.0, h = 0.6;
      g.add(new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.06), std(0x15131a, { roughness: 0.35 })));
      const screen = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.04, h - 0.04), new THREE.MeshBasicMaterial({ map: tvScreenTex(X) })); screen.position.z = 0.031; g.add(screen);
      g.userData.screen = screen;
      return { g, shapes: [[new CANNON.Box(new CANNON.Vec3(w / 2, h / 2, 0.03))]], mass: 9, base: h / 2, name: 'TV', pts: 800 };
    },
  },

  build(XX) {
    X = XX;
    const { THREE, CANNON, addMesh, staticBox, staticBody, std, SURF, CABS, makeDoor, mats, canvasTex, scene, world } = X;
    const B = this.bounds, H = 2.5, W = B.x1 - B.x0, D = B.z1 - B.z0;
    for (const k in S) delete S[k];
    window.__room = S;   // for testing in the console

    // ---- shell: carpet, walls, ceiling ----
    const carpet = canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = '#2a1a3a'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 9000; i++) { const v = Math.random(); g.fillStyle = v > 0.5 ? 'rgba(120,80,160,.18)' : 'rgba(10,0,20,.25)'; g.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5); }
    }, [6, 6]);
    addMesh(new THREE.PlaneGeometry(W, D), std(0xffffff, { map: carpet, roughness: 1 }), 0, 0, 0, { rx: -Math.PI / 2, cast: false });
    const fb = new CANNON.Body({ mass: 0, material: mats.mStatic, shape: new CANNON.Plane() }); fb.quaternion.setFromEuler(-Math.PI / 2, 0, 0); world.addBody(fb);
    addMesh(new THREE.PlaneGeometry(W, D), std(0x241a30, { roughness: 1 }), 0, H, 0, { rx: Math.PI / 2, cast: false });
    const wallTex = canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = '#3d2756'; g.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 32) { g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(x, 0, 14, h); }
      for (let i = 0; i < 3000; i++) { g.fillStyle = 'rgba(255,255,255,.025)'; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
    }, [4, 2]);
    const wall = std(0xffffff, { map: wallTex, roughness: 0.95 });
    addMesh(new THREE.PlaneGeometry(W, H), wall, 0, H / 2, B.z0, { cast: false });
    addMesh(new THREE.PlaneGeometry(W, H), wall, 0, H / 2, B.z1, { ry: Math.PI, cast: false });
    addMesh(new THREE.PlaneGeometry(D, H), wall, B.x0, H / 2, 0, { ry: Math.PI / 2, cast: false });
    addMesh(new THREE.PlaneGeometry(D, H), wall, B.x1, H / 2, 0, { ry: -Math.PI / 2, cast: false });
    staticBody(W + 1, H, 0.4, 0, H / 2, B.z0 - 0.2, mats.mWall); staticBody(W + 1, H, 0.4, 0, H / 2, B.z1 + 0.2, mats.mWall);
    staticBody(0.4, H, D + 1, B.x0 - 0.2, H / 2, 0, mats.mWall); staticBody(0.4, H, D + 1, B.x1 + 0.2, H / 2, 0, mats.mWall);
    staticBody(W, 0.2, D, 0, H + 0.1, 0, mats.mWall);
    // skirting + purple LED strip round the top of the walls
    const skirt = std(0x1a1222);
    addMesh(new THREE.BoxGeometry(W, 0.08, 0.015), skirt, 0, 0.04, B.z0 + 0.008, { cast: false });
    addMesh(new THREE.BoxGeometry(0.015, 0.08, D), skirt, B.x0 + 0.008, 0.04, 0, { cast: false });
    addMesh(new THREE.BoxGeometry(0.015, 0.08, D), skirt, B.x1 - 0.008, 0.04, 0, { cast: false });
    const led = new THREE.MeshBasicMaterial({ color: 0xc070ff });
    addMesh(new THREE.BoxGeometry(W, 0.015, 0.015), led, 0, H - 0.05, B.z0 + 0.01, { cast: false });
    addMesh(new THREE.BoxGeometry(W, 0.015, 0.015), led, 0, H - 0.05, B.z1 - 0.01, { cast: false });
    addMesh(new THREE.BoxGeometry(0.015, 0.015, D), led, B.x0 + 0.01, H - 0.05, 0, { cast: false });
    addMesh(new THREE.BoxGeometry(0.015, 0.015, D), led, B.x1 - 0.01, H - 0.05, 0, { cast: false });
    for (const [x, z] of [[-1.8, -1.6], [1.8, 1.2]]) { const l = new THREE.PointLight(0xa050ff, 2.2, 5.5, 1.5); l.position.set(x, H - 0.25, z); scene.add(l); }

    // ---- rug under the coffee table ----
    addMesh(new THREE.CircleGeometry(1.15, 40), std(0x5a2a7a, { roughness: 1 }), 0, 0.004, 0.2, { rx: -Math.PI / 2, cast: false });
    addMesh(new THREE.RingGeometry(0.85, 0.95, 40), std(0x8a5ad0, { roughness: 1 }), 0, 0.006, 0.2, { rx: -Math.PI / 2, cast: false });

    const shelfBoard = (x0, x1, z0, z1, y, mat, t = 0.025) => {
      staticBox(x1 - x0, t, z1 - z0, (x0 + x1) / 2, y - t / 2, (z0 + z1) / 2, mat);
      SURF.push({ x0, x1, z0, z1, y });
    };
    const blackWood = std(0x1e1826, { roughness: 0.55 }), purpleWood = std(0x4a2a66, { roughness: 0.5 });

    // ---- north wall: TV unit + TV in the middle ----
    const unitH = 0.5;
    staticBox(1.6, unitH, 0.45, 0, unitH / 2, -2.525, blackWood);
    SURF.push({ x0: -0.8, x1: 0.8, z0: -2.75, z1: -2.3, y: unitH });
    addMesh(new THREE.BoxGeometry(1.5, 0.004, 0.004), led, 0, unitH - 0.03, -2.299, { cast: false });
    buildTV(X, unitH);

    // ---- bookcase (north wall, left of the TV) ----
    {
      const x0 = -2.0, x1 = -1.0, z0 = B.z0, z1 = -2.43, top = 1.95, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      staticBox(x1 - x0, top, 0.02, cx, top / 2, z0 + 0.01, blackWood, mats.mWall);
      for (const x of [x0 + 0.015, x1 - 0.015]) staticBox(0.03, top, z1 - z0, x, top / 2, cz, blackWood, mats.mWall);
      staticBox(x1 - x0 - 0.06, 0.1, z1 - z0, cx, 0.05, cz, blackWood);
      for (const y of [0.42, 0.82, 1.22, 1.62]) shelfBoard(x0 + 0.03, x1 - 0.03, z0, z1, y, blackWood);
      shelfBoard(x0, x1, z0, z1, top, blackWood, 0.03);
    }

    // ---- fish bowl cabinet + the trophy shelf above it (north-east) ----
    {
      const top = 0.75;
      staticBox(0.8, top, 0.4, 2.1, top / 2, -2.55, purpleWood);
      SURF.push({ x0: 1.7, x1: 2.5, z0: -2.75, z1: -2.35, y: top });
      for (const y of [0.25, 0.5]) addMesh(new THREE.BoxGeometry(0.76, 0.004, 0.004), std(0x111111), 2.1, y, -2.349, { cast: false });
      buildFishBowl(X, top);
      // trophy shelf: long, open on the right over the bowl — the trophy starts at the far (left) end
      const { x0: tx0, x1: tx1 } = TSHELF;
      shelfBoard(tx0, tx1, B.z0, -2.55, 1.3, blackWood, 0.03);
      staticBox(0.02, 0.09, 0.2, tx0 - 0.01, 1.33, -2.65, blackWood);                  // end stop (left only)
      staticBox(tx1 - tx0, 0.25, 0.015, (tx0 + tx1) / 2, 1.42, B.z0 + 0.008, blackWood, mats.mWall);   // springy backboard: things in the trophy's way bounce off the front
      for (const x of [tx0 + 0.08, (tx0 + tx1) / 2, tx1 - 0.06]) addMesh(new THREE.BoxGeometry(0.02, 0.08, 0.15), std(0x111111), x, 1.24, -2.67);
      // little amp in the corner
      staticBox(0.4, 0.8, 0.36, 2.75, 0.4, -2.55, std(0x151515, { roughness: 0.7 }));
      SURF.push({ x0: 2.55, x1: 2.95, z0: -2.75, z1: -2.37, y: 0.8 });
      addMesh(new THREE.PlaneGeometry(0.32, 0.5), std(0x2a2a2a, { roughness: 1 }), 2.75, 0.36, -2.369, { cast: false });
      addMesh(new THREE.PlaneGeometry(0.12, 0.03), new THREE.MeshBasicMaterial({ color: 0xd8c08a }), 2.75, 0.72, -2.368, { cast: false });
    }

    // ---- east wall: desk + computer, shelf with the energy drink, desk chair ----
    {
      const top = 0.75;
      staticBox(0.65, 0.04, 1.4, 2.675, top - 0.02, -1.2, blackWood);
      SURF.push({ x0: 2.35, x1: 3.0, z0: -1.9, z1: -0.5, y: top });
      buildDrawers(X, top);   // the drawer unit under the north end
      staticBox(0.6, top - 0.04, 0.03, 2.69, (top - 0.04) / 2, -0.53, blackWood, mats.mWall);
      buildComputer(X, top);
      // shelf above the tower: its open end is right over the monitor — slide the drink off it
      shelfBoard(2.72, 3.0, -1.15, -0.55, 1.45, blackWood, 0.03);
      staticBox(0.015, 0.22, 0.6, B.x1 - 0.008, 1.55, -0.85, blackWood);   // dead backboard: things drop off, they don't spring across the room
      for (const z of [-1.05, -0.65]) addMesh(new THREE.BoxGeometry(0.15, 0.08, 0.02), std(0x111111), 2.92, 1.39, z);
      buildChair(X, 1.8, -1.45);   // the swivel chair, in front of the desk facing it
    }

    // ---- east wall: window with closed blinds ----
    {
      const Wn = { x: B.x1, y0: 0.95, y1: 2.1, z0: 0.1, z1: 1.5 }; Wn.zc = (Wn.z0 + Wn.z1) / 2; Wn.w = Wn.z1 - Wn.z0;
      const view = canvasTex(256, 200, (g, w, h) => {
        const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#7cc4ff'); gr.addColorStop(1, '#dff1ff'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
        g.fillStyle = '#fff'; for (const [x, y] of [[50, 40], [170, 60]]) { g.beginPath(); g.arc(x, y, 18, 0, 7); g.arc(x + 20, y - 6, 22, 0, 7); g.arc(x + 42, y, 16, 0, 7); g.fill(); }
        g.fillStyle = '#7a5a4a'; for (let i = 0; i < 5; i++) { const x = i * 56, hh = 50 + (i % 2) * 25; g.fillRect(x, h - hh, 50, hh); g.beginPath(); g.moveTo(x - 4, h - hh); g.lineTo(x + 25, h - hh - 24); g.lineTo(x + 54, h - hh); g.fill(); }
        g.fillStyle = '#3f8f3a'; g.beginPath(); g.arc(200, h - 60, 40, 0, 7); g.fill();
      });
      S.viewMat = new THREE.MeshBasicMaterial({ map: view }); S.viewMat.color.setScalar(0.35);
      addMesh(new THREE.PlaneGeometry(Wn.w, Wn.y1 - Wn.y0), S.viewMat, Wn.x - 0.004, (Wn.y0 + Wn.y1) / 2, Wn.zc, { ry: -Math.PI / 2, cast: false });
      const frame = std(0xe8e0f0, { roughness: 0.5 });
      addMesh(new THREE.BoxGeometry(0.06, 0.05, Wn.w + 0.1), frame, Wn.x - 0.03, Wn.y1 + 0.025, Wn.zc);
      for (const z of [Wn.z0 - 0.025, Wn.z1 + 0.025]) addMesh(new THREE.BoxGeometry(0.06, Wn.y1 - Wn.y0 + 0.1, 0.05), frame, Wn.x - 0.03, (Wn.y0 + Wn.y1) / 2, z);
      addMesh(new THREE.BoxGeometry(0.03, Wn.y1 - Wn.y0, 0.03), frame, Wn.x - 0.015, (Wn.y0 + Wn.y1) / 2, Wn.zc, { cast: false });
      staticBox(0.12, 0.04, Wn.w + 0.16, Wn.x - 0.06, Wn.y0 - 0.02, Wn.zc, frame);   // sill
      buildBlinds(X, Wn);
      S.sunNight = new THREE.Color(0xb59cff); S.sunDay = new THREE.Color(0xfff1d6);
      S.beam = new THREE.SpotLight(0xfff1d6, 0, 9, 0.75, 0.6, 1.2); S.beam.position.set(Wn.x - 0.1, 1.7, Wn.zc); S.beam.target.position.set(-0.5, 0, 0.6);
      scene.add(S.beam); scene.add(S.beam.target);
    }

    // ---- west wall: bed with headboard, laundry basket, door, posters ----
    {
      const x0 = B.x0, x1 = -1.95, z0 = -1.1, z1 = 1.0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, top = 0.5;
      staticBox(x1 - x0, 0.25, z1 - z0, cx, 0.125, cz, blackWood, mats.mWall);
      staticBox(x1 - x0 - 0.06, top - 0.25, z1 - z0 - 0.06, cx, (top + 0.25) / 2, cz, std(0xe9e2f2, { roughness: 0.9 }));
      SURF.push({ x0, x1, z0, z1, y: top });
      const duvet = std(0x6a2b8a, { roughness: 0.95 });
      addMesh(new THREE.BoxGeometry(x1 - x0 + 0.02, 0.03, 1.4), duvet, cx + 0.01, top - 0.005, z1 - 0.7, { cast: false });
      addMesh(new THREE.BoxGeometry(0.03, 0.22, 1.4), duvet, x1 + 0.025, top - 0.11, z1 - 0.7, { cast: false });
      for (const px of [-2.72, -2.22]) addMesh(new THREE.BoxGeometry(0.4, 0.08, 0.26), std(0xd9c8ee, { roughness: 1 }), px, top + 0.035, z0 + 0.18, { cast: false });
      staticBox(x1 - x0, 0.95, 0.07, cx, 0.475, z0 - 0.035, purpleWood, mats.mWall);
      // laundry basket in the corner, overflowing
      const lb = addMesh(new THREE.CylinderGeometry(0.22, 0.19, 0.45, 18, 1, true), std(0x2a2a30, { roughness: 0.8, side: THREE.DoubleSide }), -2.6, 0.225, -2.3);
      staticBody(0.4, 0.45, 0.4, -2.6, 0.225, -2.3).decalParent = lb;
      SURF.push({ x0: -2.8, x1: -2.4, z0: -2.5, z1: -2.1, y: 0.45 });
      addMesh(new THREE.SphereGeometry(0.21, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), std(0x3a3a48, { roughness: 1 }), -2.6, 0.43, -2.3, { cast: false }).scale.y = 0.35;
      // bedside table with the slushie machine on it
      staticBox(0.4, 0.55, 0.4, -2.45, 0.275, -1.6, purpleWood); SURF.push({ x0: -2.65, x1: -2.25, z0: -1.8, z1: -1.4, y: 0.55 });
      buildSlushie(X, -2.45, 0.55, -1.6);
      // bedroom door (shut) with a sign
      const dz = 1.75;
      addMesh(new THREE.BoxGeometry(0.04, 2.0, 0.85), std(0x2a1e36, { roughness: 0.6 }), B.x0 + 0.02, 1.0, dz);
      addMesh(new THREE.SphereGeometry(0.03, 10, 8), std(0xcfd3d8, { metalness: 0.9, roughness: 0.25 }), B.x0 + 0.06, 1.0, dz + 0.33);
      const sign = canvasTex(256, 128, (g, w, h) => {
        g.fillStyle = '#ffd400'; g.fillRect(0, 0, w, h); g.fillStyle = '#111';
        for (let x = -h; x < w; x += 30) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + 14, h); g.lineTo(x + h + 14, 0); g.lineTo(x + h, 0); g.fill(); }
        g.fillStyle = '#ffd400'; g.fillRect(14, 24, w - 28, h - 48); g.fillStyle = '#111'; g.font = '900 46px Arial Black, Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('KEEP OUT', w / 2, h / 2 + 2);
      });
      addMesh(new THREE.PlaneGeometry(0.42, 0.21), std(0xffffff, { map: sign }), B.x0 + 0.042, 1.55, dz, { ry: Math.PI / 2, cast: false });
    }

    // ---- south wall: sofa (west) + three built-in wardrobes ----
    {
      const x0 = -2.6, x1 = -0.7, z0 = 1.95, z1 = B.z1, cx = (x0 + x1) / 2, seat = 0.45, fabric = std(0x3a2350, { roughness: 1 });
      staticBox(x1 - x0, 0.3, z1 - z0, cx, 0.15, (z0 + z1) / 2, fabric, mats.mWall);
      staticBox(x1 - x0 - 0.3, seat - 0.3, 0.6, cx, (seat + 0.3) / 2, z0 + 0.3, std(0x4a2d66, { roughness: 1 }));
      SURF.push({ x0: x0 + 0.15, x1: x1 - 0.15, z0, z1: z0 + 0.6, y: seat });
      staticBox(x1 - x0, 0.85, 0.2, cx, 0.425, z1 - 0.1, fabric, mats.mWall);
      for (const x of [x0 + 0.075, x1 - 0.075]) { staticBox(0.15, 0.62, z1 - z0, x, 0.31, (z0 + z1) / 2, fabric); SURF.push({ x0: x - 0.075, x1: x + 0.075, z0, z1, y: 0.62 }); }
      for (const [x, c] of [[-2.3, 0x8a5ad0], [-1.0, 0xff4fa0]]) addMesh(new THREE.BoxGeometry(0.32, 0.3, 0.1), std(c, { roughness: 1 }), x, seat + 0.17, z1 - 0.26, { rx: -0.25, ry: 0.1 });

      const wz0 = 2.15, wz1 = B.z1, wh = 2.0, wd = wz1 - wz0, wcz = (wz0 + wz1) / 2;
      const carcass = std(0x2a1e36, { roughness: 0.6 }), inside = std(0x3a2d48, { roughness: 0.9 }), doorM = std(0x4a2d66, { roughness: 0.45 });
      const jumperCols = [0x6a2b8a, 0x2f5a8a, 0x8a1f3a, 0x3a3a3a, 0xd9c8ee, 0x2a6a4a, 0xe8721c, 0x111111, 0xff4fa0, 0x5a5a6a, 0xc8a03a, 0x2a2a4a];
      const jeansCols = [0x2a4a7a, 0x1a2a4a, 0x4a6a9a, 0x222228, 0x3a5a8a, 0x2a3a5a];
      const kinds = [['jumper', 'jeans', 'jumper', 'jumper', 'jeans', 'jumper'], ['jeans', 'jumper', 'jumper', 'jeans', 'jumper', 'jumper'], ['jumper', 'jumper', 'jeans', 'jumper', 'jeans', 'jumper']];
      let ji = 0, ni = 0;
      for (const [k, ux] of [-0.25, 0.75, 1.75].entries()) {
        const ux1 = ux + 1, ucx = ux + 0.5;
        for (const x of [ux + 0.015, ux1 - 0.015]) staticBox(0.03, wh, wd, x, wh / 2, wcz, carcass, mats.mWall);
        staticBox(0.94, wh, 0.02, ucx, wh / 2, wz1 - 0.01, inside, mats.mWall);
        staticBox(1.0, 0.03, wd, ucx, wh - 0.015, wcz, carcass); SURF.push({ x0: ux, x1: ux1, z0: wz0, z1: wz1, y: wh });
        staticBox(0.94, 0.1, wd, ucx, 0.05, wcz, inside); SURF.push({ x0: ux + 0.03, x1: ux1 - 0.03, z0: wz0, z1: wz1, y: 0.1 });
        shelfBoard(ux + 0.03, ux1 - 0.03, wz0 + 0.02, wz1 - 0.02, 1.6, inside);
        CABS.push({ x0: ux, x1: ux1, z0: wz0, z1: wz1 });
        addMesh(new THREE.CylinderGeometry(0.012, 0.012, 0.94, 8), std(0xcfd3d8, { metalness: 0.9, roughness: 0.25 }), ucx, 1.45, wcz, { rz: Math.PI / 2 });
        kinds[k].forEach((kind, i) => {           // jeans and jumpers on hangers, fanned along the rail
          const c = kind === 'jumper' ? jumperCols[ji++ % jumperCols.length] : jeansCols[ni++ % jeansCols.length];
          buildGarment(X, kind, c, ux + 0.19 + i * 0.125, wcz, Math.PI - 0.75, kind === 'jumper' && (ji % 3 === 0) ? '#f4f0ea' : null);
        });
        buildShelfBoxes(X, ux, wz0, k, k === 1);   // Clappy: the middle wardrobe
        for (const left of [true, false]) {
          const hx = left ? ux + 0.006 : ux1 - 0.006;
          makeDoor({
            hinge: [hx, (0.1 + wh - 0.03) / 2, wz0], dir: [left ? 1 : -1, 0], n: [0, -1], w: 0.488, h: wh - 0.13, t: 0.02,
            mat: doorM, label: 'Wardrobe', handle: { size: [0.02, 0.32, 0.025], fromEdge: 0.05, y: 0 }, onHit: wardrobeHit,
          });
        }
      }
    }

    // ---- stored suitcases / boxes along the back of the wardrobe tops (so nothing hides up there out of sight) ----
    for (const [x0, x1, h, c] of [[-0.22, 0.72, 0.22, 0x5a2a7a], [0.8, 1.62, 0.3, 0x8a7a5a], [1.72, 2.72, 0.24, 0x1e3a5a]]) {
      const cx = (x0 + x1) / 2, z0 = 2.44, z1 = B.z1 - 0.01;
      staticBox(x1 - x0, h, z1 - z0, cx, 2.0 + h / 2, (z0 + z1) / 2, std(c, { roughness: 0.7 }), mats.mWall);
      addMesh(new THREE.BoxGeometry(0.16, 0.025, 0.03), std(0x111111), cx, 2.0 + h + 0.012, z0 + 0.06);
    }

    // ---- posters ----
    const poster = (kind, x, y, z, ry, s = 1) => addMesh(new THREE.PlaneGeometry(0.46 * s, 0.65 * s), std(0xffffff, { map: posterTex(X, kind), roughness: 0.7 }), x, y, z, { ry, cast: false });
    posterTarget(poster('skull', 0.76, 1.78, B.z0 + 0.005, 0, 0.72), 0, 1);
    posterTarget(poster('glitch', B.x0 + 0.005, 1.35, -0.55, Math.PI / 2), 1, 0);
    posterTarget(poster('battery', B.x0 + 0.005, 1.3, 0.25, Math.PI / 2, 0.9), 1, 0);
    posterTarget(poster('moth', -0.95, 1.55, B.z1 - 0.005, Math.PI, 0.85), 0, -1);
    posterTarget(poster('static', -1.65, 1.5, B.z1 - 0.005, Math.PI, 1), 0, -1);
    posterTarget(poster('neon', B.x0 + 0.005, 1.5, -1.9, Math.PI / 2, 0.8), 1, 0);

    buildNeon(X);     // the Rexy Arcade sign over the TV
    buildStrapGuitar(X, 1.85);       // east wall, between the window and the wardrobes
    buildRexysPoster(X, -0.22, 1.45);  // east wall, between the desk and the window
    buildFan(X, 2.7, 0.45);          // the tower fan, facing north towards the poster; it falls on its face right under it

    buildLamp(X);
  },

  tick(dt) {
    updateLamp(dt);
    const T = S.tv;
    for (const F of T.feet) if (!F.broken && F.t < 1) { F.t += dt; F.m.rotation.z = wob(F.t) * 0.08; }
    if (!T.fallen && S.tvT != null && S.tvT < 1) { S.tvT += dt; T.tv.rotation.x = wob(S.tvT) * 0.02 * (1 + T.feet.reduce((a, f) => a + f.hits, 0) / 3); }
    if (T.item && !T.done && (T.item.knocked || (T.item.body.position.y < 0.2))) tvLanded();

    // fish bowl: a trophy dropping onto it smashes it
    if (!S.bowl.broken) {
      const c = S.bowl.c;
      for (const it of X.items) {
        if (it.gone || it.name !== 'Trophy') continue;
        const p = it.body.position;
        if (Math.hypot(p.x - c.x, p.z - c.z) < 0.3 && p.y < c.y + 0.32 && p.y > c.y - 0.25) { smashBowl(it); break; }
      }
    }
    if (S.fish && S.fish.t < 12 && !S.fish.it.gone) {     // the goldfish flops about
      const F = S.fish, b = F.it.body; F.t += dt; F.next -= dt;
      if (F.next <= 0 && b.velocity.length() < 0.3) {
        F.next = X.rnd(0.35, 0.8); b.wakeUp();
        b.velocity.set(X.rnd(-0.5, 0.5), X.rnd(0.8, 1.4), X.rnd(-0.5, 0.5)); b.angularVelocity.set(X.rnd(-12, 12), X.rnd(-6, 6), X.rnd(-12, 12));
      }
    }

    // computer: the energy drink from the shelf landing on the desk fries it
    if (!S.pc.fried) for (const it of X.items) {
      if (it.gone || it.name !== 'Energy drink') continue;
      if (it.startY == null) it.startY = it.body.position.y;
      if (it.startY > 1.3 && X.inBox(it.body.position, 2.3, 3, 0.7, 1.3, -1.95, -0.45)) { fryComputer(it); break; }
    }
    if (S.pc.smoke > 0) {
      S.pc.smoke -= dt;
      if (Math.random() < dt * 8) X.puff(new X.THREE.Vector3(2.8, 1.2, -0.7 + X.rnd(-0.05, 0.05)), 0x3a3a3a, X.rnd(0.03, 0.06), X.rnd(1.2, 2.2), new X.THREE.Vector3(X.rnd(-0.1, 0.1), X.rnd(0.2, 0.5), X.rnd(-0.1, 0.1)), { grow: 3, lift: 0.4 });
      if (Math.random() < dt * 4) { for (let i = 0; i < 6; i++) X.spark(new X.THREE.Vector3(2.8, X.rnd(0.9, 1.2), X.rnd(-1.4, -1.0)), 0xaee2ff); X.sfx.crackle(); }
    }

    updateBlinds(dt);
    updateDaylight(dt);
    S.time = (S.time || 0) + dt;
    updatePosters(dt); updateShelfTrophy(dt); updateGuitar(dt); updateFly(dt); updateNeon(dt);
    updateShelfBoxes(dt); updateSlushie(dt); updateClothes(dt); updateFan(dt); updateRexys(dt); updateConfetti(dt);
    updateChair(dt); updateDrawers(dt); updateSoak(dt);
  },
  always(dt) {
    const Bw = S.bowl; if (!Bw || Bw.broken) return;
    Bw.dart = Math.max(0, Bw.dart - dt);
    Bw.a += dt * (0.8 + Bw.dart * 3);
    Bw.fish.position.set(Math.cos(Bw.a) * 0.08, -0.04 + Math.sin(Bw.a * 2.3) * 0.015, Math.sin(Bw.a) * 0.08);
    Bw.fish.rotation.y = -Bw.a - Math.PI / 2;
  },
};
