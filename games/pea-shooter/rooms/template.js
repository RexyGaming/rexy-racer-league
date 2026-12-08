// =====================================================================
//  TEMPLATE ROOM — the starting point for a new room. Not a real level.
//  Open it with  index.html?level=sample  (its layout is levels/sample.json).
//
//  A room file exports one object. Everything is optional except build():
//    noun      word used on the menu ("This <noun> has 3 secrets")
//    bounds    inside faces of the walls: debris stays within these
//    secrets   { key: 'label' } — the room's puzzles; call X.secret(key, pts, text) when one is solved
//    props     new item types for this room: name(o, X) → { g, shapes, mass, base, name, pts, brk?, metal? }
//              (same shape as the kitchen's item factories; o = the item's "o" options from the level file)
//    sun/hemi  lighting; background = colour seen through windows
//    tour      end-of-game camera lap: c [x,z] centre, r radius, h height, corner [x,y,z] + look [x,y,z] wide shot
//    build(X)  makes the walls, furniture and puzzles. X is the game's toolkit (see RX in index.html)
//    tick(dt)  runs every frame while playing; always(dt) runs every frame
//  The level file decides peas, time, gun spots, platforms and where every item goes.
// =====================================================================
export default {
  noun: 'room',
  bounds: { x0: -2.5, x1: 2.5, z0: -2.5, z1: 2.5 },
  secrets: { box: '🎁 Toy box opened', tower: '🧱 Tower toppled' },
  sun: { pos: [4, 5, 2], target: [0, 0, 0], intensity: 1.4 },
  tour: { c: [0, 0], r: 1.3, h: 1.5, corner: [2.1, 2.1, 2.1], look: [-0.6, 0.1, -0.6] },

  props: {
    // a wooden letter block — example of a room's own prop
    block(o, X) {
      const { THREE, CANNON, std, canvasTex } = X, s = 0.07;
      const face = std(0xffffff, { map: canvasTex(64, 64, (c, w, h) => {
        c.fillStyle = o.color || '#e94b3c'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff8e6';
        c.font = 'bold 44px Fredoka, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(o.letter || 'A', w / 2, h / 2 + 3);
      }) });
      const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.BoxGeometry(s, s, s), face));
      return { g, shapes: [[new CANNON.Box(new CANNON.Vec3(s / 2, s / 2, s / 2))]], mass: 0.12, base: s / 2, name: 'Letter block', pts: 80 };
    },
  },

  build(X) {
    const { THREE, CANNON, addMesh, staticBox, staticBody, std, SURF, makeDoor, secret, award, mats } = X;
    const B = this.bounds, H = 2.4, W = B.x1 - B.x0, D = B.z1 - B.z0;
    // floor (physics floor is a big plane), walls, ceiling
    addMesh(new THREE.PlaneGeometry(W, D), std(0xc9b48f, { roughness: 0.8 }), 0, 0, 0, { rx: -Math.PI / 2, cast: false });
    const fb = new CANNON.Body({ mass: 0, material: mats.mStatic, shape: new CANNON.Plane() }); fb.quaternion.setFromEuler(-Math.PI / 2, 0, 0); X.world.addBody(fb);
    addMesh(new THREE.PlaneGeometry(W, D), std(0xfbf7ee), 0, H, 0, { rx: Math.PI / 2, cast: false });
    const wall = std(0xbfd7ea, { roughness: 0.9 });
    addMesh(new THREE.PlaneGeometry(W, H), wall, 0, H / 2, B.z0, { cast: false });
    addMesh(new THREE.PlaneGeometry(W, H), wall, 0, H / 2, B.z1, { ry: Math.PI, cast: false });
    addMesh(new THREE.PlaneGeometry(D, H), wall, B.x0, H / 2, 0, { ry: Math.PI / 2, cast: false });
    addMesh(new THREE.PlaneGeometry(D, H), wall, B.x1, H / 2, 0, { ry: -Math.PI / 2, cast: false });
    staticBody(W + 1, H, 0.4, 0, H / 2, B.z0 - 0.2, mats.mWall); staticBody(W + 1, H, 0.4, 0, H / 2, B.z1 + 0.2, mats.mWall);
    staticBody(0.4, H, D + 1, B.x0 - 0.2, H / 2, 0, mats.mWall); staticBody(0.4, H, D + 1, B.x1 + 0.2, H / 2, 0, mats.mWall);
    staticBody(W, 0.2, D, 0, H + 0.1, 0, mats.mWall);

    // a shelf along the north wall (items in the level file sit on it with y: 1.2)
    const sh = { x: 0, y: 1.2, w: 2.4, d: 0.3 }, z = B.z0 + sh.d / 2;
    staticBox(sh.w, 0.03, sh.d, sh.x, sh.y - 0.015, z, std(0xffffff, { roughness: 0.5 }), mats.mWall);
    SURF.push({ x0: sh.x - sh.w / 2, x1: sh.x + sh.w / 2, z0: B.z0, z1: B.z0 + sh.d, y: sh.y });

    // puzzle 1: a toy chest whose front door needs three hits to pop open (any pea)
    const tb = { x: 1.6, z: 1.9, w: 0.6, d: 0.4, h: 0.4 };
    staticBox(tb.w, tb.h, tb.d, tb.x, tb.h / 2, tb.z, std(0xe9b949), mats.mWall);
    let hits = 0;
    makeDoor({
      hinge: [tb.x - tb.w / 2 + 0.01, tb.h / 2, tb.z - tb.d / 2], dir: [1, 0], n: [0, -1], w: tb.w - 0.02, h: tb.h - 0.04, t: 0.025,
      mat: std(0xd94f3d), label: 'Toy chest', openAng: 1.5,
      onHit(Dr, p, along, ly, P, pt) {
        if (Dr.isOpen) return;
        if (++hits >= 3) { Dr.openDoor(); secret('box', 300, '🎁 TOY CHEST OPEN!'); } else Dr.rattle();
      },
    });
    this.X = X;
  },

  // puzzle 2: knock every letter block off the shelf → bonus
  tick() {
    if (this.towerDone) return;
    const blocks = this.X.items.filter(it => it.name === 'Letter block');
    if (blocks.length && blocks.every(it => it.knocked)) { this.towerDone = true; this.X.secret('tower', 400, '🧱 ALL BLOCKS DOWN!'); }
  },
};
