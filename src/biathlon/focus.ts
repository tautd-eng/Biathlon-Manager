// Single starts (sprint, individual): who is worth a picture right now. Nothing here looks further than the clock of the broadcast.
import { lost } from './model';
import type { Game } from './game';
import { type Live, type Racer, passed, table } from './timeline';
/** 1: a favourite who is still in it, or somebody on the pace of the first ten. 2: the first starters, as long as the favourites are not out yet. 3: everybody else. */
export type Tier = 1 | 2 | 3;
export interface Focus { fav: Set<Racer>; tier: (q: Racer, T: number) => Tier; /** still in the race for a good place */ alive: (q: Racer, T: number) => boolean; /** the favourites are on the course */ on: (T: number) => boolean; /** his place among those who are home, at the moment he gets there */ homeAt: (q: Racer) => { pos: number; n: number } }
export function focusOf(L: Live, g: Game): Focus {
  const loop = L.r.def.d === 'IN' ? 60 : L.r.def.d === 'SI' ? 45 : L.g === 'M' ? 23 : 25, order = [...L.racers].sort((a, b) => a.start - b.start);
  const fav = new Set([...L.racers].sort((a, b) => lost(g.athletes[a.who[0]]) - lost(g.athletes[b.who[0]])).slice(0, 20)), first = new Set(order.slice(0, 10)), favs = order.filter(q => fav.has(q));
  const shootFrom = favs[2]?.segs.find(s => s.k === 'range')?.t0 ?? 0;   // the third favourite reaches the range: from here on the race is theirs
  let at = NaN; const memo = new Map<number, Racer[]>(), tb = (j: number, T: number) => { if (T !== at) { at = T; memo.clear(); } return memo.get(j) ?? memo.set(j, table(L, j, T)).get(j)!; };
  const pending = (q: Racer, T: number) => { const s = q.segs.find(z => z.k === 'range' && T >= z.t1 - 1 && !q.at.some((t, j) => L.checks[j].shoot === z.lap && t <= T)); return s ? s.n * loop : 0; };   // missed, but not yet in any table
  const alive = (q: Racer, T: number) => {
    const n = passed(q, T); if (!n) return pending(q, T) < 2 * loop; if (n >= L.checks.length) return tb(n - 1, T).indexOf(q) < 20; const all = tb(n - 1, T), left = L.checks.slice(n).filter(c => c.shoot != null).length, line = all.length >= 10 ? all[9].cp[n - 1] : all[0].cp[n - 1] + 40;
    return q.cp[n - 1] + pending(q, T) - line <= 16 + left * loop * 0.9; };
  const pace = (q: Racer, T: number) => { const n = passed(q, T); if (!n) return false; const all = tb(n - 1, T), i = all.indexOf(q); if (i >= 10 || pending(q, T) > 0 && all[9] && q.cp[n - 1] + pending(q, T) > all[9].cp[n - 1] + 5) return false; let come = 0; for (const f of fav) if (f.at[n - 1] > T) come++; return i + 1 + 0.5 * come <= 14; };
  const home = new Map<Racer, { pos: number; n: number }>(), homeAt = (q: Racer) => { let h = home.get(q); if (!h) { const b = L.racers.filter(z => z !== q && z.end <= q.end); h = { n: b.length, pos: 1 + b.filter(z => z.cp.at(-1)! < q.cp.at(-1)!).length }; home.set(q, h); } return h; };
  return { fav, alive, on: T => T >= shootFrom, homeAt, tier: (q, T) => (fav.has(q) ? alive(q, T) : pace(q, T)) ? 1 : T < shootFrom && first.has(q) ? 2 : 3 };
}
