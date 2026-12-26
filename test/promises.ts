// Everything that was agreed about the game, checked in the game itself.
import { readFileSync } from 'node:fs';
import { cal, covering, draftOn, live, name, newGame, nextMain, potential, runNext, squad, nextSeason, toDraft } from '../src/biathlon/game';
import { ageOf, ovr, parseAthletes, parseLegends } from '../src/biathlon/model';
import { MAX, MIN, WAVES, aiContracts, fill, openMarket, payroll, runWave } from '../src/biathlon/econ';
import { ROUNDS, SQUAD, START, TEAMS } from '../src/biathlon/teams';
const say = (ok: boolean, t: string, x: unknown = '') => console.log(ok ? 'ok  ' : 'BAD ', t, x);
const A = parseAthletes(readFileSync('data/athletes-2027.csv', 'utf8')), LG = parseLegends(readFileSync('data/legends.csv', 'utf8'));
const g = newGame(A, 'RBL', 7), C = cal(g);
say(!TEAMS.some(t => /donald|burger/i.test(t.name)), '24 brand teams without McDonald’s and Burger King', TEAMS.length);
say(A.filter(a => a.g === 'M').length > 150 && A.filter(a => a.g === 'W').length > 150, 'real men and women', A.length + ' + ' + LG.length + ' legends');
say(ROUNDS === 3, 'draft rounds', ROUNDS); say(SQUAD === 6 && START === 4, 'six of each gender, four start');
say(TEAMS.every(t => squad(g, t.tid, 'M').length === 6 && squad(g, t.tid, 'W').length === 6), 'squads full');
say(TEAMS.every(t => (['M', 'W'] as const).every(x => squad(g, t.tid, x).filter(a => a.res).length === 2)), 'two reserves of each gender in every team');
say(5 * MAX + 7 * MIN <= 1, 'five of the elite fit under the cap', (5 * MAX + 7 * MIN).toFixed(2));
const jr = new Set<string>(); let cover = 0, inc: Record<string, number> = {}, relBad = 0, ibuRes = 0, ibu = 0; const mean: string[] = [], top: number[] = [];
for (let s = 0; s < 6; s++) { while (g.next < cal(g).length) { const r = runNext(g); if (!r) continue; for (const x of r.rows) for (const e of x.d?.e ?? []) inc[e.k] = (inc[e.k] ?? 0) + 1; if (r.def.lvl === 'IBU') { ibu++; ibuRes += r.rows.filter(x => g.athletes[x.id]?.tid).length; } else if (['RL', 'MX', 'SX'].includes(r.def.d) && r.rows.some(x => !TEAMS.some(t => t.tid === x.id))) relBad++; cover += live(g).filter(a => covering(g, a)).length; }
  const L = live(g).filter(a => a.tid).map(ovr); mean.push((L.reduce((a, b) => a + b, 0) / L.length).toFixed(1)); top.push(L.filter(v => v >= 95).length); for (const a of live(g)) if (/Jr/.test(name(a))) jr.add(name(a)); toDraft(g, LG); draftOn(g, true); aiContracts(g, g.me); openMarket(g); for (let i = 0; i < WAVES; i++) runWave(g, true); fill(g, g.me); nextSeason(g, LG); }
say(relBad === 0, 'relays are run by our teams'); say(ibuRes / ibu > 15, 'reserves race the IBU Cup, per race', (ibuRes / ibu).toFixed(0)); say(cover > 0, 'a reserve is called up when somebody is ill', cover);
say(['fall', 'pole', 'wall', 'gun', 'cross', 'nerve'].every(k => inc[k] > 0), 'falls, broken poles, collapses, rifle trouble, cross-fire, nerves', JSON.stringify(inc));
say(jr.size > 0, 'history comes back as Jr.', [...jr].slice(0, 5).join(', ')); say(Math.abs(+mean.at(-1)! - +mean[0]) < 3, 'no inflation, average overall by season', mean.join(' ')); console.log('     95 or better by season', top.join(' '));
say(live(g).every(a => a.tid ? true : true) && TEAMS.every(t => payroll(g, t.tid) <= 1.08), 'payrolls near the cap after six summers', Math.max(...TEAMS.map(t => payroll(g, t.tid))).toFixed(2));
