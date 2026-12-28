// The skill tree of a season. Every team gets the same points: a few before the first race, one after every event, two after the championships.
// They make what a team does anyway pay a little more: training, skis, form, tactics, the work of everybody. Each summer it starts from nothing.
import type { Game } from './game';
import { cal } from './game';
import { hash } from './courses';
import { human, resting } from './mates';
/** What the points of a team do, all parts of one. ski, climb, last, day2: part of the course time; prone, stand, miss, call, spareHit: chance of a hit (log-odds); the rest makes something that is there already bigger or smaller. */
export interface Fx { ski: number; right: number; climb: number; last: number; good: number; prone: number; stand: number; wind: number; cool: number; miss: number; range: number; tempo: number; call: number; spare: number; spareHit: number; ill: number; hard: number; bad: number; loops: number; day2: number; work: number; young: number; old: number; ask: number; luck: number }
export const NO: Fx = { ski: 0, right: 0, climb: 0, last: 0, good: 0, prone: 0, stand: 0, wind: 0, cool: 0, miss: 0, range: 0, tempo: 0, call: 0, spare: 0, spareHit: 0, ill: 0, hard: 0, bad: 0, loops: 0, day2: 0, work: 0, young: 0, old: 0, ask: 0, luck: 0 };
export interface Node { k: string; n: string; t: string; cost: number; fx: Partial<Fx> }
export interface Branch { k: string; n: string; i: string; c: string; t: string; /** one after the other; the third step is a fork: one of two */ steps: Node[][] }
const N = (k: string, n: string, cost: number, t: string, fx: Partial<Fx>): Node => ({ k, n, t, cost, fx });
export const TREE: Branch[] = [
  { k: 's', n: 'Speed', i: 'skis', c: '#59c3f0', t: 'On the course', steps: [
    [N('s1', 'Glide', 1, 'Everybody is 0.4 s faster in a sprint.', { ski: 0.00028 })],
    [N('s2', 'Ski choice', 1, 'The right skis win 15% more, the wrong ones lose 15% less.', { right: 0.15 })],
    [N('s3a', 'Climbers', 2, 'Faster uphill: 0.6 s in a sprint on an average course, twice as much on a hilly one.', { climb: 0.00047 }), N('s3b', 'Last lap', 2, 'A stronger last lap: 0.8 s in every race.', { last: 0.0019 })],
    [N('s4', 'In the flow', 2, 'Good form on skis counts 12% more.', { good: 0.12 })]] },
  { k: 'h', n: 'Shooting', i: 'race', c: '#f0b429', t: 'Hits', steps: [
    [N('h1', 'Prone routine', 1, 'Three more hits in every thousand shots lying down.', { prone: 0.024 })],
    [N('h2', 'Standing routine', 1, 'Three more hits in every thousand shots standing.', { stand: 0.019 })],
    [N('h3a', 'Wind readers', 2, 'Strong wind costs 17% fewer hits.', { wind: 0.17 }), N('h3b', 'Cool heads', 2, 'Whoever is in front at the last shooting feels only half the nerves.', { cool: 0.5 })],
    [N('h4', 'Next shot', 2, 'After a miss the next shot is calmer and hits 3% more often.', { miss: 0.24 })]] },
  { k: 'r', n: 'Range', i: 'clock', c: '#b58cf0', t: 'Time and tactics', steps: [
    [N('r1', 'Quick hands', 1, 'Every shooting takes 0.15 s less.', { range: 0.0027 })],
    [N('r2', 'Clean plan', 1, 'Shooting fast costs 7% fewer hits, shooting safely 7% less time.', { tempo: 0.07 })],
    [N('r3a', 'Own calls', 2, 'Who changes the plan in a pursuit or a mass start shoots 3 s quicker and hits better.', { call: 0.7 }), N('r3b', 'Spare rounds', 2, 'In relays every spare round is 0.7 s quicker and hits a little more often.', { spare: 0.08, spareHit: 0.065 })],
    [N('r4', 'In and out', 2, 'Another 0.25 s less for every shooting.', { range: 0.005 })]] },
  { k: 'c', n: 'Recovery', i: 'heal', c: '#5fd39a', t: 'Health and legs', steps: [
    [N('c1', 'Healthy winter', 1, 'One in six fewer falls ill or gets hurt.', { ill: 0.17 })],
    [N('c2', 'Timing', 1, 'On race day good shape from training counts a quarter more and tired legs a quarter less. A steady plan has neither.', { hard: 0.25 })],
    [N('c3a', 'Out of a hole', 2, 'Bad form on skis counts 20% less.', { bad: 0.2 }), N('c3b', 'Strong legs', 2, 'Penalty loops tire only half as much.', { loops: 0.5 })],
    [N('c4', 'Race after race', 2, 'From the second race of an event on everybody is 0.8 s faster over a sprint.', { day2: 0.00064 })]] },
  { k: 'f', n: 'Future', i: 'sum', c: '#ff9d6c', t: 'For the years to come', steps: [
    [N('f1', 'Own work', 1, 'Individual work brings 12% more.', { work: 0.12 })],
    [N('f2', 'Young ones', 1, 'Everybody up to 23 grows a little more in the summer.', { young: 0.1 })],
    [N('f3a', 'Veterans', 2, 'From 29 on the years cost 40% less in the summer.', { old: 0.4 }), N('f3b', 'Good terms', 2, 'Your own athletes ask 6% less for a new contract.', { ask: 0.06 })],
    [N('f4', 'Quiet summer', 2, 'Bad luck in the summer hits a quarter less hard.', { luck: 0.24 })]] },
];
const ALL = new Map(TREE.flatMap(b => b.steps.flatMap((s, i) => s.map(n => [n.k, { n, b, i }] as const))));
export const nodeOf = (k: string) => ALL.get(k)!;
export const START = 4;
/** The events of the season and whether they are over. */
const events = (g: Game) => { const m = new Map<string, { big: boolean; last: number }>(); cal(g).forEach((d, i) => { if (d.lvl !== 'IBU' && d.lvl !== 'STAR') m.set(d.ev, { big: d.lvl !== 'WC', last: i }); }); return [...m.values()]; };
export const earned = (g: Game) => START + events(g).reduce((s, e) => s + (e.last < g.next ? (e.big ? 2 : 1) : 0), 0);
export const inAll = (g: Game) => START + events(g).reduce((s, e) => s + (e.big ? 2 : 1), 0);
/** The next points: where, and how many. */
export const nextGain = (g: Game) => { const C = cal(g), d = C.slice(g.next).find(d => d.lvl !== 'IBU' && d.lvl !== 'STAR'); return d ? { place: d.place, n: d.lvl === 'WC' ? 1 : 2 } : null; };
/** own: "s1:4", the node and the race before which it was taken. auto: the points are spent by themselves. */
export interface Picks { p: string[]; auto?: 1 }
const keys = (xs: string[]) => xs.map(x => x.split(':')[0]), costOf = (ks: string[]) => ks.reduce((s, k) => s + (ALL.get(k)?.n.cost ?? 0), 0);
/** Can this one be taken now, points aside? 'have' it, 'shut' because the other way of the fork was taken, 'far' while a step before it is missing. */
export function stateOf(ks: string[], k: string): 'have' | 'open' | 'far' | 'shut' { const { b, i } = ALL.get(k)!; if (ks.includes(k)) return 'have'; if (b.steps[i].some(n => ks.includes(n.k))) return 'shut'; return b.steps.slice(0, i).every(s => s.some(n => ks.includes(n.k))) ? 'open' : 'far'; }
/** The way a computer team goes: one branch after another, by its own taste, which is new every winter. */
function plan(g: Game, tid: string, have: string[], pts: number): string[] {
  const h = (k: string) => hash(`${tid}${g.season}${k}tree`), ks = [...have], out: string[] = [], calm = !/[HP]/.test(g.plan[tid] ?? ''), want = (b: Branch) => h(b.k) * (calm && b.k === 'c' ? 0.5 : 1) + (have.some(k => k[0] === b.k) ? 1 : 0), order = [...TREE].sort((a, b) => want(b) - want(a)); let left = pts;
  for (;;) { let k: string | undefined; for (const b of order) { const s = b.steps.find(s => !s.some(n => ks.includes(n.k))); if (!s) continue; const n = s[s.length > 1 && h(b.k + 'fork') < 0.5 ? 1 : 0]; if (n.cost > left) { if (b === order.find(z => z.steps.some(q => !q.some(m => ks.includes(m.k))))) return out; continue; } k = n.k; left -= n.cost; break; } if (!k) return out; ks.push(k); out.push(k); }
}
/** What a team has taken so far. */
export function picks(g: Game, tid: string): string[] { return human(g, tid) && !resting(g, tid) ? keys(g.tree?.[tid]?.p ?? []) : plan(g, tid, [], earned(g)); }
export const left = (g: Game, tid = g.me) => earned(g) - costOf(keys(g.tree?.[tid]?.p ?? []));
const of1 = (g: Game, tid: string) => ((g.tree ??= {})[tid] ??= { p: [] });
export const season = (g: Game) => g.phase === 'season' || g.phase === 'recap';
export function take(g: Game, k: string, tid = g.me): boolean { const ks = keys(g.tree?.[tid]?.p ?? []); if (!season(g) || !ALL.has(k) || stateOf(ks, k) !== 'open' || ALL.get(k)!.n.cost > left(g, tid)) return false; of1(g, tid).p.push(`${k}:${g.next}`); return true; }
/** The last choice may be taken back until the next race. */
export const undoable = (g: Game, k: string, tid = g.me) => { const p = g.tree?.[tid]?.p ?? [], x = p.find(z => z.startsWith(k + ':')); if (!x || +x.split(':')[1] !== g.next || !season(g)) return false; const { b, i } = ALL.get(k)!; return !b.steps.slice(i + 1).some(s => s.some(n => keys(p).includes(n.k))); };
export function giveBack(g: Game, k: string, tid = g.me) { if (undoable(g, k, tid)) { const t = of1(g, tid); t.p = t.p.filter(z => !z.startsWith(k + ':')); } }
/** What the computer would take now; nothing when it saves for a dearer step. */
export const advice = (g: Game, tid = g.me) => plan(g, tid, keys(g.tree?.[tid]?.p ?? []), left(g, tid));
/** Spends what is there, going on with the branches begun. */
export function spend(g: Game, tid = g.me) { for (const k of plan(g, tid, keys(g.tree?.[tid]?.p ?? []), left(g, tid))) if (!take(g, k, tid)) break; }
export const setAuto = (g: Game, on: boolean, tid = g.me) => { const t = of1(g, tid); if (on) { t.auto = 1; spend(g, tid); } else delete t.auto; };
/** A new winter: everything from nothing, only the wish to have it done stays. */
export function newTree(g: Game) { const was = g.tree ?? {}; g.tree = {}; for (const t in was) if (was[t].auto) { g.tree[t] = { p: [], auto: 1 }; spend(g, t); } }
/** Called before every race: who leaves it to the computer has nothing lying about. */
export function spendAll(g: Game, tids: string[]) { for (const t of tids) if (g.tree?.[t]?.auto) spend(g, t); }
const memo = new Map<string, Fx>();
export const sum = (ks: string[]): Fx => { const id = ks.join(); let f = memo.get(id); if (!f) { f = { ...NO }; for (const k of ks) { const x = ALL.get(k)?.n.fx ?? {}; for (const z in x) f[z as keyof Fx] += x[z as keyof Fx]!; } if (memo.size > 400) memo.clear(); memo.set(id, f); } return f; };
export const fxOf = (g: Game, tid: string | null | undefined): Fx => (tid ? sum(picks(g, tid)) : NO);
