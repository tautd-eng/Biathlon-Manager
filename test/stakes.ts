// Is the promised place right? The last shot of every shooting: the promise against the place on really leaving
import { readFileSync } from 'node:fs';
import { cal, newGame, runNext } from '../src/biathlon/game';
import { parseAthletes } from '../src/biathlon/model';
import { liveOf, shotTime, shotsOf } from '../src/biathlon/timeline';
import { decisive, stakeOf } from '../src/biathlon/stakes';
const g = newGame(parseAthletes(readFileSync('data/athletes-2027.csv', 'utf8')), 'RBL', 5), C = cal(g), O: Record<string, number[]> = {}; let k = 0;
while (g.next < C.length && k < 26) { const r = runNext(g); if (!r || r.def.lvl === 'IBU') continue; const L = liveOf(r, g); k++; const o = (O[r.def.d] ??= [0, 0, 0, 0, 0, 0]);
  for (const q of L.racers) for (const s of q.segs) if (s.k === 'range') { const S = shotsOf(q, s.stage), n = S.length, t = shotTime(s, n - 1, n) - 0.05, x = stakeOf(L, q, t); if (!x) continue; const per = L.checks.length / L.legs, j = L.checks.findIndex((c, i) => c.shoot === s.lap && Math.floor(i / per) === s.leg), v = L.interval ? q.cp[j] : q.at[j], real = 1 + L.racers.filter(z => z !== q && (L.interval ? z.at[j] <= q.at[j] && z.cp[j] < v : z.at[j] < v)).length, said = S[n - 1] === '1' ? x.hit : x.miss, d = Math.abs(said - real); if (real > 20) continue; o[0]++; o[1] += d; if (!d) o[2]++; if (d <= 2) o[3]++; if (x.hit > x.miss) o[4]++; } o[5] += decisive(L, 'RBL').length; }
for (const d in O) { const o = O[d]; console.log(d, 'n', o[0], 'off by', (o[1] / o[0]).toFixed(2), 'exact', ((o[2] / o[0]) * 100).toFixed(0) + '%', 'within 2', ((o[3] / o[0]) * 100).toFixed(0) + '%', 'wrong way', o[4], 'decisive', o[5]); }
