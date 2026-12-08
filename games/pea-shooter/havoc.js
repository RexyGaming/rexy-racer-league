// =====================================================================
//  HAVOC: WHAT HOLDS THE TOY TRACK UP, AND WHAT HAPPENS WHEN IT STOPS
//  Used by the game (moto-props.js: supports react to frozen peas) and by the editor (havoc-gen.js: the
//  generator and the "Show supports" check).
//
//  The rules (Rob, 2026-12-05):
//    - Toy track that's joined up can't be broken by peas: it's fixed in place.
//    - The things holding it up (piles of books, cereal boxes, saucepans, chairs with boxes on) can be shot
//      out with FROZEN peas. Normal peas just bounce off.
//    - Track can span a gap up to the level's "max span" (level.havoc.maxSpan, metres) on its own. When a
//      support goes and leaves a longer gap, that section of track collapses: it swings down, still joined to
//      the track either side of it.
//  Every track piece is checked along its middle line every 2 cm: is it resting on the room (a worktop, the
//  floor, a shelf), on a support, on its own stand, or on nothing?
// =====================================================================
import * as THREE from 'three';
import * as CANNON from 'cannon-es';

export const SUPPORT_TYPES = new Set(['mx-stack', 'mx-books', 'mx-cereal', 'mx-pan', 'mx-chair']);
export const DEFAULT_SPAN = 0.4;        // metres of track that hold themselves up, when the level doesn't say
const STEP_S = 0.02;                    // how often along the track it's checked
const TOUCH = 0.015;                    // resting on something if it's this close underneath
const WEDGE = 0.1;                      // ...or this close over a support (sloping track wedged on a pile)
const JOIN = 0.008;                     // two track ends this close are joined
const LIFT = 0.002;                     // the engine lifts every item 2 mm off what it sits on

// The middle line of a track piece in its own space, from its first end to its last: points [x, y, z] (y = the
// underside of the road), and which of them hold themselves up (stands, solid wedges). null if it isn't track.
export function trackLine(t, o = {}) {
  const pts = [], self = [];
  const straight = (len, y0, y1, selfAll) => {
    const n = Math.max(2, Math.ceil(len / STEP_S) + 1);
    for (let k = 0; k < n; k++) { const f = k / (n - 1); pts.push([0, y0 + (y1 - y0) * f, len / 2 - len * f]); self.push(!!selfAll); }
  };
  if (t === 'mx-track') straight(o.len ?? 0.2, 0, 0);
  else if (t === 'mx-track-up') {
    const len = o.len ?? 0.2, h = o.h ?? 0.05; straight(len, 0, h);
    if (o.stand !== false) { self[self.length - 1] = true; self[self.length - 2] = true; }   // the blue stand under the top end
  }
  else if (t === 'mx-track-high') {
    const len = o.len ?? 0.2, h = o.h ?? 0.05; straight(len, h, h);
    const n = self.length; self[0] = self[1] = self[n - 1] = self[n - 2] = true;          // a stand at each end
  }
  else if (t === 'mx-track-launch') straight(o.len ?? 0.1, 0, o.h ?? 0.025, true);       // a solid wedge
  else if (t === 'mx-track-curve') {
    const deg = Math.max(15, Math.min(180, o.deg ?? 45)), r = o.r ?? 0.15, side = o.side === -1 ? -1 : 1, A = deg * Math.PI / 180;
    const n = Math.max(3, Math.ceil(A * r / STEP_S) + 1);
    for (let k = 0; k < n; k++) { const a = A * k / (n - 1); pts.push([-side * r + side * Math.cos(a) * r, 0, -Math.sin(a) * r]); self.push(false); }
  }
  else return null;
  return { pts, self };
}

// a point in an item's own space (as the piece file draws it) → the room
const _v = new CANNON.Vec3();
function toWorld(it, p) {
  const b = it.body; _v.set(p[0], p[1] - LIFT - (it.base || 0), p[2]);
  const w = b.quaternion.vmult(_v); w.vadd(b.position, w); return w;
}

const isTrack = it => !!(it && it.ends && trackLine(it.def.t, it.def.o));
const isSupport = it => !!(it && SUPPORT_TYPES.has(it.def.t) && it.fixed && !it.out);

// What's under each bit of track. X needs: world, items. Returns the chains of joined track with every sample
// point (sup = 'room' | 'self' | the support item | null), the unheld runs, the joints and the loose ends.
export function analyse(X, maxSpan = DEFAULT_SPAN) {
  const pieces = X.items.filter(it => isTrack(it) && it.fixed && !it.collapsed);
  const info = new Map();
  for (const it of pieces) {
    const line = trackLine(it.def.t, it.def.o);
    info.set(it, { line, ends: it.ends.map(e => toWorld(it, e)), nb: it.ends.map(() => []) });
  }
  // joints: ends that meet
  const joints = [];
  for (let a = 0; a < pieces.length; a++) for (let b = a + 1; b < pieces.length; b++) {
    const A = info.get(pieces[a]), B = info.get(pieces[b]);
    A.ends.forEach((ea, i) => B.ends.forEach((eb, j) => {
      if (ea.distanceTo(eb) < JOIN) { A.nb[i].push([pieces[b], j]); B.nb[j].push([pieces[a], i]); joints.push({ a: pieces[a], ea: i, b: pieces[b], eb: j }); }
    }));
  }
  // what holds each sample up
  const ray = new CANNON.Vec3(), to = new CANNON.Vec3();
  function under(p) {
    ray.set(p.x, p.y + 0.001, p.z); to.set(p.x, p.y - 3, p.z);
    let best = null, bestY = -1e9;
    X.world.raycastAll(ray, to, { skipBackfaces: true, collisionFilterMask: 1 }, r => {
      const it = r.body.item, y = r.hitPointWorld.y;
      if (it && (isTrack(it) || !isSupport(it))) return;   // other track, targets, loose toys, knocked-out supports: not holding anything
      if (y > bestY) { bestY = y; best = it || 'room'; }
    });
    if (!best && p.y < TOUCH) return 'room';                 // the floor
    if (!best) return null;
    // a pile has a flat top, so sloping track only touches one edge of it: anywhere just over it counts as held
    return p.y - bestY <= (best === 'room' ? TOUCH : WEDGE) ? best : null;
  }
  // walk each chain of joined track from one end to the other
  const seen = new Set(), chains = [];
  const walk = (start, inEnd) => {
    const samples = []; let it = start, e = inEnd, closed = false, s = 0, last = null;
    while (it && !seen.has(it)) {
      seen.add(it);
      const I = info.get(it), fwd = e === 0 || it.ends.length === 1, pts = I.line.pts.map((p, k) => [p, I.line.self[k], k]);
      if (!fwd) pts.reverse();
      for (const [p, self, k] of pts) {
        const w = toWorld(it, p);
        if (last) { const d = w.distanceTo(last); if (d < 0.004) continue; s += d; }
        const sp = { x: w.x, y: w.y, z: w.z, s, piece: it, k };
        sp.sup = self ? 'self' : under(sp);
        samples.push(sp); last = w;
      }
      if (it.ends.length < 2) break;                         // a launcher: the end of the line
      const out = fwd ? 1 : 0;
      const next = I.nb[out]?.[0];
      if (!next) break;
      if (next[0] === start) { closed = true; break; }
      [it, e] = next;
    }
    return { samples, closed };
  };
  for (const it of pieces) {   // start from loose ends first, then whatever's left is a closed loop
    if (seen.has(it)) continue;
    const I = info.get(it), free = I.nb.findIndex(n => !n.length);
    if (free >= 0) chains.push(walk(it, free));
  }
  for (const it of pieces) if (!seen.has(it)) chains.push(walk(it, 0));
  // unheld runs: a run that ends in a loose end counts double (it's only held at one side)
  for (const c of chains) {
    const S = c.samples, n = S.length; c.runs = [];
    for (let i = 0; i < n; i++) {
      if (S[i].sup) continue;
      let j = i; while (j + 1 < n && !S[j + 1].sup) j++;
      const lf = i === 0 && !c.closed, rf = j === n - 1 && !c.closed;
      const a = i > 0 ? S[i - 1].s : S[0].s, b = j < n - 1 ? S[j + 1].s : S[n - 1].s;
      const len = lf && rf ? Infinity : (b - a) * (lf || rf ? 2 : 1);
      c.runs.push({ i0: i, i1: j, len, bad: len > maxSpan });
      i = j;
    }
  }
  const loose = [];
  for (const it of pieces) info.get(it).ends.forEach((e, i) => { if (!info.get(it).nb[i].length && it.def.t !== 'mx-track-launch') loose.push({ x: e.x, y: e.y, z: e.z, it }); });
  return { chains, joints, loose, pieces, info };
}

const spanOf = X => X.level?.havoc?.maxSpan ?? DEFAULT_SPAN;

// stop two bodies touching each other (a constraint with no force: cannon then skips contacts between them)
function noCollide(X, a, b) { const c = new CANNON.Constraint(a, b, { collideConnected: false }); c.update = () => {}; X.world.addConstraint(c); }

function makeLoose(it, mass) {
  const b = it.body;
  b.type = CANNON.Body.DYNAMIC; b.mass = mass; b.updateMassProperties(); b.allowSleep = true; b.wakeUp();
  it.fixed = false;
}

// A pea hit a support (moto-props.js calls this). Frozen peas knock it out; then any track left with too long a
// gap comes down.
export function hitSupport(X, it, p) {
  if (p.kind !== 'f' || it.out || !it.fixed) return;
  const span = spanOf(X), before = analyse(X, span);
  const held = new Set();
  for (const c of before.chains) for (const s of c.samples) if (s.sup === it) held.add(s.piece.body.id + ':' + s.k);
  // out it goes, the way the pea was going
  it.out = true;
  makeLoose(it, Math.min(it.mass || 1, 2));
  const v = p.body.velocity, sp = Math.hypot(v.x, v.z) || 1;
  it.body.velocity.set(v.x / sp * 2.2, 1.0, v.z / sp * 2.2);
  it.body.angularVelocity.set(v.z / sp * 6 + Math.random() - 0.5, Math.random() * 2 - 1, -v.x / sp * 6 + Math.random() - 0.5);   // topples away from the shot
  X.sfx?.crash?.(1);
  if (!held.size) return;
  // what's left holding up the track it was under?
  const after = analyse(X, span), fall = new Set();
  for (const c of after.chains) for (const r of c.runs) {
    if (!r.bad) continue;
    const run = c.samples.slice(r.i0, r.i1 + 1);
    if (!run.some(s => held.has(s.piece.body.id + ':' + s.k))) continue;   // a long gap that was already there
    // the pieces over the gap come down; a piece that still rests on something stays and becomes the hinge
    const restsOn = new Set(c.samples.filter(s => s.sup).map(s => s.piece));
    const over = new Set(run.map(s => s.piece));
    let n = 0; for (const pc of over) if (!restsOn.has(pc)) { fall.add(pc); n++; }
    if (!n) for (const pc of over) fall.add(pc);
  }
  if (fall.size) {
    for (const pc of fall) noCollide(X, it.body, pc.body);   // what's knocked out no longer holds that track up, wherever it lands
    collapse(X, fall, after, it.body.position);
  }
}

// The pieces in `fall` drop, still clipped to each other. A section held at both ends can't fall (it's taut), so it
// stays clipped on at the end furthest from the support that went, and swings down from there like a drawbridge.
function collapse(X, fall, A, from) {
  for (const it of fall) { it.collapsed = true; makeLoose(it, it.mass || 0.03); }
  const anchors = A.joints.filter(j => fall.has(j.a) !== fall.has(j.b));   // joints to track that stays put
  const far = j => { const e = toWorld(fall.has(j.a) ? j.b : j.a, (fall.has(j.a) ? j.b : j.a).ends[fall.has(j.a) ? j.eb : j.ea]); return Math.hypot(e.x - from.x, e.z - from.z); };
  const keep = anchors.length ? anchors.reduce((a, b) => far(b) > far(a) ? b : a) : null;
  for (const j of A.joints) {
    if (!fall.has(j.a) && !fall.has(j.b)) continue;
    if (anchors.includes(j) && j !== keep) {   // this end lets go and drops
      noCollide(X, j.a.body, j.b.body);   // so the end doesn't rest on the overlap where they were joined
      continue;
    }
    const pv = (it, e) => { const q = it.ends[e]; return new CANNON.Vec3(q[0], q[1] - LIFT - (it.base || 0), q[2]); };
    const c = new CANNON.PointToPointConstraint(j.a.body, pv(j.a, j.ea), j.b.body, pv(j.b, j.eb));
    c.collideConnected = false;
    X.world.addConstraint(c);
  }
  // a little drama
  const mid = new THREE.Vector3(); for (const it of fall) mid.add(it.body.position); mid.multiplyScalar(1 / fall.size);
  for (const it of fall) {
    const pos = new THREE.Vector3().copy(it.body.position);
    for (let k = 0; k < 3; k++) X.puff?.(pos, 0xd8c8a8, 0.02, 0.7, new THREE.Vector3(Math.random() - 0.5, 0.4, Math.random() - 0.5));
  }
  X.sfx?.crash?.(1.5);
  X.banner?.('💥 TRACK DOWN!');
  X.award?.(200 * fall.size, mid, `💥 +£${20 * fall.size}`);
}
