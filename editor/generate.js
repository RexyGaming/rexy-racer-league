// ============================================================
// Rexy Racer League course generator. Loaded by the level editor and runnable
// under Node, so a course can be built by hand in the editor or regenerated
// from its parameters in a script - the same numbers in, the same loop out.
// Depends on RacerCore for sampling the road.
// ============================================================
(function (root) {
'use strict';
const C = root.RacerCore, RULES = C.RULES;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const r1 = v => Math.round(v * 10) / 10;
const normDeg = d => { d = ((d % 360) + 360) % 360; if (d > 180) d -= 360; return r1(d); };

const DEFAULTS = { length: 20000, width: 300, curves: 4, angles: 50,
                   hairpins: 1, crossovers: 1, gates: 3, laps: 3, seed: 1 };

// ============================================================
// League course generator
// ------------------------------------------------------------
// A League course is a continuous loop, and a loop drawn by hand almost never
// closes without a kink, so this builds one that does.
//
// The shape is made in polar coordinates round a centre:
//   * a radius that undulates as you go round gives the sweeping curves,
//     diagonals and esses - how many is "curves", how hard is "angles";
//   * letting the radius go NEGATIVE over an arc sends the track in through the
//     middle and out the other side, which is exactly a crossover;
//   * a hairpin is cut in afterwards in real units, because how tight a hairpin
//     may be depends on the width of the road, not on the shape of the loop.
// A short straight is forced across the join. Five points in a line there means
// the spline's end tangents are the straight's own direction, so the loop closes
// with no kink at all - and the start/finish line gets somewhere sensible to sit.
//
// Nothing here is magic: it produces an ordinary curve road, start, finish and
// gates, all of which are then yours to drag about.
// ============================================================
const GEN = { length: 20000, width: 300, curves: 4, angles: 50, hairpins: 1, crossovers: 1, gates: 3, laps: 3, seed: 1 };
let GENREP = null;      // what the last generate actually managed

function rng(seed) {    // deterministic, so a seed always redraws the same course
  let x = ((seed | 0) * 2654435761) >>> 0 || 1;
  return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; };
}
const smoothstep = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
const vlen = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
function polyLen(pts) { let L = 0; for (let i = 1; i < pts.length; i++) L += vlen(pts[i - 1], pts[i]); return L; }

// The tightest turn anywhere on a road, as a radius in world units. Measured as
// arc length over the heading change across a sliding window, not as the
// circumradius of three sampled points: a spline through waypoints ripples
// slightly between them, and a three-point fit reads that ripple as a corner,
// while the net turn across a window does not. The window is a road's width or
// so, which is the scale at which "can this road get round it" is decided.
function minTurnRadius(pts, span) {
  span = span || 300;
  if (pts.length < 3) return Infinity;
  const seg = [], turn = [];
  let prev = null;
  for (let i = 1; i < pts.length; i++) {
    const dx = pts[i][0] - pts[i - 1][0], dy = pts[i][1] - pts[i - 1][1];
    const d = Math.hypot(dx, dy);
    if (d < 1e-6) continue;
    const a = Math.atan2(dy, dx);
    let t = 0;
    if (prev !== null) { t = a - prev; while (t > Math.PI) t -= Math.PI * 2; while (t < -Math.PI) t += Math.PI * 2; }
    prev = a;
    seg.push(d); turn.push(t);
  }
  let worst = Infinity, i0 = 0, len = 0, ang = 0;
  for (let i = 0; i < seg.length; i++) {
    len += seg[i]; ang += turn[i];
    while (len > span && i0 < i) {
      if (Math.abs(ang) > 1e-6) worst = Math.min(worst, len / Math.abs(ang));
      len -= seg[i0]; ang -= turn[i0]; i0++;
    }
  }
  return worst;
}

// One attempt at a loop, as control points for a curve road. `relax` eases the
// shape off (0 = exactly as asked, 1 = as gentle as this generator goes), and
// `scale` lets the caller correct the lap length after hairpins have stretched it.
// The shape of a generated hairpin, in fractions of the slot spacing (L) and of
// the road's width: how far out the approach points sit, how deep the U goes,
// and how wide its tip is. Widening the tip is what keeps a hairpin drivable.
const HP = { lead: 0.80, leadDepth: 0.34, tipHalfL: 0.42, tipHalfW: 1.25,
             tipDropD: 0.20, tipDropW: 0.55, depthW: 2.2, depthL: 2.2 };

function buildLoop(o, roadW, relax, scale) {
  const N = 60, TAU = Math.PI * 2, HALF = 2, EASE = 6;
  const rnd = rng(o.seed);
  // relax leans on the hairpin, which is what actually goes too tight, and only
  // trims the loop's own wander a little - easing it off entirely would answer a
  // request for corners with a circle
  const amp = clamp(o.angles, 0, 100) / 100 * 0.42 * (1 - relax * 0.25);
  const k1 = Math.max(1, Math.min(12, Math.round(o.curves))), k2 = k1 + 2;
  const ph1 = rnd() * TAU, ph2 = rnd() * TAU;
  const slotGap = i => Math.min((i + N) % N, (-i + N) % N);   // slots from the join

  // crossovers: evenly spaced arcs where the radius flips through the middle.
  // The dive is eased over several slots either side, because a radius that
  // changes sign in one step is a corner no road can get round.
  const nX = clamp(Math.round(o.crossovers), 0, 3);
  const xArcs = [];
  for (let c = 0; c < nX; c++)
    xArcs.push({ mid: Math.round(N * (0.5 + c) / Math.max(1, nX) + N * 0.12) % N, half: 3, ease: 5, c });
  const xWeight = i => {
    let w = 0, sh = 0, am = 0;
    for (const a of xArcs) {
      const d = Math.min((i - a.mid + N) % N, (a.mid - i + N) % N);
      if (d > a.half + a.ease) continue;
      const q = 1 - smoothstep((d - a.half) / a.ease);
      if (q > w) { w = q; sh = (a.c - (nX - 1) / 2) * 0.30; am = a.mid / N * TAU; }
    }
    return { w, sh, am };
  };
  const inArc = i => xWeight(i).w > 0.02;

  const pt = [];
  for (let i = 0; i < N; i++) {
    const th = i / N * TAU;
    let r = 1 + amp * Math.sin(k1 * th + ph1) + amp * 0.45 * Math.sin(k2 * th + ph2);
    const x = xWeight(i);
    // The dive: at full weight the radius ends up on the far side of the centre.
    // Going FURTHER past it is the gentler shape - stopping just short of the
    // middle leaves a cusp, while a deep crossing sweeps through.
    r *= 1 - x.w * (1.4 + relax * 0.5);
    // each crossover dives through a different part of the middle, so two of them
    // don't tangle into one knot
    const ox = -Math.sin(x.am) * x.sh * x.w, oy = Math.cos(x.am) * x.sh * x.w;
    pt.push([Math.cos(th) * r + ox, Math.sin(th) * r + oy]);
  }

  // scale to the asked-for lap length, measured on the real sampled road
  const span0 = polyLen(C.sampleCurve(pt.concat([pt[0]]), 30));
  const k = Math.max(1, o.length) * (scale || 1) / Math.max(1e-6, span0);
  for (const q of pt) { q[0] *= k; q[1] *= k; }

  // ---- the join straight ----
  // Five points dead in a line through slot 0 means the spline's mirrored end
  // tangents ARE the straight's direction, so the loop closes with no kink. The
  // points either side are drawn partway onto the same line and let go again, so
  // the track eases onto the straight instead of cornering onto it.
  {
    const before = pt[(N - 1) % N], after = pt[1];
    let tx = after[0] - before[0], ty = after[1] - before[1];
    const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
    const p0 = pt[0].slice();
    const off = [];                                   // signed distance along the loop
    let acc = 0;
    for (let j = 1; j <= EASE; j++) { acc += vlen(pt[(j - 1 + N) % N], pt[j % N]); off[j] = acc; }
    acc = 0;
    for (let j = 1; j <= EASE; j++) { acc += vlen(pt[(1 - j + N) % N], pt[(-j + N) % N]); off[-j] = -acc; }
    off[0] = 0;
    for (let j = -EASE; j <= EASE; j++) {
      const i = (j + N) % N;
      const w = Math.abs(j) <= HALF ? 1 : smoothstep((EASE - Math.abs(j)) / (EASE - HALF));
      const lx = p0[0] + tx * off[j], ly = p0[1] + ty * off[j];
      pt[i] = [pt[i][0] + (lx - pt[i][0]) * w, pt[i][1] + (ly - pt[i][1]) * w];
    }
  }

  // ---- hairpins ----
  // Cut in afterwards, in real units, because how tight a hairpin may be depends
  // on the width of the road and not on the shape of the loop. Seven slots: two
  // approaches that stay where they are, and a U between them deep enough that
  // the track really does double back.
  const nH = clamp(Math.round(o.hairpins), 0, 4);
  const used = [];
  for (let n = 0; n < nH; n++) {
    let j = -1;
    for (let tryN = 0; tryN < N; tryN++) {
      const cand = Math.round(N * (0.25 + n / Math.max(1, nH)) + tryN * 7) % N;
      if (slotGap(cand) <= EASE + 3) continue;                     // keep off the straight
      if (inArc(cand)) continue;                                   // and out of a crossover
      if (used.some(u => Math.min((cand - u + N) % N, (u - cand + N) % N) < 8)) continue;
      j = cand; break;
    }
    if (j < 0) continue;
    used.push(j);
    const A = pt[(j - 3 + N) % N], B = pt[(j + 3) % N];
    const M = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
    let ux = B[0] - A[0], uy = B[1] - A[1], ul = Math.hypot(ux, uy) || 1; ux /= ul; uy /= ul;
    let nx = -M[0], ny = -M[1], nl = Math.hypot(nx, ny) || 1; nx /= nl; ny /= nl;   // towards the middle
    const L = ul / 2;
    // deep enough to double back when asked for, a mere bend once relaxed
    const D = Math.max(roadW * HP.depthW, L * HP.depthL) * (1 - relax * 0.90);
    // the tip is always wide enough for this road to get round it
    const tipHalf = Math.max(L * HP.tipHalfL, roadW * HP.tipHalfW);
    const tipDrop = Math.max(D * HP.tipDropD, roadW * HP.tipDropW);
    const put = (dj, su, sn) => { pt[(j + dj + N) % N] = [M[0] + ux * su + nx * sn, M[1] + uy * su + ny * sn]; };
    put(-2, -L * HP.lead, D * HP.leadDepth);
    put(-1, -tipHalf,     D - tipDrop);
    put( 0,  0,           D);
    put( 1,  tipHalf,     D - tipDrop);
    put( 2,  L * HP.lead, D * HP.leadDepth);
  }

  const ctrl = pt.map(q => [r1(q[0]), r1(q[1])]).concat([[r1(pt[0][0]), r1(pt[0][1])]]);
  const sampled = C.sampleCurve(ctrl, 30);
  return { ctrl, sampled, lap: polyLen(sampled), minR: minTurnRadius(sampled, Math.max(250, roadW)),
           dir: Math.atan2(pt[1][1] - pt[0][1], pt[1][0] - pt[0][0]) * 180 / Math.PI };
}

// Can a player get round the end of this gate without leaving the road? That
// happens where the course runs alongside itself - beside a crossover, say -
// and it is the one thing that makes a gate skippable, so a gate that fails
// this gets moved along the lap until it doesn't.
function gateEndsBlocked(world, g) {
  const gi = C.gateInfo(g);
  const ex = (g[1][0] - g[0][0]) / gi.len, ey = (g[1][1] - g[0][1]) / gi.len;
  const run = (p, sx, sy) => { let d = 0; while (d < 700 && !world.probe(p[0] + sx * d, p[1] + sy * d).dead) d += 14; return d; };
  return Math.max(run(g[1], ex, ey), run(g[0], -ex, -ey)) <= RULES.markerR;
}

// Gates: the start/finish line on the join straight, the rest spread evenly by
// distance round the lap and laid square across the road. `world` is optional -
// given one, a gate that could be driven round is slid along until it can't.
function gatesRound(sampled, n, roadW, pad, world) {
  const total = polyLen(sampled);
  const cum = [0];
  for (let i = 1; i < sampled.length; i++) cum.push(cum[i - 1] + vlen(sampled[i - 1], sampled[i]));
  const at = (d) => {
    d = ((d % total) + total) % total;
    let lo = 1, hi = cum.length - 1;
    while (lo < hi) { const m = (lo + hi) >> 1; if (cum[m] < d) lo = m + 1; else hi = m; }
    const seg = cum[lo] - cum[lo - 1];
    const t = seg > 1e-9 ? (d - cum[lo - 1]) / seg : 0;
    const x = sampled[lo - 1][0] + (sampled[lo][0] - sampled[lo - 1][0]) * t;
    const y = sampled[lo - 1][1] + (sampled[lo][1] - sampled[lo - 1][1]) * t;
    const a = Math.atan2(sampled[lo][1] - sampled[lo - 1][1], sampled[lo][0] - sampled[lo - 1][0]);
    const half = roadW / 2 + (pad || 0);
    // wound so that driving along the course is the way through that counts
    return [[r1(x - Math.sin(a) * half), r1(y + Math.cos(a) * half)],
            [r1(x + Math.sin(a) * half), r1(y - Math.cos(a) * half)]];
  };
  const out = [];
  for (let i = 0; i < n; i++) {
    const want = total * i / n;
    let g = at(want);
    if (world && i > 0) {                       // the line stays put: it is the start
      for (let k = 1; k <= 20 && !gateEndsBlocked(world, g); k++) g = at(want + k * total * 0.012);
    }
    out.push(g);
  }
  return out;
}

// Build a course from a set of parameters. Returns the road, the gates, the
// start and what the shape actually came out as, ready to be put into a level.
function generate(opts) {
  const o = Object.assign({}, DEFAULTS, opts || {});
  const roadW = clamp(o.width, 100, 1000);
  // Build the course that was actually asked for, and only ease the shape off if
  // its corners come out tighter than this road can physically get round - the
  // inside of a bend folds over itself below half the road's width. Anything
  // above that is a hard corner, which is the point of asking for hairpins, so
  // the report says how tight it came out and leaves the judgement to you.
  const FOLD = roadW * 0.58;
  let best = null;
  for (let step = 0; step <= 12; step++) {
    const relax = step / 12;
    let L = buildLoop(o, roadW, relax, 1);
    // hairpins and crossovers stretch the lap, so measure and correct once
    L = buildLoop(o, roadW, relax, Math.max(0.4, Math.min(2.5, o.length / Math.max(1, L.lap))));
    L.relax = relax;
    if (!best || L.minR > best.minR) best = L;
    if (L.minR >= FOLD) { best = L; break; }
  }
  const L = best;
  const nGates = clamp(Math.round(o.gates), 1, 12);
  const pad = o.edgePad == null ? 50 : o.edgePad;
  // the collision world of the course we are about to lay down, so the gates can
  // be checked against it before anything is committed
  const world = C.buildWorld(C.normalise({ roads: [{ w: roadW, p: L.sampled }], edgePad: pad,
                                           start: L.ctrl[0], finish: L.ctrl[0] }));
  return {
    road: { kind: 'curve', w: roadW, ctrl: L.ctrl },
    sampled: L.sampled,
    gates: gatesRound(L.sampled, nGates, roadW, pad, world),
    start: [L.ctrl[0][0], L.ctrl[0][1]],
    finishYaw: normDeg(L.dir),
    laps: Math.max(1, Math.round(o.laps)),
    report: { lap: Math.round(L.lap), minR: Math.round(L.minR), relax: L.relax,
              gates: nGates, tight: L.minR < roadW * 0.58, roadW: roadW }
  };
}

root.RacerGen = { generate, buildLoop, gatesRound, minTurnRadius, polyLen, DEFAULTS, HP };
})(typeof window !== 'undefined' ? window : typeof self !== 'undefined' ? self : globalThis);
