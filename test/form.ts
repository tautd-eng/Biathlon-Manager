// bun test/form.ts – leagues of other sizes: any teams, squads full, line-ups, lottery, pay, saving and switching between games of different size.
import { readFileSync } from 'fs';
import { ageOf, lost, parseAthletes, parseLegends, returners } from '../src/biathlon/model';
import { type Game, draftOn, live, newGame, nextSeason, runNext, squad, starters, teamTable, toDraft, freeAgents } from '../src/biathlon/game';
import { HARD, MAX, WAVES, aiContracts, fill, openMarket, payroll, runWave } from '../src/biathlon/econ';
import { ALL, CLASSIC, FORMS, type Form, SQUAD, START, TEAMS, USUAL, shape } from '../src/biathlon/teams';
import { upgrade } from '../src/biathlon/staff';
import { DISC } from '../src/biathlon/race';
const csv = readFileSync('data/athletes-2027.csv', 'utf8'), A = () => parseAthletes(csv), leg = returners(parseLegends(readFileSync('data/legends.csv', 'utf8')), A()); let bad = 0; const no = (ok: boolean, t: string) => { if (!ok) { bad++; console.log('BAD', t); } };
const F = (t: string[]): Form => ({ t, start: FORMS[0].start, squad: FORMS[0].squad, top: FORMS[0].top }), last = ALL.slice(8).map(t => t.tid), odd = ALL.filter((_, i) => i % 3).map(t => t.tid);
const check = (g: Game, f: Form, when: string) => { shape(g.fmt); no(TEAMS.length === f.t.length && SQUAD === f.squad && START === f.start, `${when}: shape`); for (const t of TEAMS) for (const x of ['M', 'W'] as const) { const q = squad(g, t.tid, x); no(q.length === f.squad, `${when}: ${t.name} has ${q.length} ${x}`); no(q.filter(a => a.res).length === f.squad - f.start, `${when}: ${t.name} ${x} reserves ${q.filter(a => a.res).length}`); } for (const a of live(g)) no(!a.tid || f.t.includes(a.tid), `${when}: ${a.last} on a team that is not here`); for (const t of TEAMS) no(payroll(g, t.tid) <= HARD + 1e-6, `${when}: ${t.name} pays ${payroll(g, t.tid).toFixed(2)}`); no(live(g).every(a => !a.c || a.c.sal <= MAX + 1e-9), `${when}: more than the highest salary`); };
for (const [nm, f, fan] of [['usual', F(USUAL), false], ['the other end', F(last), false], ['fantasy', F(odd), true], ['classic', CLASSIC, false]] as [string, Form, boolean][]) {
  let g = newGame(A(), f.t[3], 77, fan, undefined, leg, f); if (fan) { draftOn(g, true); no(g.phase === 'season', 'the fantasy draft does not end: ' + g.phase); } check(g, f, nm + ' at the start');
  for (let s = 0; s < 3; s++) { let n = 0; while (runNext(g)) { const r = g.done.at(-1)!; if (r.def.lvl === 'WC' && n++ < 6) { const by: Record<string, number> = {}; for (const z of r.rows) by[z.tid ?? '-'] = (by[z.tid ?? '-'] ?? 0) + 1; if (DISC[r.def.d].rel) no(r.rows.length === f.t.length, `${nm}: ${r.rows.length} relay teams`); else if (r.def.d === 'SP' || r.def.d === 'IN') no(Object.entries(by).every(([t, k]) => t === '-' || k <= f.start) && r.rows.length >= f.start * f.t.length - 12, `${nm}: starters ${JSON.stringify(by)}`); } }
    no(teamTable(g).length === f.t.length, nm + ' table'); toDraft(g, leg); no(g.draft!.length === f.t.length * 3, `${nm}: ${g.draft?.length} picks`); if (g.lott) no(g.lott.now.length === (f.t.length > 20 ? 11 : 7), `${nm}: lottery of ${g.lott.now.length}`);
    draftOn(g, true); aiContracts(g, g.me); openMarket(g); const fa = freeAgents(g).length; for (let i = 0; i < WAVES; i++) runWave(g, true); fill(g, g.me); nextSeason(g, leg); check(g, f, `${nm} season ${s + 2}`);
    // saved, another league opened, this one again
    const txt = JSON.stringify(g); newGame(A(), 'MON', 5, false, undefined, leg, s % 2 ? CLASSIC : F(last)); g = upgrade(JSON.parse(txt), A(), leg); check(g, f, `${nm} opened again`); void fa; }
  console.log(nm, 'ok', live(g).length, 'athletes', live(g).filter(a => !a.tid).length, 'without a team'); }
void ageOf; void lost; console.log(bad ? `${bad} problems` : 'no problems');
