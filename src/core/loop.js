// Fixed-timestep game loop.
//
// Logic always runs in steps of exactly STEP seconds (60 per second), so the
// game behaves the same on a 60 Hz and a 144 Hz screen. Rendering happens
// once per animation frame and gets `alpha` to interpolate between steps.
CA.Loop = (function () {
  const STEP = 1 / 60;
  // If the tab was in the background (or the PC froze), don't try to catch
  // up on minutes of logic at once: cap how much time one frame may simulate.
  // (Idle/offline Qi uses real elapsed time separately, not this loop.)
  const MAX_FRAME_TIME = 0.25;

  let last = 0;
  let acc = 0;
  let running = false;
  // Game-wide systems that run every tick, whatever the scene (e.g. Qi
  // flowing in while you fight): CA.Loop.addSystem(fn(dt)).
  const systems = [];
  function addSystem(fn) { systems.push(fn); }

  function frame(nowMs) {
    if (!running) return;
    const now = nowMs / 1000;
    let dt = now - last;
    last = now;
    if (dt > MAX_FRAME_TIME) dt = MAX_FRAME_TIME;
    acc += dt;

    while (acc >= STEP) {
      CA.Debug.countUpdate();
      for (const fn of systems) fn(STEP);
      CA.Scenes.update(STEP);
      CA.Input.endTick();
      acc -= STEP;
    }

    const ctx = CA.Screen.ctx;
    CA.Screen.beginFrame();
    CA.Scenes.render(ctx, acc / STEP);
    CA.Touch.render(ctx);
    CA.Debug.countFrame();
    CA.Debug.render(ctx);

    requestAnimationFrame(frame);
  }

  function start() {
    if (running) return;
    running = true;
    last = performance.now() / 1000;
    acc = 0;
    requestAnimationFrame(frame);
  }

  function stop() {
    running = false;
  }

  return { STEP, start, stop, addSystem };
})();
