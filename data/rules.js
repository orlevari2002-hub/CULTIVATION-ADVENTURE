// General game rules (data only). See CLAUDE.md §7.
CA.Data.rules = {
  // Saving and time away.
  autosaveSeconds: 30,
  offlineCapHours: 12,      // Qi gathered while away is capped at this much time

  // Death: nothing is lost, but the hero wakes with "Shattered Breath".
  shatteredBreath: {
    minutes: 10,            // first injury, in realm 1
    minutesPerRealm: 2,     // + this per realm above the first
    stackDuration: 1.5,     // each extra stack lasts this much longer
    maxStacks: 3,
    qiRate: [0.5, 0.4, 0.3],     // Qi rate multiplier at 1 / 2 / 3 stacks
    combat: [0.8, 0.7, 0.6],     // max HP and damage multiplier in fights
    meditationHealing: 3,   // the timer runs this many times faster while meditating
  },
};
