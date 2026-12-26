// Which shots of a race are worth being seen at full length.
import { Live, Racer, shotTime, targets } from './timeline';
const jOf = (L: Live, s: { leg: number; lap: number }) => L.checks.findIndex((c, j) => c.shoot != null && Math.floor(j / (L.checks.length / L.legs)) === s.leg && c.shoot === s.lap);
/** The last shots of the race for those in front, worth being seen at full length. With spares every shot that may be the last one counts: nothing here tells whether it was. */
export interface Final { q: Racer; t0: number; t: number; text: string }
export const decisive = (L: Live, me: string): Final[] => {
  const st = L.laps - 2, rel = L.legs > 1, out: Final[] = []; for (const q of L.racers) { const s = q.segs.find(z => z.k === 'range' && z.leg === L.legs - 1 && z.lap === st); if (!s) continue;
    const n = targets(q, s, 1e9).n, j = jOf(L, s), before = L.racers.filter(z => z !== q && z.at[j - 1] <= q.at[j - 1]), pos = 1 + before.filter(z => z.cp[j - 1] < q.cp[j - 1]).length; if (!((pos <= (L.interval ? 2 : 3) && (!L.interval || before.length > 14)) || (q.x.tid === me && pos <= 10))) continue;
    for (let i = 4; i < n; i++) { const t = shotTime(s, i, n); out.push({ q, t, t0: t - 2.6, text: i > 4 ? `spare ${i - 4} of 3` : rel ? 'the fifth shot' : 'the last shot' }); } }
  return out.sort((a, b) => a.t - b.t);
};
