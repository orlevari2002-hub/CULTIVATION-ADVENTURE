// Boot: set up the core, wait for the fonts, pick the first scene, start.
(function () {
  CA.Screen.init(document.getElementById("game"));
  CA.Input.init();
  CA.Touch.init();
  CA.Text.load().then(function () {
    // Qi flows in all the time, whatever the hero is doing (idle game).
    CA.Loop.addSystem((dt) => CA.Cultivation.tick(CA.state.hero, dt, Date.now()));
    CA.Scenes.switchTo("meditation");
    CA.Loop.start();
  });
})();
