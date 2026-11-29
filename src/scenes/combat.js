// Combat prototype scene (build plan steps 1-2): the hero against waves of
// spirit beasts and rogue cultivators. Glue between input, the battle logic and the battle view.
CA.Scenes.register("combat", (function () {
  const ENCOUNTER = "ash_valley";
  let battle = null;
  let view = null;
  let layout = null;
  let layoutAt = -1;
  let hintTime = 0;
  let runs = 0;
  let fallen = null;

  function ensureLayout() {
    if (layoutAt === CA.Screen.resizeCount) return;
    layout = CA.CombatView.buildLayout();
    layoutAt = CA.Screen.resizeCount;
    if (battle) battle.bounds = layout.bounds;
  }

  function start() {
    ensureLayout();
    // An injured hero fights weaker (Shattered Breath, CLAUDE.md §7).
    // Cultivation makes the hero stronger in fights.
    const inj = CA.Injury.active(CA.state.hero, Date.now());
    const m = (inj ? inj.combatMult : 1) * CA.Cultivation.combatPower(CA.state.hero) * CA.Techniques.effect("combat");
    const hpMult = m * CA.Gear.effect("hp") * CA.Body.effect("hp");
    const eq = CA.Techniques.equipped;
    battle = CA.Combat.create(ENCOUNTER, layout.bounds, "run" + runs++, {
      hp: hpMult, dmg: m,
      techniques: eq,
      techMult: eq.map((id) => CA.Techniques.masteryMult(id) * CA.Gear.effect("tech")),
      known: CA.state.techniques.known,
      realm: CA.state.hero.realm,
      owned: Object.keys(CA.state.gear.owned),
      strike: CA.Gear.effect("strike") * CA.Body.effect("strike"),
      guard: CA.Body.effect("guard"),
      reach: CA.Gear.effect("reach"),
      combatQi: CA.Gear.effect("combatQi"),
      qiRegen: CA.Gear.effect("qiRegen"),
    });
    fallen = null;
    view = CA.CombatView.create();
  }

  return {
    get battle() { return battle; }, // for debugging / tests

    enter() {
      const techs = CA.Techniques.equipped.map((id) => CA.Data.techniques[id]);
      CA.Touch.setButtons([
        "attack", "dodge",
        { action: "tech1", label: techs[0].button, accent: techs[0].accent },
        { action: "tech2", label: techs[1].button, accent: techs[1].accent },
      ]);
      start();
    },

    update(dt) {
      ensureLayout();
      hintTime += dt;
      if (battle.result === "defeat" && !fallen) {
        // Nothing is lost; the hero wakes up back at meditation, injured.
        fallen = CA.Injury.apply(CA.state.hero, Date.now());
        battle.fallen = fallen;
        CA.Save.request();
      }
      if (battle.result) {
        if (battle.resultTime > 0.8 &&
            (CA.Input.pressed("confirm") || CA.Input.pressed("attack") || CA.Input.pressed("tap"))) {
          CA.Scenes.switchTo("meditation");
          return;
        }
      }
      CA.Combat.update(battle, {
        move: CA.Input.axis(),
        attack: CA.Input.pressed("attack"),
        dodge: CA.Input.pressed("dodge"),
        tech1: CA.Input.pressed("tech1"),
        tech2: CA.Input.pressed("tech2"),
      }, dt);
      // Loot goes into the inventory the moment it drops: nothing is lost.
      if (battle.newLoot.length) {
        for (const l of battle.newLoot) CA.Inventory.add(l.item, l.n);
        battle.newLoot.length = 0;
        CA.Save.request();
      }
      // Fighting tempers the body as it happens.
      if (battle.newTemper > 0) {
        const stages = CA.Body.add(battle.newTemper);
        battle.newTemper = 0;
        if (stages > 0) {
          const bs = CA.Body.status();
          battle.events.push({ type: "body", x: battle.hero.x, y: battle.hero.y, text: bs.realmName + " · " + bs.stageName });
          CA.Save.request();
        }
      }
      // Gear found goes straight to the hero.
      if (battle.newGear.length) {
        for (const id of battle.newGear) CA.Gear.gain(id);
        battle.newGear.length = 0;
        CA.Save.request();
      }
      // Scrolls are learned on the spot.
      if (battle.newScrolls.length) {
        for (const id of battle.newScrolls) CA.Techniques.learn(id);
        battle.newScrolls.length = 0;
        CA.Save.request();
      }
      // Every technique used in a fight trains its mastery.
      for (const ev of battle.events) if (ev.type === "cast") CA.Techniques.recordUse(ev.id);
      view.consume(battle);
      view.update(dt, battle);

      const d = CA.Data.combat.hero.dodge;
      const h = battle.hero;
      CA.Touch.setCooldown("dodge", Math.max(0, h.dodgeCd / (d.duration + d.cooldown)));
      h.techniques.forEach((id, i) => {
        const t = CA.Data.techniques[id];
        CA.Touch.setCooldown("tech" + (i + 1), Math.max(0, h.techCd[i] / t.cooldown));
        CA.Touch.setDisabled("tech" + (i + 1), h.qi < t.qiCost);
      });
    },

    render(ctx) {
      ensureLayout();
      view.render(ctx, battle, layout);
      if (!CA.Touch.enabled && hintTime < 12 && !battle.result) {
        CA.Text.body(ctx, "WASD move  ·  J strike  ·  Space dodge  ·  K / L techniques", layout.W / 2, layout.H - 18,
          { size: 16, align: "center", alpha: Math.min(1, 12 - hintTime) * 0.8, panel: true });
      }
      const h = battle.hero;
      CA.Debug.line("hero " + Math.round(h.x) + "," + Math.round(h.y) + " " + h.state);
      CA.Debug.line("screen " + layout.W + "x" + layout.H);
    },
  };
})());
