// One race, lap by lap: ski, shoot, penalty. Every number behind it comes from real races (REAL in model.ts).
import { Athlete, G, REAL, hitP, Rng } from './model';
export type Disc = 'SP' | 'PU' | 'IN' | 'MS' | 'RL' | 'MX' | 'SX' | 'SI';
export const DISC: Record<Disc, { name: string; km: { M: number; W: number }; pos: string; rel?: boolean }> = {
  SP: { name: 'Sprint', km: { M: 10, W: 7.5 }, pos: 'PS' }, PU: { name: 'Pursuit', km: { M: 12.5, W: 10 }, pos: 'PPSS' },
  IN: { name: 'Individual', km: { M: 20, W: 15 }, pos: 'PSPS' }, SI: { name: 'Short Individual', km: { M: 15, W: 12.5 }, pos: 'PSPS' },
  MS: { name: 'Mass Start', km: { M: 15, W: 12.5 }, pos: 'PPSS' }, RL: { name: 'Relay', km: { M: 7.5, W: 6 }, pos: 'PS', rel: true },
  MX: { name: 'Mixed Relay', km: { M: 6, W: 6 }, pos: 'PS', rel: true }, SX: { name: 'Single Mixed Relay', km: { M: 3, W: 3 }, pos: 'PS', rel: true },
};
export interface Cond { wind: number; pace: number }
export const weather = (rng: Rng): Cond => ({ wind: REAL.windSd * rng.normal(), pace: 1 + REAL.paceSd * rng.normal() });
export interface Row { id: string; tid: string | null; t: number; start: number; miss: number[]; ski: number; range: number; split: number[]; rank: number;
  /** the race in detail, for the live view: seconds of every lap and every visit to the range, and every shot (1 hit, 0 miss; after the 5th the spares) */
  d?: { l: number[]; r: number[]; s: string[] } }
const SPARE = 8.5, FIXED = 60;   // seconds per spare round; per miss in the individual

/** Seconds one miss costs. In the individual races it is added to the time, elsewhere skied in the loop. */
export const penalty = (d: Disc, g: G) => (d === 'IN' ? FIXED : d === 'SI' ? 45 : REAL.loop[g] * (d === 'SX' ? 0.5 : 1));
export const added = (d: Disc) => d === 'IN' || d === 'SI';
/** Shooting fast or safely: what it does to the time on the mat and to the chance of a hit. */
export type Tempo = 'S' | 'N' | 'F';
export const TEMPO: Record<Tempo, { time: number; hit: number }> = { S: { time: 1.055, hit: 0.15 }, N: { time: 1, hit: 0 }, F: { time: 0.945, hit: -0.15 } };
/** Average cost in seconds of all visits to the range in a race: time on the mat, spares, loops or added time. */
export function stageCost(a: Athlete, d: Disc, t: Tempo): number {
  const D = DISC[d], T = TEMPO[t]; let s = 0;
  for (const p0 of D.pos) { const p = hitP(a, p0 === 'S', 0, T.hit), q = 1 - p; s += REAL.range[a.g] * (1 + a.range) * T.time; if (!D.rel) { s += 5 * q * penalty(d, a.g); continue; }
    let st = [0, 0, 0, 0, 0, 0]; for (let m = 0; m <= 5; m++) st[m] = [1, 5, 10, 10, 5, 1][m] * q ** m * p ** (5 - m); for (let k = 0; k < 3; k++) { const n = [st[0], 0, 0, 0, 0, 0]; for (let m = 1; m <= 5; m++) { s += st[m] * SPARE; n[m] += st[m] * q; n[m - 1] += st[m] * p; } st = n; } for (let m = 1; m <= 5; m++) s += st[m] * m * penalty(d, a.g); }
  return s;
}
function leg(a: Athlete, disc: Disc, c: Cond, rng: Rng, start: number, form: number) {
  const D = DISC[disc], laps = D.pos.length + 1, km = D.km[a.g] / laps, rel = !!D.rel;
  let t = start, ski = 0, range = 0; const miss: number[] = [], split: number[] = [], d: NonNullable<Row['d']> = { l: [], r: [], s: [] }, r1 = (v: number) => Math.round(v * 10) / 10;
  for (let l = 0; l < laps; l++) {
    const s = km * REAL.perKm[a.g] * c.pace * (1 + a.ski + (a.form ?? 0) + form + REAL.lapSd * Math.sqrt(laps / 3) * rng.normal());
    t += s; ski += s; d.l.push(r1(s));
    if (l === laps - 1) break;
    const T = TEMPO[a.tac ?? 'N'], p = hitP(a, D.pos[l] === 'S', c.wind, T.hit); let m = 0, sh = '';
    for (let i = 0; i < 5; i++) if (!rng.chance(p)) { m++; sh += '0'; } else sh += '1';
    let r = REAL.range[a.g] * (1 + a.range) * T.time * Math.exp(REAL.rangeSd * rng.normal());
    if (rel) { let sp = 3; while (sp > 0 && m > 0) { sp--; r += SPARE; if (rng.chance(p)) { m--; sh += '1'; } else sh += '0'; } }
    t += r; range += r; miss.push(m); d.r.push(r1(r)); d.s.push(sh);
    t += m * penalty(disc, a.g);
    split.push(t);
  }
  split.push(t);
  return { t, ski, range, miss, split, d };
}
const rankRows = (rows: Row[]) => { rows.sort((a, b) => a.t - b.t); rows.forEach((r, i) => { r.rank = i + 1; }); return rows; };
/** gaps: seconds behind at the start of a pursuit */
export function solo(field: Athlete[], d: Disc, rng: Rng, c: Cond, gaps?: Record<string, number>): Row[] {
  return rankRows(field.map(a => { const start = gaps?.[a.id] ?? 0; return { id: a.id, tid: a.tid, start, rank: 0, ...leg(a, d, c, rng, start, REAL.daySd * rng.normal()) }; }));
}
export function relay(teams: { tid: string; legs: Athlete[] }[], d: Disc, rng: Rng, c: Cond): (Row & { legs: string[] })[] {
  return rankRows(teams.map(x => {
    const form = new Map(x.legs.map(a => [a.id, REAL.daySd * rng.normal()]));
    let t = 0, ski = 0, range = 0; const miss: number[] = [], split: number[] = [], det: NonNullable<Row['d']> = { l: [], r: [], s: [] };
    for (const a of x.legs) { const r = leg(a, d, c, rng, t, form.get(a.id)!); t = r.t; ski += r.ski; range += r.range; miss.push(...r.miss); split.push(t); det.l.push(...r.d.l); det.r.push(...r.d.r); det.s.push(...r.d.s); }
    return { id: x.tid, tid: x.tid, t, start: 0, miss, ski, range, split, d: det, rank: 0, legs: x.legs.map(a => a.id) };
  })) as any;
}
/** World Cup points for places 1–40. */
export const POINTS = [90, 75, 65, 55, 50, 45, 41, 37, 34, 31, ...Array.from({ length: 30 }, (_, i) => 30 - i)];
export const pointsFor = (rank: number) => POINTS[rank - 1] ?? 0;
export const relayPoints = (rank: number) => Math.round(pointsFor(rank) * 2);
export const fmt = (x: number) => { const s = Math.round(x * 10) / 10, m = Math.floor(s / 60), r = s - m * 60; return m >= 60 ? `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}:${r.toFixed(1).padStart(4, '0')}` : `${m}:${r.toFixed(1).padStart(4, '0')}`; };
export type { G };
