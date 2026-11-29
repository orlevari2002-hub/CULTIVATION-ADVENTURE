// A stylized silhouette figure: a cultivator in a robe, made of a few strong
// ink shapes. Drawn every frame (it moves), so keep it cheap.
//
//   CA.Ink.figure(ctx, x, y, { facing, time, moving, size, seed, hat, armUp })
//
// `hat` adds a wide straw hat (rogue cultivators). `armUp` (0..1) raises the
// arm forward, for casting.
//
// (x, y) is the point between the feet. `facing` is 1 (right) or -1 (left).
// `time` (seconds) drives the sway of the robe and sash.
CA.Ink = CA.Ink || {};

CA.Ink.figure = function (ctx, x, y, opts) {
  const o = Object.assign({ facing: 1, time: 0, moving: false, size: 1, seed: "hero", tone: 0, alpha: 1, shadow: true, hat: false, armUp: 0 }, opts);
  const s = o.size;
  const f = o.facing;
  const t = o.time;
  const ink = CA.Ink.tone(o.tone);

  // Walk cycle: a small bob and a robe sway.
  const step = o.moving ? Math.sin(t * 11) : 0;
  const bob = o.moving ? Math.abs(step) * 2.5 * s : Math.sin(t * 1.6) * 0.6 * s;
  const sway = (o.moving ? step * 4 : Math.sin(t * 1.3) * 1.2) * s;
  const lean = o.moving ? 3 * f * s : 0;

  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha *= o.alpha;

  // Ground shadow: a pale wash.
  if (o.shadow) {
  const sg = ctx.createRadialGradient(0, 0, 0, 0, 0, 30 * s);
  sg.addColorStop(0, CA.Ink.tone(0.3, 0.28));
  sg.addColorStop(1, CA.Ink.tone(0.3, 0));
  ctx.save();
  ctx.scale(1, 0.32);
  ctx.fillStyle = sg;
  ctx.fillRect(-30 * s, -30 * s, 60 * s, 60 * s);
  ctx.restore();
  }

  ctx.translate(0, -bob);

  // Sash: a long ribbon trailing behind, waving in the wind.
  const sash = [];
  for (let i = 0; i <= 4; i++) {
    const k = i / 4;
    sash.push({
      x: (-f * (4 + k * 34) - lean * k) * s,
      y: (-42 + k * 10 + Math.sin(t * 4 - k * 3) * 5 * k) * s,
    });
  }
  CA.Ink.stroke(ctx, sash, { width: 4.5 * s, color: CA.Ink.tone(0.35), seed: o.seed + "sash", taperStart: 0.05, taperEnd: 0.8, dry: 0.5 });

  // Robe: wide at the hem, narrow at the shoulders, leaning into the walk.
  ctx.fillStyle = ink;
  ctx.beginPath();
  ctx.moveTo((-9 + lean) * s, -58 * s);                       // left shoulder
  ctx.quadraticCurveTo(-16 * s, -30 * s, (-20 + sway) * s, -2 * s); // left side
  ctx.quadraticCurveTo(-6 * s, (2 + step) * s, (4 + sway) * s, 0);   // hem
  ctx.quadraticCurveTo(14 * s, (-2 - step) * s, (19 + sway) * s, -3 * s);
  ctx.quadraticCurveTo(15 * s, -32 * s, (9 + lean) * s, -58 * s);   // right side
  ctx.closePath();
  ctx.fill();

  // Fold lines: a couple of pale strokes so the robe isn't a flat blob.
  CA.Ink.stroke(ctx, [{ x: (2 + lean) * s, y: -50 * s }, { x: (1 + sway * 0.5) * s, y: -25 * s }, { x: (3 + sway) * s, y: -4 * s }],
    { width: 1.6 * s, color: CA.Ink.tone(0.55), alpha: 0.7, seed: o.seed + "fold1", taperEnd: 0.6 });
  CA.Ink.stroke(ctx, [{ x: (-6 + lean) * s, y: -40 * s }, { x: (-10 + sway * 0.6) * s, y: -14 * s }],
    { width: 1.2 * s, color: CA.Ink.tone(0.55), alpha: 0.5, seed: o.seed + "fold2", taperEnd: 0.6 });

  // Sleeve / arm swinging with the walk.
  const armSwing = o.moving ? -step * 8 : 0;
  const up = o.armUp;
  CA.Ink.stroke(ctx, [
    { x: (6 * f + lean) * s, y: -54 * s },
    { x: (11 * f + armSwing * 0.5 + up * 6 * f) * s, y: (-40 - up * 10) * s },
    { x: (12 * f + armSwing + up * 16 * f) * s, y: (-27 - up * 28) * s },
  ], { width: 8 * s, color: ink, seed: o.seed + "arm", taperStart: 0.1, taperEnd: 0.25 });

  // Sword on the back: a thin dark line with a small guard.
  CA.Ink.stroke(ctx, [{ x: (-f * 12 + lean) * s, y: -70 * s }, { x: (f * 10 + lean) * s, y: -30 * s }],
    { width: 2.4 * s, color: ink, seed: o.seed + "sword", taperStart: 0, taperEnd: 0.15, smooth: false });

  // Head and topknot.
  CA.Ink.blot(ctx, (lean + 1 * f) * s, -66 * s, 7.5 * s, { color: ink, seed: o.seed + "head", rough: 0.06 });
  CA.Ink.blot(ctx, (lean - 1 * f) * s, -75 * s, 3.2 * s, { color: ink, seed: o.seed + "knot" });
  CA.Ink.stroke(ctx, [{ x: (lean - 1 * f) * s, y: -76 * s }, { x: (lean - 7 * f) * s, y: (-72 + Math.sin(t * 5) * 1.5) * s }],
    { width: 1.8 * s, color: ink, seed: o.seed + "hair", taperStart: 0, taperEnd: 0.9 });

  // Straw hat: a wide, flat cone.
  if (o.hat) {
    ctx.fillStyle = CA.Ink.tone(Math.min(1, o.tone + 0.15));
    ctx.beginPath();
    ctx.moveTo((lean - 20) * s, -67 * s);
    ctx.quadraticCurveTo(lean * s, -86 * s, (lean + 20) * s, -67 * s);
    ctx.quadraticCurveTo(lean * s, -71 * s, (lean - 20) * s, -67 * s);
    ctx.fill();
  }

  ctx.restore();
};

// The hero seated in meditation, seen from the front: crossed legs, hands
// resting together, a straight back. `breath` (0..1) lifts the shoulders.
//
//   CA.Ink.seated(ctx, x, y, { size, time, breath, tone })
CA.Ink.seated = function (ctx, x, y, opts) {
  const o = Object.assign({ size: 1, time: 0, breath: 0, tone: 0, seed: "seated" }, opts);
  const s = o.size, b = o.breath;
  const ink = CA.Ink.tone(o.tone);
  ctx.save();
  ctx.translate(x, y);

  // Crossed legs: a wide, low mass.
  CA.Ink.stroke(ctx, [{ x: -30 * s, y: -6 * s }, { x: 0, y: -12 * s }, { x: 30 * s, y: -6 * s }],
    { width: 15 * s, color: ink, seed: o.seed + "legs", taperStart: 0.25, taperEnd: 0.25, dry: 0.3 });
  // Robe: a triangle rising to the shoulders.
  ctx.fillStyle = ink;
  ctx.beginPath();
  ctx.moveTo(-24 * s, -10 * s);
  ctx.quadraticCurveTo(-20 * s, -38 * s, -13 * s, (-54 - b * 2) * s);
  ctx.quadraticCurveTo(0, (-58 - b * 2.5) * s, 13 * s, (-54 - b * 2) * s);
  ctx.quadraticCurveTo(20 * s, -38 * s, 24 * s, -10 * s);
  ctx.closePath();
  ctx.fill();
  // Arms meeting at the lap, and the pale hands.
  CA.Ink.stroke(ctx, [{ x: -14 * s, y: (-50 - b * 2) * s }, { x: -19 * s, y: -30 * s }, { x: -5 * s, y: -18 * s }],
    { width: 6 * s, color: CA.Ink.tone(Math.min(1, o.tone + 0.3)), seed: o.seed + "arml", taperEnd: 0.3 });
  CA.Ink.stroke(ctx, [{ x: 14 * s, y: (-50 - b * 2) * s }, { x: 19 * s, y: -30 * s }, { x: 5 * s, y: -18 * s }],
    { width: 6 * s, color: CA.Ink.tone(Math.min(1, o.tone + 0.3)), seed: o.seed + "armr", taperEnd: 0.3 });
  CA.Ink.blot(ctx, 0, -18 * s, 4 * s, { color: CA.Ink.tone(Math.min(1, o.tone + 0.55)), seed: o.seed + "hands" });
  // Head and topknot.
  CA.Ink.blot(ctx, 0, (-64 - b * 2.5) * s, 8 * s, { color: ink, seed: o.seed + "head", rough: 0.05 });
  CA.Ink.blot(ctx, 0, (-74 - b * 2.5) * s, 3.4 * s, { color: ink, seed: o.seed + "knot" });
  ctx.restore();
};
