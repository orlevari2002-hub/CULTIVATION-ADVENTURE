// The game state: ONE plain, serializable object (CLAUDE.md §9).
// Everything needed to restore the game lives in CA.state. Saving comes in
// build step 4; for now a new game starts on each load.
CA.State = (function () {
  const VERSION = 1;

  function newGame() {
    return {
      version: VERSION,
      hero: {
        name: "Wen",          // default; the player will choose (CLAUDE.md §3)
        realm: 0,             // index into CA.Data.realms.list
        stage: 0,             // 0..3: Early, Middle, Late, Peak
        qi: 0,                // cultivation Qi in the current stage
        fails: 0,             // failed attempts at the current breakthrough
        backlashUntil: 0,     // time (ms) when breakthrough backlash ends
      },
    };
  }

  return { VERSION, newGame };
})();

CA.state = CA.State.newGame();
