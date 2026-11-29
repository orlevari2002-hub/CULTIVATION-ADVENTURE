// Enemies (data only). `ai` picks the behaviour in src/combat/battle.js;
// `look` picks the drawing in src/render/.
CA.Data.enemies = {
  // Early-region beast: quick lunges, easy to read.
  ash_wolf: {
    name: "Ash Wolf",
    kind: "spirit beast",
    hp: 40,
    radius: 15,
    speed: 95,
    ai: "lunger",
    // Lunge attack: crouch (telegraph), leap in a straight line, then pant.
    attack: {
      range: 105,          // starts the wind-up from this far
      windup: 0.6,
      trackFor: 0.5,       // fraction of the wind-up that still turns to aim
      lungeSpeed: 470,
      lungeTime: 0.24,
      recovery: 0.75,      // open to punishment
      damage: 14,
      cooldown: [0.7, 1.6],
    },
    staggerTime: 0.18,
    qiOnHit: 6,
    tempering: 5,          // body tempering for the kill (data/body.js)
    drops: [
      { item: "beast_core", chance: 0.4, min: 1, max: 1 },
      { item: "beast_blood", chance: 0.25, min: 1, max: 1 },
      { item: "gear", chance: 0.05, pool: ["wolf_fang_blade"] },
    ],
    look: { type: "wolf", size: 0.95 },
  },

  // Heavy beast: slow, tough, a long charge across the field, then dazed.
  iron_boar: {
    name: "Ironbristle Boar",
    kind: "spirit beast",
    hp: 95,
    radius: 21,
    speed: 60,
    ai: "lunger",
    attack: {
      range: 270,
      windup: 0.95,
      trackFor: 0.7,
      lungeSpeed: 430,
      lungeTime: 0.8,
      recovery: 1.4,
      damage: 24,
      cooldown: [1.2, 2.2],
    },
    staggerTime: 0.12,
    qiOnHit: 5,
    tempering: 12,
    drops: [
      { item: "beast_core", chance: 1, min: 1, max: 2 },
      { item: "beast_blood", chance: 0.6, min: 1, max: 2 },
      { item: "gear", chance: 0.1, pool: ["boar_bone_talisman"] },
    ],
    look: { type: "boar", size: 1 },
  },

  // Rogue cultivator: keeps away and throws Qi darts.
  rogue_disciple: {
    name: "Rogue Disciple",
    kind: "cultivator",
    hp: 32,
    radius: 13,
    speed: 105,
    ai: "caster",
    attack: {
      keepAway: [150, 260],  // likes to stay this far from the hero
      range: 340,
      windup: 0.55,
      trackFor: 0.75,
      recovery: 0.45,
      cooldown: [1.5, 2.6],
      projectile: { speed: 290, radius: 7, damage: 11, range: 420 },
    },
    staggerTime: 0.25,
    qiOnHit: 7,
    tempering: 6,
    drops: [
      { item: "spirit_stone", chance: 0.35, min: 1, max: 1 },
      { item: "scroll", chance: 0.15 },   // a technique scroll (see scrollPool)
      { item: "gear", chance: 0.08, pool: ["ashwood_staff", "jade_pendant", "ink_stone_bead"] },
    ],
    look: { type: "figure", size: 0.7, tone: 0.3, hat: true },
  },
};

// Encounters: waves of enemies, one after another.
CA.Data.encounters = {
  ash_valley: {
    name: "Ash Valley",
    reward: { spirit_stone: 1 },   // for clearing every wave
    scrollChance: 0.5,             // chance of a scroll for clearing it, too
    // Scrolls that can be found here (techniques and cultivation methods).
    scrollPool: ["tech_jade_ward", "tech_azure_step", "tech_ember_rain", "method_ember_lung", "method_still_water", "method_iron_marrow"],
    waves: [
      ["ash_wolf"],
      ["ash_wolf", "ash_wolf"],
      ["rogue_disciple", "ash_wolf"],
      ["iron_boar"],
      ["iron_boar", "rogue_disciple", "ash_wolf"],
    ],
  },
};
