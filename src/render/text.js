// Text on the canvas (CLAUDE.md §2 "Typography"). Two fonts, two jobs:
//
//   CA.Text.title(ctx, "Inner Sun", x, y, { size })   brush font, short & big
//   CA.Text.body(ctx, "Some text", x, y, { size })    readable serif, everything else
//
// No scene picks a font by itself. Call CA.Text.load() once before drawing.
CA.Text = (function () {
  // Fallbacks in case a font file fails to load.
  const TITLE_FONT = '"Kaushan Script", "Brush Script MT", cursive';
  const BODY_FONT = '"EB Garamond", Garamond, Georgia, serif';
  // Logical units. The screen's short side is 480 units, so on a phone 16
  // units is about 13 CSS pixels: the smallest still comfortable to read.
  const MIN_BODY_SIZE = 16;

  let loaded = { title: false, body: false };

  // Resolves when both fonts are ready, or after a timeout (then the
  // fallback fonts are used; the game must never hang on a font).
  function load(timeoutMs) {
    if (!document.fonts || !document.fonts.load) return Promise.resolve(loaded);
    const fonts = Promise.all([
      document.fonts.load('48px "Kaushan Script"'),
      document.fonts.load('20px "EB Garamond"'),
    ]).then(() => {
      loaded = {
        title: document.fonts.check('48px "Kaushan Script"'),
        body: document.fonts.check('20px "EB Garamond"'),
      };
      return loaded;
    }).catch(() => loaded);
    const timeout = new Promise((res) => setTimeout(() => res(loaded), timeoutMs || 3000));
    return Promise.race([fonts, timeout]);
  }

  function draw(ctx, text, x, y, font, o) {
    ctx.save();
    ctx.font = font;
    ctx.textAlign = o.align || "left";
    ctx.textBaseline = o.baseline || "alphabetic";
    if (o.panel) {
      // Soft paper panel behind text that sits on a busy background.
      const m = ctx.measureText(text);
      const pad = o.size * 0.4;
      let left = x;
      if (ctx.textAlign === "center") left = x - m.width / 2;
      else if (ctx.textAlign === "right") left = x - m.width;
      ctx.fillStyle = "rgba(236,228,210,0.82)";
      ctx.fillRect(left - pad, y - o.size * 0.95, m.width + pad * 2, o.size * 1.35);
    }
    ctx.globalAlpha *= o.alpha === undefined ? 1 : o.alpha;
    ctx.fillStyle = o.color || CA.Ink.PALETTE.ink;
    ctx.fillText(text, x, y);
    const width = ctx.measureText(text).width;
    ctx.restore();
    return width;
  }

  function title(ctx, text, x, y, opts) {
    const o = Object.assign({ size: 40 }, opts);
    return draw(ctx, text, x, y, o.size + "px " + TITLE_FONT, o);
  }

  function body(ctx, text, x, y, opts) {
    const o = Object.assign({ size: 18, weight: 400 }, opts);
    o.size = Math.max(MIN_BODY_SIZE, o.size);
    return draw(ctx, text, x, y, o.weight + " " + o.size + "px " + BODY_FONT, o);
  }

  // Split text into lines no wider than maxW (in the body font at `size`).
  function wrap(ctx, text, maxW, size, weight) {
    ctx.save();
    ctx.font = (weight || 400) + " " + Math.max(MIN_BODY_SIZE, size) + "px " + BODY_FONT;
    const words = text.split(" ");
    const lines = [];
    let line = "";
    for (const w of words) {
      const test = line ? line + " " + w : w;
      if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = w; }
      else line = test;
    }
    if (line) lines.push(line);
    ctx.restore();
    return lines;
  }

  // Body text wrapped to maxW; returns the number of lines drawn.
  function bodyWrapped(ctx, text, x, y, maxW, opts) {
    const o = Object.assign({ size: 18, lineHeight: 1.2 }, opts);
    const lines = wrap(ctx, text, maxW, o.size, o.weight);
    lines.forEach((l, i) => body(ctx, l, x, y + i * o.size * o.lineHeight, o));
    return lines.length;
  }

  return {
    TITLE_FONT, BODY_FONT, MIN_BODY_SIZE,
    load, title, body, wrap, bodyWrapped,
    get loaded() { return loaded; },
  };
})();
