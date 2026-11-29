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

  return { num };
})();
