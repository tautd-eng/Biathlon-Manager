// bun test/lineup.ts – does the outlook before a race rank a team's six as many simulated races do, and what is the best four worth?
import { readFileSync } from 'fs';
import { Rng, lost, parseAthletes } from '../src/biathlon/model';
import { newGame, live, runNext, nextMain, squad } from '../src/biathlon/game';
import { solo, Disc } from '../src/biathlon/race';
import { guess } from '../src/biathlon/lineup';
import { TEAMS } from '../src/biathlon/teams';
const g = newGame(parseAthletes(readFileSync('data/athletes-2027.csv', 'utf8')), 'MON', 4), rng = new Rng(3); for (let i = 0; i < 20; i++) runNext(g);
const E = (a: any, d: Disc, place: string) => guess(g, a, { d, place, ev: 'test' + d, lvl: 'WC', g: a.g } as any);
const r = (x: number[], y: number[]) => { const m = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length, a = m(x), b = m(y); return x.reduce((s, v, i) => s + (v - a) * (y[i] - b), 0) / Math.sqrt(x.reduce((s, v) => s + (v - a) ** 2, 0) * y.reduce((s, v) => s + (v - b) ** 2, 0)); };
for (const [d, place] of [['SP', 'Oberhof'], ['IN', 'Ruhpolding'], ['MS', 'Annecy']] as [Disc, string][]) for (const x of ['M', 'W'] as const) {
  const f = live(g).filter(a => a.tid && a.g === x), sum = new Map(f.map(a => [a.id, 0])), N = 400; for (let i = 0; i < N; i++) for (const w of solo(f, d, rng, { wind: 0, pace: 1 }, undefined, { place, nat: '', season: g.season })) sum.set(w.id, sum.get(w.id)! + w.t / N);
  const e = f.map(a => E(a, d, place)), s = f.map(a => sum.get(a.id)!), k = r(e, s); let same = 0, gain = 0; for (const t of TEAMS) { const q = squad(g, t.tid, x), T = (a: any) => sum.get(a.id)!, by = [...q].sort((a, b) => E(a, d, place) - E(b, d, place)).slice(0, 4), ov = [...q].sort((a, b) => lost(a) - lost(b)).slice(0, 4), real = [...q].sort((a, b) => T(a) - T(b)).slice(0, 4); same += by.filter(a => real.includes(a)).length / 4; gain += (ov.reduce((p, a) => p + T(a), 0) - by.reduce((p, a) => p + T(a), 0)) / 4; }
  console.log(d, x, 'outlook against simulation r', k.toFixed(3), '| right choices', (same / 24 * 100).toFixed(0) + '%', '| seconds won per starter against the four with the best rating', (gain / 24).toFixed(1)); }
void nextMain;
