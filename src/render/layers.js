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
  return { canvas, x, y, w, h };
};

CA.Ink.drawLayer = function (ctx, layer, dx, dy) {
  ctx.drawImage(layer.canvas, layer.x + (dx || 0), layer.y + (dy || 0), layer.w, layer.h);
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
