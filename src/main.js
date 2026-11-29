// Boot: set up the core, pick the first scene, start the loop.
(function () {
  CA.Screen.init(document.getElementById("game"));
  CA.Input.init();
  CA.Scenes.switchTo("sandbox");
  CA.Loop.start();
})();
