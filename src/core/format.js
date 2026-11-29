// Number formatting (CLAUDE.md §9 "Big numbers"). Every number shown to the
// player goes through CA.Format.num, so huge late-game values stay readable:
//   7 -> "7", 2.6 -> "2.6", 1234 -> "1,234", 12345 -> "12.3K", 4.56e6 -> "4.56M"
CA.Format = (function () {
  const SUFFIXES = ["", "K", "M", "B", "T", "Qa", "Qn", "Sx", "Sp", "Oc", "No", "Dc"];

  function num(n) {
    if (!isFinite(n)) return "∞";
    const neg = n < 0;
    n = Math.abs(n);
    let s;
    if (n < 10 && n % 1 !== 0) s = n.toFixed(1);
    else if (n < 10000) s = Math.round(n).toLocaleString("en-US");
    else {
      const tier = Math.floor(Math.log10(n) / 3);
      if (tier >= SUFFIXES.length) s = n.toExponential(2).replace("e+", "e");
      else {
        const v = n / Math.pow(1000, tier);
        s = (v < 10 ? v.toFixed(2) : v < 100 ? v.toFixed(1) : Math.floor(v).toString()) + SUFFIXES[tier];
      }
    }
    return (neg ? "-" : "") + s;
  }

  // Seconds -> "2h 14m", "9m 05s", "40s", "3d 4h".
  function duration(sec) {
    sec = Math.max(0, Math.round(sec));
    const d = Math.floor(sec / 86400), h = Math.floor(sec / 3600) % 24;
    const m = Math.floor(sec / 60) % 60, s = sec % 60;
    if (d) return d + "d " + h + "h";
    if (h) return h + "h " + m + "m";
    if (m) return m + "m " + String(s).padStart(2, "0") + "s";
    return s + "s";
  }

  return { num, duration };
})();
