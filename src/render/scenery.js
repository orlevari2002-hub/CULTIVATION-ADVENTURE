// Scenery pieces for painted backdrops: moon, cloud bands, cliffs, pines.
// All are slow-ish to draw, so use them inside cached layers.
CA.Ink = CA.Ink || {};

// A pale moon: lighter than the paper, with a soft ink halo around it.
CA.Ink.moon = function (ctx, x, y, r) {
  const halo = ctx.createRadialGradient(x, y, r * 0.9, x, y, r * 1.7);
  halo.addColorStop(0, CA.Ink.tone(0.6, 0.10));
  halo.addColorStop(1, CA.Ink.tone(0.6, 0));
  ctx.fillStyle = halo;
  ctx.beginPath(); ctx.arc(x, y, r * 1.7, 0, Math.PI * 2); ctx.fill();
  const disc = ctx.createRadialGradient(x - r * 0.2, y - r * 0.2, r * 0.1, x, y, r);
  disc.addColorStop(0, "rgba(255,252,243,0.95)");
  disc.addColorStop(1, "rgba(250,245,232,0.85)");
  ctx.fillStyle = disc;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
};

// A long horizontal band of cloud: many soft paper-white ellipses.
CA.Ink.cloudBand = function (ctx, x0, x1, y, thickness, seed, alpha) {
  const rng = CA.Rng.create(seed);
  const n = Math.max(4, Math.round((x1 - x0) / 70));
  for (let i = 0; i < n; i++) {
    const cx = x0 + (x1 - x0) * (i + rng.range(0, 1)) / n;
    const cy = y + rng.range(-thickness * 0.4, thickness * 0.4);
    const rx = rng.range(90, 180), ry = thickness * rng.range(0.5, 1);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
    g.addColorStop(0, "rgba(246,241,229," + (alpha || 0.85) + ")");
    g.addColorStop(1, "rgba(246,241,229,0)");
    ctx.fillStyle = g;
    ctx.fillRect(-rx, -rx, rx * 2, rx * 2);
    ctx.restore();
  }
};

// A dark rock mass. `outline` is the top edge (left to right); the shape is
// closed down to `bottom`. Dark along the edge, lighter lower down, with
// dry-brush cracks.
CA.Ink.cliff = function (ctx, outline, bottom, seed) {
  const rng = CA.Rng.create(seed);
  let minY = Infinity;
  for (const p of outline) minY = Math.min(minY, p.y);
  const g = ctx.createLinearGradient(0, minY, 0, bottom);
  g.addColorStop(0, CA.Ink.tone(0.08, 0.95));
  g.addColorStop(0.5, CA.Ink.tone(0.25, 0.85));
  g.addColorStop(1, CA.Ink.tone(0.4, 0.6));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(outline[0].x, bottom);
  for (const p of outline) ctx.lineTo(p.x, p.y);
  ctx.lineTo(outline[outline.length - 1].x, bottom);
  ctx.closePath();
  ctx.fill();
  // Cracks running down from the edge.
  for (let i = 0; i < 14; i++) {
    const p = outline[rng.int(0, outline.length - 1)];
    const len = rng.range(30, 110);
    CA.Ink.stroke(ctx, [
      { x: p.x, y: p.y + 6 },
      { x: p.x + rng.range(-10, 10), y: p.y + len * 0.5 },
      { x: p.x + rng.range(-20, 20), y: p.y + len },
    ], { width: rng.range(2, 5), color: CA.Ink.tone(0.02), alpha: 0.35, seed: rng.int(1, 1e9), taperStart: 0.05, taperEnd: 0.6 });
  }
  // The edge itself: one strong brush line.
  CA.Ink.stroke(ctx, outline, { width: 6, seed: rng.int(1, 1e9), taperStart: 0.05, taperEnd: 0.1, dry: 0.4, wobble: 0.05 });
};

// A wind-bent pine growing from (x, y). `lean` > 0 bends it to the right.
CA.Ink.pine = function (ctx, x, y, h, lean, seed) {
  const rng = CA.Rng.create(seed);
  const trunk = [
    { x, y },
    { x: x + lean * h * 0.15 - h * 0.05, y: y - h * 0.3 },
    { x: x + lean * h * 0.45 + h * 0.06, y: y - h * 0.62 },
    { x: x + lean * h * 0.8, y: y - h * 0.9 },
  ];
  CA.Ink.stroke(ctx, trunk, { width: h * 0.07, seed: rng.int(1, 1e9), taperStart: 0, taperEnd: 0.7, pressure: 0.3, dry: 0.5 });

  // Point on the trunk at t (0 = root, 1 = top), roughly.
  const at = (t) => {
    const i = Math.min(2, Math.floor(t * 3)), f = t * 3 - i;
    return { x: trunk[i].x + (trunk[i + 1].x - trunk[i].x) * f, y: trunk[i].y + (trunk[i + 1].y - trunk[i].y) * f };
  };

  const pads = [];
  [0.45, 0.62, 0.78, 0.95].forEach((t, k) => {
    const s = at(t);
    const side = k % 2 === 0 ? Math.sign(lean || 1) : -Math.sign(lean || 1) * 0.6;
    const len = h * rng.range(0.22, 0.42) * (1 - t * 0.3);
    const end = { x: s.x + side * len, y: s.y - rng.range(0, h * 0.06) };
    CA.Ink.stroke(ctx, [s, { x: (s.x + end.x) / 2, y: s.y + h * 0.02 }, end],
      { width: h * 0.022, seed: rng.int(1, 1e9), taperStart: 0, taperEnd: 0.8 });
    pads.push(end, { x: (s.x + end.x) / 2, y: (s.y + end.y) / 2 - h * 0.03 });
  });
  pads.push(trunk[3]);

  // Needle pads: flat, dark clouds of ink.
  for (const p of pads) {
    const w = h * rng.range(0.11, 0.17);
    for (let i = 0; i < 6; i++) {
      ctx.save();
      ctx.translate(p.x + rng.range(-w * 0.6, w * 0.6), p.y + rng.range(-w * 0.12, w * 0.12));
      ctx.scale(1, 0.38);
      CA.Ink.blot(ctx, 0, 0, w * rng.range(0.35, 0.6), { color: CA.Ink.tone(rng.range(0.05, 0.2)), alpha: 0.8, seed: rng.int(1, 1e9), rough: 0.3 });
      ctx.restore();
    }
  }
};

// A few birds far away: two quick curved flicks each.
CA.Ink.birds = function (ctx, x, y, count, seed) {
  const rng = CA.Rng.create(seed);
  for (let i = 0; i < count; i++) {
    const bx = x + rng.range(-70, 70), by = y + rng.range(-30, 30), s = rng.range(4, 7);
    const o = { width: 1.6, color: CA.Ink.tone(0.25), seed: rng.int(1, 1e9), taperStart: 0.1, taperEnd: 0.7 };
    CA.Ink.stroke(ctx, [{ x: bx - s, y: by - s * 0.3 }, { x: bx - s * 0.4, y: by - s * 0.5 }, { x: bx, y: by }], o);
    CA.Ink.stroke(ctx, [{ x: bx, y: by }, { x: bx + s * 0.4, y: by - s * 0.6 }, { x: bx + s, y: by - s * 0.4 }], o);
  }
};
