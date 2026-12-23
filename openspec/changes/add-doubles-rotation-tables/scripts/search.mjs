// 固定種子搜尋雙打輪轉表：先排休息（任何時候停下來，上場數最多差 1），再以模擬退火調整隊友與對手
import { writeFileSync } from "node:fs";
const CONFIGS = [[5,1,5],[6,1,6],[7,1,7],[8,1,8],[8,2,7],[9,2,9],[10,2,10],[11,2,11],[12,2,9],[12,3,9],[13,3,13],[14,3,7],[15,3,10],[16,3,8],[16,4,8]];
function rng(seed) { let a = seed; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function shuffle(a, r) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
// 休息次數少者優先休息；同次數時上一輪剛休息的人排後面
function restPlan(n, c, rounds, r) {
  const rests = Array(n).fill(0), last = Array(n).fill(false), plan = [];
  for (let k = 0; k < rounds; k++) {
    const order = shuffle([...Array(n).keys()], r).sort((x, y) => rests[x] - rests[y] || (n === 8 * c ? 0 : last[x] - last[y]));
    const out = new Set(order.slice(0, n - 4 * c)); plan.push(out);
    for (let p = 0; p < n; p++) { last[p] = out.has(p); if (last[p]) rests[p]++; }
  }
  return plan;
}
function solve(n, c, rounds, ms, seed) {
  const r = rng(seed); let best = null; const end = Date.now() + ms;
  while (Date.now() < end) {
    const plan = restPlan(n, c, rounds, r);
    let consecutive = 0; for (let k = 1; k < rounds; k++) for (const p of plan[k]) if (plan[k - 1].has(p)) consecutive++;
    const T = plan.map((out) => shuffle([...Array(n).keys()].filter((p) => !out.has(p)), r));
    const P = new Int16Array(n * n), O = new Int16Array(n * n);
    const pairs = (g) => [[g[0], g[1], 1], [g[2], g[3], 1], [g[0], g[2], 0], [g[0], g[3], 0], [g[1], g[2], 0], [g[1], g[3], 0]];
    const w = (p, o) => (p > 1 ? 40 * (p - 1) ** 2 : 0) + (o > 1 ? (o - 1) ** 3 : 0) + (p + o === 0 ? 0.5 : 0);
    const id = (a, b) => (a < b ? a * n + b : b * n + a);
    let cost = (n * (n - 1)) / 2 * 0.5;
    const add = (g, s) => { for (const [a, b, isP] of pairs(g)) { const i = id(a, b); cost -= w(P[i], O[i]); (isP ? P : O)[i] += s; cost += w(P[i], O[i]); } };
    for (const row of T) for (let m = 0; m < c; m++) add(row.slice(m * 4, m * 4 + 4), 1);
    const steps = 60000; let local = null;
    for (let s = 0; s < steps; s++) {
      const temp = 6 * (1 - s / steps) ** 2 + 0.02, row = T[Math.floor(r() * rounds)];
      const i = Math.floor(r() * 4 * c), j = Math.floor(r() * 4 * c); if (i === j) continue;
      const ms_ = [...new Set([i >> 2, j >> 2])], before = cost;
      for (const m of ms_) add(row.slice(m * 4, m * 4 + 4), -1);
      [row[i], row[j]] = [row[j], row[i]];
      for (const m of ms_) add(row.slice(m * 4, m * 4 + 4), 1);
      if (cost > before && r() >= Math.exp((before - cost) / temp)) {
        for (const m of ms_) add(row.slice(m * 4, m * 4 + 4), -1);
        [row[i], row[j]] = [row[j], row[i]];
        for (const m of ms_) add(row.slice(m * 4, m * 4 + 4), 1);
      }
    }
    local = cost + (n === 8 * c ? 0 : consecutive * 30);
    if (!best || local < best.cost - 1e-9) best = { cost: local, consecutive, T: T.map((x) => [...x]), pMax: Math.max(...P), oMax: Math.max(...O), never: [...Array(n).keys()].flatMap((a) => [...Array(n).keys()].filter((b) => a < b && P[id(a, b)] + O[id(a, b)] === 0)).length };
  }
  return best;
}
const only = process.argv[2]?.split(",").map(Number);
const out = {};
for (const [k, [n, c, rounds]] of CONFIGS.entries()) {
  if (only && !only.includes(k)) continue;
  const b = solve(n, c, rounds, Number(process.argv[3] ?? 4000), 20261223 + k);
  out[k] = { players: n, courts: c, rounds: b.T.map((row) => Array.from({ length: c }, (_, m) => row.slice(m * 4, m * 4 + 4).map((p) => p + 1))) };
  console.log(`${n}人${c}面 ${rounds}輪 搭檔最多${b.pMax} 對手最多${b.oMax} 沒遇到${b.never}組 連休${b.consecutive}`);
}
writeFileSync(`/tmp/drill/rot/out-${process.argv[2] ?? "all"}.json`, JSON.stringify(out));
