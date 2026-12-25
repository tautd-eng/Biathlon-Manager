// bun test/focus.ts – what a season or three of individual work brings, against the same athletes working on nothing useful
import { readFileSync } from 'fs';
import { Focus, ageOf, parseAthletes, parseLegends, rangeR, shotR, skiR } from '../src/biathlon/model';
import { Game, draftOn, live, newGame, nextSeason, runNext, toDraft } from '../src/biathlon/game';
import { WAVES, aiContracts, fill, openMarket, runWave } from '../src/biathlon/econ';
import { traits, TK } from '../src/biathlon/traits';
const csv = readFileSync('data/athletes-2027.csv', 'utf8'), leg = parseLegends(readFileSync('data/legends.csv', 'utf8'));
const half = (id: string) => /[02468]$/.test(id);
const read = (g: Game, f: Focus) => new Map(live(g).filter(a => a.tid).map(a => [a.id, f === 'ski' ? skiR(a) : f === 'range' ? rangeR(a) : f === 'prone' ? shotR(a.prone) : f === 'stand' ? shotR(a.stand) : traits(a, g.season)[f as TK] * 10]));
const go = (f: Focus | null, seed: number, seasons: number, of: Focus) => { const g = newGame(parseAthletes(csv), 'MON', seed), age = new Map(live(g).map(a => [a.id, ageOf(a, 2027)])), set = () => { for (const a of live(g)) a.foc = f && half(a.id) ? f : 'co'; }; set(); const was = read(g, of);
  for (let s = 0; s < seasons; s++) { while (runNext(g)); if (s === seasons - 1) { const mid = read(g, of); toDraft(g, leg); const now = read(g, of); return { was, mid, now, age }; } toDraft(g, leg); draftOn(g, true); aiContracts(g, g.me); openMarket(g); for (let i = 0; i < WAVES; i++) runWave(g, true); fill(g, g.me); nextSeason(g, leg); set(); } return null as any; };
const m = (x: number[]) => x.reduce((a, b) => a + b, 0) / Math.max(1, x.length);
for (const f of ['ski', 'range', 'prone', 'stand', 'en'] as Focus[]) { const line: string[] = []; for (const y of [1, 3]) { const d: [number, number][] = []; for (const seed of [1, 2, 3, 4, 5, 6]) { const A = go(f, seed, y, f), B = go(null, seed, y, f); for (const [id, v] of A.now) if (B.now.has(id) && A.was.has(id) && half(id)) d.push([A.age.get(id), v - B.now.get(id)]); } line.push(`after ${y}: up to 22 ${m(d.filter(x => x[0] <= 22).map(x => x[1])).toFixed(1)}, 23–27 ${m(d.filter(x => x[0] > 22 && x[0] < 28).map(x => x[1])).toFixed(1)}, older ${m(d.filter(x => x[0] > 27).map(x => x[1])).toFixed(1)}`); } console.log(f.padEnd(6), line.join(' | ')); }
