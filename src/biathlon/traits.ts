// What makes two equally fast skiers different. Skiing speed, accuracy and range time come from real results;
// these finer traits are not in the results lists, so everybody gets a fixed set of his own, with age and experience on top.
import { hash } from './courses';
import { Athlete, ageOf } from './model';
export interface Traits { /** climbing */ cl: number; /** downhill and corners */ dn: number; /** endurance */ en: number; /** the last lap */ fi: number; /** nerve when it counts */ ne: number; /** wind */ wi: number; /** the same every day */ co: number; /** health */ bo: number }
const Z = (k: string) => { const u = Math.max(1e-6, hash(k + '·1')), v = hash(k + '·2'); return Math.max(-2.4, Math.min(2.4, Math.sqrt(-2 * Math.log(u)) * Math.cos(6.28318 * v))); };
const base = new Map<string, Traits>(), c = (x: number) => Math.max(-2.6, Math.min(2.6, x));
/** In standard deviations; 0 is an ordinary World Cup athlete. */
export function traits(a: Athlete, season: number): Traits {
  const k = a.id + a.last; let b = base.get(k); if (!b) base.set(k, (b = Object.fromEntries((['cl', 'dn', 'en', 'fi', 'ne', 'wi', 'co', 'bo'] as const).map(q => [q, Z(k + q)])) as any as Traits));
  const age = ageOf(a, season), y = (n: number, s: number) => Math.max(-1, Math.min(0.5, (age - n) * s));
  return { cl: b.cl, dn: b.dn, en: c(b.en * 0.92 + y(25, 0.1)), fi: b.fi, ne: c(b.ne * 0.9 + y(26, 0.13)), wi: c(b.wi * 0.92 + y(26, 0.1)), co: c(b.co * 0.92 + y(25, 0.1)), bo: c(b.bo - Math.max(0, age - 30) * 0.12) };
}
