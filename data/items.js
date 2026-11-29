// Items (data only). For now: materials brought back from adventure that
// help cultivation, the things idle meditation alone can't give.
CA.Data.items = {
  beast_core: {
    name: "Beast Core",
    plural: "Beast Cores",
    // Steadies the next breakthrough: +5% each, up to +30% in total.
    use: { breakthroughBonus: 0.05, maxBonus: 0.30 },
  },
  beast_blood: {
    name: "Beast Blood",
    plural: "Beast Blood",
    // Refined into body tempering (data/body.js), and needed to break the
    // body into a new realm.
  },
  spirit_stone: {
    name: "Spirit Stone",
    plural: "Spirit Stones",
    rare: true,
    // Absorbing one gives this many minutes of your current Qi flow at once.
    use: { qiMinutes: 10 },
  },
};
