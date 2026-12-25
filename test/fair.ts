// bun test/fair.ts [seasons] – my team left alone (summers settled by the computer) against the other 23: is it treated like them?
import { readFileSync } from 'fs';
import { lost, parseAthletes, parseLegends } from '../src/biathlon/model';
import { draftOn, newGame, nextSeason, runNext, setReserve, squad, teamTable, toDraft } from '../src/biathlon/game';
import { WAVES, aiContracts, doTrade, fill, openMarket, payroll, runWave } from '../src/biathlon/econ';
import { powerList } from '../src/biathlon/league';
import { ROLES, starsOf } from '../src/biathlon/staff';
const ALL = readFileSync('data/athletes-2027.csv', 'utf8'), LEG = parseLegends(readFileSync('data/legends.csv', 'utf8')), N = +(process.argv[2] ?? 8), mode = process.argv[3] ?? '';
let deals = 0; const P: number[] = [], W: number[][] = [], pay: number[] = [], pay2: number[] = [], st: number[] = [], st2: number[] = [], mid: number[] = [];
for (const [sd, tid] of [[3, 'MON'], [9, 'LEK'], [21, 'BMW'], [33, 'SUU'], [47, 'HEL']] as const) { const g = newGame(parseAthletes(ALL), tid, sd); for (let s = 0; s < N; s++) { let n = 0; while (g.phase === 'season') { if (mode === 'take' && g.offers.length) { const o = g.offers[0]; doTrade(g, o.from, g.me, o.gives, o.wants); deals++; } if (mode === 'res' && n++ % 6 === 0) for (const x of ['M', 'W'] as const) setReserve(g, g.me, x); runNext(g); }
  const o = powerList(g); P.push(teamTable(g).findIndex(t => t.tid === tid) + 1); (W[s] ??= []).push(o.findIndex(x => x[0] === tid) + 1); pay.push(payroll(g, tid)); pay2.push(payroll(g, o[12][0])); st.push(ROLES.reduce((q, [r]) => q + starsOf(g, tid, r), 0)); st2.push(ROLES.reduce((q, [r]) => q + starsOf(g, o[12][0], r), 0)); const bad = (['M', 'W'] as const).filter(x => { const q = squad(g, tid, x), r = q.find(a => a.res)!; return q.some(a => !a.res && lost(a) > lost(r) + 3); }).length; mid.push(bad);
  toDraft(g, LEG); draftOn(g, true); aiContracts(g, g.me); openMarket(g); for (let i = 0; i < WAVES; i++) runWave(g, true); fill(g, g.me); nextSeason(g, LEG); } }
const m = (x: number[]) => (x.reduce((a, b) => a + b, 0) / x.length).toFixed(2); console.log(mode || 'alone', 'deals', deals, 'place', m(P), 'of 12.5 | strength by season', W.map(m).join(' '), '| payroll', m(pay), 'others', m(pay2), '| coaches’ stars', m(st), 'others', m(st2), '| better man in reserve', m(mid));
