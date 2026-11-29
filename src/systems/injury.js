// "Shattered Breath": the injury the hero wakes up with after falling in a
// fight (CLAUDE.md §7). Nothing is lost; instead, for a while, Qi flows more
// slowly, the hero is weaker in fights and cannot try a breakthrough.
// Dying again while injured adds a stack. Stored on the hero as
// { stacks, until } with `until` a real time in ms, so it heals offline too.
CA.Injury = (function () {
  const R = () => CA.Data.rules.shatteredBreath;

  function active(hero, now) {
    const inj = hero.injury;
    if (!inj || inj.until <= now) return null;
    const i = Math.min(inj.stacks, R().maxStacks) - 1;
    return {
      stacks: inj.stacks,
      left: (inj.until - now) / 1000,
      qiMult: R().qiRate[i],
      combatMult: R().combat[i],
    };
  }

  function apply(hero, now) {
    const cur = active(hero, now);
    const stacks = Math.min(R().maxStacks, cur ? cur.stacks + 1 : 1);
    const minutes = (R().minutes + R().minutesPerRealm * hero.realm) * Math.pow(R().stackDuration, stacks - 1);
    hero.injury = { stacks, until: now + minutes * 60000 };
    return { stacks, minutes };
  }

  // While meditating, the body mends faster: pull the end time closer.
  function heal(hero, dt, now) {
    if (!active(hero, now)) return;
    hero.injury.until -= dt * 1000 * (R().meditationHealing - 1);
  }

  return { active, apply, heal };
})();
