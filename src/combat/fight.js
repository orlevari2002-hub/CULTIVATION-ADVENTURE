// Glue shared by every scene that runs a fight (CLAUDE.md §9: systems don't
// draw; this connects the battle to the hero's state).
//
//   CA.Fight.mods(extra)       the hero's fighting strength from all sources
//   CA.Fight.input()           this tick's input for CA.Combat.update
//   CA.Fight.drain(battle)     hand loot, scrolls, gear, tempering and
//                              technique use to the hero, as it happens
//   CA.Fight.touchButtons() / CA.Fight.updateTouch(battle)
CA.Fight = (function () {
  function mods(extra) {
    const hero = CA.state.hero;
    // An injured hero fights weaker (Shattered Breath, CLAUDE.md §7).
    const inj = CA.Injury.active(hero, Date.now());
    const m = (inj ? inj.combatMult : 1) * CA.Cultivation.combatPower(hero) * CA.Techniques.effect("combat");
    const eq = CA.Techniques.equipped;
    return Object.assign({
      hp: m * CA.Gear.effect("hp") * CA.Body.effect("hp"),
      dmg: m,
      techniques: eq,
      techMult: eq.map((id) => CA.Techniques.masteryMult(id) * CA.Gear.effect("tech")),
      known: CA.state.techniques.known,
      realm: hero.realm,
      owned: Object.keys(CA.state.gear.owned),
      strike: CA.Gear.effect("strike") * CA.Body.effect("strike"),
      guard: CA.Body.effect("guard"),
      reach: CA.Gear.effect("reach"),
      combatQi: CA.Gear.effect("combatQi"),
      qiRegen: CA.Gear.effect("qiRegen"),
    }, extra);
  }

  function input() {
    return {
      move: CA.Input.axis(),
      attack: CA.Input.pressed("attack"),
      dodge: CA.Input.pressed("dodge"),
      tech1: CA.Input.pressed("tech1"),
      tech2: CA.Input.pressed("tech2"),
    };
  }

  // Everything won goes to the hero the moment it happens: nothing is lost,
  // even if the hero falls later.
  function drain(b) {
    let changed = false;
    if (b.newLoot.length) {
      for (const l of b.newLoot) CA.Inventory.add(l.item, l.n);
      b.newLoot.length = 0; changed = true;
    }
    if (b.newTemper > 0) {
      // Some methods let the body temper faster (e.g. the Cracked Vessel Sutra).
      const stages = CA.Body.add(b.newTemper * CA.Techniques.effect("temper"));
      b.newTemper = 0;
      if (stages > 0) {
        const bs = CA.Body.status();
        b.events.push({ type: "body", x: b.hero.x, y: b.hero.y, text: bs.realmName + " · " + bs.stageName });
        changed = true;
      }
    }
    if (b.newGear.length) {
      for (const id of b.newGear) CA.Gear.gain(id);
      b.newGear.length = 0; changed = true;
    }
    if (b.newScrolls.length) {
      for (const id of b.newScrolls) CA.Techniques.learn(id);
      b.newScrolls.length = 0; changed = true;
    }
    for (const ev of b.events) if (ev.type === "cast") CA.Techniques.recordUse(ev.id);
    if (changed) CA.Save.request();
  }

  function touchButtons() {
    const techs = CA.Techniques.equipped.map((id) => CA.Data.techniques[id]);
    CA.Touch.setButtons([
      "attack", "dodge",
      { action: "tech1", label: techs[0].button, accent: techs[0].accent },
      { action: "tech2", label: techs[1].button, accent: techs[1].accent },
    ]);
  }

  function updateTouch(b) {
    const d = CA.Data.combat.hero.dodge;
    const h = b.hero;
    CA.Touch.setCooldown("dodge", Math.max(0, h.dodgeCd / (d.duration + d.cooldown)));
    h.techniques.forEach((id, i) => {
      const t = CA.Data.techniques[id];
      CA.Touch.setCooldown("tech" + (i + 1), Math.max(0, h.techCd[i] / t.cooldown));
      CA.Touch.setDisabled("tech" + (i + 1), h.qi < t.qiCost);
    });
  }

  // Falling: nothing is lost, the hero wakes up injured (CLAUDE.md §7).
  function fall() {
    const f = CA.Injury.apply(CA.state.hero, Date.now());
    CA.Save.request();
    return f;
  }

  return { mods, input, drain, touchButtons, updateTouch, fall };
})();
