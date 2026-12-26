// Every time somebody overtakes on the course and is among the first ten afterwards. The race is known, so the director can be there in time.
import { Course, Live, Racer, dist, metres, where } from './timeline';
export interface Pass { t: number; a: Racer; b: Racer; pos: number; leg: number; /** seen as it happened, seen again later, or jumped over */ /** two at the line within a second */ fin?: boolean; /** both rivals were in the picture; shown once more because they were not */ kept?: boolean; twice?: boolean; /** single starts: the clock he came to */ arr?: number; how?: 'live' | 'replay' | 'skipped'; /** he was behind before and stays in front: no swapping to and fro in a pack */ real?: boolean }
const RUNUP = 260;   // metres after a start together in which the rows only sort themselves out
export function passesOf(L: Live, c: Course, top = 10): Pass[] {
  if (L.interval) return []; const out: Pass[] = [], massed = L.racers.every(q => q.start === L.racers[0].start), D = (q: Racer, t: number) => dist(q, t, c);
  let old: Racer[] | null = null; const t0 = Math.min(...L.racers.map(q => q.start)) + 3;
  for (let t = t0; t < L.end; t += 1) {
    const now = L.racers.map(q => [D(q, t), q] as const).sort((p, q) => q[0] - p[0]).map(x => x[1]);
    if (old) { const was = new Map(old.map((q, i) => [q, i])); for (let i = 0; i < Math.min(top + 6, now.length); i++) for (let j = i + 1; j < Math.min(top + 14, now.length); j++) { const a = now[i], b = now[j]; if (was.get(a)! < was.get(b)!) continue;
      let lo = t - 1, hi = t; for (let k = 0; k < 14; k++) { const m = (lo + hi) / 2; D(a, m) > D(b, m) ? (hi = m) : (lo = m); }
      const wa = where(a, hi, c), wb = where(b, hi, c); if (wa.k !== 'ski' || wb.k !== 'ski' || wa.seg!.lap !== wb.seg!.lap || wa.seg!.leg !== wb.seg!.leg) continue;
      if (massed && wa.seg!.lap === 0 && wa.seg!.leg === 0 && wa.u * L.lapM < RUNUP) continue;
      const d = D(a, hi + 0.01), pos = 1 + L.racers.filter(q => q !== a && D(q, hi + 0.01) > d).length; if (pos <= top) { const held = [4, 8, 12, 16].every(z => { const e = Math.min(hi + z, wa.seg!.t1, wb.seg!.t1) - 0.05; return e <= hi || D(a, e) > D(b, e); }), late = (1 - wa.u) * L.lapM < 200, came = [4, 8].every(z => hi - z < t0 || D(a, hi - z) < D(b, hi - z)); out.push({ t: hi, a, b, pos, leg: wa.seg!.leg, real: held && (came || late) }); } } }
    old = now;
  }
  return out.sort((p, q) => p.t - q.t);
}
/** Close finishes for the first three places, to be seen again. */
export const photos = (L: Live): Pass[] => { if (L.interval) return []; const q = [...L.racers].sort((a, b) => a.end - b.end).slice(0, 4), out: Pass[] = []; for (let i = 0; i < Math.min(3, q.length - 1); i++) if (q[i + 1].end - q[i].end < 1) out.push({ t: q[i + 1].end, a: q[i], b: q[i + 1], pos: i + 1, leg: L.legs - 1, fin: true }); return out; };
/** Would a picture that follows `q` show this pass? */
export const near = (L: Live, c: Course, q: Racer, p: Pass, t: number, m = 11) => { const z = where(q, t, c), y = where(p.a, t, c); return z.k === 'ski' && y.k === 'ski' && Math.abs(metres(L, z) - metres(L, y)) < m; };
/** Single starts: somebody comes to a clock and is among the first ten there. `n` = how many had been through before. */
export interface Arrival { t: number; q: Racer; j: number; pos: number; n: number; how?: 'live' | 'replay' | 'told' }
export function arrivals(L: Live, top = 10): Arrival[] {
  if (!L.interval) return []; const out: Arrival[] = [];
  L.checks.forEach((_, j) => { const best: number[] = []; let n = 0; for (const q of L.racers.filter(q => q.at[j] != null).sort((a, b) => a.at[j] - b.at[j])) { const c = q.cp[j], pos = 1 + best.filter(x => x < c).length; if (pos <= top) { best.push(c); best.sort((a, b) => a - b); best.length = Math.min(best.length, top); out.push({ t: q.at[j], q, j, pos, n }); } n++; } });
  return out.sort((a, b) => a.t - b.t);
}
/** Worth a picture of its own: a place among the best three, or a place in the first ten once a real order is there. */
export const telling = (a: Arrival) => a.n >= 3 && (a.pos <= 3 || a.n >= 15);
