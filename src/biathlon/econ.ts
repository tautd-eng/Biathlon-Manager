// Money and trades: salary cap, contracts, the summer market, trade values. Salaries are shares of the cap.
import { fxOf } from './tree';
import { as, clearOffers, everybody, hands, human, people } from './mates';
import { Athlete, G, Rng, ageOf, lost, offPeak, ovr, shotR, skiR } from './model';
import type { Game } from './game';
import { MAX, SQUAD, START, TEAMS, shape, word } from './teams';
export { MAX } from './teams';
import { Block, blockOf, cares, crowd, leads, mood, powerList, wishOf } from './league';
import { STYLE, WAYS, guard, locked, planOf, restricted, stepien, styleOf } from './office';
import { boardNow, cal, eligible, stops, hash, sight, live, name, potential, tell, peakGuess, fixReserves, squad, value, withRng } from './game';
/** The highest salary (MAX, set with the size of the league) is a quarter of the cap with 24 teams, so that five athletes on it leave enough below the hard cap for the other seven, and 18% with 16, so that six leave enough for the other ten. */
export const MIN = 0.01;
/** All pay goes with the highest salary. */
const part = () => MAX / 0.25;
/** As in the NBA game: free agents of other teams can be signed up to 110% of the cap. Above it, up to the hard cap, only own athletes can be kept, trades made and minimum contracts given. */
export const FA_CAP = 1.1, HARD = 1.5;
/** Money is always shown as a share of the salary cap. */
export const pct = (x: number) => `${+(x * 100).toFixed(1)}%`;
const GS: G[] = ['M', 'W'];
/** The season to be raced next: in the summer that is already the coming one. */
export const Y = (g: Game) => g.season + (g.phase === 'draft' || g.phase === 'contracts' || g.phase === 'market' ? 1 : 0);
const off = (g: G, age: number) => { const z = { ski: 0, range: 0, prone: 0, stand: 0 }; return lost({ ...offPeak(age), g }) - lost({ ...z, g }); };
/** The field gets better every year and carries nobody along: what somebody of 27 and older loses against it besides his own years, in seconds a season (measured over simulated careers). The athletes themselves do not want to hear about it. */
const DRIFT = (age: number) => (age < 24 ? 0 : age < 27 ? 1.5 : age < 31 ? 3.5 : 5);
/** Seconds lost i seasons from now, as this team's scouts see it. */
export function proj(g: Game, a: Athlete, i: number, eye: string) {
  const y = Y(g), age = ageOf(a, y), now = lost(a), pk = age >= 27 ? now - off(a.g, age) : peakGuess(a, y, eye), dev = now - pk - off(a.g, age);
  let slip = 0; if (eye !== 'ask') for (let j = 0; j < i; j++) slip += DRIFT(age + j);
  return pk + off(a.g, age + i) + dev * 0.7 ** i + slip;
}
// ------------------------------------------------------------------ the market
/** What an athlete of this level earns; convex, so one star costs more than two good ones. */
export const worthOf = (g: Game, x: G, l: number) => MIN + g.eco.k * Math.max(0, g.eco.r[x] - l) ** 1.9;
/** The measure behind it: flattens out at 17%. */
const flat = (g: Game, x: G, l: number) => { const w = worthOf(g, x, l); return w / Math.sqrt(1 + (w / (0.1734 * part())) ** 2); };
/** What he is paid: the elite close to the highest salary, then a steep fall: about 18% with a rating of 90, 14% with 85, 7.5% with 80, 3% with 75. */
export const mkt = (g: Game, x: G, l: number) => { const z = Math.min(1, Math.max(0, g.eco.r[x] - l) / Math.max(1, g.eco.r[x] - g.eco.t![x])), s = (z ** 6 / (z ** 6 + 0.128)) * 1.1280000000000001; return MIN + (MAX - MIN) * Math.min(1, 0.92 * s + 0.08 * z); };
/** Set every summer: the scale from the last athlete of a squad to the best three. */
export function setEco(g: Game) {
  const top = Object.fromEntries(GS.map(x => [x, live(g).filter(a => a.g === x).map(lost).sort((p, q) => p - q).slice(0, SQUAD * TEAMS.length)])) as Record<G, number[]>, best = (x: G) => top[x].slice(0, 3).reduce((q, l) => q + l / 3, 0);
  g.eco = { k: 1, r: { M: top.M.at(-1)! + 2, W: top.W.at(-1)! + 2 }, t: { M: best('M'), W: best('W') } };
  let lo = 0, hi = 0.05; for (let i = 0; i < 50; i++) { g.eco.k = (lo + hi) / 2; const sum = GS.reduce((s, x) => s + top[x].reduce((q, l) => q + flat(g, x, l), 0), 0); if (sum > 20.16 * part()) hi = g.eco.k; else lo = g.eco.k; }
}
/** Older saves paid the middle of the field nearly like the elite: every contract keeps its bargain or its excess, on the new scale. */
export function newPay(g: Game) {
  setEco(g); const to = (a: Athlete, sal: number) => { const l = lost(a); return round(mkt(g, a.g, l) * Math.max(0.7, Math.min(1.3, sal / flat(g, a.g, l)))); };
  for (const a of live(g)) { if (a.c && !(a.drafted && a.c.exp <= a.drafted.s + ROOKIE_YEARS)) a.c.sal = to(a, a.c.sal); else if (a.c) a.c.sal = round(Math.min(a.c.sal, Math.max(a.c.sal * 0.75, to(a, a.c.sal)))); if (a.c2) a.c2.sal = to(a, a.c2.sal); }
  for (const d of g.dead) d.sal = round(d.sal * 0.65); g.bids = [];
  for (const t of TEAMS) for (let i = 0; i < 400 && payroll(g, t.tid) > 1; i++) { const a = squad(g, t.tid).filter(z => z.c).reduce((p, z) => (z.c!.sal > p.c!.sal ? z : p)); if (a.c!.sal <= MIN) break; a.c!.sal = round(a.c!.sal - 0.004); }
}
/** The scale went up by a quarter when the hard cap was raised to 150%: running contracts go with it, rookie contracts stay. */
export function morePay(g: Game) {
  setEco(g); const up = (x: number) => round(x * 1.25), rk = (a: Athlete) => !!a.drafted && !!a.c && a.c.exp <= a.drafted.s + ROOKIE_YEARS; let any = false;
  for (const a of live(g)) { if (a.c && !rk(a) && a.c.sal > MIN) { a.c.sal = up(a.c.sal); any = true; } if (a.c2) a.c2.sal = up(a.c2.sal); }
  for (const d of g.dead) d.sal = up(d.sal); for (const s of g.sheets ?? []) s.sal = up(s.sal); g.bids = [];
  if (any) tell(g, 'sign', `Salaries go up by a quarter for everybody. The highest is ${pct(MAX)} of the cap now, and the hard cap stands at ${pct(HARD)}.`, { tid: g.me, big: true });
}
/** The first leagues of sixteen had a highest salary of a fifth of the cap; now six of them fit beside ten others. Everybody goes down by a tenth, so every contract keeps its worth. */
export function lessPay(g: Game) {
  g.fmt!.top = 0.18; shape(g.fmt); setEco(g); const dn = (x: number) => round(x * 0.9);
  for (const a of live(g)) { if (a.c) a.c.sal = dn(a.c.sal); if (a.c2) a.c2.sal = dn(a.c2.sal); }
  for (const d of g.dead) d.sal = dn(d.sal); for (const s of g.sheets ?? []) s.sal = dn(s.sal); for (const b of g.bids) b.sal = dn(b.sal);
  if (g.phase !== 'fantasy') tell(g, 'sign', `Salaries go down by a tenth for everybody. The highest is ${pct(MAX)} of the cap now, so six top contracts fit into a squad of sixteen.`, { tid: g.me, big: true });
}
export const YEARS = [1, 2, 3, 4];
/** What n seasons are worth on average. Whoever is past his best does not get cheaper by signing for longer: he knows what he is worth now and gives way only a little. */
const average = (g: Game, a: Athlete, n: number, from: number) => { const v = Array.from({ length: n }, (_, i) => mkt(g, a.g, proj(g, a, i + from, 'ask'))), m = v.reduce((s, x) => s + x, 0) / n; return m < v[0] ? v[0] - 0.3 * (v[0] - m) : m; };
/** The salary he asks for a contract of n seasons. */
export function ask(g: Game, a: Athlete, n: number) {
  return round(Math.max(MIN, average(g, a, n, 0) * (0.95 + 0.12 * hash(`ask${Y(g)}${a.id}`)) * [1.05, 1, 1, 1.04][n - 1] * (g.phase === 'contracts' ? 1 - fxOf(g, a.tid).ask : 1)));
}
const round = (x: number) => Math.max(MIN, Math.min(MAX, Math.round(x * 200) / 200));   // steps of half a percent
export const payroll = (g: Game, tid: string) => squad(g, tid).filter(a => (a.c?.exp ?? 0) >= Y(g)).reduce((s, a) => s + a.c!.sal, 0) + dead(g, tid);
export const dead = (g: Game, tid: string) => g.dead.filter(d => d.tid === tid && d.s === Y(g)).reduce((s, d) => s + d.sal, 0);
const signed = (g: Game, tid: string, x: G) => squad(g, tid, x).filter(a => (a.c?.exp ?? 0) >= Y(g));
/** Room for free agents of other teams, keeping the minimum salary for every place still empty (besides the one being filled). */
export const room = (g: Game, tid: string, lim = FA_CAP) => lim - payroll(g, tid) - MIN * Math.max(0, GS.reduce((s, x) => s + Math.max(0, SQUAD - signed(g, tid, x).length), 0) - 1);
/** Room to keep one's own athletes: up to the hard cap. */
export const ownRoom = (g: Game, tid: string) => room(g, tid, HARD);
/** His contract ended with this team this summer: it may still go up to the hard cap for him. */
export const isOwn = (g: Game, a: Athlete, tid: string) => a.fa?.s === Y(g) && a.fa.tid === tid;
const roomFor = (g: Game, tid: string, a: Athlete) => (isOwn(g, a, tid) ? ownRoom(g, tid) : room(g, tid));
/** How far a computer team goes to keep an athlete of its own: most for the core, and most of all when it plays for the title. */
const keepRoom = (g: Game, tid: string, a: Athlete) => { const p = planOf(g, tid), z = STYLE[p?.way ?? 'retool']; return room(g, tid, p?.core.includes(a.id) ? z.core : p?.rising.includes(a.id) ? Math.max(1, z.own) : z.own); };
export const expiring = (g: Game, tid: string) => squad(g, tid).filter(a => (a.c?.exp ?? 0) < Y(g));
export const rookieSal = (n: number) => round(0.065 * part() * Math.exp(-(n - 1) / 16) + 0.01);
export const ROOKIE_YEARS = 3;
const put = (g: Game, a: Athlete, tid: string, sal: number, n: number) => { a.tid = tid; a.ex = true; a.c = { sal, exp: Y(g) + n - 1 }; };

/** What letting him go leaves on the books, and for how many seasons: half of the salary for every season left. A fresh draft pick, an ended contract or the minimum costs nothing. */
export const dropCost = (g: Game, a: Athlete) => { const n = a.c && !a.c.rk && a.c.sal > MIN ? Math.max(0, a.c.exp - Y(g) + 1) : 0; return { sal: n ? a.c!.sal / 2 : 0, n }; };
/** Lets an athlete go. Whoever has let him go cannot take him back before the next summer: a contract is not made cheaper that way. */
export function release(g: Game, id: string) {
  const a = g.athletes[id]; if (!a.tid) return;
  { const c = dropCost(g, a); for (let i = 0; i < c.n; i++) g.dead.push({ tid: a.tid, sal: c.sal, s: Y(g) + i, who: name(a) }); if (c.n) a.rl = { s: Y(g), tid: a.tid }; }
  a.tid = null; a.c = undefined; delete a.c2; a.res = a.down = false;
  if (g.req) delete g.req[id]; if (g.block) g.block = g.block.filter(k => k !== id); prune(g);
}
/** Some of the better ones want to hear other offers before they sign anywhere, more so on weak teams and when a star is only the third of his gender. */
export const looksAround = (g: Game, a: Athlete, y = Y(g)) => { if (!a.tid) return false; if (g.req?.[a.id]) return true; if (mkt(g, a.g, proj(g, a, 0, 'ask')) < 0.03) return false; const q = TEAMS.map(t => [t.tid, squad(g, t.tid).slice(0, 5).reduce((s, z) => s + lost(z), 0)] as const).sort((p, z) => p[1] - z[1]).findIndex(z => z[0] === a.tid) / TEAMS.length; return hash(`look${y}${a.id}`) < 0.18 + 0.27 * q + (50 - mood(g, a, q).v) * 0.004 + 0.35 * crowd(g, a).v; };
/** The least somebody would take: a little under what he asks, less room for those who are not happy; nobody tells you. */
export const least = (g: Game, a: Athlete, asked: number) => round(Math.max(MIN, asked * (0.92 + 0.08 * hash(`least${Y(g)}${g.wave}${a.id}`) + (a.tid ? Math.max(-0.02, Math.min(0.03, (55 - mood(g, a).v) * 0.0012)) : 0))));
export const TALKS = 3;
/** We offer our own athlete a salary: yes, no (the third no ends the talks), or nothing when it cannot be paid. ext: during the season, for the time after it. */
export function bargain(g: Game, id: string, n: number, sal: number, ext = false): 'yes' | 'no' | 'end' | 'room' {
  const a = g.athletes[id], asked = ext ? extAsk(g, a, n) : ask(g, a, n), t = a.neg?.s === Y(g) + (ext ? 0.5 : 0) ? a.neg : (a.neg = { s: Y(g) + (ext ? 0.5 : 0), no: 0, last: 0 }); sal = round(sal); if (t.no >= TALKS) return 'end';
  if (sal >= Math.min(asked, least(g, a, asked)) - 1e-9) { if (!(ext ? extend(g, id, n, sal) : resign(g, id, n, sal))) return 'room'; delete a.neg; return 'yes'; }
  t.no++; t.last = sal; return t.no >= TALKS ? 'end' : 'no';
}
export const talksOver = (g: Game, a: Athlete, ext = false) => a.neg?.s === Y(g) + (ext ? 0.5 : 0) && a.neg.no >= TALKS;
export function resign(g: Game, id: string, n: number, sal?: number) { const a = g.athletes[id], s = sal ?? ask(g, a, n); if (looksAround(g, a)) return false; if (!a.tid || a.c && a.c.exp >= Y(g) || s > ownRoom(g, a.tid) + 1e-9 && s > MIN) return false; put(g, a, a.tid, s, n); return true; }
/** What the team is already committed to for the next season. */
export const nextPay = (g: Game, tid: string) => squad(g, tid).reduce((s, a) => s + (a.c2 ? a.c2.sal : a.c && a.c.exp > g.season ? a.c.sal : 0), 0) + g.dead.filter(d => d.tid === tid && d.s === g.season + 1).reduce((s, d) => s + d.sal, 0);
/** What he asks to stay after this season. Those who like it here ask for less. */
export function extAsk(g: Game, a: Athlete, n: number) { return round(average(g, a, n, 1) * (0.97 + 0.12 * hash(`ask${g.season + 1}${a.id}`)) * [1.05, 1, 1, 1.04][n - 1] * (1 + (50 - mood(g, a).v) * 0.0022) * (1 - fxOf(g, a.tid).ask)); }
export function extBlock(g: Game, a: Athlete): string | null { return g.phase !== 'season' || a.tid !== g.me || a.c2 || !a.c || a.c.exp !== g.season ? 'No talks now.' : looksAround(g, a, g.season + 1) ? (g.req?.[a.id] ? 'Wants to leave and will not talk.' : crowd(g, a).v > 0.3 ? `Wants to hear other offers in the summer first: as one of the two best ${a.g === 'W' ? 'women' : 'men'} of a team ${a.g === 'W' ? 'she' : 'he'} would race every mixed relay.` : 'Wants to hear other offers in the summer first.') : null; }
export function extend(g: Game, id: string, n: number, sal?: number) { const a = g.athletes[id], s = sal ?? extAsk(g, a, n); if (extBlock(g, a) || nextPay(g, g.me) + s > HARD + 1e-9) return false; a.c2 = { sal: s, exp: g.season + n }; tell(g, 'sign', `${name(a)} stays with ${teamName(g.me)} until ${a.c2.exp}: ${pct(s)} of the cap.`, { id, tid: g.me }); return true; }
/** First contracts of a new game, spread over the next four seasons and scaled into the cap. */
export function firstContracts(g: Game, rng: Rng) {
  for (const t of TEAMS) { const q = squad(g, t.tid); for (const a of q) { const n = 1 + rng.int(ageOf(a, g.season) > 31 ? 2 : 4); a.c = { sal: ask(g, a, n) * (0.88 + 0.2 * rng.next()), exp: g.season + n - 1 }; }
    const s = q.reduce((p, a) => p + a.c!.sal, 0), f = Math.min(1, 0.97 / s); for (const a of q) a.c!.sal = round(a.c!.sal * f); while (payroll(g, t.tid) > 1) { const a = q.reduce((p, z) => (z.c!.sal > p.c!.sal ? z : p)); a.c!.sal = round(a.c!.sal - 0.004); } }
}
const wantYears = (a: Athlete, g: Game) => { const age = ageOf(a, Y(g)); return age > 32 ? 1 : age > 29 ? 2 : 3; };
/** A team without a manager settles its ended contracts and cuts down to six and six. */
export function aiContracts(g: Game, tid: string) {
  const v = (a: Athlete) => proj(g, a, 0, tid) * 0.75 + proj(g, a, 2, tid) * 0.25;
  for (const x of GS) { const q = signed(g, tid, x).sort((a, b) => v(a) - v(b)); for (const a of q.splice(SQUAD)) release(g, a.id); }
  for (const a of expiring(g, tid).sort((p, q) => v(p) - v(q))) {
    if (looksAround(g, a)) continue;
    const q = signed(g, tid, a.g).sort((p, z) => v(p) - v(z)), n = wantYears(a, g), s = ask(g, a, n);
    if (q.length >= SQUAD && v(q[SQUAD - 1]) > v(a) + 8 && q[SQUAD - 1].c!.sal < 0.035) release(g, q[SQUAD - 1].id); else if (q.length >= SQUAD) continue;
    if (!human(g, tid) && (planOf(g, tid)?.way === 'tank' || planOf(g, tid)?.way === 'rising') && ageOf(a, Y(g)) >= 30 && s > 0.04) continue;   // a team that waits lets the veterans go
    if (s <= (human(g, tid) ? ownRoom(g, tid) : keepRoom(g, tid, a)) && worthOf(g, a.g, proj(g, a, 0, tid)) > s * 0.8) put(g, a, tid, s, n);
  }
}
/** Who has to go when nobody is let go by hand: too many under contract, the least useful now and in two years. Never by today's form alone, or a fresh draft pick would be the first. */
export function surplus(g: Game, tid: string): Athlete[] { const v = (a: Athlete) => proj(g, a, 0, tid) * 0.6 + proj(g, a, 2, tid) * 0.4; return GS.flatMap(x => signed(g, tid, x).sort((p, q) => v(p) - v(q)).slice(SQUAD)); }
/** What an offer may cost when somebody has to make room for the new one: half of a released salary stays on the books. */
export const roomWith = (g: Game, tid: string, up?: string, a?: Athlete | null) => { const c = up ? g.athletes[up]?.c : undefined; return (a ? roomFor(g, tid, a) : room(g, tid)) + (c ? c.sal * (c.sal > MIN ? 0.5 : 1) : 0); };
/** Ended contracts leave, squads above six and six are cut, the market opens. */
export function openMarket(g: Game) { for (const t of TEAMS) { if (human(g, t.tid)) for (const a of surplus(g, t.tid)) release(g, a.id); for (const a of expiring(g, t.tid)) { a.fa = { s: Y(g), tid: t.tid, ...(restricted(a, t.tid, a.c?.exp) && mkt(g, a.g, proj(g, a, 0, 'ask')) >= 0.02 ? { r: true } : {}) }; a.tid = null; a.c = undefined; if (g.req) delete g.req[a.id]; a.res = a.down = false; } for (const a of squad(g, t.tid)) if (a.c) delete a.c.rk; } g.signs = []; g.phase = 'market'; g.wave = 1; g.bids = []; clearOffers(g); everybody(g, me => { g.sheets = []; g.block = (g.block ?? []).filter(k => g.athletes[k]?.tid === me); }); }
export const WAVES = 3;
/** How far below his price an athlete goes as the summer passes. */
/** This team has let him go for money this year. */
export const cutBy = (g: Game, a: Athlete, tid: string) => a.rl?.tid === tid && a.rl.s === Y(g);
export const softer = (w: number) => [1, 0.85, 0.7, 0.5][w - 1] ?? 0.5;
export const pool = (g: Game) => live(g).filter(a => !a.tid && (a.ex || ageOf(a, Y(g)) > 24));
export const floorAsk = (g: Game, a: Athlete, n: number) => round(ask(g, a, n) * softer(g.wave));
function aiBids(g: Game, tid: string, rng: Rng) {
  const Z = styleOf(g, tid), free = human(g, tid) ? room(g, tid) : room(g, tid, Z.fa), fa = pool(g), lim = (a: Athlete) => (isOwn(g, a, tid) ? Math.max(free, human(g, tid) ? ownRoom(g, tid) : keepRoom(g, tid, a)) : free), see = (a: Athlete) => (1 - Z.next) * proj(g, a, 0, tid) + Z.next * proj(g, a, 2, tid);
  for (const x of GS) { const q = signed(g, tid, x), need = SQUAD - q.length;
    if (need <= 0) {   // money left: replace the weakest with somebody clearly better
      if (free < 0.1) continue; const w = q.sort((a, b) => proj(g, b, 0, tid) - proj(g, a, 0, tid))[0], lw = proj(g, w, 0, tid), room2 = free + w.c!.sal * (w.c!.sal > MIN ? 0.5 : 1);
      const o = fa.filter(a => a.g === x && proj(g, a, 0, tid) < lw - 7).map(a => { const n = wantYears(a, g); return { a, n, s: floorAsk(g, a, n), v: proj(g, a, 0, tid) + 4 * rng.normal() }; }).filter(o => o.s <= room2).sort((p, q) => p.v - q.v)[0];
      if (o) g.bids.push({ tid, id: o.a.id, sal: round(Math.min(room2, o.s * (1 + 0.1 * rng.next()))), n: o.n, up: w.id }); continue; }
    const list = fa.filter(a => a.g === x).map(a => { const n = wantYears(a, g), s = floorAsk(g, a, n); return { a, n, s, v: worthOf(g, x, see(a)) - 0.75 * s + 0.012 * rng.normal() }; }).filter(o => o.s <= lim(o.a)).sort((p, q) => q.v - p.v).slice(0, need + 1);
    for (const o of list) { const s = round(Math.min(Math.max(MIN, lim(o.a)), o.s * (1 + 0.12 * rng.next() + (o.s > 0.05 ? 0.3 * Math.max(0, free - o.s) * rng.next() : 0)))); g.bids.push({ tid, id: o.a.id, sal: s, n: o.n }); } }
}
/** The teams by strength, the best first: the five best athletes of each. */
export const strongest = (g: Game) => { const v = new Map(TEAMS.map(t => [t.tid, squad(g, t.tid).slice(0, 5).reduce((s, a) => s + lost(a), 0)])); return [...v].sort((a, b) => a[1] - b[1]).map(x => x[0]); };
// ------------------------------------------------------------------ why somebody signs where
/** What a team is worth to him beside the money, in parts of the salary: winning, his place there, the old team. */
export function pull(g: Game, a: Athlete, tid: string, ranks: string[], up?: string): { star: number; p: [number, number, number, number]; at: number; pos: number; yrs: number; own: number } {
  const w = cares(g, a), m = Math.max(0.7, w[1]), at = ranks.indexOf(tid) + 1, pos = signed(g, tid, a.g).filter(z => z.id !== up && z.id !== a.id && lost(z) < lost(a)).length + 1, old = a.fa?.s === Y(g) && a.fa.tid === tid; let yrs = 0; if (old) for (const c of [...a.car].reverse()) if (c.tid === tid) yrs++; else break;
  const own = [...signed(g, tid, 'W'), ...signed(g, tid, 'M')].filter(z => z.id !== a.id && z.id !== up && z.nat === a.nat).length;
  // a star looks for a team where he is one of the two best of his gender: they race the mixed relay, the best one goes to the star event
  const star = ovr(a) >= 84 && leads(g, a, tid) >= (TEAMS.length - 1) / 2 ? (pos === 1 ? 0.022 : pos === 2 ? 0.014 : -0.016) : 0;
  return { star, p: [((0.5 - (at - 1) / (TEAMS.length - 1)) * 0.05 * w[0]) / m, (((pos <= START ? 0.008 : ageOf(a, Y(g)) < 25 ? -0.006 : -0.014) + star) * w[2]) / m, old ? ((0.012 + 0.003 * Math.min(4, yrs)) * w[3]) / m : 0, (0.006 * Math.min(3, own)) / m], at, pos, yrs, own };
}
/** One offer as he saw it. p: winning, his place, the old team, countrymen, personal feeling (in parts of the salary); no: why it did not count. */
export interface Choice { t: string; s: number; n: number; p?: [number, number, number, number, number]; at?: number; pos?: number; own?: number; no?: string; /** he looks for a place among the two best */ st?: 1 }
/** A signing of this summer with everything he could choose from. w: the round, 0 = after the rounds. m: the team whose offer was matched. */
export interface Signing { id: string; t: string; s: number; n: number; w: number; why: string; of: Choice[]; m?: string }
const she = (a: Athlete) => (a.g === 'W' ? ['she', 'her', 'her'] : ['he', 'his', 'him']), nth = (n: number) => `${n}${n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`, tn = (t: string) => TEAMS.find(z => z.tid === t)!.name, off2 = (v: number) => pct(Math.max(0.001, Math.abs(v)));
/** The choice in a sentence or two: what spoke for this team against the next best offer. */
function because(a: Athlete, of: Choice[], yrs: number): string {
  const [b, c] = of.filter(o => !o.no), [He, his] = [a.g === 'W' ? 'She' : 'He', she(a)[1]]; if (!c) return of.length > 1 ? `The only one of ${of.length} offers that counted.` : 'The only offer.';
  const d = [0, 1, 2, 3, 4].map(i => b.p![i] - c.p![i]), more = b.s - c.s, top = Math.max(...of.filter(o => !o.no).map(o => o.s)), say = [
    `${tn(b.t)} are the ${nth(b.at!)} strongest team, ${tn(c.t)} the ${nth(c.at!)}`, b.pos! <= START && c.pos! > START ? `${she(a)[0]} would race in the first ${word(START)} there, at ${tn(c.t)} only be a reserve` : b.st && b.pos! < c.pos! && b.pos! < 3 ? `${she(a)[0]} would be the ${b.pos === 1 ? 'best' : 'second best'} of the ${a.g === 'W' ? 'women' : 'men'} there and ${c.pos! > 2 ? 'race the mixed relay' : 'go to the star event'}, at ${tn(c.t)} only the ${nth(c.pos!)}` : `${his} place in the team is better there`, b.p![2] > 0 ? `it is ${his} old team${yrs > 1 ? `, after ${yrs} seasons` : ''}` : '', `${she(a)[0]} finds ${b.own} ${b.own === 1 ? 'teammate' : 'teammates'} from ${his} own country there`, `${she(a)[0]} simply felt better there`], good = [0, 1, 2, 3, 4].filter(i => d[i] > 0.002 && say[i] && !(i === 1 && b.pos! <= START === c.pos! <= START && !(b.st && b.pos! < c.pos! && b.pos! < 3))).sort((p, q) => d[q] - d[p]);
  const words = (good.length > 1 ? good.filter(i => i < 4) : good).slice(0, 2).map(i => say[i]).join(', and ');
  if (b.s >= top - 1e-9) return more > 0.0005 ? `The highest of ${of.filter(o => !o.no).length} offers, ${off2(more)} of the cap above ${tn(c.t)}, the next best.${more / b.s < 0.03 && words ? ` Also, ${words}.` : ''}` : `As much money as from ${tn(c.t)}, but ${words || 'it was very close'}.`;
  return `${He} left ${off2(top - b.s)} of the cap on the table: ${words || 'it was very close'}.`;
}
/** Kept for the summer and the season after it. */
const noted = (g: Game, x: Signing) => { (g.signs ??= []).push(x); };
/** What a free agent will look at when he gets our offer: for the page, in words. */
export function offerFacts(g: Game, a: Athlete, sal: number, n: number): string[] {
  const at = strongest(g).indexOf(g.me) + 1, she = a.g === 'W' ? 'she' : 'he', her = a.g === 'W' ? 'her' : 'his', ask0 = floorAsk(g, a, n), able = TEAMS.filter(t => t.tid !== g.me && signed(g, t.tid, a.g).length < SQUAD && roomFor(g, t.tid, a) >= sal - 1e-9).length, old = a.fa?.s === Y(g) ? a.fa.tid : null, out: string[] = [];
  out.push(sal < ask0 - 1e-9 ? (sal < ask0 * 0.92 - 1e-9 ? `That is far under the price: ${she} will not take it.` : `You offer ${pct(ask0 - sal)} less than ${she} asks. ${she === 'she' ? 'She' : 'He'} may take it if nobody offers more, or turn it down.`) : sal > ask0 + 1e-9 ? `You offer ${pct(sal - ask0)} more than ${she} asks.` : `This is exactly what ${she} asks: a clearly higher offer wins.`);
  out.push(able ? `${able} other ${able === 1 ? 'team has' : 'teams have'} a free place and room for this salary.` : 'No other team with a free place has room for this salary.');
  const u = signed(g, g.me, a.g).length >= SQUAD ? signed(g, g.me, a.g).sort((p, q) => lost(q) - lost(p))[0]?.id : undefined, z = pull(g, a, g.me, strongest(g), u), pm = (v: number) => `${v >= 0 ? 'counts like' : 'costs you'} ${off2(sal * v)} of the cap${v >= 0 ? ' more' : ''}`;
  out.push(`${she === 'she' ? 'She' : 'He'} cares most about ${wishOf(g, a)}.`);
  out.push(`Your team is the ${nth(at)} strongest of ${TEAMS.length}: ${pm(z.p[0])}.`);
  out.push(`${z.star ? `${she === 'she' ? 'She' : 'He'} would be your ${z.pos === 1 ? 'best' : `${nth(z.pos)} best`} ${a.g === 'W' ? 'woman' : 'man'}${z.pos < 3 ? ' and race the mixed relay' : ' and hardly race the mixed relay'}` : z.pos <= START ? `${she === 'she' ? 'She' : 'He'} would be among your first ${word(START)}` : `${she === 'she' ? 'She' : 'He'} would only be a reserve with you`}: ${pm(z.p[1])}.`);
  if (z.own) out.push(`${z.own} of your team ${z.own === 1 ? 'comes' : 'come'} from ${her} country: ${pm(z.p[3])}.`);
  if (old) out.push(old === g.me ? `${she === 'she' ? 'She' : 'He'} knows your team: ${pm(z.p[2])}.` : a.fa!.r ? `Restricted: ${teamName(old)} may match your offer and keep ${a.g === 'W' ? 'her' : 'him'}.` : `${teamName(old)}, ${her} old team, has a small plus.`);
  if (g.wave < WAVES) out.push(`Next round ${she} would ask ${pct(round(ask(g, a, n) * softer(g.wave + 1)))}, if nobody signs ${a.g === 'W' ? 'her' : 'him'} now.`);
  return out;
}
/** Everyone answers his offers, the best athletes first. Money counts most, then the team, his place in it and the old team, as much as he cares about each. */
export function runWave(g: Game, auto = false) {
  if (g.phase !== 'market' || g.wave > WAVES) return; everybody(g, () => { g.log = []; g.sheets = []; }); const man = (t: string | null | undefined): t is string => hands(g, t) && !(auto && t === g.me), say = (t: string, x: string) => as(g, t, () => { g.log.push(x); });
  withRng(g, rng => {
    for (const t of TEAMS) if (!man(t.tid)) aiBids(g, t.tid, rng);
    const ranks = strongest(g);
    for (const id of [...new Set(g.bids.map(b => b.id))].sort((p, q) => lost(g.athletes[p]) - lost(g.athletes[q]))) {
      const a = g.athletes[id]; if (a.tid) continue;
      const all = g.bids.filter(b => b.id === id), no = (b: Game['bids'][number]) => (cutBy(g, a, b.tid) ? 'let go by you this year' : b.sal < (human(g, b.tid) ? least(g, a, floorAsk(g, a, b.n)) : floorAsk(g, a, b.n)) - 1e-9 ? 'too little' : !(b.up ? g.athletes[b.up].tid === b.tid : signed(g, b.tid, a.g).length < SQUAD) ? 'squad was full by then' : b.sal <= roomFor(g, b.tid, a) + (b.up ? g.athletes[b.up].c!.sal * (g.athletes[b.up].c!.sal > MIN ? 0.5 : 1) : 0) + 1e-9 || b.sal <= MIN ? '' : 'no money left by then');
      const seen = all.map(b => { const z = pull(g, a, b.tid, ranks, b.up), f = 0.006 * rng.normal(); return { b, no: no(b), z, f, v: b.sal * (1 + z.p[0] + z.p[1] + z.p[2] + z.p[3] + f) }; }), ok = seen.filter(z => !z.no).sort((p, q) => q.v - p.v), mine = people(g).filter(t => all.some(b => b.tid === t)), of: Choice[] = [...ok, ...seen.filter(z => z.no)].map(({ b, no, z, f }) => ({ t: b.tid, s: b.sal, n: b.n, ...(no ? { no } : { p: [...z.p, f].map(q => Math.round(q * 1e4) / 1e4) as [number, number, number, number, number], at: z.at, pos: z.pos, own: z.own, ...(z.star ? { st: 1 as const } : {}) }) }));
      if (!ok.length) { for (const me of mine) { const m = g.bids.find(b => b.id === id && b.tid === me)!; say(me, `${name(a)} did not take your offer: ${m.sal < least(g, a, floorAsk(g, a, m.n)) - 1e-9 ? `${pct(m.sal)} is too little, ${pct(floorAsk(g, a, m.n))} was the price for ${m.n} ${m.n > 1 ? 'years' : 'year'}` : signed(g, me, a.g).length >= SQUAD && !(m.up && g.athletes[m.up].tid === me) ? 'your squad was full by then' : 'after your other signings the money was no longer there'}.`); } continue; } if (human(g, ok[0].b.tid) && ok[0].b.up) say(ok[0].b.tid, `${name(g.athletes[ok[0].b.up])} makes room and leaves ${teamName(ok[0].b.tid)}.`);
      const { b } = ok[0], text = because(a, of, ok[0].z.yrs), why = (me: string) => { const ours = of.find(z => z.t === me); return !man(me) ? '' : ` ${ours!.no ? `Your offer did not count: ${ours!.no}. ` : ''}${text}`; }, home = a.fa?.r && a.fa.s === Y(g) && a.fa.tid !== b.tid ? a.fa.tid : null, note = (t: string, m?: string) => noted(g, { id, t, s: b.sal, n: b.n, w: g.wave, why: text, of, ...(m && { m }) });
      // a restricted free agent: his old team may match the offer
      if (home && !man(home) && signed(g, home, a.g).length < SQUAD && b.sal <= (human(g, home) ? ownRoom(g, home) : keepRoom(g, home, a)) && (planOf(g, home)?.core.includes(id) || planOf(g, home)?.rising.includes(id) || worthOf(g, a.g, proj(g, a, 1, home)) > b.sal * 1.05)) { put(g, a, home, b.sal, b.n); note(home, b.tid); for (const me of mine) say(me, `${teamName(home)} match the offer of ${teamName(b.tid)} and keep ${name(a)}: ${pct(b.sal)} of the cap, ${b.n} ${b.n > 1 ? 'years' : 'year'}.`); continue; }
      if (b.up) release(g, b.up); put(g, a, b.tid, b.sal, b.n); a.lk = `${Y(g) - 1}-12-15`; note(b.tid);
      if (man(home)) { as(g, home, () => { (g.sheets ??= []).push({ id, tid: b.tid, sal: b.sal, n: b.n }); }); say(home, `${name(a)} has an offer from ${teamName(b.tid)}: ${pct(b.sal)} of the cap, ${b.n} ${b.n > 1 ? 'years' : 'year'}. You can match it.`); continue; }
      for (const me of mine) say(me, `${name(a)} signs with ${TEAMS.find(t => t.tid === b.tid)!.name}: ${pct(b.sal)} of the cap, ${b.n} ${b.n > 1 ? 'years' : 'year'}.${why(me)}`);
    }
    g.bids = []; g.wave++;
    if (g.wave > WAVES) for (const t of [...ranks].reverse()) if (!man(t)) fill(g, t);
  });
}
export interface Sheet { id: string; tid: string; sal: number; n: number }
/** What stands in the way of matching an offer, or null. */
export function matchBlock(g: Game, s: Sheet, out?: string): string | null { const a = g.athletes[s.id], o = out ? g.athletes[out] : undefined, full = signed(g, g.me, a.g).length >= SQUAD; if (a.tid !== s.tid) return 'Too late.'; if (full && (!o || o.tid !== g.me || o.g !== a.g)) return 'Your squad is full: somebody has to leave.'; const r = ownRoom(g, g.me) + (full && o?.c ? o.c.sal * (o.c.sal > MIN ? 0.5 : 1) : 0); return s.sal > r + 1e-9 ? `Over the hard cap of ${pct(HARD)}.` : null; }
/** Matching: he stays with us for what the other team offered. */
export function match(g: Game, s: Sheet, out?: string): boolean { if (matchBlock(g, s, out)) return false; const a = g.athletes[s.id]; if (signed(g, g.me, a.g).length >= SQUAD) release(g, out!); put(g, a, g.me, s.sal, s.n); delete a.lk; { const z = g.signs?.find(q => q.id === s.id); if (z) { z.m = z.t; z.t = g.me; } } g.sheets = (g.sheets ?? []).filter(z => z.id !== s.id); tell(g, 'sign', `${teamName(g.me)} match the offer of ${teamName(s.tid)}: ${name(a)} stays for ${pct(s.sal)} of the cap.`, { id: a.id, tid: g.me }); if (g.wave > WAVES) fill(g, s.tid); return true; }
/** Late signing without rivals: at his lowest price, or for the minimum when nobody else fits under the cap. */
export const latePrice = (g: Game, a: Athlete) => round(ask(g, a, 1) * 0.35);
export function signLate(g: Game, tid: string, id: string) { const a = g.athletes[id], s = latePrice(g, a); if (a.tid || cutBy(g, a, tid) || signed(g, tid, a.g).length >= SQUAD || s > MIN && s > roomFor(g, tid, a) + 1e-9) return false; put(g, a, tid, s, 1); late(g, a, tid); return true; }
const late = (g: Game, a: Athlete, tid: string) => { if (g.phase === 'market') noted(g, { id: a.id, t: tid, s: a.c!.sal, n: 1, w: 0, of: [], why: `Without a team after the rounds, ${she(a)[0]} took the free place at ${tn(tid)} for one year and about a third of the first price.` }); };
export function fill(g: Game, tid: string) {
  for (const x of GS) while (signed(g, tid, x).length < SQUAD) {
    const list = pool(g).filter(a => a.g === x).sort((a, b) => proj(g, a, 0, tid) - proj(g, b, 0, tid)); let done = false;
    for (const a of list) if (signLate(g, tid, a.id)) { done = true; break; }
    if (!done) { const a = list.at(-1); if (!a) break; put(g, a, tid, MIN, 1); late(g, a, tid); }
  }
}
/** The last look before the season: a computer team lets go of somebody it no longer believes in when a clearly better one is still without a team. */
export function lastCuts(g: Game) {
  const y = Y(g), memo = new Map<string, number>(), val = (a: Athlete, eye: string) => { const k = a.id + eye; let v = memo.get(k); if (v === undefined) memo.set(k, (v = value(a, y, eye))); return v; };
  const weak = (t: string, x: G) => signed(g, t, x).filter(a => a.c!.sal < 0.03 && !g.req?.[a.id]).sort((p, q) => val(q, t) - val(p, t))[0];
  for (const x of GS) { const low = new Map(TEAMS.filter(t => !human(g, t.tid)).map(t => [t.tid, { a: weak(t.tid, x), r: room(g, t.tid) }]));
    for (let n = 0; n < TEAMS.length * 2; n++) {
      const free = pool(g).filter(a => a.g === x).sort((p, q) => val(p, 'x') - val(q, 'x')).slice(0, 12); let best: [number, Athlete, Athlete] | null = null;
      for (const [t, { a, r }] of low) { if (!a) continue; const most = r + (a.c!.sal > MIN ? a.c!.sal / 2 : MIN), f = free.find(z => z.fa?.tid !== t && latePrice(g, z) <= Math.max(MIN, most)), d = f ? val(a, t) - val(f, 'x') : 0; if (f && d > 12 && (!best || d > best[0])) best = [d, a, f]; }
      if (!best) break; const t = best[1].tid!; release(g, best[1].id); if (!signLate(g, t, best[2].id)) fill(g, t); low.set(t, { a: weak(t, x), r: room(g, t) });
    } }
}
/** Older saves have five of each gender: every team gets a sixth, one after another, on the lowest salary until the season ends. */
export function sixth(g: Game) {
  for (const x of GS) for (let r = 0; r < SQUAD; r++) for (const t of [...TEAMS].sort((a, b) => hash(`six${a.tid}`) - hash(`six${b.tid}`))) { if (signed(g, t.tid, x).length >= SQUAD || squad(g, t.tid, x).length >= SQUAD) continue; const a = pool(g).filter(z => z.g === x).sort((p, q) => value(p, Y(g), 'x') - value(q, Y(g), 'x'))[0]; if (!a) return; put(g, a, t.tid, MIN, 1); a.res = a.down = true; if (t.tid === g.me) tell(g, 'sign', `Teams may have six women and six men now: ${name(a)} joins ${teamName(g.me)}.`, { id: a.id, tid: g.me, big: true }); }
  for (const t of TEAMS) for (const x of GS) fixReserves(g, t.tid, x);
}
export const capOk = (g: Game, tid: string) => payroll(g, tid) <= HARD + MIN * SQUAD;

// ------------------------------------------------------------------ trades
export interface PickAsset { s: number; round: number; orig: string; owner: string }
export interface Offer { from: string; gives: string[]; wants: string[]; ev: string; /** made by the manager of another team */ hu?: 1 }
export const pickKey = (p: PickAsset) => `p:${p.s}:${p.round}:${p.orig}`;
export const isPick = (k: string) => k.startsWith('p:');
export const pickOf = (g: Game, k: string) => g.picks.find(p => pickKey(p) === k);
export const teamName = (t: string) => TEAMS.find(x => x.tid === t)!.name;
export const assetName = (g: Game, k: string) => { if (!isPick(k)) return name(g.athletes[k]); const p = pickOf(g, k)!; return `${p.s} round ${p.round} pick${p.orig !== p.owner ? ` (${teamName(p.orig)})` : ''}`; };
/** Picks a team can trade now (those already used on draft day are gone). */
export const picksOf = (g: Game, tid: string) => g.picks.filter(p => p.owner === tid && !g.draft?.some(d => d.id && p.s === g.season && d.round === p.round && d.orig === p.orig));
/** All squads and the order of strength, read once for many questions in a row. */
export interface Ctx { sq: Map<string, Athlete[]>; rank: Map<string, number>; g: Game; /** what this summer's juniors are worth to a team, the best still there first */ cls?: Map<string, number[]>; board?: Athlete[]; /** what somebody brings today, and the whole of a team */ now?: Map<string, number> }
export function ctxOf(g: Game): Ctx {
  const sq = new Map<string, Athlete[]>(TEAMS.map(t => [t.tid, []])); for (const a of live(g)) if (a.tid) sq.get(a.tid)!.push(a);
  const s = [...sq].map(([t, q]) => [t, q.map(lost).sort((a, b) => a - b).slice(0, SQUAD).reduce((x, y) => x + y, 0)] as const).sort((a, b) => a[1] - b[1]);
  return { g, sq, rank: new Map(s.map((x, i) => [x[0], i])) };
}
/** Whether a team thinks of this season or of the next ones is in its plan; for the player his place says it. */
const patience = (c: Ctx, tid: string) => !human(c.g, tid) ? styleOf(c.g, tid).wait : 0.7 + 0.25 * c.rank.get(tid)! / (TEAMS.length - 1);
/** What an athlete brings in points, in caps: steeper than the pay (the best of the world bring ten times the points of the fortieth, for three times the money). */
export const sport = (w: number) => { const z = Math.min(0.5, w); return 0.35 * z + 0.65 * 0.47 * (z / 0.47) ** 1.8; };
/** A team far below the cap has no reason to give somebody good away only because he is well paid: money begins to hurt from about 70% on, and in full at the cap. */
const spare = (pay = 1) => 0.45 + 0.55 * Math.min(1, Math.max(0, (pay - 0.7) / 0.3));
/** How much of the winter is still to come, and in how many events. */
let restKey = '', restNow = { part: 1, ev: 10 };
const restOf = (g: Game) => { const k = `${g.season}/${g.next}/${g.done.length}`; if (k !== restKey) { restKey = k; const C = cal(g).filter(d => d.lvl !== 'IBU' && d.lvl !== 'STAR'), R = C.filter(d => d.n >= g.next); restNow = { part: C.length ? R.length / C.length : 0, ev: new Set(R.map(d => d.ev)).size }; } return restNow; };
/** Worth of an athlete with his contract: what he is worth each season against what he is paid; what he gets above the market could have paid for somebody else, and nobody takes that over for nothing. During the winter only what is left of it counts, and an injured one brings nothing until he is back. */
export function tradeValue(g: Game, a: Athlete, tid: string, d = 0.85) {
  const n = ((a.c2 ?? a.c)?.exp ?? 0) - Y(g) + 1, k = (a.c?.exp ?? 0) - Y(g) + 1, p = human(g, tid) ? undefined : planOf(g, tid), money = human(g, tid) ? 0.360 : STYLE[p?.way ?? 'retool'].money * spare(p?.pay); let v = 0, left = 1; const rest = g.phase === 'season' ? restOf(g) : null, fit = rest ? 1 - Math.min(1, (g.out[a.id] ?? 0) / Math.max(1, rest.ev)) : 1, here = rest ? 0.3 + 0.7 * rest.part : 1;
  for (let i = 0; i < Math.max(1, n); i++) { const l = proj(g, a, i, tid), w = sport(worthOf(g, a.g, l)), pay = n <= 0 ? 0 : (i < k ? a.c! : a.c2!).sal, waste = 0.5 * Math.max(0, pay - 1.15 * mkt(g, a.g, l)); if (i) left *= 1 - stops(a, Y(g) + i - 1); v += left * d ** i * (n <= 0 ? 0.25 * w : i ? w - money * pay - waste : (w * fit - money * pay - waste) * here); }
  // his own team may keep him when the contract ends: a star in his last season is worth more than that season
  for (let i = Math.max(1, n); n > 0 && i < 3; i++) { const l = proj(g, a, i, tid); left *= 1 - stops(a, Y(g) + i - 1); v += left * d ** i * (ageOf(a, Y(g)) + i > 33 ? 0.2 : 0.45) * Math.max(0, sport(worthOf(g, a.g, l)) - money * mkt(g, a.g, l)); }
  return v;
}
const pickWorth = (slot: number) => (0.33 * Math.exp(-slot / 6.5) + 0.002) * part();
/** What a team sees in the juniors of this summer, one after another, each on the pay of the pick that takes him. */
function classOf(g: Game, tid: string, d: number, c: Ctx) { const m = (c.cls ??= new Map()); let v = m.get(tid); if (!v) { const el = (c.board ??= g.phase === 'draft' && g.big ? boardNow(g) : eligible(g).map(a => [a, value(a, Y(g), 'x')] as const).sort((p, q) => p[1] - q[1]).slice(0, 40).map(z => z[0])), at = sight(g, tid, el), n0 = g.phase === 'draft' && !g.lot ? (g.draft?.find(z => !z.id)?.n ?? 1) : 1; m.set(tid, (v = el.map((_, k) => asRookie(g, at(k), tid, n0 + k, d)))); } return v; }
/** A pick is worth what such picks have given over the years, and this summer's one also what the athlete is worth who will be there: a team with a star in reach does not sell him for an average pick.
 *  `own`: it is theirs to give – then the better of the two counts, for a buyer the middle. */
function pickValue(g: Game, p: PickAsset, d: number, c: Ctx, tid: string, own = false) {
  const now = g.phase === 'draft' && !g.sum && !g.lot && p.s === g.season ? g.draft?.find(z => z.round === p.round && z.orig === p.orig) : undefined, both = (usual: number, seen: number) => (own ? Math.max(usual, seen * 1.08) : (usual + seen) / 2);
  if (now) { const k = g.draft!.filter(z => !z.id && z.n < now.n).length; return both(pickWorth(now.n - 1), classOf(g, tid, d, c)[k] ?? 0) * d ** 0.5; }   // the order is known: no guess any more
  const o = TEAMS.length - 1 - c.rank.get(p.orig)!, slot = (p.round - 1) * TEAMS.length + (p.s === g.season ? o : (o + TEAMS.length / 2) / 2), usual = pickWorth(slot);
  // measured: what the athletes taken there gave above their pay in three seasons, a season later at the earliest
  if (p.s === g.season && p.round === 1 && !g.sum) { const V = classOf(g, tid, d, c); let a = 0, w = 0; for (let k = 0; k < Math.min(24, V.length); k++) { const q = Math.exp(-(((k - slot) / 3.5) ** 2)); a += q * V[k]; w += q; } if (w) return both(usual, a / w) * d ** 0.5; }
  return usual * d ** (Math.max(0, p.s - g.season) + 0.5);
}
/** A squad's worth: four of each gender race, the reserves count less, a seventh hardly at all. */
function squadWorth(g: Game, xs: Athlete[], tid: string, d: number) { let s = 0; for (const x of GS) xs.filter(a => a.g === x).map(a => tradeValue(g, a, tid, d)).sort((a, b) => b - a).forEach((v, i) => { s += v > 0 ? v * (i < START ? 1 : i === START ? 0.55 : i < SQUAD ? 0.35 : 0.15) : v; }); return s; }
/** What the team gains (in caps) by giving some assets and getting others. */
export function gainOf(g: Game, tid: string, gives: string[], gets: string[], c = ctxOf(g)) {
  const d = patience(c, tid), q = c.sq.get(tid)!, A = (ks: string[]) => ks.filter(k => !isPick(k)).map(k => g.athletes[k]), P = (ks: string[], own = false) => ks.filter(isPick).reduce((s, k) => s + pickValue(g, pickOf(g, k)!, d, c, tid, own), 0), out = new Set(gives);
  return squadWorth(g, [...q.filter(a => !out.has(a.id)), ...A(gets)], tid, d) - squadWorth(g, q, tid, d) + P(gets) - P(gives, true);
}
/** Whoever is called about an athlete wants more than his worth, and the more so the oftener the caller has been trading this season. */
const extra = (g: Game) => 0.12 + 0.07 * Math.min(8, g.trades.filter(t => t.mine && t.s === g.season).length);
/** What the plan of a team adds to the price of what it gives. */
const guards = (g: Game, tid: string, gives: string[], d: number) => gives.reduce((s, k) => { const z = isPick(k) ? 0 : guard(g, tid, k); return z ? s + z * Math.max(0, tradeValue(g, g.athletes[k], tid, d)) : s; }, 0);
/** The gain between two computer teams: the core and the young are dear. */
/** Who plays for the title does not make the team of this winter weaker for something later: what the squad would bring this season, before and after. */
function today(g: Game, tid: string, gives: string[], gets: string[], c: Ctx) {
  const way = human(g, tid) ? '' : planOf(g, tid)?.way, k = way === 'allin' ? 2 : way === 'push' ? 0.8 : 0; if (!k) return 0;
  const V = (c.now ??= new Map<string, number>()), val = (a: Athlete) => { let v = V.get(a.id); if (v === undefined) V.set(a.id, (v = sport(worthOf(g, a.g, lost(a))))); return v; };
  const q = c.sq.get(tid)!, out = new Set(gives), sum = (xs: Athlete[]) => GS.reduce((s, x) => s + xs.filter(a => a.g === x).map(val).sort((p, z) => z - p).reduce((p, v, i) => p + v * (i < START ? 1 : 0.2), 0), 0), was = V.get(tid) ?? (V.set(tid, sum(q)), V.get(tid)!);
  return k * Math.max(0, was - sum([...q.filter(a => !out.has(a.id)), ...gets.filter(z => !isPick(z)).map(z => g.athletes[z])]));
}
const talk = (g: Game, tid: string, gives: string[], gets: string[], c: Ctx) => gainOf(g, tid, gives, gets, c) - (human(g, tid) ? 0 : guards(g, tid, gives, patience(c, tid)) + today(g, tid, gives, gets, c));
/** The same gain when the player is the other side. */
function sellTo(g: Game, tid: string, gives: string[], gets: string[], c = ctxOf(g)) { const d = patience(c, tid), ex = extra(g); return gainOf(g, tid, gives, gets, c) - today(g, tid, gives, gets, c) - gives.reduce((s, k) => s + (ex + (isPick(k) ? 0 : guard(g, tid, k))) * Math.max(0, isPick(k) ? pickValue(g, pickOf(g, k)!, d, c, tid, true) : tradeValue(g, g.athletes[k], tid, d)), 0); }
export const deadline = (d?: { date: string }) => !!d && d.date.slice(5) >= '02-01' && d.date.slice(5) < '07-01';
/** His contract has run out and nothing new is signed. */
export const over = (g: Game, a: Athlete) => (a.c?.exp ?? 0) < Y(g) && !a.c2;
/** Why a trade is not allowed (null = it is). */
export function illegal(g: Game, a: string, b: string, fromA: string[], fromB: string[], next?: { date: string }): string | null {
  if (!fromA.length || !fromB.length) return 'Both sides must give something.';
  if (g.mates && (!fromA.every(k => owner(g, k) === a) || !fromB.every(k => owner(g, k) === b))) return 'Somebody in this trade has already gone to another team.';
  if (g.phase === 'season' && (!next || deadline(next))) return 'The trade deadline (1 February) has passed.';
  if (!['season', 'draft', 'contracts'].includes(g.phase)) return 'No trades now.';
  // in the summer an ended contract cannot be traded: he is free to choose
  if (g.phase !== 'season') for (const k of [...fromA, ...fromB]) if (!isPick(k) && over(g, g.athletes[k])) return `${name(g.athletes[k])}’s contract has ended: ${g.athletes[k].g === 'W' ? 'she' : 'he'} cannot be traded any more.`;
  for (const [t, out, inn] of [[a, fromA, fromB], [b, fromB, fromA]] as const) {
    const O = out.filter(k => !isPick(k)).map(k => g.athletes[k]), I = inn.filter(k => !isPick(k)).map(k => g.athletes[k]);
    if (g.phase === 'season') for (const x of GS) if (O.filter(z => z.g === x).length !== I.filter(z => z.g === x).length) return 'During the season a trade must swap as many women and as many men: squads stay at ' + `${word(SQUAD)} and ${word(SQUAD)}.`;
    const sal = (z: Athlete) => ((z.c?.exp ?? 0) >= Y(g) ? z.c!.sal : 0), after = payroll(g, t) - O.reduce((s, z) => s + sal(z), 0) + I.reduce((s, z) => s + sal(z), 0);
    if (after > HARD + 1e-9 && after > payroll(g, t) + 1e-9) return `${teamName(t)} would be ${pct(after - HARD)} over the hard cap of ${pct(HARD)}.`;
    // as in the NBA: above the line for free agents a team may swap salaries, but not take more on
    if (after > FA_CAP + 1e-9 && after > payroll(g, t) + 0.01 + 1e-9) return `${teamName(t)} would stand at ${pct(after)}: above ${pct(FA_CAP)} of the cap a team cannot take back more salary than it sends away.`;
  }
  for (const [t, out, inn] of [[a, fromA, fromB], [b, fromB, fromA]] as const) { const st = stepien(g, t, [...out], [...inn], p => pickKey(p as PickAsset), teamName(t)); if (st) return st; for (const k of out) if (!isPick(k) && locked(g, g.athletes[k], next)) return `${name(g.athletes[k])} signed in the summer and cannot be traded before 15 December.`; }
  return null;
}
/** Offers live only as long as both sides still own what is in them. */
export const prune = (g: Game) => everybody(g, () => { if (g.offers.length) g.offers = g.offers.filter(o => o.gives.every(k => owner(g, k) === o.from) && o.wants.every(k => owner(g, k) === g.me)); });
/** Makes the trade; false when somebody no longer owns what he gives. */
export function doTrade(g: Game, a: string, b: string, fromA: string[], fromB: string[]): boolean {
  if (!fromA.every(k => owner(g, k) === a) || !fromB.every(k => owner(g, k) === b)) { prune(g); return false; }
  const move = (ks: string[], to: string) => { for (const k of ks) if (isPick(k)) { const p = pickOf(g, k)!; p.owner = to; const d = g.draft?.find(z => !z.id && p.s === g.season && z.round === p.round && z.orig === p.orig); if (d) d.tid = to; } else { const z = g.athletes[k]; z.aq = { s: Y(g), from: z.tid! }; z.tid = to; z.res = z.down = false; if (g.req) delete g.req[k]; everybody(g, () => { if (g.block) g.block = g.block.filter(b => b !== k); }); } };
  const text = `${teamName(a)} get ${fromB.map(k => assetName(g, k)).join(', ')}; ${teamName(b)} get ${fromA.map(k => assetName(g, k)).join(', ')}.`;
  move(fromA, b); move(fromB, a); g.trades.unshift({ s: g.season, text, mine: human(g, a) || human(g, b), y: Y(g), w: [a, b] }); g.trades.length = Math.min(g.trades.length, 60);
  const star = [...fromA, ...fromB].filter(k => !isPick(k)).map(k => g.athletes[k]).sort((p, q) => lost(p) - lost(q))[0]; tell(g, 'trade', text, { id: star?.id, tid: star?.tid, big: human(g, a) || human(g, b) || !!star && lost(star) < 15 });
  if (g.phase === 'season') for (const t of [a, b]) for (const x of GS) fixReserves(g, t, x);
  prune(g); return true;
}
const owner = (g: Game, k: string) => (isPick(k) ? pickOf(g, k)?.owner : g.athletes[k]?.tid);
const EDGE = 0.006;
/** The other team's answer to a proposal, and what would change its mind. */
export function propose(g: Game, tid: string, mine: string[], theirs: string[], next?: { date: string }): { ok: boolean; msg: string } {
  const no = illegal(g, g.me, tid, mine, theirs, next); if (no) return { ok: false, msg: no };
  if (human(g, tid)) { const o = { from: g.me, gives: mine, wants: theirs, ev: '', hu: 1 as const }; as(g, tid, () => { g.offers = [...g.offers.filter(z => !(z.hu && z.from === o.from)), o]; }); return { ok: true, msg: `Your offer went to ${teamName(tid)}. The answer is up to their manager; a new offer replaces this one.` }; }
  const v = sellTo(g, tid, theirs, mine); if (v >= EDGE) { doTrade(g, g.me, tid, mine, theirs); return { ok: true, msg: 'Deal. The trade is done.' }; }
  const more = picksOf(g, g.me).map(pickKey).filter(k => !mine.includes(k) && !illegal(g, g.me, tid, [...mine, k], theirs, next)).map(k => [k, sellTo(g, tid, theirs, [...mine, k])] as const).filter(x => x[1] >= EDGE).sort((a, b) => a[1] - b[1])[0];
  return { ok: false, msg: more ? `Not yet. Add your ${assetName(g, more[0])} and we have a deal.` : v > -0.06 ? 'Close, but not enough for us.' : 'No. That is far from what we would need.' };
}
export interface Opinion { them: number; us: number; ok: boolean; why: string[]; add: string[]; ask: string[] }
/** What both sides think of a deal while it is put together: how far they are from yes, why, and what would settle it. */
export function opinion(g: Game, tid: string, mine: string[], theirs: string[]): Opinion {
  const c = ctxOf(g); if (human(g, tid)) return { them: 0, us: gainOf(g, g.me, mine, theirs, c), ok: true, why: ['This team has a manager of its own. He sees your offer on his trades page and decides himself.'], add: [], ask: [] };
  const them = sellTo(g, tid, theirs, mine, c), us = gainOf(g, g.me, mine, theirs, c), ok = them >= EDGE, why: string[] = [], d = patience(c, tid), rk = c.rank.get(tid)!, A = (ks: string[]) => ks.filter(k => !isPick(k)).map(k => g.athletes[k]), get = A(mine), give = A(theirs), stay = c.sq.get(tid)!.filter(a => !theirs.includes(a.id));
  const P0 = planOf(g, tid); void rk; if (P0) why.push(`${WAYS[P0.way][0]}: ${WAYS[P0.way][1]}`); if (!ok && today(g, tid, theirs, mine, c) > EDGE) why.push('This would make them weaker this winter, and they want to win now.'); for (const a of give) if (P0?.core.includes(a.id) && guard(g, tid, a.id)) why.push(`${a.last} is part of their core: they want far more than ${a.g === 'W' ? 'she' : 'he'} is worth.`); else if (guard(g, tid, a.id)) why.push(`They are waiting for ${a.last} to grow and hardly want to sell.`);
  for (const a of get) { const v = tradeValue(g, a, tid, d), ahead = stay.filter(z => z.g === a.g && tradeValue(g, z, tid, d) > v).length, now = proj(g, a, 0, tid), later = proj(g, a, 2, tid);
    if (v < -0.01) why.push(`${a.last} is paid more than they think ${a.g === 'W' ? 'she' : 'he'} is worth.`); else if (ahead >= START) why.push(`${a.last} would not be in their first ${word(START)}.`); else if (later - now > 12) why.push(`${a.last} is getting older: they expect less in two years.`); else if (now - later > 12) why.push(`They expect ${a.last} to get much better.`); else if (ahead <= 1) why.push(`${a.last} would be one of their best ${a.g === 'W' ? 'women' : 'men'}.`); }
  for (const a of give) { const v = tradeValue(g, a, tid, d), ahead = stay.filter(z => z.g === a.g && tradeValue(g, z, tid, d) > v).length; if (v < 0) why.push(`They would be glad to be rid of ${a.last}’s salary.`); else if (ahead === 0) why.push(`${a.last} is their most valuable ${a.g === 'W' ? 'woman' : 'man'}.`); else if (ahead >= START) why.push(`${a.last} is only a reserve there.`); }
  const best = (ks: string[], f: (k: string) => number, up: boolean) => ks.map(k => [k, f(k)] as const).filter(x => x[1] >= EDGE).sort((a, b) => (up ? b[1] - a[1] : a[1] - b[1])).map(x => x[0]);
  const add = ok || !theirs.length ? [] : best(picksOf(g, g.me).map(pickKey).filter(k => !mine.includes(k)), k => sellTo(g, tid, theirs, [...mine, k], c), false).slice(0, 3), ask = ok && mine.length ? best(picksOf(g, tid).map(pickKey).filter(k => !theirs.includes(k)), k => sellTo(g, tid, [...theirs, k], mine, c), false).slice(0, 3) : [];
  return { them, us, ok, why: [...new Set(why)].slice(0, 5), add, ask };
}
/** Computer teams talk to each other, and sometimes call the player. */
export function aiTrades(g: Game, rng: Rng, next?: { date: string; ev: string }, tries = 700, most = 3) {
  clearOffers(g); if (g.phase === 'season' && (!next || deadline(next))) return; let n = 0, c = ctxOf(g); const boss = g.me, calls = () => g.offers.filter(o => !o.hu).length, order = powerList(g).map(x => x[0]), BL = new Map<string, Block[]>(), blk = (t: string) => BL.get(t) ?? BL.set(t, blockOf(g, t, order.indexOf(t))).get(t)!, from = (t: string, q: Athlete[]) => { const w = human(g, t) ? as(g, t, () => g.block ?? []).map(id => g.athletes[id]).filter(a => a?.tid === t) : blk(t).map(z => z.a).filter(a => a.tid === t); return w.length && rng.chance(human(g, t) ? 0.75 : 0.35) ? rng.pick(w) : rng.pick(q); };
  // nobody passes on whom he has just traded for, and nobody buys back whom he has just sold
  const stay = (z: Athlete, to: string) => z.aq?.s === Y(g) && !g.req?.[z.id] && (!human(g, z.tid) || z.aq.from === to);
  // first the teams among themselves, then some of them call the player: he gets his chances like everybody else
  // teams that start again or have to shed salaries call those who play for the title: a veteran for somebody cheaper or younger, and picks
  const sale: [string, string, Athlete, Athlete][] = []; { const buy = TEAMS.map(t => t.tid).filter(t => !human(g, t) && ['allin', 'push'].includes(planOf(g, t)?.way ?? '')); for (const t of TEAMS) { const w = planOf(g, t.tid)?.way; if (human(g, t.tid) || (w !== 'tank' && w !== 'capclear') || !buy.length || !rng.chance(g.phase === 'season' ? 0.3 : 0.8)) continue;
    for (const v of c.sq.get(t.tid)!.filter(a => (w === 'capclear' ? (a.c?.sal ?? 0) > 0.05 : ageOf(a, Y(g)) >= 27) && ovr(a) >= 76 && guard(g, t.tid, a.id) < 0.1).slice(0, 3)) for (let k = 0; k < 6; k++) { const b = rng.pick(buy), z = c.sq.get(b)!.filter(x => x.g === v.g && !guard(g, b, x.id) && lost(x) > lost(v)); if (z.length) sale.push([t.tid, b, v, rng.pick(z)]); } } }
  for (const me of people(g)) as(g, me, () => { const lead = me === boss; for (let i = lead ? -sale.length : tries; i < tries + 170; i++) { const mine = i >= tries, S0 = i < 0 ? sale[i + sale.length] : undefined; if (!mine && n >= most) continue; if (mine && (calls() > 1 || (i === tries && !g.block?.length && rng.chance(0.35)))) break;
    const a = S0?.[0] ?? rng.pick(TEAMS).tid, b = S0?.[1] ?? (mine ? g.me : rng.pick(TEAMS).tid); if (a === b || human(g, a) || (b !== g.me && human(g, b))) continue;
    const A = S0?.[2] ?? from(a, c.sq.get(a)!); if (!A || A.tid !== a) continue; const mates = c.sq.get(b)!.filter(z => z.g === A.g); let B: Athlete | undefined = S0?.[3] ?? (mates.length ? from(b, mates) : undefined); if (S0 && B!.tid !== b) continue; if (B && B.g !== A.g) B = rng.pick(mates); if (!B) continue;
    const fa = [A.id], fb = [B.id]; if (stay(A, b) || (!mine && stay(B, a))) continue; const ga = talk(g, a, fa, fb, c), gb = talk(g, b, fb, fa, c); if (ga < EDGE && gb < EDGE) continue;
    if (ga < EDGE || gb < EDGE) { // the side that gains more adds the pick that makes both happy
      const up = ga > gb, rich = up ? a : b, poor = up ? b : a, need = EDGE - Math.min(ga, gb), spare = Math.max(ga, gb) - EDGE; if (spare < need) continue;
      const dr = patience(c, rich), dp = patience(c, poor), k = picksOf(g, rich).map(p => [pickKey(p), pickValue(g, p, dp, c, poor), pickValue(g, p, dr, c, rich, true)] as const).filter(z => z[1] >= need && z[2] <= spare).sort((p, q) => p[1] - q[1])[0]; if (k) (up ? fa : fb).push(k[0]); else { // one pick is not enough: two
        const P = picksOf(g, rich).map(p => [pickKey(p), pickValue(g, p, dp, c, poor), pickValue(g, p, dr, c, rich, true)] as const); let two: string[] | undefined, low = 9; for (let x = 0; x < P.length; x++) for (let z = x + 1; z < P.length; z++) { const v = P[x][1] + P[z][1]; if (v >= need && v < low && P[x][2] + P[z][2] <= spare) { low = v; two = [P[x][0], P[z][0]]; } } if (!two) continue; (up ? fa : fb).push(...two); } }
    if (talk(g, a, fa, fb, c) < EDGE - 1e-9 || talk(g, b, fb, fa, c) < (b === g.me ? 0 : EDGE - 1e-9) || illegal(g, a, b, fa, fb, next)) continue;
    if (b === g.me) { if (calls() < 2 && !g.offers.some(o => o.from === a || o.wants[0] === fb[0])) g.offers.push({ from: a, gives: fa, wants: fb, ev: next?.ev ?? '' }); } else { doTrade(g, a, b, fa, fb); n++; c = ctxOf(g); }
  } });
}
/** Calls every team about something of mine: the best each would send back now. */
export function shop(g: Game, mine: string[], next?: { date: string }): { from: string; gives: string[]; gain: number }[] {
  const c = ctxOf(g), out: { from: string; gives: string[]; gain: number }[] = [], A = mine.filter(k => !isPick(k)).map(k => g.athletes[k]); if (!mine.length) return out;
  for (const t of TEAMS) { if (human(g, t.tid)) continue; const q = c.sq.get(t.tid)!, picks = picksOf(g, t.tid).map(pickKey); let best: { from: string; gives: string[]; gain: number } | null = null;
    // in the season as many of each gender have to come back; in the summer the others may also send fewer athletes and a pick
    let sets: string[][] = [[]]; for (const a of A) { const more = sets.flatMap(s => q.filter(z => z.g === a.g && !s.includes(z.id)).map(z => [...s, z.id].sort())); sets = g.phase === 'season' ? more : [...sets, ...more]; } sets = [...new Map(sets.map(s => [s.join(), s])).values()];
    // athletes alone first, then a pick on top of the ones that come closest
    const fit = (gives: string[]) => gives.length > 0 && !illegal(g, g.me, t.tid, mine, gives, next), take = (gives: string[], gain: number) => { if (!best || gain > best.gain) best = { from: t.tid, gives, gain }; };
    const near = sets.map(s => { const ok = sellTo(g, t.tid, s, mine, c); return { s, ok, gain: ok >= EDGE ? gainOf(g, g.me, mine, s, c) : -9 }; }).filter(z => z.ok >= EDGE).sort((a, b) => b.gain - a.gain); const top = near.find(z => fit(z.s)); if (top) take(top.s, top.gain);
    for (const z of (near.length > 24 ? near.slice(0, 24) : near)) for (const k of picks) { const gives = [...z.s, k]; if (sellTo(g, t.tid, gives, mine, c) < EDGE) continue; const gain = gainOf(g, g.me, mine, gives, c); if ((!best || gain > (best as { gain: number }).gain) && fit(gives)) take(gives, gain); }
    if (best) out.push(best); }
  return out.sort((p, q) => q.gain - p.gain).slice(0, 6);
}
/** The trade finder: deals the other side accepts, sorted by what is looked for. */
export type Goal = 'any' | 'now' | 'young' | 'ski' | 'shoot' | 'cap' | 'pick';
export interface Deal { tid: string; mine: string[]; theirs: string[]; us: number; them: number; score: number }
export function findDeals(g: Game, q: { give?: string[]; want?: string; goal: Goal; sex?: G | 'A' }, next?: { date: string }): Deal[] {
  const c = ctxOf(g), y = Y(g), season = g.phase === 'season', ex = extra(g), memo = new Map<string, number>(), pat = new Map(TEAMS.map(t => [t.tid, patience(c, t.tid)])), tv = (a: Athlete, t: string) => { const k = a.id + '|' + t; let v = memo.get(k); if (v === undefined) memo.set(k, (v = tradeValue(g, a, t, pat.get(t)!))); return v; }, pv = (k: string, t: string, own = false) => { const m = k + '|' + t + own; let v = memo.get(m); if (v === undefined) memo.set(m, (v = pickValue(g, pickOf(g, k)!, pat.get(t)!, c, t, own))); return v; };
  const sw = (xs: Athlete[], t: string) => { let r = 0; for (const x of GS) xs.filter(a => a.g === x).map(a => tv(a, t)).sort((a, b) => b - a).forEach((v, i) => { r += v > 0 ? v * (i < START ? 1 : i === START ? 0.55 : i < SQUAD ? 0.35 : 0.15) : v; }); return r; }, base = new Map(TEAMS.map(t => [t.tid, sw(c.sq.get(t.tid)!, t.tid)]));
  const gain = (t: string, gives: string[], gets: string[]) => { const P = (ks: string[], own = false) => ks.reduce((r, k) => r + (isPick(k) ? pv(k, t, own) : 0), 0), out = new Set(gives); return sw([...c.sq.get(t)!.filter(a => !out.has(a.id)), ...gets.filter(k => !isPick(k)).map(k => g.athletes[k])], t) - base.get(t)! + P(gets) - P(gives, true) - (t === g.me ? 0 : today(g, t, gives, gets, c) + gives.reduce((r, k) => r + (ex + (isPick(k) ? 0 : guard(g, t, k))) * Math.max(0, isPick(k) ? pv(k, t, true) : tv(g.athletes[k], t)), 0)); };
  const A = (ks: string[]) => ks.filter(k => !isPick(k)).map(k => g.athletes[k]), sum = (ks: string[], f: (a: Athlete) => number) => A(ks).reduce((r, a) => r + f(a), 0), sal = (a: Athlete) => ((a.c?.exp ?? 0) >= y ? a.c!.sal : 0), shot = (a: Athlete) => (shotR(a.prone) + shotR(a.stand)) / 2;
  const score = (d: { mine: string[]; theirs: string[]; us: number }) => { const f = (h: (a: Athlete) => number) => sum(d.theirs, h) - sum(d.mine, h), P = (ks: string[]) => ks.reduce((r, k) => r + (isPick(k) ? pv(k, g.me) : 0), 0); return q.goal === 'now' ? f(ovr) + d.us * 12 : q.goal === 'young' ? f(a => potential(a, y)) - 0.8 * f(a => ageOf(a, y)) + d.us * 12 : q.goal === 'ski' ? f(skiR) + d.us * 12 : q.goal === 'shoot' ? f(shot) + d.us * 12 : q.goal === 'cap' ? -100 * f(sal) + d.us * 40 : q.goal === 'pick' ? 60 * (P(d.theirs) - P(d.mine)) + d.us * 20 : d.us * 100 + 0.35 * f(ovr); };
  const right = (d: { mine: string[]; theirs: string[] }) => { const f = (h: (a: Athlete) => number) => sum(d.theirs, h) - sum(d.mine, h); return q.goal === 'now' ? f(ovr) > 0 : q.goal === 'young' ? f(a => ageOf(a, y)) < 0 : q.goal === 'ski' ? f(skiR) > 0 : q.goal === 'shoot' ? f(shot) > 0 : q.goal === 'cap' ? f(sal) < -0.004 : q.goal === 'pick' ? d.theirs.some(isPick) : true; };
  const out: Deal[] = [], myPicks = picksOf(g, g.me).map(pickKey), add = (tid: string, mine: string[], theirs: string[], them: number) => { const us = gain(g.me, mine, theirs), d = { tid, mine, theirs, us, them, score: 0 }; if ((!q.give?.length && us < (q.want ? -0.3 : -0.02)) || !right(d)) return; d.score = score(d); out.push(d); };
  const give = q.give ?? [], own = squad(g, g.me).map(a => a.id), sets = give.length ? [give] : q.want ? [...own.map(k => [k]), ...own.flatMap((k, i) => own.slice(i + 1).map(z => [k, z]))] : own.map(k => [k]), who = q.want ? g.athletes[q.want] : undefined;
  for (const t of TEAMS) { if (human(g, t.tid) || (who && who.tid !== t.tid)) continue; const picks = picksOf(g, t.tid).map(pickKey), sq = c.sq.get(t.tid)!;
    for (const S of sets) { const mineA = A(S); let gets: string[][] = [[]]; for (const a of mineA) gets = gets.flatMap(z => sq.filter(b => !z.includes(b.id) && (season ? b.g === a.g : true)).map(b => [...z, b.id].sort())); gets = [...new Map(gets.map(z => [z.join(), z])).values()]; if (who) gets = gets.filter(z => z.includes(who.id)); if (!season && !who) gets.push([]); if (gets.length > 260) gets = gets.slice(0, 260);
      for (const G0 of gets) { if (q.sex && q.sex !== 'A' && !A(G0).every(a => a.g === q.sex)) continue; const v = G0.length ? gain(t.tid, G0, S) : -9 + (S.length ? 9 : 0) + gain(t.tid, [], S);
        if (v >= EDGE) { if (G0.length && !illegal(g, g.me, t.tid, S, G0, next)) add(t.tid, S, G0, v); let best = ''; let bv = 0; for (const k of picks) { const w = v - (1 + ex) * pv(k, t.tid, true); if (w >= EDGE && pv(k, g.me) > bv) { bv = pv(k, g.me); best = k; } } if (best && !illegal(g, g.me, t.tid, S, [...G0, best], next)) add(t.tid, S, [...G0, best], v - (1 + ex) * pv(best, t.tid, true)); }
        else if (G0.length && q.goal !== 'pick') { const need = EDGE - v, free = myPicks.filter(k => !S.includes(k)).map(k => [k, pv(k, t.tid), pv(k, g.me, true)] as const).sort((a, b) => a[2] - b[2]); let sure: readonly [string[], number] | undefined; for (const k of free) if (k[1] >= need) { sure = [[k[0]], k[1]]; break; } if (!sure && who) for (let i = 0; i < free.length && !sure; i++) for (let j = i + 1; j < free.length; j++) if (free[i][1] + free[j][1] >= need) { sure = [[free[i][0], free[j][0]], free[i][1] + free[j][1]]; break; }
          if (!sure && who) { const ks: string[] = []; let v2 = 0; const F1 = myPicks.filter(k => pickOf(g, k)!.round === 1 && !S.includes(k)); let used = 0; for (const k of [...free].sort((a, b) => b[1] - a[1]).slice(0, 6)) { if (F1.includes(k[0]) && ++used >= F1.length) continue; ks.push(k[0]); v2 += k[1]; if (v2 >= need) { sure = [ks, v2]; break; } } }
          if (sure && !illegal(g, g.me, t.tid, [...S, ...sure[0]], G0, next)) add(t.tid, [...S, ...sure[0]], G0, v + sure[1]); } } } }
  const seen = new Map<string, number>(), lim = who ? 12 : 2; return out.sort((a, b) => b.score - a.score).filter(d => { for (const k of [d.tid, ...(who ? [] : A(d.theirs).map(a => a.id)), ...(give.length || who ? [] : A(d.mine).map(a => 'm' + a.id))]) { const n = seen.get(k) ?? 0; if (n >= (k.startsWith('m') ? 3 : k === d.tid ? lim : 1)) return false; } for (const k of [d.tid, ...A(d.theirs).map(a => a.id), ...A(d.mine).map(a => 'm' + a.id)]) seen.set(k, (seen.get(k) ?? 0) + 1); return true; }).slice(0, 14);
}
/** The others watch the free agents during the season as well: a weak spot is filled when somebody clearly better is without a team. */
export function aiSign(g: Game, rng: Rng) {
  const fa = pool(g).filter(a => !(g.out[a.id] > 0)); let n = 0; for (const t of [...TEAMS].sort((a, b) => hash(`${a.tid}${g.next}`) - hash(`${b.tid}${g.next}`))) { if (human(g, t.tid) || n >= 3 || !rng.chance(0.3)) continue;
    for (const x of GS) { const w = squad(g, t.tid, x).at(-1)!, lw = proj(g, w, 0, t.tid), a = fa.filter(z => z.g === x && !z.tid).sort((p, q) => proj(g, p, 0, t.tid) - proj(g, q, 0, t.tid))[0]; if (!a || w.c?.rk || w.c2 || ageOf(w, g.season) < 23 || proj(g, a, 0, t.tid) > lw - 11) continue;
      const s = latePrice(g, a), after = payroll(g, t.tid) - w.c!.sal * (w.c!.sal > MIN ? 0.5 : 1) + s; if (after > styleOf(g, t.tid).fa + 1e-9) continue; const res = !!w.res; release(g, w.id); put(g, a, t.tid, s, 1); a.res = a.down = res; n++; tell(g, 'sign', `${name(a)} joins ${teamName(t.tid)}; ${name(w)} is released.`, { id: a.id, tid: t.tid }); break; } }
}
/** During the season: a free agent for the rest of it, in the place of somebody of the same gender. Returns what stands in the way. */
export function swapBlock(g: Game, id: string, outId: string): string | null {
  const a = g.athletes[id], o = g.athletes[outId]; if (!a || !o || a.tid || o.tid !== g.me || a.g !== o.g) return 'Choose whose place he takes.'; if (cutBy(g, a, g.me)) return `You have let ${a.g === 'W' ? 'her' : 'him'} go this year.`;
  const after = payroll(g, g.me) - o.c!.sal + (o.c!.sal > MIN ? o.c!.sal / 2 : 0) + latePrice(g, a);
  return after > (latePrice(g, a) > MIN ? FA_CAP : HARD) + 1e-9 ? `Free agents can be signed only up to ${pct(FA_CAP)} of the cap: ${pct(after - FA_CAP)} too much.` : null;
}
export function swapIn(g: Game, id: string, outId: string) {
  if (swapBlock(g, id, outId)) return false; const a = g.athletes[id], o = g.athletes[outId], res = !!o.res, s = latePrice(g, a);
  release(g, outId); put(g, a, g.me, s, 1); a.res = a.down = res; tell(g, 'sign', `${name(a)} joins ${teamName(g.me)} for ${pct(s)}; ${name(o)} is released.`, { id: a.id, tid: g.me }); return true;
}
// ------------------------------------------------------------------ draft day
type DraftPick = NonNullable<Game['draft']>[number];
const keyOf = (g: Game, z: DraftPick) => pickKey({ s: g.season, round: z.round, orig: z.orig, owner: z.tid });
/** What an athlete taken with pick n is worth to a team, on his first contract. */
const asRookie = (g: Game, a: Athlete | undefined, tid: string, n: number, d: number) => (a ? Math.max(0, tradeValue(g, { ...a, c: { sal: rookieSal(n), exp: Y(g) + ROOKIE_YEARS - 1 } }, tid, d)) : 0);
/** Teams further down that want the athlete who is there now: their later pick, and picks on top until the owner is no worse off. */
function climbers(g: Game, p: DraftPick, who: (tid: string) => boolean) {
  const c = ctxOf(g), dX = patience(c, p.tid), el = boardNow(g), X = sight(g, p.tid, el), xNow = asRookie(g, X(0), p.tid, p.n, dX), out: { tid: string; gives: string[]; n: number; plus: number }[] = [], seen = new Set<string>();
  for (const z of g.draft!.filter(z => !z.id && z.n > p.n && z.n <= p.n + 16)) { if (z.tid === p.tid || seen.has(z.tid) || !who(z.tid)) continue; seen.add(z.tid); const dY = patience(c, z.tid), k = z.n - p.n, S = sight(g, z.tid, el), up = asRookie(g, S(0), z.tid, p.n, dY) - asRookie(g, S(k), z.tid, z.n, dY), need = xNow - asRookie(g, X(k), p.tid, z.n, dX) + 0.005; if (up < 0.008) continue;
    const mine = picksOf(g, z.tid).filter(q => pickKey(q) !== keyOf(g, z) && !(q.s === g.season && (g.draft!.find(w => w.round === q.round && w.orig === q.orig)?.n ?? 0) < p.n)).map(q => ({ k: pickKey(q), x: pickValue(g, q, dX, c, p.tid), y: pickValue(g, q, dY, c, z.tid, true) })).sort((a, b) => a.x - b.x);
    let add: typeof mine | undefined; const one = mine.find(q => q.x >= need); if (need <= 0.004) add = mine.slice(0, 1); else if (one) add = [one]; else for (let i = 0; i < mine.length && !add; i++) for (let j = i + 1; j < mine.length; j++) if (mine[i].x + mine[j].x >= need) { add = [mine[i], mine[j]]; break; }
    if (!add) continue; const plus = up - add.reduce((s, q) => s + q.y, 0); if (plus < 0.002) continue; out.push({ tid: z.tid, gives: [keyOf(g, z), ...add.map(q => q.k)], n: z.n, plus }); }
  return out.sort((a, b) => b.plus - a.plus);
}
/** Between computer teams: now and then somebody moves up for the pick on the clock. True when it changed hands. */
export function moveUp(g: Game, p: DraftPick, rng: Rng): boolean {
  if (!rng.chance(p.round === 1 ? 0.3 : 0.1)) return false; const best = climbers(g, p, t => !human(g, t))[0]; if (!best) return false; const down = p.tid; if (!doTrade(g, down, best.tid, [keyOf(g, p)], best.gives)) return false;
  tell(g, 'draft', `${teamName(best.tid)} move up to number ${p.n}; ${teamName(down)} go down to number ${best.n} and get ${best.gives.slice(1).map(k => assetName(g, k)).join(' and ')}.`, { tid: best.tid }); return true;
}
/** I am on the clock: up to two teams offer to swap places. */
export function callMe(g: Game) { const p = g.draft?.find(z => !z.id), own = g.offers.filter(o => o.hu); g.offers = !p || p.tid !== g.me ? [] : climbers(g, p, t => !human(g, t)).slice(0, 2).map(o => ({ from: o.tid, gives: o.gives, wants: [keyOf(g, p)], ev: '' })); if (own.length) g.offers.push(...own); }
