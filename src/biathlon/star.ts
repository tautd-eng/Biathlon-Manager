// The World Team Challenge between Christmas and New Year, the all-star event of biathlon: ten mixed pairs voted in by the fans, a quick shoot-out, a mass start and a pursuit in a football stadium. No points, only honour.
import { Athlete, G, Rng, hitP, lost, ovr } from './model';
import { TEAMS } from './teams';
import { Done, Game, cal, hash, ill, live, name, squad, starters, tell, totals, withRng } from './game';
const GS: G[] = ['W', 'M'];
export interface Vote { a: Athlete; v: number }
/** What the fans think: results this winter first, then the name he has made for himself. */
export function votes(g: Game): Record<G, Vote[]> {
  const out = {} as Record<G, Vote[]>;
  for (const x of GS) { const T = new Map(totals(g, 'WC', x).map((t, i) => [t.id, { ...t, i }])); out[x] = live(g).filter(a => a.g === x && a.tid).map(a => { const t = T.get(a.id), was = a.car.reduce((s, c) => s + c.wins * 5 + c.pod * 2 + (c.rank === 1 ? 45 : 0) + c.medals.length * 6, 0), s = (t ? t.pts * 0.55 + t.wins * 45 + t.pod * 15 + Math.max(0, 40 - t.i) * 3 : 0) + Math.min(160, was) + Math.max(0, ovr(a) - 68) * 5; return { a, v: Math.round((s + 6) * (0.86 + 0.28 * hash(`fan${g.season}${a.id}`)) * 1130) }; }).sort((p, q) => q.v - p.v); }
  return out;
}
export interface Pair { tid: string; w: Athlete; m: Athlete; v: number }
/** The ten teams whose two favourites have the most votes together. For my team I may send others. */
export function invited(g: Game, V = votes(g)): Pair[] {
  const done = races(g)[0]; if (done) return [...done.rows].map(r => ({ tid: r.id, w: g.athletes[(r as any).legs[0]], m: g.athletes[(r as any).legs[1]], v: 0 }));
  const ps = TEAMS.map(t => { const f = (x: G) => V[x].find(z => z.a.tid === t.tid && !ill(g, z.a)), w = f('W'), m = f('M'); return w && m ? { tid: t.tid, w: w.a, m: m.a, v: w.v + m.v } : null; }).filter((p): p is Pair => !!p).sort((a, b) => b.v - a.v).slice(0, 10);
  const mine = ps.find(p => p.tid === g.me), o = g.order?.TMX?.map(id => g.athletes[id]); if (mine && o?.length === 4 && o.every(a => a?.tid === g.me && !ill(g, a))) { mine.w = o[0]; mine.m = o[1]; } return ps;
}
export const races = (g: Game): Done[] => g.done.filter(r => r.def.lvl === 'STAR');
export const starDate = (g: Game) => cal(g).find(d => d.lvl === 'STAR')?.date;
export const pairLegs = (g: Game) => invited(g).map(p => ({ tid: p.tid, legs: [p.w, p.m, p.w, p.m] }));
export const pool = (g: Game) => GS.flatMap(x => { const s = new Set(starters(g, g.me, x)); return squad(g, g.me, x).filter(a => s.has(a) || !ill(g, a)); });
// ------------------------------------------------------------------ the shoot-out: five shots standing, a miss costs three seconds
export interface Try { id: string; /** seconds of every shot */ at: number[]; hit: boolean[]; t: number }
export interface Shoot { s: number; q: Try[]; f: Try[] }
const go = (a: Athlete, rng: Rng): Try => { let t = 5.6 + 9 * a.range + 0.5 * rng.normal(); const at: number[] = [], hit: boolean[] = []; for (let i = 0; i < 5; i++) { if (i) t += Math.max(0.9, 1.75 * (1 + 1.6 * a.range) + 0.28 * rng.normal()); at.push(+t.toFixed(1)); hit.push(rng.chance(hitP(a, true, 0, -0.35))); } return { id: a.id, at, hit, t: +(at[4] + 3 * hit.filter(h => !h).length).toFixed(1) }; };
const sort = (xs: Try[]) => xs.sort((a, b) => a.t - b.t || b.hit.filter(Boolean).length - a.hit.filter(Boolean).length);
/** Held before the mass start; everybody invited takes part, the best four shoot again. */
export function shootOut(g: Game): Shoot {
  if (g.shoot?.s === g.season) return g.shoot; const ps = invited(g).flatMap(p => [p.w, p.m]);
  withRng(g, rng => { const q = sort(ps.map(a => go(a, rng))), f = sort(q.slice(0, 4).map(x => go(g.athletes[x.id], rng))); g.shoot = { s: g.season, q, f }; }); return g.shoot!;
}
export const canShoot = (g: Game) => g.phase === 'season' && g.shoot?.s !== g.season && g.star === g.season && !races(g).length && cal(g).slice(g.next).find(d => d.lvl !== 'IBU')?.lvl === 'STAR';
/** After the pursuit: the winners are named, everybody who was there keeps it on the record. */
export function honour(g: Game) { const r = races(g).at(-1)!, w = r.rows[0], [a, b] = ((w as any).legs as string[]).map(id => g.athletes[id]), sh = g.shoot?.s === g.season ? g.athletes[g.shoot.f[0].id] : undefined; for (const x of r.rows) for (const id of new Set((x as any).legs as string[])) (g.athletes[id].stars ??= []).push(g.season); (g.fest ??= []).push({ s: g.season, tid: w.id, ids: [a.id, b.id], shot: sh?.id }); tell(g, 'win', `${name(a)} and ${name(b)} win the World Team Challenge for ${TEAMS.find(t => t.tid === w.id)!.name}.`, { id: a.id, tid: w.id, big: w.id === g.me }); }
export { lost };
