// =====================================================================
//  PEA SHOOTER LEVEL EDITOR — open any level with  index.html?level=<id>&edit   (the kitchen: ?edit)
//  Edits the level's layout (items, gun spots, platforms, peas/time). The room itself (walls, furniture,
//  puzzles) lives in its room file. Work is kept as a draft in this browser; Download gives the level file.
// =====================================================================
export default function startEditor(E) {
  const { THREE, scene, camera, canvas, world } = E;
  const L = E.level;
  const $ = id => document.getElementById(id);
  const r3 = v => Math.round(v * 1000) / 1000;
  const DEG = Math.PI / 180;

  // ---------------------------------------------------------------- UI
  const css = document.createElement('style');
  css.textContent = `
  #ed{position:fixed;inset:0;pointer-events:none;font:14px Fredoka,sans-serif;color:#24401a;z-index:40}
  #ed .bar{pointer-events:auto;position:absolute;left:0;right:0;top:0;height:46px;display:flex;align-items:center;gap:8px;padding:0 10px;background:#2b571c;color:#fff;box-shadow:0 2px 10px rgba(0,0,0,.35)}
  #ed .bar b{font-size:16px;margin-right:auto;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  #ed button{font:600 13px Fredoka,sans-serif;border:0;border-radius:9px;padding:7px 11px;cursor:pointer;background:#e9e2cc;color:#2a5d14;border-bottom:3px solid #c9bfa2}
  #ed button.go{background:#4f9a2a;color:#fff;border-bottom-color:#2f6a17}
  #ed button.bad{background:#f3d3cc;color:#8a2a1a;border-bottom-color:#d9a99c}
  #ed button:hover{filter:brightness(1.07)}
  #ed .bar button{background:#3f7a29;color:#fff;border-bottom-color:#214a12}
  #ed .bar button.go{background:#ffd84d;color:#3a3000;border-bottom-color:#c9a414}
  #ed .side{pointer-events:auto;position:absolute;top:54px;bottom:40px;background:rgba(255,248,230,.96);border-radius:14px;box-shadow:0 6px 20px rgba(0,0,0,.35);overflow:auto;padding:10px 12px}
  #ed .left{left:8px;width:190px} #ed .right{right:8px;width:270px}
  #ed h3{margin:4px 0 6px;font-size:15px;color:#2a5d14}
  #ed .pal input{width:100%;box-sizing:border-box;font:13px Fredoka,sans-serif;padding:5px 8px;border:2px solid #c9bfa2;border-radius:8px;margin-bottom:6px}
  #ed .pal .t{display:block;width:100%;text-align:left;margin:2px 0;padding:5px 9px;border-bottom-width:2px}
  #ed .pal .t.room{background:#d8ecc4}
  #ed .pal .t.mx{background:#ffe0b8}
  #ed .havoc{display:flex;align-items:center;gap:6px;font-size:13px;font-weight:600;margin:0 0 6px;padding:5px 8px;border-radius:8px;background:#ffe0b8;cursor:pointer}
  #ed .pal .havoc input{width:auto;margin:0}
  #ed .pal .t.on{background:#4f9a2a;color:#fff}
  #ed .grp{font-size:11px;text-transform:uppercase;letter-spacing:.08em;opacity:.6;margin:8px 0 2px}
  #ed .row{display:flex;align-items:center;gap:6px;margin:4px 0}
  #ed .row label{width:78px;font-size:12px;opacity:.8}
  #ed .row input[type=number],#ed .row input[type=text]{flex:1;min-width:0;font:13px Fredoka,sans-serif;padding:4px 6px;border:2px solid #c9bfa2;border-radius:7px;background:#fff}
  #ed textarea{width:100%;box-sizing:border-box;height:90px;font:12px Consolas,monospace;border:2px solid #c9bfa2;border-radius:7px;padding:5px}
  #ed .btns{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}
  #ed .note{font-size:12px;opacity:.75;line-height:1.45}
  #ed .list div{font-size:13px;padding:3px 6px;border-radius:6px;cursor:pointer}
  #ed .list div:hover{background:#e9e2cc}
  #ed .help{pointer-events:auto;position:absolute;left:206px;right:286px;bottom:6px;text-align:center;font-size:12px;color:#fff;text-shadow:0 1px 3px #000}
  #ed .msg{position:absolute;left:50%;top:56px;transform:translateX(-50%);background:#24401a;color:#fff;border-radius:10px;padding:6px 14px;font-size:14px;opacity:0;transition:opacity .3s}
  #ed .msg.on{opacity:1}
  #ed kbd{background:#fff3;border-radius:4px;padding:0 4px}
  body.placing canvas{cursor:crosshair}`;
  document.head.appendChild(css);
  const ui = document.createElement('div'); ui.id = 'ed';
  ui.innerHTML = `
    <div class="bar"><b id="edTitle"></b>
      <span id="edSaved" style="font-size:12px;opacity:.8"></span>
      <select id="edLevel" title="Open another room in the editor" style="font:600 13px Fredoka,sans-serif;border-radius:8px;padding:5px;border:0"><option>🏠 Room…</option></select>
      <button class="go" data-a="play">▶ Play test</button>
      <button data-a="drop">🧪 Drop test</button>
      <button data-a="undo">↶ Undo</button>
      <button data-a="download">⬇ Download</button>
      <button data-a="copy">📋 Copy</button>
      <button data-a="reset">↺ Back to file</button>
      <button data-a="exit">✕ Exit</button></div>
    <div class="side left pal"><h3>Add an item</h3><label class="havoc"><input type="checkbox" id="edHavoc"> 🧸 Havoc mode</label><input id="edFind" placeholder="search…"><div id="edPal"></div>
      <div class="note" style="margin-top:8px">Click one, then click where it goes. Green = this room's own props.</div></div>
    <div class="side right" id="edInsp"></div>
    <div class="help">Drag empty space or right-drag to orbit · <kbd>Shift</kbd>+drag to pan · wheel to zoom · <kbd>W A S D</kbd> move view ·
      click to select, drag to move (<kbd>Alt</kbd> = stack on items, <kbd>Ctrl</kbd> = 5 cm grid) · <kbd>Q</kbd>/<kbd>E</kbd> rotate ·
      arrows nudge · <kbd>PgUp</kbd>/<kbd>PgDn</kbd> up/down · <kbd>Del</kbd> delete · <kbd>Ctrl+D</kbd> duplicate · <kbd>Ctrl+Z</kbd> undo · <kbd>F</kbd> focus</div>
    <div class="msg" id="edMsg"></div>`;
  document.body.appendChild(ui);
  let msgT;
  const say = (t, ms = 2200) => { const m = $('edMsg'); m.textContent = t; m.classList.add('on'); clearTimeout(msgT); msgT = setTimeout(() => m.classList.remove('on'), ms); };
  const title = () => { $('edTitle').textContent = `✏️ ${E.levelLabel()} · ${L.name}  (${L.id})`; };
  title();

  // ---------------------------------------------------------------- level data helpers
  if (!L.items) L.items = [];
  if (!L.platforms) L.platforms = [];
  const gunY = () => L.gunY ?? E.CT;
  const ensureGuns = () => {
    if (!L.guns) L.guns = { one: E.gunSpots(false).map(s => ({ ...s })), two: E.gunSpots(true).map(s => ({ ...s })) };
    return L.guns;
  };
  const clean = d => {
    const o = { t: d.t };
    for (const k of ['x', 'y', 'z', 'rot']) if (d[k] != null) o[k] = r3(d[k]);
    if (d.at) o.at = d.at.map(r3);
    if (d.o && Object.keys(d.o).length) o.o = d.o;
    if (d.bonus) o.bonus = true; if (d.optional) o.optional = true;
    if (d.fixed != null) o.fixed = d.fixed;   // havoc pieces: fixed in place or loose
    return o;
  };
  function exportLevel() {
    const out = { name: L.name, room: L.room || 'kitchen', peas: L.peas, time: L.time };
    for (const k of ['floorLine', 'top', 'gunY', 'havoc']) if (L[k] != null) out[k] = L[k];   // havoc: the Havoc generator's settings (havoc-gen.js)
    if (L.guns) out.guns = L.guns;
    out.platforms = L.platforms.map(P => { const o = {}; for (const k of Object.keys(P)) o[k] = typeof P[k] === 'number' ? r3(P[k]) : P[k]; return o; });
    out.items = L.items.map(clean);
    return out;
  }
  // ---- draft autosave + undo
  const undo = [];
  let saveT;
  const changeHooks = [];   // e.g. the Havoc generator's "Show supports" view redraws after every change
  function changed(noUndo) {
    for (const f of changeHooks) f();
    if (!noUndo) { undo.push(lastSnap); if (undo.length > 60) undo.shift(); lastSnap = JSON.stringify(exportLevel()); }
    clearTimeout(saveT);
    saveT = setTimeout(() => {
      localStorage.setItem(E.DRAFT_KEY, JSON.stringify(exportLevel()));
      $('edSaved').textContent = 'draft saved ✓ ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }, 400);
  }
  let lastSnap = JSON.stringify(exportLevel());
  function restore(json) {
    const d = JSON.parse(json);
    for (const k of ['name', 'peas', 'time', 'floorLine', 'top', 'gunY', 'guns', 'havoc']) { if (d[k] === undefined) delete L[k]; else L[k] = d[k]; }
    L.platforms = d.platforms || []; L.items = d.items || [];
    respawnAll(); E.rebuildPlatforms(); buildGunMarkers(); select(null); title();
  }

  // ---------------------------------------------------------------- items in the scene
  const itemOf = def => E.items.find(it => it.def === def);
  function placeBody(it) {
    const d = it.def, b = it.body;
    if (it.magnet) { b.position.x = d.at[0]; b.position.y = d.at[1]; }
    else b.position.set(d.x, (d.y ?? L.top ?? E.CT) + it.base + 0.002, d.z);
    b.quaternion.setFromEuler(0, d.rot ?? Math.atan2(-d.x, -d.z), 0);
    b.velocity.setZero(); b.angularVelocity.setZero(); b.aabbNeedsUpdate = true;
  }
  function spawnDef(def) {
    try { const it = E.spawn(def); if (it) { it.body.sleep?.(); } return it; }
    catch (e) { console.warn(e); say(`“${def.t}” needs options — see the Options box`, 3500); return null; }
  }
  function respawnAll() { for (const it of [...E.items]) E.removeItem(it); for (const d of L.items) spawnDef(d); }
  // the engine settles nothing in the editor, but make sure every item sits exactly on its data
  for (const it of E.items) placeBody(it);

  // ---------------------------------------------------------------- gun spot markers
  const gunGroup = new THREE.Group(); scene.add(gunGroup);
  let gunMarkers = [];
  const labelTex = (text, bg) => E.canvasTex(128, 64, (c, w, h) => { c.fillStyle = bg; c.beginPath(); c.roundRect(4, 4, w - 8, h - 8, 16); c.fill(); c.fillStyle = '#fff'; c.font = 'bold 34px Fredoka, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, w / 2, h / 2 + 2); });
  function buildGunMarkers() {
    for (const m of gunMarkers) gunGroup.remove(m.g);
    gunMarkers = [];
    const G = L.guns || { one: E.gunSpots(false), two: E.gunSpots(true) };
    const mk = (spot, set, i, text, color) => {
      const g = new THREE.Group();
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.05, 24), new THREE.MeshStandardMaterial({ color, roughness: 0.4 }));
      base.position.y = 0.025; g.add(base);
      const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.16, 12), new THREE.MeshStandardMaterial({ color, roughness: 0.4 }));
      arrow.rotation.x = -Math.PI / 2; arrow.position.set(0, 0.06, -0.19); g.add(arrow);   // points the way the gun faces
      const lab = new THREE.Sprite(new THREE.SpriteMaterial({ map: labelTex(text, '#' + color.toString(16).padStart(6, '0')), depthTest: false }));
      lab.scale.set(0.26, 0.13, 1); lab.position.y = 0.3; lab.renderOrder = 5; g.add(lab);
      gunGroup.add(g);
      const m = { kind: 'gun', g, set, i, text, get spot() { return (L.guns || G)[set][i]; } };
      g.traverse(o => { o.userData.pick = m; });
      gunMarkers.push(m); posGun(m);
    };
    mk(G.one[0], 'one', 0, '1P', 0x3f8a1e);
    mk(G.two[0], 'two', 0, 'P1', 0x2f6fb0);
    mk(G.two[1], 'two', 1, 'P2', 0xc99a12);
  }
  function posGun(m) {
    const s = m.spot, yaw = s.yaw ?? (s.x || s.z ? Math.atan2(s.x, s.z) : 0);
    m.g.position.set(s.x, s.y ?? gunY(), s.z); m.g.rotation.y = yaw;
    m.g.visible = true;
  }
  buildGunMarkers();

  // ---------------------------------------------------------------- camera: orbit / pan / zoom / WASD
  const cam = { target: new THREE.Vector3(0, 0.6, 0), r: 5.2, az: 0.75, el: 0.62 };
  function placeCam() {
    cam.el = Math.max(0.05, Math.min(1.5, cam.el)); cam.r = Math.max(0.4, Math.min(14, cam.r));
    camera.position.set(cam.target.x + cam.r * Math.cos(cam.el) * Math.sin(cam.az), cam.target.y + cam.r * Math.sin(cam.el), cam.target.z + cam.r * Math.cos(cam.el) * Math.cos(cam.az));
    camera.lookAt(cam.target);
    if (camera.fov !== 60) { camera.fov = 60; camera.updateProjectionMatrix(); }
  }
  placeCam();

  // ---------------------------------------------------------------- picking + surfaces
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), _n = new THREE.Vector3(), _m3 = new THREE.Matrix3();
  const setRay = e => { const r = canvas.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(ndc, camera); };
  const rootOf = o => { while (o) { if (o.userData.pick) return o.userData.pick; o = o.parent; } return null; };
  function tagPickables() {
    for (const it of E.items) if (!it.g.userData.pick) { const m = { kind: 'item', it }; it.g.traverse(o => { o.userData.pick = m; }); }
    E.platformObjs.forEach((o, i) => { const m = { kind: 'plat', i }; o.group.traverse(c => { c.userData.pick = m; }); });
  }
  function pick(e) {
    setRay(e); tagPickables();
    const objs = [...E.items.map(it => it.g), gunGroup, ...E.platformObjs.map(o => o.group)];
    for (const h of ray.intersectObjects(objs, true)) { if (h.object.isSprite && rootOf(h.object)?.kind === 'item') continue; const m = rootOf(h.object); if (m) return m; }
    return null;
  }
  // the top of whatever is under the cursor (worktops, shelves, floor…); optionally items too, for stacking
  function surfaceHit(e, skip, onItems) {
    setRay(e);
    const skipSet = new Set([gunGroup, ...(skip ? [skip] : [])]);
    if (!onItems) for (const it of E.items) skipSet.add(it.g);
    for (const it of E.items) { if (it.spr) skipSet.add(it.spr); if (it.glint) skipSet.add(it.glint); }
    for (const D of E.doors) skipSet.add(D.pivot);   // reach through cupboard doors to the shelves inside
    const hits = ray.intersectObjects(scene.children, true);
    for (const h of hits) {
      let o = h.object, bad = false; while (o) { if (skipSet.has(o)) { bad = true; break; } o = o.parent; }
      let hidden = false; for (let q = h.object; q; q = q.parent) if (!q.visible) { hidden = true; break; }   // e.g. the players' guns, hidden while editing
      if (bad || hidden || !h.face || h.object.isSprite) continue;
      const mat = h.object.material; if (mat && !Array.isArray(mat) && mat.transparent && mat.opacity < 0.5) continue;   // see-through glass
      _n.copy(h.face.normal).applyMatrix3(_m3.getNormalMatrix(h.object.matrixWorld)).normalize();
      return _n.y > 0.6 ? h.point : null;   // the first solid thing under the cursor: its top, or nothing (a wall or a side doesn't let you through)
    }
    const t = -ray.ray.origin.y / ray.ray.direction.y;   // nothing: the floor
    return t > 0 ? ray.ray.origin.clone().addScaledVector(ray.ray.direction, t) : null;
  }

  // ---------------------------------------------------------------- selection
  let sel = null;
  const box = new THREE.BoxHelper(undefined, 0xffd84d); box.visible = false; box.material.depthTest = false; box.renderOrder = 10; scene.add(box);
  const selObj = () => sel?.kind === 'item' ? sel.it.g : sel?.kind === 'gun' ? sel.g : sel?.kind === 'plat' ? E.platformObjs[sel.i]?.group : null;
  function select(m) {
    sel = m;
    if (sel?.kind === 'item' && !E.items.includes(sel.it)) sel = null;
    box.visible = !!selObj(); if (box.visible) box.setFromObject(selObj());
    inspector();
  }

  // ---------------------------------------------------------------- inspector panel
  const num = (label, val, key, step = 0.01) => `<div class="row"><label>${label}</label><input type="number" step="${step}" data-k="${key}" value="${val ?? ''}"></div>`;
  function inspector() {
    const I = $('edInsp');
    if (!sel) {
      I.innerHTML = `<h3>Level</h3>
        <div class="row"><label>Name</label><input type="text" data-k="L.name" value="${(L.name || '').replace(/"/g, '&quot;')}"></div>
        ${num('Peas each', L.peas, 'L.peas', 1)}${num('Time (s)', L.time, 'L.time', 5)}
        ${num('Floor line', L.floorLine ?? 0.42, 'L.floorLine')}
        ${num('Item height', L.top ?? E.CT, 'L.top')}${num('Gun height', L.gunY ?? E.CT, 'L.gunY')}
        <div class="note">Floor line: anything below this height counts as knocked off, so keep it under the lowest surface items sit on.
          Item height: where new items go when there's no surface under them. Gun height: default height of the gun spots.</div>
        <h3 style="margin-top:12px">Gun spots</h3>
        <div class="list">${gunMarkers.map((m, i) => `<div data-gun="${i}">🎯 ${m.text === '1P' ? '1 player' : '2 players · ' + m.text}</div>`).join('')}</div>
        <h3 style="margin-top:12px">Platforms</h3>
        <div class="list">${L.platforms.map((P, i) => `<div data-plat="${i}">▭ ${P.w}×${P.d} m, ${P.h} m high</div>`).join('') || '<div class="note">none — the room provides its own</div>'}</div>
        <div class="btns"><button data-a="addPlat">+ Add platform</button></div>
        <h3 style="margin-top:12px">Items</h3>
        <div class="note">${L.items.length} items · ${L.items.filter(d => d.optional).length} optional · ${L.items.filter(d => d.bonus).length} give frozen peas</div>`;
    } else if (sel.kind === 'item') {
      const d = sel.it.def;
      I.innerHTML = `<h3>${sel.it.name} <span class="note">(${d.t})</span></h3>
        ${d.at ? num('Across', d.at[0], 'at0') + num('Height', d.at[1], 'at1')
          : num('x', r3(d.x), 'x') + num('z', r3(d.z), 'z') + num('Sits at y', r3(d.y ?? L.top ?? E.CT), 'y') + num('Turn (°)', Math.round((d.rot ?? Math.atan2(-d.x, -d.z)) / DEG), 'rotDeg', 1)}
        ${sel.it.course ? `<div class="row"><label>Fixed in place</label><input type="checkbox" data-k="fixed" ${sel.it.fixed ? 'checked' : ''}></div>
        <div class="note">Ticked: part of the course, solid, peas bounce off. Unticked: a loose toy that peas knock about. Havoc pieces are never targets.</div>`
        : `<div class="row"><label>Frozen peas</label><input type="checkbox" data-k="bonus" ${d.bonus ? 'checked' : ''}></div>
        <div class="row"><label>Optional</label><input type="checkbox" data-k="optional" ${d.optional ? 'checked' : ''}></div>
        <div class="note">Optional = a valuable that scores but isn't needed to clear the level.</div>`}
        <h3 style="margin-top:10px">Options</h3>
        <textarea id="edOpts">${JSON.stringify(d.o || {}, null, 1)}</textarea>
        <div class="btns"><button data-a="applyOpts">Apply options</button></div>
        <div class="btns"><button data-a="dup">⧉ Duplicate</button><button class="bad" data-a="del">🗑 Delete</button><button data-a="desel">Done</button></div>`;
    } else if (sel.kind === 'gun') {
      const s = sel.spot;
      I.innerHTML = `<h3>🎯 Gun spot · ${sel.text === '1P' ? '1 player' : '2 players, ' + sel.text}</h3>
        ${num('x', r3(s.x), 'gx')}${num('z', r3(s.z), 'gz')}${num('Height', r3(s.y ?? gunY()), 'gy')}
        ${num('Facing (°)', Math.round((s.yaw ?? (s.x || s.z ? Math.atan2(s.x, s.z) : 0)) / DEG), 'gyaw', 1)}
        <div class="note">Drag it onto a platform or furniture top: it takes that height. The arrow shows which way the player starts facing.</div>
        <div class="btns"><button data-a="desel">Done</button></div>`;
    } else if (sel.kind === 'plat') {
      const P = L.platforms[sel.i];
      I.innerHTML = `<h3>▭ Platform</h3>
        ${num('x', P.x, 'px')}${num('z', P.z, 'pz')}${num('Width', P.w, 'pw')}${num('Depth', P.d, 'pd')}${num('Height', P.h, 'ph')}
        <div class="row"><label>Colour</label><input type="color" data-k="pcolor" value="#${(P.color ?? 0x8a6a4a).toString(16).padStart(6, '0')}"></div>
        <div class="row"><label>Wood top</label><input type="checkbox" data-k="pwood" ${P.wood === false ? '' : 'checked'}></div>
        <div class="btns"><button data-a="dupPlat">⧉ Duplicate</button><button class="bad" data-a="delPlat">🗑 Delete</button><button data-a="desel">Done</button></div>`;
    }
  }
  $('edInsp').addEventListener('change', e => {
    const k = e.target.dataset.k; if (!k) return;
    const v = e.target.type === 'checkbox' ? e.target.checked : e.target.type === 'number' ? parseFloat(e.target.value) : e.target.value;
    if (e.target.type === 'number' && !isFinite(v)) return;
    if (k.startsWith('L.')) {
      const f = k.slice(2); L[f] = v;
      if (f === 'name') title();
      if (f === 'gunY') gunMarkers.forEach(posGun);
      if (f === 'top') for (const it of E.items) if (it.def.y == null) placeBody(it);
    } else if (sel?.kind === 'item') {
      const d = sel.it.def;
      if (k === 'at0') d.at[0] = v; else if (k === 'at1') d.at[1] = v;
      else if (k === 'rotDeg') d.rot = v * DEG;
      else if (k === 'fixed') { d.fixed = v === sel.it.fixedDefault ? undefined : v; respawnSel(); changed(); return; }
      else if (k === 'bonus' || k === 'optional') { d[k] = v || undefined; if (k === 'bonus') { respawnSel(); return; } }
      else d[k] = v;
      placeBody(sel.it);
    } else if (sel?.kind === 'gun') {
      ensureGuns(); const s = sel.spot;
      if (k === 'gx') s.x = v; if (k === 'gz') s.z = v; if (k === 'gy') s.y = v; if (k === 'gyaw') s.yaw = v * DEG;
      posGun(sel);
    } else if (sel?.kind === 'plat') {
      const P = L.platforms[sel.i];
      const map = { px: 'x', pz: 'z', pw: 'w', pd: 'd', ph: 'h' };
      if (map[k]) P[map[k]] = Math.max(k === 'px' || k === 'pz' ? -99 : 0.05, v);
      if (k === 'pcolor') P.color = parseInt(v.slice(1), 16);
      if (k === 'pwood') P.wood = v ? undefined : false;
      E.rebuildPlatforms();
    }
    changed(); if (sel) box.setFromObject(selObj());
  });
  $('edInsp').addEventListener('click', e => {
    const g = e.target.closest('[data-gun]'), p = e.target.closest('[data-plat]');
    if (g) { select(gunMarkers[+g.dataset.gun]); focus(); return; }
    if (p) { tagPickables(); select({ kind: 'plat', i: +p.dataset.plat }); focus(); return; }
    const a = e.target.dataset.a; if (!a) return;
    if (a === 'desel') select(null);
    else if (a === 'del') deleteSel();
    else if (a === 'dup') duplicateSel();
    else if (a === 'applyOpts') {
      try { const o = JSON.parse($('edOpts').value || '{}'); sel.it.def.o = Object.keys(o).length ? o : undefined; respawnSel(); changed(); say('Options applied'); }
      catch (err) { say('That isn\'t valid — check the commas and quotes'); }
    }
    else if (a === 'addPlat') {
      const t = cam.target; L.platforms.push({ x: r3(t.x), z: r3(t.z), w: 0.8, d: 0.6, h: 0.5 });
      E.rebuildPlatforms(); tagPickables(); select({ kind: 'plat', i: L.platforms.length - 1 }); changed();
    }
    else if (a === 'delPlat') { L.platforms.splice(sel.i, 1); E.rebuildPlatforms(); select(null); changed(); }
    else if (a === 'dupPlat') { const P = { ...L.platforms[sel.i] }; P.x += 0.3; P.z += 0.3; L.platforms.push(P); E.rebuildPlatforms(); tagPickables(); select({ kind: 'plat', i: L.platforms.length - 1 }); changed(); }
  });
  function respawnSel() {
    const d = sel.it.def; E.removeItem(sel.it); const it = spawnDef(d);
    if (it) { placeBody(it); tagPickables(); select({ kind: 'item', it: it }); } else select(null);
  }
  function deleteSel() {
    if (sel?.kind === 'item') { L.items.splice(L.items.indexOf(sel.it.def), 1); E.removeItem(sel.it); select(null); changed(); say('Deleted'); }
    else if (sel?.kind === 'plat') { L.platforms.splice(sel.i, 1); E.rebuildPlatforms(); select(null); changed(); }
  }
  function duplicateSel() {
    if (sel?.kind !== 'item') return;
    const d = JSON.parse(JSON.stringify(sel.it.def));
    if (d.at) d.at[0] += 0.08; else { d.x += 0.1; }
    L.items.push(d); const it = spawnDef(d); if (it) { placeBody(it); tagPickables(); select({ kind: 'item', it }); } changed();
  }
  function focus() { const o = selObj(); if (!o) return; const b = new THREE.Box3().setFromObject(o); b.getCenter(cam.target); cam.r = Math.min(cam.r, 2.2); placeCam(); }

  // ---------------------------------------------------------------- palette (add items)
  const roomProps = Object.keys(E.room.props || {});
  const allTypes = Object.keys(E.F).sort((a, b) => (roomProps.includes(b) - roomProps.includes(a)) || a.localeCompare(b));
  let placing = null;
  function palette() {
    const q = $('edFind').value.trim().toLowerCase();
    const list = allTypes.filter(t => !q || t.includes(q));
    const isMx = t => t.startsWith('mx-') && !roomProps.includes(t);   // havoc mode: the toy motocross park pieces (moto-props.js)
    const rp = list.filter(t => roomProps.includes(t)), mx = havoc ? list.filter(isMx) : [], rest = list.filter(t => !roomProps.includes(t) && !isMx(t));
    const btn = (t, cls = '') => `<button class="t ${cls} ${placing === t ? 'on' : ''}" data-t="${t}">${t}</button>`;
    $('edPal').innerHTML = (rp.length ? `<div class="grp">This room</div>` + rp.map(t => btn(t, 'room')).join('') : '')
      + (mx.length ? `<div class="grp">Havoc: toy motocross park</div>` + mx.map(t => btn(t, 'mx')).join('') : '')
      + `<div class="grp">All props</div>` + rest.map(t => btn(t)).join('');
  }
  // Havoc mode shows the toy motocross park pieces. It's on by itself when the level already has some.
  let havoc = L.items.some(d => d.t.startsWith('mx-'));
  try { if (localStorage.getItem('peashooter.havoc') === '1') havoc = true; } catch (e) {}
  $('edHavoc').checked = havoc;
  $('edHavoc').addEventListener('change', e => {
    havoc = e.target.checked; try { localStorage.setItem('peashooter.havoc', havoc ? '1' : '0'); } catch (err) {}
    havocBox.style.display = havoc ? '' : 'none';
    palette(); if (havoc) say('🧸 Havoc mode: the kids have built a toy motocross park. Track pieces snap together end to end.', 4500);
  });
  palette();
  $('edFind').addEventListener('input', palette);
  // the Havoc generator (havoc-gen.js): random toy-track courses round the room, and the "Show supports" check
  const havocBox = document.createElement('div'); havocBox.style.display = havoc ? '' : 'none';
  $('edHavoc').closest('label').after(havocBox);
  import('./havoc-gen.js?v=' + Date.now()).then(m => m.default({ E, L, box: havocBox, spawnDef, placeBody, tagPickables, select, changed, say,
    onChange: f => changeHooks.push(f) })).catch(err => { console.warn(err); havocBox.textContent = 'Havoc generator failed to load'; });
  // 🏠 Room…: open another level's room in the editor (your draft here is already saved)
  (async () => {
    const sel = $('edLevel'), list = [{ id: 'kitchen', name: 'Kitchen' }];
    try { const r = await fetch('levels/index.json', { cache: 'no-cache' }); if (r.ok) list.push(...(await r.json()).filter(l => l.id !== 'kitchen')); } catch (e) {}
    for (const id of ['bedroom', 'ruby', 'havoc-kitchen']) {   // previews that aren't on the menu yet
      if (list.some(l => l.id === id)) continue;
      try { const r = await fetch(`levels/${id}.json`, { cache: 'no-cache' }); if (r.ok) list.push({ id, name: (await r.json()).name || id }); } catch (e) {}
    }
    for (const l of list) { const o = document.createElement('option'); o.value = l.id; o.textContent = (l.id === L.id ? '✓ ' : '') + l.name; sel.appendChild(o); }
    sel.addEventListener('change', () => { const id = sel.value; if (!list.some(l => l.id === id)) return; location.href = id === 'kitchen' ? '?edit' : `?level=${id}&edit`; });
  })();
  $('edPal').addEventListener('click', e => {
    const t = e.target.dataset.t; if (!t) return;
    placing = placing === t ? null : t; document.body.classList.toggle('placing', !!placing); palette();
    if (placing) say(`Click in the room to place: ${t}  (Esc to stop)`, 3000);
  });
  // ---------------------------------------------------------------- toy track: snap ends together
  // A track piece lists its ends as [x, y, z, outX, outZ] in its own space. While one is placed or dragged, it's
  // magnetic: if a free end of other track is about one of its ends' reach from where it is (in any direction, give
  // or take 5 cm), it swings round and joins on, carrying straight on. Hold Ctrl (the 5 cm grid) to stop it joining.
  const SNAP = 0.05;
  function worldEnds(it) {
    const d = it.def, rot = d.rot ?? Math.atan2(-d.x, -d.z), c = Math.cos(rot), s = Math.sin(rot), y = d.y ?? L.top ?? E.CT;
    return (it.ends || []).map(e => ({ x: d.x + e[0] * c + e[2] * s, y: y + e[1], z: d.z - e[0] * s + e[2] * c, dx: e[3] * c + e[4] * s, dz: -e[3] * s + e[4] * c, e }));
  }
  function snapTrack(it) {
    if (!it.ends?.length) return false;
    const others = E.items.filter(o => o !== it && o.ends?.length), mine = worldEnds(it);
    const near = (p, q, tol) => Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z) < tol;
    let best = null;
    for (const o of others) for (const b of worldEnds(o)) {
      if (others.some(p => p !== o && worldEnds(p).some(q => near(q, b, 0.006)))) continue;   // that end is already joined
      for (const a of mine) {
        const reach = Math.hypot(a.e[0], a.e[2]), d = it.def;
        const dist = Math.abs(Math.hypot(b.x - d.x, b.z - d.z) - reach) + Math.abs(a.y - b.y) * 0.5;
        if (dist < SNAP && (!best || dist < best.dist)) best = { dist, a, b };
      }
    }
    if (!best) return false;
    const [ex, ey, ez, dx, dz] = best.a.e, d = it.def;
    const rot = Math.atan2(-best.b.dx, -best.b.dz) - Math.atan2(dx, dz), c = Math.cos(rot), s = Math.sin(rot);
    d.rot = Math.atan2(Math.sin(rot), Math.cos(rot));
    d.x = r3(best.b.x - (ex * c + ez * s)); d.z = r3(best.b.z - (-ex * s + ez * c)); d.y = r3(best.b.y - ey);
    return true;
  }
  function placeNew(pt) {
    const like = L.items.find(d => d.t === placing);   // copy the options of one already in the level, if any
    const d = { t: placing, x: r3(pt.x), z: r3(pt.z), y: r3(pt.y) };
    if (like?.o) d.o = JSON.parse(JSON.stringify(like.o));
    if (placing === 'magnet') { say('Fridge magnets go on the fridge: duplicate an existing one instead'); return; }
    L.items.push(d);
    const it = spawnDef(d);
    if (!it) { L.items.pop(); return; }
    if (snapTrack(it)) say('🔗 Joined on to the track', 1500);
    placeBody(it); tagPickables(); select({ kind: 'item', it }); changed();
  }

  // ---------------------------------------------------------------- mouse
  let drag = null;
  canvas.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
    canvas.setPointerCapture(e.pointerId);
    const orbit = e.button === 2 || (e.button === 0 && e.shiftKey), pan = e.button === 1 || (e.button === 2 && e.shiftKey) || (e.button === 0 && e.shiftKey);
    if (e.button === 0 && !e.shiftKey) {
      if (placing) { const pt = surfaceHit(e, null, e.altKey); if (pt) placeNew(pt); return; }
      const m = pick(e);
      if (m) { select(m); drag = { kind: 'move', m, x: e.clientX, y: e.clientY, moved: false }; return; }
      select(null);
      drag = { kind: 'orbit', x: e.clientX, y: e.clientY }; return;
    }
    drag = { kind: pan ? 'pan' : orbit ? 'orbit' : 'orbit', x: e.clientX, y: e.clientY };
  });
  canvas.addEventListener('pointermove', e => {
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (drag.kind === 'orbit') { cam.az -= dx * 0.006; cam.el += dy * 0.005; placeCam(); drag.x = e.clientX; drag.y = e.clientY; }
    else if (drag.kind === 'pan') {
      const k = cam.r * 0.0016, right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0), up = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
      cam.target.addScaledVector(right, -dx * k).addScaledVector(up, dy * k); placeCam(); drag.x = e.clientX; drag.y = e.clientY;
    }
    else if (drag.kind === 'move') {
      if (!drag.moved && Math.hypot(dx, dy) < 4) return;
      drag.moved = true;
      const m = drag.m;
      if (m.kind === 'item') {
        if (m.it.magnet) return;
        const pt = surfaceHit(e, m.it.g, e.altKey); if (!pt) return;
        const g = e.ctrlKey ? 0.05 : 0;
        const d = m.it.def; d.x = r3(g ? Math.round(pt.x / g) * g : pt.x); d.z = r3(g ? Math.round(pt.z / g) * g : pt.z); d.y = r3(pt.y);
        drag.snapped = !e.ctrlKey && snapTrack(m.it);   // toy track joins on to the end of other track
        placeBody(m.it);
      } else if (m.kind === 'gun') {
        const pt = surfaceHit(e, m.g, false); if (!pt) return;
        ensureGuns(); const s = m.spot; s.x = r3(pt.x); s.z = r3(pt.z); s.y = r3(pt.y); posGun(m);
      } else if (m.kind === 'plat') {
        setRay(e); const P = L.platforms[m.i];
        const t = -ray.ray.origin.y / ray.ray.direction.y; if (t <= 0) return;
        const pt = ray.ray.origin.clone().addScaledVector(ray.ray.direction, t);
        if (!drag.off) drag.off = { x: P.x - pt.x, z: P.z - pt.z };
        P.x = r3(pt.x + drag.off.x); P.z = r3(pt.z + drag.off.z); E.rebuildPlatforms(); tagPickables();
      }
    }
  });
  const endDrag = () => { if (drag?.kind === 'move' && drag.moved) { changed(); inspector(); } drag = null; };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);
  canvas.addEventListener('wheel', e => { e.preventDefault(); cam.r *= Math.exp(e.deltaY * 0.0012); placeCam(); }, { passive: false });

  // ---------------------------------------------------------------- keyboard
  const held = new Set();
  addEventListener('keydown', e => {
    if (e.target.closest?.('input,textarea')) return;
    const k = e.code;
    if ((e.ctrlKey || e.metaKey) && k === 'KeyZ') { e.preventDefault(); doUndo(); return; }
    if ((e.ctrlKey || e.metaKey) && k === 'KeyD') { e.preventDefault(); duplicateSel(); return; }
    if (k === 'Escape') { placing = null; document.body.classList.remove('placing'); palette(); select(null); return; }
    if (k === 'Delete' || k === 'Backspace') { e.preventDefault(); deleteSel(); return; }
    if (k === 'KeyF') { focus(); return; }
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyR', 'KeyC'].includes(k)) { held.add(k); return; }
    if (!sel) return;
    const fine = e.shiftKey;
    if (k === 'KeyQ' || k === 'KeyE') {
      const a = (k === 'KeyQ' ? 1 : -1) * (fine ? 1 : 15) * DEG;
      if (sel.kind === 'item' && !sel.it.magnet) { const d = sel.it.def; d.rot = (d.rot ?? Math.atan2(-d.x, -d.z)) + a; placeBody(sel.it); }
      if (sel.kind === 'gun') { ensureGuns(); const s = sel.spot; s.yaw = (s.yaw ?? (s.x || s.z ? Math.atan2(s.x, s.z) : 0)) + a; posGun(sel); }
      changed(); inspector(); return;
    }
    const step = fine ? 0.05 : 0.01;
    if (k.startsWith('Arrow') || k === 'PageUp' || k === 'PageDown') {
      e.preventDefault();
      const f = new THREE.Vector3(); camera.getWorldDirection(f); f.y = 0; f.normalize();
      const rt = new THREE.Vector3(-f.z, 0, f.x);
      const mv = k === 'ArrowUp' ? f : k === 'ArrowDown' ? f.clone().negate() : k === 'ArrowRight' ? rt : k === 'ArrowLeft' ? rt.clone().negate() : null;
      const dy = k === 'PageUp' ? step : k === 'PageDown' ? -step : 0;
      if (sel.kind === 'item' && !sel.it.magnet) { const d = sel.it.def; if (mv) { d.x = r3(d.x + mv.x * step); d.z = r3(d.z + mv.z * step); } if (dy) d.y = r3((d.y ?? L.top ?? E.CT) + dy); placeBody(sel.it); }
      else if (sel.kind === 'item' && sel.it.magnet) { const d = sel.it.def; if (k === 'ArrowLeft' || k === 'ArrowRight') d.at[0] = r3(d.at[0] + (k === 'ArrowRight' ? step : -step)); if (dy || k === 'ArrowUp' || k === 'ArrowDown') d.at[1] = r3(d.at[1] + (dy || (k === 'ArrowUp' ? step : -step))); placeBody(sel.it); }
      else if (sel.kind === 'gun') { ensureGuns(); const s = sel.spot; if (mv) { s.x = r3(s.x + mv.x * step); s.z = r3(s.z + mv.z * step); } if (dy) s.y = r3((s.y ?? gunY()) + dy); posGun(sel); }
      else if (sel.kind === 'plat') { const P = L.platforms[sel.i]; if (mv) { P.x = r3(P.x + mv.x * step); P.z = r3(P.z + mv.z * step); } if (dy) P.h = r3(Math.max(0.05, P.h + dy)); E.rebuildPlatforms(); tagPickables(); }
      changed(); inspector();
    }
  });
  addEventListener('keyup', e => held.delete(e.code));
  addEventListener('blur', () => held.clear());

  function doUndo() {
    if (!undo.length) { say('Nothing to undo'); return; }
    lastSnap = undo.pop(); restore(lastSnap); changed(true); say('Undone');
  }

  // ---------------------------------------------------------------- drop test: let physics run for 2 s, see what falls, put it all back
  let dropBoxes = [];
  function dropTest() {
    for (const b of dropBoxes) scene.remove(b); dropBoxes = [];
    const snap = E.items.map(it => ({ it, p: it.body.position.clone(), q: it.body.quaternion.clone() }));
    for (const it of E.items) it.body.wakeUp?.();
    for (let i = 0; i < 240; i++) world.step(E.STEP);   // 2 seconds of physics
    const bad = [];
    for (const s of snap) {
      const b = s.it.body, moved = b.position.distanceTo(s.p);
      const fell = b.position.y < (L.floorLine ?? 0.42) && !E.inCab(b.position);
      if (fell || moved > 0.06) bad.push({ it: s.it, fell });
    }
    for (const s of snap) { const b = s.it.body; b.position.copy(s.p); b.quaternion.copy(s.q); b.velocity.setZero(); b.angularVelocity.setZero(); b.aabbNeedsUpdate = true; }
    for (const x of bad) { const bh = new THREE.BoxHelper(x.it.g, x.fell ? 0xff3030 : 0xff9a1a); bh.material.depthTest = false; bh.renderOrder = 9; scene.add(bh); dropBoxes.push(bh); }
    setTimeout(() => { for (const b of dropBoxes) scene.remove(b); dropBoxes = []; }, 6000);
    if (!bad.length) say('✓ Everything stays put', 3000);
    else say(`${bad.filter(x => x.fell).length} fell to the floor (red), ${bad.filter(x => !x.fell).length} slid or toppled (orange): ` + [...new Set(bad.map(x => x.it.name))].slice(0, 6).join(', '), 6000);
  }

  // ---------------------------------------------------------------- top bar
  ui.querySelector('.bar').addEventListener('click', e => {
    const a = e.target.dataset.a; if (!a) return;
    if (a === 'play') { localStorage.setItem(E.DRAFT_KEY, JSON.stringify(exportLevel())); location.href = `?level=${L.id}&draft`; }
    else if (a === 'drop') { say('🧪 Testing — letting everything drop for 2 seconds…', 9000); setTimeout(dropTest, 60); }
    else if (a === 'undo') doUndo();
    else if (a === 'download') {
      const blob = new Blob([JSON.stringify(exportLevel(), null, 1)], { type: 'application/json' });
      const link = document.createElement('a'); link.href = URL.createObjectURL(blob); link.download = `${L.id}.json`; link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 2000);
      say(`Downloaded ${L.id}.json — send it to Claude to put in the game`, 4000);
    }
    else if (a === 'copy') navigator.clipboard.writeText(JSON.stringify(exportLevel(), null, 1)).then(() => say('Level copied — paste it to Claude'), () => say('Couldn\'t copy — use Download'));
    else if (a === 'reset') { if (confirm('Throw away your draft and go back to the level as saved in the game?')) { localStorage.removeItem(E.DRAFT_KEY); location.href = `?level=${L.id}&edit`; } }
    else if (a === 'exit') location.href = L.id === 'kitchen' ? '?' : `?level=${L.id}`;
  });

  // ---------------------------------------------------------------- per frame
  let last = performance.now();
  E.setHook(() => {
    const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (held.size) {
      const f = new THREE.Vector3(); camera.getWorldDirection(f); f.y = 0; f.normalize();
      const rt = new THREE.Vector3(-f.z, 0, f.x), sp = 1.6 * dt * Math.max(0.5, cam.r / 4);
      if (held.has('KeyW')) cam.target.addScaledVector(f, sp); if (held.has('KeyS')) cam.target.addScaledVector(f, -sp);
      if (held.has('KeyD')) cam.target.addScaledVector(rt, sp); if (held.has('KeyA')) cam.target.addScaledVector(rt, -sp);
      if (held.has('KeyR')) cam.target.y += sp; if (held.has('KeyC')) cam.target.y = Math.max(0, cam.target.y - sp);
      placeCam();
    }
    if (box.visible && selObj()) box.setFromObject(selObj());
  });
  addEventListener('resize', placeCam);
  // for checking from the browser console: what's under a screen point
  window.__ed = { under(x, y) { setRay({ clientX: x, clientY: y }); return ray.intersectObjects(scene.children, true).slice(0, 6).map(h => [h.object.type, h.object.name || h.object.geometry?.type, +h.distance.toFixed(2), h.face ? +h.face.normal.y.toFixed(2) : null]); },
    surface(x, y) { return surfaceHit({ clientX: x, clientY: y }); } };
  inspector();
  if (L.isDraft) say('Your draft is loaded (↺ Back to file throws it away)', 3500);
}
