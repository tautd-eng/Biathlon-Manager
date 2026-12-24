// A season: teams, the real 2026–27 calendar, World Cup and IBU Cup, World Championships by nation.
import { Athlete, G, Rng, lost, ageOf } from './model';
import { Cond, Disc, DISC, Row, pointsFor, relay, relayPoints, solo, weather } from './race';
import { SQUAD, TEAMS } from './teams';
export type Lvl = 'WC' | 'IBU' | 'WCH';
export interface RaceDef { n: number; lvl: Lvl; place: string; nat: string; date: string; d: Disc; g: G | 'X' }
export interface Done { def: RaceDef; rows: Row[]; cond: Cond }
export interface Season { season: number; rng: Rng; athletes: Record<string, Athlete>; cal: RaceDef[]; done: Done[]; next: number }

const WC: [string, string, string][] = [
  ['Kontiolahti', 'FIN', '1126 M IN,1127 W IN,1128 X MX,1128 X SX,1129 M SP,1129 W SP'],
  ['Hochfilzen', 'AUT', '1204 M SP,1204 W SP,1205 M PU,1205 W PU,1206 M RL,1206 W RL'],
  ['Le Grand-Bornand', 'FRA', '1210 W SP,1211 M SP,1212 M PU,1212 W PU,1213 M MS,1213 W MS'],
  ['Pokljuka', 'SLO', '0102 M SP,0102 W SP,0103 M RL,0103 W RL'],
  ['Ruhpolding', 'GER', '0106 W RL,0107 M RL,0108 W SP,0109 M SP,0110 M PU,0110 W PU'],
  ['Antholz-Anterselva', 'ITA', '0114 M IN,0115 W IN,0116 X MX,0116 X SX,0117 M MS,0117 W MS'],
  ['Nové Město', 'CZE', '0121 W SP,0122 M SP,0123 M RL,0123 W MS,0124 M MS,0124 W RL'],
  ['Oberhof', 'GER', '0304 M SP,0305 W SP,0306 M PU,0306 W PU,0307 M RL,0307 W RL'],
  ['Östersund', 'SWE', '0311 W IN,0312 M IN,0313 X MX,0313 X SX,0314 M MS,0314 W MS'],
  ['Oslo Holmenkollen', 'NOR', '0318 M SP,0319 W SP,0320 M PU,0320 W PU,0321 M MS,0321 W MS'],
];
const WCH: [string, string, string][] = [['Otepää', 'EST', '0210 X MX,0212 M SP,0213 W SP,0214 M PU,0214 W PU,0216 X SX,0217 M IN,0218 W IN,0219 M RL,0220 W RL,0221 M MS,0221 W MS']];
const IBU: [string, string, string][] = [
  ['Idre Fjäll', 'SWE', '1126 M SP,1126 W SP,1128 M SP,1128 W SP,1129 M PU,1129 W PU'], ['Sjusjøen', 'NOR', '1203 M SI,1203 W SI,1204 M SP,1204 W SP,1205 M MS,1205 W MS'],
  ['Obertilliach', 'AUT', '1217 M SP,1217 W SP,1219 M MS,1219 W MS'], ['Arber', 'GER', '0107 M SI,0107 W SI,0109 M SP,0109 W SP,0110 M PU,0110 W PU'],
  ['Goms', 'SUI', '0116 M SP,0116 W SP,0117 M MS,0117 W MS'], ['Pokljuka', 'SLO', '0205 M SP,0205 W SP,0206 M PU,0206 W PU'],
  ['Ridnaun', 'ITA', '0304 M SI,0304 W SI,0306 M SP,0306 W SP,0307 M MS,0307 W MS'], ['Martell', 'ITA', '0312 M SP,0312 W SP,0313 M PU,0313 W PU'],
];
export function calendar(season: number): RaceDef[] {
  const out: RaceDef[] = [];
  for (const [lvl, L] of [['WC', WC], ['WCH', WCH], ['IBU', IBU]] as const) for (const [place, nat, p] of L) for (const r of p.split(',')) {
    const [md, g, d] = r.split(' '); const mo = +md.slice(0, 2);
    out.push({ n: 0, lvl, place, nat, date: `${mo > 7 ? season - 1 : season}-${md.slice(0, 2)}-${md.slice(2)}`, d: d as Disc, g: g as any });
  }
  out.sort((a, b) => a.date.localeCompare(b.date)); out.forEach((r, i) => { r.n = i; });
  return out;
}
/** What a team sees in an athlete: seconds lost now, less what he should still gain (peak at about 27). */
export const worth = (a: Athlete, season: number) => lost(a) - Math.min(22, 3.2 * Math.max(0, 26 - ageOf(a, season)));
/** First season: Red Bull keeps its own athletes, then a snake draft fills every team with 6 men and 6 women. */
export function newSeason(all: Athlete[], seed: number, season = 2027): Season {
  const rng = new Rng(seed), athletes: Record<string, Athlete> = {}; for (const a of all) athletes[a.id] = { ...a, tid: null };
  const order = TEAMS.map(t => t.tid); for (let i = order.length - 1; i > 0; i--) { const j = rng.int(i + 1); [order[i], order[j]] = [order[j], order[i]]; }
  for (const g of ['M', 'W'] as G[]) {
    const pool = Object.values(athletes).filter(a => a.g === g).sort((a, b) => worth(a, season) - worth(b, season));
    const size = (t: string) => pool.filter(a => a.tid === t).length;
    for (const a of pool) if (a.redBull && size('RBL') < SQUAD) a.tid = 'RBL';
    const o = g === 'M' ? order : [...order].reverse();
    for (let r = 0; r < SQUAD; r++) for (const t of r % 2 ? [...o].reverse() : o) if (size(t) <= r) { const a = pool.find(x => !x.tid); if (a) a.tid = t; }
  }
  return { season, rng, athletes, cal: calendar(season), done: [], next: 0 };
}
const best = (xs: Athlete[]) => [...xs].sort((a, b) => lost(a) - lost(b));
/** Relay sides: best four (mixed: two women, two men; single mixed: one each, two turns). */
export function side(xs: Athlete[], d: Disc, g: G | 'X'): Athlete[] | null {
  const m = best(xs.filter(a => a.g === 'M')), w = best(xs.filter(a => a.g === 'W'));
  if (g !== 'X') { const q = (g === 'M' ? m : w).slice(0, 4); return q.length === 4 ? [q[2], q[1], q[3], q[0]] : null; }
  // the single mixed takes the next pair, so the stars run the mixed relay
  if (d === 'SX') { const a = w[2] ?? w[0], b = m[2] ?? m[0]; return a && b ? [a, b, a, b] : null; }
  return m.length > 1 && w.length > 1 ? [w[1], w[0], m[1], m[0]] : null;
}
/** Total Score of one competition (World Cup points of the season so far). */
export function totals(s: Season, lvl: Lvl, g: G) {
  const p: Record<string, { pts: number; wins: number; pod: number; n: number }> = {};
  for (const r of s.done) if (r.def.lvl === lvl && r.def.g === g && !DISC[r.def.d].rel) for (const x of r.rows) { const q = (p[x.id] ??= { pts: 0, wins: 0, pod: 0, n: 0 }); q.n++; q.pts += pointsFor(x.rank); if (x.rank === 1) q.wins++; if (x.rank <= 3) q.pod++; }
  return Object.entries(p).map(([id, v]) => ({ id, ...v })).sort((a, b) => b.pts - a.pts);
}
/** Team standings: the three best of each team in every race, plus relays. */
export function teamTable(s: Season) {
  const p = Object.fromEntries(TEAMS.map(t => [t.tid, { tid: t.tid, pts: 0, wins: 0, pod: 0 }]));
  for (const r of s.done) if (r.def.lvl === 'WC') {
    const rel = DISC[r.def.d].rel, n: Record<string, number> = {};
    for (const x of r.rows) { const q = p[x.tid!]; if (!q) continue; n[x.tid!] = (n[x.tid!] ?? 0) + 1; if (n[x.tid!] <= 3) q.pts += rel ? relayPoints(x.rank) : pointsFor(x.rank); if (x.rank === 1) q.wins++; if (x.rank <= 3) q.pod++; }
  }
  return Object.values(p).sort((a, b) => b.pts - a.pts);
}
function field(s: Season, def: RaceDef): Athlete[] {
  const g = def.g as G, all = Object.values(s.athletes).filter(a => a.g === g);
  if (def.lvl === 'IBU') return all.filter(a => !a.tid);
  if (def.lvl === 'WC') return all.filter(a => a.tid);
  const per: Record<string, number> = {}; return best(all).filter(a => (per[a.nat] = (per[a.nat] ?? 0) + 1) <= 4);   // championships: four per nation
}
/** Runs the next race of the calendar. */
export function runNext(s: Season): Done | null {
  const def = s.cal[s.next]; if (!def) return null;
  const cond = weather(s.rng); let rows: Row[];
  if (DISC[def.d].rel) {
    const by: Record<string, Athlete[]> = {};
    for (const a of Object.values(s.athletes)) { const k = def.lvl === 'WCH' ? a.nat : a.tid; if (k) (by[k] ??= []).push(a); }
    const sides = Object.entries(by).map(([tid, xs]) => ({ tid, legs: side(xs, def.d, def.g)! })).filter(x => x.legs);
    rows = relay(sides, def.d, s.rng, cond);
  } else {
    let f = field(s, def), gaps: Record<string, number> | undefined;
    if (def.d === 'PU') {
      const sp = [...s.done].reverse().find(r => r.def.lvl === def.lvl && r.def.place === def.place && r.def.g === def.g && r.def.d === 'SP')!;
      gaps = Object.fromEntries(sp.rows.slice(0, 60).map(x => [x.id, x.t - sp.rows[0].t])); f = f.filter(a => a.id in gaps!);
    }
    if (def.d === 'MS') {
      const rank = totals(s, def.lvl, def.g as G).map(x => x.id), pos = new Map(rank.map((id, i) => [id, i]));
      f = [...f].sort((a, b) => (pos.get(a.id) ?? 999) - (pos.get(b.id) ?? 999) || lost(a) - lost(b)).slice(0, def.lvl === 'IBU' ? 60 : 30);
    }
    rows = solo(f, def.d, s.rng, cond, gaps);
  }
  const done = { def, rows, cond }; s.done.push(done); s.next++; return done;
}
