// Combat numbers for the hero (data only, no logic). Distances in logical
// units (the screen's short side is 480), times in seconds.
CA.Data.combat = {
  hero: {
    hp: 100,
    radius: 13,
    speed: 165,
    hurtTime: 0.22,        // no control after being hit
    hurtInvuln: 0.6,       // can't be hit again right away
    qi: 100,               // Qi pool in battle
    qiStart: 50,
    qiRegen: 3,            // per second
    techniques: ["tech_ember_palm", "tech_severing_crescent"], // slots tech1, tech2
    attack: {
      damage: 12,
      range: 60,           // reach of the slash
      arc: 2.2,            // radians (about 125 degrees)
      windup: 0.06,
      active: 0.10,
      recovery: 0.18,
      knockback: 240,
      moveFactor: 0.3,     // movement speed while swinging
      assistRange: 150,    // auto-aim at the nearest enemy within this
      hitStop: 0.05,
    },
    dodge: {
      speed: 540,
      duration: 0.16,
      invuln: 0.22,        // i-frames, a bit longer than the dash itself
      cooldown: 0.45,
    },
  },
};
