// Keyboard (and virtual touch) input, mapped to named ACTIONS.
//
// Game code never asks about raw keys, only about actions ("left", "dodge"),
// so keys can be remapped later in one place.
//
//   CA.Input.down("left")      -> true while held
//   CA.Input.pressed("dodge")  -> true only on the update tick it was pressed
//   CA.Input.axis()            -> {x, y} movement, length <= 1 (keys or joystick)
//
// Touch controls (src/ui/touch.js) feed in through virtualDown/virtualUp and
// setStick, so game code doesn't care where input comes from.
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
    breakthrough: ["KeyB"],
    venture: ["KeyE"],
    item1:  ["Digit1"],
    item2:  ["Digit2"],
    techniques: ["KeyT"],
    gear:   ["KeyG"],
    body:   ["KeyY"],
    tap:    [],  // any touch on the screen (set by CA.Touch)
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
  const virtualHeld = new Set(); // actions held by on-screen buttons
  let stick = { x: 0, y: 0 };    // on-screen joystick, length <= 1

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
    virtualHeld.clear();
    stick = { x: 0, y: 0 };
  }

  function init() {
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", releaseAll);
  }

  function down(action) {
    if (virtualHeld.has(action)) return true;
    for (const code of BINDINGS[action]) if (held.has(code)) return true;
    return false;
  }

  function virtualDown(action) {
    if (!virtualHeld.has(action)) justPressed.add(action);
    virtualHeld.add(action);
  }

  function virtualUp(action) {
    virtualHeld.delete(action);
  }

  // A one-tick press with nothing held (e.g. "tap").
  function pulse(action) {
    justPressed.add(action);
  }

  // A tap or click at a logical position. Read it with tapped() during the
  // next update tick (e.g. to press an on-screen menu button).
  let tap = null;
  function tapAt(x, y) {
    tap = { x, y };
    justPressed.add("tap");
  }
  function tapped() {
    return justPressed.has("tap") ? tap : null;
  }

  function setStick(x, y) {
    stick = { x, y };
  }

  // Movement direction. The joystick wins if it is being used.
  function axis() {
    if (stick.x !== 0 || stick.y !== 0) return { x: stick.x, y: stick.y };
    let x = 0, y = 0;
    if (down("left")) x -= 1;
    if (down("right")) x += 1;
    if (down("up")) y -= 1;
    if (down("down")) y += 1;
    const len = Math.hypot(x, y);
    // Normalise so diagonal movement isn't faster than straight movement.
    return len > 0 ? { x: x / len, y: y / len } : { x: 0, y: 0 };
  }

  function pressed(action) {
    return justPressed.has(action);
  }

  // Called by the loop after each update tick.
  function endTick() {
    justPressed.clear();
  }

  return { BINDINGS, init, down, pressed, endTick, releaseAll, axis, virtualDown, virtualUp, setStick, pulse, tapAt, tapped };
})();
