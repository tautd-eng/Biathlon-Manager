// bun test/office.ts [seasons] – the rules of team building: plans, core, restricted free agents, first picks, locks.
import { readFileSync } from 'node:fs';
import { arrive, cal, draftOn, live, newGame, nextSeason, runNext, squad, toDraft } from '../src/biathlon/game';
import { ageOf, ovr, parseAthletes, parseLegends, returners } from '../src/biathlon/model';
import * as E from '../src/biathlon/econ';
import { planOf } from '../src/biathlon/office';
import { SQUAD, TEAMS } from '../src/biathlon/teams';
const LG = returners(parseLegends(readFileSync('data/legends.csv', 'utf8')), parseAthletes(readFileSync('data/athletes-2027.csv', 'utf8'))), g = newGame(parseAthletes(readFileSync('data/athletes-2027.csv', 'utf8')), 'RBL', 14), ways: Record<string, number> = {}, S = +(process.argv[2] ?? 8);
let sheets = 0, kept = 0, matched = 0, rf = 0, noFirst = 0, coreSold = 0, trades = 0, flips = 0, top = 0, vets = [0, 0], order: Record<string, number[]> = {};
for (let s = 0; s < S; s++) {
  while (g.next < cal(g).length) { const was = new Map(live(g).map(a => [a.id, a.tid])), fo = (planOf(g, 'RBL'), g.fo!), n = g.trades.length; arrive(g); if (!runNext(g)) break; if (g.trades.length !== n) for (const a of live(g)) { const t = was.get(a.id); if (t && a.tid && t !== a.tid) { trades++; if (fo[t]?.core.includes(a.id)) coreSold++; if (ageOf(a, g.season) >= 29) vets[fo[t]?.way === 'tank' ? 0 : 1]++; } } }
  const T = Object.entries(g.fo!); for (const [, p] of T) ways[p.way] = (ways[p.way] ?? 0) + 1; T.forEach(([t, p], i) => { void t; (order[p.way] ??= []).push(i + 1); });
  for (const t of TEAMS) if (!E.picksOf(g, t.tid).some(p => p.round === 1)) noFirst++;
  toDraft(g, LG); draftOn(g, true); const mineR = squad(g, g.me).filter(a => a.drafted?.tid === g.me && a.c?.exp === a.drafted.s + 3).length; void mineR; E.openMarket(g); rf += live(g).filter(a => a.fa?.r && a.fa.s === E.Y(g)).length;
  for (let i = 0; i < E.WAVES; i++) { E.runWave(g); for (const sh of [...(g.sheets ?? [])]) { sheets++; const pay = E.payroll(g, g.me); if (E.match(g, sh, squad(g, g.me, g.athletes[sh.id].g).at(-1)?.id)) { kept++; if (g.athletes[sh.id].tid !== g.me || E.payroll(g, g.me) > E.HARD + 1e-9) console.log('BAD match', pay); } } matched += live(g).filter(a => a.fa?.r && a.fa.s === E.Y(g) && a.tid === a.fa.tid && a.tid !== g.me).length * +(i === E.WAVES - 1); }
  for (const t of TEAMS) top = Math.max(top, E.payroll(g, t.tid)); E.fill(g, g.me); for (const t of TEAMS) for (const x of ['M', 'W'] as const) if (squad(g, t.tid, x).length > SQUAD) console.log('BAD squad', t.name, x, squad(g, t.tid, x).length); nextSeason(g, LG); if (g.phase !== 'season') { console.log('BAD stuck', g.phase, E.payroll(g, g.me)); break; }
}
console.log('plans', Object.entries(ways).map(([k, v]) => `${k} ${(v / S).toFixed(1)} teams, mean strength place ${(order[k].reduce((a, b) => a + b, 0) / order[k].length).toFixed(0)}`).join(' | '));
console.log(`athletes traded in the winter ${trades}, from a core ${coreSold}, veterans sold by teams that start again ${vets[0]}, by others ${vets[1]}`); console.log(`restricted ${rf}, back with their team ${matched}, offers to mine ${sheets}, matched by me ${kept}`); console.log(`teams without any first pick ${noFirst}; highest payroll ${(top * 100).toFixed(0)}%`); void ovr; void flips; void planOf;
