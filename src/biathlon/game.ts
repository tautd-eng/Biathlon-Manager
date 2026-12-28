// The game: seasons, squads of six men and six women, the IBU Cup, development, the draft. Money and trades: econ.ts.
import { Athlete, G, K4, Legend, Rng, Skill, ageOf, lost, offOf, offPeak, ovr, rangeR, shotR, sigm, skiR } from './model';
import { pairs, Cond, Disc, DISC, Row, pointsFor, relay, relayPoints, solo, weather, stageCost } from './race';
import { traits } from './traits';
import { dayOf, pairFor, pairOf, wayOf, worthOf, type Pair } from './skis';
import { type Picks, dayFor, fxOf, newTree, spendAll, wins } from './tree';
import { beside } from './courses';
import { Lvl, RaceDef, calendar } from './calendar';
import { type Brand, CLASSIC, type Form, ROUNDS, SQUAD, START, TEAMS, shape, wear } from './teams';
import { callMe, moveUp, type Sheet, Signing, lastCuts, Offer, PickAsset, ROOKIE_YEARS, Y, aiContracts, aiSign, aiTrades, capOk, fill, firstContracts, rookieSal, setEco } from './econ';
import { breaks, startTraining, strain, train } from './train';
import { group } from './bibs';
import { odds } from './odds';
import { pack, season } from './figures';
import { carry, push, settle, summer, keepElite } from './progress';
import { type Plan, styleOf, takeStock } from './office';
import { Shoot, honour, pairLegs, races, shootOut } from './star';
import { lotteryNews, Award, Fame, Preview, Rec, induct, lottery, preview, requests, seal } from './league';
export type { Lvl, RaceDef };
export interface Done { def: RaceDef; rows: Row[]; cond: Cond; /** the order on the start list, where the rules set it */ grid?: string[]; /** the prediction before the race: the favourites and their chance to win (%) */ odds?: [string, number][]; /** the skis every team raced on, and the seconds they won (plus) or lost */ sk?: Record<string, [Pair, number]> }
export interface Pick { n: number; round: number; tid: string; orig: string; id?: string; /** his place on our scouts' board when he was taken */ v?: number }
export type Kind = 'trade' | 'health' | 'win' | 'sign' | 'retire' | 'draft' | 'award' | 'grow';
export interface News { k: Kind; t: string; id?: string; tid?: string | null; big?: boolean; d: string; n: number }
export interface Past { s: number; teams: string[]; men: string[]; women: string[]; ibu: string[]; big: { name: string; gold: { race: string; who: string }[] }; draft?: Pick[]; awards?: Award[]; table?: { tid: string; pts: number; wins: number; pod: number }[]; /** the best 30 of the IBU Cup; most of them leave the game later, so with their names */ ic?: Record<G, { id: string; n: string; nat: string; pts: number; wins: number; pod: number }[]>; /** team cups: women, men, relays, disciplines */ cups?: Record<string, string>; pre?: string[] }
export type Phase = 'fantasy' | 'season' | 'recap' | 'draft' | 'contracts' | 'market';
export interface Game {
  /** Teams with a name and colours of their own, by id. */
  own?: Record<string, Brand>; /** which teams, and how large; without it all 24 with four and two */ fmt?: Form; nm?: 2; /** nobody falls ill or gets hurt */ fit?: 1;
  /** shared league: the race before which somebody fell ill on arrival; the draft has been started */ sick?: string; open?: boolean;
  /** the other managers of a shared league; auto: the computer runs my team for now */ mates?: Record<string, Slice>; auto?: boolean; /** the season in which I joined this league */ since?: number; /** the teams I ran before (jobs.ts) */ jobs?: { tid: string; to: number }[];
  v: 3; season: number; phase: Phase; me: string; rng: [number, number, number, number]; athletes: Record<string, Athlete>;
  done: Done[]; next: number; out: Record<string, number>; hurt: Record<string, string>; past: Past[]; draft?: Pick[]; used: Record<number, number>; nid: number; news: News[]; newsN: number;
  eco: { k: number; r: Record<G, number>; t?: Record<G, number> }; dead: { tid: string; sal: number; s: number; who: string }[]; picks: PickAsset[]; trades: { s: number; text: string; mine: boolean; /** the season it counted for, and who traded */ y?: number; w?: [string, string] }[]; offers: Offer[];
  /** a race that has been started to be watched: until it is over nothing can be changed any more */ on?: number;
  bids: { tid: string; id: string; sal: number; n: number; up?: string }[]; wave: number; log: string[]; capV?: number; /** my relay line-ups, by race type */ order?: Record<string, string[]>; /** how my athletes shoot, by race type and athlete */ tacs?: Record<string, 'S' | 'F'>; /** the skis for the next race, by team, where a manager has chosen them */ skis?: Record<string, number>; /** how often every team had the right skis this winter: races, right ones */ skt?: Record<string, [number, number]>; /** the season points of the managers, by team; those of the computer teams follow from their taste */ tree?: Record<string, Picks>;
  /** the plans of the front offices */ fo?: Record<string, Plan>; /** offers of others to my restricted athletes */ sheets?: Sheet[]; /** the signings of the last free agency, and why */ signs?: Signing[]; /** the page with the changes of the summer has not been read yet */ sum?: boolean; /** the lottery still has to be shown: one more than the places opened so far */ lot?: number; /** the draft is over, its result has not been read yet */ res?: boolean;
  /** the event the teams have arrived at */ at?: string; /** places in a squad, for older saves */ sq?: number; /** ratings as wide as in reality */ wide?: number; fast?: number; tm?: number; /** made by which version of the rules (EV) */ ev?: number; /** every saved game has its own number */ sid?: string; recs?: Record<string, Rec[]>; hof?: Fame[]; pre?: Preview; /** who has asked to be traded, and when */ req?: Record<string, number>; /** my trade block */ block?: string[]; /** my draft shortlist */ board?: string[]; /** our scouts' order before the draft */ big?: string[]; /** the season whose calendar has the World Team Challenge */ star?: number; shoot?: Shoot; fest?: { s: number; tid: string; ids: string[]; shot?: string }[]; lott?: { s: number; was: string[]; now: string[] };
}
const GS: G[] = ['M', 'W'];
/** The version of a saved game. To be raised whenever an older page could do harm to a newer game: it then refuses to open it and asks for the new version. */
export const EV = 2;
export const name = (a: Athlete) => `${a.first} ${a.last}`;
export const live = (g: Game) => Object.values(g.athletes).filter(a => !a.gone);
export const squad = (g: Game, tid: string, x?: G) => { const q: [number, Athlete][] = []; for (const id in g.athletes) { const a = g.athletes[id]; if (a.tid === tid && (!x || a.g === x) && !a.gone) q.push([lost(a), a]); } return q.sort((a, b) => a[0] - b[0]).map(z => z[1]); };
const CAL = new Map<number, RaceDef[]>();
export const cal = (g: Game) => { const k = g.season * 2 + (g.star === g.season ? 1 : 0); return CAL.get(k) ?? CAL.set(k, calendar(g.season, k % 2 === 1)).get(k)!; };
/** The next race of the main season; the IBU Cup is run on the way. */
export const nextMain = (g: Game) => cal(g).slice(g.next).find(d => d.lvl !== 'IBU');
export const withRng = <T,>(g: Game, f: (r: Rng) => T): T => { const r = new Rng(g.rng), v = f(r); g.rng = [...r.s]; return v; };
import { as, clearOffers, everybody, hands, human, people, type Slice } from './mates';
import { hash } from "./courses";
export { hash };
const hNorm = (s: string) => Math.sqrt(-2 * Math.log(hash(s) + 1e-9)) * Math.cos(2 * Math.PI * hash(s + '~'));
/** Seconds lost at his peak as somebody guesses it: the younger the athlete, the wider the miss. */
const HIDE = [1, 0.95, 0.8, 0.6, 0.35, 0.15];   // of the hidden talent at 20, 21, … 25
export const peakGuess = (a: Athlete, season: number, eye: string) => { const age = ageOf(a, season); if (age >= 27) return lost(a); const t = lost({ ...a.tal, g: a.g }) + (a.hid ?? 0) * (HIDE[Math.max(0, age - 20)] ?? 0);
  // whoever is not among the best falls behind while the field moves on: about 1 second a year at the top, 7 for somebody a hundred seconds back
  return Math.min(lost(a), t + 0.0006 * Math.max(0, t) ** 2 * (27 - age) * (age < 24 ? 1 : 0.6) + Math.min(26, (27 - age) * 3.6) * hNorm(eye + a.id)); };
/** Potential on the 0–99 scale, as our own scouts see it. */
export const potential = (a: Athlete, season: number) => { const x = peakGuess(a, season, 'me'); return Math.max(ovr(a), ovr({ g: a.g, ski: x / (a.g === 'M' ? 1355 : 1161), range: 0, prone: 0, stand: 0 })); };
/** Scouts think in letters, not in points: the lower ends of the steps from F to A+. */
export const POT: [string, number][] = [['F', 0], ['D', 50], ['D+', 57], ['C−', 62], ['C', 66], ['C+', 70], ['B−', 74], ['B', 78], ['B+', 82], ['A−', 86], ['A', 90], ['A+', 95]];
/** The step of the potential, 0 (F) to 11 (A+), and its letter. */
export const potStep = (a: Athlete, season: number) => { const v = potential(a, season); let i = POT.length - 1; while (i > 0 && v < POT[i][1]) i--; return i; };
export const potOf = (a: Athlete, season: number) => POT[potStep(a, season)][0];
/** Value to a team (seconds, lower is better): mostly tomorrow for the young, today for the others. */
export const value = (a: Athlete, season: number, eye: string) => { const age = ageOf(a, season), w = Math.max(0, Math.min(0.55, (27 - age) * 0.08)); return (1 - w) * lost(a) + w * peakGuess(a, season, eye) + Math.max(0, age - 31) * 3.3; };

export const tell = (g: Game, k: Kind, t: string, o: { id?: string; tid?: string | null; big?: boolean } = {}) => { g.news.unshift({ k, t, ...o, d: cal(g)[Math.min(g.next, cal(g).length - 1)].date, n: ++g.newsN }); g.news.length = Math.min(g.news.length, 120); };
/** Two reserves of each gender race the IBU Cup. Too many or too few after a trade: the best comes up, the weakest goes down. */
export function fixReserves(g: Game, tid: string, x: G) { const q = squad(g, tid, x); let n = q.filter(a => a.res).length; const want = Math.max(0, q.length - START); for (const a of q) if (n > want && a.res) { a.res = a.down = false; n--; } for (const a of [...q].reverse()) if (n < want && !a.res) { a.res = a.down = true; n++; } }
/** Without a name the two weakest are the reserves. A starter who is named changes places with the best healthy reserve, a reserve with the weakest starter. */
export function setReserve(g: Game, tid: string, x: G, id?: string) { const q = squad(g, tid, x), r = q.find(a => a.id === id); if (!r) { q.forEach((a, i) => { a.res = a.down = i >= START; }); return; } fixReserves(g, tid, x);
  const to = !r.res, other = to ? q.find(a => a.res && !ill(g, a)) ?? q.find(a => a.res) : [...q].reverse().find(a => !a.res && ill(g, a)) ?? [...q].reverse().find(a => !a.res); if (other) { r.res = r.down = to; other.res = other.down = !to; } }
export function newGame(all: Athlete[], me: string, seed: number, fantasy = false, own?: Brand, legends?: Legend[], form?: Form): Game {
  shape(form); wear(own && { [me]: own });
  const g: Game = { v: 3, season: 2027, phase: 'season', me, rng: new Rng(seed).s, athletes: {}, done: [], next: 0, out: {}, hurt: {}, past: [], used: {}, nid: 1, news: [], newsN: 0,
    eco: { k: 0.001, r: { M: 60, W: 60 } }, dead: [], picks: [], trades: [], offers: [], bids: [], wave: 1, log: [], skis: {}, tree: {}, capV: 3, sq: SQUAD, wide: 1, fast: 1, tm: 3, nm: 2, ev: EV, ...(form && form !== CLASSIC ? { fmt: form } : {}), ...(own && { own: { [me]: own } }) };
  for (const s of [2027, 2028]) addPicks(g, s);
  for (const a of all) g.athletes[a.id] = structuredClone(a);
  setEco(g); startTraining(g);
  withRng(g, rng => {
    const order = TEAMS.map(t => t.tid); for (let i = order.length - 1; i > 0; i--) { const j = rng.int(i + 1); [order[i], order[j]] = [order[j], order[i]]; }
    if (fantasy) { g.phase = 'fantasy'; const N = order.length; g.draft = Array.from({ length: N * SQUAD * 2 }, (_, i) => { const r = Math.floor(i / N), t = order[r % 2 ? N - 1 - (i % N) : i % N]; return { n: i + 1, round: r + 1, tid: t, orig: t }; }); return; }
    for (const x of GS) {
      const pool = live(g).filter(a => a.g === x).sort((a, b) => value(a, g.season, 'x') - value(b, g.season, 'x')), size = (t: string) => pool.filter(a => a.tid === t).length;
      // whoever wears its helmet in reality races for Red Bull, but as one of its picks: the best one, and then nobody who would be a gift
      for (const a of pool) if (a.redBull && TEAMS.some(t => t.tid === 'RBL') && size('RBL') < SQUAD && pool.indexOf(a) >= (size('RBL') ? size('RBL') * TEAMS.length : 5)) a.tid = 'RBL';
      const o = x === 'M' ? order : [...order].reverse();
      for (let r = 0; r < SQUAD; r++) for (const t of r % 2 ? [...o].reverse() : o) if (size(t) <= r) pool.find(a => !a.tid)!.tid = t;
    }
  });
  if (legends) firstClass(g, legends);
  if (!fantasy) kickOff(g);
  return g;
}
function addPicks(g: Game, s: number) { for (const t of TEAMS) for (let r = 1; r <= ROUNDS; r++) g.picks.push({ s, round: r, orig: t.tid, owner: t.tid }); }
/** Squads are set for the first time: contracts and reserves. */
function kickOff(g: Game) { for (const a of live(g)) if (a.tid) a.ex = true; withRng(g, rng => firstContracts(g, rng)); for (const t of TEAMS) for (const x of GS) setReserve(g, t.tid, x); g.draft = undefined; g.phase = 'season'; g.star = g.season; preview(g); }
// ------------------------------------------------------------------ racing
export const ill = (g: Game, a: Athlete) => (g.out[a.id] ?? 0) > 0;
/** Four start; when somebody is ill or injured, the best reserve is called up from the IBU Cup at once. */
export function starters(g: Game, tid: string, x: G) { const q = squad(g, tid, x), f = q.filter(a => !a.res && !ill(g, a)); return f.length < START ? [...f, ...q.filter(a => a.res && !ill(g, a))].slice(0, START) : f; }
/** Two of a team change places, one of them a reserve. */
export function swapPlaces(g: Game, a: string, b: string) { const p = g.athletes[a], q = g.athletes[b]; if (!p || !q || p.tid !== q.tid || p.g !== q.g || !p.res === !q.res) return; const r = !!p.res; p.res = p.down = !r; q.res = q.down = r; }
/** Why somebody may not start in this race; empty when nothing stands in the way. */
export function qualified(g: Game, a: Athlete, d: RaceDef): string {
  if (d.lvl === 'IBU' || d.lvl === 'STAR') return ''; if (d.d === 'PU') { const s = [...g.done].reverse().find(r => r.def.ev === d.ev && r.def.g === d.g && r.def.d === 'SP'), k = s?.rows.findIndex(r => r.id === a.id) ?? 0; return !s || k >= 0 && k < 60 ? '' : k < 0 ? 'Did not race the sprint' : 'Not among the first 60'; }
  if (d.d === 'MS') { const pos = new Map(totals(g, 'WC', d.g as G).map((z, i) => [z.id, i])), P = (z: Athlete) => (pos.get(z.id) ?? 999) + lost(z) / 1e4, mine = P(a); return field(g, d).filter(z => z !== a && P(z) < mine).length < 30 ? '' : 'Not among the best 30'; } return '';
}
export const covering = (g: Game, a: Athlete) => !!a.res && !!a.tid && starters(g, a.tid, a.g).includes(a);
function newEvent(g: Game, def: RaceDef, rng: Rng) {
  if (def.lvl === 'IBU' || def.lvl === 'STAR') return;
  train(g, def.ev, rng);
  const fell: [Athlete, string, number][] = [];
  for (const id of Object.keys(g.out)) if (--g.out[id] <= 0) { delete g.out[id]; delete g.hurt[id]; }
  if (!g.fit) for (const a of live(g)) if (a.tid && !g.out[a.id] && rng.chance(0.035 * (1 - fxOf(g, a.tid).ill) * strain(a) * Math.exp(-0.42 * traits(a, g.season).bo - 0.06))) {
    const inj = rng.chance(breaks(a)), what = inj ? rng.pick(['a back injury', 'a knee injury', 'a shoulder injury', 'a broken hand', 'an ankle injury']) : rng.pick(['a cold', 'the flu', 'a stomach bug']), n = (g.out[a.id] = inj ? 2 + rng.int(6) : 1);
    g.hurt[a.id] = what; fell.push([a, what, n]);
  }
  for (const [a, what, n] of fell) { const mates = fell.filter(z => z[0].tid === a.tid && z[0].g === a.g && !z[0].res).map(z => z[0]), sub = a.res ? undefined : starters(g, a.tid!, a.g).filter(z => z.res).slice(-mates.length)[mates.indexOf(a)];
    if (human(g, a.tid) || lost(a) < 0) tell(g, 'health', `${name(a)} is out with ${what} (${n === 1 ? 'this event' : n + ' events'})${human(g, a.tid) && sub ? `; ${name(sub)} comes up from the IBU Cup` : ''}.`, { id: a.id, tid: a.tid, big: human(g, a.tid) });
  }
  requests(g, rng, def); takeStock(g); aiTrades(g, rng, def); aiSign(g, rng);
  for (const t of TEAMS) if (!human(g, t.tid)) for (const x of GS) setReserve(g, t.tid, x);
}
const best = (xs: Athlete[]) => [...xs].sort((a, b) => lost(a) - lost(b));
export function side(xs: Athlete[], d: Disc, g: G | 'X', order?: string[]): Athlete[] | null {
  if (order?.length === 4) { const q = order.map(id => xs.find(a => a.id === id)), want = g === 'X' ? (pairs(d) ? 'WMWM' : 'WWMM') : g.repeat(4); if (q.every((a, i) => a && a.g === want[i]) && new Set(order).size === (pairs(d) ? 2 : 4)) return q as Athlete[]; }
  const m = best(xs.filter(a => a.g === 'M')), w = best(xs.filter(a => a.g === 'W'));
  if (g !== 'X') { const q = (g === 'M' ? m : w).slice(0, 4); return q.length === 4 ? [q[3], q[1], q[2], q[0]] : null; }
  if (pairs(d)) { const a = w[2] ?? w[0], b = m[2] ?? m[0]; return a && b ? [a, b, a, b] : null; }   // the stars run the mixed relay the same day
  return m.length > 1 && w.length > 1 ? [w[1], w[0], m[1], m[0]] : null;
}
export const solosOf = (g: Game, lvl: Lvl, x: G) => g.done.filter(r => r.def.lvl === lvl && r.def.g === x && !DISC[r.def.d].rel);
export function totals(g: Game, lvl: Lvl, x: G, d?: string) {
  const p: Record<string, { pts: number; wins: number; pod: number }> = {};
  for (const r of solosOf(g, lvl, x)) if (!d || r.def.d === d) for (const q of r.rows) { const o = (p[q.id] ??= { pts: 0, wins: 0, pod: 0 }); o.pts += pointsFor(q.rank); if (q.rank === 1) o.wins++; if (q.rank <= 3) o.pod++; }
  return Object.entries(p).filter(e => g.athletes[e[0]]).map(([id, v]) => ({ id, ...v })).sort((a, b) => b.pts - a.pts || b.wins - a.wins);
}
/** The World Cup standing race by race: everybody's place after each individual race, and the average place in the races. */
export function course(g: Game, x: G) {
  const pts = new Map<string, number>(), won = new Map<string, number>(), at = new Map<string, number[]>(), led = new Map<string, number>(), sum = new Map<string, [number, number]>(); let n = 0;
  for (const r of solosOf(g, 'WC', x)) { for (const q of r.rows) { pts.set(q.id, (pts.get(q.id) ?? 0) + pointsFor(q.rank)); if (q.rank === 1) won.set(q.id, (won.get(q.id) ?? 0) + 1); const s = sum.get(q.id) ?? sum.set(q.id, [0, 0]).get(q.id)!; s[0] += q.rank; s[1]++; }
    const T = [...pts].sort((a, b) => b[1] - a[1] || (won.get(b[0]) ?? 0) - (won.get(a[0]) ?? 0)); T.forEach(([id], i) => { const v = at.get(id) ?? at.set(id, new Array(n).fill(0)).get(id)!; v[n] = i + 1; }); if (T[0]) led.set(T[0][0], (led.get(T[0][0]) ?? 0) + 1); n++; }
  return { at, led, avg: (id: string) => { const s = sum.get(id); return s ? s[0] / s[1] : 0; }, n };
}
/** Which races count for a cup of the teams: all, women or men only, relays only, or one discipline. */
export const CUPS: [string, string][] = [['', 'Overall'], ['W', 'Women'], ['M', 'Men'], ['RW', "Women's relay"], ['RM', "Men's relay"], ['RX', 'Mixed relays'], ['SP', 'Sprint'], ['PU', 'Pursuit'], ['IN', 'Individual'], ['MS', 'Mass start']];
const inCup = (c: string, d: RaceDef) => !c || (c[0] === 'R' ? !!DISC[d.d].rel && d.g === c[1] : c === 'W' || c === 'M' ? d.g === c : d.d === c);
/** Team standings: the three best of each team in every race, plus relays (double). */
export function teamTable(g: Game, cup = '') {
  const p = Object.fromEntries(TEAMS.map(t => [t.tid, { tid: t.tid, pts: 0, wins: 0, pod: 0 }]));
  for (const r of g.done) if (r.def.lvl === 'WC' && inCup(cup, r.def)) { const rel = DISC[r.def.d].rel, n: Record<string, number> = {};
    for (const x of r.rows) { const q = p[x.tid!]; if (!q) continue; n[x.tid!] = (n[x.tid!] ?? 0) + 1; if (n[x.tid!] <= 3) q.pts += rel ? relayPoints(x.rank) : pointsFor(x.rank); if (x.rank === 1) q.wins++; if (x.rank <= 3) q.pod++; } }
  return Object.values(p).sort((a, b) => b.pts - a.pts);
}
/** What one race brought: the points of the teams, and whose points they were. Only World Cup races bring any. */
export function racePoints(r: Done): { tid: string; pts: number; by: { id: string; pts: number }[] }[] {
  if (r.def.lvl !== 'WC') return []; const rel = !!DISC[r.def.d].rel, m = new Map<string, { tid: string; pts: number; by: { id: string; pts: number }[] }>();
  for (const x of r.rows) { if (!x.tid) continue; const t = m.get(x.tid) ?? { tid: x.tid, pts: 0, by: [] }; m.set(x.tid, t); const p = rel ? relayPoints(x.rank) : pointsFor(x.rank); if (t.by.length < 3) { t.by.push({ id: x.id, pts: p }); t.pts += p; } }
  return [...m.values()].sort((a, b) => b.pts - a.pts);
}
/** The standings right before and right after a race of this season: place and points. */
export function around(g: Game, r: Done) {
  const i = g.done.findIndex(z => z.def.n === r.def.n), was = { ...g, done: i < 0 ? g.done : g.done.slice(0, i) }, now = { ...g, done: [...was.done, r] }, T = (q: Game) => new Map(teamTable(q).map((t, k) => [t.tid, { at: k + 1, pts: t.pts }])), A = (q: Game) => new Map(r.def.g === 'X' ? [] : totals(q, 'WC', r.def.g as G).map((t, k) => [t.id, { at: k + 1, pts: t.pts }]));
  return { first: !was.done.some(z => z.def.lvl === 'WC'), teams: [T(was), T(now)], people: [A(was), A(now)] };
}
const major = (def: RaceDef) => def.lvl === 'WCH' || def.lvl === 'OG';
/** Who has already raced on the day of this race: nobody races twice on one day. The World Team Challenge is one event of two parts. */
export function busy(g: Game, d: RaceDef): Set<string> { const s = new Set<string>(); if (d.lvl === 'STAR') return s; for (let i = g.done.length - 1; i >= 0 && g.done[i].def.date === d.date; i--) if (g.done[i].def.lvl !== 'STAR' && g.done[i].def.n !== d.n) for (const x of g.done[i].rows) for (const id of ((x as any).legs as string[] | undefined) ?? [x.id]) s.add(id); return s; }
function field(g: Game, def: RaceDef): Athlete[] { const no = busy(g, def), f = field0(g, def), q = f.filter(a => !no.has(a.id)); return q.length >= 20 ? q : f; }
function field0(g: Game, def: RaceDef): Athlete[] {
  const x = def.g as G;
  if (def.lvl === 'IBU') return live(g).filter(a => a.g === x && (!a.tid || (a.res && !ill(g, a) && !covering(g, a))));
  return TEAMS.flatMap(t => starters(g, t.tid, x));   // World Championships and Olympic Games too: always the teams
}
const atOf = (g: Game, d: RaceDef) => `${g.season} ${d.ev}`, begun = (g: Game, d: RaceDef) => g.at === atOf(g, d) || g.done.some(r => r.def.ev === d.ev);
/** The teams reach the place of the next race: the IBU Cup before it is over, and it is known who is ill. Returns my starters who have just dropped out. */
export function arrive(g: Game): Athlete[] {
  const C = cal(g); while (g.phase === 'season' && C[g.next]?.lvl === 'IBU') runNext(g); const d = C[g.next]; if (!d || g.phase !== 'season' || begun(g, d)) return [];
  const had = people(g).flatMap(t => GS.flatMap(x => starters(g, t, x))); withRng(g, rng => newEvent(g, d, rng)); g.at = atOf(g, d); return had.filter(a => ill(g, a) && human(g, a.tid) && (d.g === 'X' || cal(g).some(z => z.ev === d.ev && (z.g === a.g || z.g === 'X'))));
}
/** One line of a start list: an athlete, or a team with its legs. gap: seconds behind the first starter. */
export interface Entry { id: string; tid: string | null; gap: number; legs: Athlete[] }
/** Who starts in a race, in the order of the start list: by bib with single starts, by the gaps in a pursuit, by the standings otherwise. */
export function entries(g: Game, def: RaceDef): Entry[] {
  if (DISC[def.d].rel) {
    const no = busy(g, def), rank = new Map(teamTable(g).map((t, i) => [t.tid, i]));   // relays are always between the teams, at championships too
    return TEAMS.map(({ tid }) => ({ id: tid, tid, gap: 0, legs: (human(g, tid) ? as(g, tid, () => mySide(g, def)) : side(GS.flatMap(x => starters(g, tid, x)).filter(a => !no.has(a.id)), def.d, def.g) ?? side(GS.flatMap(x => squad(g, tid, x)).filter(a => !ill(g, a) && !no.has(a.id)), def.d, def.g))! })).filter(x => x.legs).sort((a, b) => (rank.get(a.tid) ?? 99) - (rank.get(b.tid) ?? 99));
  }
  let f = field(g, def), gaps: Record<string, number> = {};
  if (def.d === 'PU') { const sp = [...g.done].reverse().find(r => r.def.ev === def.ev && r.def.g === def.g && r.def.d === 'SP')!; gaps = Object.fromEntries(sp.rows.slice(0, 60).map(x => [x.id, x.t - sp.rows[0].t])); f = f.filter(a => a.id in gaps).sort((a, b) => gaps[a.id] - gaps[b.id]); }
  else if (def.d === 'MS') { const pos = new Map(totals(g, def.lvl === 'IBU' ? 'IBU' : 'WC', def.g as G).map((x, i) => [x.id, i])); f = [...f].sort((a, b) => (pos.get(a.id) ?? 999) - (pos.get(b.id) ?? 999) || lost(a) - lost(b)).slice(0, def.lvl === 'IBU' ? 60 : 30); }
  else if (def.lvl !== 'IBU') f = [...f].sort((a, b) => drawn(g, def, a.id) - drawn(g, def, b.id));
  return f.map(a => ({ id: a.id, tid: a.tid, gap: gaps[a.id] ?? 0, legs: [a] }));
}
/** The draw of the start numbers for single starts: the smaller, the earlier. */
export const drawn = (g: Game, def: RaceDef, id: string) => hash(`${def.place}${def.n}${g.season}${id}`);
/** Has the event of this race begun? Before it does, somebody may still fall ill. */
export const settled = (g: Game, d: RaceDef) => begun(g, d);
export function runNext(g: Game): Done | null {
  const C = cal(g), def = C[g.next]; if (!def || g.phase !== 'season') return null;
  const show = def.lvl === 'STAR'; if (def.d === 'TM') shootOut(g);
  return withRng(g, rng => {
    if (!begun(g, def)) { newEvent(g, def, rng); g.at = atOf(g, def); }
    if (def.lvl !== 'IBU') spendAll(g, people(g)); const fx = Object.fromEntries(TEAMS.map(t => [t.tid, fxOf(g, t.tid)])), again = g.done.some(r => r.def.ev === def.ev && r.def.lvl === def.lvl);
    // the others shoot the way that suits them best in this kind of race, most of the time
    if (def.lvl !== 'IBU') for (const a of live(g)) if (!human(g, a.tid)) { const h = hash(`${a.id}${g.season}${def.n}tempo`), t = h < 0.75 ? (['S', 'N', 'F'] as const).reduce((p, q) => (stageCost(a, def.d, q, fxOf(g, a.tid)) < stageCost(a, def.d, p, fxOf(g, a.tid)) ? q : p)) : 'N'; if (t === 'N') delete a.tac; else a.tac = t; }
    for (const m of people(g)) for (const a of squad(g, m)) { const t = g.tacs?.[def.d + a.id]; if (t) a.tac = t; else delete a.tac; }
    const cond: Cond = weather(rng); if (def.lvl !== 'IBU' && !show) Object.assign(cond, dayOf(g, def, rng.normal(), rng.normal())); if (show) { cond.wind *= 0.12; cond.pace = 1; } const venue = { place: def.place, nat: def.nat, season: g.season, big: major(def), ...(def.lvl !== 'IBU' && !show && { fx }) }; let rows: Row[];
    const es = show ? [] : entries(g, def), top = show || def.lvl === 'IBU' ? undefined : odds(g, def, es).slice(0, 5).map(o => [o.id, Math.round(o.win * 100)] as [string, number]);
    // the skis: whoever has guessed right wins a few seconds, the others lose some
    const fit = cond.deg != null ? pairFor(cond.deg, cond.cut!) : 0, sk = cond.deg != null ? Object.fromEntries(TEAMS.map(t => { const p = pairOf(g, t.tid, def); return [t.tid, [p, Math.round(10 * worthOf(def, p, fit, rng.next(), rng.next(), fx[t.tid].right)) / 10] as [Pair, number]]; })) : undefined, wax = new Map(TEAMS.map(t => [t.tid, sk ? -sk[t.tid][1] / wayOf(def) : 0.001 * rng.normal()])), like = dayFor(def, Math.max(0, 1 + beside(def.place, g.season)[0]), again, cond.s), base = new Map<Athlete, number>(), first = new Map<string, Athlete>(); for (const a of live(g)) if (a.tid && !g.out[a.id]) { const k = a.tid + a.g, b = first.get(k); if (!b || lost(a) < lost(b)) first.set(k, a); }
    if (def.lvl !== 'IBU' && !show) for (const a of live(g)) if (a.tid) { const o = a.form ?? 0, f = fx[a.tid]; base.set(a, o); a.form = o * (o < 0 ? 1 + f.good : 1 - f.bad) + wax.get(a.tid)! - wins(f, like, first.get(a.tid + a.g) === a); }
    if (show) { const first = def.d === 'TP' ? races(g)[0] : undefined, g0 = first && Object.fromEntries(first.rows.map(r => [r.id, Math.min(45, +(r.t - first.rows[0].t).toFixed(1))])); rows = relay(pairLegs(g), def.d, rng, cond, venue, g0); }   // whoever is further behind starts together after 45 seconds
    else if (DISC[def.d].rel) {
      const at = new Map(TEAMS.map((t, i) => [t.tid, i])), sides = es.map(e => ({ tid: e.id, legs: e.legs })).sort((x, y) => at.get(x.tid)! - at.get(y.tid)!);
      rows = relay(sides, def.d, rng, cond, venue); for (const s of sides) for (const a of new Set(s.legs)) a.starts++;
    } else {
      const f = es.map(e => e.legs[0]), gaps = def.d === 'PU' ? Object.fromEntries(es.map(e => [e.id, e.gap])) : undefined;
      rows = solo(f, def.d, rng, cond, gaps, venue); for (const a of f) a.starts++;
    }
    if (def.lvl !== 'IBU' && !DISC[def.d].rel) { const w = g.athletes[rows[0].id], had = w.car.some(c => c.wins) || g.done.some(r => r.def.lvl === 'WC' && r.rows[0].id === w.id); if (major(def)) tell(g, 'win', `${name(w)} wins ${def.lvl === 'OG' ? 'Olympic' : 'World Championship'} gold in the ${DISC[def.d].name}.`, { id: w.id, tid: w.tid, big: human(g, w.tid) }); else if (!had && g.past.length + (def.date > `${g.season}` ? 1 : 0) > 0 || human(g, w.tid)) tell(g, 'win', `${name(w)} wins the ${DISC[def.d].name} in ${def.place}${!had && g.past.length ? ', a first World Cup win' : ''}.`, { id: w.id, tid: w.tid, big: human(g, w.tid) }); }
    for (const [a, f] of base) a.form = f;
    if (def.lvl === 'IBU') for (const x of rows) delete x.d; else for (const r of g.done.slice(0, -24)) if (r.rows[0].d) { delete r.sk; for (const x of r.rows) delete x.d; }   // details of the latest races only
    if (sk) { g.skis = {}; const T = (g.skt ??= {}); for (const t in sk) { const e = (T[t] ??= [0, 0]); e[0]++; if (sk[t][0] === fit) e[1]++; } } const done: Done = { def, rows, cond, ...(sk && { sk }), ...(top && { odds: top }), ...(def.lvl !== 'IBU' && (def.d === 'MS' || DISC[def.d].rel) && !show && { grid: es.map(e => e.id) }) }; g.done.push(done); g.next++; if (def.d === 'TP') honour(g); if (g.next >= C.length) finish(g); return done;
  });
}
// ------------------------------------------------------------------ the summer
const RACE = (d: RaceDef) => (d.g === 'X' ? '' : d.g === 'M' ? 'Men’s ' : 'Women’s ') + DISC[d.d].name;
function finish(g: Game) {
  const tt = teamTable(g), T = Object.fromEntries(GS.map(x => [x, totals(g, 'WC', x)])), I = Object.fromEntries(GS.map(x => [x, totals(g, 'IBU', x)])), medals: Record<string, string[]> = {}, bigR = g.done.filter(r => major(r.def));
  const tag = bigR[0]?.def.lvl === 'OG' ? 'Olympics' : 'Worlds';
  for (const r of bigR) for (const x of r.rows.slice(0, 3)) for (const id of new Set((x as any).legs as string[] ?? [x.id])) (medals[id] ??= []).push(`${['Gold', 'Silver', 'Bronze'][x.rank - 1]} · ${tag} ${DISC[r.def.d].name}`);
  const DS = ['SP', 'PU', 'IN', 'MS'], by = Object.fromEntries(GS.map(x => [x, Object.fromEntries(DS.map(d => [d, new Map(totals(g, 'WC', x, d).map(z => [z.id, z]))]))])), ti = new Map<string, string[]>(), won = (id: string | undefined, k: string) => { if (id) ti.set(id, [...(ti.get(id) ?? []), k]); };
  for (const x of GS) { won(T[x][0]?.id, 'ALL'); for (const d of DS) won([...by[x][d].values()].find(z => z.pts)?.id, d); won(group(g, x, 'u23').find(z => z.pts)?.id, 'U23'); won(group(g, x, 'o33').find(z => z.pts)?.id, 'O33'); }
  const figs = new Map(GS.flatMap(x => season(g, 'WC', x).map(z => [z.a.id, pack(z)] as const)));
  const way = { M: course(g, 'M'), W: course(g, 'W') }, dr = Object.fromEntries(GS.map(x => [x, Object.fromEntries(DS.map(d => [d, new Map([...by[x][d].keys()].map((id, i) => [id, i + 1]))]))]));
  for (const a of live(g)) { const i = T[a.g].findIndex(x => x.id === a.id), t = T[a.g][i], j = I[a.g].findIndex(x => x.id === a.id);
    a.car.push({ s: g.season, tid: a.tid, rank: i + 1, pts: t?.pts ?? 0, ibu: j + 1, wins: t?.wins ?? 0, pod: t?.pod ?? 0, medals: medals[a.id] ?? [], ...(figs.has(a.id) ? { st: figs.get(a.id) } : {}), ...(t?.pts ? { ds: Object.fromEntries(DS.flatMap(d => { const z = by[a.g][d].get(a.id); return z ? [[d, [z.wins, z.pod, z.pts]]] : []; })), dr: Object.fromEntries(DS.flatMap(d => { const z = by[a.g][d].get(a.id); return z?.pts ? [[d, dr[a.g][d].get(a.id)!]] : []; })), avg: Math.round(way[a.g].avg(a.id) * 10) / 10, ...(way[a.g].led.get(a.id) ? { led: way[a.g].led.get(a.id) } : {}) } : {}), ...(ti.has(a.id) ? { ti: ti.get(a.id) } : {}), ovr: ovr(a), sk: [skiR(a), rangeR(a), shotR(a.prone), shotR(a.stand)] }); }
  const who = (r: Done) => (DISC[r.def.d].rel ? TEAMS.find(t => t.tid === r.rows[0].id)!.name : name(g.athletes[r.rows[0].id]));
  g.past.push({ s: g.season, teams: tt.slice(0, 3).map(t => t.tid), cups: Object.fromEntries(CUPS.slice(1).map(([k]) => [k, teamTable(g, k)[0].tid])), men: T.M.slice(0, 3).map(x => x.id), women: T.W.slice(0, 3).map(x => x.id), ibu: [I.M[0].id, I.W[0].id], ic: Object.fromEntries(GS.map(x => [x, I[x].slice(0, 30).map(z => ({ id: z.id, n: name(g.athletes[z.id]), nat: g.athletes[z.id].nat, pts: z.pts, wins: z.wins, pod: z.pod }))])) as Record<G, any>, big: { name: `${tag} · ${bigR[0]?.def.place}`, gold: bigR.map(r => ({ race: RACE(r.def), who: who(r) })) } });
  g.phase = 'recap'; seal(g);
}
/** A game whose last season ended before these tables were kept: as long as its races are still there, they are written down now. */
export function backfill(g: Game) {
  const p = g.past.at(-1); if (!p || p.s !== g.season || p.ic || !g.done.some(r => r.def.lvl === 'WC')) return;
  p.ic = Object.fromEntries(GS.map(x => [x, totals(g, 'IBU', x).slice(0, 30).map(z => ({ id: z.id, n: name(g.athletes[z.id]), nat: g.athletes[z.id].nat, pts: z.pts, wins: z.wins, pod: z.pod }))])) as NonNullable<Past['ic']>;
  for (const x of GS) { const way = course(g, x), c = (id: string) => g.athletes[id]?.car.find(z => z.s === g.season); for (const z of season(g, 'WC', x)) { const q = c(z.a.id); if (q) { q.st = pack(z); q.avg = Math.round(way.avg(z.a.id) * 10) / 10; const l = way.led.get(z.a.id); if (l) q.led = l; } }
    for (const d of ['SP', 'PU', 'IN', 'MS']) totals(g, 'WC', x, d).forEach((z, i) => { const q = c(z.id); if (q && z.pts) { (q.ds ??= {})[d] = [z.wins, z.pod, z.pts]; (q.dr ??= {})[d] = i + 1; } }); }
}
const RETIRE = [0.02, 0.03, 0.05, 0.08, 0.12, 0.2, 0.3, 0.42, 0.55, 0.7, 0.85];   // from 29
/** The chance that somebody with a team ends the career this summer. */
export const stops = (a: Athlete, season: number) => { const age = ageOf(a, season); return age < 29 ? 0 : RETIRE[Math.min(10, age - 29)] * (lost(a) < 15 ? 0.5 : 1); };
/** Seconds the 21st to 85th best lose in a sprint, measured in the winter of 2026–27. */
const FIELD_LOSES: Record<G, number> = { M: 76, W: 68 };
/** Retirements, a year older, new juniors for the IBU Cup, then draft day. */
export function toDraft(g: Game, legends: Legend[]) {
  if (g.phase !== 'recap') return;
  let order = teamTable(g).reverse().map(t => t.tid);
  withRng(g, rng => {
    for (const a of live(g)) {
      const age = ageOf(a, g.season), p = a.tid ? stops(a, g.season) : (a.hid ?? 0) > 20 && age < 26 ? 0 : age < 24 ? (age > 21 && lost(a) > 104 ? 0.35 : 0) : (age < 26 ? 0.6 : age < 28 ? 0.7 : 0.85) * (lost(a) < 48 ? 0.4 : 1);
      if (rng.chance(p)) { a.gone = g.season; delete a.c2; delete g.req?.[a.id]; everybody(g, () => { if (g.block) g.block = g.block.filter(k => k !== a.id); }); induct(g, a); if (human(g, a.tid) || a.car.some(c => c.rank === 1)) tell(g, 'retire', `${name(a)} retires at ${age}.`, { id: a.id, tid: a.tid, big: human(g, a.tid) }); }
    }
    summer(g, rng);
    order = lottery(g, order, rng);
    for (const a of live(g)) if (a.c2) { a.c = a.c2; delete a.c2; }
    settle(g, (x, w) => {
      const top = [...w].sort((a, b) => a.ski - b.ski).slice(0, 30), wc = best(w).slice(0, 80), C = new Map(w.map(a => [a.id, carry(a, g.season)])), move = (a: Athlete, k: 'ski' | 'range' | 'prone' | 'stand', d: number) => { a[k] += d; a.tal[k] += d; };
      // ratings are relative: 0 is always the average of the 30 best skiers, and an average World Cup field on the range
      for (const k of K4) { const xs = k === 'ski' ? top : wc, d = xs.reduce((s, a) => s + a[k], 0) / xs.length - (k === 'range' ? 0.07 : 0), worse = k === 'ski' || k === 'range' ? d < 0 : d > 0, mean = worse ? xs.reduce((s, a) => s + C.get(a.id)!, 0) / xs.length : 1; for (const a of w) move(a, k, -d * (worse ? C.get(a.id)! / Math.max(0.4, mean) : 1)); }
      // … and the field behind the best keeps its distance, so that a rating means the same in thirty years
      { const five = w.map(a => a.ski).sort((a, b) => a - b).slice(0, 5).reduce((p, v) => p + v / 5, 0), f = five < 0 ? Math.max(0.8, Math.min(1.1, -0.021 / five)) : 1; for (const a of w) if (a.ski < 0) move(a, 'ski', (f - 1) * a.ski); }   // the five quickest: 2.1% ahead of the thirty best
      { const L = best(w).slice(20, 85).map(lost), f = Math.max(0.94, Math.min(1.08, FIELD_LOSES[x] / (L.reduce((s, v) => s + v, 0) / L.length))); for (const a of w) { const l = lost(a); if (l > 0) move(a, 'ski', ((f - 1) * l) / lost({ ski: 1, range: 0, prone: 0, stand: 0, g: x })); } }
      keepElite(w, g.season);
    });
  });
  g.draft = Array.from({ length: ROUNDS * order.length }, (_, i) => ({ n: i + 1, round: Math.floor(i / order.length) + 1, orig: order[i % order.length], tid: '' }));
  for (const p of g.draft) p.tid = g.picks.find(q => q.s === g.season && q.round === p.round && q.orig === p.orig)!.owner;
  clearOffers(g); g.out = {}; g.hurt = {}; g.dead = g.dead.filter(d => d.s > g.season);
  g.phase = 'draft'; g.sum = true; g.lot = 1; delete g.res; setEco(g); takeStock(g); g.big = eligible(g).sort((p, q) => value(p, Y(g), 'me') - value(q, Y(g), 'me')).slice(0, 110).map(a => a.id); callThem(g);
}
/** Whoever is on the clock hears who wants his pick. */
export const startDraft = (g: Game) => { delete g.lot; lotteryNews(g); if (g.phase === 'draft') callThem(g); };
const callThem = (g: Game) => { const t = onClock(g)?.tid; if (human(g, t)) as(g, t, () => callMe(g)); };
/** How many juniors are better, and how many worse, than anybody can see: the late picks who come through, and the early ones who do not. */
const GEM = [0.11, 0.12];
const classSize = () => Math.round(TEAMS.length * 1.25) + 12;   // new juniors of each gender every summer: enough for three rounds, every year alike (42 with 24 teams)
/** Every summer a class of athletes whose careers are over returns as 18–20-year-old juniors; they race the IBU Cup and can be drafted from the age of 20. Nobody repeats the same career exactly: some fall short, some go further. */
function juniors(g: Game, legends: Legend[], rng: Rng, size = classSize(), from = 18) {
  for (const x of GS) {
    const here = new Set(live(g).filter(a => a.g === x).map(name)), left = new Map(Object.values(g.athletes).filter(a => a.gone).map(a => [name(a), a.gone!]));
    // drawn by lot from everybody whose career is over, one from every level, so that no class is all stars and none is empty; whoever has been back before has a smaller chance
    // those far behind come back nearer, or the end of the field gets worse every year; today's athletes are many and most of them far behind, so they come nearer still
    const lv = (L: Legend) => { const l = lost({ ...L, g: x }); return l > 40 ? 40 + (l - 40) * (L.now ? 0.15 : 0.5) : l; };
    const idx = legends.map((_, i) => i).filter(i => { const L = legends[i], n = `${L.first} ${L.last}`; return L.g === x && !here.has(n) && !(L.now && !left.has(n) && g.season < 2033) && !(left.has(n) && g.season - left.get(n)! < 5); }).sort((a, b) => lv(legends[a]) - lv(legends[b]));
    for (let k = 0, N = Math.min(size, idx.length); k < N; k++) {
      const step = idx.slice(Math.floor((k * idx.length) / N), Math.floor(((k + 1) * idx.length) / N)), ws = step.map(i => 1 / (1 + (g.used[i] ?? 0))); let w = rng.next() * ws.reduce((p, v) => p + v, 0), at = 0; while (at < step.length - 1 && (w -= ws[at]) > 0) at++; const i = step[at], L = legends[i];
      g.used[i] = (g.used[i] ?? 0) + 1; const age = from + rng.int(3), late = Math.max(-3, Math.min(3.5, 0.45 * (L.pk - 27) + 0.8 * rng.normal())), o = offPeak(age - late);
      const l = lost({ ...L, g: x }), h = lv(L) / (l || 1);
      const plain = rng.chance(0.35) ? 0.02 * Math.abs(rng.normal()) : 0;   // a famous name is no promise: without these the field would be too deep
      const both = 0.38 * Math.max(-2, Math.min(2, ((x === 'M' ? -0.004 : -0.012) - L.ski * h) / 0.014));   // the talented are often good at both
      const tal: Skill = { ski: L.ski * h + 0.02 + 0.012 * rng.normal() + plain, range: L.range * h + 0.02 * rng.normal(), prone: L.prone * h - 0.05 + both + 0.2 * rng.normal(), stand: L.stand * h - 0.05 + both + 0.2 * rng.normal() };
      const luck = rng.next(), far = lost({ ...tal, g: x }), real = 78 * rng.next() ** 1.15 - 4, hid = luck < GEM[0] ? Math.max(0, far - real) : luck > 1 - GEM[1] ? -(8 + 26 * rng.next()) : 0, better = push({ ...tal, g: x }, hid * 0.2, 0.62);
      const id = `J${g.nid++}`;
      g.athletes[id] = { id, first: L.first, last: L.last, nat: L.nat, g: x, born: g.season + 0.1 - age - rng.next() * 0.95, tid: null, leg: i, cls: g.season, late, starts: 0, car: [], tal: { ski: tal.ski + better.ski, range: tal.range, prone: tal.prone + better.prone, stand: tal.stand + better.stand }, ...(Math.abs(hid) > 5 ? { hid } : {}), ...(hid > 5 ? { real } : {}),
        ski: tal.ski + o.ski + 0.005 * rng.normal(), range: tal.range + o.range, prone: tal.prone + o.prone + 0.08 * rng.normal(), stand: tal.stand + o.stand + 0.08 * rng.normal() };
    }
  }
  const all = live(g).filter(a => a.cls === g.season), top = [...all].sort((a, b) => lost({ ...legends[a.leg!], g: a.g }) - lost({ ...legends[b.leg!], g: b.g })).slice(0, 3).map(name);
  if (top.length === 3) tell(g, 'draft', `${all.length} ${from > 18 ? 'former athletes are back as juniors in' : 'new juniors join'} the IBU Cup, among them ${top[0]}, ${top[1]} and ${top[2]}. ${all.filter(a => ageOf(a, g.season + 1) >= DRAFT_AGE).length} of them are old enough for the next draft.`);
}
/** The first class of a new game: some who have stopped are back from the first day, 19 to 21 years old, so that the first draft is worth it. They are not in a fantasy draft. */
export function firstClass(g: Game, legends: Legend[]) { if (g.season !== 2027 || live(g).some(a => a.leg != null)) return; withRng(g, rng => juniors(g, legends, rng, classSize() - 8, 19)); for (const a of live(g)) if (a.leg != null) a.fat = 0.4; }
/** My team for a relay: whom I chose, in my order. All healthy athletes of the squad may race, the reserves as well; only a leg whose athlete is out, or has raced already that day, gets somebody else. also: who races earlier that day. */
export function mySide(g: Game, d: RaceDef, also: string[] = []): Athlete[] | null {
  const no = busy(g, d); for (const id of also) no.add(id); const ok = GS.flatMap(x => squad(g, g.me, x)).filter(a => !ill(g, a) && !no.has(a.id)), base = side(GS.flatMap(x => starters(g, g.me, x)).filter(a => !no.has(a.id)), d.d, d.g) ?? side(ok, d.d, d.g), o = g.order?.[d.d + d.g]; if (!base || o?.length !== 4) return base;
  const p = pairs(d.d), out: (Athlete | undefined)[] = o.map((id, i) => ok.find(a => a.id === id && a.g === base[i].g)); for (let i = 0; i < 4; i++) if (out[i] && out.some((a, j) => j < i && a === out[i] && !(p && j === i - 2))) out[i] = undefined;
  if (p) { if (!out[2] && out[0]) out[2] = out[0]; if (!out[3] && out[1]) out[3] = out[1]; }
  for (let i = 0; i < 4; i++) if (!out[i]) { if (p && i > 1) { out[i] = out[i - 2]; continue; } const free = best(ok.filter(a => a.g === base[i].g && !out.includes(a))); out[i] = !out.includes(base[i]) ? base[i] : free[0]; } return out.every(Boolean) ? (out as Athlete[]) : base;
}
// ------------------------------------------------------------------ the draft: men and women in one pool
/** Juniors race the IBU Cup first, like a year of college: nobody is drafted younger. */
export const DRAFT_AGE = 20;
/** IBU Cup athletes up to 23 (24 when the next season starts) who have never been on a team. In a fantasy draft: everybody. */
export const eligible = (g: Game) => live(g).filter(a => !a.tid && (g.phase === 'fantasy' ? a.leg == null && squad(g, onClock(g)?.tid ?? '', a.g).length < SQUAD : !a.ex && ageOf(a, Y(g)) <= 24 && ageOf(a, Y(g)) >= DRAFT_AGE));
export const onClock = (g: Game) => g.draft?.find(p => !p.id);
/** What a pick improves: his value against the last athlete the team would otherwise keep. */
function gain(g: Game, tid: string, a: Athlete) {
  if (g.phase === 'fantasy') return -value(a, g.season, tid) - 2 * squad(g, tid, a.g).length; const far = human(g, tid) ? 0 : (styleOf(g, tid).next - 0.35) * 0.55, val = (x: Athlete) => value(x, g.season, tid) + far * (peakGuess(x, g.season, tid) - lost(x));   // a team that starts again waits for the best talent, one that goes all in wants help now
  const v = squad(g, tid, a.g).map(val).sort((p, q) => p - q), z = val(a); return Math.min(95, v[SQUAD - 1] ?? 95) - z + 0.15 * (55 - z); }
/** The next forty of the board as this team sees them: whom it would take once `gone` more have been taken. */
export function sight(g: Game, tid: string, el: Athlete[]): (gone: number) => Athlete | undefined { const xs = el.map(a => [a, gain(g, tid, a)] as const); return gone => { let b: readonly [Athlete, number] | undefined; for (let i = gone; i < xs.length; i++) if (!b || xs[i][1] > b[1]) b = xs[i]; return b?.[0]; }; }
export const boardNow = (g: Game) => { const rank = new Map((g.big ?? []).map((id, i) => [id, i])); return eligible(g).sort((a, b) => (rank.get(a.id) ?? 999) - (rank.get(b.id) ?? 999)).slice(0, 40); };
export const suggest = (g: Game, tid: string) => eligible(g).map(a => [a, gain(g, tid, a)] as const).sort((p, q) => q[1] - p[1])[0]?.[0];
export function pick(g: Game, id?: string) {
  const p = onClock(g); if (!p || (g.phase !== 'draft' && g.phase !== 'fantasy')) return;
  // draft day: somebody further down may want this pick more than its owner
  if (g.phase === 'draft' && !id && !human(g, p.tid) && withRng(g, rng => moveUp(g, p, rng))) { if (human(g, p.tid)) return; }
  clearOffers(g);
  const a = (id && eligible(g).find(x => x.id === id)) || suggest(g, p.tid);
  if (a) { if (g.phase === 'draft') { const i = g.big?.indexOf(a.id) ?? -1; p.v = i < 0 ? 120 : i + 1; } p.id = a.id; a.tid = p.tid; a.ex = true; if (g.phase === 'draft') { a.drafted = { s: g.season, pick: p.n, tid: p.tid }; a.c = { sal: rookieSal(p.n), exp: Y(g) + ROOKIE_YEARS - 1, rk: true }; } else a.fan = { pick: p.n, tid: p.tid }; } else p.id = '-';
  if (onClock(g)) { if (g.phase === 'draft') callThem(g); return; }
  if (g.phase === 'fantasy') return kickOff(g);
  g.past.at(-1)!.draft = g.draft; g.picks = g.picks.filter(q => q.s > g.season); addPicks(g, g.season + 2); g.phase = 'contracts'; g.res = true;
  takeStock(g); withRng(g, rng => aiTrades(g, rng, undefined, 2600, 9)); for (const t of TEAMS) if (!human(g, t.tid)) aiContracts(g, t.tid);
}
/** Computer picks up to the next turn of the player. */
export function draftOn(g: Game, all = false) { while (onClock(g) && (all || !hands(g, onClock(g)!.tid))) pick(g); }
export const freeAgents = (g: Game) => live(g).filter(a => !a.tid && (a.ex || ageOf(a, Y(g)) > 24));
/** Six and six, and under the cap (minimum salaries may always be added). */
export const ready = (g: Game, tid = g.me) => GS.every(x => squad(g, tid, x).length === SQUAD) && capOk(g, tid);
export function nextSeason(g: Game, legends: Legend[]) {
  if (g.phase !== 'market' || !people(g).every(t => ready(g, t))) return;
  for (const t of TEAMS) fill(g, t.tid);
  lastCuts(g);
  g.phase = 'season'; delete g.sum; delete g.lot; delete g.res; g.season++; withRng(g, rng => juniors(g, legends, rng));
  // only now: the pages of the past season still show them all summer; the winners of the IBU Cup stay in the history
  const kept = new Set(g.past.flatMap(p => [...p.ibu, ...p.men, ...p.women])); for (const a of Object.values(g.athletes)) if (a.gone && !a.car.some(c => c.tid || c.rank) && !kept.has(a.id)) delete g.athletes[a.id];
  for (const a of live(g)) a.starts = 0;
  startTraining(g); g.next = 0; newTree(g); g.skis = {}; g.skt = {};
  g.done = []; g.next = 0; g.out = {}; g.hurt = {}; g.draft = undefined; g.log = []; g.bids = []; g.offers = [];
  for (const t of TEAMS) for (const x of GS) setReserve(g, t.tid, x);
  g.board = []; g.lott = undefined; g.star = g.season; g.sheets = []; preview(g); takeStock(g);
}
export { sigm };
/** A new name and new colours for a team; the texts written so far follow. */
export function rebrand(g: Game, tid: string, b: Brand) { const was = TEAMS.find(t => t.tid === tid)!.name; g.own = { ...g.own, [tid]: b }; wear(g.own); renamed(g, was, b.name); }
/** A new manager comes with a team of his own: it takes the place of this one, with its athletes, contracts and picks. */
export function newcomer(g: Game, tid: string, b: Brand, who: string) { wear(g.own); const was = TEAMS.find(t => t.tid === tid)!.name; rebrand(g, tid, b); tell(g, 'sign', `A new team in the league: ${b.name}${who ? ` with ${who}` : ''}, in the place of ${was}.`, { tid, big: true }); }
export function renamed(g: Game, was: string, now: string) { if (was === now) return; const re = new RegExp(`(^|[^\\p{L}\\p{N}])${was.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}])`, 'gu'), f = (s: string) => s.replace(re, (_, x) => x + now); for (const n of g.news) for (const k of Object.keys(n) as (keyof typeof n)[]) if (typeof n[k] === 'string' && (n[k] as string).includes(was)) (n as any)[k] = f(n[k] as string); for (const t of g.trades) t.text = f(t.text); g.log = g.log.map(f); }
