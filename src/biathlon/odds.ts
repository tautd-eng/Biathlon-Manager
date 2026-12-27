// The prediction before a race: how likely everybody is to win or to stand on the podium, as far as the experts can know.
import { Athlete, REAL } from './model';
import { DISC, Disc, expected } from './race';
import { Entry, Game, RaceDef, hash } from './game';

/** About normal, always the same for the same words. */
export const err = (k: string) => (hash(k + 'a') + hash(k + 'b') + hash(k + 'c') - 1.5) * 2;
/** What to expect of everybody. The guess misjudges everybody a little all season, less once he has raced a lot, and nobody knows who has a good week. */
export const guess = (g: Game, a: Athlete, d: RaceDef, k = 1) => { const km = DISC[d.d].km[a.g] * REAL.perKm[a.g]; return expected(a, d.d, d.place, g.season, 'N') + k * km * (0.018 * (1.25 - 0.6 * Math.min(1, a.starts / 25)) * err(`eye${g.season}${a.id}`) + 0.02 * err(`week${g.season}${d.ev}${a.id}`)); };
/** Measured over many seasons: how much of a guessed difference comes true, and how far a result lies from it (s). */
export const FIT: Partial<Record<Disc, [number, number]>> = { IN: [0.92, 112], SI: [0.9, 70], SP: [0.9, 38], PU: [0.74, 50], MS: [0.64, 47], RL: [0.72, 48], MX: [0.63, 45], SX: [0.43, 28] };
export interface Odd { id: string; win: number; pod: number }
export const mean = (g: Game, d: RaceDef, e: Entry, k = 0.5) => e.legs.reduce((s, a) => s + guess(g, a, d, k), 0);
export function odds(g: Game, d: RaceDef, es: Entry[], N = 700): Odd[] {
  const [b, sd] = FIT[d.d] ?? [0.7, 45], m = es.map(e => e.gap + b * mean(g, d, e)), w = es.map(() => 0), p = es.map(() => 0); let s = Math.floor(hash(`odds${g.season}${d.n}`) * 2147483646) + 1;
  const u = () => (s = (s * 48271) % 2147483647) / 2147483647;
  // only who can still win matters: the others are left out of the draws
  const lo = Math.min(...m), I = es.map((_, i) => i).filter(i => m[i] - lo < 4.5 * sd);
  for (let n = 0; n < N; n++) { let a = -1, c = -1, z = -1, ta = 1e9, tc = 1e9, tz = 1e9; for (const i of I) { const t = m[i] + sd * Math.sqrt(-2 * Math.log(u())) * Math.cos(6.283185 * u()); if (t < ta) { z = c; tz = tc; c = a; tc = ta; a = i; ta = t; } else if (t < tc) { z = c; tz = tc; c = i; tc = t; } else if (t < tz) { z = i; tz = t; } } w[a]++; for (const i of [a, c, z]) if (i >= 0) p[i]++; }
  return es.map((e, i) => ({ id: e.id, win: w[i] / N, pod: p[i] / N, m: m[i] })).sort((x, y) => y.win - x.win || y.pod - x.pod || x.m - y.m).map(({ m: _, ...o }) => o);
}
