// Combat prototype scene (build plan step 1): the hero against waves of
// Ash Wolves. Glue between input, the battle logic and the battle view.
CA.Scenes.register("combat", (function () {
  const ENCOUNTER = "ash_valley";
  let battle = null;
  let view = null;
  let layout = null;
  let layoutAt = -1;
  let hintTime = 0;
  let runs = 0;

  function ensureLayout() {
    if (layoutAt === CA.Screen.resizeCount) return;
    layout = CA.CombatView.buildLayout();
    layoutAt = CA.Screen.resizeCount;
    if (battle) battle.bounds = layout.bounds;
  }

  function start() {
    ensureLayout();
    battle = CA.Combat.create(ENCOUNTER, layout.bounds, "run" + runs++);
    view = CA.CombatView.create();
  }

  return {
    get battle() { return battle; }, // for debugging / tests

    enter() {
      CA.Touch.setButtons(["attack", "dodge"]);
      start();
    },

    update(dt) {
      ensureLayout();
      hintTime += dt;
      if (battle.result) {
        if (battle.resultTime > 0.8 &&
            (CA.Input.pressed("confirm") || CA.Input.pressed("attack") || CA.Input.pressed("tap"))) {
          start();
          return;
        }
      }
      CA.Combat.update(battle, {
        move: CA.Input.axis(),
        attack: CA.Input.pressed("attack"),
        dodge: CA.Input.pressed("dodge"),
      }, dt);
      view.consume(battle);
      view.update(dt, battle);

      const d = CA.Data.combat.hero.dodge;
      CA.Touch.setCooldown("dodge", Math.max(0, battle.hero.dodgeCd / (d.duration + d.cooldown)));
    },

    render(ctx) {
      ensureLayout();
      view.render(ctx, battle, layout);
      if (!CA.Touch.enabled && hintTime < 12 && !battle.result) {
        CA.Text.body(ctx, "WASD move  ·  J strike  ·  Space dodge", layout.W / 2, layout.H - 18,
          { size: 16, align: "center", alpha: Math.min(1, 12 - hintTime) * 0.8, panel: true });
      }
      const h = battle.hero;
      CA.Debug.line("hero " + Math.round(h.x) + "," + Math.round(h.y) + " " + h.state);
      CA.Debug.line("screen " + layout.W + "x" + layout.H);
    },
  };
})());
