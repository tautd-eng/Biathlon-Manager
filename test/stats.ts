// bun test/stats.ts – the statistics must agree with the official rows, and the live ones must not know the future.
import { readFileSync } from 'fs';
import { parseAthletes } from '../src/biathlon/model';
import { newGame, runNext } from '../src/biathlon/game';
import { liveOf } from '../src/biathlon/timeline';
import { boards, entries, regulars, season } from '../src/biathlon/stats';
const g = newGame(parseAthletes(readFileSync('data/athletes-2027.csv', 'utf8')), 'MON', 11), seen: any = {}; let r, bad = 0;
while ((r = runNext(g))) { if (r.def.lvl === 'IBU') continue; const L = liveOf(r, g), E = entries(L, g), k = r.def.d, o = (seen[k] ??= { races: 0, boards: '' }); o.races++; o.boards = boards(L, E, false).map(b => b.k).join(' ');
  for (const x of r.rows) { const m = E.filter(e => e.key.slice(0, -1) === x.id), ski = m.reduce((s, e) => s + e.laps.reduce((a, b) => a + b, 0), 0), miss = m.reduce((s, e) => s + e.bouts.reduce((a, b) => a + b.miss, 0), 0); if (Math.abs(ski - x.ski) > 1.6 || miss !== x.miss.reduce((a, b) => a + b, 0)) bad++; }
  for (const T of [200, 700, 1500]) for (const q of L.racers) { const n = q.segs.filter(s => s.t1 <= T && s.k !== 'loop').length, m = entries(L, g, T).filter(e => e.key.slice(0, -1) === q.x.id).reduce((s, e) => s + e.laps.length + e.bouts.length, 0); if (n !== m) bad++; } if (!boards(L, entries(L, g, 900), true).length && k !== 'x') o.empty = (o.empty ?? 0) + 1; }
console.log('does not agree:', bad); console.table(seen); for (const x of ['M', 'W'] as const) { const s = regulars(season(g, 'WC', x)).sort((a, b) => a.ski - b.ski); console.log(x, s.length, s.slice(0, 3).map(z => `${z.a.last} +${z.ski.toFixed(1)}% ${z.hit.toFixed(0)}% ${z.time.toFixed(1)} s`).join(', ')); }
