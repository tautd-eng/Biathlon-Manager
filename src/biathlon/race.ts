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
export interface Row { id: string; tid: string | null; t: number; start: number; miss: number[]; ski: number; range: number; split: number[]; rank: number }
const SPARE = 8.5, FIXED = 60;   // seconds per spare round; per miss in the individual

function leg(a: Athlete, d: Disc, c: Cond, rng: Rng, start: number, form: number) {
  const D = DISC[d], laps = D.pos.length + 1, km = D.km[a.g] / laps, rel = !!D.rel;
  let t = start, ski = 0, range = 0; const miss: number[] = [], split: number[] = [];
  for (let l = 0; l < laps; l++) {
    const s = km * REAL.perKm[a.g] * c.pace * (1 + a.ski + form + REAL.lapSd * Math.sqrt(laps / 3) * rng.normal());
    t += s; ski += s;
    if (l === laps - 1) break;
    const p = hitP(a, D.pos[l] === 'S', c.wind); let m = 0;
    for (let i = 0; i < 5; i++) if (!rng.chance(p)) m++;
    let r = REAL.range[a.g] * (1 + a.range) * Math.exp(REAL.rangeSd * rng.normal());
    if (rel) { let sp = 3; while (sp > 0 && m > 0) { sp--; r += SPARE; if (rng.chance(p)) m--; } }
    t += r; range += r; miss.push(m);
    t += d === 'IN' ? m * FIXED : d === 'SI' ? m * 45 : m * REAL.loop[a.g] * (d === 'SX' ? 0.5 : 1);
    split.push(t);
  }
  split.push(t);
  return { t, ski, range, miss, split };
}
const rankRows = (rows: Row[]) => { rows.sort((a, b) => a.t - b.t); rows.forEach((r, i) => { r.rank = i + 1; }); return rows; };
/** gaps: seconds behind at the start of a pursuit */
export function solo(field: Athlete[], d: Disc, rng: Rng, c: Cond, gaps?: Record<string, number>): Row[] {
  return rankRows(field.map(a => { const start = gaps?.[a.id] ?? 0; return { id: a.id, tid: a.tid, start, rank: 0, ...leg(a, d, c, rng, start, REAL.daySd * rng.normal()) }; }));
}
export function relay(teams: { tid: string; legs: Athlete[] }[], d: Disc, rng: Rng, c: Cond): (Row & { legs: string[] })[] {
  return rankRows(teams.map(x => {
    const form = new Map(x.legs.map(a => [a.id, REAL.daySd * rng.normal()]));
    let t = 0, ski = 0, range = 0; const miss: number[] = [], split: number[] = [];
    for (const a of x.legs) { const r = leg(a, d, c, rng, t, form.get(a.id)!); t = r.t; ski += r.ski; range += r.range; miss.push(...r.miss); split.push(t); }
    return { id: x.tid, tid: x.tid, t, start: 0, miss, ski, range, split, rank: 0, legs: x.legs.map(a => a.id) };
  })) as any;
}
/** World Cup points for places 1–40. */
export const POINTS = [90, 75, 65, 55, 50, 45, 41, 37, 34, 31, ...Array.from({ length: 30 }, (_, i) => 30 - i)];
export const pointsFor = (rank: number) => POINTS[rank - 1] ?? 0;
export const relayPoints = (rank: number) => Math.round(pointsFor(rank) * 2);
export const fmt = (x: number) => { const s = Math.round(x * 10) / 10, m = Math.floor(s / 60), r = s - m * 60; return m >= 60 ? `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}:${r.toFixed(1).padStart(4, '0')}` : `${m}:${r.toFixed(1).padStart(4, '0')}`; };
export type { G };
