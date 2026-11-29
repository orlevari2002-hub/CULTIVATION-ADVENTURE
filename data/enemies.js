// Enemies (data only). `ai` picks the behaviour in src/combat/battle.js;
// `look` picks the drawing in src/render/.
CA.Data.enemies = {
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
    look: { type: "wolf", size: 1 },
  },
};

// Encounters: waves of enemies, one after another.
CA.Data.encounters = {
  ash_valley: {
    name: "Ash Valley",
    waves: [
      ["ash_wolf"],
      ["ash_wolf", "ash_wolf"],
      ["ash_wolf", "ash_wolf", "ash_wolf"],
    ],
  },
};
