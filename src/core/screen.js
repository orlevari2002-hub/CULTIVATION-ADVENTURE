// The canvas and its scaling.
//
// Built for the Claude app, on phones (portrait or landscape) and computers.
// The game thinks in LOGICAL units: the screen's SHORT side is always
// SHORT_SIDE units, the long side follows the device's shape. So a phone in
// portrait gets a tall world (480 x ~1000), a laptop a wide one (~850 x 480).
// Scenes must read CA.Screen.W / H every frame and lay out from them.
//
// The backing store uses the real device pixel ratio so strokes stay sharp.
CA.Screen = (function () {
  const SHORT_SIDE = 480;
  const MAX_ASPECT = 2.2; // beyond this (very thin windows) we letterbox

  let W = 854, H = 480;
  let canvas = null;
  let ctx = null;
  let scale = 1;   // logical units -> CSS pixels
  let dpr = 1;
  // Goes up by one on every resize. Cached layers compare against it to know
  // when they must be redrawn.
  let resizeCount = 0;

  let stage = null; // the element the game fills (its parent)

  function init(canvasEl) {
    canvas = canvasEl;
    stage = canvas.parentElement;
    ctx = canvas.getContext("2d");
    window.addEventListener("resize", resize);
    window.addEventListener("orientationchange", resize);
    // The stage can change size without a window resize (e.g. a side panel).
    if (window.ResizeObserver) new ResizeObserver(resize).observe(stage);
    resize();
  }

  function resize() {
    // Fill the stage, not the window: inside the Claude app the page is
    // padded away from the phone's status bar and home indicator.
    const winW = stage.clientWidth || window.innerWidth;
    const winH = stage.clientHeight || window.innerHeight;
    const shortPx = Math.min(winW, winH);
    let longPx = Math.max(winW, winH);
    longPx = Math.min(longPx, shortPx * MAX_ASPECT);

    scale = shortPx / SHORT_SIDE;
    const longUnits = Math.round(longPx / scale);
    if (winW >= winH) { W = longUnits; H = SHORT_SIDE; }
    else { W = SHORT_SIDE; H = longUnits; }
    dpr = Math.min(window.devicePixelRatio || 1, 3);

    const cssW = Math.floor(W * scale);
    const cssH = Math.floor(H * scale);
    // Cap the canvas at ~4.5 million pixels: past that, big tablets and
    // high-DPR phones slow down a lot for no visible gain in ink art.
    dpr = Math.max(1, Math.min(dpr, Math.sqrt(4.5e6 / (cssW * cssH))));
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

  // Page (CSS pixel) coordinates -> logical coordinates. Used by touch input.
  function toLogical(clientX, clientY) {
    const r = canvas.getBoundingClientRect();
    return { x: (clientX - r.left) / scale, y: (clientY - r.top) / scale };
  }

  return {
    SHORT_SIDE,
    init, resize, beginFrame, toLogical,
    get W() { return W; },
    get H() { return H; },
    get portrait() { return H > W; },
    get ctx() { return ctx; },
    get canvas() { return canvas; },
    get scale() { return scale; },
    // Real device pixels per logical unit.
    get pixelScale() { return scale * dpr; },
    get resizeCount() { return resizeCount; },
  };
})();
