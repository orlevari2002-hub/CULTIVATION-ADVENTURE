// Saving and loading (CLAUDE.md §7).
//
// Where the save lives:
// - In the Claude app: the artifact's `db`, in the player's own private
//   document (data/users/<id>/save). It follows the player between their
//   phone and their computer.
// - A copy also goes to localStorage, as a fallback for when the store
//   can't be reached (and for local testing). On load the newer copy wins.
//
// A save is CA.state as JSON, with `version` and `savedAt`. Old versions are
// upgraded by MIGRATIONS, step by step; never break an old save.
//
//   await CA.Save.init()      -> { state, away } (away = seconds offline, or 0)
//   CA.Save.request()         save soon (coalesced; one write at a time)
//   CA.Save.status            "cloud" | "local" | "none"
CA.Save = (function () {
  const LOCAL_KEY = "cultivation-adventure-save";
  const device = Math.random().toString(36).slice(2);  // this page load

  // version N -> N+1 upgrades. Add one whenever the state shape changes.
  const MIGRATIONS = {
    // 1: (s) => { s.hero.newField = 0; s.version = 2; return s; },
  };

  let doc = null;            // db document for this player, if any
  let status = "none";
  let writing = false;
  let again = false;
  let lastSavedAt = 0;
  let onRemote = null;       // callback when another device saved newer progress

  function migrate(s) {
    if (!s || typeof s !== "object" || !s.hero) return null;
    while (s.version < CA.State.VERSION) {
      const step = MIGRATIONS[s.version];
      if (!step) return null;
      s = step(s);
    }
    // Fill in fields that newer code expects, at any depth, so a save made
    // before a feature existed never breaks (e.g. world.secrets).
    return withDefaults(CA.State.newGame(), s);
  }

  // Saved values win; missing keys come from the defaults. Only plain
  // objects are merged: arrays and values are taken as saved.
  function withDefaults(def, saved) {
    if (!isPlain(def) || !isPlain(saved)) return saved === undefined ? def : saved;
    const out = Object.assign({}, def);
    for (const k in saved) out[k] = k in def ? withDefaults(def[k], saved[k]) : saved[k];
    return out;
  }
  function isPlain(v) { return v !== null && typeof v === "object" && !Array.isArray(v); }

  function readLocal() {
    try {
      const raw = localStorage.getItem(LOCAL_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }

  function writeLocal(s) {
    try { localStorage.setItem(LOCAL_KEY, JSON.stringify(s)); return true; } catch (e) { return false; }
  }

  function localWorks() {
    try { localStorage.setItem(LOCAL_KEY + "-test", "1"); localStorage.removeItem(LOCAL_KEY + "-test"); return true; }
    catch (e) { return false; }
  }

  function withTimeout(promise, ms) {
    return Promise.race([promise, new Promise((res) => setTimeout(() => res(null), ms))]);
  }

  async function connectCloud() {
    if (!window.claude || !window.claude.use) return null;
    try {
      const [db, user] = await Promise.all([window.claude.use("db"), window.claude.use("user")]);
      if (!db || !user) return null;
      const id = await user.id();
      if (!id) return null;
      return db.doc("data/users/" + id + "/save");
    } catch (e) { return null; }
  }

  // Play through the time the game was closed, a minute at a time so timers
  // (backlash, injury) run out on the way. Capped (data/rules.js).
  function catchUp(state, now) {
    if (!state.savedAt) return 0;
    const cap = CA.Data.rules.offlineCapHours * 3600;
    const away = Math.max(0, Math.min(cap, (now - state.savedAt) / 1000));
    let t = state.savedAt, left = away;
    while (left > 0) {
      const step = Math.min(60, left);
      t += step * 1000;
      CA.Cultivation.tick(state.hero, step, t);
      left -= step;
    }
    return away;
  }

  let away = 0;
  async function init() {
    doc = await withTimeout(connectCloud(), 10000);
    let cloud = null;
    if (doc) {
      try {
        const snap = await withTimeout(doc.get(), 10000);
        if (snap) { cloud = snap.exists ? snap.data() : null; status = "cloud"; }
        else doc = null; // store not answering: carry on with the local copy
      } catch (e) { doc = null; }
    }
    if (!doc) status = localWorks() ? "local" : "none";

    const local = readLocal();
    const pick = [cloud, local].filter((s) => s && s.hero)
      .sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0))[0];
    const state = migrate(pick ? JSON.parse(JSON.stringify(pick)) : null) || CA.State.newGame();
    CA.state = state; // before catching up: Qi flow reads the practised method from CA.state
    away = pick ? catchUp(state, Date.now()) : 0;
    lastSavedAt = state.savedAt || 0;
    if (doc) watchOtherDevices();
    return { state, away };
  }

  // If the game is open on the phone and the computer, a save from the other
  // one that is newer than ours replaces our state (no progress lost when
  // switching devices).
  function watchOtherDevices() {
    doc.onSnapshot((snap) => {
      if (!snap.exists || snap.metadata.hasPendingWrites) return;
      const s = snap.data();
      if (!s || s.device === device || (s.savedAt || 0) <= lastSavedAt) return;
      const state = migrate(JSON.parse(JSON.stringify(s)));
      if (!state) return;
      CA.state = state;
      catchUp(state, Date.now());
      lastSavedAt = s.savedAt;
      if (onRemote) onRemote();
    }, () => { /* listener ended: saving still works */ });
  }

  async function write() {
    if (writing) { again = true; return; }
    writing = true;
    do {
      again = false;
      const now = Date.now();
      CA.state.savedAt = now;
      CA.state.device = device;
      lastSavedAt = now;
      const copy = JSON.parse(JSON.stringify(CA.state));
      writeLocal(copy);
      if (doc) {
        try { await doc.set(copy); status = "cloud"; }
        catch (e) {
          if (e && e.code === "unavailable") again = true; // retry once soon
          else { doc = null; status = "local"; }
        }
      } else {
        status = localWorks() ? "local" : "none";
      }
    } while (again);
    writing = false;
  }

  let timer = null;
  function request() {
    if (timer) return;
    timer = setTimeout(() => { timer = null; write(); }, 300);
  }

  function startAutosave() {
    setInterval(write, CA.Data.rules.autosaveSeconds * 1000);
    // Best effort when the app goes to the background or closes.
    document.addEventListener("visibilitychange", () => { if (document.hidden) write(); });
    window.addEventListener("pagehide", () => write());
  }

  return {
    init, request, write, startAutosave, migrate,
    set onRemote(fn) { onRemote = fn; },
    get status() { return status; },
    get away() { return away; },  // seconds of Qi caught up at load
  };
})();
