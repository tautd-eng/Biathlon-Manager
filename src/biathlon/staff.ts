// Coaches and training. Three people a team: ski coach, shooting coach, head of the wax cabin (1–5 stars).
// Training: every week builds fitness that lasts and fatigue that fades fast, so hard weeks cost now and pay after rest.
import { human } from './mates';
import { calendar } from './calendar';
import { preview } from './league';
import { Athlete, Focus, type Legend, REAL, WORTH, Rng, ageOf, hitP, widen } from './model';
import { TK, traits } from './traits';
import { backfill, cal, firstClass, hash, live, renamed, tell, withRng } from './game';
import type { Game } from './game';
import { FORMER, SQUAD, TEAMS, former, shape, wear } from './teams';
import { lessPay, morePay, newPay, setEco, sixth } from './econ';
export type Role = 'ski' | 'shoot' | 'wax';
export interface Coach { id: string; first: string; last: string; nat: string; g: 'M' | 'W'; role: Role; stars: number; born: number; tid: string | null; exp: number }
export const ROLES: [Role, string, string][] = [['ski', 'Ski coach', 'Athletes up to 25 gain more speed over the summer.'], ['shoot', 'Shooting coach', 'Athletes up to 30 gain more accuracy over the summer.'], ['wax', 'Head of wax', 'Better skis on race day for the whole team.']];
/** The staff budget is apart from the salary cap. */
export const STAFF_BUDGET = 100, PRICE = [0, 7, 15, 27, 42, 60];   // percent of the staff budget
const FIRST = { M: ['Aksel', 'Birger', 'Matteo', 'Lucien', 'Henrik', 'Jonas', 'Pavel', 'Anton', 'Marius', 'Reto', 'Tomaž', 'Eero', 'Kaspar', 'Bastien', 'Ivo', 'Viktor'], W: ['Ingeborg', 'Klara', 'Elisa', 'Margaux', 'Saana', 'Petra', 'Hedda', 'Anja', 'Lenka', 'Oriane', 'Mirjam', 'Ilze'] };
const LAST: [string, string][] = [['Haugland', 'NOR'], ['Brekken', 'NOR'], ['Lysgaard', 'NOR'], ['Falkenrath', 'GER'], ['Oberbauer', 'GER'], ['Reisinger', 'AUT'], ['Tannegger', 'AUT'], ['Valcourt', 'FRA'], ['Morestel', 'FRA'], ['Bellavista', 'ITA'], ['Plankner', 'ITA'], ['Sundqvist', 'SWE'], ['Almgren', 'SWE'], ['Korpinen', 'FIN'], ['Lahtela', 'FIN'], ['Zahradil', 'CZE'], ['Novotka', 'CZE'], ['Kranjec-Vidic', 'SLO'], ['Aebischer', 'SUI'], ['Ruppen', 'SUI'], ['Saarepuu', 'EST'], ['Ozolnieks', 'LAT'], ['Halytskyi', 'UKR'], ['Brzeski', 'POL']];
const coach = (g: Game, role: Role, stars: number, rng: Rng): Coach => { const x = rng.chance(0.4) ? 'W' : 'M', [last, nat] = rng.pick(LAST); return { id: `C${g.nid++}`, first: rng.pick(FIRST[x]), last, nat, g: x, role, stars, born: g.season - 36 - rng.int(22), tid: null, exp: 0 }; };
const STARS = [1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 4, 5, 5, 5, 2, 3, 1];
export const staffOf = (g: Game, tid: string, role: Role) => g.staff.find(c => c.tid === tid && c.role === role);
export const starsOf = (g: Game, tid: string | null, role: Role) => (tid ? staffOf(g, tid, role)?.stars ?? 1 : 2);
export const staffCost = (g: Game, tid: string) => g.staff.filter(c => c.tid === tid).reduce((s, c) => s + PRICE[c.stars], 0);
export const summerY = (g: Game) => g.season + (g.phase === 'season' || g.phase === 'recap' || g.phase === 'fantasy' ? 0 : 1);
export function hire(g: Game, tid: string, id: string) {
  const c = g.staff.find(z => z.id === id); if (!c || c.tid) return false; const old = staffOf(g, tid, c.role);
  if (staffCost(g, tid) - (old ? PRICE[old.stars] : 0) + PRICE[c.stars] > STAFF_BUDGET) return false;
  if (old) old.tid = null; c.tid = tid; c.exp = summerY(g) + 1; return true;
}
function fillStaff(g: Game, rng: Rng, skip?: (tid: string) => boolean) {
  const order = TEAMS.map(t => t.tid); for (let i = order.length - 1; i > 0; i--) { const j = rng.int(i + 1); [order[i], order[j]] = [order[j], order[i]]; }
  for (const t of order) { if (skip?.(t)) continue; const roles = ROLES.map(r => r[0]).filter(r => !staffOf(g, t, r));
    while (roles.length) { const r = roles.splice(rng.int(roles.length), 1)[0], left = STAFF_BUDGET - staffCost(g, t) - roles.length * PRICE[1], had = g.staff.filter(z => !z.tid && z.role === r && PRICE[z.stars] <= left).sort((a, b) => b.stars - a.stars + (rng.next() - 0.5))[0], c = had ?? coach(g, r, 1, rng); if (!had) g.staff.push(c); hire(g, t, c.id); } }   // a beginner takes the job when nobody else is free
}
export function newStaff(g: Game, rng: Rng) { g.staff = []; for (const [r] of ROLES) for (const s of STARS) g.staff.push(coach(g, r, s, rng)); fillStaff(g, rng); }
/** Summer: contracts of two seasons end, some coaches stop, new ones appear. The player hires first, the others when the season starts. */
export function staffSummer(g: Game, rng: Rng) {
  for (const c of [...g.staff]) if (g.season - c.born > 62 && rng.chance(0.35)) { if (human(g, c.tid)) tell(g, 'retire', `${c.first} ${c.last}, your ${ROLES.find(r => r[0] === c.role)![1].toLowerCase()}, retires.`, { tid: c.tid, big: true }); g.staff.splice(g.staff.indexOf(c), 1); g.staff.push(coach(g, c.role, c.stars, rng)); }
  for (const c of g.staff) { if (!c.tid && rng.chance(0.25)) c.stars = Math.max(1, Math.min(5, c.stars + (rng.chance(0.5) ? 1 : -1))); if (c.tid && c.exp <= g.season) { if (human(g, c.tid)) tell(g, 'sign', `The contract of ${c.first} ${c.last} (${ROLES.find(r => r[0] === c.role)![1].toLowerCase()}) has ended.`, { tid: c.tid, big: true }); c.tid = null; } }
  fillStaff(g, rng, t => human(g, t));
}
export const staffReady = (g: Game, rng: Rng) => fillStaff(g, rng);

// ------------------------------------------------------------------ training
/** P: hard weeks and a light last one, so that the shape is there on race day; needs a break of at least two weeks. */
export type Load = 'L' | 'N' | 'H' | 'P';
const LOAD = { L: 0.5, N: 1, H: 1.5 }; export const LOADS: [Load, string][] = [['L', 'Light'], ['N', 'Normal'], ['H', 'Hard'], ['P', 'Peak']];
const KEEP = 0.8, TIRE = 1.2, STAY = 0.2, FIT0 = 1 / (1 - KEEP), FAT0 = TIRE / (1 - STAY), BASE = FIT0 - FAT0;
export interface Week { ev: string; place: string; nat: string; lvl: string; date: string; weeks: number }
/** The events of the season; the plan has one training load for the weeks before each. */
export function weeksOf(g: Game): Week[] {
  const out: Week[] = []; for (const d of cal(g)) if (d.lvl !== 'IBU' && d.lvl !== 'STAR' && out.at(-1)?.ev !== d.ev) out.push({ ev: d.ev, place: d.place, nat: d.nat, lvl: d.lvl, date: d.date, weeks: 0 });
  out.forEach((w, i) => { w.weeks = i ? Math.max(1, Math.round((+new Date(w.date) - +new Date(out[i - 1].date)) / 6048e5)) : 4; }); return out;
}
/** used: the hard weeks of this winter. A body answers best to the first block; every further one brings less. */
const step = (s: { fit: number; fat: number; worn?: number; used?: number }, l: Load, weeks: number) => { s.worn = 0; for (let i = 0; i < weeks; i++) { const x = l !== 'P' ? LOAD[l] : i === weeks - 1 ? LOAD.L : LOAD.H, u = s.used ?? 0; if (x > 1) s.used = u + 1; s.fit = s.fit * KEEP + (x > 1 ? 1 + (x - 1) / (1 + 0.2 * u) : x); s.fat = s.fat * STAY + TIRE * x * x; s.worn = Math.max(s.worn, s.fat); } };
/** Share of the course time: a hard week before a race costs about half a percent, a peak gives as much. */
const effect = (s: { fit: number; fat: number }) => -(s.fit - s.fat - BASE) * 0.0058;
export const PRESETS: [string, string][] = [['steady', 'Steady'], ['breaks', 'Build in the breaks'], ['big', 'Peak for the championships'], ['end', 'Peak for the last weeks']];
export function preset(g: Game, k: string): string {
  const w = weeksOf(g), n = w.length, i = k === 'big' ? w.findIndex(x => x.lvl !== 'WC') : n - 2;
  return w.map((x, j) => (k === 'steady' || i < 0 ? 'N' : k === 'breaks' ? (x.weeks > 2 ? 'P' : 'N') : j < i - 1 || j > i + (k === 'end' ? 1 : 0) ? 'N' : k === 'big' && j < i ? 'N' : j === i - 1 ? (x.weeks > 2 ? 'P' : 'H') : x.weeks > 1 ? 'P' : 'L')).join('');
}
export const planOf = (g: Game, tid: string) => { const n = weeksOf(g).length, p = g.plan[tid] ?? ''; return (p + 'N'.repeat(n)).slice(0, n); };
/** Expected shape at every event if the plan is kept, as percent faster (+) or slower (−). */
export function forecast(g: Game, plan: string) { const s = { fit: FIT0, fat: FAT0 }; return weeksOf(g).map((w, i) => { step(s, plan[i] as Load, w.weeks); return -effect(s) * 100; }); }
/** Called when an event begins: the training of the weeks before it. */
export function train(g: Game, ev: string, rng: Rng) {
  const w = weeksOf(g), i = w.findIndex(x => x.ev === ev); if (i < 0) return; const plans = new Map(TEAMS.map(t => [t.tid, planOf(g, t.tid)]));
  for (const a of live(g)) { a.wave = i && a.wave != null ? REAL.waveKeep * a.wave + Math.sqrt(1 - REAL.waveKeep ** 2) * REAL.waveSd * rng.normal() : REAL.waveSd * rng.normal(); if (!a.tid) { a.form = a.wave; continue; } const s: { fit: number; fat: number; worn?: number; used?: number } = { fit: a.fit ?? FIT0, fat: a.fat ?? FAT0, used: a.used }; step(s, plans.get(a.tid)![i] as Load, w[i].weeks); a.fit = s.fit; a.fat = s.fat; a.worn = s.worn; a.used = s.used; a.form = effect(s) + a.wave; work(g, a, w[i].weeks); }
}
/** Besides the plan of the team everybody works on one thing of his own. */
export const FOCUS: [Focus, string][] = [['ski', 'Speed'], ['prone', 'Prone'], ['stand', 'Standing'], ['range', 'Range speed'], ['cl', 'Climbing'], ['dn', 'Downhill and corners'], ['en', 'Endurance'], ['fi', 'Last lap'], ['ne', 'Nerves'], ['wi', 'Shooting in the wind'], ['co', 'Consistency'], ['bo', 'Health']];
const AVG = { ski: [0.056, 0.036], range: [0.097, 0.062], prone: [-0.19, -0.47], stand: [-0.19, -0.4] } as const;
/** The four big skills over a summer: the weaker somebody is at a thing, the more there is to win by working on it. */
export function gainOf(a: Athlete, k: 'ski' | 'range' | 'prone' | 'stand', age: number): number {
  const w = (a[k] - AVG[k][0]) / AVG[k][1], room = Math.max(0.35, Math.min(1.9, 1 + 0.5 * w)), young = age <= 22 ? 1.2 : age <= 26 ? 1 : age <= 30 ? 0.6 : 0.3;
  return young * room * { ski: -0.0012, range: -0.017, prone: 0.1, stand: 0.08 }[k];
}
/** Seconds a sprint gets faster after a year of it; nothing for what cannot be put in seconds. */
export function worthOf(g: Game, a: Athlete, f: Focus): number | null {
  const age = ageOf(a, g.season), km = a.g === 'M' ? 10 : 7.5, way = km * REAL.perKm[a.g];
  if (f === 'ski') return -gainOf(a, f, age) * way; if (f === 'range') return -gainOf(a, f, age) * 2 * REAL.range[a.g]; if (f === 'prone' || f === 'stand') return 5 * REAL.loop[a.g] * (hitP({ ...a, [f]: a[f] + gainOf(a, f, age) }, f === 'stand') - hitP(a, f === 'stand'));
  if (!WORTH[f]) return null; const s = Math.min(1.5 - (a.up?.[f] ?? 0), stepOf(g, a, f)); return s * way * WORTH[f];
}
/** How far a year of work goes: the less a step of a skill is worth, the quicker it is learnt, so that nothing is a waste of a winter. */
const PACE: Partial<Record<Focus, number>> = { cl: 0.42, dn: 0.42, en: 0.52, fi: 0.55, wi: 0.62, co: 0.65, ne: 0.9, bo: 0.75 };
const stepOf = (g: Game, a: Athlete, f: Focus) => { const age = ageOf(a, g.season); return (PACE[f] ?? 0.42) * (age <= 23 ? 1.2 : age <= 27 ? 1 : age <= 31 ? 0.65 : 0.35) * (1 + 0.12 * ((f === 'ne' || f === 'wi' ? starsOf(g, a.tid, 'shoot') : starsOf(g, a.tid, 'ski')) - 2.6)); };
export function focusOf(g: Game, a: Athlete): Focus {
  if (a.foc) return a.foc; if (ageOf(a, g.season) <= 24) return (['ski', 'prone', 'stand', 'range'] as Focus[]).map(k => [k, worthOf(g, a, k)!] as const).sort((x, y) => y[1] - x[1])[0][0];
  const t = traits(a, g.season); return (['cl', 'dn', 'en', 'co', 'wi', 'fi'] as TK[]).sort((x, y) => t[x] - t[y])[0] as Focus;
}
/** The finer traits move a little every week of the winter, less with age. */
function work(g: Game, a: Athlete, weeks: number) {
  const f = focusOf(g, a); if (f === 'ski' || f === 'range' || f === 'prone' || f === 'stand') return; const up = (a.up ??= {}), s = stepOf(g, a, f);
  up[f] = Math.min(1.5, (up[f] ?? 0) + (s * weeks) / 20);
}
/** Tired athletes fall ill more often. */
export const strain = (a: Athlete) => 1 + 0.45 * Math.max(0, (a.worn ?? a.fat ?? FAT0) - FAT0);
export function startTraining(g: Game) { for (const a of live(g)) { a.u0 = { ...a.up }; if (a.up) for (const k in a.up) a.up[k]! *= 0.92; a.fit = FIT0; a.fat = FAT0; a.form = 0; delete a.used; } g.plan = {}; for (const t of TEAMS) if (!human(g, t.tid)) { const h = hash(`${t.tid}plan${g.season}`); g.plan[t.tid] = preset(g, h < 0.3 ? 'steady' : h < 0.6 ? 'breaks' : h < 0.85 ? 'big' : 'end'); } }
/** Games saved before there were coaches and training plans. */
export function upgrade(g: Game, all: Athlete[] = [], legends?: Legend[]) { shape(g.fmt); if (!g.staff) withRng(g, rng => newStaff(g, rng)); if (!g.plan) { g.plan = {}; for (const a of live(g)) { a.fit = FIT0; a.fat = FAT0; a.form = 0; } }
  // historic names come back without Jr., II and the like
  { const SX = / (Jr\.|III|IV|V|VI)$/, had = live(g).concat(Object.values(g.athletes)).filter(a => a.leg != null && SX.test(a.last)); if (had.length) { const m = new Map(had.map(a => [`${a.first} ${a.last}`, `${a.first} ${a.last.replace(SX, '')}`])); for (const a of new Set(had)) { a.tk = a.last; a.last = a.last.replace(SX, ''); } const fix = (t: string) => t.replace(/[^.,;:!?()]*? (?:Jr\.|III|IV|VI|V)(?![\p{L}])/gu, z => { for (const [k, v] of m) if (z.includes(k)) z = z.replace(k, v); return z; }); for (const n of g.news) n.t = fix(n.t); for (const x of g.trades) x.text = fix(x.text); } }
  if (g.nm !== 2) { g.nm = 2; const f = former(g.me); if (f && !g.own?.[g.me]) g.own = { ...g.own, [g.me]: f }; for (const t of TEAMS) if (t.tid !== g.me && FORMER[t.tid] !== t.name) renamed(g, FORMER[t.tid], t.name); }   // the big brands came; the manager's own team keeps its name
  wear(g.own);
  if (!g.capV) { g.capV = 1; for (const a of live(g)) if (a.c) a.c.sal = Math.max(0.01, Math.min(0.17, Math.round(a.c.sal * 0.6 * 200) / 200)); for (const d of g.dead) d.sal *= 0.6; g.bids = []; setEco(g); }   // salaries became shares of a roomier cap
  if (!g.wide) { g.wide = 1; for (const a of live(g)) { widen(a); widen(a.tal); } setEco(g); }
  if (!g.fast && all.length) { g.fast = 1; if (g.season === 2027 && ['season', 'recap', 'fantasy'].includes(g.phase)) { for (const a of all) { const z = g.athletes[a.id]; if (z && z.last === a.last) { for (const k of ['ski', 'range', 'prone', 'stand'] as const) z[k] = a[k]; z.tal = { ...a.tal }; } } setEco(g); } }   // speeds measured in World Cup starts, for games still in their first season
  if (g.fmt?.top === 0.2) lessPay(g);
  if (g.capV === 2) { morePay(g); g.capV = 3; } else if (g.capV !== 3) { newPay(g); g.capV = 3; }   // the elite is paid far better than the middle of the field
  if (g.tm !== 2) { g.tm = 2; for (const a of live(g)) { a.fit = FIT0; a.fat = FAT0; } }   // the training model was made anew
  if (!g.sq) { g.sq = SQUAD; if (g.phase === 'season' || g.phase === 'recap') sixth(g); else if (g.phase === 'fantasy' && g.draft) { const N = TEAMS.length, first = g.draft.slice(0, N).map(p => p.tid); for (let i = g.draft.length; i < N * SQUAD * 2; i++) { const r = Math.floor(i / N), t = first[r % 2 ? N - 1 - (i % N) : i % N]; g.draft.push({ n: i + 1, round: r + 1, tid: t, orig: t }); } } }
  if (g.phase === 'season' && g.star !== g.season) { const k = calendar(g.season).findIndex(d => d.lvl === 'STAR'); if (g.next <= k) g.star = g.season; }
  backfill(g);
  for (const p of g.past) for (const a of p.awards ?? []) { if (a.k === 'small' && !a.d) a.d = ({ Sprint: 'SP', Pursuit: 'PU', Individual: 'IN', 'Mass start': 'MS' } as Record<string, string>)[a.l.split(' globe')[0]]; const c = a.id && g.athletes[a.id]?.car.find(z => z.s === p.s), t = a.k === 'globe' ? 'ALL' : a.k === 'small' ? a.d : ''; if (c && t && !c.ti?.includes(t)) c.ti = [...(c.ti ?? []), t]; }   // titles by discipline came later
  if (legends && g.phase === 'season' && g.season === 2027 && !live(g).some(a => a.leg != null)) { firstClass(g, legends); for (const a of live(g)) if (a.leg != null) { a.fit = FIT0; a.fat = FAT0; } }   // the first class came later
  if (g.phase === 'season' && !g.pre && !g.done.length) preview(g);
  return g; }
