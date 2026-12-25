// bun test/six.ts – a save with five of each gender becomes one with six, in the middle of a season, and plays on.
import { readFileSync } from 'fs';
import { parseAthletes, parseLegends } from '../src/biathlon/model';
import { covering, ill, live, newGame, runNext, setReserve, squad, starters, name } from '../src/biathlon/game';
import { payroll, sixth } from '../src/biathlon/econ';
import { upgrade } from '../src/biathlon/staff';
import { TEAMS } from '../src/biathlon/teams';
const g = newGame(parseAthletes(readFileSync('data/athletes-2027.csv', 'utf8')), 'MON', 4); for (let i = 0; i < 12; i++) runNext(g); void parseLegends; void sixth;
for (const t of TEAMS) for (const x of ['M', 'W'] as const) { const z = squad(g, t.tid, x).at(-1)!; z.tid = null; z.c = undefined; z.res = z.down = false; const q = squad(g, t.tid, x); q.forEach((a, i) => { a.res = a.down = i === 4; }); }
delete g.sq; upgrade(g); const bad = TEAMS.filter(t => (['M', 'W'] as const).some(x => { const q = squad(g, t.tid, x); return q.length !== 6 || q.filter(a => a.res).length !== 2; })); console.log('squads wrong', bad.length, 'news:', g.news[0].t, '| pay', payroll(g, 'MON').toFixed(2));
const q = squad(g, 'MON', 'W'), show = (l: string) => console.log(l.padEnd(30), 'start', starters(g, 'MON', 'W').map(name).join(', '), '| called up', q.filter(a => covering(g, a)).map(name).join(', ') || '–');
show('as it is'); setReserve(g, 'MON', 'W', q[0].id); show('best one to the reserves'); setReserve(g, 'MON', 'W', q[5].id); show('weakest may start'); g.out[starters(g, 'MON', 'W')[0].id] = 2; show('one starter ill'); g.out[starters(g, 'MON', 'W')[0].id] = 2; show('two starters ill'); g.out[starters(g, 'MON', 'W')[0].id] = 2; show('three ill'); void ill; void live; while (runNext(g)); console.log('season ends', g.phase);
