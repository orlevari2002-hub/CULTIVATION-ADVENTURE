// The ink palette (CLAUDE.md §2 "Art direction").
//
// Everything is ink tones between INK and PAPER. Accent colours are rare and
// referred to by NAME (data says `accent: "indigo"`), never by hex value.
CA.Ink = CA.Ink || {};

CA.Ink.PALETTE = {
  paper: "#ECE4D2",
  ink:   "#1B1917",

  // Accents. Red = combat, gold = growth and fate.
  red:    "#C23B22",
  gold:   "#C9A227",
  // Secondary technique accents (one per technique, red is the default).
  indigo: "#2F3B6B",
  jade:   "#3D8B6A",
  azure:  "#7FA6C6",
};

CA.Ink.ACCENTS = ["red", "gold", "indigo", "jade", "azure"];

(function () {
  function hexToRgb(hex) {
    const n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  const INK = hexToRgb(CA.Ink.PALETTE.ink);
  const PAPER = hexToRgb(CA.Ink.PALETTE.paper);

  // An ink tone: 0 = pure ink, 1 = paper. Optional alpha.
  // Use this instead of inventing greys, so all greys share the same warmth.
  CA.Ink.tone = function (t, alpha) {
    const c = INK.map((v, i) => Math.round(v + (PAPER[i] - v) * t));
    return alpha === undefined
      ? "rgb(" + c.join(",") + ")"
      : "rgba(" + c.join(",") + "," + alpha + ")";
  };

  // An accent colour by name, optionally with alpha. Unknown names throw,
  // so a typo in data is caught immediately instead of drawing black.
  CA.Ink.accent = function (name, alpha) {
    if (CA.Ink.ACCENTS.indexOf(name) < 0) throw new Error("Unknown accent: " + name);
    if (alpha === undefined) return CA.Ink.PALETTE[name];
    return "rgba(" + hexToRgb(CA.Ink.PALETTE[name]).join(",") + "," + alpha + ")";
  };

  CA.Ink.hexToRgb = hexToRgb;
})();
