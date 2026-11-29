// Body cultivation (data only): the hero's "other way" (CLAUDE.md §3, §4).
// It does not use the meridians or Qi. The body is tempered by fighting:
// every strike, every wound, every kill, and by refining Beast Blood.
//
// Same shape as the Qi path (user's choice): 9 realms x 4 stages.
// Stages fill and advance on their own; stepping into a new body realm
// needs Beast Blood, refined all at once ("Break the Body"). No failure
// risk: the price is pain, paid in fights.
CA.Data.body = {
  stages: ["Early", "Middle", "Late", "Peak"],

  // Tempering needed to fill a stage: base x stageGrowth^stage x realmGrowth^realm.
  temper: { base: 120, stageGrowth: 1.45, realmGrowth: 6 },

  // Where tempering comes from (per event in a fight).
  sources: { strike: 1, hurt: 3 },   // kills: each enemy's own `tempering`
  bloodPoints: 25,                   // refining one Beast Blood
  ascendBlood: 3,                    // Beast Blood for a new realm: x (realm + 1)

  // What the body gives, per stage and per realm (multipliers).
  // guard is damage taken (lower is better).
  growth: {
    hp:     { stage: 1.06, realm: 1.5 },
    strike: { stage: 1.04, realm: 1.3 },
    guard:  { stage: 0.98, realm: 0.88 },
  },

  list: [
    { name: "Hardened Skin",       idea: "The skin learns to take a blow." },
    { name: "Corded Sinew",        idea: "Tendons like twisted rope." },
    { name: "Iron Bone",           idea: "Bones that bend blades." },
    { name: "Jade Marrow",         idea: "The marrow itself is refined." },
    { name: "Boiling Blood",       idea: "Blood hot enough to burn away poison." },
    { name: "Drumming Heart",      idea: "A heartbeat that shakes the ground." },
    { name: "Mountain Frame",      idea: "A body as heavy and patient as stone." },
    { name: "Undying Flesh",       idea: "Wounds close before they bleed." },
    { name: "Heaven-Forged Body",  idea: "A body even heaven's lightning cannot break." },
  ],
};
