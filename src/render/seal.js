// A red seal stamp (CLAUDE.md §2: red seal for important UI moments).
//
//   CA.Ink.seal(ctx, x, y, size, text, { seed, rotation })
//
// A square of vermilion with rough edges and worn spots; the text is
// "carved" out of it in paper colour.
CA.Ink = CA.Ink || {};

CA.Ink.seal = function (ctx, x, y, size, text, opts) {
  const o = Object.assign({ seed: "seal", rotation: -0.04, alpha: 0.92 }, opts);
  const rng = CA.Rng.create(o.seed);
  const h = size / 2;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(o.rotation);
  ctx.globalAlpha *= o.alpha;

  // Rough square: walk around the edge with small random dents.
  ctx.fillStyle = CA.Ink.accent("red");
  ctx.beginPath();
  const corners = [[-h, -h], [h, -h], [h, h], [-h, h]];
  for (let c = 0; c < 4; c++) {
    const [ax, ay] = corners[c], [bx, by] = corners[(c + 1) % 4];
    for (let k = 0; k < 6; k++) {
      const t = k / 6;
      const j = size * 0.025;
      const px = ax + (bx - ax) * t + rng.range(-j, j);
      const py = ay + (by - ay) * t + rng.range(-j, j);
      if (c === 0 && k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
  }
  ctx.closePath();
  ctx.fill();

  // Carved text.
  ctx.fillStyle = CA.Ink.PALETTE.paper;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = Math.round(size * 0.5) + "px " + CA.Text.TITLE_FONT;
  ctx.fillText(text, 0, size * 0.04);

  // Worn spots where the ink didn't take.
  for (let i = 0; i < 14; i++) {
    ctx.globalAlpha = rng.range(0.3, 0.8) * o.alpha;
    const r = rng.range(0.6, size * 0.035);
    ctx.beginPath();
    ctx.arc(rng.range(-h, h), rng.range(-h, h), r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
};
