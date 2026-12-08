// =====================================================================
//  RIDE ADD-ON EXAMPLE: the smallest working "ride" game. Open  index.html?ride=ride-sample
//  (add &draft to ride your editor draft, or &level=<id> for a saved level).
//  A toy bike for each player, driven straight round the room's havoc course. Copy this file to start your own.
//  The full contract is in RIDE-ADDONS.md.
// =====================================================================
import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import MX from './moto-props.js';

let X = null, riders = [], tyres = null;
const COLORS = [[0x3fbf3f, 0x2a5fd0], [0xf5c518, 0xe8412f]];   // bike, rider: P1 green, P2 yellow
const SPEED = 0.0006;   // metres the bike moves per pixel of input (mouse / Rexy Wheels count, or stick / keys)
const MAXV = 1.4;       // top speed, metres per second

// where the riders start: just past the start gate if the course has one (this example doesn't drop the gate),
// otherwise on the first item in the level. Side by side in 2 players.
function startSpot(i) {
  const gate = X.items.find(it => it.def.t === 'mx-gate');
  const d = gate ? gate.def : (X.items[0]?.def || { x: 0, z: 0, y: X.CT });
  const rot = d.rot ?? Math.atan2(-d.x, -d.z), side = X.rp.twoP ? (i - 0.5) * 0.035 : 0, ahead = gate ? 0.06 : 0;
  return { x: d.x + Math.cos(rot) * side - Math.sin(rot) * ahead, y: (d.y ?? X.CT) + 0.03, z: d.z - Math.sin(rot) * side - Math.cos(rot) * ahead, rot };
}

function makeRider(i) {
  const f = MX['mx-bike']({ color: COLORS[i][0], rider: COLORS[i][1] });
  X.scene.add(f.g);
  // frictionless: this example sets the bike's speed itself every frame (a real bike would grip and roll)
  const body = new CANNON.Body({ mass: 0.05, material: tyres, fixedRotation: true, linearDamping: 0.05, allowSleep: false });
  body.addShape(new CANNON.Sphere(0.012), new CANNON.Vec3(0, -0.006, 0.02));    // two round "wheels" roll over joins and lips
  body.addShape(new CANNON.Sphere(0.012), new CANNON.Vec3(0, -0.006, -0.02));
  X.world.addBody(body);
  const cam = new THREE.PerspectiveCamera(55, 1, 0.005, 40);
  const r = { i, g: f.g, body, cam, heading: 0, camYaw: 0 };
  reset(r);
  return r;
}
function reset(r) {
  const s = startSpot(r.i);
  r.body.position.set(s.x, s.y, s.z); r.body.velocity.setZero();
  r.heading = s.rot; r.camYaw = s.rot; r.startY = s.y;
}

export default {
  // the title card and controls: the Rexy Arcade template, in move mode (see lib/players/README.md in Rexy Arcade)
  kit: {
    id: 'ridesample', title: 'Ride test', players: 2, mouseWord: 'Mouse or Rexy Wheels',
    howTo: () => [['🏍️', 'Ride the toy bike round the kids\' course.'], ['🕳️', 'Fall off the worktop and you start again.']],
  },
  setup(x) {                                             // once: the room and level are built
    X = x;
    // the tyres slide without friction on every surface in the room (this example sets the bike's speed itself)
    tyres = new CANNON.Material('tyres');
    for (const m of Object.values(X.mats)) X.world.addContactMaterial(new CANNON.ContactMaterial(tyres, m, { friction: 0, restitution: 0.1 }));
  },
  start(n) {                                             // every time a round starts (1 or 2 players)
    for (const r of riders) { X.scene.remove(r.g); X.world.removeBody(r.body); }
    riders = []; for (let i = 0; i < n; i++) riders.push(makeRider(i));
  },
  update(dt, inputs) {                                   // every frame while playing, before the physics step
    for (const inp of inputs) {
      const r = riders[inp.i]; if (!r) continue;
      // direct control: up / down / left / right on the screen move the bike that way (Rexy Arcade's racing style)
      const c = Math.cos(r.camYaw), s = Math.sin(r.camYaw);
      const fx = -s, fz = -c, rx = c, rz = -s;            // the camera's forward and right, along the ground
      let vx = (rx * inp.move.x - fx * inp.move.y) * SPEED / Math.max(dt, 1e-3);
      let vz = (rz * inp.move.x - fz * inp.move.y) * SPEED / Math.max(dt, 1e-3);
      const v = Math.hypot(vx, vz); if (v > MAXV) { vx *= MAXV / v; vz *= MAXV / v; }
      r.body.velocity.x = vx; r.body.velocity.z = vz; r.body.wakeUp();
      if (v > 0.02) r.heading = Math.atan2(-vx, -vz);
      if (r.body.position.y < r.startY - 0.3) reset(r);   // off the worktop: back to the start
      r.g.position.set(r.body.position.x, r.body.position.y + 0.0055, r.body.position.z);   // the model's wheels sit on the ground
      r.g.rotation.set(0, r.heading, 0);
    }
  },
  camera(i, w, h) {                                      // each player's view (return null to let Pea Shooter draw)
    const r = riders[i]; if (!r) return null;
    const p = r.body.position, c = Math.cos(r.camYaw), s = Math.sin(r.camYaw);
    r.cam.position.set(p.x + s * 0.32, p.y + 0.24, p.z + c * 0.32);   // behind and above, always facing the same way
    r.cam.lookAt(p.x, p.y, p.z);
    if (Math.abs(r.cam.aspect - w / h) > 1e-3) { r.cam.aspect = w / h; r.cam.updateProjectionMatrix(); }
    return r.cam;
  },
};
