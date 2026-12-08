// =====================================================================
//  HAVOC MODE: TOY MOTOCROSS PARK. The kids have turned the room into a play park for their toy motocross bike:
//  orange toy track that clips together, plastic ramps, book ramps, crayon whoops, toy blocks, cones and flags.
//  In the level editor, tick "Havoc mode" to show these pieces. They work in every room. Every type name
//  starts with "mx-".
//
//  Scale: the toy bike is about 8 cm long (mx-bike). Units are metres, y is up. A piece faces -z when its
//  "Turn" is 0.
//
//  These pieces are never targets. They don't count towards "knocked off", score nothing, and never end a round.
//    Fixed in place (the editor's tick box, saved as "fixed": true/false on the item) → solid, peas bounce off.
//    Not fixed → it's a toy lying there, and peas knock it about.
//  Each piece starts with a sensible setting: track and ramps fixed, small toys loose.
//
//  Track pieces have "ends". The editor snaps an end to the nearest free end of another track piece (within 5 cm)
//  so a run of track joins up, including up and down the raised sections.
//  Each piece takes options in the editor's Options box. The defaults are listed next to each one below.
// =====================================================================
import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { hitSupport } from './havoc.js';

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.45, ...o });   // shiny toy plastic
const shade = m => { m.castShadow = true; m.receiveShadow = true; return m; };
const boxShape = (w, h, d) => new CANNON.Box(new CANNON.Vec3(w / 2, h / 2, d / 2));
const qZ90 = () => new CANNON.Quaternion().setFromEuler(0, 0, Math.PI / 2);
const ORANGE = 0xff7a12, ORANGE_DARK = 0xd95a00;

// A box that's both picture and physics, at (x, y, z), turned `ry` around y and tilted `rx` around x.
function part(g, shapes, w, h, d, mat, x, y, z, ry = 0, rx = 0) {
  const m = shade(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat));
  m.position.set(x, y, z); m.rotation.set(rx, ry, 0, 'YXZ'); g.add(m);
  if (shapes) shapes.push([boxShape(w, h, d), [x, y, z], new CANNON.Quaternion().setFromEuler(rx, ry, 0, 'YXZ')]);
  return m;
}

// A convex block from corner points and faces. The same data makes the picture and the physics shape, so
// what you see is exactly what the bike (and the peas) hit. Faces are turned to face outwards automatically.
function convex(verts, faces, mat) {
  const V = verts.map(v => new THREE.Vector3(...v));
  const mid = V.reduce((a, v) => a.add(v), new THREE.Vector3()).multiplyScalar(1 / V.length);
  const F = faces.map(f => {
    const n = new THREE.Vector3().subVectors(V[f[1]], V[f[0]]).cross(new THREE.Vector3().subVectors(V[f[2]], V[f[0]]));
    return n.dot(new THREE.Vector3().subVectors(V[f[0]], mid)) < 0 ? [...f].reverse() : f;
  });
  const pos = [];
  for (const f of F) for (let k = 1; k < f.length - 1; k++) for (const j of [f[0], f[k], f[k + 1]]) pos.push(V[j].x, V[j].y, V[j].z);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  // the physics shape is built around its own middle (cannon needs that) and moved back into place with an offset
  const shape = new CANNON.ConvexPolyhedron({ vertices: V.map(v => new CANNON.Vec3(v.x - mid.x, v.y - mid.y, v.z - mid.z)), faces: F });
  return { mesh: shade(new THREE.Mesh(geo, mat)), s: [shape, [mid.x, mid.y, mid.z]] };
}
// a wedge rising towards -z (the way the piece faces): low lip at +z, top edge at -z
const wedge = (w, len, h, mat, z = 0) => convex(
  [[-w / 2, 0, z + len / 2], [w / 2, 0, z + len / 2], [w / 2, 0, z - len / 2], [-w / 2, 0, z - len / 2], [-w / 2, h, z - len / 2], [w / 2, h, z - len / 2]],
  [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2], [0, 4, 5, 1], [3, 2, 5, 4]], mat);

function canvasMat(w, h, draw, o = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ map: t, roughness: 0.6, ...o });
}
const checkMat = () => canvasMat(256, 64, (g) => { for (let i = 0; i < 16; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? '#111' : '#f4f4f4'; g.fillRect(i * 16, j * 16, 16, 16); } });

// ---------------- toy track ----------------
// The road is 4.5 cm wide between two low rails, like the orange track every kid has.
const TW = 0.045, RAIL_H = 0.007, RAIL_W = 0.003, ROAD_T = 0.002;
// one straight run of track from z0 to z1 (z0 > z1), at height y, tilted to climb `rise` over the run
function trackRun(g, shapes, mat, x0, z0, len, y, rise = 0, ry = 0) {
  const tilt = Math.atan2(rise, len), L = Math.hypot(len, rise);
  const cy = y + rise / 2, c = Math.cos(ry), s = Math.sin(ry);
  const at = (lx, lz) => [x0 + lx * c + lz * s, -lx * s + lz * c];   // turn a local spot by ry
  const [mx, mz] = at(0, z0 - len / 2);
  part(g, shapes, TW, ROAD_T, L, mat.road, mx, cy + ROAD_T / 2, mz, ry, tilt);
  for (const side of [-1, 1]) {
    const [rx, rz] = at(side * (TW / 2 + RAIL_W / 2), z0 - len / 2);
    part(g, shapes, RAIL_W, RAIL_H, L, mat.rail, rx, cy + RAIL_H / 2, rz, ry, tilt);
  }
}
const trackMats = o => ({ road: std(o.color ?? ORANGE, { roughness: 0.35 }), rail: std(o.rail ?? ORANGE_DARK, { roughness: 0.35 }) });
const support = (g, shapes, h, x, z, ry = 0) => part(g, shapes, TW * 0.8, h, 0.02, std(0x4a8fe0, { roughness: 0.4 }), x, h / 2, z, ry);   // a blue plastic stand

// ---- kitchen things the kids pile up: cereal boxes (lying on their side), books, upside-down saucepans ----
const CEREAL = [0.2, 0.065, 0.29], BOOK = [0.17, 0.032, 0.24], PAN_R = 0.09, PAN_H = 0.1;
const CEREALS = [['#f3c21b', '#c0392b', 'REXY POPS'], ['#b8392b', '#fff3c4', 'REXY FLAKES'], ['#e85d9a', '#ffffff', 'FROSTED REXYS'],
  ['#6a3fb5', '#ffd84a', 'REXY HOOPS'], ['#e3b85a', '#7a2a10', 'REXY BIX'], ['#2f7fe8', '#ffffff', 'CHOCO REXY']];
const cerealCache = new Map();
function cerealBox(k, color) {
  const [bg, fg, text] = CEREALS[((k % CEREALS.length) + CEREALS.length) % CEREALS.length];
  const key = (color ?? bg) + text;
  if (!cerealCache.has(key)) {
    const face = canvasMat(256, 180, (x, w, h) => {
      x.fillStyle = color != null ? '#' + color.toString(16).padStart(6, '0') : bg; x.fillRect(0, 0, w, h);
      x.fillStyle = 'rgba(255,255,255,.85)'; x.beginPath(); x.ellipse(w * 0.62, h * 0.62, 70, 42, 0, 0, Math.PI * 2); x.fill();
      x.fillStyle = '#e0a640'; for (let i = 0; i < 14; i++) { x.beginPath(); x.arc(w * 0.62 + Math.cos(i * 2.4) * 40, h * 0.6 + Math.sin(i * 1.7) * 20, 9, 0, Math.PI * 2); x.fill(); }
      x.fillStyle = fg; x.font = 'bold 34px Fredoka, sans-serif'; x.textAlign = 'left'; x.textBaseline = 'top';
      text.split(' ').forEach((t, i) => x.fillText(t, 14, 10 + i * 36));
    });
    const plain = std(color ?? new THREE.Color(bg).getHex(), { roughness: 0.6 });
    cerealCache.set(key, [plain, plain, face, plain, plain, plain]);   // the front of the box faces up
  }
  return shade(new THREE.Mesh(new THREE.BoxGeometry(...CEREAL), cerealCache.get(key)));
}
const BOOK_COLS = [0xc0392b, 0x2e86c1, 0x27ae60, 0x8e44ad, 0xf39c12, 0x16324f, 0x7f3b1d];
const pagesMat = std(0xf4efe2, { roughness: 0.9 });
function book(k, x, y, z, ry, t = BOOK[1]) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry;
  const cover = std(BOOK_COLS[k % BOOK_COLS.length], { roughness: 0.7 });
  g.add(shade(new THREE.Mesh(new THREE.BoxGeometry(BOOK[0], t, BOOK[2]), [pagesMat, cover, cover, cover, pagesMat, pagesMat])));
  return g;
}
// cardboard boxes (for piling on chairs): [width, depth, height]
const SEAT = 0.45, BOXES = [[0.3, 0.3, 0.2], [0.26, 0.34, 0.15], [0.32, 0.26, 0.24], [0.28, 0.28, 0.12]];
let cardboard = null;
const boxMat = () => cardboard || (cardboard = canvasMat(128, 128, (x, w, h) => {
  x.fillStyle = '#b98a55'; x.fillRect(0, 0, w, h);
  x.fillStyle = 'rgba(90,60,25,.25)'; for (let i = 0; i < 40; i++) x.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 1);
  x.fillStyle = '#d8c79a'; x.fillRect(w * 0.44, 0, w * 0.12, h);   // parcel tape
}, { roughness: 0.85 }));
const panMat = std(0xb9bec4, { metalness: 0.85, roughness: 0.3 }), panIn = std(0x2b2b2b, { roughness: 0.5 }), handleMat = std(0x1d1d1d, { roughness: 0.6 });
function pan(x, y, z, turn = 0) {   // a saucepan upside down: open side down, handle sticking out at the bottom rim
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = turn;
  const body = shade(new THREE.Mesh(new THREE.CylinderGeometry(PAN_R, PAN_R * 0.96, PAN_H, 28, 1, true), panMat)); body.position.y = PAN_H / 2; g.add(body);
  const base = shade(new THREE.Mesh(new THREE.CylinderGeometry(PAN_R, PAN_R, 0.004, 28), panIn)); base.position.y = PAN_H - 0.002; g.add(base);
  const handle = shade(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.014, 0.026), handleMat)); handle.position.set(PAN_R + 0.075, 0.012, 0); g.add(handle);
  return g;
}

const MX = {
  // ---------------- toy track: clips together end to end ----------------
  // Straight track. o.len (0.2), o.color (orange)
  'mx-track'(o) {
    const len = o.len ?? 0.2, g = new THREE.Group(), shapes = [];
    trackRun(g, shapes, trackMats(o), 0, len / 2, len, 0);
    return { g, shapes, mass: 0.03, fixed: true, course: true, base: 0, name: 'Track',
      ends: [[0, 0, len / 2, 0, 1], [0, 0, -len / 2, 0, -1]] };
  },
  // Curved track. o.deg how far it turns (45), o.r radius to the middle of the road (0.15), o.side 1 = left, -1 = right
  'mx-track-curve'(o) {
    const deg = Math.max(15, Math.min(180, o.deg ?? 45)), r = o.r ?? 0.15, side = o.side === -1 ? -1 : 1, g = new THREE.Group(), shapes = [], mat = trackMats(o);
    // starts at the piece's spot heading -z, and bends round a centre at (-side·r, 0)
    const segs = Math.max(2, Math.round(deg / 7.5)), A = deg * Math.PI / 180;
    const P = (rad, a) => [-side * r + side * Math.cos(a) * rad, -Math.sin(a) * rad];
    for (let k = 0; k < segs; k++) {
      const a = A * (k + 0.5) / segs, da = A / segs, ry = side * a;
      for (const [rad, w, h, m] of [[r, TW, ROAD_T, mat.road], [r - TW / 2 - RAIL_W / 2, RAIL_W, RAIL_H, mat.rail], [r + TW / 2 + RAIL_W / 2, RAIL_W, RAIL_H, mat.rail]]) {
        const [x, z] = P(rad, a);
        part(g, shapes, w, h, rad * da * 1.04, m, x, h / 2, z, ry);
      }
    }
    const [ex, ez] = P(r, A);
    return { g, shapes, mass: 0.03, fixed: true, course: true, base: 0, name: 'Track curve',
      ends: [[0, 0, 0, 0, 1], [ex, 0, ez, -side * Math.sin(A), -Math.cos(A)]] };
  },
  // Track that climbs. o.len (0.2), o.h how high it gets (0.05). A blue stand holds up the top end:
  // o.stand false leaves it out, for when the top end rests on a worktop or a shelf.
  'mx-track-up'(o) {
    const len = o.len ?? 0.2, h = o.h ?? 0.05, g = new THREE.Group(), shapes = [];
    trackRun(g, shapes, trackMats(o), 0, len / 2, len, 0, h);
    if (o.stand !== false) support(g, shapes, h, 0, -len / 2 + 0.012);
    return { g, shapes, mass: 0.04, fixed: true, course: true, base: 0, name: 'Track climb',
      ends: [[0, 0, len / 2, 0, 1], [0, h, -len / 2, 0, -1]] };
  },
  // Raised straight track on two stands. o.len (0.2), o.h height (0.05)
  'mx-track-high'(o) {
    const len = o.len ?? 0.2, h = o.h ?? 0.05, g = new THREE.Group(), shapes = [];
    trackRun(g, shapes, trackMats(o), 0, len / 2, len, h);
    for (const z of [len / 2 - 0.02, -len / 2 + 0.02]) support(g, shapes, h, 0, z);
    return { g, shapes, mass: 0.04, fixed: true, course: true, base: 0, name: 'Track bridge',
      ends: [[0, h, len / 2, 0, 1], [0, h, -len / 2, 0, -1]] };
  },
  // Launch ramp at the end of a run of track: it kicks up at the end. o.len (0.1), o.h (0.025)
  'mx-track-launch'(o) {
    const len = o.len ?? 0.1, h = o.h ?? 0.025, g = new THREE.Group(), shapes = [], mat = trackMats(o);
    const p = wedge(TW + RAIL_W * 2, len, h, mat.road); g.add(p.mesh); shapes.push(p.s);
    for (const side of [-1, 1]) part(g, null, RAIL_W, 0.004, Math.hypot(len, h), mat.rail, side * (TW / 2 + RAIL_W / 2), h / 2 + 0.002, 0, 0, Math.atan2(h, len));
    return { g, shapes, mass: 0.02, fixed: true, course: true, base: 0, name: 'Track launcher',
      ends: [[0, 0, len / 2, 0, 1]] };
  },

  // ---------------- ramps and bumps ----------------
  // Plastic ramp. o.w width (0.07), o.len length (0.12), o.h height (0.035), o.color (blue)
  'mx-ramp'(o) {
    const w = o.w ?? 0.07, len = o.len ?? 0.12, h = o.h ?? 0.035, g = new THREE.Group();
    const p = wedge(w, len, h, std(o.color ?? 0x2f7fe8)); g.add(p.mesh);
    return { g, shapes: [p.s], mass: 0.03, fixed: true, course: true, base: 0, name: 'Plastic ramp' };
  },
  // Book ramp: a hardback propped up to jump off. o.w (0.09), o.len (0.13), o.h (0.04), o.color cover colour (red)
  'mx-book'(o) {
    const w = o.w ?? 0.09, len = o.len ?? 0.13, h = o.h ?? 0.04, g = new THREE.Group();
    const cover = std(o.color ?? 0xc0392b, { roughness: 0.7 }), pages = std(0xf4efe2, { roughness: 0.9 });
    const p = wedge(w, len, h, pages); g.add(p.mesh);
    const tilt = Math.atan2(h, len), L = Math.hypot(len, h);
    part(g, null, w + 0.004, 0.003, L + 0.004, cover, 0, h / 2 + 0.0016, 0, 0, tilt);   // the cover lying on the slope
    const prop = shade(new THREE.Mesh(new THREE.BoxGeometry(w * 0.9, h, 0.025), std(0x2e86c1, { roughness: 0.7 }))); prop.position.set(0, h / 2, -len / 2 - 0.0125); g.add(prop);
    return { g, shapes: [p.s, [boxShape(w * 0.9, h, 0.025), [0, h / 2, -len / 2 - 0.0125]]], mass: 0.15, fixed: true, course: true, base: 0, name: 'Book ramp' };
  },
  // Tabletop: up, a flat top, down. o.w (0.08), o.len overall (0.28), o.top flat length (0.1), o.h (0.04), o.color (yellow)
  'mx-tabletop'(o) {
    const w = o.w ?? 0.08, L = (o.len ?? 0.28) / 2, T = (o.top ?? 0.1) / 2, h = o.h ?? 0.04, g = new THREE.Group();
    const p = convex([[-w / 2, 0, L], [w / 2, 0, L], [w / 2, 0, -L], [-w / 2, 0, -L], [-w / 2, h, T], [w / 2, h, T], [w / 2, h, -T], [-w / 2, h, -T]],
      [[0, 1, 2, 3], [4, 5, 6, 7], [0, 4, 5, 1], [3, 2, 6, 7], [0, 3, 7, 4], [1, 5, 6, 2]], std(o.color ?? 0xf5c518));
    g.add(p.mesh);
    return { g, shapes: [p.s], mass: 0.05, fixed: true, course: true, base: 0, name: 'Tabletop' };
  },
  // Double: two ramps with a gap to clear. o.w (0.07), o.gap (0.1), o.h (0.035), o.len each ramp (0.1), o.color (red)
  'mx-double'(o) {
    const w = o.w ?? 0.07, gap = o.gap ?? 0.1, h = o.h ?? 0.035, len = o.len ?? 0.1, g = new THREE.Group(), mat = std(o.color ?? 0xe8412f);
    const a = wedge(w, len, h, mat, gap / 2 + len / 2);                 // take-off, nearest the start (+z)
    const b = convex([[-w / 2, 0, -gap / 2], [w / 2, 0, -gap / 2], [w / 2, 0, -gap / 2 - len], [-w / 2, 0, -gap / 2 - len], [-w / 2, h, -gap / 2], [w / 2, h, -gap / 2]],
      [[0, 1, 2, 3], [0, 4, 3], [1, 2, 5], [0, 1, 5, 4], [3, 4, 5, 2]], mat);   // landing, sloping away
    g.add(a.mesh, b.mesh);
    return { g, shapes: [a.s, b.s], mass: 0.05, fixed: true, course: true, base: 0, name: 'Double jump' };
  },
  // Toy block to jump up onto. o.w (0.06), o.len (0.06), o.h (0.03), o.color (green)
  'mx-block'(o) {
    const w = o.w ?? 0.06, len = o.len ?? 0.06, h = o.h ?? 0.03, g = new THREE.Group();
    part(g, null, w, h, len, std(o.color ?? 0x3cb371, { roughness: 0.55 }), 0, h / 2, 0);
    return { g, shapes: [[boxShape(w, h, len), [0, h / 2, 0]]], mass: 0.04, fixed: true, course: true, base: 0, name: 'Toy block' };
  },
  // Crayon whoops: a row of crayons lying across the track. o.n crayons (5), o.w length (0.07), o.gap between them (0.03)
  'mx-whoops'(o) {
    const n = Math.max(1, Math.min(20, o.n ?? 5)), w = o.w ?? 0.07, r = 0.0045, gap = o.gap ?? 0.03, g = new THREE.Group(), shapes = [];
    const cols = [0xe8412f, 0xf5c518, 0x2f7fe8, 0x3cb371, 0x9b59b6, 0xff7a12];
    for (let k = 0; k < n; k++) {
      const z = (k - (n - 1) / 2) * gap, col = std(cols[k % cols.length], { roughness: 0.8 });
      const m = shade(new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 12), col)); m.rotation.z = Math.PI / 2; m.position.set(0, r, z); g.add(m);
      const tip = shade(new THREE.Mesh(new THREE.ConeGeometry(r, 0.008, 12), col)); tip.rotation.z = -Math.PI / 2; tip.position.set(w / 2 + 0.004, r, z); g.add(tip);
      shapes.push([new CANNON.Cylinder(r, r, w, 8), [0, r, z], qZ90()]);
    }
    return { g, shapes, mass: 0.005 * n, fixed: true, course: true, base: 0, name: 'Crayon whoops' };
  },
  // Berm: a banked plastic turn. o.r inside radius (0.1), o.width track width (0.06), o.h bank height (0.035),
  // o.deg how far it turns (90), o.side 1 = turns left, -1 = turns right, o.color (green)
  'mx-berm'(o) {
    const r0 = o.r ?? 0.1, r1 = r0 + (o.width ?? 0.06), h = o.h ?? 0.035, deg = Math.max(30, Math.min(180, o.deg ?? 90)), side = o.side === -1 ? -1 : 1;
    const segs = Math.max(3, Math.round(deg / 15)), g = new THREE.Group(), shapes = [], mat = std(o.color ?? 0x3cb371);
    // the turn's centre sits to one side of the piece's own spot, so the piece's spot is the entry
    const cx = -side * (r0 + r1) / 2;
    const P = (r, a, y) => [cx + side * Math.cos(a) * r, y, -Math.sin(a) * r];
    for (let k = 0; k < segs; k++) {
      const a0 = (deg * Math.PI / 180) * k / segs, a1 = (deg * Math.PI / 180) * (k + 1) / segs;
      const s = convex([P(r0, a0, 0), P(r0, a1, 0), P(r1, a1, 0), P(r1, a0, 0), P(r1, a0, h), P(r1, a1, h)],
        [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2], [0, 4, 5, 1], [3, 2, 5, 4]], mat);
      g.add(s.mesh); shapes.push(s.s);
    }
    return { g, shapes, mass: 0.05, fixed: true, course: true, base: 0, name: 'Berm' };
  },

  // ---------------- start and finish ----------------
  // Start gate: a toy gate that drops. o.w (0.12), o.color gate colour (yellow)
  'mx-gate'(o) {
    const w = o.w ?? 0.12, g = new THREE.Group(), frame = std(0x9aa3ad, { metalness: 0.5, roughness: 0.4 }), col = std(o.color ?? 0xf5c518);
    part(g, null, w, 0.006, 0.05, std(0x3a3f46), 0, 0.003, 0);
    for (const x of [-w / 2, w / 2]) part(g, null, 0.004, 0.04, 0.004, frame, x, 0.02, -0.02);
    part(g, null, w + 0.004, 0.004, 0.004, frame, 0, 0.04, -0.02);
    part(g, null, w - 0.006, 0.022, 0.003, col, 0, 0.017, -0.026);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.8, w * 0.2), canvasMat(256, 64, (x) => { x.fillStyle = '#1d1d1d'; x.fillRect(0, 0, 256, 64); x.fillStyle = '#f5c518'; x.font = 'bold 40px Fredoka, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('START', 128, 34); }));
    sign.position.set(0, 0.052, -0.02); g.add(sign);
    return { g, shapes: [[boxShape(w, 0.006, 0.05), [0, 0.003, 0]], [boxShape(w, 0.022, 0.004), [0, 0.017, -0.026]]], mass: 0.04, fixed: true, course: true, base: 0, name: 'Start gate' };
  },
  // Finish arch: two lolly sticks and a chequered paper banner. o.w (0.14), o.h (0.09)
  'mx-finish'(o) {
    const w = o.w ?? 0.14, h = o.h ?? 0.09, g = new THREE.Group(), stick = std(0xe2c28a, { roughness: 0.8 }), chk = checkMat();
    for (const x of [-w / 2, w / 2]) part(g, null, 0.006, h, 0.0015, stick, x, h / 2, 0);
    part(g, null, w, 0.02, 0.001, [stick, stick, stick, stick, chk, chk], 0, h - 0.01, 0);
    const line = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.012), chk); line.rotation.x = -Math.PI / 2; line.position.y = 0.0006; g.add(line);
    return { g, shapes: [[boxShape(0.006, h, 0.003), [-w / 2, h / 2, 0]], [boxShape(0.006, h, 0.003), [w / 2, h / 2, 0]]], mass: 0.01, fixed: true, course: true, base: 0, name: 'Finish arch' };
  },

  // ---------------- kitchen stuff the kids have built with ----------------
  // Cereal boxes lying on their side, in a pile. o.n how many (3), o.color first box's colour
  'mx-cereal'(o, X) {
    const n = Math.max(1, Math.min(12, o.n ?? 3)), g = new THREE.Group(), shapes = [];
    for (let k = 0; k < n; k++) {
      const b = cerealBox(k + (o.pick ?? 0), o.color), tw = k % 2 ? 0.04 : -0.03;   // each one a little skew
      b.position.set(0, CEREAL[1] / 2 + k * CEREAL[1], 0); b.rotation.y = tw; g.add(b);
      shapes.push([boxShape(...CEREAL), [0, CEREAL[1] / 2 + k * CEREAL[1], 0], new CANNON.Quaternion().setFromEuler(0, tw, 0)]);
    }
    return { g, shapes, mass: 0.35 * n, fixed: true, course: true, base: 0, name: 'Cereal boxes', hit: (it, p) => hitSupport(X, it, p) };
  },
  // A pile of books. o.n how many (4)
  'mx-books'(o, X) {
    const n = Math.max(1, Math.min(30, o.n ?? 4)), g = new THREE.Group(), shapes = [];
    for (let k = 0; k < n; k++) {
      const tw = ((k * 37) % 7 - 3) * 0.025;
      g.add(book(k + (o.pick ?? 0), 0, BOOK[1] / 2 + k * BOOK[1], 0, tw));
      shapes.push([boxShape(...BOOK), [0, BOOK[1] / 2 + k * BOOK[1], 0], new CANNON.Quaternion().setFromEuler(0, tw, 0)]);
    }
    return { g, shapes, mass: 0.5 * n, fixed: true, course: true, base: 0, name: 'Books', hit: (it, p) => hitSupport(X, it, p) };
  },
  // Saucepans upside down, stacked. o.n how many (1)
  'mx-pan'(o, X) {
    const n = Math.max(1, Math.min(4, o.n ?? 1)), g = new THREE.Group(), shapes = [];
    for (let k = 0; k < n; k++) { g.add(pan(0, k * PAN_H, 0, k * 1.3)); shapes.push([new CANNON.Cylinder(PAN_R, PAN_R, PAN_H, 14), [0, PAN_H / 2 + k * PAN_H, 0]]); }
    return { g, shapes, mass: 0.6 * n, fixed: true, course: true, base: 0, name: 'Upside-down pan', hit: (it, p) => hitSupport(X, it, p) };
  },
  // A pile the kids built to hold the track up: exactly o.h high (0.3). o.mix what it's made of:
  // 'pans' (pans topped with books), 'cereal' (cereal boxes topped with books), 'books', or 'mix' (all three)
  'mx-stack'(o, X) {
    const H = Math.max(0.01, o.h ?? 0.3), mix = o.mix ?? 'mix', g = new THREE.Group(), shapes = [];
    let y = 0, k = o.pick ?? 0;
    const add = (m, size, shape) => { g.add(m); shapes.push(shape); };
    const room = () => H - y;
    if (mix === 'pans' || mix === 'mix') while (room() >= PAN_H + 0.01 && y < (mix === 'mix' ? H * 0.4 : H)) {
      add(pan(0, y, 0, k), 0, [new CANNON.Cylinder(PAN_R, PAN_R, PAN_H, 14), [0, y + PAN_H / 2, 0]]); y += PAN_H; k++;
    }
    if (mix === 'cereal' || mix === 'mix') while (room() >= CEREAL[1] + 0.005) {
      const b = cerealBox(k, null), tw = k % 2 ? 0.05 : -0.04; b.position.set(0, y + CEREAL[1] / 2, 0); b.rotation.y = tw; g.add(b);
      shapes.push([boxShape(...CEREAL), [0, y + CEREAL[1] / 2, 0], new CANNON.Quaternion().setFromEuler(0, tw, 0)]); y += CEREAL[1]; k++;
    }
    while (room() > 0.002) {   // books to finish it off, the last one as thick as it needs to be
      const t = Math.min(BOOK[1], room()), tw = ((k * 37) % 7 - 3) * 0.025;
      g.add(book(k, 0, y + t / 2, 0, tw, t)); shapes.push([boxShape(BOOK[0], t, BOOK[2]), [0, y + t / 2, 0], new CANNON.Quaternion().setFromEuler(0, tw, 0)]); y += t; k++;
    }
    return { g, shapes, mass: 1, fixed: true, course: true, base: 0, name: 'Pile', hit: (it, p) => hitSupport(X, it, p) };
  },
  // A chair dragged over with cardboard boxes piled on the seat, to hold the track up high: exactly o.h high
  // to the top (0.7; at least the seat, 0.45). The track runs along the chair with the back beside it, on the
  // +x side. o.color chair colour (pine)
  'mx-chair'(o, X) {
    const H = Math.max(SEAT, o.h ?? 0.7), g = new THREE.Group(), shapes = [], wood = std(o.color ?? 0xc89a5e, { roughness: 0.7 });
    const S = 0.42, legW = 0.035, t = 0.03;
    for (const [x, z] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) part(g, shapes, legW, SEAT - t, legW, wood, x * (S / 2 - legW / 2), (SEAT - t) / 2, z * (S / 2 - legW / 2));
    part(g, shapes, S, t, S, wood, 0, SEAT - t / 2, 0);                                   // seat
    for (const z of [-1, 1]) part(g, null, legW, 0.45, legW, wood, S / 2 - legW / 2, SEAT + 0.225, z * (S / 2 - legW / 2));   // back posts
    part(g, null, 0.025, 0.14, S, wood, S / 2 - legW / 2, SEAT + 0.38, 0);              // back rail
    shapes.push([boxShape(legW, 0.45, S), [S / 2 - legW / 2, SEAT + 0.225, 0]]);         // the back, for the physics
    // boxes on the seat, kept clear of the back; the last one cut to height, books to finish exactly
    let y = SEAT, k = o.pick ?? 0;
    while (H - y > 0.05) {
      const [w, d, hNom] = BOXES[k % BOXES.length], left = H - y, h = left - hNom < 0.04 ? left : Math.min(hNom, left);
      const tw = ((k * 29) % 5 - 2) * 0.03, m = shade(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), boxMat()));
      m.position.set(-0.03, y + h / 2, 0); m.rotation.y = tw; g.add(m);
      shapes.push([boxShape(w, h, d), [-0.03, y + h / 2, 0], new CANNON.Quaternion().setFromEuler(0, tw, 0)]);
      y += h; k++;
    }
    while (H - y > 0.002) {
      const th = Math.min(BOOK[1], H - y);
      g.add(book(k, -0.03, y + th / 2, 0, 0.04, th)); shapes.push([boxShape(BOOK[0], th, BOOK[2]), [-0.03, y + th / 2, 0]]); y += th; k++;
    }
    return { g, shapes, mass: 4, fixed: true, course: true, base: 0, name: 'Chair with boxes', hit: (it, p) => hitSupport(X, it, p) };
  },

  // ---------------- toys lying about (loose to start with) ----------------
  // Cone: o.color (orange)
  'mx-cone'(o) {
    const g = new THREE.Group(), col = std(o.color ?? 0xff6a1a);
    part(g, null, 0.018, 0.002, 0.018, col, 0, -0.0105, 0);
    const c = shade(new THREE.Mesh(new THREE.ConeGeometry(0.007, 0.022, 12), col)); c.position.y = 0.0005; g.add(c);
    const s = shade(new THREE.Mesh(new THREE.CylinderGeometry(0.0042, 0.0052, 0.004, 12), std(0xffffff))); s.position.y = 0.001; g.add(s);
    return { g, shapes: [[new CANNON.Cylinder(0.003, 0.008, 0.023, 8)]], mass: 0.006, course: true, base: 0.0115, name: 'Cone' };
  },
  // Building brick: o.color (red), o.studs long (4)
  'mx-brick'(o) {
    const n = Math.max(1, Math.min(8, o.studs ?? 4)), u = 0.008, w = u * 2, len = u * n, h = 0.0096, g = new THREE.Group(), col = std(o.color ?? 0xd01012, { roughness: 0.3 });
    part(g, null, w, h, len, col, 0, 0, 0);
    for (let i = 0; i < 2; i++) for (let j = 0; j < n; j++) { const s = shade(new THREE.Mesh(new THREE.CylinderGeometry(0.0024, 0.0024, 0.0017, 12), col)); s.position.set((i - 0.5) * u, h / 2 + 0.0008, (j - (n - 1) / 2) * u); g.add(s); }
    return { g, shapes: [[boxShape(w, h, len)]], mass: 0.0025 * n, slide: true, course: true, base: h / 2, name: 'Brick' };
  },
  // Tyre stack: o.n tyres (3)
  'mx-tyres'(o) {
    const n = Math.max(1, Math.min(6, o.n ?? 3)), g = new THREE.Group(), rub = std(0x1b1b1b, { roughness: 0.9 }), th = 0.007;
    for (let k = 0; k < n; k++) { const t = shade(new THREE.Mesh(new THREE.TorusGeometry(0.0095, 0.0045, 8, 18), rub)); t.rotation.x = Math.PI / 2; t.position.y = -n * th / 2 + th / 2 + k * th; g.add(t); }
    return { g, shapes: [[new CANNON.Cylinder(0.014, 0.014, n * th, 10)]], mass: 0.008 * n, course: true, base: n * th / 2, name: 'Tyre stack' };
  },
  // Marker flag: o.color (red)
  'mx-flag'(o) {
    const g = new THREE.Group();
    const pole = shade(new THREE.Mesh(new THREE.CylinderGeometry(0.0012, 0.0012, 0.05, 6), std(0xeeeeee))); g.add(pole);
    const f = new THREE.Mesh(new THREE.PlaneGeometry(0.018, 0.012), std(o.color ?? 0xe0302a, { side: THREE.DoubleSide })); f.position.set(0.009, 0.019, 0); g.add(f);
    const foot = shade(new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.006, 0.003, 10), std(0x333333))); foot.position.y = -0.0235; g.add(foot);
    return { g, shapes: [[new CANNON.Cylinder(0.005, 0.006, 0.05, 6)]], mass: 0.004, course: true, base: 0.025, name: 'Flag' };
  },
  // Barrier: red and white plastic block. o.len (0.05)
  'mx-barrier'(o) {
    const len = o.len ?? 0.05, g = new THREE.Group();
    const mat = canvasMat(64, 16, (x) => { for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#f4f4f4' : '#d8261f'; x.fillRect(i * 8, 0, 8, 16); } }, { roughness: 0.4 });
    part(g, null, len, 0.016, 0.01, mat, 0, 0, 0);
    return { g, shapes: [[boxShape(len, 0.016, 0.01)]], mass: 0.012, slide: true, course: true, base: 0.008, name: 'Barrier' };
  },
  // Toy bike: a motocross bike and rider about 8 cm long, to check the course is the right size.
  // o.color bike colour (green), o.rider rider colour (blue)
  'mx-bike'(o) {
    const g = new THREE.Group(), body = std(o.color ?? 0x3fbf3f, { roughness: 0.35 }), dark = std(0x222222), rider = std(o.rider ?? 0x2a5fd0);
    for (const z of [-0.03, 0.03]) { const w = shade(new THREE.Mesh(new THREE.TorusGeometry(0.0105, 0.004, 8, 18), dark)); w.rotation.y = Math.PI / 2; w.position.set(0, -0.009, z); g.add(w); }
    part(g, null, 0.008, 0.012, 0.045, body, 0, 0.004, 0);
    part(g, null, 0.01, 0.008, 0.02, body, 0, 0.013, -0.006);
    part(g, null, 0.003, 0.026, 0.003, std(0xc0c0c0, { metalness: 0.7 }), 0, 0.003, -0.026, 0, -0.35);
    part(g, null, 0.022, 0.002, 0.002, dark, 0, 0.017, -0.021);
    part(g, null, 0.01, 0.018, 0.008, rider, 0, 0.026, 0.004, 0, -0.45);
    const helmet = shade(new THREE.Mesh(new THREE.SphereGeometry(0.0055, 12, 10), std(0xffffff, { roughness: 0.3 }))); helmet.position.set(0, 0.038, -0.002); g.add(helmet);
    return { g, shapes: [[boxShape(0.012, 0.03, 0.08), [0, 0.004, 0]]], mass: 0.05, course: true, base: 0.0195, name: 'Toy bike' };
  },
};
export default MX;
