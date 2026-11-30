// The game state: ONE plain, serializable object (CLAUDE.md §9).
// Everything needed to restore the game lives in CA.state; CA.Save stores it.
// Add new fields here with a default: old saves get them on load.
CA.State = (function () {
  const VERSION = 1;

  function newGame() {
    return {
      version: VERSION,
      savedAt: 0,             // ms; set on every save
      hero: {
        name: "Wen",          // default; the player will choose (CLAUDE.md §3)
        realm: 0,             // index into CA.Data.realms.list
        stage: 0,             // 0..3: Early, Middle, Late, Peak
        qi: 0,                // cultivation Qi in the current stage
        fails: 0,             // failed attempts at the current breakthrough
        backlashUntil: 0,     // time (ms) when breakthrough backlash ends
        injury: null,         // { stacks, until } after falling in a fight
        prepBonus: 0,         // extra breakthrough chance from Beast Cores
        meridians: "damaged", // meridian state (data/meridians.js)
      },
      inventory: {},          // item id -> count
      techniques: {
        known: ["tech_ember_palm", "tech_severing_crescent", "method_dust_road"],
        equipped: ["tech_ember_palm", "tech_severing_crescent"],
        method: "method_dust_road",
        uses: {},             // technique id -> times used in fights (mastery)
      },
      body: { realm: 0, stage: 0, temper: 0 },   // body cultivation
      world: {
        opened: {},           // "region:room" -> true for chests already opened
        visited: {},          // region id -> rooms seen (for the minimap)
        secrets: {},          // "region:room" -> true once its hidden cave is opened
        inheritances: {},     // inheritance id -> true once claimed
      },
      gear: {
        owned: { rusted_sword: 0 },  // item id -> upgrade level
        weapon: "rusted_sword",
        charm: null,
      },
    };
  }

  return { VERSION, newGame };
})();

CA.state = CA.State.newGame();
