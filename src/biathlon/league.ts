// What surrounds the racing, as in the NBA game: awards, records, the Hall of Fame, the season preview, how content athletes are, the draft lottery.
import { everybody, human } from './mates';
import { Athlete, G, Rng, ageOf, lost, ovr } from './model';
import { DISC, pointsFor } from './race';
import { SQUAD, START, TEAMS } from './teams';
import { Done, Game, cal, hash, ill, live, name, CUPS, course, solosOf, squad, teamTable, tell, totals } from './game';
import { Y, mkt, proj } from './econ';
import { group } from './bibs';
import { type Season, regulars, season } from './figures';
import { guard, planOf } from './office';
const GS: G[] = ['W', 'M'], ord = (n: number) => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th');
const BIG = (r: Done) => r.def.lvl === 'WCH' || r.def.lvl === 'OG';
export interface Award { /** discipline, and the second and third */ d?: string; top?: string[]; k: string; l: string; id?: string; tid?: string; v: string }
export interface Rec { id: string; v: number; s: number; w: string }
export interface Fame { id: string; s: number; pts: number }
export interface Preview { s: number; t: string[]; W: string[]; M: string[] }
/** How much a team should score: the best count for more than the rest (fits the final standings of simulated seasons best). */
export const power = (g: Game, tid: string) => GS.reduce((s, x) => s + squad(g, tid, x).map(lost).sort((a, b) => a - b).slice(0, START).reduce((q, v) => q + Math.exp(-v / 40), 0), 0);
export const powerList = (g: Game) => TEAMS.map(t => [t.tid, power(g, t.tid)] as const).sort((a, b) => b[1] - a[1]);
/** What everybody expects before the first race; kept, so that it can be held against the season. */
export function preview(g: Game) { const top = (x: G) => live(g).filter(a => a.g === x && a.tid).sort((p, q) => lost(p) - lost(q)).slice(0, 8).map(a => a.id); g.pre = { s: g.season, t: powerList(g).map(x => x[0]), W: top('W'), M: top('M') }; }

// ------------------------------------------------------------------ awards
const missed = (g: Game, x: G) => { const p: Record<string, [number, number]> = {}; for (const r of solosOf(g, 'WC', x)) for (const q of r.rows) { const o = (p[q.id] ??= [0, 0]); o[0] += q.miss.reduce((s, v) => s + v, 0); o[1] += q.miss.length * 5; } return p; };
/** Where the awards stand now; after the last race: who gets them. */
export function awards(g: Game): Award[] {
  const out: Award[] = []; if (!g.done.some(r => r.def.lvl === 'WC')) return out;
  const medals: Record<string, number> = {}; for (const r of g.done) if (BIG(r) && !DISC[r.def.d].rel) r.rows.slice(0, 3).forEach((q, i) => { medals[q.id] = (medals[q.id] ?? 0) + [100, 60, 40][i]; });
  const over = g.phase !== 'season';
  for (const x of GS) { const who = x === 'W' ? 'Women' : 'Men', T = totals(g, 'WC', x), at = new Map(T.map((t, i) => [t.id, i])), last = (a: Athlete) => a.car.filter(c => c.s < g.season).at(-1), A = (id: string) => g.athletes[id];
    // the whole winter decides: the athlete of the season is whoever wins the big crystal globe; medals have a table of their own
    const best = T[0]; if (!best?.pts) continue; const way = course(g, x);
    out.push({ k: 'aoty', l: `Athlete of the season, ${who}`, id: best.id, top: T.slice(1, 3).map(z => z.id), v: `${best.pts} points, ${best.wins} ${best.wins === 1 ? 'win' : 'wins'}, ${ord(Math.round(way.avg(best.id)))} on average` });
    { const l = [...way.led].sort((p, q) => q[1] - p[1])[0]; if (l) out.push({ k: 'led', l: `Longest in the yellow bib, ${who}`, id: l[0], v: `in the lead after ${l[1]} of ${way.n} races` }); const m = Object.entries(medals).filter(([id]) => A(id)?.g === x).sort((p, q) => q[1] - p[1])[0]; if (m) out.push({ k: 'champ', l: `Best at the championships, ${who}`, id: m[0], v: (c => `${c[0]} gold, ${c[1]} silver, ${c[2]} bronze`)([0, 1, 2].map(i => g.done.filter(r => BIG(r) && !DISC[r.def.d].rel && r.rows[i]?.id === m[0]).length)) }); }
    out.push({ k: 'globe', l: `Big crystal globe, ${who}`, id: T[0].id, top: T.slice(1, 3).map(z => z.id), v: `${T[0].pts} points` });
    const reg = (d?: string) => regulars(season(g, 'WC', x, d)), top3 = (xs: Season[], v: (s: Season) => number) => [...xs].sort((p, q) => v(p) - v(q) || p.ski - q.ski), give = (k: string, l: string, xs: Season[], v: (s: Season) => number, f: (s: Season) => string, d?: string) => { const q = top3(xs, v); if (q[0]) out.push({ k, l: `${l}, ${who}`, id: q[0].a.id, top: q.slice(1, 3).map(z => z.a.id), v: f(q[0]), ...(d ? { d } : {}) }); }, pc = (z: number) => `${z.toFixed(1)}% hit`, sk = (z: Season) => (z.ski < 0.05 ? 'the fastest every time' : `${z.ski.toFixed(1)}% behind the fastest on average`);
    for (const [d, l] of [['SP', 'Sprint'], ['PU', 'Pursuit'], ['IN', 'Individual'], ['MS', 'Mass start']]) { const t = totals(g, 'WC', x, d), w = t[0]; if (!w?.pts) continue; out.push({ k: 'small', d, l: `${l} globe, ${who}`, id: w.id, top: t.slice(1, 3).map(z => z.id), v: `${w.pts} points` }); const q = reg(d); give('dshot', `Best shot in the ${l.toLowerCase()}`, q, z => -z.hit, z => pc(z.hit), d); give('dski', `Fastest skier in the ${l.toLowerCase()}`, q, z => z.ski, sk, d); }
    for (const [k, l] of [['u23', 'Best under 23'], ['o33', 'Best of 33 and older']] as const) { const t = group(g, x, k).filter(z => z.pts); if (t[0]) out.push({ k, l: `${l}, ${who}`, id: t[0].id, top: t.slice(1, 3).map(z => z.id), v: `${t[0].pts} points` }); }
    { const q = reg(); give('ski', 'Fastest skier', q, z => z.ski, sk); give('prone', 'Best prone', q, z => -z.prone, z => pc(z.prone)); give('stand', 'Best standing', q, z => -z.stand, z => pc(z.stand)); give('quick', 'Quickest shooter', q, z => z.time, z => `${z.time.toFixed(1)} s for five shots`); const cl = q.filter(z => z.clean); give('clean', 'Most races without a miss', cl, z => -z.clean, z => `${z.clean} ${z.clean === 1 ? 'race' : 'races'}`); }
    { const q = totals(g, 'IBU', x), t = q[0]; if (t?.pts) out.push({ k: 'ibu', l: `IBU Cup, ${who}`, id: t.id, top: q.slice(1, 3).map(z => z.id), v: `${t.pts} points` }); }
    const rook = T.find(t => { const a = A(t.id); return a.tid && !a.car.some(c => c.s < g.season && c.rank > 0) && (g.past.length > (over ? 1 : 0) || ageOf(a, g.season) <= 22); }); if (rook) out.push({ k: 'roty', l: `Rookie of the season, ${who}`, id: rook.id, v: `${ord(at.get(rook.id)! + 1)} overall, ${rook.pts} points` });
    const up = T.slice(0, 40).map(t => [t, last(A(t.id))] as const).filter(z => z[1] && z[1].tid).map(([t, c]) => [t, t.pts - c!.pts] as const).sort((p, q) => q[1] - p[1])[0]; if (up && up[1] > 0) out.push({ k: 'mip', l: `Most improved, ${who}`, id: up[0].id, v: `${up[1]} points more than last season` });
    const m = Object.entries(missed(g, x)), mx = Math.max(0, ...m.map(v => v[1][1])), sh = m.filter(v => v[1][1] >= mx * 0.6).sort((p, q) => p[1][0] / p[1][1] - q[1][0] / q[1][1])[0]; if (sh) out.push({ k: 'shot', l: `Best shot, ${who}`, id: sh[0], v: `${((1 - sh[1][0] / sh[1][1]) * 100).toFixed(1)}% hit` });
    const sub = T.find(t => A(t.id).res && A(t.id).tid); if (sub && sub.pts) out.push({ k: 'sub', l: `Best reserve, ${who}`, id: sub.id, v: `${sub.pts} points when called up` });
  }
  for (const [c, l] of CUPS) { const t = teamTable(g, c); if (t[0].pts) out.push({ k: 'cup', d: c || 'ALL', l: c ? `${l}` : 'Team title', tid: t[0].tid, top: t.slice(1, 3).map(z => z.tid), v: `${t[0].pts} points` }); }
  if (g.pre?.s === g.season) { const tt = teamTable(g).map((t, i) => ({ t: t.tid, d: g.pre!.t.indexOf(t.tid) - i, i })).sort((p, q) => q.d - p.d || p.i - q.i)[0]; if (tt.d > 0) out.push({ k: 'team', l: 'Surprise of the season', tid: tt.t, v: `${ord(tt.i + 1)}, expected ${ord(tt.i + tt.d + 1)}` }); }
  return out;
}

// ------------------------------------------------------------------ records
export const RECS: [string, string, (v: number) => string, 1 | -1][] = [
  ['wins', 'Most wins in a season', v => `${v}`, 1], ['pts', 'Most points in a season', v => `${v}`, 1], ['pod', 'Most podiums in a season', v => `${v}`, 1], ['streak', 'Most wins in a row', v => `${v}`, 1],
  ['wSP', 'Most sprint wins in a season', v => `${v}`, 1], ['wPU', 'Most pursuit wins in a season', v => `${v}`, 1], ['wIN', 'Most individual wins in a season', v => `${v}`, 1], ['wMS', 'Most mass start wins in a season', v => `${v}`, 1],
  ['clean', 'Most shootings in a row without a miss', v => `${v}`, 1], ['gap', 'Biggest winning margin', v => `${v.toFixed(1)} s`, 1], ['close', 'Closest finish', v => `${v.toFixed(1)} s`, -1], ['young', 'Youngest winner', v => `${v} years`, -1], ['old', 'Oldest winner', v => `${v} years`, 1], ['dream', 'Most team points in a season', v => `${v}`, 1]];
/** The season goes into the record book. */
function book(g: Game) {
  const R = (g.recs ??= {}), put = (k: string, id: string, v: number, w = '') => { const L = (R[k] ??= []), dir = RECS.find(r => r[0] === k)![3], one = k !== 'gap' && k !== 'close', had = one ? L.find(r => r.id === id) : undefined; if (had) { if ((v - had.v) * dir <= 0) return; L.splice(L.indexOf(had), 1); } L.push({ id, v, s: g.season, w }); L.sort((p, q) => (q.v - p.v) * dir || p.s - q.s); const n: Record<string, number> = {}; R[k] = L.filter(z => { const c = g.athletes[z.id]?.g ?? ''; return (n[c] = (n[c] ?? 0) + 1) <= 10; }); };   // ten of each gender
  for (const x of GS) {
    for (const t of totals(g, 'WC', x).slice(0, 25)) { if (t.wins) put('wins', t.id, t.wins); put('pts', t.id, t.pts); if (t.pod) put('pod', t.id, t.pod); }
    for (const d of ['SP', 'PU', 'IN', 'MS']) for (const t of totals(g, 'WC', x, d).slice(0, 12)) if (t.wins) put('w' + d, t.id, t.wins);
    const rs = g.done.filter(r => r.def.g === x && r.def.lvl !== 'IBU' && !DISC[r.def.d].rel); let who = '', n = 0; const clean: Record<string, number> = {};
    for (const r of rs) { const w = r.rows[0], where = `${DISC[r.def.d].name}, ${r.def.place}`; if (w.id === who) n++; else { who = w.id; n = 1; } if (n > 1) put('streak', who, n);
      put('gap', w.id, +(r.rows[1].t - w.t).toFixed(1), where); put('close', w.id, +(r.rows[1].t - w.t).toFixed(1), where); const age = ageOf(g.athletes[w.id], g.season); put('young', w.id, age, where); put('old', w.id, age, where);
      for (const q of r.rows) for (const m of q.miss) { clean[q.id] = m ? 0 : (clean[q.id] ?? 0) + 1; if (clean[q.id] > 7) put('clean', q.id, clean[q.id]); } }
  }
  for (const t of teamTable(g).slice(0, 3)) put('dream', t.tid, t.pts);
}
/** After the last race: awards, the final table and the records are written down. */
export function seal(g: Game) {
  const p = g.past.at(-1)!; p.awards = awards(g); p.table = teamTable(g); p.pre = g.pre?.s === g.season ? g.pre.t : undefined; book(g);
  for (const a of p.awards) if (a.id && human(g, g.athletes[a.id]?.tid) && ['aoty', 'roty', 'mip', 'shot', 'sub', 'small', 'u23', 'o33', 'ibu'].includes(a.k)) tell(g, 'award', `${name(g.athletes[a.id])}: ${a.l}.`, { id: a.id, tid: g.athletes[a.id].tid, big: a.k === 'aoty' || a.k === 'roty' });
}
/** All-time list: careers seen in this game. */
export const career = (a: Athlete) => ({ a, w: a.car.reduce((s, c) => s + c.wins, 0), p: a.car.reduce((s, c) => s + c.pod, 0), pts: a.car.reduce((s, c) => s + c.pts, 0), t: a.car.filter(c => c.rank === 1).length, s: a.car.reduce((s, c) => s + (c.ti ?? []).filter(z => ['SP', 'PU', 'IN', 'MS'].includes(z)).length, 0), d: (k: string) => a.car.reduce((s, c) => s + (c.ds?.[k]?.[0] ?? 0), 0), g: a.car.reduce((s, c) => s + c.medals.filter(z => z[0] === 'G').length, 0), m: a.car.reduce((s, c) => s + c.medals.length, 0), top: Math.min(...a.car.map(c => c.rank || 999), 999) });
export const fameOf = (a: Athlete) => { const c = career(a); return Math.round(c.w * 2.5 + c.p * 0.8 + c.t * 15 + c.s * 4 + c.g * 6 + (c.m - c.g) * 2 + a.car.filter(z => z.rank > 1 && z.rank <= 5).length * 3); };
export const FAME = 85;
/** Retired greats are voted in the summer they stop. */
export function induct(g: Game, a: Athlete) { const pts = fameOf(a); if (pts < FAME) return; (g.hof ??= []).unshift({ id: a.id, s: g.season, pts }); tell(g, 'award', `${name(a)} enters the Hall of Fame.`, { id: a.id, tid: a.tid, big: human(g, a.tid) }); }

// ------------------------------------------------------------------ how content athletes are
/** Too good for the place: only the two best of a gender race the mixed relay and only the best one goes to the star event. Whoever would be one of the two in most other teams grows restless as the third or fourth;
 *  being sent to those races anyway calms down. v: 0 content … 1 as restless as it gets; place: in the team, among the own gender; n: teams where he would be one of the two; got: his part of those races this winter. */
export interface Crowd { v: number; place: number; n: number; got: number }
const NONE: Crowd = { v: 0, place: 0, n: 0, got: 0 }, WORTH: Record<string, number> = { MX: 1, SX: 0.5, TM: 1.5 };
/** In how many of the other teams he would be one of the two best. */
export const leads = (g: Game, a: Athlete, not = a.tid) => TEAMS.filter(t => t.tid !== not && squad(g, t.tid, a.g).filter(z => z !== a && lost(z) < lost(a)).length < 2).length;
export function crowd(g: Game, a: Athlete): Crowd {
  if (!a.tid || ovr(a) < 84) return NONE; const place = squad(g, a.tid, a.g).filter(z => z !== a && lost(z) < lost(a)).length + 1; if (place < 3) return NONE;
  const n = leads(g, a), part = n / (TEAMS.length - 1); if (part < 0.5) return NONE;
  let held = 1.5, own = 0.4; for (const r of g.done) { const w = r.def.lvl === 'IBU' ? 0 : WORTH[r.def.d]; if (!w) continue; held += w; if (r.rows.some(z => (z as { legs?: string[] }).legs?.includes(a.id))) own += w; }
  const got = own / held; return { v: Math.min(1, 0.4 + 1.2 * (part - 0.5)) * Math.min(1, 0.8 + 0.2 * (place - 3)) * (1 - 0.9 * Math.min(1, got / 0.6)), place, n, got };
}
const TH = ['', '', '', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth'];
/** The same in words, for cards and talks. */
export const crowdWord = (a: Athlete, c: Crowd) => `Only ${TH[c.place] ?? 'last'} among the ${a.g === 'W' ? 'women' : 'men'} here: few mixed relays, no star event`;
export interface Mood { v: number; why: [string, number][]; wish: string }
/** How much winning, money, his role and loyalty count for him: 1 is usual. Mood and the choice between offers both go by it. */
export const cares = (g: Game, a: Athlete) => { const h = (k: string) => 0.55 + 0.9 * hash(a.id + k), age = ageOf(a, Y(g)); return [h('win') + (age > 29 ? 0.25 : 0), h('money'), h('role') + (age < 25 ? 0.25 : 0), h('stay')]; };
export const wishOf = (g: Game, a: Athlete) => { const w = cares(g, a); return WISH[w.indexOf(Math.max(...w))]; };
const WISH = ['winning', 'money', 'a World Cup start', 'staying put'];
/** Everybody weighs winning, money, his role and loyalty differently; what he thinks of his team now, 0–100. q = the team's place among all, 0 is the best. */
export function mood(g: Game, a: Athlete, q?: number): Mood {
  const age = ageOf(a, Y(g)), w = cares(g, a), why: [string, number][] = [], add = (t: string, v: number) => { v = Math.round(v); if (v) why.push([t, v]); };
  if (!a.tid) return { v: 50, why, wish: WISH[w.indexOf(Math.max(...w))] };
  const r = q ?? powerList(g).findIndex(x => x[0] === a.tid) / (TEAMS.length - 1), raced = g.done.filter(z => z.def.lvl === 'WC').length > 6, tt = raced ? teamTable(g).findIndex(t => t.tid === a.tid) / (TEAMS.length - 1) : r, team = (r + tt) / 2;
  add(team < 0.35 ? 'The team is among the best' : team > 0.65 ? 'The team is near the bottom' : 'The team is in the middle', (0.5 - team) * 38 * w[0]);
  if (a.c && !a.c.rk) { const m = mkt(g, a.g, proj(g, a, 0, 'ask')), v = Math.max(-1, Math.min(0.8, Math.log((a.c.sal + 0.01) / (m + 0.01)))) * 26 * w[1]; add(v < -4 ? 'Paid less than he or she is worth'.replace('he or she', a.g === 'M' ? 'he' : 'she') : v > 4 ? 'Paid well' : 'Paid fairly', v); }
  const mates = squad(g, a.tid, a.g), place = mates.indexOf(a); if (a.res) add(place < START ? 'Is good enough to start, but sits in reserve' : 'Reserve', (place < START ? -26 : age < 25 ? -3 : -9) * w[2]); else add(age < 25 ? 'Trusted with World Cup starts early' : 'World Cup starter', (age < 25 ? 9 : 5) * w[2]);
  { const c = crowd(g, a); if (c.v > 0.05) add(crowdWord(a, c), -30 * c.v * w[2]); }
  const win = g.done.slice(-40).filter(z => z.def.lvl !== 'IBU' && !DISC[z.def.d].rel && z.rows.slice(0, 3).some(x => x.id === a.id)).length; if (win) add('On the podium lately', Math.min(14, win * 4));
  let yrs = 0; for (const c of [...a.car].reverse()) if (c.tid === a.tid) yrs++; else break; if (yrs) add(`${yrs} ${yrs === 1 ? 'season' : 'seasons'} with the team`, Math.min(14, 3.5 * yrs) * w[3]);
  if (g.req?.[a.id]) add('Has asked to be traded', -15);
  return { v: Math.max(0, Math.min(100, 55 + why.reduce((s, x) => s + x[1], 0))), why: why.sort((p, z) => Math.abs(z[1]) - Math.abs(p[1])), wish: WISH[w.indexOf(Math.max(...w))] };
}
export const moodWord = (v: number) => (v >= 80 ? 'Very happy' : v >= 64 ? 'Happy' : v >= 48 ? 'Content' : v >= 34 ? 'Unhappy' : 'Very unhappy');
/** Before each event some of the unhappy ones ask to be traded; those who feel better again take it back. */
export function requests(g: Game, rng: Rng, next?: { date: string }) {
  const req = (g.req ??= {}), pl = powerList(g).map(x => x[0]); if (next && next.date.slice(5) >= '01-25' && next.date.slice(5) < '07-01') return;
  for (const id of Object.keys(req)) { const a = g.athletes[id]; if (!a?.tid || a.gone) { delete req[id]; continue; } if (mood(g, a, pl.indexOf(a.tid) / (TEAMS.length - 1)).v > 52 && crowd(g, a).v < 0.3) { delete req[id]; if (human(g, a.tid)) tell(g, 'trade', `${name(a)} no longer wants to leave.`, { id, tid: a.tid, big: true }); } }
  for (const a of live(g)) { if (!a.tid || req[a.id] || ill(g, a) || ovr(a) < 72 || a.c2) continue; const m = mood(g, a, pl.indexOf(a.tid) / (TEAMS.length - 1)).v, c = crowd(g, a), third = c.v > 0.3 && a.car.at(-1)?.tid === a.tid && rng.chance(0.06 * c.v); if (third || m < 40 && rng.chance(0.13)) { req[a.id] = g.season; if (human(g, a.tid) || ovr(a) >= 88) tell(g, 'trade', `${name(a)} asks ${TEAMS.find(t => t.tid === a.tid)!.name} for a trade${third ? `: only ${TH[c.place] ?? 'last'} among the ${a.g === 'W' ? 'women' : 'men'} there, ${a.g === 'W' ? 'she' : 'he'} wants more mixed relays` : ''}.`, { id: a.id, tid: a.tid, big: human(g, a.tid) }); } }
}

// ------------------------------------------------------------------ trade block
export interface Block { a: Athlete; why: string }
/** Whom a computer team would rather part with, and why. */
export function blockOf(g: Game, tid: string, rank = powerList(g).findIndex(x => x[0] === tid)): Block[] {
  const out: Block[] = [], P = planOf(g, tid), weak = P ? P.way === 'tank' || P.way === 'rising' : rank >= TEAMS.length * 0.62, shed = P?.way === 'capclear';
  for (const a of squad(g, tid)) { const age = ageOf(a, Y(g)), m = mkt(g, a.g, proj(g, a, 0, tid)), left = (a.c?.exp ?? 0) - Y(g);
    const why = g.req?.[a.id] ? 'Has asked to leave' : guard(g, tid, a.id) ? '' : shed && (a.c?.sal ?? 0) > 0.05 ? 'They need to shed salaries' : weak && age >= 29 && ovr(a) >= 80 ? P?.way === 'tank' ? 'They start again and sell their veterans' : 'Veteran on a rebuilding team' : a.c && a.c.sal > 0.045 && a.c.sal > m * 1.35 ? 'Paid more than he or she brings'.replace('he or she', a.g === 'M' ? 'he' : 'she') : weak && left <= 0 && !a.c2 && ovr(a) >= 78 ? 'Contract ends this season' : ''; if (why) out.push({ a, why }); }
  return out.sort((p, q) => +(q.why[0] === 'H') - +(p.why[0] === 'H') || ovr(q.a) - ovr(p.a)).slice(0, 3);
}

// ------------------------------------------------------------------ draft lottery
/** The weakest teams draw for the first four picks; the rest follow the table from the bottom. */
const ODDS = [15, 14, 13, 12, 11, 9.5, 8, 6.5, 5, 3.5, 2.5];
/** The chances of the teams that draw: eleven of 24, seven of 16. */
export const odds = () => ODDS.slice(0, Math.max(5, Math.round(TEAMS.length / 2) - 1));
export function lottery(g: Game, order: string[], rng: Rng) {
  const O = odds(), left = order.slice(0, O.length), won: string[] = [];
  for (let k = 0; k < 4; k++) { const w = left.map(t => O[order.indexOf(t)]), sum = w.reduce((s, v) => s + v, 0); let x = rng.next() * sum, i = 0; while (i < w.length - 1 && (x -= w[i]) > 0) i++; won.push(left.splice(i, 1)[0]); }
  const res = [...won, ...left, ...order.slice(O.length)]; g.lott = { s: g.season, was: order.slice(0, O.length), now: res.slice(0, O.length) }; return res;
}
/** Told only when the draw has been shown. */
export function lotteryNews(g: Game) { const L = g.lott; if (!L || L.s !== g.season) return; everybody(g, () => { const mine = L.now.indexOf(g.me), was = L.was.indexOf(g.me), n = TEAMS.find(t => t.tid === g.me)!.name; if (mine !== was && mine >= 0) tell(g, 'draft', mine < was ? `Luck in the lottery: ${n} move up from ${was + 1} to ${mine + 1}.` : `${n} fall from ${was + 1} to ${mine + 1} in the lottery.`, { tid: g.me, big: true }); }); }
/** A pick against his place on our scouts’ board before the draft: taken later than that is a steal. */
/** In words, because letters stand for potential. */
export const GRADES = ['Steal', 'Good value', 'Fair', 'Early', 'Reach'];
export const gradeOf = (p: { n: number; v?: number }) => { if (p.v == null) return ''; const d = (p.n - p.v) / Math.sqrt(p.n + 3); return GRADES[d >= 1.5 ? 0 : d >= 0.5 ? 1 : d >= -1.2 ? 2 : d >= -2.8 ? 3 : 4]; };
export { pointsFor, SQUAD, cal };
