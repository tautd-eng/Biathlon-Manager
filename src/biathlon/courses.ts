// Real courses: shape and height profile traced from the organisers' maps of the 3.0–3.4 km loops (prep/courses/trace.py).
// Shorter and longer laps use the same loop, shortened or stretched. Venues without a map keep an invented course.
import raw from '../../data/courses.json';
import { calendar } from './calendar';
export interface Real { len: number; x: number[]; z: number[]; h: number[]; /** named places: [name, part of the lap] */ spots?: [string, number][] }
const DATA = raw as unknown as Record<string, Real>;
export const realOf = (place: string): Real | undefined => DATA[place];
export const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13; h = Math.imul(h, 3266489917); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const sm = (x: number) => { const v = Math.max(0, Math.min(1, x)); return v * v * (3 - 2 * v); };
/** The stadium: nothing but the range straight goes through it. */
/** The last metres before the stadium run dead straight, the finish straight beside them: every stadium has that. */
export const runIn = (M: number) => (M < 1300 ? 60 : M < 1800 ? 110 : 160);
const BOX = { x0: -78, x1: 92, z0: -84, z1: 46 };
export interface Track { /** every two metres */ X: Float32Array; Z: Float32Array; H: Float32Array; /** the same place on the traced map, as a part of its lap */ U: Float32Array; N: number; /** where one way goes over another: samples of the upper and of the lower one, sine of the angle between them */ over: Bridge[] }
export interface Bridge { hi: number; lo: number; sin: number; x: number; z: number }
/** What stands in the stadium: the grandstand with its roof, the butts behind the targets. Nobody skis through it. */
export const SOLID = [[-64, 8, 23.5, 38], [-72, 88, -72, -56]];
const cache = new Map<string, Track>();
/** The lap of a venue with a map, fitted to a lap length: starts at the range exit (45, 0), ends at its entry (−45, 0). */
export function trackOf(place: string, M: number): Track | null {
  const R = DATA[place]; if (!R) return null; const key = place + Math.round(M), had = cache.get(key); if (had) return had;
  const K = R.x.length, RUN = runIn(M), W0 = -45 - RUN - 34, inside = (x: number, z: number, m = 0) => (x > BOX.x0 - m && x < BOX.x1 + m && z > BOX.z0 - m && z < BOX.z1 + m) || (x > W0 - m && x <= BOX.x0 && z > -20 - m && z < 32 + m); let tail = RUN, s = M / R.len, best: { P: number[][]; L: number } | null = null;
  for (let round = 0; round < 5; round++) {
    // the real line outside the stadium, joined to the straight past the range
    const pts = R.x.map((x, i) => [x * s, R.z[i] * s]); let a = 1, b = K - 1; while (a < K / 3 && inside(pts[a][0], pts[a][1], 6)) a++; while (b > (2 * K) / 3 && inside(pts[b][0], pts[b][1], 6)) b--;
    const u0 = a / K, u1 = b / K, line: number[][] = [[45, 0, 0], [66, 0, 0.004], [88, 0, 0.008]]; for (let i = a; i <= b; i++) line.push([...pts[i], i / K]); // a wide bend into the straight, from the side they come from
    const pb = line.at(-1)!, sg = pb[0] < -78 && pb[1] < 0 ? -1 : 1, RB = 21, cx = -45 - RUN, dx0 = pb[0] - cx, dz0 = pb[1] * sg - RB, D0 = Math.max(RB * 1.01, Math.hypot(dx0, dz0)), th = Math.atan2(dz0, dx0) + Math.acos(RB / D0); let sw = (-Math.PI / 2 - th) % (2 * Math.PI); if (sw < 0) sw += 2 * Math.PI; if (sw > 5.2) sw = 0; tail = RUN + sw * RB; for (let i = 0, k = Math.max(1, Math.round((sw * RB) / 6)); i < k && sw > 0; i++) { const t = th + (sw * i) / k; line.push([cx + RB * Math.cos(t), sg * (RB + RB * Math.sin(t)), 0.98 + (0.005 * i) / k]); }
    line.push([-45 - RUN, 0, 0.985], [-45 - RUN * 0.7, 0, 0.99], [-74, 0, 0.994], [-58, 0, 0.997], [-45, 0, 1]); void u0; void u1;
    const res = (P: number[][], step: number) => { const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const n = Math.max(20, Math.round(L.at(-1)! / step)), o: number[][] = []; let j = 0; for (let i = 0; i <= n; i++) { const d = (L.at(-1)! * i) / n; while (j < L.length - 2 && L[j + 1] < d) j++; const f = (d - L[j]) / (L[j + 1] - L[j] || 1); o.push([0, 1, 2].map(k => P[j][k] + (P[j + 1][k] - P[j][k]) * f)); } return { o, L: L.at(-1)! }; };
    let P = res(line, 8).o; const home = P.map(p => [...p]);
    for (let it = 0; it < 60; it++) { const n = P.length, F = P.map(() => [0, 0]), cross: number[] = [];
      const seg = (p: number[], q: number[], r: number[], t: number[]) => { const o = (a2: number[], b2: number[], c2: number[]) => (b2[0] - a2[0]) * (c2[1] - a2[1]) - (b2[1] - a2[1]) * (c2[0] - a2[0]); return o(p, q, r) * o(p, q, t) < 0 && o(r, t, p) * o(r, t, q) < 0; };
      for (let i = 0; i < n - 1; i++) for (let j = i + 6; j < n - 1; j++) { const dx = P[i][0] - P[j][0], dz = P[i][1] - P[j][1]; if (dx * dx + dz * dz < 256 && seg(P[i], P[i + 1], P[j], P[j + 1])) cross.push(i, j); }
      const nx = new Uint8Array(n); for (const c of cross) for (let k = Math.max(0, c - 4); k <= Math.min(n - 1, c + 4); k++) nx[k] = 1;
      { const kp = n - 1 - Math.floor(tail / 8); for (let i = 5; i < kp - 1; i++) { const a = P[i], b = P[i + 1]; if (Math.min(a[1], b[1]) < 6 && Math.max(a[1], b[1]) > 6 && a[0] < -46 && a[0] > W0) for (let k = Math.max(5, i - 5); k <= Math.min(kp - 1, i + 6); k++) F[k][0] -= 9 * (1 - Math.abs(k - i - 0.5) / 8); } }
      for (let i = 0; i < n; i++) for (let j = i + 6; j < n; j++) { const dx = P[i][0] - P[j][0]; if (dx > 18 || dx < -18) continue; const dz = P[i][1] - P[j][1], d2 = dx * dx + dz * dz; if (d2 > 324 || (nx[i] && nx[j])) continue; const d = Math.sqrt(d2) || 0.1, f = ((18 - d) / d) * 0.24; F[i][0] += dx * f; F[i][1] += dz * f; F[j][0] -= dx * f; F[j][1] -= dz * f; }
      for (let i = 0; i < n; i++) { const [x, z] = P[i]; F[i][0] += (home[i][0] - x) * 0.012; F[i][1] += (home[i][1] - z) * 0.012; if (i > 5 && i < n - 5 && inside(x, z)) { if (i > n - 4 - tail / 8) continue; const out = (x > BOX.x0 ? [[BOX.x0 - x, 0], [BOX.x1 - x, 0], [0, BOX.z0 - z], [0, BOX.z1 - z]] : [[W0 - x, 0], [0, (z < 6 ? -20 : 32) - z]]).sort((p, q) => Math.abs(p[0] + p[1]) - Math.abs(q[0] + q[1]))[0]; F[i][0] += out[0] * 0.4; F[i][1] += out[1] * 0.4; } }
      const keep = n - 1 - Math.floor(tail / 8); for (let i = 4; i < keep; i++) { const m = Math.hypot(F[i][0], F[i][1]), k = m > 5 ? 5 / m : 1; P[i][0] += F[i][0] * k; P[i][1] += F[i][1] * k; }
      for (let q = 0; q < 2; q++) { const O = P.map(p => [p[0], p[1]]); for (let i = 3; i < keep; i++) for (const k of [0, 1]) P[i][k] = O[i][k] * 0.6 + (O[i - 1][k] + O[i + 1][k]) * 0.2; }
      for (let i = 4; i < keep; i++) for (const [a, b, c, d] of SOLID) { const [x, z] = P[i], g = 8; if (x < a - g || x > b + g || z < c - g || z > d + g) continue; const o = [[a - g - x, 0], [b + g - x, 0], [0, d < 0 ? c - g - z : 1e3], [0, d < 0 ? 1e3 : d + g - z]].sort((p, q) => Math.abs(p[0] + p[1]) - Math.abs(q[0] + q[1]))[0], k = it > 45 ? 1 : 0.5; P[i][0] += o[0] * k; P[i][1] += o[1] * k; } }
    const { L } = res(P, 8); best = { P, L }; if (Math.abs(L - M) < M * 0.006) break; s *= 1 + ((M - L) / L) * 0.95;
  }
  const { P } = best!, N = Math.round(M / 2), X = new Float32Array(N + 1), Z = new Float32Array(N + 1), U = new Float32Array(N + 1), H = new Float32Array(N + 1), L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  // a smooth curve through the points, evenly spaced
  const cr = (i: number, f: number, k: number) => { const g = (j: number) => P[Math.max(0, Math.min(P.length - 1, j))][k], a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2); return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a))); }; for (let i = 0, j = 0; i <= N; i++) { const d = (L.at(-1)! * i) / N; while (j < L.length - 2 && L[j + 1] < d) j++; const f = (d - L[j]) / (L[j + 1] - L[j] || 1); X[i] = cr(j, f, 0); Z[i] = cr(j, f, 1); U[i] = P[j][2] + (P[Math.min(P.length - 1, j + 1)][2] - P[j][2]) * f; }
  // heights from the profile, level at the range
  const sc = M / R.len, e = R.h[K - 1] - R.h[0], hh = (u: number) => { const p = Math.max(0, Math.min(0.99999, u)) * K, i = Math.floor(p), f = p - i, a = R.h[i], b = i + 1 < K ? R.h[i + 1] : R.h[K - 1]; return (a + (b - a) * f - R.h[0] - e * sm((u - 0.8) / 0.2)) * sc; };
  for (let i = 0; i <= N; i++) { const m = i * 2, lev = sm((m - 42) / Math.min(110, 0.07 * M)) * sm((M - m - RUN * 0.8) / Math.min(120, 0.07 * M)); H[i] = hh(U[i]) * lev; }
  const blur = (n: number) => { for (let q = 0; q < n; q++) { const O = Float32Array.from(H); for (let i = 3; i < N - 3; i++) H[i] = (O[i - 3] + O[i - 2] + O[i - 1] + O[i] + O[i + 1] + O[i + 2] + O[i + 3]) / 7; } }; blur(5);
  // where two ways cross they meet at one height, side by side they cannot lie far above each other; both are led there gently
  const lift = (at: number, d: number, w: number) => { for (let k = Math.max(0, at - w); k <= Math.min(N, at + w); k++) { const c = Math.cos(((k - at) / w) * 1.5708); H[k] += d * c * c; } };
  const over: Bridge[] = [], near: [number, number, number][] = [];
  // where the ways really cross, one goes over the other: the one that lies higher there anyway, unless it has no room to climb
  { const ab = (i: number) => Math.min(i, N - (RUN + 40) / 2 - i), room = (i: number) => sm((Math.min(i - 22, N - RUN / 2 - 30 - i)) / 38); void ab;
    for (let i = 0; i < N; i++) for (let j = i + 20; j < N; j++) { const ax = X[i], az = Z[i], cx2 = X[j], cz2 = Z[j]; if (Math.abs(ax - cx2) > 4.5 || Math.abs(az - cz2) > 4.5) continue; const ux = X[i + 1] - ax, uz = Z[i + 1] - az, vx = X[j + 1] - cx2, vz = Z[j + 1] - cz2, D = ux * vz - uz * vx; if (Math.abs(D) < 1e-6) continue; const s1 = ((cx2 - ax) * vz - (cz2 - az) * vx) / D, s2 = ((cx2 - ax) * uz - (cz2 - az) * ux) / D; if (s1 < 0 || s1 >= 1 || s2 < 0 || s2 >= 1) continue; const sin = Math.abs(D) / Math.hypot(ux, uz) / Math.hypot(vx, vz), ri = room(i), rj = room(j); if (sin < 0.42 || Math.max(ri, rj) < 0.98 || Math.min(i, j) < 46) continue; const up = Math.abs(ri - rj) > 0.3 ? ri > rj : H[i] >= H[j]; over.push({ hi: up ? i : j, lo: up ? j : i, sin, x: ax + ux * s1, z: az + uz * s1 }); }
    // a way cannot be over one and under another within a few metres
    for (let a = over.length - 1; a > 0; a--) for (let b = 0; b < a; b++) if ([over[a].hi, over[a].lo].some(p => [over[b].hi, over[b].lo].some(q => Math.abs(p - q) < 26))) { over.splice(a, 1); break; } }
  const spare = (i: number, j: number) => over.some(o => (Math.abs(o.hi - i) < 40 && Math.abs(o.lo - j) < 40) || (Math.abs(o.hi - j) < 40 && Math.abs(o.lo - i) < 40));
  const DECK = 5.3, part = (o: Bridge) => { const f = (i: number) => sm((Math.min(i - 22, N - RUN / 2 - 30 - i)) / 38); const a = f(o.hi), b = f(o.lo); return a / (a + b); }; for (let i = 0; i <= N; i += 4) for (let j = i + 24; j <= N; j += 4) { const dx = X[i] - X[j]; if (dx > 32 || dx < -32) continue; const d = Math.hypot(dx, Z[i] - Z[j]); if (d < 32) near.push([i, j, d]); }
  const cross: [number, number][] = []; for (const [i, j, d] of near) if (d < 7 && !spare(i, j) && !cross.some(c => Math.abs(c[0] - i) < 30 && Math.abs(c[1] - j) < 30)) cross.push([i, j]);
  for (let it = 0; it < 10; it++) { for (const [i, j] of cross) { const dh = H[i] - H[j]; lift(i, -dh / 2, 48); lift(j, dh / 2, 48); } for (const o of over) { const c = DECK + 0.35 - (H[o.hi] - H[o.lo]); if (c > 0 || c < -0.8) { const w = Math.min(46, (0.028 * M) / 2), q = part(o); lift(o.hi, c * q, Math.round(w)); lift(o.lo, -c * (1 - q), Math.round(w)); } } for (const [i, j, d] of near) { if (spare(i, j)) continue; const lim = 0.34 * Math.max(0, d - 6), dh = H[i] - H[j]; if (Math.abs(dh) <= lim) continue; const c = (dh - Math.sign(dh) * lim) * 0.12; lift(i, -c, 14); lift(j, c, 14); } blur(1); }
  for (let it = 0; it < 60; it++) for (let i = 1; i <= N; i++) { const d = H[i] - H[i - 1], x = Math.abs(d) - 0.4; if (x > 0) { const c = (Math.sign(d) * x) / 2; H[i] -= c; H[i - 1] += c; } }
  blur(2);
  for (let i = 0; i <= N; i++) { const m = i * 2; H[i] *= sm((m - 40) / 30) * sm((M - m - RUN * 0.75) / 40); }
  // who still has no room to pass stays on one level with the other
  for (let k = over.length - 1; k >= 0; k--) { const o = over[k], dh = H[o.hi] - H[o.lo]; if (dh >= DECK - 0.5) continue; over.splice(k, 1); for (let it = 0; it < 4; it++) { const e = H[o.hi] - H[o.lo], q = part(o); lift(o.hi, -e * q, 30); lift(o.lo, e * (1 - q), 30); } }
  for (let it = 0; it < 40; it++) for (let i = 1; i <= N; i++) { const d = H[i] - H[i - 1], x = Math.abs(d) - 0.44; if (x > 0) { const c = (Math.sign(d) * x) / 2; H[i] -= c; H[i - 1] += c; } }
  blur(1); { const h0 = H[0]; for (let i = 0; i < 24; i++) H[i] -= h0 * (1 - i / 24); H[N] = 0; }
  const t = { X, Z, H, U, N, over }; cache.set(key, t); return t;
}
/** The named places of a venue, as parts of a lap of this length. */
export function spotsOf(place: string, M: number): [string, number][] { const s = DATA[place]?.spots, t = s && trackOf(place, M); return !s || !t ? [] : s.map(([n, u]) => { let i = 0; while (i < t.N && t.U[i] < u) i++; return [n, i / t.N]; }); }
export interface Info { real: boolean; len: number; /** height difference, total and biggest climb of the traced lap */ hd: number; tc: number; mc: number; /** the hardest hundred metres */ steep: number; turns: number; low: number; high: number }
const infos = new Map<string, Info>();
/** What the organisers' map says; for venues without one, numbers of an average World Cup lap. */
export function infoOf(place: string): Info {
  const had = infos.get(place); if (had) return had; const R = DATA[place]; let o: Info;
  if (place === 'Schalke') o = { real: false, len: 1400, hd: 6, tc: 14, mc: 6, steep: 0.07, turns: 1.05, low: 0, high: 0 };   // round a football stadium: flat, many corners
  else if (!R) o = { real: false, len: 3300, hd: 36 + 12 * hash(place + 'a'), tc: 100, mc: 24, steep: 0.12, turns: 0.5 + 0.5 * hash(place + 'c'), low: 0, high: 0 };
  else { const h = R.h, K = h.length, d = R.len / K; let tc = 0, mc = 0, run = 0, steep = 0, turns = 0; for (let i = 1; i < K; i++) { const q = h[i] - h[i - 1]; if (q > 0) { tc += q; run += q; mc = Math.max(mc, run); } else if (q < -1) run = 0; if (i >= 4) steep = Math.max(steep, (h[i] - h[i - 4]) / (4 * d)); if (i < K - 1) { const a = Math.atan2(R.z[i] - R.z[i - 1], R.x[i] - R.x[i - 1]), b = Math.atan2(R.z[i + 1] - R.z[i], R.x[i + 1] - R.x[i]); let t = Math.abs(b - a); if (t > Math.PI) t = 2 * Math.PI - t; if (h[i + 1] < h[i - 1]) turns += t; } } o = { real: true, len: R.len, hd: Math.max(...h) - Math.min(...h), tc, mc, steep, turns: turns / (R.len / 1000) / 6, low: Math.min(...h), high: Math.max(...h) }; }
  infos.set(place, o); return o;
}
/** How much more than usual a course asks of climbers (first) and of those who are quick downhill and in the corners (second); about −1.5…1.5. */
/** The same against the average course of the calendar: what a climber gains here he gives back elsewhere, so that the overall rating holds over a season. */
export const beside = (place: string, season: number): [number, number] => { const [c, d] = demands(place), [c0, d0] = usual(season); return [c - c0, d - d0]; };
const USUAL = new Map<number, [number, number]>();
/** The average course of a World Cup winter: only against it can a course be hilly or flat, so that no skill is a burden over a whole season. */
function usual(season: number): [number, number] { let v = USUAL.get(season); if (!v) { const xs = calendar(season).filter(d => d.lvl === 'WC').map(d => demands(d.place)); USUAL.set(season, (v = [0, 1].map(k => xs.reduce((s, x) => s + x[k], 0) / xs.length) as [number, number])); } return v; }
export function demands(place: string): [number, number] { const i = infoOf(place), c = (x: number) => Math.max(-1.6, Math.min(1.6, x)); return [c(((i.tc / i.len) * 1000 - 29) / 6 * 0.6 + (i.steep - 0.12) / 0.03 * 0.5 + (i.mc - 26) / 10 * 0.3), c((i.turns - 0.75) / 0.3)]; }

/** Where they race in the evening, under floodlights. */
export const EVENING = new Set(['Kontiolahti', 'Östersund', 'Nové Město', 'Oslo Holmenkollen', 'Otepää']);
