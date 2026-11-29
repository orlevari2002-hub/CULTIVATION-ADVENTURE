// Realms and cultivation numbers (data only). See CLAUDE.md §4.
//
// Each realm has 4 sub-stages. The Qi needed to fill a stage is
//   realm.qiBase * stageGrowth ^ stageIndex
// and Qi gained per second while meditating is realm.qiRate.
// A breakthrough is tried by the player once the stage is full.
CA.Data.realms = {
  stages: ["Early", "Middle", "Late", "Peak"],
  stageGrowth: 1.45,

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

  list: [
    { id: "mortal_dust",        name: "Mortal Dust",        qiBase: 40,     qiRate: 1.0,
      idea: "An ordinary human. The body is all there is." },
    { id: "kindled_breath",     name: "Kindled Breath",     qiBase: 160,    qiRate: 2.6,
      idea: "The first spark of Qi is felt and held." },
    { id: "river_vein",         name: "River Vein",         qiBase: 640,    qiRate: 6.5,
      idea: "Qi flows through the meridians like a river." },
    { id: "stone_foundation",   name: "Stone Foundation",   qiBase: 2600,   qiRate: 16,
      idea: "Qi hardens into a solid base. Long life begins." },
    { id: "inner_sun",          name: "Inner Sun",          qiBase: 10500,  qiRate: 40,
      idea: "A burning core of Qi forms inside the body." },
    { id: "severed_shadow",     name: "Severed Shadow",     qiBase: 42000,  qiRate: 100,
      idea: "The spirit can leave the body for a short time." },
    { id: "mountain_sovereign", name: "Mountain Sovereign", qiBase: 170000, qiRate: 250,
      idea: "Qi shapes the land around the cultivator." },
    { id: "heavens_edge",       name: "Heaven's Edge",      qiBase: 690000, qiRate: 620,
      idea: "Touching the laws of heaven itself." },
    { id: "unbroken_sky",       name: "Unbroken Sky",       qiBase: 2800000, qiRate: 1550,
      idea: "The highest realm anyone in this world knows of." },
  ],
};
