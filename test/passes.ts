// How many top-ten passes a race has, and how many come at the same time
import { readFileSync } from 'node:fs';
import { cal, newGame, runNext } from '../src/biathlon/game';
import { parseAthletes } from '../src/biathlon/model';
import { courseOf, liveOf } from '../src/biathlon/timeline';
import { passesOf } from '../src/biathlon/passes';
const g = newGame(parseAthletes(readFileSync('data/athletes-2027.csv', 'utf8')), 'RBL', 5), C = cal(g), seen: Record<string, string[]> = {};
while (g.next < C.length) { const r = runNext(g); if (!r || r.def.lvl === 'IBU' || r.def.lvl === 'STAR' || ['SP', 'IN', 'SI'].includes(r.def.d)) continue; const L = liveOf(r, g), t = performance.now(), p = passesOf(L, courseOf(r.def.place, L.lapM)), ms = performance.now() - t; let both = 0, room = 0; p.forEach((x, i) => { if (p[i + 1] && p[i + 1].t - x.t < 8) both++; }); void room; (seen[r.def.d] ??= []).push(`${p.length}/${both}/${ms.toFixed(0)}ms/${(L.end / 60).toFixed(0)}min`); }
for (const k in seen) console.log(k, seen[k].join('  '));
