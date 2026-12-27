// a manager who builds on free agents: keeps everybody rated 82+, bids for the best on the market while there is room
import { readFileSync } from 'fs';
import { ageOf, ovr, parseAthletes, parseLegends, returners } from '../src/biathlon/model';
import { type Game, draftOn, live, newGame, nextSeason, runNext, squad, teamTable, toDraft } from '../src/biathlon/game';
import * as E from '../src/biathlon/econ';
import { FORMS, TEAMS, USUAL, SQUAD } from '../src/biathlon/teams';
const D = 'data/', csv = readFileSync(D + 'athletes-2027.csv', 'utf8'), leg = returners(parseLegends(readFileSync(D + 'legends.csv', 'utf8')), parseAthletes(csv)), top = +process.argv[2], seeds = process.argv[3].split(',').map(Number), big = process.argv[4] === '24';
for (const sd of seeds) { const g: Game = newGame(parseAthletes(csv), 'MON', sd, false, undefined, leg, big ? undefined : { t: USUAL, start: FORMS[0].start, squad: FORMS[0].squad, top }), out: string[] = [];
  for (let s = 0; s < 7; s++) { while (runNext(g)); const q = squad(g, 'MON').map(ovr).sort((a, b) => b - a); out.push(`${teamTable(g).findIndex(t => t.tid === 'MON') + 1}.(${q.filter(v => v >= 85).length}/${q.filter(v => v >= 80).length} ${(E.payroll(g, 'MON') * 100).toFixed(0)}%)`);
    toDraft(g, leg); draftOn(g, true); for (const a of E.expiring(g, 'MON').sort((x, y) => ovr(y) - ovr(x))) if (ovr(a) >= 80) for (const n of [2, 1, 3]) if (E.resign(g, a.id, n)) break; E.aiContracts(g, 'MON'); for (const a of squad(g, 'MON')) if (a.c && a.c.exp >= E.Y(g) && ovr(a) < 77 && ageOf(a, E.Y(g)) > 23) E.release(g, a.id);
    E.openMarket(g); for (let w = 0; w < E.WAVES; w++) { let left = E.room(g, 'MON'); const need = { M: SQUAD - squad(g, 'MON', 'M').filter(a => (a.c?.exp ?? 0) >= E.Y(g)).length, W: SQUAD - squad(g, 'MON', 'W').filter(a => (a.c?.exp ?? 0) >= E.Y(g)).length };
      for (const a of E.pool(g).sort((x, y) => ovr(y) - ovr(x)).slice(0, 30)) { if (ovr(a) < 80 || need[a.g] <= 0) continue; const n = ageOf(a, E.Y(g)) > 31 ? 1 : 2, p = Math.min(E.MAX, Math.round(E.floorAsk(g, a, n) * 1.12 * 200) / 200); if (p > left) continue; g.bids = g.bids.filter(b => !(b.tid === 'MON' && b.id === a.id)); g.bids.push({ tid: 'MON', id: a.id, sal: p, n }); left -= p; need[a.g]--; }
      E.runWave(g); } E.fill(g, 'MON'); nextSeason(g, leg); }
  console.log('top', E.MAX, 'seed', sd, out.join(' ')); void live; void TEAMS; }
