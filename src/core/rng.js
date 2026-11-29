// Seeded random numbers (CLAUDE.md §9): the same seed always gives the same
// sequence, so brush shapes don't flicker and bugs can be reproduced.
//
//   const r = CA.Rng.create("mountains");   // seed can be a number or a string
//   r.next()          -> float in [0, 1)
//   r.range(a, b)     -> float in [a, b)
//   r.int(a, b)       -> integer in [a, b] (inclusive)
//   r.pick(array)     -> one element
CA.Rng = (function () {
  // String -> 32-bit integer (FNV-1a hash).
  function hash(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function create(seed) {
    // mulberry32: tiny, fast and good enough for games.
    let a = (typeof seed === "string" ? hash(seed) : seed >>> 0) || 1;
    function next() {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    return {
      next,
      range: (lo, hi) => lo + (hi - lo) * next(),
      int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)),
      pick: (arr) => arr[Math.floor(next() * arr.length)],
    };
  }

  return { create, hash };
})();
