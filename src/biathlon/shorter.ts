// The short version of a race: which moments are shown and how fast, so that the whole takes about four minutes.
// Who is shown depends only on what was known at that moment: his place on the way, or that he is a favourite or mine.
import { type Live, type Racer, table } from './timeline';
import type { Pass } from './passes';
/** From a to b of the race clock at a speed. q: who has to be in the picture there. */
export interface Scene { a: number; b: number; sp: number; q?: Racer; kind?: 'c' | 's'; text?: string }
export const LONG = 225;
export const lasts = (xs: Scene[], T = -1e9) => xs.reduce((s, x) => s + Math.max(0, x.b - Math.max(x.a, T)) / x.sp, 0);
export function scenes(L: Live, must: Pass[], own: (q: Racer) => boolean, fav: Set<Racer>): Scene[] {
  const out: Scene[] = [], end = L.checks.length - 1, first = Math.min(...L.racers.map(q => q.start)), add = (a: number, b: number, sp: number, x: Partial<Scene> = {}) => { if (b > a) out.push({ a, b, sp, ...x }); };
  const range = (st: number) => L.racers.flatMap(q => q.segs.filter(s => s.k === 'range' && s.stage === st).map(s => ({ q, s }))).sort((x, y) => x.s.t0 - y.s.t0), stages = (L.laps - 1) * L.legs;
  /** Best places first, then spread over the race: at most n of them. */
  const some = <X extends { v: number; t: number }>(xs: X[], n: number) => [...xs].sort((x, y) => x.v - y.v).slice(0, n).sort((x, y) => x.t - y.t);
  if (!L.interval) {
    add(first, first + 13, 2);
    for (let st = 0; st < stages; st++) { const xs = range(st), last = st === stages - 1, n = last ? 8 : 5, top = xs.slice(0, n), a = top[0].s.t0, b = Math.min(Math.max(...top.map(x => x.s.t1)), a + (last ? 80 : 48)); add(a + 2, b + 2, last ? 2.4 : L.legs > 1 ? 5 : 3.6);
      const mine = xs.slice(n, last ? 26 : 12).filter(x => own(x.q)).slice(0, last ? 3 : 1); for (const x of mine) add(x.s.t0 + 0.3 * (x.s.t1 - x.s.t0), x.s.t1 + 1, 4, { q: x.q, kind: 's' }); }
    // once on every lap the leaders on the course, when they come to a clock; at the exchanges as well
    L.checks.forEach((c, j) => { if (c.shoot != null || j === end) return; const t = Math.min(...L.racers.map(q => q.at[j])), ex = /^Ex/.test(c.short), late = L.racers[0].at.length - j <= 3; if (ex) add(t - 7, t + 9, 4); else if (late || (j % (3 * (L.legs > 1 ? 2 : 1)) === 0 && t > first + 60)) add(t - 9, t + 6, late ? 3 : 4); });
    for (const p of must.filter(p => p.pos <= 6 || own(p.a) || own(p.b))) add(p.t - 6, p.t + 3, 2);
    const home = [...L.racers].sort((a, b) => a.end - b.end); add(home[0].end - 24, home[0].end + 3, 2); home.slice(1, 3).forEach(q => add(q.end - 9, q.end + 2.5, 2)); home.slice(3, 20).filter(own).slice(0, 2).forEach(q => add(q.end - 6, q.end + 2, 2.5));
  } else {
    add(first, first + 12, 2); const at = (q: Racer, j: number) => { const tb = table(L, j, q.at[j]); return { pos: tb.indexOf(q) + 1, n: tb.length }; }, J = (st: number) => L.checks.findIndex(c => c.shoot === st), rate = (q: Racer, j: number) => { const p = at(q, j); return p.pos + (fav.has(q) ? -3 : 0) + (own(q) ? -6 : 0) + (p.n < 8 ? 5 : 0); };
    // the last shooting of those who were well placed when they came to it, some of the earlier ones, the best times at the clocks, and whoever takes a place among the best three at the finish
    for (let st = 0; st < stages; st++) { const last = st === stages - 1; for (const x of some(range(st).filter(x => last || fav.has(x.q) || own(x.q)).map(x => ({ ...x, t: x.s.t0, v: rate(x.q, J(st) - 1) })), last ? 9 : 2)) add(x.s.t0 + 0.22 * (x.s.t1 - x.s.t0), x.s.t1 + 1.5, last ? 2.6 : 3.4, { q: x.q, kind: 's' }); }
    const clocks = L.checks.flatMap((c, j) => (c.shoot != null || j === end ? [] : L.racers.map(q => ({ q, j, t: q.at[j], ...at(q, j) })).filter(z => z.pos <= 2 && z.n >= 8).map(z => ({ ...z, v: z.pos * 3 - (fav.has(z.q) ? 3 : 0) - (own(z.q) ? 4 : 0) - j * 0.2 })))); for (const z of some(clocks, 7)) add(z.t - 7, z.t + 2.5, 2.6, { q: z.q, kind: 'c', text: '' });
    const home = L.racers.map(q => ({ q, t: q.end, ...at(q, end) })).filter(z => (z.pos <= 3 && z.n >= 4) || (own(z.q) && z.pos <= 12)); for (const z of some(home.map(z => ({ ...z, v: z.pos - z.n / 30 })), 10)) add(z.t - 10, z.t + 2.4, 2, { q: z.q });
  }
  out.sort((x, y) => x.a - y.a); const xs: Scene[] = [];
  for (const s of out) { const p = xs.at(-1); if (!p) { xs.push({ ...s }); continue; } if (s.b <= p.b) { if (s.sp < p.sp && s.b - s.a > 0.6 * (p.b - p.a)) p.sp = s.sp; continue; } if (s.a - p.b < 7) { if (s.a > p.b) p.b = s.a; xs.push({ ...s, a: p.b }); } else xs.push({ ...s }); }
  // brought to length: a quiet race may take less, a rich one is shown a little faster, but never so fast that nothing can be seen
  const k = Math.max(0.8, Math.min(1.7, lasts(xs) / LONG)); for (const s of xs) s.sp = Math.min(6, s.sp * k);
  return [{ a: -14.4, b: -3, sp: 1 }, { a: -3, b: xs[0].a, sp: 1 }, ...xs].filter(s => s.b > s.a);
}
