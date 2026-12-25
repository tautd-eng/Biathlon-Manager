// What the next shot is worth: the place on leaving the range if it hits, and if it does not. Only from what can be seen at this moment.
import { penalty } from './race';
import { Live, Racer, Seg, shotTime, targets } from './timeline';
export interface Stake { q: Racer; s: Seg; /** shot number, or the spare's */ shot: number; spare: boolean; last: boolean; hit: number; miss: number; cost: number; fired: number }
const usual = new WeakMap<Live, number[]>(), SPARE = 8;
/** How long a clean shooting takes here. */
const usualOf = (L: Live) => { let u = usual.get(L); if (!u) usual.set(L, (u = [0, 1, 2, 3].map(st => { const v = L.racers.flatMap(q => q.segs.filter(s => s.k === 'range' && s.stage % (L.laps - 1) === st && targets(q, s, 1e9).n === 5).map(s => s.t1 - s.t0)).sort((a, b) => a - b); return v[v.length >> 1] ?? 50; }))); return u; };
/** What a missed target costs: a loop as it is skied on this leg, or the fixed time. */
const penOf = (L: Live, leg: number) => { for (const q of L.racers) for (const s of q.segs) if (s.k === 'loop' && s.leg === leg && s.n) return (s.t1 - s.t0) / s.n; return penalty(L.r.def.d, L.g === 'X' ? 'M' : L.g); };
const jOf = (L: Live, s: Seg) => L.checks.findIndex((c, j) => c.shoot != null && Math.floor(j / (L.checks.length / L.legs)) === s.leg && c.shoot === s.lap);
/** When somebody is back on the course, as it looks at time t: what has been missed is missed, the rest goes down. */
function away(L: Live, q: Racer, s: Seg, t: number, extra: number) {
  const rel = L.legs > 1, pen = penOf(L, s.leg), g = targets(q, s, t), usualT = usualOf(L)[s.stage % (L.laps - 1)];
  if (t >= s.t1) return s.t1 + s.n * pen; const open = g.st.filter(z => z === 'miss').length, up = g.st.filter(z => z === 'up').length, start = Math.max(s.t0, 0);
  const beat = g.fired > 1 ? (shotTime(s, g.fired - 1, g.n) - shotTime(s, 0, g.n)) / (g.fired - 1) : 3, out = t < s.t0 ? s.t0 + usualT : g.fired ? shotTime(s, g.fired - 1, g.n) + up * beat + usualT * 0.14 : Math.max(start + usualT, t + usualT * 0.64);
  if (!rel) return out + (open + extra) * pen; const sp = 3 - g.spares, need = open + extra, saved = Math.min(sp, need); return out + saved * SPARE + (need - saved) * pen;
}
/** For the one who is shooting; nothing while he skis in or packs up, or while there is nobody to compare him with. */
export function stakeOf(L: Live, q: Racer, t: number): Stake | null {
  const s = q.segs.find(z => z.k === 'range' && z.t0 <= t && z.t1 > t); if (!s) return null; const g = targets(q, s, t); if (g.over || t < s.t0 + (s.t1 - s.t0) * 0.2) return null;
  const j = jOf(L, s), rel = L.legs > 1, spare = rel && g.fired >= 5, a = away(L, q, s, t, 0), b = spare ? a + (g.spares >= 2 ? penOf(L, s.leg) : SPARE) : away(L, q, s, t, 1), base = L.interval ? (j ? q.cp[j - 1] - q.at[j - 1] : -q.start) : 0;
  let hit = 1, miss = 1, n = 0; for (const z of L.racers) { if (z === q) continue; let c: number; if (z.at[j] <= t) c = L.interval ? z.cp[j] : z.at[j]; else { if (L.interval) continue; const zs = z.segs.find(e => e.k === 'range' && e.leg === s.leg && e.lap === s.lap); if (!zs) continue; c = away(L, z, zs, t, 0); } n++; if (c < a + base) hit++; if (c < b + base) miss++; }
  if (n < (L.interval ? 5 : 1)) return null; return { q, s, shot: spare ? g.spares + 1 : g.fired + 1, spare, last: spare ? g.spares === 2 || g.st.filter(z => z === 'miss').length === 1 : g.fired === 4, hit, miss, cost: b - a, fired: g.fired };
}
/** The last shots of the race for those in front, worth being seen at full length. With spares every shot that may be the last one counts: nothing here tells whether it was. */
export interface Final { q: Racer; t0: number; t: number; text: string }
export const decisive = (L: Live, me: string): Final[] => {
  const st = L.laps - 2, rel = L.legs > 1, out: Final[] = []; for (const q of L.racers) { const s = q.segs.find(z => z.k === 'range' && z.leg === L.legs - 1 && z.lap === st); if (!s) continue;
    const n = targets(q, s, 1e9).n, j = jOf(L, s), before = L.racers.filter(z => z !== q && z.at[j - 1] <= q.at[j - 1]), pos = 1 + before.filter(z => z.cp[j - 1] < q.cp[j - 1]).length; if (!((pos <= (L.interval ? 2 : 3) && (!L.interval || before.length > 14)) || (q.x.tid === me && pos <= 10))) continue;
    for (let i = 4; i < n; i++) { const t = shotTime(s, i, n); out.push({ q, t, t0: t - 2.6, text: i > 4 ? `spare ${i - 4} of 3` : rel ? 'the fifth shot' : 'the last shot' }); } }
  return out.sort((a, b) => a.t - b.t);
};
