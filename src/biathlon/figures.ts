// Season figures of every athlete: skiing against the best of the day, hits by position, shooting time. For the statistics pages and the awards.
import type { Athlete, G } from './model';
import { DISC } from './race';
import type { Game } from './game';
/** From the first shot to the last takes the middle half of the time at the range (timeline.ts, shotTime). */
const SHOTS = 0.5;
export interface Season { a: Athlete; n: number; ski: number; rank: number; best: number; hit: number; prone: number; stand: number; time: number; clean: number; last: number }
/** Individual races of one level: skiing against the best of the day, shooting by position, shooting time a stage. */
export function season(g: Game, lvl: 'WC' | 'IBU', x: G, d?: string): Season[] {
  const m = new Map<string, { n: number; ski: number; rank: number; best: number; ph: number; pn: number; sh: number; sn: number; t: number; tn: number; clean: number; last: number }>();
  for (const r of g.done) { if ((lvl === 'IBU') !== (r.def.lvl === 'IBU') || r.def.g !== x || DISC[r.def.d].rel || (d && r.def.d !== d)) continue; const pos = DISC[r.def.d].pos, by = r.rows.filter(z => z.ski > 0).sort((a, b) => a.ski - b.ski), b0 = by[0]?.ski ?? 1;
    by.forEach((z, i) => { const o = m.get(z.id) ?? m.set(z.id, { n: 0, ski: 0, rank: 0, best: 0, ph: 0, pn: 0, sh: 0, sn: 0, t: 0, tn: 0, clean: 0, last: 0 }).get(z.id)!; o.n++; o.ski += z.ski / b0 - 1; o.rank += i + 1; if (!i) o.best++; o.t += z.range * SHOTS; o.tn += z.miss.length; if (z.miss.every(v => !v)) o.clean++; z.miss.forEach((v, j) => { if (pos[j] === 'P') { o.pn += 5; o.ph += 5 - v; } else { o.sn += 5; o.sh += 5 - v; } }); }); }
  return [...m].flatMap(([id, o]) => (g.athletes[id] ? [{ a: g.athletes[id], n: o.n, ski: (o.ski / o.n) * 100, rank: o.rank / o.n, best: o.best, hit: ((o.ph + o.sh) / (o.pn + o.sn)) * 100, prone: (o.ph / Math.max(1, o.pn)) * 100, stand: (o.sh / Math.max(1, o.sn)) * 100, time: o.t / Math.max(1, o.tn), clean: o.clean, last: 0 }] : []));
}
export const regulars = (xs: Season[]) => { const mx = Math.max(0, ...xs.map(s => s.n)); return xs.filter(s => s.n >= Math.max(1, mx * 0.5)); };
/** The figures as they are kept with a career, and back. */
const FIG = ['n', 'ski', 'rank', 'best', 'hit', 'prone', 'stand', 'time', 'clean'] as const;
export const pack = (s: Season) => FIG.map(k => Math.round(s[k] * 100) / 100);
export const unpack = (a: Athlete, v: number[]): Season => ({ a, last: 0, ...(Object.fromEntries(FIG.map((k, i) => [k, v[i]])) as Omit<Season, 'a' | 'last'>) });
