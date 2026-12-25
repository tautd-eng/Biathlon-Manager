// Where an athlete loses his seconds over a season: every single race against the average of the day's first ten, told as if it had been a sprint.
import { DISC, penalty } from './race';
import type { Done, Game } from './game';
export interface Loss { n: number; lvl: 'WC' | 'IBU'; ski: number; range: number; prone: number; stand: number; /** all of it in the last four races against the ones before, once there are enough */ trend?: number }
type Four = [ski: number, range: number, prone: number, stand: number];
const KM = { M: 10, W: 7.5 }, memo = new WeakMap<Done, Map<string, Four>>();
/** Seconds of everybody in one race, brought to the length of a sprint: one prone and one standing shooting. */
function sprintOf(r: Done) {
  let m = memo.get(r); if (m) return m; m = new Map(); const D = DISC[r.def.d], x = r.def.g === 'W' ? 'W' : 'M', loop = penalty('SP', x), np = [...D.pos].filter(p => p === 'P').length, ns = D.pos.length - np;
  for (const z of r.rows) { if (!(z.ski > 0)) continue; let p = 0, s = 0; z.miss.forEach((v, i) => { if (D.pos[i] === 'P') p += v; else s += v; }); m.set(z.id, [(z.ski / D.km[x]) * KM[x], (z.range / D.pos.length) * 2, (p / np) * loop, (s / ns) * loop]); }
  memo.set(r, m); return m;
}
export function lossOf(g: Game, id: string): Loss | null {
  const one = (ibu: boolean) => g.done.filter(r => (r.def.lvl === 'IBU') === ibu && r.def.lvl !== 'STAR' && !DISC[r.def.d].rel && r.def.g !== 'X' && r.rows.some(z => z.id === id && z.ski > 0)), wc = one(false), ib = one(true), rs = wc.length >= ib.length ? wc : ib; if (!rs.length) return null;
  const v = rs.map(r => { const m = sprintOf(r), me = m.get(id)!, top = r.rows.slice(0, 10).map(z => m.get(z.id)).filter((z): z is Four => !!z); return me.map((q, i) => q - top.reduce((a, z) => a + z[i], 0) / top.length); }), mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length, sum = v.map(z => z.reduce((a, b) => a + b, 0));
  return { n: rs.length, lvl: rs === wc ? 'WC' : 'IBU', ski: mean(v.map(z => z[0])), range: mean(v.map(z => z[1])), prone: mean(v.map(z => z[2])), stand: mean(v.map(z => z[3])), trend: rs.length >= 7 ? mean(sum.slice(-4)) - mean(sum.slice(0, -4)) : undefined };
}
