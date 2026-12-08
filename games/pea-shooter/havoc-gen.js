// =====================================================================
//  HAVOC GENERATOR (level editor, Havoc mode): lays random toy-track courses round the room, held up by piles of
//  books, cereal boxes, saucepans and chairs with boxes on, wherever the track crosses a gap.
//  Rob sets: metres of track, how many routes, the steepest climb, and the max span (the longest gap track
//  bridges on its own). The same max span decides, in the game, when shooting a support out with a frozen pea
//  brings a section of track down (havoc.js). Saved in the level as "havoc": {...}.
//
//  Every generated piece carries o.gen (its route number), so Generate again replaces only those: pieces placed by
//  hand stay. Everything it makes is ordinary editor pieces you can move, delete or add to.
//  "Show supports" colours the track: green rests on the room, blue on a support, yellow bridges a gap it can
//  hold, red is a gap too long (it would fall), pink balls are loose track ends.
// =====================================================================
import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { trackLine, analyse, DEFAULT_SPAN } from './havoc.js';

const DEG = Math.PI / 180, r3 = v => Math.round(v * 1000) / 1000;
const COLORS = [null, [0x2f7fe8, 0x1d5bb5], [0x3cb371, 0x24894f], [0x9b59b6, 0x6f3a86], [0xf5c518, 0xc79c0c], [0xe8412f, 0xa82a1c]];
export const DEFAULTS = { meters: 12, routes: 2, maxAngle: 25, maxSpan: DEFAULT_SPAN, seed: 1, chairs: true, tops: true };

function mulberry32(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// ---------------------------------------------------------------------------------------------- the generator
// env: { world, SURF, bounds, inCab, guns: [{x,y,z}], room } · P: the settings above
// Track is laid piece by piece round the room. A piece is only kept if it fits (nothing in the way, headroom for
// the bike, clear of other track) AND, wherever it leaves a gap longer than the spacing, a support fits under it.
export function generate(env, P) {
  const rnd = mulberry32((P.seed | 0) || 1), R = (a, b) => a + (b - a) * rnd(), pickOf = a => a[Math.floor(rnd() * a.length)];
  const B = env.bounds, cx = (B.x0 + B.x1) / 2, cz = (B.z0 + B.z1) / 2, half = Math.min(B.x1 - B.x0, B.z1 - B.z0) / 2;
  const maxA = Math.max(5, Math.min(45, P.maxAngle)) * DEG, kink = Math.min(12 * DEG, maxA), span = Math.max(0.1, P.maxSpan);
  const kitchen = env.room === 'kitchen', HELD = 0.012;
  const t0 = performance.now(), why = {}, no = k => { why[k] = (why[k] || 0) + 1; return false; };
  const spacing = () => span * R(0.55, 0.78);   // the gap between one support and the next (edge to edge): shoot one out and the gap is longer than the max span

  // ---- rays against everything solid in the room (furniture, walls, targets, pieces placed by hand)
  // The room doesn't move while it's generating, so every body goes in a grid once and each ray only tests the
  // bodies in the cells it passes over (much faster than cannon testing every body in the room for every ray).
  const RR = new CANNON.RaycastResult(), RAY = new CANNON.Ray(), BC = 0.25, bgrid = new Map(), seenBy = new Map(), always = [];
  for (const b of env.world.bodies) {
    if (!(b.collisionFilterGroup & 1)) continue;   // peas
    b.updateAABB();
    const l = b.aabb.lowerBound, u = b.aabb.upperBound;
    if (!isFinite(l.x + l.z + u.x + u.z)) { always.push(b); continue; }   // the floor plane goes on for ever
    const cl = (v, lo, hi) => Math.floor(Math.max(lo - 1, Math.min(hi + 1, v)) / BC);
    for (let i = cl(l.x, B.x0, B.x1); i <= cl(u.x, B.x0, B.x1); i++) for (let j = cl(l.z, B.z0, B.z1); j <= cl(u.z, B.z0, B.z1); j++) {
      const k = i + ',' + j; if (!bgrid.has(k)) bgrid.set(k, []); bgrid.get(k).push(b);
    }
  }
  let rayBody = null, rays = 0;
  const list = [];
  const ray = (x0, y0, z0, x1, y1, z1) => {
    rays++; list.length = 0; list.push(...always);
    for (let i = Math.floor(Math.min(x0, x1) / BC); i <= Math.floor(Math.max(x0, x1) / BC); i++) for (let j = Math.floor(Math.min(z0, z1) / BC); j <= Math.floor(Math.max(z0, z1) / BC); j++)
      for (const b of bgrid.get(i + ',' + j) || []) if (seenBy.get(b) !== rays) { seenBy.set(b, rays); list.push(b); }
    RAY.from.set(x0, y0, z0); RAY.to.set(x1, y1, z1);
    RAY.mode = CANNON.Ray.CLOSEST; RAY.result = RR; RAY.skipBackfaces = true; RAY.collisionFilterMask = 1; RAY.collisionFilterGroup = -1;
    RAY.checkCollisionResponse = true; RAY.callback = () => {}; RAY.hasHit = false; RR.reset(); RAY.updateDirection();
    if (list.length) RAY.intersectBodies(list);
    rayBody = RAY.hasHit ? RR.body : null;
    return RAY.hasHit ? RR.hitPointWorld.y : null;
  };

  // ---- everything laid so far, for keeping routes apart (and letting them cross over and under)
  const CELL = 0.1, grid = new Map(), key = (x, z) => Math.floor(x / CELL) + ',' + Math.floor(z / CELL);
  const addPts = pts => { for (const p of pts) { const k = key(p.x, p.z); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(p); } };
  const delPts = pts => { for (const p of pts) { const a = grid.get(key(p.x, p.z)); const i = a ? a.indexOf(p) : -1; if (i >= 0) a.splice(i, 1); } };
  const near = (x, z, r, f) => {
    const n = Math.ceil(r / CELL);
    for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) for (const p of grid.get(Math.floor(x / CELL) + i + ',' + (Math.floor(z / CELL) + j)) || []) if (f(p)) return true;
    return false;
  };
  const supports = [];   // {x, z, r, y0, y1}

  // ---- is there room for track here? (the bike needs ~9 cm of headroom)
  function probe(p) {
    const m = 0.08;
    if (p.x < B.x0 + m || p.x > B.x1 - m || p.z < B.z0 + m || p.z > B.z1 - m || p.y < -0.001 || p.y > 1.9) return no('bounds');
    if (env.inCab?.({ x: p.x, y: p.y + 0.03, z: p.z })) return no('cab');
    for (const g of env.guns) if (Math.hypot(p.x - g.x, p.z - g.z) < 0.42 && p.y > g.y - 0.6 && p.y < g.y + 0.5) return no('gun');
    const rx = -p.fz * 0.028, rz = p.fx * 0.028;
    for (const s of [0, -1, 1]) { const h = ray(p.x + rx * s, p.y + 0.09, p.z + rz * s, p.x + rx * s, p.y - 3, p.z + rz * s); if (h != null && h > p.y + 0.004) return no('solid'); }
    if (ray(p.x, p.y + 0.003, p.z, p.x, p.y + 0.09, p.z) != null) return no('above');   // under a table or a shelf
    const g = ray(p.x, p.y + 0.004, p.z, p.x, -1, p.z); p.gt = g == null ? 0 : Math.max(0, g); p.gap = p.y - p.gt;
    if (rayBody?.item && p.gap <= HELD) p.gap = 1;   // over a toy or a target: that doesn't hold track up (it gets knocked away)
    for (const S of supports) if (Math.hypot(p.x - S.x, p.z - S.z) < S.r + 0.035 && p.y > S.y0 - 0.01 && p.y < S.y1 - 0.005) return no('support');
    return true;
  }
  const between = (a, b) => {   // nothing in the way from one point to the next
    for (const h of [0.02, 0.06]) { if (ray(a.x, a.y + h, a.z, b.x, b.y + h, b.z) != null || ray(b.x, b.y + h, b.z, a.x, a.y + h, a.z) != null) return no('between'); }
    return true;
  };

  // ---- the pieces: def + its middle line in the room
  const worldLine = d => {
    const L = trackLine(d.t, d.o), c = Math.cos(d.rot), s = Math.sin(d.rot);
    const pts = L.pts.map(([lx, ly, lz]) => ({ x: d.x + lx * c + lz * s, y: d.y + ly, z: d.z - lx * s + lz * c }));
    for (let i = 0; i < pts.length; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1; pts[i].fx = (b.x - a.x) / l; pts[i].fz = (b.z - a.z) / l; }
    return pts;
  };
  function makePiece(st, c, k) {
    const fx = -Math.sin(st.th), fz = -Math.cos(st.th), col = COLORS[k % COLORS.length], o = col ? { color: col[0], rail: col[1] } : {};
    let d;
    if (c.kind === 'line') {
      const h = r3(c.len * Math.tan(c.slope));
      d = h ? { t: 'mx-track-up', o: { ...o, len: c.len, h, stand: false } } : { t: 'mx-track', o: { ...o, len: c.len } };
      Object.assign(d, { x: r3(st.x + fx * c.len / 2), z: r3(st.z + fz * c.len / 2), y: r3(st.y), rot: +st.th.toFixed(4) });
    } else d = { t: 'mx-track-curve', o: { ...o, deg: c.deg, r: c.r, side: c.side }, x: r3(st.x), z: r3(st.z), y: r3(st.y), rot: +st.th.toFixed(4) };
    d.o.gen = k;
    const pts = worldLine(d), e = pts[pts.length - 1];
    return { def: d, pts, len: c.kind === 'line' ? c.len : c.r * c.deg * DEG, curve: c.kind !== 'line',
      end: { x: e.x, y: e.y, z: e.z, th: Math.atan2(-e.fx, -e.fz), slope: c.kind === 'line' ? c.slope : 0 } };
  }

  // ---- a support under the track: a pile (books, cereal boxes, pans) or a chair with boxes on
  const KINDS = [
    // hw, hl: half its footprint across and along the track; held: half the length of track its top holds up
    { t: 'stack', mix: () => kitchen ? pickOf(['mix', 'pans', 'mix']) : 'cereal', hw: kitchen ? 0.19 : 0.11, hl: kitchen ? 0.19 : 0.15, held: kitchen ? 0.11 : 0.14, lo: 0, hi: 0.5 },
    { t: 'stack', mix: () => 'books', hw: 0.095, hl: 0.125, held: 0.11, lo: 0, hi: 0.5 },
    { t: 'chair', hw: 0.22, hl: 0.22, held: 0.13, lo: 0.47, hi: 1.8 },
    { t: 'stack', mix: () => kitchen ? 'cereal' : 'books', hw: 0.11, hl: 0.15, held: 0.11, lo: 0.5, hi: 1.3 },   // a tall tower, if no chair fits
  ];
  function trySupport(pts, i, k) {   // pts: this route's samples in order; find room for a support at or just before pts[i]
    for (const back of [0, 2, 4, 6]) {
      const p = pts[i - back]; if (!p) break;
      if (p.gap <= HELD) continue;
      const th = Math.atan2(-p.fx, -p.fz), c = Math.cos(th), s = Math.sin(th);
      for (const K of KINDS) {
        if (K.t === 'chair' && !P.chairs) continue;
        const over = pts.filter(q => Math.abs(q.s - p.s) <= K.hl), low = over.reduce((a, q) => q.y < a.y ? q : a, over[0]), top = low.y;
        // quick checks first (no rays): other supports, other track, the guns
        const r = Math.max(K.hw, K.hl) * 0.95, est = p.gt, ceil = K.t === 'chair' ? Math.max(top + 0.1, est + 0.95) : top + 0.1;
        if (top - est < K.lo - 0.03 || top - est > K.hi + 0.03) continue;
        if (supports.some(S => Math.hypot(S.x - p.x, S.z - p.z) < S.r + r && S.y0 < top && est < S.y1)) { no('s-sup'); continue; }
        const mine = q => q.k === k && Math.abs(q.s - p.s) < K.hl + 0.08;
        const clash = q => !mine(q) && Math.hypot(q.x - p.x, q.z - p.z) < r + 0.03 && q.y > est - 0.04 && q.y < ceil;
        if (near(p.x, p.z, r + 0.05, clash) || pts.some(clash)) { no('s-track'); continue; }
        if (env.guns.some(g => Math.hypot(p.x - g.x, p.z - g.z) < r + 0.35)) { no('s-gun'); continue; }
        // the ground under its footprint (a chair: under its legs): flat enough, and not on a toy or another piece
        let lo = 9, hi = -9, ok = true;
        const under = K.t === 'chair' ? [[-1, -1], [-1, 1], [1, -1], [1, 1], [0, 0]] : [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 0], [0, 1], [1, -1], [1, 0], [1, 1]];
        for (const [a, b] of under) {
          const x = p.x + a * K.hw * c + b * K.hl * s, z = p.z - a * K.hw * s + b * K.hl * c;
          if (x < B.x0 + 0.02 || x > B.x1 - 0.02 || z < B.z0 + 0.02 || z > B.z1 - 0.02) { ok = no('s-wall'); break; }
          const g = ray(x, top - 0.003, z, x, -1, z), gy = g == null ? 0 : g;
          if (rayBody?.item) { ok = no('s-item'); break; }
          lo = Math.min(lo, gy); hi = Math.max(hi, gy);
        }
        if (!ok) continue;
        const base = hi, h = top - base;
        if (h <= HELD) break;
        if (hi - lo > (K.t === 'chair' ? 0.03 : 0.025)) { no('s-flat'); continue; }
        if (h < K.lo || h > K.hi) continue;
        // nothing inside it
        const mid = base + h / 2, dx = K.hw * c, dz = K.hw * s, ex = K.hl * s, ez = K.hl * c;
        if (ray(p.x - dx - ex, mid, p.z + dz - ez, p.x + dx + ex, mid, p.z - dz + ez) != null
          || (K.t !== 'chair' && ray(p.x + dx - ex, base + 0.03, p.z - dz - ez, p.x - dx + ex, base + 0.03, p.z + dz + ez) != null)) { no('s-inside'); continue; }
        // (h - 3 mm: the game lifts every item 2 mm off what it stands on, so its top lands just under the track)
        const def = K.t === 'chair'
          ? { t: 'mx-chair', x: r3(p.x), z: r3(p.z), y: r3(base), rot: +(th + (rnd() < 0.5 ? Math.PI : 0)).toFixed(4), o: { h: r3(h - 0.003), pick: Math.floor(rnd() * 8), gen: k } }
          : { t: 'mx-stack', x: r3(p.x), z: r3(p.z), y: r3(base), rot: +th.toFixed(4), o: { h: r3(h - 0.003), mix: K.mix(), pick: Math.floor(rnd() * 8), gen: k } };
        // where it stops holding the track up: its far end, or sooner on a climb (track more than ~9 cm above its flat top isn't held)
        const q0 = pts[Math.max(0, i - back - 5)], rise = p.s > q0.s ? (p.y - q0.y) / (p.s - q0.s) : 0;
        const sEnd = rise > 0.01 ? Math.min(p.s + K.held, low.s + 0.09 / rise) : p.s + K.held;
        return { def, rec: { x: p.x, z: p.z, r, y0: base, y1: top }, s: sEnd };
      }
    }
    return null;
  }

  // ---- try a piece: does it fit, and can it be held up? (supports it needs are kept in pc.sups)
  function tryPiece(st, c, k, route) {
    const pc = makePiece(st, c, k), recent = route.pts.slice(-40), sups = [];
    let free = st.free, S = st.S, acc = st.s, ok = true;
    for (let i = 1; i < pc.pts.length && ok; i++) {
      const p = pc.pts[i], q = pc.pts[i - 1];
      if (!probe(p)) { ok = false; break; }
      if (near(p.x, p.z, 0.08, o => (o.k !== k || o.s < st.s - 0.3) && Math.hypot(p.x - o.x, p.z - o.z) < 0.075 && Math.abs(p.y - o.y) < 0.11)) { ok = no('overlap'); break; }
      if (!between(q, p)) { ok = false; break; }
      const d = Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z); acc += d; p.k = k; p.s = acc;
      if (p.gap <= HELD) { free = 0; continue; }
      free += d;
      if (free > S) {   // too long a gap: it needs holding up here
        const sup = trySupport(recent.concat(pc.pts.slice(1, i + 1)), recent.length + i - 1, k);
        if (!sup) { ok = no('nosupport'); break; }
        sups.push(sup); supports.push(sup.rec);
        free = acc - sup.s; S = spacing();   // negative until the track is past the support's far edge
      }
    }
    for (const s of sups) supports.splice(supports.indexOf(s.rec), 1);
    if (!ok) return null;
    pc.sups = sups; pc.placed = pc.pts.slice(1);
    Object.assign(pc.end, { free, S, s: acc });
    return pc;
  }
  const commit = (route, pc) => { addPts(pc.placed); for (const s of pc.sups) supports.push(s.rec); route.pts.push(...pc.placed); route.pieces.push(pc); };
  const uncommit = route => {
    const pc = route.pieces.pop(); delPts(pc.placed); route.pts.length -= pc.placed.length;
    for (const s of pc.sups) supports.splice(supports.indexOf(s.rec), 1);
  };
  const candidates = st => {
    const out = [];
    for (const len of [0.15, 0.25, 0.35]) {
      const sl = new Set([0, st.slope, st.slope - kink, st.slope + kink, st.slope - kink / 2, st.slope + kink / 2].map(a => Math.max(-maxA, Math.min(maxA, a))));
      for (const slope of sl) if (Math.abs(slope - st.slope) <= kink + 1e-6) out.push({ kind: 'line', len, slope });
    }
    if (Math.abs(st.slope) <= kink + 1e-6) for (const deg of [30, 45, 60, 90]) for (const side of [1, -1]) for (const r of [0.2, 0.3]) out.push({ kind: 'curve', deg, side, r });
    return out;
  };

  // ---- where the course heads: tops of furniture (or the floor, or just up in the air on supports)
  const tops = !P.tops ? [] : env.SURF.filter(s => {
    const w = s.x1 - s.x0, d = s.z1 - s.z0, x = (s.x0 + s.x1) / 2, z = (s.z0 + s.z1) / 2;
    if (w * d < 0.08 || Math.min(w, d) < 0.18 || s.y < 0.05 || s.y > 1.75) return false;
    if (env.inCab?.({ x, y: s.y + 0.03, z })) return false;
    return ray(x, s.y + 0.003, z, x, s.y + 0.15, z) == null;   // room on top for the bike
  });
  const angleOf = (x, z) => Math.atan2(z - cz, x - cx);
  function newLeg(st, dir) {
    const here = angleOf(st.x, st.z);
    const ahead = tops.map(s => { let a = (angleOf((s.x0 + s.x1) / 2, (s.z0 + s.z1) / 2) - here) * dir; a = ((a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI); return { s, a }; })
      .filter(o => o.a > 0.25 && o.a < 2.4 && Math.abs(o.s.y - st.y) < 1.2);
    if (ahead.length && rnd() < 0.65) { const o = pickOf(ahead); return { rect: o.s, y: o.s.y, stay: R(0.4, 1.2), dist: 0 }; }
    return { rect: null, y: rnd() < 0.4 ? 0 : R(0.12, 0.55), stay: 0, dist: 0 };
  }
  const rectDist = (r, x, z) => Math.hypot(Math.max(r.x0 + 0.06 - x, 0, x - r.x1 + 0.06), Math.max(r.z0 + 0.06 - z, 0, z - r.z1 + 0.06));
  function score(st, pc, leg, dir) {
    const e = pc.end, len = pc.len, dx = e.x - st.x, dz = e.z - st.z;
    let rx = st.x - cx, rz = st.z - cz; const rl = Math.hypot(rx, rz) || 1; rx /= rl; rz /= rl;
    let sc = ((dx * -rz + dz * rx) * dir) / len;                                       // going round the room
    if (leg.rect) sc += 1.6 * (rectDist(leg.rect, st.x, st.z) - rectDist(leg.rect, e.x, e.z)) / len;
    sc += 1.4 * (Math.abs(st.y - leg.y) - Math.abs(e.y - leg.y)) / len;
    const wall = Math.min(e.x - B.x0, B.x1 - e.x, e.z - B.z0, B.z1 - e.z); if (wall < 0.25) sc -= (0.25 - wall) * 5;
    if (Math.hypot(e.x - cx, e.z - cz) < half * 0.25) sc -= 0.4;
    return sc + R(0, 0.9) - (pc.curve ? 0.08 : 0);
  }

  // ---- one route: a start gate, track piece after piece, a finish arch
  const starts = [];
  function growRoute(k) {
    const want = Math.max(1, P.meters / Math.max(1, P.routes)), rayEnd = rays + 6e5, tEnd = performance.now() + 5000, dir = rnd() < 0.5 ? 1 : -1;
    const route = { k, pts: [], pieces: [] };
    let st = null;
    const spots = [{ x0: B.x0, x1: B.x1, z0: B.z0, z1: B.z1, y: 0 }, ...tops];
    for (let tries = 0; tries < 150 && !st; tries++) {
      const sp = pickOf(spots), x = R(sp.x0 + 0.15, sp.x1 - 0.15), z = R(sp.z0 + 0.15, sp.z1 - 0.15);
      if (!(x > sp.x0 && x < sp.x1 && z > sp.z0 && z < sp.z1) || starts.some(q => Math.hypot(q.x - x, q.z - z) < 1)) continue;
      const a = angleOf(x, z), th = Math.atan2(Math.sin(a) * dir, -Math.cos(a) * dir) + R(-0.3, 0.3);   // heading round the room
      const p0 = { x, y: sp.y, z, fx: -Math.sin(th), fz: -Math.cos(th), k, s: 0 };
      if (!probe(p0) || p0.gap > HELD) continue;
      const s0 = { x, y: sp.y, z, th, slope: 0, free: 0, S: spacing(), s: 0 };
      route.pts = [p0];
      if (tryPiece(s0, { kind: 'line', len: 0.25, slope: 0 }, k, route)) st = s0;
    }
    if (!st) return null;
    starts.push(st); addPts(route.pts);
    let leg = newLeg(st, dir), pops = 0, guard = 0;
    const stateAt = () => route.pieces.length ? route.pieces[route.pieces.length - 1].end : st;
    let cur = st;
    while (cur.s < want && guard++ < 1500 && performance.now() < tEnd && rays < rayEnd) {
      const cs = candidates(cur).map(c => ({ c, pc: makePiece(cur, c, k) })).map(o => ({ ...o, sc: score(cur, o.pc, leg, dir) })).sort((a, b) => b.sc - a.sc);
      let got = null;
      for (const { c } of cs.slice(0, 14)) {
        const pc = tryPiece(cur, c, k, route); if (!pc) continue;
        // and somewhere to go after it
        commit(route, pc);
        const nx = [{ kind: 'line', len: 0.15, slope: pc.end.slope }, { kind: 'curve', deg: 90, side: 1, r: 0.2 }, { kind: 'curve', deg: 90, side: -1, r: 0.2 }];
        if (Math.abs(pc.end.slope) > kink) nx.splice(1);
        const ok = nx.some(n => tryPiece(pc.end, n, k, route));
        uncommit(route);
        if (ok) { got = pc; break; }
      }
      if (!got) {   // stuck: back up a bit and try something else
        if (!route.pieces.length || ++pops > 60) break;
        for (let n = Math.min(route.pieces.length, 1 + Math.floor(rnd() * 3)); n > 0; n--) uncommit(route);
        cur = stateAt(); continue;
      }
      commit(route, got); cur = got.end;
      leg.dist += got.len;
      if (leg.rect) {
        const inside = rectDist(leg.rect, cur.x, cur.z) < 0.001 && Math.abs(cur.y - leg.y) < 0.02;
        if (inside && leg.reached == null) leg.reached = cur.s;
        if ((leg.reached != null && cur.s - leg.reached > leg.stay) || leg.dist > 4) leg = newLeg(cur, dir);
      } else if ((Math.abs(cur.y - leg.y) < 0.02 && leg.dist > 1.2) || leg.dist > 3) leg = newLeg(cur, dir);
    }
    // level out at the end, so the finish arch sits on flat track
    for (let n = 0; n < 4 && Math.abs(cur.slope) > 1e-6; n++) {
      const slope = Math.abs(cur.slope) <= kink ? 0 : cur.slope - Math.sign(cur.slope) * kink;
      const pc = tryPiece(cur, { kind: 'line', len: 0.15, slope }, k, route); if (!pc) break;
      commit(route, pc); cur = pc.end;
    }
    // the route must end on flat track (for the finish arch) that's held up (nothing holds it from the far side):
    // back up until it does
    while (route.pieces.length) {
      const last = route.pieces[route.pieces.length - 1];
      if (Math.abs(last.end.slope) > 1e-6) { uncommit(route); continue; }
      if (route.pts[route.pts.length - 1].gap <= HELD) break;
      const sup = trySupport(route.pts, route.pts.length - 1, k);
      if (sup) { last.sups.push(sup); supports.push(sup.rec); break; }
      uncommit(route);
    }
    cur = stateAt();
    if (!route.pieces.length) { delPts(route.pts); starts.pop(); return null; }
    route.length = cur.s;
    return route;
  }

  function discard(route) {
    while (route.pieces.length) uncommit(route);
    delPts(route.pts); const i = starts.findIndex(q => q.x === route.pts[0]?.x && q.z === route.pts[0]?.z); if (i >= 0) starts.splice(i, 1);
  }
  const defs = [], report = { routes: [], supports: 0, ms: 0 };
  for (let k = 0; k < Math.max(1, Math.min(6, P.routes | 0)); k++) {
    // a route that gets stuck early is thrown away and tried again from somewhere else (best of 3)
    let route = null;
    for (let tries = 0; tries < 3 && (tries === 0 || performance.now() - t0 < 12000); tries++) {
      const r = growRoute(k);
      if (!r) continue;
      if (!route || r.length > route.length) { if (route) discard(route); route = r; } else discard(r);
      if (route.length > 0.8 * P.meters / Math.max(1, P.routes)) break;
    }
    if (!route) { report.routes.push(0); continue; }
    const p0 = route.pts[0], th0 = Math.atan2(-p0.fx, -p0.fz), e = route.pieces[route.pieces.length - 1].end;
    const col = COLORS[k % COLORS.length];
    defs.push({ t: 'mx-gate', x: r3(p0.x - Math.sin(th0) * 0.03), z: r3(p0.z - Math.cos(th0) * 0.03), y: r3(p0.y + 0.002), rot: +th0.toFixed(4), o: { gen: k, ...(col ? { color: col[0] } : {}) } });
    defs.push(...route.pieces.map(p => p.def));
    if (Math.abs(e.slope) < 1e-6) defs.push({ t: 'mx-finish', x: r3(e.x + Math.sin(e.th) * 0.03), z: r3(e.z + Math.cos(e.th) * 0.03), y: r3(e.y + 0.002), rot: +e.th.toFixed(4), o: { gen: k } });
    for (const pc of route.pieces) for (const s of pc.sups) { defs.push(s.def); report.supports++; }
    report.routes.push(+route.length.toFixed(1));
  }
  report.ms = Math.round(performance.now() - t0); report.why = why; report.rays = rays;
  window.__havocReport = report;   // for checking from the console
  return { defs, report };
}

// ---------------------------------------------------------------------------------------------- the editor panel
// api: { E, L, box, spawnDef, placeBody, removeItem, tagPickables, select, changed, say, onChange }
export default function mountHavoc(api) {
  const { E, L, box } = api;
  // the settings only go into the level once they're used
  const seed0 = Math.floor(Math.random() * 99999) + 1, H = () => ({ ...DEFAULTS, seed: seed0, ...(L.havoc || {}) }), keep = () => (L.havoc = H());
  const css = document.createElement('style');
  css.textContent = `#ed .hgen{margin:0 0 8px;padding:6px 8px;border-radius:8px;background:#fff0dc;font-size:12px}
  #ed .hgen summary{cursor:pointer;font-weight:600;font-size:13px}
  #ed .hgen .row label{width:84px} #ed .hgen .row input[type=number]{width:60px;flex:1}
  #ed .hgen button{padding:5px 8px;font-size:12px} #ed .hgen .btns{gap:4px;margin:6px 0 2px}
  #ed .hgen .rep{font-size:11.5px;line-height:1.4;opacity:.85;margin-top:4px}
  #ed .hgen .key span{display:inline-block;width:9px;height:9px;border-radius:50%;margin:0 2px 0 6px}`;
  document.head.appendChild(css);
  box.className = 'hgen';
  const n = (lab, k, step, tip) => `<div class="row" title="${tip}"><label>${lab}</label><input type="number" step="${step}" data-h="${k}"></div>`;
  box.innerHTML = `<details open><summary>🎲 Havoc generator</summary>
    ${n('Track (m)', 'meters', 1, 'Total metres of toy track, shared between the routes')}
    ${n('Routes', 'routes', 1, 'How many separate courses (start gate to finish arch), each its own colour')}
    ${n('Max climb (°)', 'maxAngle', 1, 'Steepest the track may climb or drop')}
    ${n('Max span (m)', 'maxSpan', 0.05, 'Longest gap track bridges on its own. Shoot a support out with a frozen pea and leave a longer gap: that bit of track collapses')}
    <div class="row" title="Same number = same course"><label style="width:40px">Seed</label><input type="number" step="1" data-h="seed"><button data-g="dice" title="New seed">🎲</button></div>
    <div class="row"><label>Chairs + boxes</label><input type="checkbox" data-h="chairs"></div>
    <div class="row" title="Route the track up onto worktops, tables, shelves, beds"><label>Furniture tops</label><input type="checkbox" data-h="tops"></div>
    <div class="btns"><button class="go" data-g="gen">Generate</button><button data-g="clear" class="bad">Clear</button><button data-g="show">👁 Supports</button></div>
    <div class="rep" id="hRep">Generate replaces only generated pieces: anything you placed yourself stays.</div></details>`;
  const fill = () => { const h = H(); box.querySelectorAll('[data-h]').forEach(i => { const v = h[i.dataset.h]; if (i.type === 'checkbox') i.checked = !!v; else i.value = v; }); };
  fill();
  box.addEventListener('change', e => {
    const k = e.target.dataset.h; if (!k) return;
    const h = keep(); h[k] = e.target.type === 'checkbox' ? e.target.checked : parseFloat(e.target.value);
    if (k === 'maxSpan') { h.maxSpan = Math.max(0.1, h.maxSpan || DEFAULT_SPAN); if (shown) draw(); }
    api.changed();
  });
  const rep = t => { box.querySelector('#hRep').innerHTML = t; };
  const genItems = () => E.items.filter(it => it.def.o?.gen != null);
  function clearGen() {
    for (const it of genItems()) E.removeItem(it);
    L.items = L.items.filter(d => d.o?.gen == null);
  }
  box.addEventListener('click', e => {
    const a = e.target.dataset.g; if (!a) return;
    if (a === 'dice') { keep().seed = Math.floor(Math.random() * 99999) + 1; fill(); api.changed(); return; }
    if (a === 'clear') { const n = genItems().length; clearGen(); genNote = ''; api.select(null); api.changed(); if (shown) draw(); rep(`Cleared ${n} generated pieces.`); return; }
    if (a === 'show') { shown = !shown; e.target.classList.toggle('go', shown); shown ? draw() : hide(); return; }
    if (a === 'gen') {
      rep('Generating…'); api.say('🎲 Laying track round the room…', 3000);
      setTimeout(() => {
        clearGen();
        const B = E.room.bounds || { x0: -3, x1: 3, z0: -3, z1: 3 };
        const G = L.guns || { one: E.gunSpots(false), two: E.gunSpots(true) };
        const guns = [...G.one, ...G.two].map(s => ({ x: s.x, z: s.z, y: s.y ?? L.gunY ?? E.CT }));
        const { defs, report } = generate({ world: E.world, SURF: E.SURF, bounds: B, inCab: E.inCab, guns, room: L.room || 'kitchen' }, keep());
        for (const d of defs) { L.items.push(d); const it = api.spawnDef(d); if (it) api.placeBody(it); else L.items.pop(); }
        api.tagPickables(); api.select(null); api.changed();
        const got = report.routes.filter(Boolean).length;
        genNote = (`${got} of ${report.routes.length} routes · ${report.routes.map(m => m + ' m').join(', ')} of track · ${report.supports} supports`
           + ` · ${(report.ms / 1000).toFixed(1)} s`) + '<br>';
        shown = true; box.querySelector('[data-g=show]').classList.add('go'); draw();
        api.say(got ? `🧸 ${got} route${got > 1 ? 's' : ''} laid. Undo (Ctrl+Z) to go back` : 'No room for track here: try fewer routes or another seed', 4000);
      }, 50);
    }
  });

  // ---- 👁 Supports: colour the track by what holds it up
  let shown = false, overlay = null, genNote = '';
  const hide = () => { if (overlay) { E.scene.remove(overlay); overlay.traverse(o => o.geometry?.dispose()); overlay = null; } };
  function draw() {
    hide();
    const A = analyse({ world: E.world, items: E.items }, H().maxSpan);
    const pos = [], col = [], C = { room: [0.2, 0.75, 0.2], sup: [0.2, 0.45, 1], ok: [1, 0.85, 0.1], bad: [1, 0.1, 0.1], self: [0.1, 0.7, 0.7] };
    let bad = 0, holds = 0;
    for (const c of A.chains) {
      const badAt = new Set(), okAt = new Set();
      for (const r of c.runs) for (let i = r.i0; i <= r.i1; i++) (r.bad ? badAt : okAt).add(i);
      bad += c.runs.filter(r => r.bad).length;
      c.samples.forEach((s, i) => {
        pos.push(s.x, s.y + 0.012, s.z);
        const k = s.sup === 'room' ? 'room' : s.sup === 'self' ? 'self' : s.sup ? 'sup' : badAt.has(i) ? 'bad' : 'ok';
        if (k === 'sup') holds++;
        col.push(...C[k]);
      });
    }
    overlay = new THREE.Group();
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    const pts = new THREE.Points(g, new THREE.PointsMaterial({ size: 5, sizeAttenuation: false, vertexColors: true }));
    pts.renderOrder = 8; overlay.add(pts);
    for (const e of A.loose) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.012, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff3fc8, depthTest: false }));
      m.position.set(e.x, e.y + 0.012, e.z); m.renderOrder = 9; overlay.add(m);
    }
    E.scene.add(overlay);
    const len = A.chains.reduce((t, c) => t + (c.samples.at(-1)?.s || 0), 0);
    rep(genNote + `<div class="key">👁 ${len.toFixed(1)} m of track in ${A.chains.length} run${A.chains.length === 1 ? '' : 's'}.<br>
      <span style="background:#3c3"></span>on the room <span style="background:#37f"></span>on a support <span style="background:#fd2"></span>bridging
      <span style="background:#f22"></span>gap too long <span style="background:#ff3fc8"></span>loose end</div>
      ${bad ? `<b>${bad} gap${bad > 1 ? 's' : ''} longer than ${H().maxSpan} m</b> (they'd fall at the start). ` : '✓ Every gap is short enough. '}
      ${A.loose.length ? `${A.loose.length} loose track end${A.loose.length > 1 ? 's' : ''}.` : ''}`);
  }
  let redrawT;
  api.onChange(() => { if (shown) { clearTimeout(redrawT); redrawT = setTimeout(draw, 250); } });
  return { draw, hide };
}
