// A finished race turned back into a clock: where everybody is at any second, every shot, every checkpoint.
import { G } from './model';
import { type Call, chase, DISC, Disc, Inc, Row, added, penalty } from './race';
import type { Done, Game } from './game';
import { hash } from './game';
import { trackOf } from './courses';
export type SegK = 'ski' | 'range' | 'loop';
export interface Seg { k: SegK; t0: number; t1: number; lap: number; leg: number; stage: number; n: number; /** what this lap takes the middle of the field */ mid: number; lane?: number; /** a fall, a broken pole, the wall, a jammed rifle: `at` = where on the lap, `s` = seconds lost */ inc?: Inc & { at: number }; /** at the range: he shoots otherwise than planned */ call?: Call; /** the sprint: seconds he lies back when the finishing straight begins, all of them made up by the line */ kick?: number }
export interface Racer { x: Row; bib: number; start: number; end: number; segs: Seg[]; /** elapsed time at every checkpoint, penalties included */ cp: number[]; /** clock when he passes it */ at: number[]; who: string[] }
export interface Check { label: string; short: string; km: number; shoot?: number }
export interface Live { r: Done; racers: Racer[]; checks: Check[]; lapM: number; laps: number; legs: number; interval: boolean; end: number; t0: number; g: G | 'X' }
const POS = [0.34, 0.7];   // intermediate times on every lap
// the course: climbs are slow, descents fast – the same profile every lap, different at every venue
export interface Course { /** metres */ len: number; h: (u: number) => number; slope: (u: number) => number; u: (T: number, mid: number, f: number) => number; f: (T: number, mid: number, u: number) => number }
const kept = new Map<string, Course>();
export function courseOf(place: string, lapM: number): Course { const k = place + Math.round(lapM); let c = kept.get(k); if (!c) kept.set(k, (c = makeCourse(place, lapM))); return c; }
function makeCourse(place: string, lapM: number): Course {
  const real = trackOf(place, lapM);
  const s = (k: string) => hash(place + k), z = ((place === 'Schalke' ? 0.42 : 0.62) * lapM) / 3300, A = [(16 + 10 * s('a')) * z, (8 + 6 * s('b')) * z, (3 + 2 * s('c')) * z], P = [6.28 * s('p'), 6.28 * s('q'), 6.28 * s('r')], K = [2, 5, 11];
  const flat = (u: number) => { const d = (Math.min(u, 1 - u) * lapM - 45) / (0.1 * lapM), v = Math.max(0, Math.min(1, d)); return v * v * (3 - 2 * v); };    // level around the range
  const raw = (u: number) => A.reduce((q, a, i) => q + a * (Math.sin(6.283 * K[i] * u + P[i]) - Math.sin(P[i])), 0), h = real ? (u: number) => { const p = Math.max(0, Math.min(1, u)) * real.N, i = Math.min(real.N - 1, Math.floor(p)); return real.H[i] + (real.H[i + 1] - real.H[i]) * (p - i); } : (u: number) => raw(u) * flat(u), slope = (u: number) => (h(Math.min(1, u + 0.002)) - h(Math.max(0, u - 0.002))) / (lapM * 0.004);
  const N = 400, T = [0], C = [0]; for (let i = 0; i < N; i++) { const q = slope((i + 0.5) / N); T.push(T[i] + 1 / Math.max(0.45, Math.min(2, 1 - q * 5))); C.push(C[i] + Math.max(0, q - 0.015) + 1e-5); } const S = T[N], K1 = C[N];
  // everybody needs the same time on the flat and downhill; what he is faster or slower than the middle of the field falls on the climbs
  const g = (i: number, r: number) => T[i] / S + (r - 1) * (C[i] / K1);
  const lim = (r: number) => Math.max(0.86, Math.min(1.4, r));
  const f = (T1: number, mid: number, u: number) => { const r = lim(T1 / mid), x = Math.max(0, Math.min(N - 1e-6, u * N)), i = Math.floor(x); return (g(i, r) + (g(i + 1, r) - g(i, r)) * (x - i)) / r; };
  const u = (T1: number, mid: number, t: number) => { const r = lim(T1 / mid), v = Math.max(0, Math.min(1, t)) * r; let a = 0, b = N; while (b - a > 1) { const m = (a + b) >> 1; if (g(m, r) <= v) a = m; else b = m; } return (a + (v - g(a, r)) / (g(b, r) - g(a, r))) / N; };
  return { len: lapM, h, slope, u, f };
}
/** Position on the lap at a time and the time at a position, with a stop where he fell or changed a pole. */
const uAt0 = (s: Seg, t: number, c: Course) => { const T = s.t1 - s.t0, x = s.inc; if (!x || (x.k !== 'fall' && x.k !== 'pole')) return c.u(T, s.mid, Math.min(1, Math.max(0, (t - s.t0) / T))); const R = T - x.s, stop = R * c.f(R, s.mid, x.at), e = t - s.t0; return e <= stop ? c.u(R, s.mid, Math.max(0, e / R)) : e < stop + x.s ? x.at : c.u(R, s.mid, Math.min(1, (e - x.s) / R)); };
const tAt0 = (s: Seg, u: number, c: Course) => { const T = s.t1 - s.t0, x = s.inc; if (!x || (x.k !== 'fall' && x.k !== 'pole')) return s.t0 + T * c.f(T, s.mid, u); const R = T - x.s; return s.t0 + R * c.f(R, s.mid, u) + (u > x.at ? x.s : 0); };
/** Where the sprint takes place: he falls back a little from FROM metres before the line, and comes with everything he has on the last LINE metres. */
const FROM = 720, LINE = 175, half = (x: number) => { const v = Math.max(0, Math.min(1, x)); return v * v * (3 - 2 * v); };
const lag = (s: Seg, u: number, c: Course) => { const left = (1 - u) * c.len, room = Math.min(FROM, 0.28 * c.len); return s.kick! * (left > LINE ? half((room - left) / (room - LINE)) : Math.pow(left / LINE, 1.15)); };
export const uAt = (s: Seg, t: number, c: Course) => { if (!s.kick) return uAt0(s, t, c); const e = uAt0(s, t, c); if ((1 - e) * c.len > FROM || e >= 1) return e; let a = Math.max(0, e - 40 / c.len), b = e; for (let i = 0; i < 22; i++) { const m = (a + b) / 2; if (tAt0(s, m, c) + lag(s, m, c) <= t) a = m; else b = m; } return (a + b) / 2; };
const tAt = (s: Seg, u: number, c: Course) => tAt0(s, u, c) + (s.kick ? lag(s, u, c) : 0);
/** Two who come home together: the one in front at the line has often been behind when the straight began. The times stay as they are. */
function sprints(L: Live, c: Course) {
  if (L.interval) return; const q = [...L.racers].sort((a, b) => a.end - b.end), u = 1 - LINE / c.len, home = (r: Racer) => r.segs.at(-1)!, ok = (r: Racer) => home(r).k === 'ski' && !home(r).inc;
  // from the back to the front, so that in a group of three the winner can come past both
  for (let i = q.length - 2; i >= 0; i--) { const a = q[i], b = q[i + 1], gap = b.end - a.end; if (gap > 2 || !ok(a) || !ok(b)) continue; const h = hash(a.x.id + b.x.id + L.r.def.n + L.r.def.place); if (h > 0.9 - 0.3 * gap) continue;
    const back = 0.2 + 0.4 * ((h * 97) % 1) * (1 - 0.35 * gap), need = tAt(home(b), u, c) + back - tAt0(home(a), u, c); if (need <= 0.05 || need > 2.7) continue; home(a).kick = need; }
}
/** Seconds since he stopped, while he is down or without a pole. */
export const stopped = (s: Seg | undefined, t: number, c: Course) => { const x = s?.inc; if (!x || !s || s.k !== 'ski' || (x.k !== 'fall' && x.k !== 'pole')) return -1; const R = s.t1 - s.t0 - x.s, e = t - s.t0 - R * c.f(R, s.mid, x.at); return e >= 0 && e <= x.s ? e : -1; };
/** Older races keep only their splits: laps and range times are worked out from them. */
function detail(x: Row, disc: Disc, gOf: (leg: number) => G, legs: number, per: number) {
  if (x.d) return x.d; const l: number[] = [], r: number[] = [], s: string[] = [], L = legs > 1 ? legs : 1, avg = x.range / Math.max(1, x.miss.length); let prev = x.start;
  for (let q = 0; q < L; q++) { const pen = penalty(disc, gOf(q)), m = x.miss.slice(q * (per - 1), (q + 1) * (per - 1)); if (L > 1) { const lap = (x.split[q] - prev - m.reduce((a, b) => a + b, 0) * pen - avg * m.length) / per; for (let i = 0; i < per; i++) l.push(lap); prev = x.split[q]; } else for (let i = 0; i < per; i++) { l.push(x.split[i] - prev - (i < per - 1 ? avg + m[i] * pen : 0)); prev = x.split[i]; }
    for (const v of m) { r.push(avg); s.push([0, 1, 2, 3, 4].map(i => (i < 5 - v ? '1' : '0')).join('')); } }
  return { l, r, s };
}
/** People fall downhill: the nearest steep descent to the place drawn. */
const descent = (c: Course, u: number) => { let b = u, v = 1e9; for (let i = 6; i < 94; i++) { const x = i / 100, q = Math.abs(x - u) + (c.slope(x) > -0.05 ? 0.5 : 0); if (q < v) { v = q; b = x; } } return b; };
export function liveOf(r: Done, g: Game): Live {
  const d = r.def.d, D = DISC[d], per = D.pos.length + 1, legs = D.rel ? 4 : 1, interval = ['SP', 'IN', 'SI'].includes(d), g0 = (r.def.g === 'X' ? 'W' : r.def.g) as G, lapKm = D.km[g0] / per, course = courseOf(r.def.place, lapKm * 1000), add = added(d);
  const order = interval ? new Map([...r.rows].sort((a, b) => hash(`${r.def.place}${r.def.n}${g.season}${a.id}`) - hash(`${r.def.place}${r.def.n}${g.season}${b.id}`)).map((x, i) => [x.id, i])) : null;
  const checks: Check[] = []; for (let q = 0; q < legs; q++) for (let i = 0; i < per; i++) { const base = lapKm * i, L = legs > 1 ? `Leg ${q + 1}, ` : ''; for (const p of POS) { const km = base + p * lapKm; checks.push({ km, label: `${L}${km.toFixed(1)} km`, short: `${km.toFixed(1)} km` }); } if (i < per - 1) checks.push({ km: base + lapKm, label: `${L}after shooting ${i + 1}`, short: `Shooting ${i + 1}`, shoot: i }); else checks.push(q < legs - 1 ? { km: base + lapKm, label: `Exchange ${q + 1}`, short: `Exchange ${q + 1}` } : { km: base + lapKm, label: 'Finish', short: 'Finish' }); }
  const dets = new Map(r.rows.map(x => { const lg = (x as any).legs as string[] | undefined; return [x, detail(x, d, q => g.athletes[lg ? lg[q] : x.id]?.g ?? g0, legs, per)] as const; }));
  const mids = Array.from({ length: legs * per }, (_, i) => { const v = [...dets.values()].map(z => z.l[i]).sort((p, q) => p - q); return v[v.length >> 1]; });
  const racers = r.rows.map(x => {
    const lg = (x as any).legs as string[] | undefined, start = order ? order.get(x.id)! * 30 : x.start, segs: Seg[] = [], cp: number[] = [], at: number[] = [], ath = lg ? g.athletes[lg[0]] : g.athletes[x.id], det = dets.get(x)!;
    let t = start, plus = order ? -start : 0, li = 0, ri = 0;
    for (let q = 0; q < legs; q++) { const a = lg ? g.athletes[lg[q]] : ath, pen = penalty(d, a?.g ?? g0); for (let i = 0; i < per; i++) {
      const last = q === legs - 1 && i === per - 1, mid = mids[li]; let T = det.l[li++]; if (last && Math.abs(x.t - t - T - plus) < 1) T = x.t - t - plus;   // laps are kept to a tenth: the last one takes up the rounding, or a photo finish could turn round
      const ev = x.d?.e?.find(z => z.i === li - 1 && ['fall', 'pole', 'wall'].includes(z.k)), sg: Seg = { k: 'ski', t0: t, t1: t + T, lap: i, leg: q, stage: -1, n: 0, mid, inc: ev && { ...ev, at: ev.k === 'fall' ? descent(course, ev.u) : ev.u } }; segs.push(sg); for (const p of POS) { const y = tAt(sg, p, course); cp.push(y + plus); at.push(y); } t += T;
      if (i < per - 1) { const R = det.r[ri], m = x.miss[ri], st = ri++, ev2 = x.d?.e?.find(z => z.i === st && ['gun', 'cross', 'nerve'].includes(z.k)); segs.push({ k: 'range', t0: t, t1: t + R, lap: i, leg: q, stage: st, n: m, mid: 0, inc: ev2 && { ...ev2, at: 0 }, ...(x.d?.c?.i === st && { call: x.d.c }) }); t += R; if (m && add) plus += m * pen; else if (m) { segs.push({ k: 'loop', t0: t, t1: t + m * pen, lap: i, leg: q, stage: st, n: m, mid: 0 }); t += m * pen; } }
      cp.push(last && Math.abs(x.t - t - plus) < 1e-6 ? x.t : t + plus); at.push(t);
    } }
    if (x.d) (x as any).shots = x.d.s; else (x as any).shots = det.s;
    return { x, bib: order ? order.get(x.id)! + 1 : chase(d) ? 0 : x.rank, start, end: t, segs, cp, at, who: lg ?? [x.id] } as Racer;
  });
  const grid = r.grid && new Map(r.grid.map((id, i) => [id, i]));   // mass starts and relays: the numbers follow the standings
  if (!order) [...racers].sort((a, b) => a.start - b.start || (grid?.get(a.x.id) ?? 0) - (grid?.get(b.x.id) ?? 0) || hash(a.x.id) - hash(b.x.id)).forEach((q, i) => { q.bib = i + 1; });
  // lanes as in the rules: by bib number at the first shooting of a mass start or relay, afterwards in the order of arrival; the first free one with single starts
  if (interval) { const free = Array(31).fill(-1e9); racers.flatMap(q => q.segs.filter(s => s.k === 'range')).sort((p, q) => p.t0 - q.t0).forEach(s => { let l = 1; while (l < 30 && free[l] > s.t0) l++; s.lane = l; free[l] = s.t1 + 4; }); }   // the first free one, they stand close together
  else for (let st = 0; st < (per - 1) * legs; st++) racers.map(q => [q, q.segs.find(s => s.k === 'range' && s.stage === st)!] as const).filter(z => z[1]).sort((a, b) => a[1].t0 - b[1].t0).forEach(([q, s], i) => { s.lane = st === 0 && !chase(d) ? ((q.bib - 1) % 30) + 1 : (i % 30) + 1; });
  const out: Live = { r, racers, checks, lapM: lapKm * 1000, laps: per, legs, interval, end: Math.max(...racers.map(q => q.end)), t0: -8, g: r.def.g }; sprints(out, course); return out;
}
export const shotsOf = (q: Racer, stage: number): string => ((q.x as any).shots as string[])[stage] ?? '11111';
/** Shooting takes up the middle of the time at the range: ski in, settle, five shots, sling on, away. Spares take longer. */
export const shotTime = (s: Seg, i: number, n: number) => { const T = s.t1 - s.t0, first = 0.36 * T, last = 0.86 * T; return s.t0 + first + ((last - first) * i) / Math.max(1, n - 1); };
export type Where = { k: 'wait' | 'done' | SegK; seg?: Seg; u: number; f: number };
export function where(q: Racer, t: number, c: Course): Where {
  if (t < q.start) return { k: 'wait', u: 0, f: 0 }; if (t >= q.end) return { k: 'done', u: 1, f: 1 };
  let s = q.segs[0]; for (const z of q.segs) if (t >= z.t0) s = z; else break; const f = Math.min(1, (t - s.t0) / (s.t1 - s.t0));
  return { k: s.k, seg: s, f, u: s.k === 'ski' ? uAt(s, t, c) : s.k === 'range' ? 1 : 0 };
}
/** Single starts: the clock and the race time of somebody at a moment of a shooting. ph: 0 = into the range, 1 to 5 = that shot, one more = away; fractions lie between.
 *  A miss counts at once, with its loop or its minute, so at the end this is exactly the time of the checkpoint after the shooting. */
const phase = (q: Racer, s: Seg, j: number, ph: number) => {
  const S = shotsOf(q, s.stage), n = S.length, k = Math.min(n, Math.floor(ph)), p = (i: number) => (i <= 0 ? s.t0 : i > n ? s.t1 : shotTime(s, i - 1, n)), t = ph >= n + 1 ? s.t1 : p(k) + (ph - k) * (p(k + 1) - p(k)), plus = j > 0 ? q.cp[j - 1] - q.at[j - 1] : -q.start;
  let m = 0; for (let i = 0; i < k; i++) if (S[i] === '0') m++; return { t, v: t + plus + (s.n ? (m * (q.cp[j] - s.t1 - plus)) / s.n : 0) };
};
/** Place and gap while he is still shooting: against everybody who is through with it, each at the same shot. The gap is to the first, or for the first to the second. */
export function onMat(L: Live, q: Racer, s: Seg, T: number): { pos: number; gap: number | null; to?: Racer; done: boolean } {
  const j = L.checks.findIndex(c => c.shoot === s.stage), n = shotsOf(q, s.stage).length; let ph = n + 1; if (T < s.t1) { let k = 0; while (k < n && shotTime(s, k, n) <= T) k++; const a = k ? shotTime(s, k - 1, n) : s.t0, b = k < n ? shotTime(s, k, n) : s.t1; ph = k + Math.max(0, Math.min(1, (T - a) / (b - a))); }
  const me = phase(q, s, j, ph).v, look = (all: boolean) => { let pos = 1, best = Infinity, to: Racer | undefined; for (const z of L.racers) { if (z === q || (!all && z.at[j] > T)) continue; const y = z.segs.find(c => c.k === 'range' && c.stage === s.stage); if (!y || y.t0 > T) continue; const w = phase(z, y, j, ph); if (all && w.t > T) continue; if (w.v < me) pos++; if (w.v < best) { best = w.v; to = z; } } return { pos, to, best }; };
  let o = look(false); if (!o.to) o = look(true); return { pos: o.pos, to: o.to, gap: o.to ? Math.round((me - o.best) * 10) / 10 : null, done: q.at[j] <= T };
}
/** How many checkpoints are behind him. */
export const passed = (q: Racer, t: number) => { let n = 0; while (n < q.at.length && q.at[n] <= t) n++; return n; };
/** Standings at a checkpoint with the times known at this moment. */
export const table = (L: Live, j: number, t: number) => L.racers.filter(q => q.at[j] <= t).sort((a, b) => a.cp[j] - b.cp[j]);
/** Distance raced so far, to order a pack on the road. */
export const dist = (q: Racer, t: number, c: Course) => { const w = where(q, t, c); if (w.k === 'wait') return -1; if (w.k === 'done') return 1e4 - q.cp.at(-1)! / 1e3; const s = w.seg!; return s.leg * 100 + s.lap * 10 + (w.k === 'ski' ? w.u * 8 : w.k === 'range' ? 8 + w.f : 9 + w.f * 0.99); };
/** Metres covered on skis, to see who is near whom on the road. */
export const metres = (L: Live, w: Where) => (w.seg ? (w.seg.leg * L.laps + w.seg.lap + w.u) * L.lapM : 0);
/** The five targets at this moment: up, down or missed (a spare can still bring it down). */
export function targets(q: Racer, s: Seg, t: number) {
  const S = shotsOf(q, s.stage), n = S.length, at = S.split('').map((_, i) => shotTime(s, i, n)), fired = at.filter(z => z <= t).length, st: ('up' | 'hit' | 'miss')[] = ['up', 'up', 'up', 'up', 'up']; let last = -1;
  for (let i = 0; i < fired; i++) if (i < 5) { st[i] = S[i] === '1' ? 'hit' : 'miss'; last = i; } else { const j = st.indexOf('miss'); if (S[i] === '1' && j >= 0) { st[j] = 'hit'; } last = j; }
  return { st, fired, n, last, since: fired ? t - at[fired - 1] : 99, spares: Math.max(0, fired - 5), over: fired === n };
}
