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
  tk?: string;            // the name his traits were drawn with, in games from before the suffixes went
  hid?: number; /** of those far better than scouts think: the seconds they really lose at their best */ real?: number;           // seconds of talent the scouts do not see yet: + better than they think, − worse; it comes out between 20 and 25
  leg?: number;           // row in data/legends.csv: a former champion come back as a junior
  cls?: number;           // the season in which he came to the IBU Cup as a junior
  ex?: boolean;           // has been on a team: a free agent, no longer in the draft
  drafted?: { s: number; pick: number; tid: string };
  fan?: { pick: number; tid: string };   // where he went in the fantasy draft before the first season
  res?: boolean; down?: boolean;   // a reserve of the team; sent to the IBU Cup
  /** the last summer by cause; what a poor season still costs; how far seasons have moved him already */ dw?: import('./progress').Why; pq?: Skill[]; pc?: number;
  starts: number;         // races this season
  wave?: number;  // good and bad weeks: comes and goes over a month or so
  form?: number;          // today's shape from training (share of the course time, minus = faster)
  fat?: number;   // how tired he is, 0 to 1; 0.4 is usual (train.ts)
  /** how hard he trains */ ld?: 'L' | 'N' | 'H'; /** what training has brought this winter: points of the overall rating, and skill by skill; hard minus light weeks, all weeks, tiredness times weeks */ gp?: number; gw?: Skill; lw?: [number, number, number]; /** the rating at the start of the winter */ o0?: number;
  car: Career[];
  c?: { sal: number; exp: number; rk?: boolean };   // contract: share of the salary cap, last season, drafted and still to sign
  /** seasons in which the fans voted him into the World Team Challenge */ stars?: number[];
  c2?: { sal: number; exp: number };   // extension signed during the season, starts with the next one
  tac?: 'S' | 'F';   // shoots safely or fast (otherwise normally)
  fa?: { s: number; tid: string; r?: boolean };   // the summer he left this team without a new deal; r: the team may match any offer
  lk?: string;            // a computer team cannot trade him before this day
  rl?: { s: number; tid: string };     // let go in this year by that team
  aq?: { s: number; from: string };   // traded for in this season, and from whom
  neg?: { s: number; no: number; last: number };   // talks with us about a new contract: the season, how often he has said no, our last offer
  foc?: Focus;            // what he trains
  up?: Partial<Record<string, number>>; /** the same at the end of last season */ u0?: Partial<Record<string, number>>;   // finer traits gained by it, in standard deviations
  late?: number;          // years he ripens later (+) or earlier (−) than usual
  gone?: number;          // season after which he retired
}
export type Focus = 'all' | 'ski' | 'shoot' | 'range';
export interface Skill { ski: number; range: number; prone: number; stand: number }
export interface Career { /** wins, podiums and points by discipline */ ds?: Record<string, [number, number, number]>; /** the season's figures, in the order of FIG in figures.ts */ st?: number[]; /** place in every discipline; after how many races he or she led the World Cup; average place */ dr?: Record<string, number>; led?: number; avg?: number; /** titles: ALL, SP, PU, IN, MS, U23, O33 */ ti?: string[]; s: number; tid: string | null; rank: number; pts: number; ibu: number; wins: number; pod: number; medals: string[]; ovr: number; /** speed, range speed, prone and standing at the end of that season */ sk?: number[] }
/** How far an athlete is from his peak at each age from 18 (ski share, accuracy in logits). From 26 on: season-to-season changes of 1,291 careers.
 *  Before: steeper than those changes, which only know the young ones already good enough for the World Cup; set so that the first top 40, top 6 and podium come at the real age (test/youth.ts). */
const SKI_AGE = [66, 58, 50.5, 43, 35.5, 28, 21, 14.5, 9, 4.5, 1.5, 0, 0.5, 2, 4.5, 7.5, 10.5, 14, 18, 23, 30, 39, 48, 57, 66], SHOT_AGE = [50, 44, 38.5, 33, 27.5, 22, 17, 12.5, 8.5, 5, 2.5, 1, 0, 0, 0, 0, 0, 0.4, 1.2, 2.6, 4.6, 7.2, 10.5, 14.5, 19];
const at = (T: number[], age: number, before: number) => { const x = age - 18; if (x <= 0) return T[0] - x * before; const i = Math.min(T.length - 1, Math.floor(x)), j = Math.min(T.length - 1, i + 1); return T[i] + (T[j] - T[i]) * Math.min(1, x - i); };
export const offPeak = (age: number): Skill => { const shot = at(SHOT_AGE, age, 6) / 100; return { ski: at(SKI_AGE, age, 9) / 1000, range: age < 28 ? (28 - age) * 0.009 : age > 34 ? (age - 34) * 0.008 : 0, prone: -shot, stand: -shot }; };
/** Not everybody ripens at the same age: the best season of real top-30 athletes came at 23 to 32 (10–90%), a career's peak of our legends at 23 to 31. */
export const lateOf = (a: Athlete) => a.late ?? (a.late = Math.max(-2.5, Math.min(3, normOf(a.id + a.last) * 1.3)));
const normOf = (k: string) => { let h = 2166136261; for (const c of k) h = Math.imul(h ^ c.charCodeAt(0), 16777619); let s = 0; for (let i = 0; i < 6; i++) { h = Math.imul(h ^ (h >>> 13), 1540483477); s += ((h ^ (h >>> 15)) >>> 0) / 4294967296; } return (s - 3) * 1.414; };
export const offOf = (a: Athlete, age: number): Skill => offPeak(age - lateOf(a));
export const K4 = ['ski', 'range', 'prone', 'stand'] as const;
/** Measured in real races of 2022–2026 (prep/ibu). Hit rates are those of a World Cup field in average conditions. */
export const REAL = {
  perKm: { M: 135.5, W: 154.8 }, range: { M: 50, W: 53 }, loop: { M: 25.6, W: 27 }, hit: { prone: 0.853, stand: 0.798 },
  windSd: 0.25,         // race to race, in logits
  daySd: 0.0098, lapSd: 0.0105, rangeSd: 0.065,   // with the weeks below ±1.45% on the course, as measured for the World Cup elite
  waveSd: 0.0085, waveKeep: 0.72,   // good and bad weeks: races of one weekend go together (r 0.2), a month later nothing is left of it
  paceSd: 0.047,        // snow and course: the whole field faster or slower
};
export const sigm = (x: number) => 1 / (1 + Math.exp(-x));
export const logit = (p: number) => Math.log(p / (1 - p));
export const hitP = (a: Skill, stand: boolean, wind = 0, calm = 0) => Math.min(0.99, sigm(logit(stand ? REAL.hit.stand : REAL.hit.prone) + (stand ? a.stand : a.prone) - wind + calm));
/** What one step (a standard deviation) of a finer skill is worth, as a share of the time on the course: measured over whole seasons, in points, and turned back into seconds. Health brings races, not seconds. */
export const WORTH: Record<string, number> = { cl: 0.0028, dn: 0.0028, en: 0.002, fi: 0.0018, wi: 0.0016, co: 0.0014, ne: 0.0006 };
/** Seconds lost in a sprint against an average top-30 skier with average World Cup shooting: the value of an athlete. */
export function lost(a: Skill & { g: G; up?: Athlete['up'] }) {
  const km = a.g === 'M' ? 10 : 7.5, u = a.up;   // what he has learnt brings better results, so it counts here too
  return (a.ski - (u ? Object.keys(WORTH).reduce((s, k) => s + WORTH[k] * (u[k] ?? 0), 0) : 0)) * km * REAL.perKm[a.g] + a.range * 2 * REAL.range[a.g] + REAL.loop[a.g] * 5 * (REAL.hit.prone + REAL.hit.stand - hitP(a, false) - hitP(a, true));
}
const line = (T: [number, number][], x: number) => { let i = 0; while (i < T.length - 2 && x > T[i + 1][0]) i++; const [a, b] = [T[i], T[i + 1]]; return Math.max(35, Math.min(99, Math.round(a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0])))); };
export const ovr = (a: Skill & { g: G; up?: Athlete['up'] }) => line([[-34, 98], [0, 91], [42, 82], [88, 74], [160, 62]], lost(a));
export const skiR = (a: Athlete) => line([[-0.028, 99], [0, 90], [0.026, 82], [0.07, 70], [0.125, 55]], a.ski);
export const rangeR = (a: Athlete) => line([[-0.085, 98], [0, 88], [0.12, 74], [0.24, 60]], a.range);
export const shotR = (x: number) => line([[-1.15, 45], [0, 74], [0.7, 92], [1.15, 99]], x);
export const ageOf = (a: Athlete, season: number) => Math.floor(season + 0.1 - a.born);

/** Measured ratings pull athletes together; widened so that levels, gaps, repeat winners and favourites match the World Cup of 2019–2026 (prep/ibu/favourites.py). */
const WIDE = { ski: 1.42, range: 1.2, shot: 1.28 }, slow = (x: number) => x + 0.35 * Math.max(0, x - 0.008), far = (x: number) => slow(x) + 0.3 * Math.min(0, x + 0.012), OLD = { ski: 1.42, shot: 1.4 }, best = (x: number) => slow(x < -0.02 ? -0.02 + (x + 0.02) * 0.45 : x);   // the greatest of forty years together: nobody was that far ahead of all the others at once
/** Athletes of games saved before the ratings were widened. */
export const widen = (a: Skill) => { a.ski = slow(a.ski * 1.13); a.range *= 1.2; a.prone *= 1.16; a.stand *= 1.16; };
export function parseAthletes(csv: string, season = 2027): Athlete[] {
  let g: G = 'M'; const out: Athlete[] = [];
  for (const l of csv.split('\n')) {
    if (!l || l[0] === '#') continue;
    if (l === 'M' || l === 'W') { g = l; continue; }
    const [last, first, nat, b, ski, rng, p, s, rb] = l.split(',');
    const yy = +b.slice(0, 2);
    const a = { id: `${g}${out.length}`, first, last, nat, g, born: (yy > 60 ? 1900 : 2000) + yy + (+b.slice(2) - 1) / 12, ski: far(WIDE.ski * +ski / 1000), range: WIDE.range * +rng / 100, prone: WIDE.shot * +p / 100, stand: WIDE.shot * +s / 100, tid: null, redBull: rb === 'R', starts: 0, car: [] } as any as Athlete;
    const o = offOf(a, ageOf(a, season)); a.tal = Object.fromEntries(K4.map(k => [k, a[k] - 0.62 * o[k]])) as any;   // who is good early is partly just early
    out.push(a);
  }
  return out;
}
export { Rng };

export interface Legend extends Skill { first: string; last: string; nat: string; g: G; pk: number; /** races today, in 2026–27 */ now?: boolean }
export function parseLegends(csv: string): Legend[] {
  let g: G = 'M'; const out: Legend[] = [];
  for (const l of csv.split('\n')) {
    if (!l || l[0] === '#') continue;
    if (l === 'M' || l === 'W') { g = l; continue; }
    const [last, first, nat, ski, rng, p, s, pk] = l.split(',');
    out.push({ g, last, first, nat, ski: best(OLD.ski * +ski / 1000), range: rng === '' ? 0.06 : WIDE.range * +rng / 100, prone: OLD.shot * +p / 100, stand: OLD.shot * +s / 100, pk: +pk });
  }
  return out;
}
/** Who may come back as a junior: the champions of the past, and years after they have stopped those who race today. */
export const returners = (legends: Legend[], all: Athlete[]): Legend[] => { const had = new Set(legends.map(l => l.first + l.last)); return [...legends, ...all.filter(a => !had.has(a.first + a.last)).map(a => ({ ...a.tal, first: a.first, last: a.last, nat: a.nat, g: a.g, pk: 27, now: true }))]; };
