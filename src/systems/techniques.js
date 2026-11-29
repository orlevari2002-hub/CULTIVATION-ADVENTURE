// Techniques the hero knows, which two are taken into fights, the
// cultivation method being practised, and mastery from use.
// State: CA.state.techniques = { known, equipped: [slot I, slot II], method, uses }.
// Pure logic; data in data/techniques.js.
CA.Techniques = (function () {
  const st = () => CA.state.techniques;
  const def = (id) => CA.Data.techniques[id];

  function known(type) {
    return st().known.filter((id) => def(id) && (!type || def(id).type === type));
  }
  function knows(id) { return st().known.indexOf(id) >= 0; }

  // Learn from a scroll. Returns false if already known.
  function learn(id) {
    if (knows(id) || !def(id)) return false;
    st().known.push(id);
    return true;
  }

  // Can the hero use it yet? (Techniques belong to realms.)
  function unlocked(id) {
    return CA.state.hero.realm >= (def(id).tier || 0);
  }

  // Put a technique into slot 0 or 1; if it sits in the other slot, swap.
  function equip(id, slot) {
    if (!unlocked(id)) return;
    const eq = st().equipped;
    const other = 1 - slot;
    if (eq[other] === id) eq[other] = eq[slot];
    eq[slot] = id;
  }

  function practise(id) {
    if (knows(id) && unlocked(id) && def(id).type === "method") st().method = id;
  }

  function method() { return def(st().method) || def("method_dust_road"); }

  // A multiplier from the practised method (1 when it has none).
  function effect(name) {
    const v = method().effects[name];
    return v === undefined ? 1 : v;
  }

  function maxMastery(id) {
    const m = def(id).maxMastery;
    return m === undefined ? CA.Data.mastery.maxLevel : m;
  }
  function masteryLevel(id) {
    const uses = st().uses[id] || 0;
    return Math.min(maxMastery(id), Math.floor(Math.sqrt(uses / CA.Data.mastery.usesPerLevel)));
  }
  function masteryMult(id) { return 1 + CA.Data.mastery.damagePerLevel * masteryLevel(id); }
  // Uses still needed for the next level (0 at the top).
  function toNextLevel(id) {
    if (masteryLevel(id) >= maxMastery(id)) return 0;
    const lv = masteryLevel(id) + 1;
    return lv * lv * CA.Data.mastery.usesPerLevel - (st().uses[id] || 0);
  }
  function recordUse(id) { st().uses[id] = (st().uses[id] || 0) + 1; }

  return { known, knows, learn, equip, practise, method, effect, masteryLevel, maxMastery, masteryMult, toNextLevel, recordUse, unlocked,
    get equipped() { return st().equipped; } };
})();
