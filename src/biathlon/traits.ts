// What makes two equally fast skiers different, beyond speed, accuracy and range time.
// Measured in 1,815 World Cup races since 2000 (prep/ibu/traits.py): climbing, downhill, endurance, consistency, wind, health. The less somebody has raced, the more is
// left to chance: a result list that says little is not made to say more. The last lap is in no public list and nerve does not show up as a personal trait there, so these two are drawn.
import { hash } from './courses';
import { MEASURED } from './measured';
import { Athlete, ageOf, lateOf } from './model';
export interface Traits { /** climbing */ cl: number; /** downhill and corners */ dn: number; /** endurance */ en: number; /** the last lap */ fi: number; /** nerve when it counts */ ne: number; /** wind */ wi: number; /** the same every day */ co: number; /** health */ bo: number }
export type TK = keyof Traits;
const KEYS: TK[] = ['cl', 'dn', 'en', 'fi', 'ne', 'wi', 'co', 'bo'], ORDER: TK[] = ['cl', 'dn', 'en', 'co', 'wi', 'bo'];
/** Every skill has an age of its own, in standard deviations against 27: the kick of the last lap goes first, then the climbs and the health of the body; technique and endurance last until 35, a cool head only gets better. */
export const CURVE: Record<TK, [number, number][]> = {
  fi: [[18, -0.65], [21, -0.15], [24, 0.1], [27, 0], [31, -0.4], [35, -0.9], [41, -1.7]], cl: [[18, -0.9], [22, -0.35], [26, 0], [30, 0], [34, -0.45], [38, -1.05], [42, -1.8]], bo: [[18, -0.25], [22, 0.05], [26, 0.1], [30, -0.05], [34, -0.5], [38, -1], [42, -1.6]],
  dn: [[18, -0.8], [23, -0.3], [27, 0], [32, 0.25], [36, 0.1], [42, -0.45]], en: [[18, -0.95], [23, -0.4], [27, 0], [31, 0.35], [35, 0.3], [38, 0], [42, -0.6]], co: [[18, -0.9], [23, -0.35], [27, 0], [31, 0.35], [35, 0.35], [40, 0]],
  wi: [[18, -0.9], [23, -0.4], [27, 0], [32, 0.35], [37, 0.4], [42, 0.2]], ne: [[18, -1], [23, -0.45], [27, 0], [32, 0.4], [38, 0.6]] };
const line = (T: [number, number][], x: number) => { if (x <= T[0][0]) return T[0][1]; for (let i = 1; i < T.length; i++) if (x <= T[i][0]) { const [a, b] = [T[i - 1], T[i]]; return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]); } return T.at(-1)![1]; };
/** Good and less good years of a single skill: they come and go, nobody drifts away for ever. */
const years = new Map<string, Record<TK, number>>(), N1 = (k: string) => (hash(k + '·a') + hash(k + '·b') + hash(k + '·c') - 1.5) * 2, near = (k: string, s: number) => (N1(k + (s - 1)) + N1(k + s) + N1(k + (s + 1))) / 1.732;
const yearOf = (id: string, s: number) => { const key = id + '@' + s; let v = years.get(key); if (!v) { if (years.size > 6000) years.clear(); years.set(key, (v = Object.fromEntries(KEYS.map(q => [q, s <= 2027 ? 0 : 0.26 * (near(id + q, s) - near(id + q, 2027))])) as Record<TK, number>)); } return v; };
const real = new Map(MEASURED.split('\n').map(l => { const i = l.lastIndexOf(':'); return [l.slice(0, i), Object.fromEntries(l.slice(i + 1).split(',').map((v, k) => [ORDER[k], v ? v.split('/').map(z => +z / 100) : null]).filter(z => z[1])) as Partial<Record<TK, [number, number]>>] as const; }));
const JR = / (Jr\.|III|IV|V|VI)$/, key = (a: Athlete) => `${a.last.replace(JR, '')}|${a.first}`;
/** Traits of this athlete that come mostly from his own results. */
export const measured = (a: Athlete): TK[] => { if (a.leg != null) return []; const r = real.get(key(a)); return r ? (Object.keys(r) as TK[]).filter(k => r[k]![1] >= 0.3) : []; };
const Z = (k: string) => { const u = Math.max(1e-6, hash(k + '·1')), v = hash(k + '·2'); return Math.max(-2.4, Math.min(2.4, Math.sqrt(-2 * Math.log(u)) * Math.cos(6.28318 * v))); };
const base = new Map<string, Traits>(), c = (x: number) => Math.max(-2.6, Math.min(2.6, x));
/** In standard deviations; 0 is an ordinary World Cup athlete. */
export function traits(a: Athlete, season: number): Traits {
  const k = a.id + (a.tk ?? a.last); let b = base.get(k);
  if (!b) { const r = real.get(key(a)), jr = a.leg != null; base.set(k, (b = Object.fromEntries(KEYS.map(q => { const m = r?.[q], w = jr ? 0.36 : 1, z = Z(k + q); return [q, m ? m[0] * Math.sqrt(w) + Math.sqrt(1 - w * m[1]) * z : z]; })) as any as Traits)); }   // a junior is like his namesake, not a copy
  const age = ageOf(a, season) - 0.6 * lateOf(a), y = yearOf(k, season), u = (q: TK) => a.up?.[q] ?? 0; return Object.fromEntries(KEYS.map(q => [q, c(b![q] * (q === 'cl' || q === 'dn' || q === 'fi' || q === 'bo' ? 0.95 : 0.9) + line(CURVE[q], age) + y[q] + u(q))])) as any as Traits;
}
