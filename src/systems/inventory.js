// The inventory: item counts in CA.state.inventory, and what using an item
// does. Pure logic, no drawing. Item numbers live in data/items.js.
CA.Inventory = (function () {
  const inv = () => CA.state.inventory;

  function count(id) { return inv()[id] || 0; }

  function add(id, n) {
    inv()[id] = count(id) + n;
  }

  function name(id, n) {
    const it = CA.Data.items[id];
    return n === 1 ? it.name : it.plural;
  }

  // Beast Core: +chance for the next breakthrough, up to a limit.
  // Not when it would do nothing: the bonus is at its limit, or the chance
  // is already as high as it can go (the cores would be wasted).
  function coreWouldHelp(hero) {
    const u = CA.Data.items.beast_core.use;
    return (hero.prepBonus || 0) < u.maxBonus - 1e-9 &&
      CA.Cultivation.chance(hero) < CA.Data.realms.maxChance - 1e-9;
  }
  function canUseCore(hero) {
    return count("beast_core") > 0 && coreWouldHelp(hero);
  }
  function useCore(hero) {
    if (!canUseCore(hero)) return false;
    const u = CA.Data.items.beast_core.use;
    inv().beast_core -= 1;
    hero.prepBonus = Math.min(u.maxBonus, (hero.prepBonus || 0) + u.breakthroughBonus);
    return true;
  }

  // Spirit Stone: a burst of Qi worth some minutes of the current flow.
  function canUseStone(hero, now) {
    return count("spirit_stone") > 0 && !CA.Cultivation.status(hero, now).full;
  }
  function useStone(hero, now) {
    if (!canUseStone(hero, now)) return 0;
    inv().spirit_stone -= 1;
    return CA.Cultivation.addSeconds(hero, CA.Data.items.spirit_stone.use.qiMinutes * 60, now);
  }

  return { count, add, name, canUseCore, coreWouldHelp, useCore, canUseStone, useStone };
})();
