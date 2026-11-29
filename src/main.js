// Boot: set up the core, wait for the fonts, pick the first scene, start.
(function () {
  CA.Screen.init(document.getElementById("game"));
  CA.Input.init();
  CA.Touch.init();
  CA.Text.load().then(function () {
    CA.Scenes.switchTo("combat");
    CA.Loop.start();
  });
})();
