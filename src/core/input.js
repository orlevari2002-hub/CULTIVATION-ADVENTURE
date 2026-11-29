// Keyboard input, mapped to named ACTIONS.
//
// Game code never asks about raw keys, only about actions ("left", "dodge"),
// so keys can be remapped later in one place.
//
//   CA.Input.down("left")      -> true while held
//   CA.Input.pressed("dodge")  -> true only on the update tick it was pressed
CA.Input = (function () {
  const BINDINGS = {
    up:     ["KeyW", "ArrowUp"],
    down:   ["KeyS", "ArrowDown"],
    left:   ["KeyA", "ArrowLeft"],
    right:  ["KeyD", "ArrowRight"],
    dodge:  ["Space", "ShiftLeft", "ShiftRight"],
    attack: ["KeyJ"],
    tech1:  ["KeyK"],
    tech2:  ["KeyL"],
    confirm:["Enter"],
    back:   ["Escape"],
    debug:  ["Backquote", "F3"],
  };

  // code -> [action, ...]
  const keyToActions = {};
  for (const action in BINDINGS) {
    for (const code of BINDINGS[action]) {
      (keyToActions[code] = keyToActions[code] || []).push(action);
    }
  }

  const held = new Set();      // keys currently held
  const justPressed = new Set(); // actions pressed since the last update tick

  function onKeyDown(e) {
    const actions = keyToActions[e.code];
    if (!actions) return;
    e.preventDefault(); // stop arrows/space from scrolling, F3 from searching
    if (e.repeat) return;
    held.add(e.code);
    for (const a of actions) justPressed.add(a);
  }

  function onKeyUp(e) {
    held.delete(e.code);
  }

  // If the window loses focus we never get the keyup: release everything,
  // otherwise the hero keeps walking forever.
  function releaseAll() {
    held.clear();
    justPressed.clear();
  }

  function init() {
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", releaseAll);
  }

  function down(action) {
    for (const code of BINDINGS[action]) if (held.has(code)) return true;
    return false;
  }

  function pressed(action) {
    return justPressed.has(action);
  }

  // Called by the loop after each update tick.
  function endTick() {
    justPressed.clear();
  }

  return { BINDINGS, init, down, pressed, endTick, releaseAll };
})();
