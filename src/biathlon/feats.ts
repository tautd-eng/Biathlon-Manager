// Achievements of the account: they are kept across all games and devices, once won for ever.
// Each is read from the state of a game, so nothing has to be counted while playing, and an old game brings what it has already earned.
import { DISC } from './race';
import { type Done, type Game, live, name, teamTable } from './game';
import type { Athlete } from './model';
import { TEAMS } from './teams';
import { ledIn } from './jobs';
import { noteRead, noteWrite, onState, state, userId } from './online';

export type Level = 1 | 2 | 3 | 4;
export const LEVELS: [Level, string][] = [[1, 'First steps'], [2, 'Established'], [3, 'Elite'], [4, 'Legend']];
/** Sums over all games of the account. */
interface Sums { wins: number; relays: number; titles: number; globes: number; small: number; medals: number; seasons: number; brands: number; /** the teams with a title */ tt?: string[] }
type Sum = Exclude<keyof Sums, 'tt'>;
interface Ctx { g: Game; me: string; /** World Cup and championship races of this season, without the show */ R: Done[]; solo: Done[]; rel: Done[]; mine: (r: Done) => Done['rows']; car: { a: Athlete; c: Athlete['car'][number] }[]; past: Game['past']; table: (p: Game['past'][number]) => string[]; from: number; /** the team I ran in a season */ led: (s: number) => string }
export interface Feat { id: string; lv: Level; t: string; d: string; /** what was done, for the page */ is?: (c: Ctx) => string | false | undefined; sum?: Sum; n?: number }
const won = (c: Ctx, k: string) => { const z = c.car.find(z => z.c.ti?.includes(k)); return z && `${name(z.a)}, ${z.c.s - 1}–${`${z.c.s}`.slice(2)}`; };
const at = (r: Done) => `${DISC[r.def.d].name}, ${r.def.place}`, gold = (c: Ctx, what: string) => { const z = c.car.find(z => z.c.medals.some(m => m.startsWith(`Gold · ${what}`))); if (z) return name(z.a); const r = c.R.find(r => r.def.lvl === (what === 'Olympics' ? 'OG' : 'WCH') && r.rows[0].tid === c.me); return r && at(r); };
const awarded = (c: Ctx, k: string) => { for (const p of c.past) for (const a of p.awards ?? []) if (a.k === k && a.id && c.car.some(z => z.a.id === a.id && z.c.s === p.s)) return `${name(c.g.athletes[a.id])}, ${a.l}`; };
const row = (c: Ctx, n: number) => { let k = 0, s = -1; for (const p of c.past) { k = p.teams[0] === c.led(p.s) && (k === 0 || p.s === s + 1) ? k + 1 : p.teams[0] === c.led(p.s) ? 1 : 0; s = p.s; if (k >= n) return n > 1 ? `the last one in ${p.s}` : `Season ${p.s - 1}–${`${p.s}`.slice(2)}`; } };
const cup = (c: Ctx, ks: string[]) => { const p = c.past.find(p => ks.some(k => p.cups?.[k] === c.led(p.s))); return p && `Season ${p.s - 1}–${`${p.s}`.slice(2)}`; };
const best = (c: Ctx, f: (r: Done) => boolean) => { const r = c.solo.find(f); return r && at(r); }, sumOf = (v: number[]) => v.reduce((a, b) => a + b, 0), firstMine = (c: Ctx, r: Done) => r.rows[0].tid === c.me;
export const FEATS: Feat[] = [
  { id: 'start', lv: 1, t: 'On the start line', d: 'Finish your first race as a manager.', is: c => c.R[0] && at(c.R[0]) },
  { id: 'points', lv: 1, t: 'In the points', d: 'Three of your athletes among the first 40 of one race.', is: c => best(c, r => c.mine(r).filter(x => x.rank <= 40).length >= 3) },
  { id: 'pod', lv: 1, t: 'Flowers', d: 'One of your athletes on the podium.', is: c => best(c, r => c.mine(r).some(x => x.rank <= 3)) },
  { id: 'clean', lv: 1, t: 'Clean sheet', d: 'A race without a single miss.', is: c => best(c, r => c.mine(r).some(x => x.miss.length > 0 && sumOf(x.miss) === 0)) },
  { id: 'win', lv: 1, t: 'First victory', d: 'Win a race.', is: c => best(c, r => firstMine(c, r)) },
  { id: 'rpod', lv: 1, t: 'Four for one', d: 'A relay of yours on the podium.', is: c => { const r = c.rel.find(r => c.mine(r).some(x => x.rank <= 3)); return r && at(r); } },
  { id: 'trade', lv: 1, t: 'Let’s make a deal', d: 'Trade with another team.', is: c => { const n = (s: number) => TEAMS.find(t => t.tid === c.led(s))!.name, x = c.g.trades.find(x => x.mine && x.s >= c.from && (x.text.includes(n(x.s)) || x.text.includes(n(c.g.season)))); return x && 'done'; } },
  { id: 'sign', lv: 1, t: 'Signed and sealed', d: 'Win over a free agent during the summer rounds.', is: c => { const s = c.g.signs?.find(s => s.t === c.g.me), a = s && c.g.athletes[s.id]; return s && (a ? name(a) : 'done'); } },
  { id: 'draft', lv: 1, t: 'Eye for talent', d: 'Draft a junior.', is: c => { const a = live(c.g).find(a => a.drafted?.tid === c.g.me && a.tid === c.g.me && a.drafted.s >= c.from); return a && name(a); } },
  { id: 'own', lv: 1, t: 'My own colours', d: 'Give your team its own name and look.', is: c => c.g.own?.[c.g.me] && c.g.own[c.g.me].name },
  { id: 'season', lv: 1, t: 'Until the last race', d: 'Finish a whole season.', sum: 'seasons', n: 1 },
  { id: 'half', lv: 1, t: 'The better half', d: 'Finish a season in the better half of the table.', is: c => { const p = c.past.find(p => { const i = c.table(p).indexOf(c.led(p.s)); return i >= 0 && i < c.table(p).length / 2; }); return p && `Place ${c.table(p).indexOf(c.led(p.s)) + 1} in ${p.s}`; } },

  { id: 'teampod', lv: 2, t: 'Among the best three', d: 'Finish a season among the first three teams.', is: c => { const p = c.past.find(p => p.teams.includes(c.led(p.s))); return p && `Place ${p.teams.indexOf(c.led(p.s)) + 1} in ${p.s}`; } },
  { id: 'two', lv: 2, t: 'Shared flowers', d: 'Two of your athletes on the same podium.', is: c => best(c, r => c.mine(r).filter(x => x.rank <= 3).length >= 2) },
  { id: 'rwin', lv: 2, t: 'Anchor leg', d: 'Win a relay.', is: c => { const r = c.rel.find(r => firstMine(c, r)); return r && at(r); } },
  { id: 'in20', lv: 2, t: 'Twenty out of twenty', d: 'All 20 targets in an individual.', is: c => best(c, r => r.def.d === 'IN' && c.mine(r).some(x => sumOf(x.miss) === 0)) },
  { id: 'photo', lv: 2, t: 'Photo finish', d: 'Win a race by less than half a second.', is: c => best(c, r => firstMine(c, r) && r.rows[1].t - r.rows[0].t < 0.5) },
  { id: 'mile', lv: 2, t: 'In a race of its own', d: 'Win by more than 45 seconds.', is: c => best(c, r => firstMine(c, r) && r.rows[1].t - r.rows[0].t > 45) },
  { id: 'hunt', lv: 2, t: 'The hunter', d: 'Win a pursuit after starting tenth or later.', is: c => best(c, r => r.def.d === 'PU' && firstMine(c, r) && r.rows.filter(x => x.start < r.rows[0].start).length >= 9) },
  { id: 'loops', lv: 2, t: 'Against all odds', d: 'Win an individual race with three misses or more.', is: c => best(c, r => firstMine(c, r) && sumOf(r.rows[0].miss) >= 3) },
  { id: 'SP', lv: 2, t: 'Sprint globe', d: 'One of your athletes wins the small crystal globe of the sprint.', is: c => won(c, 'SP') },
  { id: 'PU', lv: 2, t: 'Pursuit globe', d: 'The small crystal globe of the pursuit.', is: c => won(c, 'PU') },
  { id: 'IN', lv: 2, t: 'Individual globe', d: 'The small crystal globe of the individual.', is: c => won(c, 'IN') },
  { id: 'MS', lv: 2, t: 'Mass start globe', d: 'The small crystal globe of the mass start.', is: c => won(c, 'MS') },
  { id: 'U23', lv: 2, t: 'Blue bib', d: 'Have the best athlete under 23.', is: c => won(c, 'U23') },
  { id: 'O33', lv: 2, t: 'Still going strong', d: 'Have the best athlete over 33.', is: c => won(c, 'O33') },
  { id: 'roty', lv: 2, t: 'A star is born', d: 'Rookie of the season in your team.', is: c => awarded(c, 'roty') },
  { id: 'mip', lv: 2, t: 'Well trained', d: 'Most improved athlete of the season in your team.', is: c => awarded(c, 'mip') },
  { id: 'star', lv: 2, t: 'Under the floodlights', d: 'Win the World Team Challenge.', is: c => c.g.done.some(r => r.def.d === 'TP' && firstMine(c, r)) && 'Schalke' },
  { id: 'relaycup', lv: 2, t: 'Stronger together', d: 'Win a relay cup of the season: women, men or mixed.', is: c => cup(c, ['RW', 'RM', 'RX']) },
  { id: 'wins25', lv: 2, t: 'Winning habit', d: '25 individual victories in all your games.', sum: 'wins', n: 25 },

  { id: 'title', lv: 3, t: 'Champions', d: 'Win the team title.', is: c => row(c, 1) },
  { id: 'ALL', lv: 3, t: 'The big crystal globe', d: 'One of your athletes wins the overall World Cup.', is: c => won(c, 'ALL') },
  { id: 'wch', lv: 3, t: 'World champion', d: 'Win gold at the World Championships.', is: c => gold(c, 'Worlds') },
  { id: 'og', lv: 3, t: 'Olympic gold', d: 'Win gold at the Olympic Games.', is: c => gold(c, 'Olympics') },
  { id: 'sweep', lv: 3, t: 'All three steps', d: 'Places one, two and three in one race.', is: c => best(c, r => r.rows.slice(0, 3).every(x => x.tid === c.me)) },
  { id: 'five', lv: 3, t: 'Golden week', d: 'Three gold medals at one championship.', is: c => { const r = c.R.filter(r => r.def.lvl !== 'WC' && r.rows[0].tid === c.me); return r.length >= 3 && r[0].def.place; } },
  { id: 'home', lv: 3, t: 'Home-grown', d: 'An athlete you drafted wins the big globe for you.', is: c => { const z = c.car.find(z => z.c.ti?.includes('ALL') && z.a.drafted?.tid === z.c.tid); return z && name(z.a); } },
  { id: 'hof', lv: 3, t: 'Immortal', d: 'An athlete ends the career in your team and enters the Hall of Fame.', is: c => { const h = c.g.hof?.find(h => h.s >= c.from && c.g.athletes[h.id]?.car.at(-1)?.tid === c.led(h.s)); return h && name(c.g.athletes[h.id]); } },
  { id: 'back', lv: 3, t: 'Title defended', d: 'Win the team title twice in a row.', is: c => row(c, 2) },
  { id: 'friend', lv: 3, t: 'Bragging rights', d: 'Finish a season ahead of every friend in a shared league.', is: c => { const o = Object.keys(c.g.mates ?? {}); if (!o.length) return; const p = c.past.find(p => { const T = c.table(p), i = T.indexOf(c.led(p.s)); return i >= 0 && o.every(t => T.indexOf(t) > i && p.s >= (c.g.mates![t].since ?? 0)); }); return p && `Season ${p.s - 1}–${`${p.s}`.slice(2)}`; } },
  { id: 'wins100', lv: 3, t: 'A hundred', d: '100 individual victories in all your games.', sum: 'wins', n: 100 },
  { id: 'medals20', lv: 3, t: 'Medal cabinet', d: '20 championship medals of your athletes in all your games.', sum: 'medals', n: 20 },
  { id: 'years10', lv: 3, t: 'Ten winters', d: 'Ten finished seasons in all your games.', sum: 'seasons', n: 10 },

  { id: 'both', lv: 4, t: 'King and queen', d: 'The big globe of the women and of the men in the same season.', is: c => { for (const z of c.car) if (z.c.ti?.includes('ALL') && z.a.g === 'W') { const m = c.car.find(y => y.a.g === 'M' && y.c.s === z.c.s && y.c.ti?.includes('ALL')); if (m) return `${name(z.a)} and ${name(m.a)}`; } } },
  { id: 'slam', lv: 4, t: 'Grand slam', d: 'One athlete wins the big globe and all four small ones in a season.', is: c => { const z = c.car.find(z => ['ALL', 'SP', 'PU', 'IN', 'MS'].every(k => z.c.ti?.includes(k))); return z && name(z.a); } },
  { id: 'dynasty', lv: 4, t: 'Dynasty', d: 'Three team titles in a row.', is: c => row(c, 3) },
  { id: 'wins15', lv: 4, t: 'Unstoppable', d: 'One athlete wins ten individual races in a season.', is: c => { const z = c.car.find(z => z.c.wins >= 10); return z && `${name(z.a)}, ${z.c.wins} wins`; } },
  { id: 'cups', lv: 4, t: 'Everything there is', d: 'Win the women’s, the men’s and a relay cup in one season.', is: c => { const p = c.past.find(p => p.cups?.W === c.led(p.s) && p.cups?.M === c.led(p.s) && ['RW', 'RM', 'RX'].some(k => p.cups?.[k] === c.led(p.s))); return p && `Season ${p.s - 1}–${`${p.s}`.slice(2)}`; } },
  { id: 'titles5', lv: 4, t: 'Five stars', d: 'Five team titles in all your games.', sum: 'titles', n: 5 },
  { id: 'brands3', lv: 4, t: 'Wherever I go', d: 'Win the team title with three different teams. You can change teams after every season.', sum: 'brands', n: 3 },
  { id: 'globes10', lv: 4, t: 'Crystal collection', d: 'Ten big globes in all your games.', sum: 'globes', n: 10 },
  { id: 'wins500', lv: 4, t: 'Five hundred', d: '500 individual victories in all your games.', sum: 'wins', n: 500 },
];
function context(g: Game): Ctx {
  const led = (s: number) => ledIn(g, s), me = led(g.season), from = g.since ?? 0, R = g.season >= from ? g.done.filter(r => r.def.lvl !== 'IBU' && r.def.lvl !== 'STAR') : [], past = g.past.filter(p => p.s >= from);
  return { g, me, led, from, R, solo: R.filter(r => !DISC[r.def.d].rel), rel: R.filter(r => DISC[r.def.d].rel), mine: r => r.rows.filter(x => x.tid === me), past, car: Object.values(g.athletes).flatMap(a => a.car.filter(c => c.s >= from && c.tid === led(c.s)).map(c => ({ a, c }))), table: p => (p.table?.length ? p.table.map(t => t.tid) : p.s === g.season && g.phase !== 'season' ? teamTable(g).map(t => t.tid) : p.teams) };
}
function sumsOf(c: Ctx): Sums {
  const now = c.past.at(-1)?.s !== c.g.season, S = (f: (z: Ctx['car'][number]) => number) => sumOf(c.car.map(f)), ti = (ks: string[]) => S(z => (z.c.ti ?? []).filter(k => ks.includes(k)).length);
  const won = c.past.filter(p => p.teams[0] === c.led(p.s)), t = won.length; return { wins: S(z => z.c.wins) + (now ? c.solo.filter(r => r.def.lvl === 'WC' && firstMine(c, r)).length : 0), relays: c.rel.filter(r => firstMine(c, r)).length, titles: t, globes: ti(['ALL']), small: ti(['SP', 'PU', 'IN', 'MS']), medals: S(z => z.c.medals.length), seasons: c.past.length, brands: 0, tt: [...new Set(won.map(p => p.teams[0]))] };
}

// ------------------------------------------------------------------ what the account has
export interface Got { at: number; /** the team, and what it was */ team: string; what?: string }
interface Book { got: Record<string, Got>; /** the sums of every game, so that none is counted twice */ st: Record<string, Sums & { tid: string }> }
const EMPTY = (): Book => ({ got: {}, st: {} }), KEY = (u: string) => `biathlon-feats:${u}`, max = (a?: Sums & { tid: string }, b?: Sums & { tid: string }) => { if (!a || !b) return (a ?? b)!; const r: any = { ...a }; for (const k in b) if (typeof (b as any)[k] === 'number') r[k] = Math.max(r[k] ?? 0, (b as any)[k]); r.tt = [...new Set([...(a.tt ?? []), ...(b.tt ?? [])])]; return r; };
const merge = (a: Book, b: Book): Book => { const got = { ...a.got }; for (const k in b.got) if (!got[k] || b.got[k].at < got[k].at) got[k] = b.got[k]; const st = { ...a.st }; for (const k in b.st) st[k] = max(st[k], b.st[k]); return { got, st }; };
let who = '', book = EMPTY(), dirty = false, timer: ReturnType<typeof setTimeout> | undefined, busy = false; const subs = new Set<() => void>(); export const onFeats = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
const load = (u: string): Book => { try { const b = JSON.parse(localStorage.getItem(KEY(u)) ?? ''); return b?.got ? { ...EMPTY(), ...b } : EMPTY(); } catch { return EMPTY(); } }, keep = () => { try { localStorage.setItem(KEY(who), JSON.stringify(book)); } catch { /* it is online */ } };
/** The achievements of whoever is signed in; nobody signed in: none can be won. */
export const mine = () => ({ on: !!who, got: book.got });
export const total = (k: Sum) => { const v = Object.values(book.st); return k === 'brands' ? new Set(v.flatMap(x => x.tt?.length ? x.tt : x.titles > 0 ? [x.tid] : [])).size : v.reduce((s, x) => s + (x[k] ?? 0), 0); };
/** Reads what other devices have won, joins it with this one and writes it back when there is something new. */
async function sync() {
  if (!who || busy) return; busy = true; const u = who;
  try { const t = await noteRead(); if (u !== who) return; const there: Book = t ? { ...EMPTY(), ...JSON.parse(t) } : EMPTY(), all = merge(book, there), s = JSON.stringify(all), news = s !== JSON.stringify(book); book = all; keep(); if (news) subs.forEach(f => f()); if (Object.keys(all.got).length !== Object.keys(there.got).length || JSON.stringify(all.st) !== JSON.stringify(there.st)) await noteWrite(s); dirty = false; }
  catch { dirty = true; } finally { busy = false; if (dirty && who) later(60000); }   // no connection: it stays here and goes later
}
const later = (ms = 2500) => { clearTimeout(timer); timer = setTimeout(sync, ms); };
const user = () => { const u = state.on ? userId() : ''; if (u === who) return; who = u; book = u ? load(u) : EMPTY(); subs.forEach(f => f()); if (u) void sync(); };
onState(user); user(); if (typeof addEventListener !== 'undefined') addEventListener('online', () => { if (dirty) later(500); });
/** Looks at a game: what has just been won. */
export function look(g: Game, key: string): Feat[] {
  if (!who || !key) return []; const c = context(g), s = { ...sumsOf(c), tid: g.me }, old = JSON.stringify(book.st[key]); book.st[key] = max(book.st[key], s); const out: Feat[] = [], team = TEAMS.find(t => t.tid === g.me)!.name;
  for (const f of FEATS) { if (book.got[f.id]) continue; let w: string | false | undefined; try { w = f.sum ? (total(f.sum) >= f.n! ? `${f.n}` : undefined) : f.is!(c); } catch { w = undefined; } if (!w) continue; book.got[f.id] = { at: Date.now(), team, ...(!f.sum && w !== 'done' ? { what: w } : {}) }; out.push(f); }
  if (out.length || old !== JSON.stringify(book.st[key])) { dirty = true; keep(); later(); subs.forEach(f => f()); } return out;
}
