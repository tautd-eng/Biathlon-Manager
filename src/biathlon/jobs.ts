// Changing teams: after the last race of a season the manager may take over any other team. What he has won stays his.
import type { Game } from './game';
import { squad, teamTable, tell } from './game';
import { FA_CAP, payroll } from './econ';
import { human } from './mates';
import { lost, ovr } from './model';
import { START, TEAMS } from './teams';

/** A team I ran before: until which season. */
export interface Job { tid: string; to: number }
/** The team I ran in that season. */
export const ledIn = (g: Game, s: number): string => g.jobs?.find(j => s <= j.to)?.tid ?? g.me;
/** Only when a season is over and the summer has not begun: a title is won by whoever ran the team all winter. */
export const mayMove = (g: Game) => g.phase === 'recap';
/** The strength of a team in seconds: its four best women and men. */
const force = (g: Game, tid: string) => (['W', 'M'] as const).reduce((s, x) => s + squad(g, tid, x).map(lost).sort((a, b) => a - b).slice(0, START).reduce((p, v) => p + v, 0), 0) / (2 * START);
export interface JobOffer { tid: string; place: number; star: string; ovr: number; room: number; picks: number; /** they ask for me */ keen: boolean; why: string; /** no way there this summer */ shut?: boolean }
/** Whoever has traded with a team since the last summer cannot take it over: nobody furnishes the next flat with the things of the old one. */
export const dealt = (g: Game, tid: string) => g.trades.some(t => t.w && t.y === g.season && t.w.includes(g.me) && t.w.includes(tid));
/** Every team that could be taken over; those that want a new manager first. */
export function jobs(g: Game): JobOffer[] {
  const T = teamTable(g).map(t => t.tid), F = TEAMS.map(t => [t.tid, force(g, t.tid)] as const).sort((a, b) => a[1] - b[1]).map(x => x[0]), me = T.indexOf(g.me), good = F.indexOf(g.me) - me;   // how far I have finished above the strength of my squad
  const xs = TEAMS.filter(t => !human(g, t.tid)).map(t => { const at = T.indexOf(t.tid), below = at - F.indexOf(t.tid), q = [...squad(g, t.tid, 'W'), ...squad(g, t.tid, 'M')].sort((a, b) => lost(a) - lost(b)), a = q[0]; return { tid: t.tid, place: at + 1, star: a?.id ?? '', ovr: a ? ovr(a) : 0, room: Math.max(0, FA_CAP - payroll(g, t.tid)), picks: g.picks.filter(p => p.owner === t.tid && p.s === g.season).length, keen: false, why: '', below, want: below * 1.4 + Math.min(6, at - me) * 0.5 + good * 0.4 }; });
  // a team that has finished far under its strength looks for somebody else; nobody asks for a manager who has done worse than they have, unless he has made more of his squad
  const keen = xs.filter(x => !dealt(g, x.tid) && x.place - 1 > me - Math.max(0, good) - 2 && x.want > 0).sort((a, b) => b.want - a.want).slice(0, 3); for (const x of keen) { x.keen = true; x.why = x.below >= 3 ? 'Finished far below the strength of the squad.' : x.place - 1 > me ? 'You finished ahead of them.' : 'They like what you make of a squad.'; }
  return xs.sort((a, b) => +b.keen - +a.keen || b.want * +b.keen - a.want * +a.keen || a.place - b.place).map(({ below: _b, want: _w, ...x }) => (dealt(g, x.tid) ? { ...x, shut: true, why: 'You have traded with them this season: no move there before next summer.' } : x));
}
/** From now on I run that team; the old one goes to the computer. */
export function move(g: Game, tid: string): boolean {
  if (!mayMove(g) || human(g, tid) || dealt(g, tid) || !TEAMS.some(t => t.tid === tid)) return false;
  (g.jobs ??= []).push({ tid: g.me, to: g.season }); g.me = tid; g.offers = []; g.log = []; delete g.order; delete g.sheets; delete g.block; delete g.board; for (const a of [...squad(g, tid, 'W'), ...squad(g, tid, 'M')]) { delete a.foc; delete a.ld; }
  tell(g, 'sign', `${TEAMS.find(t => t.tid === tid)!.name} have a new manager: you.`, { tid, big: true }); return true;
}
