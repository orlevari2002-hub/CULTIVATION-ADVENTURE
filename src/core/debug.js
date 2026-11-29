// Debug overlay: FPS (frames drawn) and UPS (logic updates) per second.
// Toggle with ` (backquote) or F3.
CA.Debug = (function () {
  let visible = false;
  let frames = 0, updates = 0;
  let fps = 0, ups = 0;
  let windowStart = performance.now();
  const lines = []; // extra lines scenes can add each frame via CA.Debug.line()

  function countFrame() {
    frames++;
    const now = performance.now();
    if (now - windowStart >= 1000) {
      const secs = (now - windowStart) / 1000;
      fps = Math.round(frames / secs);
      ups = Math.round(updates / secs);
      frames = 0;
      updates = 0;
      windowStart = now;
    }
  }

  function countUpdate() {
    updates++;
    if (CA.Input.pressed("debug")) visible = !visible;
  }

  function line(text) {
    lines.push(text);
  }

  function render(ctx) {
    if (visible) {
      const all = ["FPS " + fps + "  UPS " + ups, "scene: " + CA.Scenes.currentName]
        .concat(lines);
      ctx.save();
      ctx.font = "14px monospace";
      ctx.textBaseline = "top";
      // Top right, so it doesn't cover titles (which sit top left).
      const x = CA.Screen.W - 268;
      ctx.fillStyle = "rgba(20, 18, 16, 0.6)";
      ctx.fillRect(x, 8, 260, 10 + all.length * 18);
      ctx.fillStyle = "#e8e0cf";
      all.forEach((t, i) => ctx.fillText(t, x + 6, 14 + i * 18));
      ctx.restore();
    }
    lines.length = 0;
  }

  return {
    countFrame, countUpdate, line, render,
    get visible() { return visible; },
    get fps() { return fps; },
    get ups() { return ups; },
  };
})();
