// The front offices, as in the NBA game: every team has a plan, a core it builds around and young athletes it waits for. The plan decides whom it trades, keeps and signs.
import { type Athlete, ageOf, ovr } from './model';
import { type Game, name, potential, squad, teamTable, tell } from './game';
import { FA_CAP, HARD, Y, payroll, picksOf } from './econ';
import { powerList } from './league';
import { SQUAD, TEAMS } from './teams';
export type Way = 'allin' | 'push' | 'retool' | 'rising' | 'tank' | 'capclear';
export interface Plan { way: Way; core: string[]; rising: string[]; why: string; /** the payroll when it was made */ pay?: number }
export const WAYS: Record<Way, [string, string]> = {
  allin: ['All in', 'They hunt for the title now and give picks and talents for it.'],
  push: ['One piece away', 'A good team that looks for one more athlete to catch the best.'],
  retool: ['Stuck in the middle', 'Too good to start again and not good enough to win: they try side moves.'],
  rising: ['Building on the young', 'They protect their young athletes and add to them without selling the future.'],
  tank: ['Starting again', 'Veterans are for sale, picks and talents are wanted.'],
  capclear: ['Clearing salaries', 'Too close to the hard cap: they look to shed contracts.'] };
/** How much tomorrow counts, what a salary hurts, how far they go over the cap for others and for their own, how much they look at the next years when they sign somebody. */
export const STYLE: Record<Way, { wait: number; money: number; fa: number; own: number; core: number; next: number }> = {
  allin: { wait: 0.68, money: 0.336, fa: 1.1, own: 1.15, core: 1.35, next: 0.05 },
  push: { wait: 0.76, money: 0.360, fa: 1.02, own: 1.05, core: 1.2, next: 0.15 },
  retool: { wait: 0.82, money: 0.360, fa: 1, own: 1, core: 1.15, next: 0.3 },
  rising: { wait: 0.92, money: 0.360, fa: 0.9, own: 1, core: 1.15, next: 0.6 },
  tank: { wait: 0.96, money: 0.400, fa: 0.8, own: 0.85, core: 1.05, next: 0.75 },
  capclear: { wait: 0.8, money: 0.560, fa: 0.9, own: 1, core: 1.2, next: 0.3 } };
/** Its best athletes who will stay good, and the young who could become that. */
function people(g: Game, tid: string) {
  const y = Y(g), q = squad(g, tid).sort((a, b) => ovr(b) - ovr(a)), out = (a: Athlete) => !!g.req?.[a.id];
  const core = q.filter((a, i) => { const o = ovr(a), age = ageOf(a, y); return !out(a) && ((o >= 86 && age <= 33) || (o >= 81 && i < 4 && age <= 31) || (o >= 79 && i < 4 && age <= 25)); }).slice(0, 5);
  const rising = q.filter(a => !core.includes(a) && !out(a) && ageOf(a, y) <= 24 && (potential(a, y) >= 84 || (!!a.drafted && a.drafted.tid === tid && a.drafted.pick <= TEAMS.length / 2 && y - a.drafted.s <= 4))).sort((a, b) => potential(b, y) - potential(a, y)).slice(0, 4);
  return { core, rising };
}
/** Every front office takes stock. `loud`: changes of course are news. */
export function takeStock(g: Game, loud = true) {
  if (g.phase === 'fantasy') return; const y = Y(g), was = g.fo ?? {}, now: Record<string, Plan> = {}, pow = powerList(g).map(x => x[0]), raced = g.phase === 'season' ? g.done.filter(r => r.def.lvl === 'WC').length : 0, wt = Math.min(0.7, raced / 45), tab = raced ? teamTable(g).map(t => t.tid) : pow;
  const order = TEAMS.map(t => t.tid).sort((a, b) => (1 - wt) * (pow.indexOf(a) - pow.indexOf(b)) + wt * (tab.indexOf(a) - tab.indexOf(b)) || (a < b ? -1 : 1)); let all = 0, tanks = 0; const z = TEAMS.length / 24, of = (n: number) => Math.round(n * z), many = SQUAD > 6 ? 3 : 2;   // a large squad always has a talent or two
  order.forEach((tid, i) => {
    const { core, rising } = people(g, tid), old = was[tid]?.way, pay = payroll(g, tid), age = core.length ? core.reduce((s, a) => s + ageOf(a, y), 0) / core.length : 0, first = picksOf(g, tid).some(p => p.round === 1 && p.orig === tid && p.s <= y), n = core.length;
    let way: Way, why: string;
    if (all < of(5) && n >= 2 && (i < of(3) || (i < of(6) && age >= 29) || (old === 'allin' && i < of(7)))) { way = 'allin'; why = age >= 30 ? 'a strong core that is getting older: the time is now' : 'one of the strongest teams with a core to win with'; all++; }
    else if (pay > HARD - 0.1 || (pay > FA_CAP && i > of(9))) { way = 'capclear'; why = 'a payroll they cannot carry with this squad'; }
    else if (tanks < of(5) && i >= of(18) && first && (rising.length < many || old === 'tank') && !(raced > 25 && tab.indexOf(tid) < of(14))) { way = 'tank'; why = n ? 'near the bottom, and their own first pick is worth waiting for' : 'no core to build around, and their own first pick is worth waiting for'; tanks++; }
    else if (rising.length >= many || (rising.length >= many - 1 && i >= of(12)) || (n > 0 && age <= 25.5 && i >= of(3))) { way = 'rising'; why = 'young athletes worth building around'; }
    else if (i < of(11) && n) { way = 'push'; why = 'a good team with a core, still a step behind the best'; }
    else { way = 'retool'; why = n ? 'a core, but not enough around it' : 'nobody to build around yet'; if (!first && i >= of(16)) why += ', and they do not own their next first pick'; }
    now[tid] = { way, why, pay: Math.round(pay * 1000) / 1000, core: core.map(a => a.id), rising: rising.map(a => a.id) };
    if (loud && tid !== g.me && old && old !== way) { const T = TEAMS.find(t => t.tid === tid)!.name; if (way === 'allin') tell(g, 'trade', `${T} go all in: they hunt for the title now, whatever it costs later.`, { tid }); else if (way === 'tank') tell(g, 'trade', `${T} start again: veterans are for sale, picks and talents are wanted.`, { tid }); else if (old === 'allin') tell(g, 'trade', `${T} step back from their push for the title.`, { tid }); }
  });
  g.fo = now;
}
export const planOf = (g: Game, tid: string): Plan | undefined => { if (!g.fo) takeStock(g, false); return g.fo?.[tid]; };
export const styleOf = (g: Game, tid: string) => STYLE[planOf(g, tid)?.way ?? 'retool'];
/** Extra price for an athlete the plan is built on: nobody sells the core for what it is worth, and only a team that goes all in moves its young ones. */
export function guard(g: Game, tid: string, id: string): number {
  const p = planOf(g, tid), a = g.athletes[id]; if (!p || !a || tid === g.me || g.req?.[id]) return 0;
  // the very best of the world cannot be put together from good ones: from 88 on they cost more than the books say
  const old = ageOf(a, Y(g)) >= 28, sell = p.way === 'tank' || p.way === 'capclear', rare = Math.max(0, ovr(a) - 87) * (sell && old ? 0.02 : 0.045);
  if (p.core.includes(id)) return rare + (sell ? (old ? 0.05 : 0.15) : p.way === 'allin' ? 0.3 : 0.22);
  return rare * (sell ? 0.5 : 1) + (p.rising.includes(id) && p.way !== 'allin' ? 0.15 : 0); }
/** Signed as a free agent: a computer team cannot trade him before 15 December (or, signed during the winter, before the summer). */
export const locked = (g: Game, a: Athlete, next?: { date: string }) => !!a.lk && a.tid !== g.me && (g.phase === 'season' ? !!next && next.date < a.lk : false);
/** Never two drafts in a row without a first pick (the Stepien rule of the NBA). */
export function stepien(g: Game, tid: string, gives: string[], gets: string[], key: (p: { s: number; round: number; orig: string }) => string, who: string): string | null {
  if (g.phase === 'draft') return null; const firsts = picksOf(g, tid).filter(p => p.round === 1), n = firsts.length - firsts.filter(p => gives.includes(key(p))).length + g.picks.filter(p => p.round === 1 && gets.includes(key(p))).length;
  return firsts.length && !n ? `${who} would have no first-round pick in two drafts in a row.` : null; }
/** Drafted here and at the end of the first contract: the team may match any offer. */
export const restricted = (a: Athlete, tid: string, exp?: number) => !!a.drafted && a.drafted.tid === tid && exp === a.drafted.s + 3;
export const names = (g: Game, ids: string[]) => ids.map(id => g.athletes[id]).filter(Boolean).map(name);
