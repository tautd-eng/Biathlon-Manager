// Does the finder only show deals that really go through, and how long does it take?
import { readFileSync } from 'node:fs';
import { cal, newGame, runNext, squad } from '../src/biathlon/game';
import { parseAthletes, ovr, lost } from '../src/biathlon/model';
import { type Goal, assetName, findDeals, gainOf, illegal } from '../src/biathlon/econ';
const g = newGame(parseAthletes(readFileSync('data/athletes-2027.csv', 'utf8')), 'RBL', 5), C = cal(g); for (let i = 0; i < 12; i++) runNext(g); const next = C[g.next];
const show = (l: string, q: Parameters<typeof findDeals>[1]) => { const t = performance.now(), d = findDeals(g, q, next), ms = performance.now() - t; const bad = d.filter(x => illegal(g, g.me, x.tid, x.mine, x.theirs, next) || gainOf(g, x.tid, x.theirs, x.mine) < 0.006 - 1e-9 || Math.abs(gainOf(g, g.me, x.mine, x.theirs) - x.us) > 1e-6).length; console.log(l.padEnd(10), 'deals', d.length, 'wrong', bad, Math.round(ms) + ' ms'); for (const x of d.slice(0, 2)) console.log('    ', x.mine.map(k => assetName(g, k) + (g.athletes[k] ? ' ' + ovr(g.athletes[k]) : '')).join(' + '), '→', x.theirs.map(k => assetName(g, k) + (g.athletes[k] ? ' ' + ovr(g.athletes[k]) : '')).join(' + '), 'us', x.us.toFixed(3)); };
for (const goal of ['any', 'now', 'young', 'ski', 'shoot', 'cap', 'pick'] as Goal[]) show(goal, { goal });
const m = squad(g, g.me).sort((a, b) => lost(a) - lost(b)); show('give best', { goal: 'any', give: [m[0].id] }); show('give two', { goal: 'any', give: [m[3].id, m[5].id] });
const star = Object.values(g.athletes).filter(a => a.tid && a.tid !== g.me).sort((a, b) => lost(a) - lost(b)); show('want star', { goal: 'any', want: star[0].id }); show('want 40th', { goal: 'any', want: star[40].id });
