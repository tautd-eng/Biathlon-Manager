// bun test/league.ts [seasons] – awards, records, Hall of Fame, moods, trade requests, lottery and grades over some seasons.
import { readFileSync } from 'fs';
import { parseAthletes, parseLegends, ovr } from '../src/biathlon/model';
import { draftOn, live, name, newGame, nextSeason, runNext, squad, toDraft } from '../src/biathlon/game';
import { WAVES, aiContracts, extBlock, extAsk, extend, nextPay, payroll, fill, openMarket, pct, runWave, shop } from '../src/biathlon/econ';
import { RECS, gradeOf, mood } from '../src/biathlon/league';
import { TEAMS } from '../src/biathlon/teams';
const N = +(process.argv[2] ?? 8), g = newGame(parseAthletes(readFileSync('data/athletes-2027.csv', 'utf8')), 'MON', 5), leg = parseLegends(readFileSync('data/legends.csv', 'utf8'));
for (let s = 0; s < N; s++) {
  while (g.next < 40) runNext(g);
  const m = live(g).filter(a => a.tid).map(a => mood(g, a).v).sort((a, b) => a - b), at = (q: number) => m[Math.floor(q * m.length)], ex = squad(g, g.me).filter(a => !extBlock(g, a)); const e = ex[0]; let ext = '–'; if (e) ext = `${name(e)} ${pct(extAsk(g, e, 2))} ${extend(g, e.id, 2)}`;
  const t0 = performance.now(), sh = shop(g, [squad(g, g.me)[0].id], { date: '2027-01-10' } as any), ms = performance.now() - t0;
  console.log(g.season, 'mood', [0.02, 0.1, 0.5, 0.9].map(at).join('/'), 'asked out', Object.keys(g.req ?? {}).length, 'trades', g.trades.filter(t => t.s === g.season).length, 'extension', ext, 'next pay', pct(nextPay(g, g.me)), 'shop', sh.length, ms.toFixed(0) + ' ms');
  while (runNext(g)); const p = g.past.at(-1)!; if (s === 0 || s === N - 1) for (const a of p.awards!) console.log('  ', a.l, '·', a.id ? name(g.athletes[a.id]) : a.tid, '·', a.v);
  toDraft(g, leg); console.log('  lottery', g.lott!.was.slice(0, 5).join(' '), '→', g.lott!.now.slice(0, 5).join(' ')); draftOn(g, true); const gr: Record<string, number> = {}; for (const q of g.past.at(-1)!.draft!) gr[gradeOf(q)] = (gr[gradeOf(q)] ?? 0) + 1; console.log('  grades', JSON.stringify(gr));
  aiContracts(g, g.me); openMarket(g); for (let i = 0; i < WAVES; i++) runWave(g, true); fill(g, g.me); nextSeason(g, leg); for (const t of TEAMS) if (payroll(g, t.tid) > 1.051 || squad(g, t.tid).length !== 10) console.log('BAD', t.tid, payroll(g, t.tid), squad(g, t.tid).length);
}
console.log('Hall of Fame', (g.hof ?? []).map(h => `${name(g.athletes[h.id])} ${h.s} (${h.pts})`).join(', ')); for (const [k, l, f] of RECS) { const r = g.recs![k]?.[0]; if (r) console.log(l, '·', g.athletes[r.id] ? name(g.athletes[r.id]) : r.id, f(r.v), r.s, r.w); }
console.log('size', (JSON.stringify(g).length / 1e6).toFixed(2), 'MB', ovr(squad(g, 'MON')[0]));
