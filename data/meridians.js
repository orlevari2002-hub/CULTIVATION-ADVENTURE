// The hero's meridians (CLAUDE.md §3). He starts with damaged ones: Qi
// flows slower and breakthroughs are riskier, so the other paths (body,
// gear, techniques, methods) matter. Mending them is a story arc for later:
// new states are added here and reached through the story.
//
// Realm Qi rates in data/realms.js are written for a HEALTHY body; the
// realm pacing in CLAUDE.md §4 (realm 1 ~30 min) is what the damaged hero
// gets, because data/realms.js rates are raised to make up for qiRate here.
CA.Data.meridians = {
  start: "damaged",
  states: {
    damaged: {
      name: "Damaged meridians",
      qiRate: 0.6,          // Qi flows at 60%
      chance: -0.10,        // breakthroughs are 10 points riskier
      desc: "Qi flow -40%, breakthroughs -10%",
    },
    // Later (story): "scarred", "mended", "reforged"...
  },
};
