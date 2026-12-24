// bun test/biathlon.ts [games] [seasons] – first seasons against the real World Cups of 2022–2026, then many seasons in a row.
import { readFileSync } from 'fs';
import { parseAthletes, parseLegends, lost, ageOf, ovr } from '../src/biathlon/model';
import { newGame, runNext, totals, teamTable, toDraft, draftOn, trim, nextSeason, live, squad, solosOf, eligible, freeAgents, name } from '../src/biathlon/game';
import { TEAMS } from '../src/biathlon/teams';
const N = +(process.argv[2] ?? 100), Y = +(process.argv[3] ?? 25), all = parseAthletes(readFileSync('data/athletes-2027.csv', 'utf8')), leg = parseLegends(readFileSync('data/legends.csv', 'utf8'));
const avg = (a: number[]) => a.reduce((s, x) => s + x, 0) / a.length, R: any = {}, push = (k: string, v: number) => (R[k] ??= []).push(v), champ: any = { M: {}, W: {} };
const facts = (g: any, tag: string) => { for (const x of ['M', 'W'] as const) { const w: any = {}, rs = solosOf(g, 'WC', x); for (const r of rs) { w[r.rows[0].id] = (w[r.rows[0].id] ?? 0) + 1; if (r.def.d === 'SP') { push(`${tag} ${x} gap10`, r.rows[9].t - r.rows[0].t); push(`${tag} ${x} gap30`, r.rows[29].t - r.rows[0].t); push(`${tag} ${x} field`, r.rows.length); } } push(`${tag} ${x} winners`, Object.keys(w).length); push(`${tag} ${x} most wins`, Math.max(...Object.values(w) as number[])); } };
for (let i = 0; i < N; i++) { const g = newGame(all, 'RBL', 1000 + i); while (runNext(g)); facts(g, '1st'); for (const x of ['M', 'W'] as const) { const c = g.athletes[totals(g, 'WC', x)[0].id].last; champ[x][c] = (champ[x][c] ?? 0) + 1; } }
const g = newGame(all, 'RBL', 7), t0 = Date.now();
for (let y = 0; y < Y; y++) {
  while (runNext(g)); facts(g, 'later'); const p = g.past.at(-1)!;
  const li = live(g), M = li.filter(a => a.tid), top = [...li].filter(a => a.g === 'M').sort((a, b) => lost(a) - lost(b));
  console.log(g.season, 'IBU', li.length - M.length, 'elig', eligible(g).length, 'FA', freeAgents(g).length, 'age', avg(M.map(a => ageOf(a, g.season))).toFixed(1), 'ovr1/30/64', [0, 29, 63].map(i => ovr(top[i])).join('/'), 'worst starter', Math.min(...M.filter(a => !a.res).map(ovr)), '|', name(g.athletes[p.men[0]]), '|', name(g.athletes[p.women[0]]), '|', p.teams[0], '|', p.big.name, '| titles', teamTable(g)[0].pts);
  toDraft(g, leg); draftOn(g, true); trim(g, g.me); if (y < 1 || y === 3) console.log('  draft', g.draft!.slice(0, 10).map(q => `${q.n} ${name(g.athletes[q.id!])} ${g.athletes[q.id!].g} ${ageOf(g.athletes[q.id!], g.season)}`).join(', '), '| women', g.draft!.filter(q => g.athletes[q.id!].g === 'W').length, 'kept', g.draft!.filter(q => g.athletes[q.id!].tid === q.tid).length);
  nextSeason(g, leg); for (const t of TEAMS) for (const x of ['M', 'W'] as const) if (squad(g, t.tid, x).length !== 5) console.log('BAD SQUAD', t.tid, x, squad(g, t.tid, x).length);
}
console.log('ms/season', (Date.now() - t0) / Y, 'save MB', JSON.stringify(g).length / 1e6, 'athletes kept', Object.keys(g.athletes).length);
for (const k of Object.keys(R).sort()) console.log(k.padEnd(18), avg(R[k]).toFixed(1));
for (const x of ['M', 'W']) console.log(x, 'champions', Object.entries(champ[x]).sort((a: any, b: any) => b[1] - a[1]).slice(0, 7).map(z => z.join(' ')).join(', '));
