// Where on the last lap places change among the first ten, and how close they come home
import { readFileSync } from 'node:fs';
import { cal, newGame, runNext } from '../src/biathlon/game';
import { parseAthletes } from '../src/biathlon/model';
import { courseOf, liveOf, where } from '../src/biathlon/timeline';
import { passesOf } from '../src/biathlon/passes';
const O: Record<string, number[]> = {}; const E = [1000, 600, 400, 250, 120, 0];
for (const seed of [5, 6, 7]) { const g = newGame(parseAthletes(readFileSync('data/athletes-2027.csv', 'utf8')), 'RBL', seed), C = cal(g); while (g.next < C.length) { const r = runNext(g); if (!r || r.def.lvl === 'IBU') continue; const L = liveOf(r, g); if (L.interval) continue; const c = courseOf(r.def.place, L.lapM), P = passesOf(L, c), o = (O[r.def.d] ??= Array(14).fill(0)); o[0]++; o[1] += P.length;
  for (const p of P) { const w = where(p.a, p.t, c); if (w.seg!.lap !== L.laps - 1 || w.seg!.leg !== L.legs - 1) continue; o[2]++; const left = (1 - w.u) * L.lapM, i = E.findIndex(e => left >= e); o[3 + i]++; }
  const q = [...L.racers].sort((a, b) => a.end - b.end).slice(0, 11); for (let i = 0; i < Math.min(10, q.length - 1); i++) { const d = q[i + 1].end - q[i].end; if (d < 1) o[9]++; if (d < 0.3) o[10]++; } if (q[1].end - q[0].end < 1) o[11]++; } }
console.log('per race: all | last lap | left: >1000 >600 >400 >250 >120 straight | pairs <1s <0.3s | win <1s');
for (const d in O) { const o = O[d], n = o[0]; console.log(d.padEnd(4), n, o.slice(1, 12).map(x => (x / n).toFixed(2)).join('  ')); }
