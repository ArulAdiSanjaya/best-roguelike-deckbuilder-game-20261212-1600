// Seeded randomness (mulberry32). One stream per run: the same seed always
// builds the same vault map, the same enemy line-ups and the same rewards,
// so a run can be shared and replayed by its seed number alone.

export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  const next = () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)),
    pick: (arr) => arr[Math.floor(next() * arr.length)],
    chance: (p) => next() < p,
    shuffle(arr) {
      const a2 = arr.slice();
      for (let i = a2.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [a2[i], a2[j]] = [a2[j], a2[i]];
      }
      return a2;
    },
    weighted(items) {
      // items: [[value, weight], ...]
      let total = 0;
      for (const [, w] of items) total += w;
      let roll = next() * total;
      for (const [value, w] of items) {
        roll -= w;
        if (roll <= 0) return value;
      }
      return items[items.length - 1][0];
    },
  };
}
