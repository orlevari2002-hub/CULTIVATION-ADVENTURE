// Qi techniques (data only). `kind` picks the behaviour in battle.js.
// `accent` is a palette name (CLAUDE.md §2): red is the default for combat.
CA.Data.techniques = {
  tech_ember_palm: {
    name: "Ember Palm",
    button: "Palm",
    accent: "red",
    kind: "burst",        // a short cone right in front of the hero
    qiCost: 30,
    cooldown: 4,
    windup: 0.1,
    recovery: 0.22,
    range: 88,
    arc: 1.8,
    damage: 30,
    knockback: 460,
    breaksGuard: true,    // staggers even a crouching or charging beast
    hitStop: 0.11,
    assistRange: 160,
  },
  tech_severing_crescent: {
    name: "Severing Crescent",
    button: "Arc",
    accent: "indigo",
    kind: "projectile",   // a crescent of Qi that flies and cuts through
    qiCost: 20,
    cooldown: 2.2,
    windup: 0.08,
    recovery: 0.16,
    speed: 520,
    range: 400,
    radius: 16,
    damage: 16,
    knockback: 170,
    pierce: true,
    hitStop: 0.04,
    assistRange: 380,
  },
};
