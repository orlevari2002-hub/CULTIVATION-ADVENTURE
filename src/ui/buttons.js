// On-screen menu buttons in ink style (taps on a phone, clicks on a computer).
//
//   const btn = { x, y, w, h, label, sub, accent, disabled, dim, small }   // x, y = centre
//   (dim: drawn faded but still pressable, e.g. an unselected tab;
//    small: smaller label for compact buttons)
//   CA.UI.button(ctx, btn)         draw it
//   CA.UI.pressed(btn)             true on the tick it was tapped
CA.UI = (function () {
  function button(ctx, b) {
    const col = b.accent ? CA.Ink.accent(b.accent) : CA.Ink.PALETTE.ink;
    ctx.save();
    ctx.globalAlpha = b.disabled ? 0.4 : b.dim ? 0.6 : 1;
    // A soft paper panel with a brush underline.
    ctx.fillStyle = CA.Ink.tone(0.92, 0.75);
    ctx.fillRect(b.x - b.w / 2, b.y - b.h / 2, b.w, b.h);
    CA.Ink.stroke(ctx, [
      { x: b.x - b.w / 2 + 4, y: b.y + b.h / 2 - 3 },
      { x: b.x + b.w / 2 - 4, y: b.y + b.h / 2 - 5 },
    ], { width: 5, color: col, seed: "btn" + b.label, taperStart: 0.05, taperEnd: 0.4, dry: 0.5, smooth: false });
    const hasSub = !!b.sub;
    // Text stays ink for contrast; the accent is only in the brush line.
    CA.Text.body(ctx, b.label, b.x, b.y + (hasSub ? -2 : b.small ? 5 : 6), { size: b.small ? 17 : 20, weight: 600, align: "center" });
    if (hasSub) CA.Text.body(ctx, b.sub, b.x, b.y + 17, { size: 16, align: "center", alpha: 0.75 });
    ctx.restore();
  }

  function pressed(b) {
    if (b.disabled) return false;
    const t = CA.Input.tapped();
    return !!t && Math.abs(t.x - b.x) <= b.w / 2 + 6 && Math.abs(t.y - b.y) <= b.h / 2 + 6;
  }

  // Was this tap on any of these buttons? (So it doesn't also count as a
  // tap on the scene behind them.)
  function onAny(list) {
    const t = CA.Input.tapped();
    return !!t && list.some((b) => Math.abs(t.x - b.x) <= b.w / 2 + 6 && Math.abs(t.y - b.y) <= b.h / 2 + 6);
  }

  return { button, pressed, onAny };
})();
