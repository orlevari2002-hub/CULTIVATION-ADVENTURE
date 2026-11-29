// Cultivation: Qi over time, sub-stages, realms and breakthroughs.
// Pure logic on CA.state.hero (no drawing). Numbers come from data/realms.js.
//
//   CA.Cultivation.tick(hero, dt, now)        Qi flows in (dt in seconds)
//   CA.Cultivation.attempt(hero, rng, now)    -> { ok, major, ... }
//   CA.Cultivation.status(hero, now)          everything a screen needs to show
CA.Cultivation = (function () {
  const R = () => CA.Data.realms;

  function realm(hero) {
    return R().list[Math.min(hero.realm, R().list.length - 1)];
  }

  function isLastStage(hero) {
    return hero.stage === R().stages.length - 1;
  }

  // The Qi needed to fill the current sub-stage.
  function cap(hero) {
    return Math.round(realm(hero).qiBase * Math.pow(R().stageGrowth, hero.stage));
  }

  function backlashLeft(hero, now) {
    return Math.max(0, (hero.backlashUntil || 0) - now) / 1000;
  }

  function rate(hero, now) {
    let r = realm(hero).qiRate * meridians(hero).qiRate * CA.Techniques.effect("qiRate") * CA.Gear.effect("qiRate");
    if (backlashLeft(hero, now) > 0) r *= R().failure.backlashQiRate;
    const inj = CA.Injury.active(hero, now);
    if (inj) r *= inj.qiMult;
    return r;
  }

  function isFull(hero) {
    return hero.qi >= cap(hero);
  }

  // Is there a realm after this one? (No hard cap in code: add realms in data.)
  function hasNext(hero) {
    return !isLastStage(hero) || hero.realm + 1 < R().list.length;
  }

  // The hero's meridian state (data/meridians.js): damaged at the start.
  function meridians(hero) {
    const M = CA.Data.meridians;
    return M.states[hero.meridians] || M.states[M.start];
  }

  function chance(hero) {
    const base = (isLastStage(hero) ? R().majorChance : R().minorChance) + (meridians(hero).chance || 0);
    return Math.max(0.05, Math.min(R().maxChance, base + hero.fails * R().failBonus + (hero.prepBonus || 0)));
  }

  // How strong the hero is in a fight, from cultivation alone.
  function combatPower(hero) {
    return Math.pow(R().combatPerRealm, hero.realm) * Math.pow(R().combatPerStage, hero.stage);
  }

  function canAttempt(hero, now) {
    return isFull(hero) && hasNext(hero) && backlashLeft(hero, now) === 0 && !CA.Injury.active(hero, now);
  }

  // Qi flows in. It stops at the cap: you must break through to go on.
  function tick(hero, dt, now) {
    if (hero.qi > cap(hero)) hero.qi = cap(hero);
    if (isFull(hero)) return 0;
    const gain = Math.min(cap(hero) - hero.qi, rate(hero, now) * dt);
    hero.qi += gain;
    return gain;
  }

  // A bonus of "seconds' worth" of Qi (focused breathing, rewards).
  function addSeconds(hero, seconds, now) {
    return tick(hero, seconds, now);
  }

  function attempt(hero, rng, now) {
    if (!canAttempt(hero, now)) return { ok: false, blocked: true };
    const major = isLastStage(hero);
    const p = chance(hero);
    const roll = rng.next();
    const fromName = realm(hero).name;
    if (roll < p) {
      hero.qi = 0;
      hero.fails = 0;
      hero.prepBonus = 0;
      if (major) { hero.realm += 1; hero.stage = 0; } else { hero.stage += 1; }
      return { ok: true, major, chance: p, realmName: realm(hero).name, stageName: R().stages[hero.stage], fromName };
    }
    const f = R().failure;
    const lost = Math.round(cap(hero) * f.qiLoss);
    hero.qi = Math.max(0, hero.qi - lost);
    hero.fails += 1;
    hero.prepBonus = 0; // the cores were spent either way
    hero.backlashUntil = now + (major ? f.backlashMajor : f.backlash) * 1000;
    return { ok: false, major, chance: p, lost, backlash: major ? f.backlashMajor : f.backlash };
  }

  function status(hero, now) {
    const c = cap(hero);
    return {
      realmName: realm(hero).name,
      realmIdea: realm(hero).idea,
      stageName: R().stages[hero.stage],
      realmNumber: hero.realm + 1,
      qi: hero.qi, cap: c, fill: Math.min(1, hero.qi / c),
      rate: rate(hero, now),
      full: isFull(hero),
      major: isLastStage(hero),
      chance: chance(hero),
      canAttempt: canAttempt(hero, now),
      hasNext: hasNext(hero),
      backlash: backlashLeft(hero, now),
      injury: CA.Injury.active(hero, now),
      prepBonus: hero.prepBonus || 0,
      power: combatPower(hero),
      meridians: meridians(hero),
    };
  }

  return { tick, addSeconds, attempt, status, cap, chance, rate, combatPower, meridians };
})();
