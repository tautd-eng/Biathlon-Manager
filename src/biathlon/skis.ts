// The skis for the day: a guess. In the morning it is known how cold it is, what the sky looks like and when the race starts; how warm it will be then, nobody knows.
import { DISC, type Cond } from './race';
import { REAL, type G } from './model';
import { calendar, type RaceDef } from './calendar';
import type { Game } from './game';
import { human } from './mates';
import { EVENING, hash } from './courses';
/** Cold and dry, freshly fallen, wet: what the tracks are like. */
export type Snow = 'C' | 'F' | 'W';
export const SNOW: Record<Snow, string> = { C: 'Cold and dry', F: 'Fresh snow', W: 'Wet snow' };
/** The four pairs of a day, from the coldest to the mildest; in whole degrees; cut: the lowest temperature of the second, third and fourth. They are new for every race, so that there is always something to guess. */
export type Pair = 0 | 1 | 2 | 3;
/** Whole degrees; races of the first days had tenths, and rounding down keeps them with their pair. */
export const degree = (x: number) => { const n = Math.floor(x); return `${n < 0 ? '−' : ''}${Math.abs(n)}°`; };
export const pairWords = (c: number[]) => [`${degree(c[0] - 1)} or colder`, `${degree(c[0])} to ${degree(c[1] - 1)}`, `${degree(c[1])} to ${degree(c[2] - 1)}`, `${degree(c[2])} or warmer`];
export const pairFor = (deg: number, c: number[]): Pair => (deg < c[0] ? 0 : deg < c[1] ? 1 : deg < c[2] ? 2 : 3);
/** Seconds: the right pair mostly wins up to GOOD, a wrong one mostly loses up to BAD, and now and then it is up to MOST either way; for a relay team twice as many. */
export const GOOD = 3, BAD = 2, MOST = 5;
export const times = (d: RaceDef) => (DISC[d.d].rel ? 2 : 1);

export type Sky = 'sun' | 'mix' | 'cloud' | 'snow';
export interface Morning { /** degrees in the morning */ deg: number; sky: Sky; /** minutes since midnight */ start: number; evening: boolean; /** the race before on the same day: how warm it was */ was?: number; /** the temperatures that part the four pairs */ cut: number[] }
const N = (k: string) => Math.sqrt(-2 * Math.log(Math.max(1e-6, hash(k + '·a')))) * Math.cos(6.28318 * hash(k + '·b'));
/** Milder (plus) and colder places. */
const MILD: Record<string, number> = { Oberhof: 3, Ruhpolding: 2.5, 'Le Grand-Bornand': 2, 'Oslo Holmenkollen': 1, 'Otepää': 0.5, 'French Alps': 0.5, Pokljuka: 0, Hochfilzen: 0, 'Nové Město': 0, Lenzerheide: -1.5, 'Soldier Hollow': -1.5, 'Östersund': -2, Kontiolahti: -2.5, 'Antholz-Anterselva': -3, Canmore: -4 };
const counts = (d: { lvl: string }) => d.lvl !== 'IBU' && d.lvl !== 'STAR', days = new Map<number, Map<string, RaceDef[]>>();
/** The races of one day at one place, in their order. */
const dayRaces = (season: number, d: RaceDef) => { let m = days.get(season); if (!m) { m = new Map(); for (const z of calendar(season)) if (counts(z)) { const k = z.date + z.place, v = m.get(k); if (v) v.push(z); else m.set(k, [z]); } if (days.size > 40) days.clear(); days.set(season, m); } return m.get(d.date + d.place) ?? [d]; };
const MONTH: Record<number, number> = { 11: -4, 12: -4.5, 1: -6, 2: -5.5, 3: -3 };
/** What everybody knows before the race, the same for all teams. */
export function morning(g: Game, d: RaceDef): Morning {
  const k = `${d.place}${d.date}${g.season}`, rs = dayRaces(g.season, d), i = Math.max(0, rs.findIndex(z => z.d === d.d && z.g === d.g)), u = hash(k + 'sky'), evening = EVENING.has(d.place), q = 15 * Math.floor(4 * hash(k + 'hour'));
  const sky: Sky = u < 0.3 ? 'sun' : u < 0.52 ? 'mix' : u < 0.74 ? 'cloud' : 'snow', base = (MONTH[+d.date.slice(5, 7)] ?? -6) + (MILD[d.place] ?? 0) + 4 * N(k + 'deg'), deg = Math.round(Math.max(-19, Math.min(sky === 'snow' ? 0 : 3, sky === 'snow' ? 0.6 * base - 1 : sky === 'sun' ? base - 2 : base)));
  const start = (evening ? (rs.length > 1 ? [16 * 60 + 15, 18 * 60 + 45][Math.min(1, i)] : 17 * 60 + 15) : rs.length > 1 ? [11 * 60 + 45, 14 * 60 + 15][Math.min(1, i)] : 13 * 60 + 15) + q, r = [...g.done].reverse().find(r => r.cond.deg != null && r.def.place === d.place && r.def.date === d.date && r.def.lvl === d.lvl);
  const m = { deg, sky, start, evening, ...(r ? { was: r.cond.deg } : {}) }, [t, off] = ahead(m), w = off > 3 ? 4 : 3, mid = Math.min((sky === 'snow' ? 1 : 9) - w, Math.round(t + w * (2.3 * hash(`${k}${d.d}${d.g}cut`) - 1.15))); return { ...m, cut: [mid - w, mid, mid + w] };
}
/** By how much it is usually warmer at the start than in the morning, and how far that can be off. After a race on the same day less is open. */
const DRIFT: Record<Sky, [day: number, evening: number, off: number]> = { sun: [5, -2.5, 3.1], mix: [3.5, -1, 3.1], cloud: [1.5, 0.5, 2.2], snow: [1, 0.5, 2] };
const ahead = (m: Omit<Morning, 'cut'>): [number, number] => { const [a, b, s] = DRIFT[m.sky]; return m.was != null ? [m.was + (m.evening ? (m.sky === 'sun' ? -2 : m.sky === 'mix' ? -1 : 0) : m.sky === 'sun' ? 1 : 0.5), 2] : [m.deg + (m.evening ? b : a), s]; };
/** The guess of a team that has nobody to ask: right somewhat less often than somebody who thinks about it. */
export function guessOf(g: Game, tid: string, d: RaceDef): Pair { const m = morning(g, d), [t] = ahead(m); return pairFor(Math.round(t + 2.2 * N(`${tid}${g.season}${d.n}skis`)), m.cut); }
export const pairOf = (g: Game, tid: string, d: RaceDef): Pair => (human(g, tid) ? (g.skis?.[tid] as Pair | undefined) : undefined) ?? guessOf(g, tid, d);
/** The day itself: how warm it really is at the start, the snow, and how fast the tracks are on it. z, n: about normal. */
export function dayOf(g: Game, d: RaceDef, z: number, n: number): Pick<Cond, 'pace' | 's' | 'deg' | 'cut'> {
  const m = morning(g, d), [t, off] = ahead(m), deg = Math.round(Math.min(m.sky === 'snow' ? 1 : 9, t + off * Math.max(-2.3, Math.min(2.3, z)))) + 0, s: Snow = m.sky === 'snow' ? 'F' : deg >= 0 ? 'W' : 'C';
  return { s, deg, cut: m.cut, pace: 1 + REAL.paceSd * ({ C: -0.6, F: 0.75, W: 0.1 }[s] + 0.8 * n) };
}
/** Seconds the skis of a team are worth on this day, plus is won. u, v: by chance; the ends of the range are rare, and the further the guess was off, the sooner it costs a lot. right: the skill of the season (tree.ts). */
export function worthOf(d: RaceDef, p: Pair, at: Pair, u: number, v: number, right = 0): number { const far = Math.abs(p - at); const x = (u + v) / 2; return times(d) * MOST * (far ? -(x ** (far > 1 ? 1.6 : 2.2)) * (1 - right) : x ** 1.5 * (1 + right)); }
export const snows = (c: Cond) => (c.s ? c.s === 'F' : c.pace > 1.02);
export const snowWord = (c: Cond) => (c.s ? SNOW[c.s].toLowerCase() + (c.deg != null ? `, ${degree(c.deg)}` : '') : c.pace > 1.03 ? 'slow snow' : c.pace < 0.97 ? 'fast snow' : 'normal snow');
/** Seconds a team spends on the course in a race of this kind: a part of it is what the skis are worth. */
export const wayOf = (d: RaceDef) => { const D = DISC[d.d], s = (g: G) => D.km[g] * REAL.perKm[g]; return D.rel ? (d.g === 'X' ? 2 * s('M') + 2 * s('W') : 4 * s(d.g as G)) : s(d.g as G); };
