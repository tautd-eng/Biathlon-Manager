// What older games need to go on.
import { human } from './mates';
import { calendar } from './calendar';
import { preview } from './league';
import { Athlete, type Focus, type Legend, ovr, widen } from './model';
import { TK, traits } from './traits';
import { EV, backfill, cal, firstClass, hash, live, renamed, tell, withRng } from './game';
import type { Game } from './game';
import { FORMER, SQUAD, TEAMS, former, shape, wear } from './teams';
import { lessPay, morePay, newPay, setEco, sixth } from './econ';
import { type Fx, NO, fxOf } from './tree';
/** What a game saved by an older version needs. */
/** The game comes from a newer version than this page. */
export class TooNew extends Error { constructor() { super('This game has gone on with a newer version of Biathlon Manager. Load the new version, then open it again.'); } }
export const ahead = (g: Game) => (g.ev ?? 0) > EV;
/** Made or written over by an older page. */
export const behind = (g: Game) => (g.ev ?? 0) < EV || g.tm !== 3;
export function upgrade(g: Game, all: Athlete[] = [], legends?: Legend[]) { if (ahead(g)) throw new TooNew(); g.ev = EV; shape(g.fmt); g.skis ??= {}; g.tree ??= {}; delete (g as { staff?: unknown }).staff; 
  // historic names come back without Jr., II and the like
  { const SX = / (Jr\.|III|IV|V|VI)$/, had = live(g).concat(Object.values(g.athletes)).filter(a => a.leg != null && SX.test(a.last)); if (had.length) { const m = new Map(had.map(a => [`${a.first} ${a.last}`, `${a.first} ${a.last.replace(SX, '')}`])); for (const a of new Set(had)) { a.tk = a.last; a.last = a.last.replace(SX, ''); } const fix = (t: string) => t.replace(/[^.,;:!?()]*? (?:Jr\.|III|IV|VI|V)(?![\p{L}])/gu, z => { for (const [k, v] of m) if (z.includes(k)) z = z.replace(k, v); return z; }); for (const n of g.news) n.t = fix(n.t); for (const x of g.trades) x.text = fix(x.text); } }
  if (g.nm !== 2) { g.nm = 2; const f = former(g.me); if (f && !g.own?.[g.me]) g.own = { ...g.own, [g.me]: f }; for (const t of TEAMS) if (t.tid !== g.me && FORMER[t.tid] !== t.name) renamed(g, FORMER[t.tid], t.name); }   // the big brands came; the manager's own team keeps its name
  wear(g.own);
  if (!g.capV) { g.capV = 1; for (const a of live(g)) if (a.c) a.c.sal = Math.max(0.01, Math.min(0.17, Math.round(a.c.sal * 0.6 * 200) / 200)); for (const d of g.dead) d.sal *= 0.6; g.bids = []; setEco(g); }   // salaries became shares of a roomier cap
  if (!g.wide) { g.wide = 1; for (const a of live(g)) { widen(a); widen(a.tal); } setEco(g); }
  if (!g.fast && all.length) { g.fast = 1; if (g.season === 2027 && ['season', 'recap', 'fantasy'].includes(g.phase)) { for (const a of all) { const z = g.athletes[a.id]; if (z && z.last === a.last) { for (const k of ['ski', 'range', 'prone', 'stand'] as const) z[k] = a[k]; z.tal = { ...a.tal }; } } setEco(g); } }   // speeds measured in World Cup starts, for games still in their first season
  if (g.fmt?.top === 0.2) lessPay(g);
  if (g.capV === 2) { morePay(g); g.capV = 3; } else if (g.capV !== 3) { newPay(g); g.capV = 3; }   // the elite is paid far better than the middle of the field
  if (g.tm !== 3) { g.tm = 3; const W: Record<string, Focus> = { ski: 'ski', cl: 'ski', dn: 'ski', en: 'ski', fi: 'ski', prone: 'shoot', stand: 'shoot', ne: 'shoot', wi: 'shoot', range: 'range' }; for (const a of live(g)) { a.fat = 0.4; a.o0 = ovr(a); if (a.foc) a.foc = W[a.foc] ?? (['all', 'shoot'].includes(a.foc) ? a.foc : undefined); for (const k of ['fit', 'worn', 'used', 'fw']) delete (a as unknown as Record<string, unknown>)[k]; } delete (g as { plan?: unknown }).plan; for (const t in g.tree) g.tree[t].p = g.tree[t].p.filter(k => k[0] !== 'f'); }   // two settings for everybody instead of a plan for the team; the branch Future is gone
  if (!g.skt) { g.skt = {}; g.skis = {}; for (const r of g.done) if (r.cond.deg == null) delete r.sk; }   // the skis became a guess about the temperature
  if (!g.sq) { g.sq = SQUAD; if (g.phase === 'season' || g.phase === 'recap') sixth(g); else if (g.phase === 'fantasy' && g.draft) { const N = TEAMS.length, first = g.draft.slice(0, N).map(p => p.tid); for (let i = g.draft.length; i < N * SQUAD * 2; i++) { const r = Math.floor(i / N), t = first[r % 2 ? N - 1 - (i % N) : i % N]; g.draft.push({ n: i + 1, round: r + 1, tid: t, orig: t }); } } }
  if (g.phase === 'season' && g.star !== g.season) { const k = calendar(g.season).findIndex(d => d.lvl === 'STAR'); if (g.next <= k) g.star = g.season; }
  backfill(g);
  for (const p of g.past) for (const a of p.awards ?? []) { if (a.k === 'small' && !a.d) a.d = ({ Sprint: 'SP', Pursuit: 'PU', Individual: 'IN', 'Mass start': 'MS' } as Record<string, string>)[a.l.split(' globe')[0]]; const c = a.id && g.athletes[a.id]?.car.find(z => z.s === p.s), t = a.k === 'globe' ? 'ALL' : a.k === 'small' ? a.d : ''; if (c && t && !c.ti?.includes(t)) c.ti = [...(c.ti ?? []), t]; }   // titles by discipline came later
  if (legends && g.phase === 'season' && g.season === 2027 && !live(g).some(a => a.leg != null)) { firstClass(g, legends); for (const a of live(g)) if (a.leg != null) a.fat = 0.4; }   // the first class came later
  if (g.phase === 'season' && !g.pre && !g.done.length) preview(g);
  return g; }
