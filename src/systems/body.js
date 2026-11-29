// Body cultivation: tempering, stages and realms of the body.
// State: CA.state.body = { realm, stage, temper }. Pure logic; data in data/body.js.
CA.Body = (function () {
  const D = () => CA.Data.body;
  const st = () => CA.state.body;

  function isPeak() { return st().stage === D().stages.length - 1; }
  function hasNext() { return !isPeak() || st().realm + 1 < D().list.length; }

  function cap() {
    const t = D().temper;
    return Math.round(t.base * Math.pow(t.stageGrowth, st().stage) * Math.pow(t.realmGrowth, st().realm));
  }

  function full() { return st().temper >= cap(); }

  // Add tempering. Stages advance on their own; at Peak it stops at the
  // cap until the body is broken into the next realm. Returns stages gained.
  function add(points) {
    let gained = 0;
    st().temper += points;
    while (st().temper >= cap() && !isPeak()) {
      st().temper -= cap();
      st().stage += 1;
      gained++;
    }
    if (isPeak() && st().temper > cap()) st().temper = cap();
    return gained;
  }

  function bloodNeeded() { return D().ascendBlood * (st().realm + 1); }

  function canAscend() {
    return isPeak() && full() && hasNext() && CA.Inventory.count("beast_blood") >= bloodNeeded();
  }

  function ascend() {
    if (!canAscend()) return false;
    CA.Inventory.add("beast_blood", -bloodNeeded());
    st().realm += 1; st().stage = 0; st().temper = 0;
    return true;
  }

  // Refine one Beast Blood into tempering.
  function canRefine() { return CA.Inventory.count("beast_blood") > 0 && !(isPeak() && full()); }
  function refine() {
    if (!canRefine()) return -1;
    CA.Inventory.add("beast_blood", -1);
    return add(D().bloodPoints);
  }

  // A multiplier from the body (hp, strike, guard).
  function effect(key) {
    const g = D().growth[key];
    if (!g) return 1;
    return Math.pow(g.realm, st().realm) * Math.pow(g.stage, st().stage);
  }

  function status() {
    const r = D().list[Math.min(st().realm, D().list.length - 1)];
    return {
      realmName: r.name, idea: r.idea, realmNumber: st().realm + 1,
      stageName: D().stages[st().stage], temper: st().temper, cap: cap(),
      fill: Math.min(1, st().temper / cap()), peak: isPeak(), full: full(), hasNext: hasNext(),
      bloodNeeded: bloodNeeded(), canAscend: canAscend(), canRefine: canRefine(),
    };
  }

  return { add, cap, full, canAscend, ascend, canRefine, refine, effect, status, bloodNeeded };
})();
