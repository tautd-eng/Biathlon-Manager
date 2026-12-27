// Several managers in one league. Everything that belongs to one manager only (offers to him, his relay order, his shortlist) stands in `g` for the one who looks at it, and in g.mates for the others.
import type { Game } from './game';
const PRIV = ['offers', 'order', 'log', 'sheets', 'block', 'board', 'auto', 'since', 'jobs'] as const;
export type Slice = Partial<Pick<Game, (typeof PRIV)[number]>>;
/** Is this team run by a person? */
export const human = (g: Game, tid: string | null | undefined): tid is string => !!tid && (tid === g.me || !!g.mates?.[tid]);
export const people = (g: Game): string[] => [g.me, ...Object.keys(g.mates ?? {})].sort();
/** Has this person left the team to the computer for the time being? */
export const resting = (g: Game, tid: string) => !!(tid === g.me ? g.auto : g.mates?.[tid]?.auto);
/** Run by a person who decides himself. */
export const hands = (g: Game, tid: string | null | undefined): boolean => human(g, tid) && !resting(g, tid);
/** Sits down on another chair: from now on `g` is seen by the manager of this team. */
export function seat(g: Game, tid: string) {
  if (tid === g.me) return; const G = g as any, old: any = {}, now: any = g.mates?.[tid] ?? {}; for (const k of PRIV) { if (G[k] !== undefined) old[k] = G[k]; delete G[k]; if (now[k] !== undefined) G[k] = now[k]; }
  G.offers ??= []; G.log ??= []; const m = { ...g.mates, [g.me]: old }; delete m[tid]; g.mates = m; g.me = tid;
}
/** Does something as seen by the manager of that team. */
export function as<T>(g: Game, tid: string, f: () => T): T { const me = g.me; if (tid === me) return f(); const had = !!g.mates?.[tid]; seat(g, tid); try { return f(); } finally { seat(g, me); if (!had) delete g.mates![tid]; } }
export const everybody = (g: Game, f: (tid: string) => void) => { for (const t of g.mates ? people(g) : [g.me]) as(g, t, () => f(t)); };
/** Offers of computer teams end with the event; those of another person stay until they are answered. */
export const clearOffers = (g: Game) => everybody(g, () => { g.offers = g.offers.filter(o => o.hu); });
export function addMate(g: Game, tid: string) { if (!human(g, tid)) g.mates = { ...g.mates, [tid]: { offers: [], log: [], since: g.season + (g.phase === 'season' || g.phase === 'fantasy' ? 0 : 1) } }; }
