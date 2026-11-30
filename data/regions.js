// Regions to explore (data only). A region is a small map of rooms (screens)
// on a grid. Walk off an edge through an open path to reach the next room.
//
// region: { name, tier (realm needed), difficulty (enemy HP and damage),
//   lootMult, start (room id), scrollPool, rooms }
// room: { name, x, y (grid position, for the minimap), exits: { n, s, e, w }
//   (room ids, or "_home" to go back to meditation), waves (lists of enemy
//   ids, fought in order; the paths stay closed until they are beaten),
//   chest: { x, y (0..1 of the arena), loot }, shrine: true (rest: heals),
//   secret: { x, y, to } (a hollow-sounding stone: strike it to open a hidden
//   cave, room `to`) }
// Hidden rooms: { hidden: true, back: { x, y } (the way out, to the room
//   that holds the secret), trial: { type: "bells", bells: [{x, y}...],
//   length } or { type: "waves" } (beat the room's waves), inheritance: id }
// Chests open once, forever; secrets stay found; inheritances are claimed
// once. Enemies return each time you set out.
CA.Data.chests = {
  small: { items: [{ item: "beast_core", min: 1, max: 2 }, { item: "beast_blood", min: 1, max: 2 }],
           scroll: 0.2, gear: { chance: 0.15, pool: ["wolf_fang_blade", "jade_pendant"] } },
  hidden: { items: [{ item: "spirit_stone", min: 1, max: 1 }, { item: "beast_core", min: 2, max: 3 }],
            scroll: 0.5, gear: { chance: 0.3, pool: ["ashwood_staff", "ink_stone_bead", "boar_bone_talisman"] } },
  den: { items: [{ item: "spirit_stone", min: 1, max: 2 }, { item: "beast_blood", min: 2, max: 4 }, { item: "beast_core", min: 2, max: 4 }],
         scroll: 0.6, gear: { chance: 0.4, pool: ["wolf_fang_blade", "boar_bone_talisman", "ashwood_staff"] } },
};

CA.Data.regions = {
  ash_valley: {
    name: "Ash Valley",
    desc: "Grey grass and old bones below the cliffs. Wolves, boars and outcasts.",
    tier: 0, difficulty: 1, lootMult: 1,
    start: "trailhead",
    scrollPool: ["tech_jade_ward", "tech_azure_step", "tech_ember_rain", "method_ember_lung", "method_still_water", "method_iron_marrow"],
    rooms: {
      trailhead:   { name: "Trailhead", x: 0, y: 1, exits: { w: "_home", e: "grey_meadow" }, waves: [], shrine: true },
      grey_meadow: { name: "Grey Meadow", x: 1, y: 1, exits: { w: "trailhead", e: "bone_ford", n: "wolf_rise" },
                     waves: [["ash_wolf", "ash_wolf"]] },
      wolf_rise:   { name: "Wolf Rise", x: 1, y: 0, exits: { s: "grey_meadow", e: "outcast_camp" },
                     waves: [["ash_wolf"], ["ash_wolf", "ash_wolf"]], chest: { x: 0.2, y: 0.35, loot: "small" },
                     secret: { x: 0.12, y: 0.75, to: "echo_cave" } },
      echo_cave:   { name: "Cave of Echoes", x: 0, y: 0, hidden: true, exits: {}, waves: [],
                     back: { x: 0.08, y: 0.55 },
                     trial: { type: "bells", length: 4, bells: [{ x: 0.3, y: 0.3 }, { x: 0.7, y: 0.3 }, { x: 0.3, y: 0.75 }, { x: 0.7, y: 0.75 }] },
                     inheritance: "cracked_vessel_1" },
      outcast_camp:{ name: "Outcast Camp", x: 2, y: 0, exits: { w: "wolf_rise", s: "bone_ford" },
                     waves: [["rogue_disciple", "rogue_disciple"], ["rogue_disciple", "ash_wolf"]], chest: { x: 0.8, y: 0.3, loot: "hidden" } },
      bone_ford:   { name: "Bone Ford", x: 2, y: 1, exits: { w: "grey_meadow", n: "outcast_camp", e: "boar_hollow" },
                     waves: [["iron_boar"]] },
      boar_hollow: { name: "Boar Hollow", x: 3, y: 1, exits: { w: "bone_ford" },
                     waves: [["iron_boar", "ash_wolf"], ["iron_boar", "rogue_disciple", "ash_wolf"]], chest: { x: 0.85, y: 0.6, loot: "den" } },
    },
  },
  red_pine_ridge: {
    name: "Red Pine Ridge",
    desc: "Wind-bent pines and steep stone. The same beasts, but older and meaner.",
    tier: 1, difficulty: 2.6, lootMult: 2,
    start: "pine_gate",
    scrollPool: ["tech_ember_rain", "tech_jade_ward", "tech_azure_step", "method_ember_lung", "method_still_water", "method_iron_marrow"],
    rooms: {
      pine_gate:   { name: "Pine Gate", x: 0, y: 0, exits: { w: "_home", e: "needle_slope" }, waves: [], shrine: true },
      needle_slope:{ name: "Needle Slope", x: 1, y: 0, exits: { w: "pine_gate", e: "split_rock", s: "resin_pool" },
                     waves: [["ash_wolf", "ash_wolf", "ash_wolf"]] },
      resin_pool:  { name: "Resin Pool", x: 1, y: 1, exits: { n: "needle_slope", e: "hermit_ruin" },
                     waves: [["rogue_disciple", "iron_boar"]], chest: { x: 0.25, y: 0.7, loot: "small" } },
      split_rock:  { name: "Split Rock", x: 2, y: 0, exits: { w: "needle_slope", s: "hermit_ruin" },
                     waves: [["iron_boar", "iron_boar"]] },
      hermit_ruin: { name: "Hermit's Ruin", x: 2, y: 1, exits: { w: "resin_pool", n: "split_rock", e: "high_den" },
                     waves: [["rogue_disciple", "rogue_disciple", "rogue_disciple"]], chest: { x: 0.5, y: 0.3, loot: "hidden" },
                     secret: { x: 0.85, y: 0.2, to: "vessel_tomb" } },
      vessel_tomb: { name: "Tomb of the Split Bowl", x: 3, y: 0, hidden: true, exits: {},
                     waves: [["ash_wolf", "ash_wolf", "rogue_disciple"], ["iron_boar", "iron_boar"], ["iron_boar", "rogue_disciple", "rogue_disciple", "ash_wolf"]],
                     back: { x: 0.08, y: 0.55 },
                     trial: { type: "waves" }, inheritance: "cracked_vessel_2" },
      high_den:    { name: "High Den", x: 3, y: 1, exits: { w: "hermit_ruin" },
                     waves: [["iron_boar", "ash_wolf", "ash_wolf"], ["iron_boar", "iron_boar", "rogue_disciple"]], chest: { x: 0.85, y: 0.5, loot: "den" } },
    },
  },
};
