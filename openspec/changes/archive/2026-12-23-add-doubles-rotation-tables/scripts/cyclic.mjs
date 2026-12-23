// 循環構造：找出一輪，其餘各輪每人加 1（mod q）；partner 差值各一次、對手差值各兩次即為完美表
import { writeFileSync } from "node:fs";
function perms(q, inf, c, rounds) {
  let seed = 7; const r = () => ((seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff) / 0x7fffffff);
  const n = q + (inf ? 1 : 0), end = Date.now() + 15000;
  while (Date.now() < end) {
    const row = [...Array(n).keys()].slice(inf ? 0 : 1); // 沒有 inf 時 0 號休息
    for (let i = row.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [row[i], row[j]] = [row[j], row[i]]; }
    const P = {}, O = {}; let ok = true;
    const d = (a, b) => (a === q || b === q ? "i" : Math.min((a - b + q) % q, (b - a + q) % q));
    for (let m = 0; m < c && ok; m++) { const g = row.slice(4 * m, 4 * m + 4);
      for (const [x, y] of [[0, 1], [2, 3]]) { const k = d(g[x], g[y]); P[k] = (P[k] ?? 0) + 1; if (P[k] > 1) ok = false; }
      for (const [x, y] of [[0, 2], [0, 3], [1, 2], [1, 3]]) { const k = d(g[x], g[y]); O[k] = (O[k] ?? 0) + 1; if (O[k] > 2) ok = false; } }
    if (ok) return [...Array(rounds).keys()].map((k) => Array.from({ length: c }, (_, m) => row.slice(4 * m, 4 * m + 4).map((p) => (p === q ? q : (p + k) % q) + 1)));
  }
  return null;
}
const out = {};
for (const [k, n, c, rounds, q, inf] of [[4, 8, 2, 7, 7, true], [5, 9, 2, 9, 9, false], [9, 12, 3, 9, 11, true], [10, 13, 3, 13, 13, false], [14, 16, 4, 8, 15, true]]) {
  const t = perms(q, inf, c, rounds); console.log(n, c, t ? "找到" : "沒有"); if (t) out[k] = { players: n, courts: c, rounds: t };
}
writeFileSync("out-cyclic.json", JSON.stringify(out));
