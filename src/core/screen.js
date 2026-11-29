// The canvas and its scaling.
//
// The game always thinks in a fixed LOGICAL size (W x H). The canvas is
// scaled to fit the window, keeping the aspect ratio (letterboxed), and its
// backing store uses the real device pixel ratio so brush strokes stay sharp.
CA.Screen = (function () {
  const W = 1280;
  const H = 720;

  let canvas = null;
  let ctx = null;
  let scale = 1;   // logical units -> CSS pixels
  let dpr = 1;
  // Goes up by one on every resize. Cached layers compare against it to know
  // when they must be redrawn at the new resolution.
  let resizeCount = 0;

  function init(canvasEl) {
    canvas = canvasEl;
    ctx = canvas.getContext("2d");
    window.addEventListener("resize", resize);
    resize();
  }

  function resize() {
    const winW = window.innerWidth;
    const winH = window.innerHeight;
    scale = Math.min(winW / W, winH / H);
    dpr = window.devicePixelRatio || 1;

    const cssW = Math.floor(W * scale);
    const cssH = Math.floor(H * scale);
    canvas.style.width = cssW + "px";
    canvas.style.height = cssH + "px";
    canvas.style.left = Math.floor((winW - cssW) / 2) + "px";
    canvas.style.top = Math.floor((winH - cssH) / 2) + "px";

    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    resizeCount++;
  }

  // Call at the start of every frame: after this, draw in logical units.
  function beginFrame() {
    const s = scale * dpr;
    ctx.setTransform(s, 0, 0, s, 0, 0);
    ctx.clearRect(0, 0, W, H);
  }

  return {
    W, H,
    init, resize, beginFrame,
    get ctx() { return ctx; },
    get canvas() { return canvas; },
    get scale() { return scale; },
    // Real device pixels per logical unit.
    get pixelScale() { return scale * dpr; },
    get resizeCount() { return resizeCount; },
  };
})();
