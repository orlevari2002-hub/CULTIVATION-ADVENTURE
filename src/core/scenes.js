// Scene manager.
//
// A scene is a plain object with optional methods:
//   enter(params)   when it becomes active
//   exit()          when it stops being active
//   update(dt)      fixed timestep logic, dt in seconds
//   render(ctx, alpha)  draw; alpha in [0,1) is how far we are between
//                       the last update and the next (for smooth motion)
CA.Scenes = (function () {
  const registry = {};
  let current = null;
  let currentName = null;

  function register(name, scene) {
    registry[name] = scene;
  }

  function switchTo(name, params) {
    const next = registry[name];
    if (!next) throw new Error("Unknown scene: " + name);
    if (current && current.exit) current.exit();
    current = next;
    currentName = name;
    if (current.enter) current.enter(params || {});
  }

  function update(dt) {
    if (current && current.update) current.update(dt);
  }

  function render(ctx, alpha) {
    if (current && current.render) current.render(ctx, alpha);
  }

  function get(name) {
    return registry[name];
  }

  return {
    register, switchTo, update, render, get,
    get currentName() { return currentName; },
  };
})();
