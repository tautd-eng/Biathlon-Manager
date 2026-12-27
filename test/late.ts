// bun test/late.ts [games] [seasons] [seed] [16] – do late picks ever become stars? What every part of the draft turns into, and where the stars came from.
import { readFileSync, writeFileSync } from 'fs';
import { ageOf, ovr, parseAthletes, parseLegends, returners } from '../src/biathlon/model';
import { type Game, draftOn, live, newGame, nextSeason, potOf, potential, runNext, toDraft, totals } from '../src/biathlon/game';
import { FORMS, USUAL } from '../src/biathlon/teams';
import { WAVES, Y, aiContracts, fill, openMarket, runWave } from '../src/biathlon/econ';
const csv = readFileSync('data/athletes-2027.csv', 'utf8'), leg = returners(parseLegends(readFileSync('data/legends.csv', 'utf8')), parseAthletes(csv)), N = +(process.argv[2] ?? 3), S = +(process.argv[3] ?? 16), seed = +(process.argv[4] ?? 700);
interface P { n: number; s: number; o: number; p: number; l: string; age: number; best: number; wins: number; pod: number; name: string; last: number }
const out: P[] = [], stars: (number | string)[] = [], und: P[] = [];
for (let n = 0; n < N; n++) { const g: Game = newGame(parseAthletes(csv), 'MON', seed + n, false, undefined, leg, process.argv[5] === '16' ? { t: USUAL, ...FORMS[0] } : undefined), H = new Map<string, number[]>(), P0 = new Map<string, P>();
  for (let s = 0; s < S; s++) { while (runNext(g)); for (const a of live(g)) { const h = H.get(a.id) ?? H.set(a.id, []).get(a.id)!; h[g.season] = ovr(a); }
    if (s >= 8) for (const x of ['M', 'W'] as const) for (const t of totals(g, 'WC', x).slice(0, 10)) { const a = g.athletes[t.id]; stars.push(a.drafted ? a.drafted.pick : a.cls ? 'undrafted' : 'start'); }
    const y = g.season; toDraft(g, leg); const before = new Set(live(g).filter(a => a.cls && !a.tid && !a.ex && ageOf(a, y + 1) === 24).map(a => a.id)); draftOn(g, true);
    for (const d of g.past.at(-1)!.draft ?? []) { const a = d.id && g.athletes[d.id]; if (a) P0.set(a.id, { n: d.n, s: y, o: ovr(a), p: potential(a, y + 1), l: potOf(a, y + 1), age: ageOf(a, y + 1), best: 0, wins: 0, pod: 0, name: `${a.first} ${a.last}`, last: 0 }); }
    for (const id of before) { const a = g.athletes[id]; if (!a.drafted) P0.set(id, { n: 99, s: y, o: ovr(a), p: potential(a, y + 1), l: potOf(a, y + 1), age: 24, best: 0, wins: 0, pod: 0, name: a.last, last: 0 }); }
    aiContracts(g, g.me); openMarket(g); for (let i = 0; i < WAVES; i++) runWave(g, true); fill(g, g.me); nextSeason(g, leg); }
  for (const [id, p] of P0) if (p.s <= g.season - 7) { const a = g.athletes[id], h = (H.get(id) ?? []).filter((_, i) => i > p.s); p.best = Math.max(0, ...h); p.last = g.season; if (a) { p.wins = a.car.reduce((r, c) => r + c.wins, 0); p.pod = a.car.reduce((r, c) => r + c.pod, 0); } (p.n === 99 ? und : out).push(p); } void Y; }
writeFileSync(`/tmp/late_${seed}.json`, JSON.stringify({ out, und, stars }));
