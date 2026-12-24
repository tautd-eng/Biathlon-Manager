// bun test/live.ts – the live clock must end in exactly the official result, for every kind of race.
import { readFileSync } from 'fs';
import { parseAthletes } from '../src/biathlon/model';
import { newGame, runNext } from '../src/biathlon/game';
import { courseOf, dist, liveOf, passed, shotsOf, table, where } from '../src/biathlon/timeline';
const g = newGame(parseAthletes(readFileSync('data/athletes-2027.csv', 'utf8')), 'MON', 11), seen: any = {}; let r;
while ((r = runNext(g))) { if (r.def.lvl === 'IBU') continue;
  for (const old of [false, true]) { const rr = old ? structuredClone(r) : r; if (old) for (const x of rr.rows) delete x.d; const L = liveOf(rr, g), c = courseOf(r.def.place, L.lapM), end = table(L, L.checks.length - 1, L.end + 1); let bad = 0, back = 0;
    end.forEach((q, i) => { if (Math.abs(q.cp.at(-1)! - q.x.t) > 0.9 || Math.abs(i + 1 - q.x.rank) > 2) bad++; q.segs.filter(s => s.k === 'range').forEach(s => { const sh = shotsOf(q, s.stage), miss = Math.max(0, 5 - sh.split('').filter(z => z === '1').length); if (miss !== q.x.miss[s.stage]) bad++; }); let d = -2; for (let t = q.start; t < q.end; t += 7) { const n = dist(q, t, c); if (n < d - 1e-9) back++; d = n; } if (q.at.some((a, k) => k && a < q.at[k - 1])) back++; if (passed(q, L.end) !== L.checks.length || where(q, L.end + 1, c).k !== 'done') bad++; });
    const k = r.def.d + (old ? ' from splits' : ''); (seen[k] ??= [0, 0, 0, 0]); seen[k][0]++; seen[k][1] += bad; seen[k][2] += back; seen[k][3] += end.length; } }
for (const [k, v] of Object.entries(seen) as any) console.log(k.padEnd(16), 'races', v[0], 'finishers', v[3], 'wrong', v[1], 'going backwards', v[2]);
