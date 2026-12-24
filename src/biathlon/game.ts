// The game: seasons, squads of five men and five women, the IBU Cup, development, the draft.
import { Athlete, G, K4, Legend, Rng, Skill, ageOf, lost, offPeak, ovr, sigm } from './model';
import { Cond, Disc, DISC, Row, pointsFor, relay, relayPoints, solo, weather } from './race';
import { Lvl, RaceDef, calendar } from './calendar';
import { ROUNDS, SQUAD, TEAMS } from './teams';
export type { Lvl, RaceDef };
export interface Done { def: RaceDef; rows: Row[]; cond: Cond }
export interface Pick { n: number; round: number; tid: string; id?: string }
export interface Past { s: number; teams: string[]; men: string[]; women: string[]; ibu: string[]; big: { name: string; gold: { race: string; who: string }[] }; draft?: Pick[] }
export type Phase = 'season' | 'recap' | 'draft' | 'roster';
export interface Game {
  v: 2; season: number; phase: Phase; me: string; rng: [number, number, number, number]; athletes: Record<string, Athlete>;
  done: Done[]; next: number; out: Record<string, number>; past: Past[]; draft?: Pick[]; used: Record<number, number>; nid: number; news: string[];
}
const GS: G[] = ['M', 'W'];
export const name = (a: Athlete) => `${a.first} ${a.last}`;
export const live = (g: Game) => Object.values(g.athletes).filter(a => !a.gone);
export const squad = (g: Game, tid: string, x?: G) => live(g).filter(a => a.tid === tid && (!x || a.g === x)).sort((a, b) => lost(a) - lost(b));
const CAL = new Map<number, RaceDef[]>();
export const cal = (g: Game) => CAL.get(g.season) ?? CAL.set(g.season, calendar(g.season)).get(g.season)!;
const withRng = <T,>(g: Game, f: (r: Rng) => T): T => { const r = new Rng(g.rng), v = f(r); g.rng = [...r.s]; return v; };
const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };
const hNorm = (s: string) => Math.sqrt(-2 * Math.log(hash(s) + 1e-9)) * Math.cos(2 * Math.PI * hash(s + '~'));
/** Seconds lost at his peak as somebody guesses it: the younger the athlete, the wider the miss. */
export const peakGuess = (a: Athlete, season: number, eye: string) => { const age = ageOf(a, season); return age >= 27 ? lost(a) : Math.min(lost(a), lost({ ...a.tal, g: a.g }) + Math.min(9, (27 - age) * 1.3) * hNorm(eye + a.id)); };
/** Potential on the 0–99 scale, as our own scouts see it. */
export const potential = (a: Athlete, season: number) => { const x = peakGuess(a, season, 'me'); return Math.max(ovr(a), ovr({ g: a.g, ski: x / (a.g === 'M' ? 1355 : 1161), range: 0, prone: 0, stand: 0 })); };
/** Value to a team (seconds, lower is better): mostly tomorrow for the young, today for the others. */
export const value = (a: Athlete, season: number, eye: string) => { const age = ageOf(a, season), w = Math.max(0, Math.min(0.5, (27 - age) * 0.07)); return (1 - w) * lost(a) + w * peakGuess(a, season, eye) + Math.max(0, age - 31) * 2.5; };

/** The reserve is the weakest of the five; a young one goes to the IBU Cup to race. */
export function setReserve(g: Game, tid: string, x: G, id?: string) { const q = squad(g, tid, x), r = q.find(a => a.id === id) ?? q[SQUAD - 1]; for (const a of q) { const was = a.res; a.res = a === r; a.down = a.res && (was ? a.down : ageOf(a, g.season) <= 25); } }
export function newGame(all: Athlete[], me: string, seed: number): Game {
  const g: Game = { v: 2, season: 2027, phase: 'season', me, rng: new Rng(seed).s, athletes: {}, done: [], next: 0, out: {}, past: [], used: {}, nid: 1, news: [] };
  for (const a of all) g.athletes[a.id] = structuredClone(a);
  withRng(g, rng => {
    const order = TEAMS.map(t => t.tid); for (let i = order.length - 1; i > 0; i--) { const j = rng.int(i + 1); [order[i], order[j]] = [order[j], order[i]]; }
    for (const x of GS) {
      const pool = live(g).filter(a => a.g === x).sort((a, b) => value(a, g.season, 'x') - value(b, g.season, 'x')), size = (t: string) => pool.filter(a => a.tid === t).length;
      for (const a of pool) if (a.redBull && size('RBL') < SQUAD) a.tid = 'RBL';
      const o = x === 'M' ? order : [...order].reverse();
      for (let r = 0; r < SQUAD; r++) for (const t of r % 2 ? [...o].reverse() : o) if (size(t) <= r) pool.find(a => !a.tid)!.tid = t;
    }
  });
  for (const a of live(g)) if (a.tid) a.ex = true;
  for (const t of TEAMS) for (const x of GS) setReserve(g, t.tid, x);
  return g;
}
// ------------------------------------------------------------------ racing
export const ill = (g: Game, a: Athlete) => (g.out[a.id] ?? 0) > 0;
/** Four start; the reserve steps in for an ill team-mate unless he is away at the IBU Cup. */
export function starters(g: Game, tid: string, x: G) { const q = squad(g, tid, x), f = q.filter(a => !a.res && !ill(g, a)); return f.length < 4 ? [...f, ...q.filter(a => a.res && !a.down && !ill(g, a))] : f; }
function newEvent(g: Game, def: RaceDef, rng: Rng) {
  if (def.lvl === 'IBU') return;
  for (const id of Object.keys(g.out)) if (--g.out[id] <= 0) delete g.out[id];
  for (const a of live(g)) if (a.tid && !g.out[a.id] && rng.chance(0.03)) { g.out[a.id] = rng.chance(0.75) ? 1 : 2 + rng.int(2); if (a.tid === g.me) g.news.unshift(`${name(a)} is ill and misses ${def.place}${g.out[a.id] > 1 ? ` and the next ${g.out[a.id] - 1 === 1 ? 'event' : g.out[a.id] - 1 + ' events'}` : ''}.`); }
  for (const t of TEAMS) if (t.tid !== g.me) for (const x of GS) setReserve(g, t.tid, x);
}
const best = (xs: Athlete[]) => [...xs].sort((a, b) => lost(a) - lost(b));
export function side(xs: Athlete[], d: Disc, g: G | 'X'): Athlete[] | null {
  const m = best(xs.filter(a => a.g === 'M')), w = best(xs.filter(a => a.g === 'W'));
  if (g !== 'X') { const q = (g === 'M' ? m : w).slice(0, 4); return q.length === 4 ? [q[2], q[1], q[3], q[0]] : null; }
  if (d === 'SX') { const a = w[2] ?? w[0], b = m[2] ?? m[0]; return a && b ? [a, b, a, b] : null; }   // the stars run the mixed relay the same day
  return m.length > 1 && w.length > 1 ? [w[1], w[0], m[1], m[0]] : null;
}
export const solosOf = (g: Game, lvl: Lvl, x: G) => g.done.filter(r => r.def.lvl === lvl && r.def.g === x && !DISC[r.def.d].rel);
export function totals(g: Game, lvl: Lvl, x: G, d?: string) {
  const p: Record<string, { pts: number; wins: number; pod: number }> = {};
  for (const r of solosOf(g, lvl, x)) if (!d || r.def.d === d) for (const q of r.rows) { const o = (p[q.id] ??= { pts: 0, wins: 0, pod: 0 }); o.pts += pointsFor(q.rank); if (q.rank === 1) o.wins++; if (q.rank <= 3) o.pod++; }
  return Object.entries(p).map(([id, v]) => ({ id, ...v })).sort((a, b) => b.pts - a.pts || b.wins - a.wins);
}
/** Team standings: the three best of each team in every race, plus relays (double). */
export function teamTable(g: Game) {
  const p = Object.fromEntries(TEAMS.map(t => [t.tid, { tid: t.tid, pts: 0, wins: 0, pod: 0 }]));
  for (const r of g.done) if (r.def.lvl === 'WC') { const rel = DISC[r.def.d].rel, n: Record<string, number> = {};
    for (const x of r.rows) { const q = p[x.tid!]; if (!q) continue; n[x.tid!] = (n[x.tid!] ?? 0) + 1; if (n[x.tid!] <= 3) q.pts += rel ? relayPoints(x.rank) : pointsFor(x.rank); if (x.rank === 1) q.wins++; if (x.rank <= 3) q.pod++; } }
  return Object.values(p).sort((a, b) => b.pts - a.pts);
}
const nations = (def: RaceDef) => def.lvl === 'WCH' || def.lvl === 'OG';
function field(g: Game, def: RaceDef): Athlete[] {
  const x = def.g as G;
  if (def.lvl === 'WC') return TEAMS.flatMap(t => starters(g, t.tid, x));
  if (def.lvl === 'IBU') return live(g).filter(a => a.g === x && (!a.tid || (a.res && a.down && !ill(g, a))));
  const per: Record<string, number> = {}; return best(live(g).filter(a => a.g === x && !ill(g, a))).filter(a => (per[a.nat] = (per[a.nat] ?? 0) + 1) <= 4);
}
export function runNext(g: Game): Done | null {
  const C = cal(g), def = C[g.next]; if (!def || g.phase !== 'season') return null;
  return withRng(g, rng => {
    if (!g.done.some(r => r.def.ev === def.ev)) newEvent(g, def, rng);
    const cond = weather(rng); let rows: Row[];
    if (DISC[def.d].rel) {
      const by: Record<string, Athlete[]> = {};
      if (nations(def)) { for (const a of live(g)) if (!ill(g, a)) (by[a.nat] ??= []).push(a); } else for (const t of TEAMS) by[t.tid] = GS.flatMap(x => starters(g, t.tid, x));
      const sides = Object.entries(by).map(([tid, xs]) => ({ tid, legs: side(xs, def.d, def.g)! })).filter(x => x.legs);
      rows = relay(sides, def.d, rng, cond); for (const s of sides) for (const a of new Set(s.legs)) a.starts++;
    } else {
      let f = field(g, def), gaps: Record<string, number> | undefined;
      if (def.d === 'PU') { const sp = [...g.done].reverse().find(r => r.def.ev === def.ev && r.def.g === def.g && r.def.d === 'SP')!; gaps = Object.fromEntries(sp.rows.slice(0, 60).map(x => [x.id, x.t - sp.rows[0].t])); f = f.filter(a => a.id in gaps!); }
      if (def.d === 'MS') { const pos = new Map(totals(g, def.lvl === 'IBU' ? 'IBU' : 'WC', def.g as G).map((x, i) => [x.id, i])); f = [...f].sort((a, b) => (pos.get(a.id) ?? 999) - (pos.get(b.id) ?? 999) || lost(a) - lost(b)).slice(0, def.lvl === 'IBU' ? 60 : 30); }
      rows = solo(f, def.d, rng, cond, gaps); for (const a of f) a.starts++;
    }
    const done = { def, rows, cond }; g.done.push(done); g.next++; if (g.next >= C.length) finish(g); return done;
  });
}
// ------------------------------------------------------------------ the summer
const RACE = (d: RaceDef) => (d.g === 'X' ? '' : d.g === 'M' ? 'Men’s ' : 'Women’s ') + DISC[d.d].name;
function finish(g: Game) {
  const tt = teamTable(g), T = Object.fromEntries(GS.map(x => [x, totals(g, 'WC', x)])), I = Object.fromEntries(GS.map(x => [x, totals(g, 'IBU', x)])), medals: Record<string, string[]> = {}, bigR = g.done.filter(r => nations(r.def));
  const tag = bigR[0]?.def.lvl === 'OG' ? 'Olympics' : 'Worlds';
  for (const r of bigR) for (const x of r.rows.slice(0, 3)) for (const id of new Set((x as any).legs as string[] ?? [x.id])) (medals[id] ??= []).push(`${['Gold', 'Silver', 'Bronze'][x.rank - 1]} · ${tag} ${DISC[r.def.d].name}`);
  for (const a of live(g)) { const i = T[a.g].findIndex(x => x.id === a.id), t = T[a.g][i], j = I[a.g].findIndex(x => x.id === a.id);
    a.car.push({ s: g.season, tid: a.tid, rank: i + 1, pts: t?.pts ?? 0, ibu: j + 1, wins: t?.wins ?? 0, pod: t?.pod ?? 0, medals: medals[a.id] ?? [], ovr: ovr(a) }); }
  const who = (r: Done) => (DISC[r.def.d].rel ? r.rows[0].id : name(g.athletes[r.rows[0].id]));
  g.past.push({ s: g.season, teams: tt.slice(0, 3).map(t => t.tid), men: T.M.slice(0, 3).map(x => x.id), women: T.W.slice(0, 3).map(x => x.id), ibu: [I.M[0].id, I.W[0].id], big: { name: `${tag} · ${bigR[0]?.def.place}`, gold: bigR.map(r => ({ race: RACE(r.def), who: who(r) })) } });
  g.phase = 'recap';
}
const RETIRE = [0.02, 0.03, 0.05, 0.08, 0.12, 0.2, 0.3, 0.42, 0.55, 0.7, 0.85];   // from 29
/** Retirements, a year older, new juniors for the IBU Cup, then draft day. */
export function toDraft(g: Game, legends: Legend[]) {
  if (g.phase !== 'recap') return;
  const order = teamTable(g).reverse().map(t => t.tid); g.news = [];
  withRng(g, rng => {
    for (const a of live(g)) {
      const age = ageOf(a, g.season), p = a.tid ? (age < 29 ? 0 : RETIRE[Math.min(10, age - 29)] * (lost(a) < 12 ? 0.5 : 1)) : age < 24 ? 0 : (age < 26 ? 0.6 : age < 28 ? 0.7 : 0.85) * (lost(a) < 35 ? 0.4 : 1);
      if (rng.chance(p)) { a.gone = g.season; if (a.tid === g.me) g.news.push(`${name(a)} has retired at ${age}.`); }
    }
    for (const a of live(g)) develop(a, g.season, rng);
    // ratings are relative: 0 is always the average of the 30 best skiers, and an average World Cup field on the range
    for (const x of GS) { const w = live(g).filter(a => a.g === x), top = [...w].sort((a, b) => a.ski - b.ski).slice(0, 30), wc = best(w).slice(0, 80);
      for (const k of K4) { const xs = k === 'ski' ? top : wc, base = k === 'range' ? 0.07 : k === 'ski' ? 0 : 0.05, d = xs.reduce((s, a) => s + a[k], 0) / xs.length - base; for (const a of w) { a[k] -= d; a.tal[k] -= d; } } }
  });
  g.draft = Array.from({ length: ROUNDS * order.length }, (_, i) => ({ n: i + 1, round: Math.floor(i / order.length) + 1, tid: order[i % order.length] }));
  for (const a of Object.values(g.athletes)) if (a.gone && !a.car.some(c => c.tid)) delete g.athletes[a.id];
  g.phase = 'draft';
}
function develop(a: Athlete, season: number, rng: Rng) {
  const age = ageOf(a, season), o = offPeak(age), n = offPeak(age + 1), raced = Math.min(1, a.starts / 12);
  for (const k of K4) {
    const dev = a[k] - a.tal[k] - o[k], sd = k === 'ski' ? 0.0065 : k === 'range' ? 0.02 : 0.1;
    // a young athlete who does not race keeps only part of the step, and part of it is lost for good
    const step = n[k] - o[k]; if (age <= 25) a.tal[k] -= (1 - raced) * 0.5 * step;
    a[k] = a.tal[k] + n[k] + 0.65 * dev + sd * rng.normal();
  }
}
const CLASS = 28;   // new juniors of each gender every summer
/** Former champions return as 18–20-year-old juniors. Nobody repeats the same career exactly: some fall short, some go further. */
function juniors(g: Game, legends: Legend[], rng: Rng) {
  for (const x of GS) {
    const idx = legends.map((_, i) => i).filter(i => legends[i].g === x && !live(g).some(a => a.leg === i));
    for (let k = 0; k < CLASS && idx.length; k++) {
      const least = Math.min(...idx.map(i => g.used[i] ?? 0)), pool = idx.filter(i => (g.used[i] ?? 0) === least), i = rng.pick(pool), L = legends[i]; idx.splice(idx.indexOf(i), 1);
      const nth = (g.used[i] = (g.used[i] ?? 0) + 1), age = 18 + rng.int(3), o = offPeak(age);
      const tal: Skill = { ski: L.ski + 0.011 + 0.012 * rng.normal(), range: L.range + 0.02 * rng.normal(), prone: L.prone - 0.05 + 0.2 * rng.normal(), stand: L.stand - 0.05 + 0.2 * rng.normal() };
      const id = `J${g.nid++}`;
      g.athletes[id] = { id, first: L.first, last: `${L.last} ${nth === 1 ? 'Jr.' : ['III', 'IV', 'V', 'VI'][Math.min(3, nth - 2)]}`, nat: L.nat, g: x, born: g.season + 0.1 - age - rng.next() * 0.95, tid: null, leg: i, starts: 0, car: [], tal,
        ski: tal.ski + o.ski + 0.005 * rng.normal(), range: tal.range + o.range, prone: tal.prone + o.prone + 0.08 * rng.normal(), stand: tal.stand + o.stand + 0.08 * rng.normal() };
    }
  }
}
// ------------------------------------------------------------------ the draft: men and women in one pool
/** IBU Cup athletes up to 23 who have never been on a team. */
export const eligible = (g: Game) => live(g).filter(a => !a.tid && !a.ex && ageOf(a, g.season) <= 23);
export const onClock = (g: Game) => g.draft?.find(p => !p.id);
/** What a pick improves: his value against the fifth athlete the team would otherwise keep. */
function gain(g: Game, tid: string, a: Athlete) { const v = squad(g, tid, a.g).map(x => value(x, g.season, tid)).sort((p, q) => p - q); return Math.min(70, v[SQUAD - 1] ?? 70) - value(a, g.season, tid) + 0.15 * (40 - value(a, g.season, tid)); }
export const suggest = (g: Game, tid: string) => eligible(g).map(a => [a, gain(g, tid, a)] as const).sort((p, q) => q[1] - p[1])[0]?.[0];
export function pick(g: Game, id?: string) {
  const p = onClock(g); if (!p || g.phase !== 'draft') return;
  const a = (id && eligible(g).find(x => x.id === id)) || suggest(g, p.tid);
  if (a) { p.id = a.id; a.tid = p.tid; a.ex = true; a.drafted = { s: g.season, pick: p.n, tid: p.tid }; } else p.id = '-';
  if (!onClock(g)) { g.past.at(-1)!.draft = g.draft; for (const t of TEAMS) if (t.tid !== g.me) trim(g, t.tid); g.phase = 'roster'; }
}
/** Computer picks up to the next turn of the player. */
export function draftOn(g: Game, all = false) { while (onClock(g) && (all || onClock(g)!.tid !== g.me)) pick(g); }
export const freeAgents = (g: Game) => live(g).filter(a => !a.tid && (a.ex || ageOf(a, g.season) > 23));
export const release = (g: Game, id: string) => { const a = g.athletes[id]; a.tid = null; a.res = a.down = false; };
export const sign = (g: Game, tid: string, id: string) => { const a = g.athletes[id]; if (a.tid || squad(g, tid, a.g).length >= SQUAD) return; a.tid = tid; a.ex = true; };
/** Keeps the five most valuable of each gender and fills gaps with free agents, or swaps the last for a clearly better one. */
export function trim(g: Game, tid: string) {
  for (const x of GS) {
    const v = (a: Athlete) => value(a, g.season, tid);
    const q = squad(g, tid, x).sort((a, b) => v(a) - v(b)); for (const a of q.splice(SQUAD)) release(g, a.id);
    const fa = freeAgents(g).filter(a => a.g === x).sort((a, b) => v(a) - v(b));
    while (q.length < SQUAD && fa.length) { const a = fa.shift()!; sign(g, tid, a.id); q.push(a); }
    if (fa[0] && v(fa[0]) < v(q[SQUAD - 1]) - 6) { release(g, q[SQUAD - 1].id); sign(g, tid, fa[0].id); }
  }
}
export const ready = (g: Game) => GS.every(x => squad(g, g.me, x).length === SQUAD);
export function nextSeason(g: Game, legends: Legend[]) {
  if (g.phase !== 'roster' || !ready(g)) return;
  for (const t of TEAMS) if (t.tid !== g.me) trim(g, t.tid);
  g.season++; withRng(g, rng => juniors(g, legends, rng));
  for (const a of live(g)) a.starts = 0;
  g.done = []; g.next = 0; g.out = {}; g.draft = undefined; g.phase = 'season';
  for (const t of TEAMS) for (const x of GS) setReserve(g, t.tid, x);
}
export { sigm };
