// The skill tree of a season. Every team gets the same points: a few before the first race, one after every event, two after the championships.
// They make what a team does anyway pay a little more: training, skis, form, tactics, the work of everybody. Each winter it starts from nothing.
import type { Game } from './game';
import { cal } from './game';
import { hash } from './courses';
import { human, resting } from './mates';
/** What the points of a team do, all parts of one. ski, climb, last, day2, first, leg, clock, pack, lead, big, soft, late: part of the course time; prone, stand, miss, call, spareHit: chance of a hit (log-odds); the rest makes something that is there already bigger or smaller. */
export interface Fx { ski: number; right: number; climb: number; last: number; good: number; prone: number; stand: number; wind: number; cool: number; miss: number; range: number; tempo: number; call: number; spare: number; spareHit: number; ill: number; hard: number; bad: number; loops: number; day2: number; first: number; leg: number; clock: number; pack: number; lead: number; big: number; soft: number; full: number; side: number; late: number }
export const NO: Fx = { ski: 0, right: 0, climb: 0, last: 0, good: 0, prone: 0, stand: 0, wind: 0, cool: 0, miss: 0, range: 0, tempo: 0, call: 0, spare: 0, spareHit: 0, ill: 0, hard: 0, bad: 0, loops: 0, day2: 0, first: 0, leg: 0, clock: 0, pack: 0, lead: 0, big: 0, soft: 0, full: 0, side: 0, late: 0 };
export interface Node { k: string; n: string; t: string; cost: number; fx: Partial<Fx> }
export interface Branch { k: string; n: string; i: string; c: string; t: string; /** one after the other; the third and the fourth step are forks: one of two */ steps: Node[][] }
const N = (k: string, n: string, cost: number, t: string, fx: Partial<Fx>): Node => ({ k, n, t, cost, fx });
export const TREE: Branch[] = [
  { k: 's', n: 'Speed', i: 'skis', c: '#59c3f0', t: 'On the course', steps: [
    [N('s1', 'Glide', 1, 'Everybody is 0.4 s faster in a sprint.', { ski: 0.00028 })],
    [N('s2', 'Ski choice', 1, 'The right skis win 25% more, the wrong ones lose 25% less.', { right: 0.25 })],
    [N('s3a', 'Climbers', 2, 'Faster uphill: 0.6 s in a sprint on an average course, twice as much on a hilly one.', { climb: 0.00047 }), N('s3b', 'Last lap', 2, 'A stronger last lap: 0.8 s in every race.', { last: 0.0019 })],
    [N('s4', 'In the flow', 2, 'Good form on skis counts 12% more.', { good: 0.12 }), N('s4b', 'Soft snow', 2, 'On fresh or wet snow everybody is 1.4 s faster over a sprint.', { soft: 0.00104 })]] },
  { k: 'h', n: 'Shooting', i: 'race', c: '#f0b429', t: 'Hits', steps: [
    [N('h1', 'Prone routine', 1, 'Three more hits in every thousand shots lying down.', { prone: 0.024 })],
    [N('h2', 'Standing routine', 1, 'Three more hits in every thousand shots standing.', { stand: 0.019 })],
    [N('h3a', 'Wind readers', 2, 'Strong wind costs 17% fewer hits.', { wind: 0.17 }), N('h3b', 'Cool heads', 2, 'Whoever is in front at the last shooting feels only half the nerves.', { cool: 0.5 })],
    [N('h4', 'Next shot', 2, 'After a miss the next shot is calmer and hits 3% more often.', { miss: 0.24 }), N('h4b', 'Full house', 2, 'With four hits on the board the fifth shot hits 2% more often.', { full: 0.17 })]] },
  { k: 'r', n: 'Range', i: 'clock', c: '#b58cf0', t: 'Time and tactics', steps: [
    [N('r1', 'Quick hands', 1, 'Every shooting takes 0.15 s less.', { range: 0.0027 })],
    [N('r2', 'Clean plan', 1, 'Shooting fast costs 7% fewer hits, shooting safely 7% less time.', { tempo: 0.07 })],
    [N('r3a', 'Own calls', 2, 'Who changes the plan in a pursuit or a mass start shoots 3 s quicker and hits better.', { call: 0.7 }), N('r3b', 'Spare rounds', 2, 'In relays every spare round is 0.7 s quicker and hits a little more often.', { spare: 0.08, spareHit: 0.065 })],
    [N('r4', 'In and out', 2, 'Another 0.25 s less for every shooting.', { range: 0.005 }), N('r4b', 'Side by side', 2, 'In pursuits, mass starts and relays every shooting takes 0.4 s less.', { side: 0.0082 })]] },
  { k: 'c', n: 'Recovery', i: 'heal', c: '#5fd39a', t: 'Health and legs', steps: [
    [N('c1', 'Healthy winter', 1, 'One in six fewer falls ill or gets hurt.', { ill: 0.17 })],
    [N('c2', 'Fresh legs', 1, 'Tired legs from hard training cost a quarter less in the races.', { hard: 0.25 })],
    [N('c3a', 'Out of a hole', 2, 'Bad form on skis counts 20% less.', { bad: 0.2 }), N('c3b', 'Strong legs', 2, 'Penalty loops tire only half as much.', { loops: 0.5 })],
    [N('c4', 'Race after race', 2, 'From the second race of an event on everybody is 0.8 s faster over a sprint.', { day2: 0.00064 }), N('c4b', 'Long winter', 2, 'From February on everybody is 1.2 s faster over a sprint.', { late: 0.00085 })]] },
  { k: 'd', n: 'Racing', i: 'feats', c: '#ff8f6b', t: 'Who, where, when', steps: [
    [N('d1', 'Quick start', 1, 'Everybody is 0.5 s faster on the first lap.', { first: 0.0011 })],
    [N('d2', 'Relay legs', 1, 'In relays every leg is 0.8 s faster.', { leg: 0.0009 })],
    [N('d3a', 'Against the clock', 2, 'Everybody is 1.5 s faster in a sprint and 3 s in an individual.', { clock: 0.00122 }), N('d3b', 'In the pack', 2, 'In pursuits and mass starts everybody is 3 s faster.', { pack: 0.002 })],
    [N('d4a', 'Leaders', 2, 'Your best woman and your best man are 2 s faster in a sprint.', { lead: 0.0014 }), N('d4b', 'Big days', 2, 'At the championships everybody is 2.5 s faster over a sprint.', { big: 0.0018 })]] },
];
const ALL = new Map(TREE.flatMap(b => b.steps.flatMap((s, i) => s.map(n => [n.k, { n, b, i }] as const))));
export const nodeOf = (k: string) => ALL.get(k)!;
export const START = 4;
/** The events of the season and whether they are over. */
const events = (g: Game) => { const m = new Map<string, { big: boolean; last: number }>(); cal(g).forEach((d, i) => { if (d.lvl !== 'IBU' && d.lvl !== 'STAR') m.set(d.ev, { big: d.lvl !== 'WC', last: i }); }); return [...m.values()]; }, paid = (g: Game) => events(g).slice(0, -1);   // after the last event there is nothing left to spend a point on
export const earned = (g: Game) => START + paid(g).reduce((s, e) => s + (e.last < g.next ? (e.big ? 2 : 1) : 0), 0);
export const inAll = (g: Game) => START + paid(g).reduce((s, e) => s + (e.big ? 2 : 1), 0);
/** The next points: where, and how many. */
export const nextGain = (g: Game) => { const C = cal(g), d = C.slice(g.next).find(d => d.lvl !== 'IBU' && d.lvl !== 'STAR'); return d && paid(g).some(e => C[e.last].ev === d.ev) ? { place: d.place, n: d.lvl === 'WC' ? 1 : 2 } : null; };
/** own: "s1:4", the node and the race before which it was taken. auto: the points are spent by themselves. */
export interface Picks { /** confirmed: these count, and nothing takes them back this winter */ p: string[]; /** chosen, but not confirmed yet: they hold their points and do nothing */ d?: string[]; auto?: 1 }
const keys = (xs: string[]) => xs.map(x => x.split(':')[0]), costOf = (ks: string[]) => ks.reduce((s, k) => s + (ALL.get(k)?.n.cost ?? 0), 0);
/** Can this one be taken now, points aside? 'have' it, 'shut' because the other way of the fork was taken, 'far' while a step before it is missing. */
export function stateOf(ks: string[], k: string): 'have' | 'open' | 'far' | 'shut' { const { b, i } = ALL.get(k)!; if (ks.includes(k)) return 'have'; if (b.steps[i].some(n => ks.includes(n.k))) return 'shut'; return b.steps.slice(0, i).every(s => s.some(n => ks.includes(n.k))) ? 'open' : 'far'; }
/** The way a computer team goes: one branch after another, by its own taste, which is new every winter. */
function plan(g: Game, tid: string, have: string[], pts: number): string[] {
  const h = (k: string) => hash(`${tid}${g.season}${k}tree`), ks = [...have], out: string[] = [], want = (b: Branch) => h(b.k) + (have.some(k => k[0] === b.k) ? 1 : 0), order = [...TREE].sort((a, b) => want(b) - want(a)); let left = pts;
  for (;;) { let k: string | undefined; for (const b of order) { const s = b.steps.find(s => !s.some(n => ks.includes(n.k))); if (!s) continue; const n = s[s.length > 1 && h(b.k + 'fork' + b.steps.indexOf(s)) < 0.5 ? 1 : 0]; if (n.cost > left) { if (b === order.find(z => z.steps.some(q => !q.some(m => ks.includes(m.k))))) return out; continue; } k = n.k; left -= n.cost; break; } if (!k) return out; ks.push(k); out.push(k); }
}
/** What a team has taken so far. */
export function picks(g: Game, tid: string): string[] { return human(g, tid) && !resting(g, tid) ? keys(g.tree?.[tid]?.p ?? []) : plan(g, tid, [], earned(g)); }
/** Chosen and not confirmed. */
export const draft = (g: Game, tid = g.me): string[] => g.tree?.[tid]?.d ?? [];
const both = (g: Game, tid: string) => [...keys(g.tree?.[tid]?.p ?? []), ...draft(g, tid)];
export const left = (g: Game, tid = g.me) => earned(g) - costOf(both(g, tid));
export const priceOf = (ks: string[]) => costOf(ks), nameOf = (k: string) => ALL.get(k)?.n.n ?? k;
const of1 = (g: Game, tid: string) => ((g.tree ??= {})[tid] ??= { p: [] });
export const season = (g: Game) => g.phase === 'season';
/** Chooses a step. It counts only after confirm(). */
export function take(g: Game, k: string, tid = g.me): boolean { const ks = both(g, tid); if (!season(g) || !ALL.has(k) || stateOf(ks, k) !== 'open' || ALL.get(k)!.n.cost > left(g, tid)) return false; (of1(g, tid).d ??= []).push(k); return true; }
const put = (g: Game, tid: string, d: string[]) => { const t = of1(g, tid); if (d.length) t.d = d; else delete t.d; };
/** Takes back the last choice that is not confirmed. */
export const undo = (g: Game, tid = g.me) => put(g, tid, draft(g, tid).slice(0, -1));
/** Takes back this one, and what was chosen behind it in the same branch. */
export function drop(g: Game, k: string, tid = g.me) { const { b, i } = ALL.get(k)!; put(g, tid, draft(g, tid).filter(z => { const o = ALL.get(z)!; return o.b !== b || o.i < i; })); }
/** From here on it counts, and it stays until the summer. */
export function confirm(g: Game, tid = g.me) { if (!season(g) || !draft(g, tid).length) return; const t = of1(g, tid); t.p.push(...t.d!.map(k => `${k}:${g.next}`)); delete t.d; }
/** What the computer would take now; nothing when it saves for a dearer step. */
export const advice = (g: Game, tid = g.me) => plan(g, tid, both(g, tid), left(g, tid));
/** Chooses for what is there, going on with the branches begun. */
export function spend(g: Game, tid = g.me) { for (const k of advice(g, tid)) if (!take(g, k, tid)) break; }
export const setAuto = (g: Game, on: boolean, tid = g.me) => { const t = of1(g, tid); if (on) t.auto = 1; else delete t.auto; };
/** A new winter: everything from nothing, only the wish to have it done stays. */
export function newTree(g: Game) { const was = g.tree ?? {}; g.tree = {}; for (const t in was) if (was[t].auto) g.tree[t] = { p: [], auto: 1 }; }
/** Called before every race: who leaves it to the computer has nothing lying about. */
export function spendAll(g: Game, tids: string[]) { for (const t of tids) if (g.tree?.[t]?.auto) { spend(g, t); confirm(g, t); } }
const memo = new Map<string, Fx>();
export const sum = (ks: string[]): Fx => { const id = ks.join(); let f = memo.get(id); if (!f) { f = { ...NO }; for (const k of ks) { const x = ALL.get(k)?.n.fx ?? {}; for (const z in x) f[z as keyof Fx] += x[z as keyof Fx]!; } if (memo.size > 400) memo.clear(); memo.set(id, f); } return f; };
/** What a race is like, as far as the tree cares. */
export interface Day { /** how hilly, 0 and more */ up: number; again: boolean; soft: boolean; late: boolean; big: boolean }
export const dayFor = (def: { date: string; lvl: string }, up: number, again: boolean, snow?: string): Day => { const m = +def.date.slice(5, 7); return { up, again, soft: snow === 'F' || snow === 'W', late: m >= 2 && m <= 4, big: def.lvl === 'WCH' || def.lvl === 'OG' }; };
/** Share of the course time won on such a day; best: the best of his team. */
export const wins = (f: Fx, d: Day, best: boolean) => f.ski + f.climb * d.up + (d.again ? f.day2 : 0) + (d.soft ? f.soft : 0) + (d.late ? f.late : 0) + (d.big ? f.big : 0) + (best ? f.lead : 0);
export const fxOf = (g: Game, tid: string | null | undefined): Fx => (tid ? sum(picks(g, tid)) : NO);
