// The brush: the basic mark everything else is made of.
//
//   CA.Ink.stroke(ctx, points, opts)
//
// `points` is a list of {x, y} (a rough path; it gets smoothed). The stroke
// has a width that swells and tapers, a slightly wobbly centre line, ragged
// edges, and optional "dry brush" streaks where the paper shows through.
// All randomness comes from `opts.seed`, so the same call draws the same mark
// every frame.
CA.Ink = CA.Ink || {};

(function () {
  // Smooth 1D value noise in [0, 1], built from `count` random control points.
  function noise1D(rng, count) {
    const vals = [];
    for (let i = 0; i <= count; i++) vals.push(rng.next());
    return function (t) {
      const x = Math.max(0, Math.min(1, t)) * count;
      const i = Math.min(Math.floor(x), count - 1);
      const f = x - i;
      const u = f * f * (3 - 2 * f);
      return vals[i] * (1 - u) + vals[i + 1] * u;
    };
  }

  // Catmull-Rom through the points, so a few control points give a curve.
  function smoothPath(pts, sub) {
    if (pts.length < 3) return pts.slice();
    const out = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[Math.max(i - 1, 0)], p1 = pts[i];
      const p2 = pts[i + 1], p3 = pts[Math.min(i + 2, pts.length - 1)];
      for (let s = 0; s < sub; s++) {
        const t = s / sub, t2 = t * t, t3 = t2 * t;
        out.push({
          x: 0.5 * (2 * p1.x + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
          y: 0.5 * (2 * p1.y + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
        });
      }
    }
    out.push(pts[pts.length - 1]);
    return out;
  }

  // Points at equal distance `step` along the path.
  function resample(pts, step) {
    const out = [pts[0]];
    let carry = 0;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i];
      const seg = Math.hypot(b.x - a.x, b.y - a.y);
      let d = step - carry;
      while (d <= seg) {
        const t = d / seg;
        out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
        d += step;
      }
      carry = seg - (d - step);
    }
    const last = pts[pts.length - 1];
    const end = out[out.length - 1];
    if (Math.hypot(last.x - end.x, last.y - end.y) > step * 0.3) out.push(last);
    return out;
  }

  const DEFAULTS = {
    width: 8,          // widest point, logical units
    color: null,       // default: palette ink
    alpha: 1,
    seed: 1,
    taperStart: 0.15,  // fraction of the length used to swell in
    taperEnd: 0.4,     // fraction used to thin out (brush lifting off)
    pressure: 0.25,    // how much the width varies along the stroke
    wobble: 0.12,      // sideways wander of the centre line, x width
    rough: 0.08,       // edge raggedness, x width
    dry: 0,            // 0..1: how much of the tail shows dry-brush streaks
    dryColor: null,    // colour of the streaks (default: paper)
    smooth: true,
  };

  CA.Ink.stroke = function (ctx, points, opts) {
    const o = Object.assign({}, DEFAULTS, opts);
    if (!points || points.length < 2) return;
    const rng = CA.Rng.create(o.seed);
    const path = resample(o.smooth ? smoothPath(points, 8) : points, Math.max(1.2, o.width * 0.25));
    const n = path.length;
    if (n < 2) return;

    const pressure = noise1D(rng, 5);
    const wander = noise1D(rng, 7);

    const left = [], right = [], centre = [], halfW = [], normals = [];
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      const a = path[Math.max(i - 1, 0)], b = path[Math.min(i + 1, n - 1)];
      let tx = b.x - a.x, ty = b.y - a.y;
      const len = Math.hypot(tx, ty) || 1;
      tx /= len; ty /= len;
      const nx = -ty, ny = tx;

      const s = o.taperStart > 0 ? Math.min(1, t / o.taperStart) : 1;
      const e = o.taperEnd > 0 ? Math.min(1, (1 - t) / o.taperEnd) : 1;
      const profile = Math.sqrt(s) * Math.pow(e, 0.8);
      const w = (o.width / 2) * profile * (1 + o.pressure * (pressure(t) * 2 - 1));

      const off = o.wobble * o.width * (wander(t) * 2 - 1);
      const cx = path[i].x + nx * off, cy = path[i].y + ny * off;
      const rl = (rng.next() - 0.5) * o.rough * o.width;
      const rr = (rng.next() - 0.5) * o.rough * o.width;

      left.push({ x: cx + nx * (w + rl), y: cy + ny * (w + rl) });
      right.push({ x: cx - nx * (w + rr), y: cy - ny * (w + rr) });
      centre.push({ x: cx, y: cy });
      halfW.push(w);
      normals.push({ x: nx, y: ny });
    }

    ctx.save();
    ctx.globalAlpha *= o.alpha;
    ctx.fillStyle = o.color || CA.Ink.PALETTE.ink;
    ctx.beginPath();
    ctx.moveTo(left[0].x, left[0].y);
    for (let i = 1; i < n; i++) ctx.lineTo(left[i].x, left[i].y);
    for (let i = n - 1; i >= 0; i--) ctx.lineTo(right[i].x, right[i].y);
    ctx.closePath();
    ctx.fill();

    // Dry brush: thin paper-coloured streaks along the tail, broken by noise,
    // like bristles running out of ink.
    if (o.dry > 0) {
      ctx.globalAlpha = 0.85;
      ctx.strokeStyle = o.dryColor || CA.Ink.PALETTE.paper;
      ctx.lineCap = "round";
      const bristles = Math.round(2 + o.width / 3);
      const startT = 1 - Math.min(1, o.dry) * 0.85;
      for (let b = 0; b < bristles; b++) {
        const u = rng.range(-0.75, 0.75);
        const gate = noise1D(rng, 9);
        ctx.lineWidth = Math.max(0.6, o.width * rng.range(0.04, 0.1));
        ctx.beginPath();
        let drawing = false;
        for (let i = 0; i < n; i++) {
          const t = i / (n - 1);
          // Streaks get more likely toward the end of the stroke.
          const on = t > startT && gate(t) > 0.62 - (t - startT) * 0.5;
          const px = centre[i].x + normals[i].x * u * halfW[i];
          const py = centre[i].y + normals[i].y * u * halfW[i];
          if (on && !drawing) { ctx.moveTo(px, py); drawing = true; }
          else if (on) ctx.lineTo(px, py);
          else drawing = false;
        }
        ctx.stroke();
      }
    }
    ctx.restore();
  };

  // A soft round blot of ink (for heads, dots, splashes).
  CA.Ink.blot = function (ctx, x, y, r, opts) {
    const o = Object.assign({ color: null, alpha: 1, seed: 1, rough: 0.12 }, opts);
    const rng = CA.Rng.create(o.seed);
    const steps = 18;
    const wob = noise1D(rng, 6);
    ctx.save();
    ctx.globalAlpha *= o.alpha;
    ctx.fillStyle = o.color || CA.Ink.PALETTE.ink;
    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const rr = r * (1 + o.rough * (wob(i / steps) * 2 - 1));
      const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };

  CA.Ink.noise1D = noise1D;
})();
