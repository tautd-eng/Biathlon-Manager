// How many times somebody comes into the first ten at a clock, and how many of them at the same time
import { readFileSync } from 'node:fs';
import { cal, newGame, runNext } from '../src/biathlon/game';
import { parseAthletes } from '../src/biathlon/model';
import { liveOf } from '../src/biathlon/timeline';
import { arrivals, telling } from '../src/biathlon/passes';
const g = newGame(parseAthletes(readFileSync('data/athletes-2027.csv', 'utf8')), 'RBL', 5), C = cal(g); let k = 0;
while (g.next < C.length && k < 8) { const r = runNext(g); if (!r || !['SP', 'IN', 'SI'].includes(r.def.d) || r.def.lvl === 'IBU') continue; const L = liveOf(r, g); if (!L.interval) continue; k++; const a = arrivals(L), b = a.filter(telling), c = b.filter(x => L.checks[x.j].shoot == null); console.log(r.def.d, 'min', (L.end / 60).toFixed(0), 'n', L.racers.length, 'all', a.length, 'telling', b.length, 'at clocks', c.length, 'top3', b.filter(x => x.pos <= 3).length, 'finish', c.filter(x => x.j === L.checks.length - 1).length, 'within 6 s', c.filter((x, i) => c[i + 1] && c[i + 1].t - x.t < 6).length); if (k === 1) console.log(L.checks.map(z => z.short + (z.shoot != null ? '*' : '')).join(' | ')); }
