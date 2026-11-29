// Cached layers: draw something expensive once to an offscreen canvas, then
// reuse it every frame (CLAUDE.md §9 "Cache static layers").
//
//   const layer = CA.Ink.makeLayer(x, y, w, h, drawFn, { resolution })
//   CA.Ink.drawLayer(ctx, layer, offsetX, offsetY)
//
// `drawFn(ctx)` draws in normal LOGICAL coordinates; the layer handles the
// scaling. `resolution` (pixels per logical unit) defaults to the screen's,
// but soft things like mist can use less to save memory.
CA.Ink = CA.Ink || {};

CA.Ink.makeLayer = function (x, y, w, h, drawFn, opts) {
  const res = (opts && opts.resolution) || CA.Screen.pixelScale;
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.ceil(w * res));
  canvas.height = Math.max(1, Math.ceil(h * res));
  const ctx = canvas.getContext("2d");
  ctx.setTransform(res, 0, 0, res, -x * res, -y * res);
  drawFn(ctx);
  return { canvas, x, y, w, h, res };
};

// Fast path: when the layer's resolution matches the current transform (no
// rotation, same scale), copy it 1:1 to whole device pixels. Scaled or
// sub-pixel drawImage is MUCH slower (measured ~10x in software rendering),
// and parallax layers move every frame, so this matters.
CA.Ink.drawLayer = function (ctx, layer, dx, dy) {
  const lx = layer.x + (dx || 0), ly = layer.y + (dy || 0);
  const m = ctx.getTransform();
  if (m.b === 0 && m.c === 0 && Math.abs(m.a - layer.res) < 1e-6 && Math.abs(m.d - layer.res) < 1e-6) {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(layer.canvas, Math.round(m.a * lx + m.e), Math.round(m.d * ly + m.f));
    ctx.restore();
  } else {
    ctx.drawImage(layer.canvas, lx, ly, layer.w, layer.h);
  }
};

// A value that is rebuilt only when the screen was resized.
//   const get = CA.Ink.cached(() => buildExpensiveThing());
//   get()  // builds the first time and after each resize
CA.Ink.cached = function (build) {
  let value = null;
  let builtAt = -1;
  return function () {
    if (builtAt !== CA.Screen.resizeCount) {
      value = build();
      builtAt = CA.Screen.resizeCount;
    }
    return value;
  };
};
