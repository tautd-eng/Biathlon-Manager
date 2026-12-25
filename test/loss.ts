// Is the "last four races" figure fair? Over the whole league it should be about zero
import { readFileSync } from 'node:fs';
import { cal, newGame, runNext } from '../src/biathlon/game';
import { parseAthletes } from '../src/biathlon/model';
import { lossOf } from '../src/biathlon/loss';
for (const seed of [5, 6, 7]) { const g = newGame(parseAthletes(readFileSync('data/athletes-2027.csv', 'utf8')), 'RBL', seed), C = cal(g), at = [28, 45, C.length]; for (const n of at) { while (g.next < n) runNext(g); const v = Object.keys(g.athletes).map(id => lossOf(g, id)).filter(l => l?.trend != null).map(l => l!), m = (f: (l: (typeof v)[0]) => number) => (v.reduce((a, l) => a + f(l), 0) / v.length).toFixed(1); console.log(seed, 'after', n, 'n', v.length, 'mean trend', m(l => l.trend!), 'better', v.filter(l => l.trend! < -3).length, 'worse', v.filter(l => l.trend! > 3).length, 'ski', m(l => l.ski), 'range', m(l => l.range), 'prone', m(l => l.prone), 'stand', m(l => l.stand)); } }
