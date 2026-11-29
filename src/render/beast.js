// Spirit beast silhouettes.
//
//   CA.Ink.wolf(ctx, x, y, { facing, time, pose, poseT, size, tone, alpha })
//
// (x, y) is the ground point under the body. `pose` is one of
// "walk" | "idle" | "crouch" | "lunge" | "pant" | "stagger"; `poseT` (0..1) is
// how far into it. The crouch is the wind-up: low head, raised back, so the
// attack can be read from the silhouette alone.
CA.Ink = CA.Ink || {};

CA.Ink.wolf = function (ctx, x, y, opts) {
  const o = Object.assign({ facing: 1, time: 0, pose: "idle", poseT: 0, size: 1, tone: 0.05, alpha: 1, seed: "wolf" }, opts);
  const s = o.size, f = o.facing, t = o.time;
  const ink = CA.Ink.tone(o.tone);

  // Pose parameters.
  let crouch = 0, stretch = 0, gait = 0, headDrop = 0, tailUp = 0.4;
  if (o.pose === "walk") gait = 1;
  if (o.pose === "crouch") { crouch = Math.min(1, o.poseT * 1.6); headDrop = crouch; tailUp = 0.9; }
  if (o.pose === "lunge") { stretch = 1; tailUp = 0.1; }
  if (o.pose === "pant") { headDrop = 0.5; tailUp = 0.1; }
  if (o.pose === "stagger") { headDrop = -0.3; tailUp = 0.7; }
  // A shiver while crouching: tension before the leap.
  const shiver = crouch > 0.3 ? Math.sin(t * 60) * 0.8 * crouch : 0;

  const legSwing = gait ? Math.sin(t * 14) : 0;
  const bodyY = (-22 + crouch * 7 - stretch * 3) * s;
  const bodyLen = (30 + stretch * 10) * s;

  ctx.save();
  ctx.translate(x + shiver, y);
  ctx.globalAlpha *= o.alpha;

  // Shadow.
  const sg = ctx.createRadialGradient(0, 0, 0, 0, 0, 30 * s);
  sg.addColorStop(0, CA.Ink.tone(0.3, 0.25));
  sg.addColorStop(1, CA.Ink.tone(0.3, 0));
  ctx.save(); ctx.scale(1, 0.3); ctx.fillStyle = sg; ctx.fillRect(-30 * s, -30 * s, 60 * s, 60 * s); ctx.restore();

  const rearX = -f * bodyLen / 2, frontX = f * bodyLen / 2;

  // Legs: four thin strokes. Stretched back and forward mid-lunge.
  const legs = [
    { bx: rearX + f * 3 * s, sw: legSwing, back: true },
    { bx: rearX + f * 8 * s, sw: -legSwing, back: true },
    { bx: frontX - f * 6 * s, sw: -legSwing, back: false },
    { bx: frontX - f * 1 * s, sw: legSwing, back: false },
  ];
  legs.forEach((L, i) => {
    let fx = L.bx + f * L.sw * 6 * s;
    if (stretch) fx = L.bx + f * (L.back ? -12 : 12) * s;
    CA.Ink.stroke(ctx, [
      { x: L.bx, y: bodyY + 4 * s },
      { x: (L.bx + fx) / 2 + (L.back ? -f : f) * 2 * s, y: bodyY / 2 + crouch * 3 * s },
      { x: fx, y: stretch ? -4 * s : 0 },
    ], { width: 4 * s, color: ink, seed: o.seed + "leg" + i, taperStart: 0.05, taperEnd: 0.5 });
  });

  // Tail.
  CA.Ink.stroke(ctx, [
    { x: rearX, y: bodyY - 2 * s },
    { x: rearX - f * 10 * s, y: bodyY - (4 + tailUp * 8) * s + Math.sin(t * 6) * 1.5 * s },
    { x: rearX - f * 20 * s, y: bodyY - tailUp * 16 * s + 6 * s },
  ], { width: 6 * s, color: ink, seed: o.seed + "tail", taperStart: 0.05, taperEnd: 0.7, dry: 0.5 });

  // Body: one thick stroke, back arched up when crouching.
  CA.Ink.stroke(ctx, [
    { x: rearX, y: bodyY },
    { x: 0, y: bodyY - (2 + crouch * 5) * s },
    { x: frontX, y: bodyY - 1 * s + headDrop * 3 * s },
  ], { width: 17 * s, color: ink, seed: o.seed + "body", taperStart: 0.25, taperEnd: 0.2, pressure: 0.15, dry: 0.25 });

  // Neck, head and snout: low and forward during the wind-up.
  const hx = frontX + f * 9 * s, hy = bodyY - 8 * s + headDrop * 10 * s;
  CA.Ink.stroke(ctx, [{ x: frontX - f * 2 * s, y: bodyY - 2 * s }, { x: hx, y: hy }],
    { width: 10 * s, color: ink, seed: o.seed + "neck", taperStart: 0, taperEnd: 0.1 });
  CA.Ink.blot(ctx, hx, hy, 6.5 * s, { color: ink, seed: o.seed + "head" });
  CA.Ink.stroke(ctx, [{ x: hx, y: hy }, { x: hx + f * 12 * s, y: hy + 3 * s }],
    { width: 6 * s, color: ink, seed: o.seed + "snout", taperStart: 0, taperEnd: 0.8 });
  // Ears flat back when about to strike.
  const earBack = crouch > 0.3 || stretch ? 1 : 0;
  CA.Ink.stroke(ctx, [{ x: hx - f * 1 * s, y: hy - 4 * s }, { x: hx - f * (2 + earBack * 7) * s, y: hy - (11 - earBack * 6) * s }],
    { width: 3.5 * s, color: ink, seed: o.seed + "ear", taperStart: 0, taperEnd: 0.9 });

  ctx.restore();
};

// A heavy boar: a big hunched body, short legs, a bristled ridge and pale
// tusks. Same poses as the wolf; "crouch" is pawing the ground before a
// charge, "pant" is dazed after hitting something.
CA.Ink.boar = function (ctx, x, y, opts) {
  const o = Object.assign({ facing: 1, time: 0, pose: "idle", poseT: 0, size: 1, tone: 0.05, alpha: 1, seed: "boar" }, opts);
  const s = o.size, f = o.facing, t = o.time;
  const ink = CA.Ink.tone(o.tone);

  let crouch = 0, stretch = 0, gait = 0, daze = 0;
  if (o.pose === "walk") gait = 1;
  if (o.pose === "crouch") crouch = Math.min(1, o.poseT * 1.4);
  if (o.pose === "lunge") { stretch = 1; gait = 2; }
  if (o.pose === "pant") daze = 1;
  const paw = crouch > 0.2 ? Math.max(0, Math.sin(t * 18)) * 5 * s : 0; // scraping the ground
  const shiver = crouch > 0.5 ? Math.sin(t * 50) * 0.7 : 0;
  const legSwing = gait ? Math.sin(t * (gait === 2 ? 26 : 10)) : 0;
  const bodyY = (-20 + crouch * 3) * s;
  const half = (22 + stretch * 4) * s;

  ctx.save();
  ctx.translate(x + shiver, y);
  ctx.globalAlpha *= o.alpha;

  const sg = ctx.createRadialGradient(0, 0, 0, 0, 0, 38 * s);
  sg.addColorStop(0, CA.Ink.tone(0.3, 0.28));
  sg.addColorStop(1, CA.Ink.tone(0.3, 0));
  ctx.save(); ctx.scale(1, 0.3); ctx.fillStyle = sg; ctx.fillRect(-38 * s, -38 * s, 76 * s, 76 * s); ctx.restore();

  // Legs: short and thick.
  [-16, -9, 9, 15].forEach((lx, i) => {
    const bx = lx * f * s;
    const sw = (i % 2 ? legSwing : -legSwing) * 5 * s;
    const lift = i === 3 ? paw : 0;
    CA.Ink.stroke(ctx, [{ x: bx, y: bodyY + 6 * s }, { x: bx + sw * f, y: -lift }],
      { width: 6 * s, color: ink, seed: o.seed + "leg" + i, taperStart: 0, taperEnd: 0.4 });
  });

  // Body: a heavy, hunched mass (higher at the shoulders).
  CA.Ink.stroke(ctx, [
    { x: -half * f, y: bodyY + 2 * s },
    { x: 4 * f * s, y: bodyY - (6 + crouch * 2) * s },
    { x: half * f, y: bodyY + (crouch * 4) * s },
  ], { width: 26 * s, color: ink, seed: o.seed + "body", taperStart: 0.3, taperEnd: 0.15, pressure: 0.1, dry: 0.2 });

  // Bristles along the back: quick dry flicks.
  for (let i = 0; i < 6; i++) {
    const bx = (-10 + i * 5) * f * s, by = bodyY - (14 + (i > 1 && i < 5 ? 3 : 0)) * s;
    CA.Ink.stroke(ctx, [{ x: bx, y: by + 3 * s }, { x: bx - 3 * f * s, y: by - (4 + crouch * 3) * s }],
      { width: 2.5 * s, color: ink, seed: o.seed + "br" + i, taperStart: 0, taperEnd: 0.9, dry: 0.5 });
  }

  // Head: low and forward, lower still before a charge; bobbing when dazed.
  const hx = (half + 6 * s) * f, hy = bodyY + (2 + crouch * 6 + daze * Math.sin(t * 8) * 2) * s;
  CA.Ink.blot(ctx, hx, hy, 9 * s, { color: ink, seed: o.seed + "head" });
  CA.Ink.stroke(ctx, [{ x: hx, y: hy }, { x: hx + 12 * f * s, y: hy + 5 * s }],
    { width: 9 * s, color: ink, seed: o.seed + "snout", taperStart: 0, taperEnd: 0.2 });
  // Pale tusks.
  CA.Ink.stroke(ctx, [{ x: hx + 8 * f * s, y: hy + 6 * s }, { x: hx + 13 * f * s, y: hy - 1 * s }],
    { width: 2.5 * s, color: CA.Ink.tone(0.85), seed: o.seed + "tusk", taperStart: 0, taperEnd: 0.9 });
  CA.Ink.stroke(ctx, [{ x: hx - 3 * f * s, y: hy - 7 * s }, { x: hx - 7 * f * s, y: hy - 13 * s }],
    { width: 3 * s, color: ink, seed: o.seed + "ear", taperStart: 0, taperEnd: 0.9 });
  // Tail.
  CA.Ink.stroke(ctx, [{ x: -half * f, y: bodyY - 2 * s }, { x: (-half - 7 * s) * f, y: bodyY - 6 * s + Math.sin(t * 9) * 2 * s }],
    { width: 2 * s, color: ink, seed: o.seed + "tail", taperStart: 0, taperEnd: 0.8 });

  ctx.restore();
};
