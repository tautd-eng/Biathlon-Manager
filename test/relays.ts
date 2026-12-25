// bun test/relays.ts [games] > sim-relays.json – relays leg by leg, to hold against real ones with prep/ibu/relays.py
import { readFileSync } from 'fs';
import { parseAthletes } from '../src/biathlon/model';
import { newGame, runNext } from '../src/biathlon/game';
import { DISC } from '../src/biathlon/race';
const out: any[] = [], csv = readFileSync('data/athletes-2027.csv', 'utf8');
for (let n = 0; n < +(process.argv[2] ?? 8); n++) { const g = newGame(parseAthletes(csv), 'MON', 300 + n); for (let r = runNext(g); r; r = runNext(g)) if (DISC[r.def.d].rel && r.def.lvl !== 'STAR') out.push({ k: r.def.d === 'RL' ? 'RL' + r.def.g : r.def.d, teams: r.rows.map(x => ({ t: x.t, legs: x.split, loops: [0, 2, 4, 6].map(i => x.miss[i] + x.miss[i + 1]), spares: [0, 2, 4, 6].map(i => x.d!.s[i].length + x.d!.s[i + 1].length - 10), stand: [1, 3, 5, 7].map(i => [x.miss[i], x.d!.s[i].length - 5]) })) }); }
console.log(JSON.stringify(out));
