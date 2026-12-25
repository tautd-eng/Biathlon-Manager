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
  /** what he reaches at his peak (27–28), in the same units; hidden, scouts only guess */
  tal: Skill;
  leg?: number;           // row in data/legends.csv: a former champion come back as a junior
  ex?: boolean;           // has been on a team: a free agent, no longer in the draft
  drafted?: { s: number; pick: number; tid: string };
  res?: boolean; down?: boolean;   // the team's reserve; sent to the IBU Cup
  starts: number;         // races this season
  form?: number;          // today's shape from training (share of the course time, minus = faster)
  fit?: number; fat?: number;   // training state: fitness and fatigue (staff.ts)
  car: Career[];
  c?: { sal: number; exp: number; rk?: boolean };   // contract: share of the salary cap, last season, drafted and still to sign
  tac?: 'S' | 'F';   // shoots safely or fast (otherwise normally)
  fa?: { s: number; tid: string };   // the summer he left this team without a new deal
  gone?: number;          // season after which he retired
}
export interface Skill { ski: number; range: number; prone: number; stand: number }
export interface Career { s: number; tid: string | null; rank: number; pts: number; ibu: number; wins: number; pod: number; medals: string[]; ovr: number }
/** How far an athlete is from his peak at each age from 18 (ski share, accuracy in logits). From 26 on: season-to-season changes of 1,291 careers.
 *  Before: steeper than those changes, which only know the young ones already good enough for the World Cup; set so that the first top 40, top 6 and podium come at the real age (test/youth.ts). */
const SKI_AGE = [56, 47, 38, 30, 22.5, 15.5, 10, 5.5, 2, 0, 0, 1.5, 3, 5.5, 8.5, 11, 14.5, 18, 23, 30, 39, 48, 57, 66], SHOT_AGE = [44, 38, 31, 24, 17, 11, 6, 3];
const at = (T: number[], age: number, end: number) => T[Math.max(0, Math.min(T.length - 1, age - 18))] ?? end;
export const offPeak = (age: number): Skill => { const shot = age - 18 >= SHOT_AGE.length ? 0 : at(SHOT_AGE, age, 0) / 100; return { ski: at(SKI_AGE, age, 66) / 1000, range: age < 25 ? (25 - age) * 0.01 : 0, prone: -shot, stand: -shot }; };
export const K4 = ['ski', 'range', 'prone', 'stand'] as const;
/** Measured in real races of 2022–2026 (prep/ibu). Hit rates are those of a World Cup field in average conditions. */
export const REAL = {
  perKm: { M: 135.5, W: 154.8 }, range: { M: 50, W: 53 }, loop: { M: 25.6, W: 27 }, hit: { prone: 0.853, stand: 0.798 },
  windSd: 0.25,         // race to race, in logits
  daySd: 0.0132, lapSd: 0.0105, rangeSd: 0.065,   // together ±1.45% on the course, as measured for the World Cup elite
  paceSd: 0.047,        // snow and course: the whole field faster or slower
};
export const sigm = (x: number) => 1 / (1 + Math.exp(-x));
export const logit = (p: number) => Math.log(p / (1 - p));
export const hitP = (a: Skill, stand: boolean, wind = 0, calm = 0) => Math.min(0.99, sigm(logit(stand ? REAL.hit.stand : REAL.hit.prone) + (stand ? a.stand : a.prone) - wind + calm));
/** Seconds lost in a sprint against an average top-30 skier with average World Cup shooting: the value of an athlete. */
export function lost(a: Skill & { g: G }) {
  const km = a.g === 'M' ? 10 : 7.5;
  return a.ski * km * REAL.perKm[a.g] + a.range * 2 * REAL.range[a.g] + REAL.loop[a.g] * 5 * (REAL.hit.prone + REAL.hit.stand - hitP(a, false) - hitP(a, true));
}
const line = (T: [number, number][], x: number) => { let i = 0; while (i < T.length - 2 && x > T[i + 1][0]) i++; const [a, b] = [T[i], T[i + 1]]; return Math.max(35, Math.min(99, Math.round(a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0])))); };
export const ovr = (a: Skill & { g: G }) => line([[-22, 98], [0, 91], [30, 82], [60, 74], [110, 62]], lost(a));
export const skiR = (a: Athlete) => line([[-0.021, 99], [0, 90], [0.02, 82], [0.05, 70], [0.09, 55]], a.ski);
export const rangeR = (a: Athlete) => line([[-0.07, 98], [0, 88], [0.1, 74], [0.2, 60]], a.range);
export const shotR = (x: number) => line([[-1, 45], [0, 74], [0.6, 92], [1, 99]], x);
export const ageOf = (a: Athlete, season: number) => Math.floor(season + 0.1 - a.born);

/** Averages over a season pull athletes together; widened so that gaps and repeat winners match 2022–2026. */
const WIDE = { ski: 1.22, shot: 1.12 };
export function parseAthletes(csv: string, season = 2027): Athlete[] {
  let g: G = 'M'; const out: Athlete[] = [];
  for (const l of csv.split('\n')) {
    if (!l || l[0] === '#') continue;
    if (l === 'M' || l === 'W') { g = l; continue; }
    const [last, first, nat, b, ski, rng, p, s, rb] = l.split(',');
    const yy = +b.slice(0, 2);
    const a = { id: `${g}${out.length}`, first, last, nat, g, born: (yy > 60 ? 1900 : 2000) + yy + (+b.slice(2) - 1) / 12, ski: WIDE.ski * +ski / 1000, range: +rng / 100, prone: WIDE.shot * +p / 100, stand: WIDE.shot * +s / 100, tid: null, redBull: rb === 'R', starts: 0, car: [] } as any as Athlete;
    const o = offPeak(ageOf(a, season)); a.tal = Object.fromEntries(K4.map(k => [k, a[k] - 0.62 * o[k]])) as any;   // who is good early is partly just early
    out.push(a);
  }
  return out;
}
export { Rng };

export interface Legend extends Skill { first: string; last: string; nat: string; g: G; pk: number }
export function parseLegends(csv: string): Legend[] {
  let g: G = 'M'; const out: Legend[] = [];
  for (const l of csv.split('\n')) {
    if (!l || l[0] === '#') continue;
    if (l === 'M' || l === 'W') { g = l; continue; }
    const [last, first, nat, ski, rng, p, s, pk] = l.split(',');
    out.push({ g, last, first, nat, ski: WIDE.ski * +ski / 1000, range: rng === '' ? 0.06 : +rng / 100, prone: WIDE.shot * +p / 100, stand: WIDE.shot * +s / 100, pk: +pk });
  }
  return out;
}
