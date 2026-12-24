// Athletes: what is known of them and what it is worth on the track.
import { Rng } from '../rng';
export type G = 'M' | 'W';
export interface Athlete {
  id: string; first: string; last: string; nat: string; g: G; born: number;
  ski: number;    // slower than the 30 best of the World Cup by this share of the course time (−0.02 = 2% faster)
  range: number;  // slower at the range (share of the range time)
  prone: number;  // accuracy against an average World Cup field (logit)
  stand: number;
  tid: string | null;   // World Cup team; null = IBU Cup
  redBull?: boolean;
}
/** Measured in real races of 2022–2026 (prep/ibu). Hit rates are those of a World Cup field in average conditions. */
export const REAL = {
  perKm: { M: 135.5, W: 154.8 }, range: { M: 50, W: 53 }, loop: { M: 25.6, W: 27 }, hit: { prone: 0.853, stand: 0.798 },
  windSd: 0.25,         // race to race, in logits
  daySd: 0.0132, lapSd: 0.0105, rangeSd: 0.065,   // together ±1.45% on the course, as measured for the World Cup elite
  paceSd: 0.047,        // snow and course: the whole field faster or slower
};
export const sigm = (x: number) => 1 / (1 + Math.exp(-x));
export const logit = (p: number) => Math.log(p / (1 - p));
export const hitP = (a: Athlete, stand: boolean, wind = 0) => Math.min(0.99, sigm(logit(stand ? REAL.hit.stand : REAL.hit.prone) + (stand ? a.stand : a.prone) - wind));
/** Seconds lost in a sprint against an average top-30 skier with average World Cup shooting: the value of an athlete. */
export function lost(a: Athlete) {
  const km = a.g === 'M' ? 10 : 7.5;
  return a.ski * km * REAL.perKm[a.g] + a.range * 2 * REAL.range[a.g] + REAL.loop[a.g] * 5 * (REAL.hit.prone + REAL.hit.stand - hitP(a, false) - hitP(a, true));
}
const line = (T: [number, number][], x: number) => { let i = 0; while (i < T.length - 2 && x > T[i + 1][0]) i++; const [a, b] = [T[i], T[i + 1]]; return Math.max(35, Math.min(99, Math.round(a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0])))); };
export const ovr = (a: Athlete) => line([[-22, 98], [0, 91], [30, 82], [60, 74], [110, 62]], lost(a));
export const skiR = (a: Athlete) => line([[-0.021, 99], [0, 90], [0.02, 82], [0.05, 70], [0.09, 55]], a.ski);
export const rangeR = (a: Athlete) => line([[-0.07, 98], [0, 88], [0.1, 74], [0.2, 60]], a.range);
export const shotR = (x: number) => line([[-1, 45], [0, 74], [0.6, 92], [1, 99]], x);
export const ageOf = (a: Athlete, season: number) => Math.floor(season + 0.1 - a.born);

export function parseAthletes(csv: string): Athlete[] {
  let g: G = 'M'; const out: Athlete[] = [];
  for (const l of csv.split('\n')) {
    if (!l || l[0] === '#') continue;
    if (l === 'M' || l === 'W') { g = l; continue; }
    const [last, first, nat, b, ski, rng, p, s, rb] = l.split(',');
    const yy = +b.slice(0, 2);
    out.push({ id: `${g}${out.length}`, first, last, nat, g, born: (yy > 60 ? 1900 : 2000) + yy + (+b.slice(2) - 1) / 12, ski: +ski / 1000, range: +rng / 100, prone: +p / 100, stand: +s / 100, tid: null, redBull: rb === 'R' });
  }
  return out;
}
export { Rng };
