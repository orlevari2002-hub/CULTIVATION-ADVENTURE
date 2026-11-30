// Inheritances (data only): what the dead left for those who find them.
//
// Lore (Claude's decision, user agreed): centuries ago a wanderer was born
// with broken meridians, like the hero. They called him "the Cracked Vessel"
// and laughed; his real name is lost. He learned that a cracked vessel can't
// hold Qi in its channels, but the body around the cracks can: it soaks Qi
// up like dry earth, and lets it out all at once. He sealed what he learned
// in hidden caves, marked with a carved bowl split down the middle, so that
// only someone who searches the stone itself would find them.
// More of his caves (and other inheritances) come with later regions.
CA.Data.inheritances = {
  cracked_vessel_1: {
    name: "The Cracked Vessel, I",
    lore: [
      "A bowl split down the middle is carved above the bells.",
      "\"They said a cracked vessel holds nothing. They were wrong about where to pour.\"",
      "\"Let the Qi soak into the flesh around the cracks. Pain is how the body drinks.\"",
    ],
    reward: { technique: "method_cracked_vessel" },
  },
  cracked_vessel_2: {
    name: "The Cracked Vessel, II",
    lore: [
      "The same split bowl, cut deeper into the tomb wall.",
      "\"What the cracks have drunk, they can pour out. All of it, at once.\"",
      "\"Empty yourself, and let the world feel what you carried.\"",
    ],
    reward: { technique: "tech_overflowing_vessel" },
  },
};
