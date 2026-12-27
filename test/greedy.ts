// Can a sharp manager rob the computer teams? Strength of the team after a season of trades that they accept.
import { readFileSync } from 'node:fs';
import { type Game, cal, draftOn, live, newGame, nextSeason, runNext, squad, teamTable, toDraft } from '../src/biathlon/game';
import { lost, ovr, parseAthletes, parseLegends, returners, ageOf } from '../src/biathlon/model';
import { type Goal, WAVES, aiContracts, doTrade, expiring, fill, findDeals, openMarket, payroll, picksOf, resign, runWave, tradeValue, Y } from '../src/biathlon/econ';
import { START, TEAMS } from '../src/biathlon/teams';
const A = parseAthletes(readFileSync('data/athletes-2027.csv', 'utf8')), LG = returners(parseLegends(readFileSync('data/legends.csv', 'utf8')), parseAthletes(readFileSync('data/athletes-2027.csv', 'utf8')));
const four = (g: Game, t: string) => (['M', 'W'] as const).reduce((s, x) => s + squad(g, t, x).slice(0, START).reduce((a, z) => a + ovr(z), 0), 0) / (2 * START);
const how: Record<string, (g: Game, nx: any, k: number) => void> = {
  nothing: () => {},
  now: (g, nx) => { const d = findDeals(g, { goal: 'now' }, nx)[0]; if (d) doTrade(g, g.me, d.tid, d.mine, d.theirs); },
  value: (g, nx) => { const d = findDeals(g, { goal: 'any' }, nx)[0]; if (d && d.us > 0.004) doTrade(g, g.me, d.tid, d.mine, d.theirs); },
  churn: (g, nx, k) => { const d = findDeals(g, { goal: (['any', 'cap', 'now'] as Goal[])[k % 3] }, nx)[0]; if (d && d.us > 0) doTrade(g, g.me, d.tid, d.mine, d.theirs); },
  stars: (g, nx, k) => { const s = live(g).filter(a => a.tid && a.tid !== g.me && a.g === (k % 2 ? 'M' : 'W')).sort((p, q) => lost(p) - lost(q)).slice(0, 14); for (const a of s) { const d = findDeals(g, { goal: 'any', want: a.id }, nx).find(z => z.mine.every(m => !g.athletes[m] || ovr(g.athletes[m]) < ovr(a) - 4)); if (d) { doTrade(g, g.me, d.tid, d.mine, d.theirs); return; } } } };
const N = +(process.argv[2] ?? 4), S = +(process.argv[3] ?? 3);
const only = process.argv[4]?.split(","); for (const h in how) { if (only && !only.includes(h)) continue; const rank: number[][] = [], st: number[][] = [], pk: number[] = [];
  for (let n = 0; n < N; n++) { const g = newGame(A, TEAMS[(n * 5) % TEAMS.length].tid, 300 + n); for (let s = 0; s < S; s++) { let k = 0; while (g.next < cal(g).length) { if (g.next % 4 === 0) how[h](g, cal(g)[g.next], k++); if (!runNext(g)) break; }
      (rank[s] ??= []).push(teamTable(g).findIndex(t => t.tid === g.me) + 1); const all = TEAMS.map(t => four(g, t.tid)).sort((a, b) => b - a); (st[s] ??= []).push(four(g, g.me) - all[TEAMS.length >> 1]); if (s === S - 1) pk.push(picksOf(g, g.me).length);
      toDraft(g, LG); draftOn(g, true); aiContracts(g, g.me); openMarket(g); for (let i = 0; i < WAVES; i++) runWave(g, true); fill(g, g.me); nextSeason(g, LG); } }
  const m = (x: number[]) => (x.reduce((a, b) => a + b, 0) / x.length).toFixed(1); console.log(h.padEnd(8), 'place by season', rank.map(m).join(' '), '| starters against the median team', st.map(m).join(' '), '| picks left', m(pk)); }
void expiring; void resign; void tradeValue; void Y; void payroll; void ageOf;
