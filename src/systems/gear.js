// Gear: which weapons and charms the hero owns, their upgrade levels, what
// is equipped, and the combined effect. State: CA.state.gear =
// { owned: { id: level }, weapon, charm }. Pure logic; data in data/gear.js.
CA.Gear = (function () {
  const st = () => CA.state.gear;
  const def = (id) => CA.Data.gear.items[id];
  const ADDITIVE = { combatQi: true };

  function owns(id) { return st().owned[id] !== undefined; }
  function level(id) { return st().owned[id] || 0; }
  function unlocked(id) { return CA.state.hero.realm >= (def(id).tier || 0); }

  function gain(id) {
    if (owns(id)) return false;
    st().owned[id] = 0;
    return true;
  }

  function equip(id) {
    if (!owns(id) || !unlocked(id)) return;
    st()[def(id).type] = id;
  }
  function unequip(type) { st()[type] = null; }
  function equipped(type) { return st()[type]; }

  // One item's value for an effect key at its current level.
  function itemEffect(id, key) {
    const d = def(id);
    if (d.effects[key] === undefined && (d.perLevel || {})[key] === undefined) return ADDITIVE[key] ? 0 : 1;
    const base = d.effects[key] !== undefined ? d.effects[key] : (ADDITIVE[key] ? 0 : 1);
    return base + ((d.perLevel || {})[key] || 0) * level(id);
  }

  // Combined effect of everything equipped.
  function effect(key) {
    let v = ADDITIVE[key] ? 0 : 1;
    for (const type of ["weapon", "charm"]) {
      const id = st()[type];
      if (!id || !def(id)) continue;
      v = ADDITIVE[key] ? v + itemEffect(id, key) : v * itemEffect(id, key);
    }
    return v;
  }

  function upgradeCost(id) {
    const lv = level(id), d = def(id);
    if (lv >= d.maxLevel) return null;
    const base = CA.Data.gear.upgradeCost[Math.min(lv, CA.Data.gear.upgradeCost.length - 1)];
    const cost = {};
    for (const k in base) cost[k] = base[k] * ((d.tier || 0) + 1);
    return cost;
  }

  function canUpgrade(id) {
    const cost = upgradeCost(id);
    if (!cost || !owns(id)) return false;
    for (const k in cost) if (CA.Inventory.count(k) < cost[k]) return false;
    return true;
  }

  function upgrade(id) {
    if (!canUpgrade(id)) return false;
    const cost = upgradeCost(id);
    for (const k in cost) CA.Inventory.add(k, -cost[k]);
    st().owned[id] = level(id) + 1;
    return true;
  }

  // "+15% strike damage, +25% reach" for the screen.
  function describe(id) {
    const d = def(id);
    const keys = Object.keys(Object.assign({}, d.effects, d.perLevel));
    const names = { strike: "strike damage", reach: "strike reach", hp: "HP", tech: "technique damage",
      qiRate: "Qi flow", qiRegen: "Qi refill", combatQi: "Qi pool" };
    const parts = [];
    for (const k of keys) {
      const v = itemEffect(id, k);
      if (ADDITIVE[k]) { if (v) parts.push("+" + Math.round(v) + " " + names[k]); }
      else if (Math.abs(v - 1) > 1e-9) parts.push((v > 1 ? "+" : "") + Math.round((v - 1) * 100) + "% " + names[k]);
    }
    return parts.join(", ");
  }

  return { owns, level, unlocked, gain, equip, unequip, equipped, effect, itemEffect, upgradeCost, canUpgrade, upgrade, describe };
})();
