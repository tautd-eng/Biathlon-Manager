// How athletes change over a summer: by their age, by the season they had against what their rating promised, by races and work.
// The ideas come from our basketball game: the signal of a season is result minus expectation, age decides how much it counts, a poor year is paid over three summers,
// breakthroughs follow good seasons, and what the field as a whole gains is carried by the older ones.
import { type Athlete, type G, K4, REAL, type Rng, type Skill, ageOf, hitP, lost, offOf, ovr } from './model';
import { DISC } from './race';
import { type Game, live, totals } from './game';
import { hardness, middle, steep } from './train';

/** The change of one summer by cause, in points of the overall rating. */
export interface Why { s: number; age: number; from: number; to: number; /** the shown rating before and after */ o0?: number; o1?: number; trend: number; perf: number; race: number; work: number; big: number; luck: number; field: number; place?: number; exp?: number; lvl?: 'WC' | 'IBU'; /** what the winter before had brought in training */ win?: number; top?: boolean; free?: boolean; /** rookie or most improved of the season */ prize?: boolean }
/** What a season showed: the four skills against the expectation, how much it can be trusted, and the places. */
export interface Shown { d: Skill; pts: number; n: number; trust: number; lvl: 'WC' | 'IBU'; place: number; exp: number; top: boolean }

/** Overall without rounding and without a ceiling. */
export const raw = (a: Skill & { g: G }) => { const l = lost(a); return l < 0 ? 91 - (l * 7) / 34 : l < 42 ? 91 - (l * 9) / 42 : l < 88 ? 82 - ((l - 42) * 8) / 46 : 74 - ((l - 88) * 12) / 72; };
const ord = (n: number) => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th');
const at = (T: number[], age: number) => T[Math.max(0, Math.min(T.length - 1, age - 18))];
export const AGE = {
  //      18   19   20   21   22   23   24    25    26    27   28    29    30   31   32   33   34   35+
  good:  [1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 0.95, 0.9, 0.85, 0.8, 0.75, 0.7, 0.65, 0.6, 0.55, 0.5, 0.5, 0.45],   // how much a season better than the rating counts
  poor:  [0, 0, 0, 0, 0, 0, 0.05, 0.1, 0.2, 0.35, 0.6, 0.75, 0.85, 1, 1, 1.05, 1.1, 1.1],                      // … and a worse one: nothing up to 23, little up to 27
  leap:  [0.03, 0.04, 0.06, 0.07, 0.07, 0.06, 0.05, 0.04, 0.03, 0.02, 0.01, 0],                             // chance of a breakthrough
  carry: [1, 1, 1, 1, 1, 1, 0.4, 0.4, 0.4, 0.4, 0.4, 0.4, 0.45, 1.3, 1.5, 1.7, 1.8, 1.8],             // share in what the whole field gains
  due:   [3, 3, 3, 3, 2.7, 2.4, 1.3, 1, 0.6, 0.4, -0.15, -0.35, -0.6, 0],                                             // what races, work and results bring on average: it has to be earned, or the whole field rises
  most:  [0, 0, 0, 0, 0, 0, 0.5, 0.5, 1, 1, 2, 2.5, 3, 5, 6, 7, 8],                                                // no summer costs more
  // one summer to the next, in points: with real biathletes (World Cup 2002–2026, ages 27 and older) the yearly change spreads by about 13–15 s a sprint; the young get off lightly here
  luck:  [0.25, 0.25, 0.25, 0.25, 0.25, 0.25, 0.4, 0.5, 0.8, 1.2, 1.4, 1.5, 1.7, 1.9, 2.1, 2.3, 2.4, 2.4],
};
const SPREAD = [0.55, 0.28, 0.17], PULL = 1.35, FREE = 23;
/** A step of so many points, on the course and at the range. */
export function push(a: Skill & { g: G }, pts: number, ski: number): Skill { const way = (a.g === 'M' ? 10 : 7.5) * REAL.perKm[a.g], sec = pts / 0.2, p = hitP(a, false), q = hitP(a, true); return { ski: (-sec * ski) / way, range: 0, prone: (sec * (1 - ski)) / 2 / (5 * REAL.loop[a.g] * Math.max(0.05, p * (1 - p))), stand: (sec * (1 - ski)) / 2 / (5 * REAL.loop[a.g] * Math.max(0.05, q * (1 - q))) }; }
const plus = <T extends Skill>(a: T, d: Skill, k = 1): T => ({ ...a, ski: a.ski + d.ski * k, range: a.range + d.range * k, prone: a.prone + d.prone * k, stand: a.stand + d.stand * k });

/** Every athlete's season so far against what the ratings promised, race by race against the same field. Relays do not count: nobody races them alone. */
export function shown(g: Game, x: G): Map<string, Shown> {
  const mid = new Map<string, Athlete>(), A = new Proxy(g.athletes, { get: (t, id: string) => { let m = mid.get(id); if (!m && t[id]) mid.set(id, (m = middle(t[id]))); return m; } }), S = new Map<string, Record<'W' | 'I', { n: number; ski: number; h: number[]; v: number[] }>>(), out = new Map<string, Shown>(), blank = () => ({ n: 0, ski: 0, h: [0, 0], v: [0, 0] });
  for (const r of g.done) { if (r.def.g !== x || DISC[r.def.d].rel || r.def.lvl === 'STAR') continue; const pos = DISC[r.def.d].pos, rows = r.rows.filter(z => z.ski > 0 && A[z.id]); if (rows.length < 8) continue; const L = r.def.lvl === 'IBU' ? 'I' : 'W';
    const m = rows.reduce((s, z) => s + z.ski, 0) / rows.length, e = rows.reduce((s, z) => s + A[z.id].ski, 0) / rows.length, bias = [0, 0], cnt = [0, 0], one = rows.map(z => { const a = A[z.id], o = [0, 0], v = [0, 0]; z.miss.forEach((q, i) => { const k = pos[i] === 'P' ? 0 : 1, p = hitP(a, !!k); o[k] += 5 - q - 5 * p; v[k] += 5 * p * (1 - p); }); for (const k of [0, 1]) { bias[k] += o[k]; cnt[k] += v[k]; } return { z, a, o, v }; });
    for (const { z, a, o, v } of one) { const t = S.get(z.id) ?? S.set(z.id, { W: blank(), I: blank() }).get(z.id)!, q = t[L]; q.n++; q.ski += z.ski / m - 1 - (a.ski - e) / (1 + e); for (const k of [0, 1]) { q.h[k] += o[k] - (cnt[k] ? (bias[k] / cnt[k]) * v[k] : 0); q.v[k] += v[k]; } } }
  const places = (lvl: 'WC' | 'IBU') => { const n = (id: string) => S.get(id)?.[lvl === 'WC' ? 'W' : 'I'].n ?? 0, T = totals(g, lvl, x).filter(t => n(t.id) >= 4), P = new Map(T.map((t, i) => [t.id, i + 1])), E = new Map([...T].sort((p, q) => lost(A[p.id]) - lost(A[q.id])).map((t, i) => [t.id, i + 1])); return { P, E }; }, W = places('WC'), I = places('IBU');
  const best = new Set<string>(totals(g, 'WC', x).slice(0, 3).filter(t => t.pts).map(t => t.id)); for (const d of ['SP', 'PU', 'IN', 'MS']) { const w = totals(g, 'WC', x, d)[0]; if (w?.pts) best.add(w.id); } for (const r of g.done) if ((r.def.lvl === 'WCH' || r.def.lvl === 'OG') && r.def.g === x && !DISC[r.def.d].rel) for (const z of r.rows.slice(0, 3)) best.add(z.id);
  for (const [id, t] of S) { const a = A[id], lvl = t.W.n >= 4 || t.W.n >= t.I.n ? 'WC' : 'IBU', q = lvl === 'WC' ? t.W : t.I; if (q.n < 3) continue; const top = best.has(id), sh = (k: number) => q.h[k] / (q.v[k] + 3);   // a few shots are no proof
    const d: Skill = { ski: q.ski / (q.n + 2), range: 0, prone: Math.max(-0.7, Math.min(0.7, sh(0))), stand: Math.max(-0.7, Math.min(0.7, sh(1))) }, pts = raw(plus(a, d)) - raw(a), c = Math.min(1, 6 / Math.max(6, Math.abs(pts)));
    if (c < 1) for (const k of K4) d[k] *= c; out.set(id, { d, pts: pts * c, n: q.n, trust: Math.min(1, q.n / 14) * (lvl === 'WC' ? 1 : 0.75), lvl, place: (lvl === 'WC' ? W : I).P.get(id) ?? 0, exp: (lvl === 'WC' ? W : I).E.get(id) ?? 0, top }); }
  return out;
}

/** The summer of everybody. Only changes ratings; what the field gains is settled afterwards (settle). */
export function summer(g: Game, rng: Rng) {
  const seen = { M: shown(g, 'M'), W: shown(g, 'W') }, prize = new Set((g.past.at(-1)?.awards ?? []).filter(a => (a.k === 'roty' || a.k === 'mip') && a.id).map(a => a.id!));
  for (const a of live(g)) {
    const age = ageOf(a, g.season), p0 = raw(a), was = { ski: a.ski, range: a.range, prone: a.prone, stand: a.stand }, free = age <= FREE, S = seen[a.g].get(a.id), w: Why = { s: g.season, o0: ovr(a), age, from: p0, to: 0, trend: 0, perf: 0, race: 0, work: 0, big: 0, luck: 0, field: 0, ...(a.gp ? { win: Math.round(a.gp * 10) / 10 } : {}), ...(S ? { place: S.place, exp: S.exp, lvl: S.lvl, top: S.top } : {}) };
    const add = (k: 'trend' | 'perf' | 'race' | 'work' | 'big' | 'luck', d: Skill, keep: number) => { const q = raw(a); for (const z of K4) { a[z] += d[z]; a.tal[z] += d[z] * keep; } w[k] += raw(a) - q; }, zero = (): Skill => ({ ski: 0, range: 0, prone: 0, stand: 0 }), good = (k: keyof Skill, v: number) => (k === 'ski' || k === 'range' ? -v : v);
    // 1. age: everybody by his own clock; up to 23 nobody gets worse, before 28 nobody only because he is a year older
    const o = offOf(a, age), n = offOf(a, age + 1), t = zero(), r = zero(), raced = Math.min(1, a.starts / 14); for (const k of K4) { const step = n[k] - o[k], dev = a[k] - a.tal[k] - o[k]; let v = step + (free ? 0 : -0.2 * dev); if (good(k, v) < 0) v *= age <= 30 ? 0 : 1; if (age <= 25) { a.tal[k] -= 0.15 * step; v *= 0.85; r[k] = step * 0.22 * raced; } t[k] = v; }
    // who still performs at 28 and later loses less, who no longer does loses more
    if (age >= 27 && S) { const m = S.pts * S.trust, f = m > 0.4 || S.top ? 1 - Math.min(0.45, 0.15 + 0.12 * Math.max(0, m)) : m < -0.4 ? 1 + Math.min(0.35, -0.12 * m) : 1; for (const k of K4) { const ch = t[k] * (f - 1); t[k] += ch; a.tal[k] += good(k, t[k]) < 0 ? ch : 0; } }
    add('trend', t, 0); add('trend', push(a, -at(AGE.due, age), 0.6), 1); if (age <= 25) add('race', r, 1);
    // 2. the season: result against expectation
    let owe = (a.pq ?? []).map(q => ({ ...q })); const now = zero();
    if (S && !(S.pts < 0 && (free || S.top))) { const up = S.pts > 0, pc = a.pc ?? 0, damp = Math.sign(pc) === Math.sign(S.pts) ? Math.max(0.25, 1 - Math.abs(pc) / 9) : 1, f = PULL * at(up ? AGE.good : AGE.poor, age) * S.trust * damp * (up ? Math.max(0.35, Math.min(1.1, steep(p0) / 0.85)) : 1);   // the best have the least room above them
      for (const k of K4) now[k] = S.d[k] * f; if (up) owe = []; }
    if (free) owe = []; const pay = zero(), poor = !!S && S.pts < 0; for (const k of K4) pay[k] = now[k] * (poor ? SPREAD[0] : 1) + (owe[0]?.[k] ?? 0); { const q = raw(a); add('perf', pay, 1); if (free && raw(a) < q) w.perf = 0; }
    a.pq = poor && !free && !S!.top ? [0, 1].map(i => { const z = zero(); for (const k of K4) z[k] = now[k] * SPREAD[i + 1] + (owe[i + 1]?.[k] ?? 0); return z; }) : owe.slice(1); if (!a.pq.length) delete a.pq;
    if (free && S && S.pts < -0.4 && w.perf < 0.15) w.free = true; a.pc = Math.round(((a.pc ?? 0) * 0.75 + w.perf) * 100) / 100;
    if (prize.has(a.id)) { w.prize = true; add('perf', push(a, 1, 0.6), 1); }
    // 3. how hard he trained: the young have grown by it in the winter already, from 28 on it slows the years down
    if (age >= 28 && a.tid) add('work', push(a, 0.5 * hardness(a), 0.6), 1);
    // 4. a breakthrough: more often after a good season, from 24 on never after a poor one
    const m = S ? S.pts * S.trust : 0, pB = (age >= 30 ? 0 : at(AGE.leap, age)) * (m > 0.6 ? 1.8 : m < -0.4 ? (age >= 24 ? 0 : 0.6) : 1) * (p0 >= 86 ? 0.5 : 1); if (rng.next() < pB) add('big', push(a, p0 >= 86 ? 1.8 + rng.next() : 2.8 + 2 * rng.next(), 0.25 + 0.6 * rng.next()), 1);
    // hidden talent comes out in leaps between 20 and 25: nobody saw it coming
    if (a.hid) { if (a.hid > 0 && age >= 19 && age <= 26) { const off = lost({ ...a.tal, g: a.g }) - (a.real ?? 1e9); if (off > 0) { const d = push({ ...a.tal, g: a.g }, off * 0.2, 0.62); for (const k of K4) a.tal[k] += d[k]; } const gap = zero(); for (const k of K4) gap[k] = a[k] - a.tal[k] - n[k]; const open = raw(plus(a, gap, -1)) - raw(a); if (open > 1.5 && rng.next() < (age < 21 ? 0.3 : 0.5) + (m > 0.6 ? 0.2 : 0)) { const f = Math.min(0.75, Math.max(0.4 + 0.3 * rng.next(), 3 / open)), d = zero(); for (const k of K4) d[k] = -gap[k] * f; add('big', d, 0); a.hid *= 1 - f; } } if (age >= 26) { delete a.hid; delete a.real; } }
    // 5. luck: a little for the young, and only half as much of the bad kind until 25; a body past its best is a lottery every summer
    const z = rng.normal(), l = push(a, at(AGE.luck, age) * (age <= 27 && z < 0 ? 0.5 : 1) * z, 0.5 + 0.2 * rng.normal()); l.range = 0.01 * rng.normal(); if (free) for (const k of K4) if (good(k, l[k]) < 0) l[k] = 0; add('luck', l, 0.6);
    a.dw = w; void was;
  }
}
/** How strong the elite is meant to be, by place in the field of women or men: the ratings of the real World Cup. Below 75 everybody may grow as he likes. */
const ELITE: [number, number][] = [[1, 98.3], [2, 97.2], [3, 96.4], [5, 94.6], [8, 91.8], [12, 89.8], [16, 86], [20, 84], [25, 82.1], [30, 81], [40, 79], [50, 77.5], [60, 75.5], [80, 73.8]];
const eliteAt = (n: number) => { let i = 0; while (i < ELITE.length - 2 && n > ELITE[i + 1][0]) i++; const [a, b] = [ELITE[i], ELITE[i + 1]]; return a[1] + ((b[1] - a[1]) * (n - a[0])) / (b[0] - a[0]); };
/** Keeps the number of the very good ones where it belongs: too many, and all of them give something back, too few, and those still growing are lifted a little. */
export function keepElite(w: Athlete[], season: number) {
  for (let t = 0; t < 3; t++) { const xs = w.map(a => ({ a, v: raw(a) })).sort((p, q) => q.v - p.v).slice(0, ELITE.at(-1)![0]); xs.forEach(({ a, v }, i) => { const e = v - eliteAt(i + 1), age = ageOf(a, season), by = e > 0.5 ? -(e - 0.5) * 0.7 : e < -1 && age <= 30 ? Math.min(1, (-e - 1) * 0.35) : 0; if (by) { const d = push(a, by, 0.6); for (const k of K4) { a[k] += d[k]; a.tal[k] += 0.7 * d[k]; } } }); }
}
/** The ratings are relative: whatever the best gain together is taken off again, from the older ones first and nobody up to 23 ends a summer worse than before. */
export function settle(g: Game, base: (x: G, w: Athlete[]) => void) {
  for (const x of ['M', 'W'] as const) base(x, live(g).filter(a => a.g === x));
  for (const a of live(g)) { const w = a.dw; if (!w || w.s !== g.season) continue;
    for (let i = 0; i < 3; i++) { const low = w.from - at(AGE.most, w.age) - raw(a); if (low <= 0.001) break; const d = push(a, low, 0.6); for (const k of K4) { a[k] += d[k]; a.tal[k] += d[k]; } }
    for (let i = 0; w.age <= FREE && ovr(a) < w.o0! && i < 6; i++) { const d = push(a, 0.25, 0.8); for (const k of K4) { a[k] += d[k]; a.tal[k] += d[k]; } }
    w.to = raw(a); w.o1 = ovr(a); if (w.age <= FREE) { w.trend = w.to - w.from - w.perf - w.race - w.work - w.big - w.luck; }   // of the young the field's gain is simply a part of growing up
    if (w.age <= FREE) { let low = -(w.trend + w.race); const by = ['perf', 'big', 'luck'] as const, sum = by.reduce((q, k) => q + Math.max(0, w[k]), 0); if (low > 0 && sum > 0) { const f = Math.min(1, low / sum); for (const k of by) if (w[k] > 0) { w.trend += f * w[k]; w[k] -= f * w[k]; } } }   // nobody gets worse by growing up: then the rest simply brought less
    w.field = w.to - w.from - w.trend - w.perf - w.race - w.work - w.big - w.luck; for (const k of ['from', 'to', 'trend', 'perf', 'race', 'work', 'big', 'luck', 'field'] as const) w[k] = Math.round(w[k] * 10) / 10; }
}
/** The change as it is shown. */
export const step = (w: Why) => (w.o1 ?? 0) - (w.o0 ?? 0);
export const carry = (a: Athlete, season: number) => at(AGE.carry, ageOf(a, season));
/** The change in words, the largest causes first. */
export function causes(w: Why): [string, number][] {
  const fits = w.place && w.exp && (Math.abs(w.perf) < 0.15 || (w.perf > 0 ? w.place <= w.exp : w.place >= w.exp)), s = w.prize ? 'Season and its award' : !w.place && !w.free ? 'Earlier seasons' : !fits ? (w.free || w.perf < 0 ? 'Races below the rating' : 'Races better than the rating') : `Season: ${ord(w.place!)} in the ${w.lvl === 'IBU' ? 'IBU' : 'World'} Cup, ${ord(w.exp!)} by rating`, out: [string, number][] = [...(w.age <= 25 ? [['Growing up and races', Math.round((w.trend + w.race + w.work) * 10) / 10]] : [[w.age <= 27 ? 'Growing up' : w.age <= 30 ? 'Best years' : 'Age', w.trend], [w.work > 0 ? 'Trained hard' : 'Trained lightly', w.work]]) as [string, number][], [w.free ? `${s}; costs nothing up to 23` : s, w.perf], ['Breakthrough', w.big], [w.age >= 27 && w.luck >= 1.5 ? 'The body recovered better than ever' : w.age >= 27 && w.luck <= -1.5 ? 'The body no longer recovered as before' : 'Luck', w.luck], [w.field > 0 ? 'Against a weaker field' : 'Against a stronger field', w.field]];
  return out.filter(([l, v]) => Math.abs(v) >= 0.15 || l.includes('costs nothing')).sort((p, q) => Math.abs(q[1]) - Math.abs(p[1]));
}
