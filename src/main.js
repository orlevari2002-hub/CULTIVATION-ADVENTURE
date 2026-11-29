// Boot: set up the core, wait for the fonts, pick the first scene, start.
(function () {
  CA.Screen.init(document.getElementById("game"));
  CA.Input.init();
  CA.Text.load().then(function () {
    CA.Scenes.switchTo("sandbox");
    CA.Loop.start();
  });
})();
