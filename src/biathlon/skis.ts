// The skis for the day: which snow the forecast promises, and what every team makes of it.
import { DISC, type Cond } from './race';
import { REAL, type G } from './model';
import type { RaceDef } from './calendar';
import type { Game } from './game';
import { human } from './mates';
import { hash } from './courses';
/** Cold and dry, freshly fallen, wet. */
export type Snow = 'C' | 'F' | 'W';
/** All-round skis, or a pair for one kind of snow. */
export type Prep = 'A' | Snow;
export const SNOW: Record<Snow, string> = { C: 'Cold and dry', F: 'Fresh snow', W: 'Wet snow' };
export const PREP: [Prep, string][] = [['A', 'All-round'], ['C', 'For the cold'], ['F', 'For fresh snow'], ['W', 'For wet snow']];
const S: Snow[] = ['C', 'F', 'W'];
/** Part of the course time a pair takes on each snow, against the all-round one: minus is faster. */
export const GLIDE: Record<Prep, Record<Snow, number>> = { A: { C: 0, F: 0, W: 0 }, C: { C: -0.0024, F: 0.0022, W: 0.0042 }, F: { C: 0.0019, F: -0.0028, W: 0.0019 }, W: { C: 0.0042, F: 0.0019, W: -0.0028 } };
const COLD: Record<string, number> = { Kontiolahti: 0.7, 'Östersund': 0.6, Canmore: 0.9, 'Antholz-Anterselva': 0.8, Lenzerheide: 0.5, 'Nové Město': 0.2, 'Soldier Hollow': 0.4, Hochfilzen: 0.1 }, WET: Record<string, number> = { Oberhof: 0.7, Ruhpolding: 0.5, 'Le Grand-Bornand': 0.4, 'Oslo Holmenkollen': 0.3, 'Otepää': 0.2, 'French Alps': 0.2, Pokljuka: 0.1 };
/** The same day at the same place: the snow has been seen already. */
const seen = (g: Game, d: RaceDef) => [...g.done].reverse().find(r => r.cond.s && r.def.place === d.place && r.def.date === d.date && r.def.lvl === d.lvl)?.cond.s;
/** Chances of every snow in whole five per cent, the same for all teams. Some days are clear, others open. */
export function forecast(g: Game, d: RaceDef): Record<Snow, number> {
  const was = seen(g, d); if (was) return Object.fromEntries(S.map(s => [s, s === was ? 0.9 : 0.05])) as Record<Snow, number>;
  const h = (k: string) => 2 * hash(`${d.place}${d.date}${g.season}${k}`) - 1, m = +d.date.slice(5, 7), w = [(COLD[d.place] ?? 0) + (m <= 2 ? 0.4 : m === 3 ? -0.7 : 0) + 1.9 * h('cold'), 0.1 + 1.9 * h('fresh'), (WET[d.place] ?? 0) + (m === 3 ? 0.3 : m === 1 ? -0.9 : -0.6) + 1.9 * h('wet')].map(Math.exp), sum = w[0] + w[1] + w[2];
  const p = w.map(x => Math.max(0.05, Math.round((x / sum) * 20) / 20)), i = p.indexOf(Math.max(...p)); p[i] = Math.round((p[i] + 1 - p[0] - p[1] - p[2]) * 100) / 100; return { C: p[0], F: p[1], W: p[2] };
}
/** What a pair brings on average, as a part of the course time. */
export const mean = (f: Record<Snow, number>, p: Prep) => S.reduce((a, s) => a + f[s] * GLIDE[p][s], 0);
const order = (f: Record<Snow, number>) => PREP.map(x => x[0]).sort((a, b) => mean(f, a) - mean(f, b));
export const bestOf = (f: Record<Snow, number>): Prep => { const o = order(f); return mean(f, o[0]) > -0.0002 ? 'A' : o[0]; };   // for next to nothing nobody takes a risk
/** The pair a team races on. A manager who has chosen nothing gets the best guess; the computer teams now and then see it another way. */
export function prepOf(g: Game, tid: string, d: RaceDef): Prep {
  const own = g.skis?.[tid]; if (own && human(g, tid)) return own; const f = forecast(g, d), b = bestOf(f); if (human(g, tid)) return b;
  const h = hash(`${tid}${g.season}${d.n}skis`); if (h < 0.76) return b; const o = order(f).filter(p => p !== b && mean(f, p) - mean(f, b) < 0.0013); return o[Math.floor(((h - 0.76) / 0.24) * o.length)] ?? b;
}
/** The day itself: the snow by the forecast, and how fast the tracks are on it. */
export function dayOf(g: Game, d: RaceDef, u: number, n: number): Pick<Cond, 'pace' | 's'> { const f = forecast(g, d), s: Snow = u < f.C ? 'C' : u < f.C + f.F ? 'F' : 'W'; return { s, pace: 1 + REAL.paceSd * ({ C: -0.6, F: 0.75, W: 0.1 }[s] + 0.8 * n) }; }
export const snows = (c: Cond) => (c.s ? c.s === 'F' : c.pace > 1.02);
export const snowWord = (c: Cond) => (c.s ? SNOW[c.s].toLowerCase() : c.pace > 1.03 ? 'slow snow' : c.pace < 0.97 ? 'fast snow' : 'normal snow');
/** Seconds a team spends on the course in a race of this kind: a part of it is what the skis are worth. */
export const wayOf = (d: RaceDef) => { const D = DISC[d.d], s = (g: G) => D.km[g] * REAL.perKm[g]; return D.rel ? (d.g === 'X' ? 2 * s('M') + 2 * s('W') : 4 * s(d.g as G)) : s(d.g as G); };
