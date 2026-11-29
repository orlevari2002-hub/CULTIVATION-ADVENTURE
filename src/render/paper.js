// Rice paper: base tone, soft blotches, grain, fibres and a light vignette.
// Expensive (thousands of tiny marks), so always draw it into a cached layer.
CA.Ink = CA.Ink || {};

CA.Ink.paper = function (ctx, w, h, seed) {
  const rng = CA.Rng.create(seed || "paper");
  const P = CA.Ink.PALETTE;

  ctx.fillStyle = P.paper;
  ctx.fillRect(0, 0, w, h);

  // Large, very faint blotches: paper is never perfectly even.
  for (let i = 0; i < 26; i++) {
    const x = rng.range(0, w), y = rng.range(0, h), r = rng.range(80, 320);
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const dark = rng.next() < 0.6;
    g.addColorStop(0, dark ? CA.Ink.tone(0.75, 0.05) : "rgba(255,252,240,0.10)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // Grain: many tiny specks.
  const specks = Math.round((w * h) / 140);
  for (let i = 0; i < specks; i++) {
    const dark = rng.next() < 0.55;
    ctx.fillStyle = dark ? CA.Ink.tone(0.55, rng.range(0.03, 0.09)) : "rgba(255,253,245,0.18)";
    const s = rng.range(0.5, 1.6);
    ctx.fillRect(rng.range(0, w), rng.range(0, h), s, s);
  }

  // Fibres: short, thin, curved hairs typical of handmade paper.
  ctx.lineCap = "round";
  for (let i = 0; i < 260; i++) {
    const x = rng.range(0, w), y = rng.range(0, h);
    const len = rng.range(6, 26), a = rng.range(0, Math.PI * 2), bend = rng.range(-6, 6);
    const ex = x + Math.cos(a) * len, ey = y + Math.sin(a) * len;
    ctx.strokeStyle = CA.Ink.tone(0.5, rng.range(0.05, 0.12));
    ctx.lineWidth = rng.range(0.4, 0.9);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo((x + ex) / 2 - Math.sin(a) * bend, (y + ey) / 2 + Math.cos(a) * bend, ex, ey);
    ctx.stroke();
  }

  // Vignette: edges slightly darker, like old paper.
  const v = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.max(w, h) * 0.75);
  v.addColorStop(0, "rgba(0,0,0,0)");
  v.addColorStop(1, CA.Ink.tone(0.45, 0.22));
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, w, h);
};
