// bun test/caps.ts [games] [seasons] – how full the caps are in the season, by the plan of the team, and what is paid by rating.
import { readFileSync } from 'node:fs';
import { draftOn, live, newGame, nextSeason, runNext, squad, teamTable, toDraft } from '../src/biathlon/game';
import { ovr, parseAthletes, parseLegends, returners } from '../src/biathlon/model';
import { MAX, WAVES, aiContracts, fill, openMarket, payroll, runWave } from '../src/biathlon/econ';
import { planOf } from '../src/biathlon/office';
import { TEAMS } from '../src/biathlon/teams';
const LG = returners(parseLegends(readFileSync('data/legends.csv', 'utf8')), parseAthletes(readFileSync('data/athletes-2027.csv', 'utf8'))), A = parseAthletes(readFileSync('data/athletes-2027.csv', 'utf8')), P: number[] = [], W: Record<string, number[]> = {}, B: Record<number, number[]> = {}, champ: string[] = []; let maxed = 0, seasons = 0, rich5 = 0;
for (let n = 0; n < +(process.argv[2] ?? 2); n++) { const g = newGame(A, 'RBL', 60 + n * 7); let last = ''; for (let s = 0; s < +(process.argv[3] ?? 10); s++) {
  if (s) { seasons++; for (const t of TEAMS) { const p = payroll(g, t.tid); P.push(p); (W[planOf(g, t.tid)!.way] ??= []).push(p); if (squad(g, t.tid).filter(a => ovr(a) >= 90).length >= 4) rich5++; } for (const a of live(g)) if (a.tid && a.c) { (B[Math.min(95, Math.floor(ovr(a) / 5) * 5)] ??= []).push(a.c.sal); if (a.c.sal >= MAX - 0.0051) maxed++; } }
  while (runNext(g)); const c = teamTable(g)[0].tid; champ.push(c === last ? '=' : c); last = c; toDraft(g, LG); draftOn(g, true); aiContracts(g, g.me); openMarket(g); for (let i = 0; i < WAVES; i++) runWave(g, true); fill(g, g.me); nextSeason(g, LG); } champ.push('|'); }
P.sort((a, b) => a - b); const q = (f: number) => (100 * P[Math.floor(f * (P.length - 1))]).toFixed(0) + '%', avg = (x: number[]) => (100 * x.reduce((a, b) => a + b, 0) / x.length).toFixed(1) + '%';
console.log('payroll: lowest', q(0), 'quarter', q(0.25), 'median', q(0.5), 'three quarters', q(0.75), 'highest', q(1), '| mean', avg(P), '| over 100%', (100 * P.filter(p => p > 1).length / P.length).toFixed(0) + '% of teams, over 110%', (100 * P.filter(p => p > 1.1).length / P.length).toFixed(0) + '%');
console.log('by plan', Object.entries(W).map(([k, v]) => k + ' ' + avg(v)).join(', ')); console.log('by rating', Object.entries(B).sort((a, b) => +b[0] - +a[0]).map(([k, v]) => `${k}+ ${avg(v)}`).join(', '), '| on the highest salary', (maxed / seasons).toFixed(1), '| teams with four of 90+', (rich5 / seasons).toFixed(1)); console.log('champions', champ.join(' '));
