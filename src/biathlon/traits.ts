// What makes two equally fast skiers different, beyond speed, accuracy and range time.
// Measured in 1,815 World Cup races since 2000 (prep/ibu/traits.py): climbing, downhill, endurance, consistency, wind, health. The less somebody has raced, the more is
// left to chance: a result list that says little is not made to say more. The last lap is in no public list and nerve does not show up as a personal trait there, so these two are drawn.
import { hash } from './courses';
import { MEASURED } from './measured';
import { Athlete, ageOf } from './model';
export interface Traits { /** climbing */ cl: number; /** downhill and corners */ dn: number; /** endurance */ en: number; /** the last lap */ fi: number; /** nerve when it counts */ ne: number; /** wind */ wi: number; /** the same every day */ co: number; /** health */ bo: number }
export type TK = keyof Traits;
const KEYS: TK[] = ['cl', 'dn', 'en', 'fi', 'ne', 'wi', 'co', 'bo'], ORDER: TK[] = ['cl', 'dn', 'en', 'co', 'wi', 'bo'];
/** What coaching can change. Climbing goes with the build of the body, health with luck: those stay as they are. */
export const TRAINED: TK[] = ['dn', 'en', 'fi', 'ne', 'wi', 'co'];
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
  const age = ageOf(a, season), y = (n: number, s: number) => Math.max(-1, Math.min(0.5, (age - n) * s)), u = (q: TK) => a.up?.[q] ?? 0;
  return { cl: b.cl, dn: c(b.dn + u('dn')), en: c(b.en * 0.92 + y(25, 0.1) + u('en')), fi: c(b.fi + u('fi')), ne: c(b.ne * 0.9 + y(26, 0.13) + u('ne')), wi: c(b.wi * 0.92 + y(26, 0.1) + u('wi')), co: c(b.co * 0.92 + y(25, 0.1) + u('co')), bo: c(b.bo - Math.max(0, age - 30) * 0.12) };
}
