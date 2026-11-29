// Step 0b sandbox: the ink look. A figure walking in front of misty mountains
// on paper, with a brush-font title and readable body text.
// Temporary — it will become the base for the combat prototype in step 1.
CA.Scenes.register("sandbox", (function () {
  const SPEED = 260;  // logical units per second
  const MARGIN = 30;

  const hero = { x: 0, y: 0, prevX: 0, prevY: 0, facing: 1, moving: false };
  let time = 0;

  // Expensive layers, rebuilt only on resize.
  const getPaper = CA.Ink.cached(() =>
    CA.Ink.makeLayer(0, 0, CA.Screen.W, CA.Screen.H, (ctx) => CA.Ink.paper(ctx, CA.Screen.W, CA.Screen.H, "sandbox-paper")));
  const getMountains = CA.Ink.cached(() => CA.Ink.buildMountains({ seed: "sandbox-mountains" }));

  function drawPaletteSwatches(ctx) {
    // Debug only: the accent colours on real paper, to tune them.
    const names = CA.Ink.ACCENTS;
    const x0 = CA.Screen.W - 70 * names.length - 10, y = CA.Screen.H - 70;
    names.forEach((name, i) => {
      const x = x0 + i * 70;
      CA.Ink.stroke(ctx, [{ x: x, y: y }, { x: x + 25, y: y - 4 }, { x: x + 55, y: y + 2 }],
        { width: 16, color: CA.Ink.accent(name), seed: "swatch" + name, dry: 0.6 });
      CA.Text.body(ctx, name, x + 27, y + 34, { size: 18, align: "center", alpha: 0.8 });
    });
  }

  return {
    hero, // exposed for debugging / tests

    enter() {
      hero.x = hero.prevX = CA.Screen.W / 2;
      hero.y = hero.prevY = CA.Screen.H * 0.8;
    },

    update(dt) {
      time += dt;
      hero.prevX = hero.x;
      hero.prevY = hero.y;

      let dx = 0, dy = 0;
      if (CA.Input.down("left")) dx -= 1;
      if (CA.Input.down("right")) dx += 1;
      if (CA.Input.down("up")) dy -= 1;
      if (CA.Input.down("down")) dy += 1;

      // Normalise so diagonal movement isn't faster than straight movement.
      const len = Math.hypot(dx, dy);
      hero.moving = len > 0;
      if (hero.moving) {
        hero.x += (dx / len) * SPEED * dt;
        hero.y += (dy / len) * SPEED * dt;
        if (dx !== 0) hero.facing = dx > 0 ? 1 : -1;
      }

      hero.x = Math.max(MARGIN, Math.min(CA.Screen.W - MARGIN, hero.x));
      hero.y = Math.max(160, Math.min(CA.Screen.H - 10, hero.y));
    },

    render(ctx, alpha) {
      const W = CA.Screen.W, H = CA.Screen.H;
      const x = hero.prevX + (hero.x - hero.prevX) * alpha;
      const y = hero.prevY + (hero.y - hero.prevY) * alpha;

      CA.Ink.drawLayer(ctx, getPaper());
      // The camera follows the hero a little, so the mountains shift with depth.
      CA.Ink.drawMountains(ctx, getMountains(), x - W / 2);

      CA.Ink.figure(ctx, x, y, { facing: hero.facing, moving: hero.moving, time: time, size: 1.1 });

      // Title block, top left.
      CA.Text.title(ctx, "Cultivation Adventure", 60, 100, { size: 64 });
      CA.Ink.seal(ctx, 700, 72, 54, "CA", { seed: "title-seal" });
      CA.Text.body(ctx, "The strong survive. A boy with broken meridians walks anyway.", 64, 142, { size: 24, alpha: 0.85 });

      CA.Text.body(ctx, "WASD / arrows to walk   ·   ` or F3 for debug", W / 2, H - 24,
        { size: 20, align: "center", alpha: 0.75, panel: true });

      if (CA.Debug.visible) drawPaletteSwatches(ctx);
      CA.Debug.line("hero " + Math.round(hero.x) + ", " + Math.round(hero.y));
      CA.Debug.line("fonts: title " + CA.Text.loaded.title + ", body " + CA.Text.loaded.body);
    },
  };
})());
