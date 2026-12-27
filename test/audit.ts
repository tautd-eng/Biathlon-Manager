// The long check of the inside: many seasons, and after every step nothing may break a rule.
import { readFileSync } from 'node:fs';
import { type Game, arrive, cal, draftOn, live, name, newGame, nextSeason, runNext, setReserve, squad, starters, teamTable, toDraft, totals } from '../src/biathlon/game';
import { ageOf, ovr, parseAthletes, parseLegends, returners } from '../src/biathlon/model';
import { MIN, WAVES, Y, aiContracts, fill, findDeals, doTrade, openMarket, payroll, picksOf, runWave } from '../src/biathlon/econ';
import { DISC, pointsFor, relayPoints } from '../src/biathlon/race';
import { liveOf, courseOf } from '../src/biathlon/timeline';
import { SQUAD, START, TEAMS } from '../src/biathlon/teams';
const NG = +(process.argv[2] ?? 2), NS = +(process.argv[3] ?? 12), A = parseAthletes(readFileSync('data/athletes-2027.csv', 'utf8')), LG = returners(parseLegends(readFileSync('data/legends.csv', 'utf8')), parseAthletes(readFileSync('data/athletes-2027.csv', 'utf8')));
const bad = new Map<string, [number, string]>(), no = (k: string, x: string) => { const b = bad.get(k); if (b) b[0]++; else bad.set(k, [1, x]); };
const fin = (o: any, path: string, depth = 0): void => { if (depth > 6) return; if (typeof o === 'number') { if (!Number.isFinite(o)) no('number that is none', path); } else if (typeof o === 'string') { if (/undefined|NaN|\[object|null/.test(o)) no('broken text', path + ': ' + o.slice(0, 90)); } else if (o && typeof o === 'object') for (const k in o) fin(o[k], path.length < 60 ? path + '.' + k : path, depth + 1); };
function rules(g: Game, at: string) {
  const y = Y(g), seen = new Set<string>();
  for (const t of TEAMS) { const q = squad(g, t.tid); for (const a of q) { if (seen.has(a.id)) no('two teams', a.id); seen.add(a.id); if (!a.c && g.phase === 'season') no('no contract', at + name(a)); if (a.c && (a.c.sal < MIN - 1e-9 || a.c.sal > 0.251)) no('salary out of bounds', `${name(a)} ${a.c.sal}`); if (ageOf(a, g.season) < 17 || ageOf(a, g.season) > 46) no('age', `${name(a)} ${ageOf(a, g.season)}`); }
    if (g.phase === 'season') for (const x of ['M', 'W'] as const) { const n = squad(g, t.tid, x); if (n.length !== SQUAD) no('squad size', `${at} ${t.name} ${x} ${n.length}`); if (n.filter(a => a.res).length !== SQUAD - START) no('reserves', `${at} ${t.name} ${x} ${n.filter(a => a.res).length}`); const s = starters(g, t.tid, x); if (s.length !== START || new Set(s).size !== START) no('starters', `${at} ${t.name} ${x} ${s.length}`); }
    if (g.phase === 'season' && payroll(g, t.tid) > 1.565) no('over the cap', `${at} ${t.name} ${payroll(g, t.tid).toFixed(3)}`); }
  const key = new Set<string>(); for (const p of g.picks) { const k = `${p.s}|${p.round}|${p.orig}`; if (key.has(k)) no('pick twice', k); key.add(k); if (!TEAMS.some(t => t.tid === p.owner)) no('pick without owner', k); }
  void y;
}
const T0 = performance.now(), size: number[] = [], champs: string[] = [], winners = new Map<string, number>(); let races = 0, slow = 0;
for (let n = 0; n < NG; n++) { const g = newGame(A, ['RBL', 'MON'][n % 2], 100 + n);
  for (let s = 0; s < NS; s++) {
    while (g.next < cal(g).length) { const nx = cal(g)[g.next], tt = performance.now(); arrive(g); if (g.next % 17 === 5 && n % 2) { const d = findDeals(g, { goal: 'now' }, nx)[0]; if (d) doTrade(g, g.me, d.tid, d.mine, d.theirs); } if (g.next % 23 === 3) { const q = squad(g, g.me, 'M'); setReserve(g, g.me, 'M', q[(g.next * 7) % 6].id); }
      const r = runNext(g); races++; slow = Math.max(slow, performance.now() - tt); if (!r) break; const R = r.rows, rel = !!DISC[r.def.d].rel; for (let i = 0; i < R.length; i++) { if (R[i].rank !== i + 1 && R[i].t !== R[i - 1]?.t) no('rank', `${r.def.d} ${i} ${R[i].rank}`); if (i && R[i].t < R[i - 1].t - 1e-6) no('order', `${r.def.place} ${r.def.d} ${i}`); if (R[i].miss.some(m => m < 0 || m > 5)) no('misses', R[i].miss.join()); }
      if (new Set(R.map(x => x.id)).size !== R.length) no('twice in a race', r.def.d);
      if (g.next % 5 === 0) { const L = liveOf(r, g); for (const q of L.racers) { if (Math.abs(q.cp.at(-1)! - q.x.t) > 0.051 && !['PU', 'TP'].includes(r.def.d)) no('live time is not the result', `${r.def.d} ${q.cp.at(-1)} ${q.x.t}`); for (let j = 1; j < q.at.length; j++) if (q.at[j] < q.at[j - 1] - 1e-6) no('clock runs back', r.def.d); for (const z of q.segs) if (!(z.t1 > z.t0)) no('segment without time', `${r.def.d} ${z.k}`); if (((q.x as any).shots as string[]).length !== q.x.miss.length) no('shots', r.def.d); ((q.x as any).shots as string[]).forEach((h, i) => { if (!rel && [...h].filter(c => c === '0').length !== q.x.miss[i]) no('targets do not match the misses', `${r.def.d} ${h} ${q.x.miss[i]}`); }); }
        const o = [...L.racers].sort((a, b) => (L.interval ? a.cp.at(-1)! - b.cp.at(-1)! : a.end - b.end)); o.forEach((q, i) => { if (Math.abs(q.x.rank - i - 1) > 0 && Math.abs(q.x.t - (o[q.x.rank - 1]?.x.t ?? 0)) > 0.11) no('live order is not the result', `${r.def.d} ${r.def.place} ${q.x.rank} came ${i + 1}`); }); void courseOf; }
      if (!rel && r.def.lvl === 'WC' && R[0]) { const w = g.athletes[R[0].id]; if (!w) no('winner unknown', R[0].id); winners.set(name(w), (winners.get(name(w)) ?? 0) + 1); }
      if (g.next % 9 === 0) rules(g, `${n}/${s}/${g.next} `); }
    for (const x of ['M', 'W'] as const) { const t = totals(g, 'WC', x); for (let i = 1; i < t.length; i++) if (t[i].pts > t[i - 1].pts) no('standings order', x); }
    fin(g.news.slice(0, 200), 'news'); fin(g.trades, 'trades'); fin(teamTable(g), 'table'); if (s % 4 === 0) fin(Object.values(g.athletes).slice(-400), 'athletes'); champs.push(teamTable(g)[0].tid); size.push(JSON.stringify(g).length / 1e6);
    toDraft(g, LG); rules(g, 'draft '); draftOn(g, true); aiContracts(g, g.me); openMarket(g); for (let i = 0; i < WAVES; i++) runWave(g, true); fill(g, g.me); nextSeason(g, LG); rules(g, `${n}/${s} new season `); if (picksOf(g, g.me).length < 1) no('no picks', String(g.season)); } }
void pointsFor; void relayPoints;
console.log(`${races} races in ${((performance.now() - T0) / 1000).toFixed(0)} s, slowest step ${slow.toFixed(0)} ms; save grows ${size.slice(0, NS).map(x => x.toFixed(1)).join(' ')} MB`); console.log('champions', champs.join(' '));
if (!bad.size) console.log('nothing broken'); for (const [k, [c, x]] of bad) console.log('BAD', k, c, '|', x);
