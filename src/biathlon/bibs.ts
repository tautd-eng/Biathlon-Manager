// The leaders' bibs, by the rules of the IBU: yellow for the leader of the World Cup, red for the leader of the discipline of the day, blue for the best under 23, silver for the best of 33 and older.
// At World Championships and Olympic Games nobody wears them; at World Championships whoever won this race the last time has a golden number.
import { G, ageOf } from './model';
import { DISC, type Disc } from './race';
import { type Game, type RaceDef, live, totals } from './game';
/** Letters: y yellow, r red, b blue, s silver, g gold; who leads more than one thing wears the colours side by side. In relays 1–4: red, green, yellow and blue by the order in the team. */
export type Bib = string;
export const BIB: Record<string, [string, string, string]> = { y: ['#ffd400', 'Yellow bib', 'leads the World Cup'], r: ['#d3162a', 'Red bib', 'leads this discipline'], b: ['#1747b8', 'Blue bib', 'leads the ranking under 23'], s: ['#b4bec9', 'Silver bib', 'leads the ranking of 33 and older'], g: ['#d0a11f', 'Golden number', 'won this race at the last World Championships'], 1: ['#d3162a', 'Red', 'first leg'], 2: ['#168a45', 'Green', 'second leg'], 3: ['#ffd400', 'Yellow', 'third leg'], 4: ['#1747b8', 'Blue', 'fourth leg'] };
export const bibText = (k: Bib) => [...k].map(z => `${BIB[z][1]}: ${BIB[z][2]}`).join('; ');
export const YOUNG = 23, OLD = 33;
/** World Cup points of one gender: everybody, under 23, or 33 and older. */
export const group = (g: Game, x: G, of: '' | 'u23' | 'o33') => totals(g, 'WC', x).filter(t => { const n = ageOf(g.athletes[t.id], g.season); return !of || (of === 'u23' ? n < YOUNG : n >= OLD); });
/** Who leads what right now; before the first points the winners of the last season. */
export function leaders(g: Game, x: G): { y?: string; r: Partial<Record<Disc, string>>; b?: string; s?: string } {
  const last = g.past.at(-1), old = last && last.s === g.season - 1 ? last.awards ?? [] : [], by = (k: string, d?: string) => old.find(a => a.k === k && a.id && g.athletes[a.id]?.g === x && !g.athletes[a.id]?.gone && (!d || a.d === d))?.id, T = totals(g, 'WC', x), r: Partial<Record<Disc, string>> = {};
  for (const d of ['SP', 'PU', 'IN', 'MS'] as Disc[]) { const w = totals(g, 'WC', x, d)[0]; const id = w?.pts ? w.id : by('small', d); if (id) r[d] = id; }
  const fits = (k: string, id?: string) => (id && (k === 'o33' || ageOf(g.athletes[id], g.season) < YOUNG) ? id : undefined), of = (k: 'u23' | 'o33') => group(g, x, k).find(t => t.pts)?.id ?? (T.length ? undefined : fits(k, by(k))); return { y: T[0]?.pts ? T[0].id : by('globe'), r, b: of('u23'), s: of('o33') };
}
/** Who wears what in this race; nobody in relays, at the Olympic Games and in the IBU Cup. */
export function bibsOf(g0: Game, def: RaceDef): Map<string, Bib> {
  const out = new Map<string, Bib>(); if (DISC[def.d].rel || (def.lvl !== 'WC' && def.lvl !== 'WCH')) return out;
  const i = g0.done.findIndex(r => r.def.n === def.n), g = i < 0 ? g0 : { ...g0, done: g0.done.slice(0, i) }, x = def.g as G;   // as it stood before the start
  if (def.lvl === 'WCH') { let best = 0, who = ''; for (const a of live(g)) if (a.g === x) for (const c of a.car) if (c.s > best && c.s < g.season && c.medals.includes(`Gold · Worlds ${DISC[def.d].name}`)) { best = c.s; who = a.id; } if (who) out.set(who, 'g'); return out; }
  const l = leaders(g, x), put = (id: string | undefined, k: string) => { if (id) out.set(id, (out.get(id) ?? '') + k); }; put(l.y, 'y'); put(l.r[def.d], 'r'); put(l.b, 'b'); if (l.s && !out.has(l.s)) put(l.s, 's'); return out;
}
