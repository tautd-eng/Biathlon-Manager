// bun test/inflation.ts [games] [seasons] – does the overall rating keep its meaning over the decades?
import { readFileSync } from 'fs';
import { Athlete, ageOf, ovr, parseAthletes, parseLegends, shotR, skiR } from '../src/biathlon/model';
import { draftOn, live, newGame, nextSeason, runNext, toDraft } from '../src/biathlon/game';
import { WAVES, aiContracts, fill, openMarket, runWave } from '../src/biathlon/econ';
const N = +(process.argv[2] ?? 3), S = +(process.argv[3] ?? 30), csv = readFileSync('data/athletes-2027.csv', 'utf8'), leg = parseLegends(readFileSync('data/legends.csv', 'utf8')), R: Record<string, number[][]> = {}, C: Record<number, number[]> = {}, m = (x: number[]) => x.reduce((a, b) => a + b, 0) / Math.max(1, x.length);
for (let n = 0; n < N; n++) { const g = newGame(parseAthletes(csv), 'MON', 40 + n), old = new Map<string, number>();
  for (let s = 0; s < S; s++) { for (const x of ['W', 'M'] as const) { const q = live(g).filter(a => a.g === x && a.tid).sort((a, b) => ovr(b) - ovr(a)), o = q.map(ovr), sk = q.map(skiR).sort((a, b) => b - a), sh = q.map((a: Athlete) => (shotR(a.prone) + shotR(a.stand)) / 2);
      (R[x + s] ??= []).push([o[0], o.filter(v => v >= 95).length, o.filter(v => v >= 90).length, o.filter(v => v >= 82).length, m(o.slice(0, 30)), o[Math.floor(o.length / 2)], m(o), o[Math.floor(o.length * 0.9)], m(sk.slice(0, 30)), m(sh)]); }
    for (const a of live(g)) if (a.tid) { const b = old.get(a.id), age = ageOf(a, g.season); if (b !== undefined && age >= 20 && age < 38) (C[age] ??= []).push(ovr(a) - b); old.set(a.id, ovr(a)); }
    while (runNext(g)); toDraft(g, leg); draftOn(g, true); aiContracts(g, g.me); openMarket(g); for (let i = 0; i < WAVES; i++) runWave(g, true); fill(g, g.me); nextSeason(g, leg); } }
for (const x of ['W', 'M']) { console.log(x === 'W' ? '\nWomen on teams' : '\nMen on teams', ' best | 95+ | 90+ | 82+ | average of 30 best | median | average | weakest tenth | 30 best: speed | average shooting'); for (let s = 0; s < S; s += s < 4 ? 1 : 3) { const v = R[x + s]; console.log(2027 + s, v[0].map((_, i) => m(v.map(z => z[i])).toFixed(1).padStart(7)).join(' ')); } }
console.log('\nchange of overall from one season to the next, by age: ' + Object.entries(C).map(([a, v]) => `${a}: ${m(v) >= 0 ? '+' : ''}${m(v).toFixed(1)}`).join('  '));
