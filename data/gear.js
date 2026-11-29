// Weapons and spirit charms (data only). One of each is equipped.
//
// effects: value at +0. perLevel: added per upgrade level.
//   Multipliers (1 = no change): strike (basic strike damage), reach (strike
//   range), hp, tech (technique damage), qiRate (Qi flow), qiRegen (Qi
//   refill in fights). Additions: combatQi (bigger Qi pool in fights).
// tier: the realm it belongs to; it only drops once the hero is there.
//   Like techniques, gear has an upgrade limit (maxLevel), and higher
//   realms hold stronger gear.
CA.Data.gear = {
  items: {
    rusted_sword: {
      type: "weapon", tier: 0, maxLevel: 5,
      name: "Rusted Iron Sword",
      desc: "Found in a ditch. It still cuts.",
      effects: { strike: 1 }, perLevel: { strike: 0.08 },
    },
    wolf_fang_blade: {
      type: "weapon", tier: 0, maxLevel: 5,
      name: "Wolf-Fang Blade",
      desc: "Ash Wolf teeth set in bone. Strikes hit harder.",
      effects: { strike: 1.25 }, perLevel: { strike: 0.08 },
    },
    ashwood_staff: {
      type: "weapon", tier: 0, maxLevel: 5,
      name: "Ashwood Staff",
      desc: "Longer reach; it carries Qi well, so techniques hit harder.",
      effects: { strike: 1.05, reach: 1.25, tech: 1.1 }, perLevel: { strike: 0.05, tech: 0.04 },
    },
    jade_pendant: {
      type: "charm", tier: 0, maxLevel: 5,
      name: "Cracked Jade Pendant",
      desc: "Qi flows a little easier near it.",
      effects: { qiRate: 1.1 }, perLevel: { qiRate: 0.04 },
    },
    boar_bone_talisman: {
      type: "charm", tier: 0, maxLevel: 5,
      name: "Boar-Bone Talisman",
      desc: "Carved from an Ironbristle's rib. More HP in fights.",
      effects: { hp: 1.15 }, perLevel: { hp: 0.05 },
    },
    ink_stone_bead: {
      type: "charm", tier: 0, maxLevel: 5,
      name: "Ink-Stone Bead",
      desc: "A deeper Qi pool in fights, and it refills faster.",
      effects: { combatQi: 20, qiRegen: 1.3 }, perLevel: { combatQi: 6, qiRegen: 0.1 },
    },
  },

  // Cost of each upgrade (to +1, +2, ...), for tier 0 gear. Higher tiers
  // multiply the counts by (tier + 1).
  upgradeCost: [
    { beast_core: 2 },
    { beast_core: 4 },
    { beast_core: 6, spirit_stone: 1 },
    { beast_core: 8, spirit_stone: 1 },
    { beast_core: 10, spirit_stone: 2 },
  ],

  // A piece the hero already owns drops as this instead.
  duplicate: { beast_core: 2 },
};
