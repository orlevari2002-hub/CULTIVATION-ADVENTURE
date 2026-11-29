// Step 0 sandbox: a figure you can move around the screen.
// Temporary — it will become the base for the combat prototype in step 1.
CA.Scenes.register("sandbox", (function () {
  const SPEED = 320;   // logical units per second
  const RADIUS = 22;

  // Placeholder colours, already in the ink palette spirit (CLAUDE.md §2).
  const PAPER = "#ece4d2";
  const INK = "#1b1917";

  const hero = { x: 0, y: 0, prevX: 0, prevY: 0 };

  return {
    hero, // exposed for debugging / tests

    enter() {
      hero.x = hero.prevX = CA.Screen.W / 2;
      hero.y = hero.prevY = CA.Screen.H / 2;
    },

    update(dt) {
      hero.prevX = hero.x;
      hero.prevY = hero.y;

      let dx = 0, dy = 0;
      if (CA.Input.down("left")) dx -= 1;
      if (CA.Input.down("right")) dx += 1;
      if (CA.Input.down("up")) dy -= 1;
      if (CA.Input.down("down")) dy += 1;

      // Normalise so diagonal movement isn't faster than straight movement.
      const len = Math.hypot(dx, dy);
      if (len > 0) {
        hero.x += (dx / len) * SPEED * dt;
        hero.y += (dy / len) * SPEED * dt;
      }

      hero.x = Math.max(RADIUS, Math.min(CA.Screen.W - RADIUS, hero.x));
      hero.y = Math.max(RADIUS, Math.min(CA.Screen.H - RADIUS, hero.y));
    },

    render(ctx, alpha) {
      ctx.fillStyle = PAPER;
      ctx.fillRect(0, 0, CA.Screen.W, CA.Screen.H);

      // Interpolate between the last two logic steps for smooth motion.
      const x = hero.prevX + (hero.x - hero.prevX) * alpha;
      const y = hero.prevY + (hero.y - hero.prevY) * alpha;

      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(x, y, RADIUS, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "rgba(27, 25, 23, 0.55)";
      ctx.font = "18px serif";
      ctx.textAlign = "center";
      ctx.fillText("WASD / arrows to move", CA.Screen.W / 2, CA.Screen.H - 30);
      ctx.textAlign = "left";

      CA.Debug.line("hero " + Math.round(hero.x) + ", " + Math.round(hero.y));
    },
  };
})());
