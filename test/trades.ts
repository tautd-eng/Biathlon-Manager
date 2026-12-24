// bun test/trades.ts – can the computer teams be fleeced? Relays by team? Reserves called up?
import { readFileSync } from 'fs';
import { parseAthletes, lost, ovr } from '../src/biathlon/model';
import { newGame, squad, starters, runNext, cal, name } from '../src/biathlon/game';
import { gainOf, illegal, picksOf, pickKey, propose } from '../src/biathlon/econ';
import { DISC } from '../src/biathlon/race';
import { TEAMS } from '../src/biathlon/teams';
const all = parseAthletes(readFileSync('data/athletes-2027.csv', 'utf8')), g = newGame(all, 'MON', 3), next = cal(g)[0];
const junk = squad(g, 'MON', 'M').at(-1)!, star = TEAMS.filter(t => t.tid !== 'MON').map(t => squad(g, t.tid, 'M')[0]).sort((a, b) => lost(a) - lost(b))[0];
console.log('junk', ovr(junk), 'for star', ovr(star), propose(g, star.tid!, [junk.id], [star.id], next));
console.log('junk and all own picks', propose(g, star.tid!, [junk.id, ...picksOf(g, 'MON').map(pickKey)], [star.id], next));
let yes = 0, up = 0, n = 0; for (const t of TEAMS) if (t.tid !== 'MON') for (const A of squad(g, 'MON')) for (const B of squad(g, t.tid, A.g)) { n++; if (illegal(g, 'MON', t.tid, [A.id], [B.id], next)) continue; if (gainOf(g, t.tid, [B.id], [A.id]) >= 0.006) { yes++; if (ovr(B) > ovr(A) + 3) up++; } }
console.log('one for one:', n, 'possible,', yes, 'accepted,', up, 'of them give me a clearly better athlete now');
const before = new Set(TEAMS.flatMap(t => squad(g, t.tid).filter(a => a.res).map(a => a.id))); let calls = 0, short = 0;
while (g.phase === 'season') { const r = runNext(g)!; if (DISC[r.def.d].rel && !r.rows.every(x => TEAMS.some(t => t.tid === x.id))) console.log('RELAY NOT BY TEAM'); if (r.def.lvl === 'WC') for (const t of TEAMS) for (const x of ['M', 'W'] as const) { const s = starters(g, t.tid, x); if (s.some(a => a.res)) calls++; if (s.length < 4) short++; } }
console.log('call-ups (team-races)', calls, 'short of four', short, '|', g.past[0].big.gold.filter(x => /Relay/.test(x.race)).map(x => x.race + ': ' + x.who).join(', '));
