// bun test/focus.ts – how many are followed at the same time in sprints and individuals, and are the later first ten among them in time.
import { readFileSync } from 'node:fs';
import { newGame, runNext } from '../src/biathlon/game';
import { parseAthletes } from '../src/biathlon/model';
import { liveOf } from '../src/biathlon/timeline';
import { focusOf } from '../src/biathlon/focus';
const g = newGame(parseAthletes(readFileSync('data/athletes-2027.csv', 'utf8')), 'RBL', 9);
for (let i = 0; i < 26; i++) { const r = runNext(g)!; if (!['SP', 'IN', 'SI'].includes(r.def.d) || r.def.lvl === 'IBU') continue; const L = liveOf(r, g), F = focusOf(L, g), favs = [...F.fav];
  const firsts = [...L.racers].sort((a, b) => a.x.rank - b.x.rank); let shots = 0, seen = 0, top = 0, topSeen = 0, nobody = 0, clash = 0, fav1 = 0; const S = L.racers.flatMap(q => q.segs.filter(s => s.k === 'range').map(s => ({ q, s })));
  for (const { q, s } of S) { const t = F.tier(q, (s.t0 + s.t1) / 2); shots++; if (t === 1) seen++; if (F.fav.has(q) && t === 1) fav1++; if (q.x.rank <= 10) { top++; if (t === 1) topSeen++; } }
  let steps = 0; for (let T = 60; T < L.end; T += 5) { steps++; const on = S.filter(e => T > e.s.t0 && T < e.s.t1 && F.tier(e.q, T) === 1).length; if (!on) nobody++; if (on && L.racers.some(q => F.homeAt(q).pos <= 10 && q.end > T && q.end - T < 12)) clash++; }
  const dropped = favs.filter(q => !F.alive(q, q.end - 5)), good = dropped.filter(q => q.x.rank <= 12).length;
  console.log(`${r.def.place} ${r.def.d} ${r.def.g}: visits to the range ${shots}, followed ${seen} (favourites ${fav1} of ${20 * r.rows[0].miss.length}) | later first ten followed ${topSeen}/${top} | favourites dropped ${dropped.length} (still ended in the first 12: ${good}) | finishes among the best ten so far ${L.racers.filter(q => F.homeAt(q).pos <= 10).length}, at the same time as a shooting ${(100 * clash / steps).toFixed(0)}% | nobody of them on the range ${(100 * nobody / steps).toFixed(0)}% | best bibs ${firsts.slice(0, 5).map(q => q.bib).join(',')} from ${(favs.reduce((m, q) => Math.min(m, q.bib), 99))} to ${favs.reduce((m, q) => Math.max(m, q.bib), 0)}, favourites on from ${(L.racers.filter(q => F.fav.has(q)).sort((a, b) => a.start - b.start)[2].start / 60).toFixed(0)} min of ${(L.end / 60).toFixed(0)}`); }
