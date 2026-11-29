// Techniques and cultivation methods (data only).
//
// type "active": a combat technique; `kind` picks the behaviour in
//   battle.js; `accent` is a palette name (CLAUDE.md §2), red by default.
// type "method": a passive cultivation method; one is practised at a time.
//   Effects: qiRate (x Qi flow), breath (x focused-breathing bonus),
//   combat (x HP and damage in fights).
// `desc` is shown in the Techniques screen (keep it to one short line).
CA.Data.techniques = {
  tech_ember_palm: {
    type: "active",
    name: "Ember Palm",
    desc: "A close burst of fire-Qi. Breaks a beast's guard.",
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
    type: "active",
    name: "Severing Crescent",
    desc: "A flying blade of Qi that cuts through a line of foes.",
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
  tech_jade_ward: {
    type: "active",
    name: "Jade Ward",
    desc: "A shell of Qi for a moment: blocks every blow and throws attackers back.",
    button: "Ward",
    accent: "jade",
    kind: "ward",
    qiCost: 25,
    cooldown: 7,
    windup: 0.05,
    recovery: 0.12,
    duration: 1.6,
    knockback: 380,
    stagger: 0.6,         // extra seconds an attacker stays dazed
    assistRange: 0,
  },
  tech_azure_step: {
    type: "active",
    name: "Azure Step",
    desc: "A flash of movement that cuts everything in its path.",
    button: "Step",
    accent: "azure",
    kind: "dash",
    qiCost: 15,
    cooldown: 3,
    windup: 0.04,
    recovery: 0.1,
    speed: 720,
    duration: 0.22,
    damage: 14,
    knockback: 200,
    hitStop: 0.04,
    assistRange: 200,
  },

  // ---- cultivation methods (passive) ----
  method_dust_road: {
    type: "method",
    name: "Breath of the Dust Road",
    desc: "What every orphan learns: breathe, and endure.",
    effects: {},
  },
  method_ember_lung: {
    type: "method",
    name: "Ember Lung Sutra",
    desc: "Qi flow +25%.",
    effects: { qiRate: 1.25 },
  },
  method_still_water: {
    type: "method",
    name: "Still Water Canon",
    desc: "Qi flow +10%. Focused breathing gives double.",
    effects: { qiRate: 1.10, breath: 2 },
  },
  method_iron_marrow: {
    type: "method",
    name: "Iron Marrow Breathing",
    desc: "Qi flow +10%. +15% HP and damage in fights.",
    effects: { qiRate: 1.10, combat: 1.15 },
  },
};

// Mastery: every use of an active technique in a fight trains it. No cap.
// level = floor(sqrt(uses / usesPerLevel)); damage x (1 + damagePerLevel x level).
CA.Data.mastery = { usesPerLevel: 8, damagePerLevel: 0.08 };
