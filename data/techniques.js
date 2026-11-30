// Techniques and cultivation methods (data only).
//
// type "active": a combat technique; `kind` picks the behaviour in
//   battle.js; `accent` is a palette name (CLAUDE.md §2), red by default.
// type "method": a passive cultivation method; one is practised at a time.
//   Effects: qiRate (x Qi flow), breath (x focused-breathing bonus),
//   combat (x HP and damage in fights), temper (x body tempering).
// `unique`: only from an inheritance (data/inheritances.js), never a scroll;
//   unknown unique ones stay hidden in the Techniques screen.
// `desc` is shown in the Techniques screen (keep it to one short line).
// `tier`: the realm (0 = Mortal Dust, 1 = Kindled Breath, ...) needed to use
//   it. Its scroll only turns up once the hero has reached that realm.
//   Stronger techniques belong to higher realms.
CA.Data.techniques = {
  tech_ember_palm: {
    type: "active",
    tier: 0,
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
    tier: 0,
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
    tier: 0,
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
    tier: 0,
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
  tech_ember_rain: {
    type: "active",
    tier: 1,
    name: "Scattered Ember Rain",
    desc: "Five embers of Qi fanned out at once. Kindled Breath and above.",
    button: "Rain",
    accent: "red",
    kind: "projectile",
    count: 5,
    spread: 0.9,          // radians between the outer embers
    qiCost: 35,
    cooldown: 5,
    windup: 0.12,
    recovery: 0.2,
    speed: 480,
    range: 340,
    radius: 13,
    damage: 22,
    knockback: 220,
    pierce: false,
    hitStop: 0.05,
    assistRange: 340,
  },
  // Inheritance of the Cracked Vessel, II (data/inheritances.js): spends all
  // the Qi you hold in one burst around you; the more Qi, the harder it hits.
  tech_overflowing_vessel: {
    type: "active",
    tier: 1,
    unique: true,         // only from its inheritance, never a scroll
    name: "Overflowing Vessel",
    desc: "Pour out ALL your Qi in a burst around you. More Qi, more harm.",
    button: "Pour",
    accent: "red",
    kind: "nova",
    qiCost: 40,           // the least it needs; it spends everything
    spendAll: true,
    perQi: 0.8,           // extra damage per point of Qi spent
    cooldown: 8,
    windup: 0.18,
    recovery: 0.25,
    range: 125,
    damage: 25,
    knockback: 480,
    breaksGuard: true,
    hitStop: 0.14,
    assistRange: 0,
  },

  // ---- cultivation methods (passive) ----
  method_dust_road: {
    type: "method",
    tier: 0,
    name: "Breath of the Dust Road",
    desc: "What every orphan learns: breathe, and endure.",
    effects: {},
  },
  method_ember_lung: {
    type: "method",
    tier: 0,
    name: "Ember Lung Sutra",
    desc: "Qi flow +25%.",
    effects: { qiRate: 1.25 },
  },
  method_still_water: {
    type: "method",
    tier: 0,
    name: "Still Water Canon",
    desc: "Qi flow +10%. Focused breathing gives double.",
    effects: { qiRate: 1.10, breath: 2 },
  },
  // Inheritance of the Cracked Vessel, I: Qi soaks into the body.
  method_cracked_vessel: {
    type: "method",
    tier: 0,
    unique: true,
    name: "Cracked Vessel Sutra",
    desc: "Qi flow +20%. The body tempers 50% faster.",
    effects: { qiRate: 1.2, temper: 1.5 },
  },
  method_iron_marrow: {
    type: "method",
    tier: 0,
    name: "Iron Marrow Breathing",
    desc: "Qi flow +10%. +15% HP and damage in fights.",
    effects: { qiRate: 1.10, combat: 1.15 },
  },
};

// Mastery: every use of an active technique in a fight trains it, up to
// maxLevel (a technique may set its own `maxMastery`). Real growth beyond
// that comes from stronger techniques of higher realms (user's decision).
// level = floor(sqrt(uses / usesPerLevel)); damage x (1 + damagePerLevel x level).
CA.Data.mastery = { usesPerLevel: 8, damagePerLevel: 0.08, maxLevel: 5 };
