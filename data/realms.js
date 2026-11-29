// Realms and cultivation numbers (data only). See CLAUDE.md §4.
//
// Each realm has 4 sub-stages. The Qi needed to fill a stage is
//   realm.qiBase * stageGrowth ^ stageIndex
// and Qi gained per second while meditating is realm.qiRate.
// A breakthrough is tried by the player once the stage is full.
CA.Data.realms = {
  stages: ["Early", "Middle", "Late", "Peak"],
  stageGrowth: 1.45,

  // The hero's HP and damage in fights grow with cultivation:
  // x combatPerStage for each sub-stage, x combatPerRealm for each realm.
  combatPerStage: 1.08,
  combatPerRealm: 1.6,

  // Breakthrough odds. A minor breakthrough moves to the next sub-stage;
  // a major one (from Peak) enters the next realm.
  minorChance: 0.85,
  majorChance: 0.55,
  failBonus: 0.08,        // each failure here adds this to the next try
  maxChance: 0.97,

  // What a failed attempt costs ("Backlash"): lost Qi and a short period
  // of weaker, disturbed breathing with no new attempts.
  failure: {
    qiLoss: 0.35,         // fraction of the stage's Qi lost
    backlash: 30,         // seconds
    backlashMajor: 60,
    backlashQiRate: 0.5,  // Qi rate multiplier while it lasts
  },

  // Focused breathing in the meditation scene: tap at the top of a breath.
  breath: {
    period: 4.2,          // seconds for one full breath
    window: 0.32,         // seconds around the peak that count
    bonusSeconds: 5,      // a good breath is worth this many seconds of Qi
    streakBonus: 0.25,    // +25% per breath in a row ...
    maxStreak: 4,         // ... up to this many
  },

  // Pacing: a game to play for years. Time to clear a whole realm with
  // nothing but idle meditation (Qi rate x3 per realm; Qi needed per realm
  // = qiBase x 7.07 over its 4 stages):
  //   1 Mortal Dust ~30 min     4 Stone Foundation ~1 day    7 Mountain Sovereign ~6 weeks
  //   2 Kindled Breath ~1.5 h   5 Inner Sun ~4 days          8 Heaven's Edge ~4 months
  //   3 River Vein ~3 h         6 Severed Shadow ~2 weeks    9 Unbroken Sky ~1 year
  // (Times are for the hero WITH his damaged meridians, Qi flow x0.6: the
  // qiRate values below are for a healthy body. See data/meridians.js.)
  // Adventure, techniques, items and body cultivation multiply the Qi rate
  // and speed this up; new realms past the ninth can be added later.
  list: [
    { id: "mortal_dust",        name: "Mortal Dust",        qiBase: 255,        qiRate: 1.667,
      idea: "An ordinary human. The body is all there is." },
    { id: "kindled_breath",     name: "Kindled Breath",     qiBase: 2290,       qiRate: 5,
      idea: "The first spark of Qi is felt and held." },
    { id: "river_vein",         name: "River Vein",         qiBase: 13700,      qiRate: 15,
      idea: "Qi flows through the meridians like a river." },
    { id: "stone_foundation",   name: "Stone Foundation",   qiBase: 330000,     qiRate: 45,
      idea: "Qi hardens into a solid base. Long life begins." },
    { id: "inner_sun",          name: "Inner Sun",          qiBase: 3960000,    qiRate: 135,
      idea: "A burning core of Qi forms inside the body." },
    { id: "severed_shadow",     name: "Severed Shadow",     qiBase: 41600000,   qiRate: 405,
      idea: "The spirit can leave the body for a short time." },
    { id: "mountain_sovereign", name: "Mountain Sovereign", qiBase: 374000000,  qiRate: 1215,
      idea: "Qi shapes the land around the cultivator." },
    { id: "heavens_edge",       name: "Heaven's Edge",      qiBase: 3200000000, qiRate: 3645,
      idea: "Touching the laws of heaven itself." },
    { id: "unbroken_sky",       name: "Unbroken Sky",       qiBase: 29300000000, qiRate: 10935,
      idea: "The highest realm anyone in this world knows of." },
  ],
};
