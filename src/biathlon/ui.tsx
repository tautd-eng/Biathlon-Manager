// Shared pieces of the interface.
import { useEffect, createContext, useContext, useState } from 'react';
import { BIB, type Bib, bibText } from './bibs';
import { Athlete, G, ageOf, lost, ovr, rangeR, shotR, skiR } from './model';
import { DISC } from './race';
import { Game, Lvl, POT, RaceDef, covering, ill, potStep } from './game';
import { FA_CAP, HARD, Y, payroll, pct } from './econ';
import { TEAMS } from './teams';
import { Emblem, Face, Flag, Icon, Ridge } from './art';
export const TD = Object.fromEntries(TEAMS.map(t => [t.tid, t])), GS: G[] = ['W', 'M'];
export const LV: Record<Lvl, string> = { WC: 'World Cup', IBU: 'IBU Cup', WCH: 'World Championships', OG: 'Olympic Games', STAR: 'World Team Challenge' };
export const gName = (g: G | 'X') => (g === 'M' ? 'Men' : g === 'W' ? 'Women' : 'Mixed');
export const day = (d: string) => new Date(d + 'T12:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
export const yr = (s: number) => `${s - 1}–${String(s).slice(2)}`;
export const title = (d: RaceDef) => (d.g === 'X' ? DISC[d.d].name : `${gName(d.g)}’s ${DISC[d.d].name}`);
export const nth = (n: number) => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th');
export type Open = (a: Athlete) => void;
/** Opens a team's page or an athlete's card from anywhere. */
export const Nav = createContext<{ team: (tid: string) => void; who: Open }>({ team: () => {}, who: () => {} });
export function Team({ tid, short, size = 20 }: { tid: string | null; short?: boolean; size?: number }) { const nav = useContext(Nav); return tid && TD[tid] ? <button className="team-tag" onClick={e => { e.stopPropagation(); nav.team(tid); }} aria-label={TD[tid].name}><Emblem tid={tid} size={size} />{!short && <span className="tnm">{TD[tid].name}</span>}</button> : <span className="team-tag dim">{tid ?? 'IBU Cup'}</span>; }
/** A name that opens the athlete. */
export const Nm = ({ a, full, strong }: { a: Athlete; full?: boolean; strong?: boolean }) => { const nav = useContext(Nav), t = full ? `${a.first} ${a.last}` : a.last; return <button type="button" className="lnk nmo" onClick={e => { e.preventDefault(); e.stopPropagation(); nav.who(a); }}>{strong ? <strong>{t}</strong> : t}</button>; };
let names: { n: string; re: RegExp; m: Map<string, Athlete> } | null = null;
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** A sentence in which every athlete and team opens. */
export function Rich({ g, text }: { g: Game; text: string }) {
  const nav = useContext(Nav), n = `${Object.keys(g.athletes).length + g.nid}${TEAMS.map(t => t.name).join()}`; if (!names || names.n !== n) { const m = new Map(Object.values(g.athletes).map(a => [`${a.first} ${a.last}`, a])); names = { n, m, re: new RegExp(`(${[...m.keys(), ...TEAMS.map(t => t.name)].sort((a, b) => b.length - a.length).map(esc).join('|')})`, 'g') }; }
  return <>{text.split(names.re).map((x, i, all) => { if (i % 2 === 0 || /[\p{L}\p{N}]$/u.test(all[i - 1]) || /^[\p{L}\p{N}]/u.test(all[i + 1])) return x; const a = names!.m.get(x), t = TEAMS.find(z => z.name === x); return <button key={i} className="lnk in" onClick={() => (a ? nav.who(a) : t && nav.team(t.tid))}>{x}</button>; })}</>;
}
/** An explanation that waits until somebody asks for it. */
export const Tip = ({ l = 'How it works', children }: { l?: string; children: any }) => <details className="tip"><summary><i aria-hidden="true">?</i>{l}</summary><p>{children}</p></details>;
export const Pips = ({ m }: { m: number[] }) => <span className="pips" aria-label={`misses ${m.join('+')}`}>{m.map((v, i) => <i key={i}>{[0, 1, 2, 3, 4].map(k => <b key={k} className={k < 5 - v ? 'hit' : ''} />)}</i>)}<span className="pn">{m.map((v, i) => <em key={i} className={v ? 'ms' : ''}>{v}</em>)}</span></span>;
export const Rt = ({ v }: { v: number }) => <span className={'rt ' + (v >= 90 ? 'a' : v >= 80 ? 'b' : v >= 70 ? 'c' : 'd')}>{v}</span>;
/** Potential, always as a letter. */
export const Pot = ({ a, g }: { a: Athlete; g: Game }) => { const i = potStep(a, Y(g)), l = POT[i][0]; return <span className={'rt pot ' + (l[0] === 'A' ? 'a' : l[0] === 'B' ? 'b' : l[0] === 'C' ? 'c' : 'd')} title="Potential, as our scouts see it">{l}</span>; };
export const Seg = ({ v, set, o }: { v: string; set: (x: any) => void; o: [string, string][] }) => <div className="seg" role="group">{o.map(([k, l]) => <button type="button" key={k} aria-pressed={v === k} onClick={() => set(k)}>{l}</button>)}</div>;
export const Who = ({ a, g, open, size = 28 }: { a: Athlete; g: Game; open: Open; size?: number }) => <button className="who" onClick={() => open(a)}><Face a={a} age={ageOf(a, Y(g))} size={size} /><span><span className="fn">{a.first} </span><strong>{a.last}</strong></span><Flag nat={a.nat} />{ill(g, a) && a.tid && <span className="ill" title={`Out with ${g.hurt[a.id]}`}>✚ {g.out[a.id]}</span>}</button>;
const COLS: Record<string, [string, (a: Athlete, g: Game) => number]> = {
  age: ['Age', (a, g) => ageOf(a, Y(g))], ovr: ['Overall', a => ovr(a)], pot: ['Potential', (a, g) => potStep(a, Y(g)) * 100 + ovr(a)], ski: ['Ski', a => skiR(a)], prone: ['Prone', a => shotR(a.prone)], stand: ['Stand', a => shotR(a.stand)], range: ['Range', a => rangeR(a)], sal: ['Salary', a => a.c?.sal ?? 0], exp: ['Until', a => a.c?.exp ?? 0],
};
/** The bib of a leader as a small mark. */
export const BibMark = ({ k, big }: { k?: Bib; big?: boolean }) => (k ? <i className={'bibm' + (big ? ' big' : '')} role="img" title={bibText(k)} aria-label={bibText(k)} style={{ background: k.length > 1 ? `linear-gradient(90deg,${[...k].flatMap((z, i) => [`${BIB[z][0]} ${(i / k.length) * 100}%`, `${BIB[z][0]} ${((i + 1) / k.length) * 100}%`]).join(',')})` : BIB[k][0] }} /> : null);
/** Like useState, but a page opened again stands where it was left. */
const KEPT = new Map<string, unknown>(), KEEPERS = new Set<() => void>();
/** The tabs inside a page: changing one is a step, and the back button takes it back. Filters and sorting are not. */
const STEPS = ['sd.w', 'sd.d', 'te.w', 'ra.w', 'hi.w', 'hi.tb', 'hi.t', 'st.l', 'st.d', 'tr.pg', 'ib.w', 'ca.w', 're.st', 'su.of']; export const stepped = { f: () => {} };
export const steps = () => STEPS.map(k => [k, KEPT.get(k)] as [string, unknown]).filter(x => x[1] !== undefined), stepBack = (xs: [string, unknown][]) => { for (const k of STEPS) KEPT.delete(k); for (const [k, v] of xs) KEPT.set(k, v); KEEPERS.forEach(f => f()); };
export function useKept<T>(key: string, init: T) { const [v, set] = useState<T>(() => (KEPT.has(key) ? (KEPT.get(key) as T) : init)); useEffect(() => { const f = () => set(KEPT.has(key) ? (KEPT.get(key) as T) : init); KEEPERS.add(f); return () => { KEEPERS.delete(f); }; }, [key]); return [v, (x: any) => { if (Object.is(x, v)) return; KEPT.set(key, x); set(x); if (STEPS.includes(key)) stepped.f(); }] as [T, (x: any) => void]; }
export const forget = () => KEPT.clear(), preset = (key: string, v: unknown) => { KEPT.set(key, v); };
/** act: an extra column with buttons or a status */
export function List({ xs, g, open, act, sex, money, team, limit = 40 }: { xs: Athlete[]; g: Game; open: Open; act?: (a: Athlete) => any; sex?: boolean; money?: boolean; team?: boolean; limit?: number }) {
  const [by, setBy] = useState('ovr'), [flip, setFlip] = useState(1), [all, setAll] = useState(false), cols = ['age', 'ovr', 'pot', 'ski', 'prone', 'stand', 'range', ...(money ? ['sal', 'exp'] : [])], dir = (by === 'age' ? 1 : -1) * flip;
  const rows = xs.map(a => [COLS[by][1](a, g) * dir + lost(a) / 1e4, a] as const).sort((p, q) => p[0] - q[0]).map(x => x[1]);
  return <><div className="scroll"><table><thead><tr><th>Athlete</th>{team && <th>Team</th>}{sex && <th className="wide-only"></th>}{cols.map(k => <th key={k} className="n" aria-sort={by === k ? (dir < 0 ? 'descending' : 'ascending') : undefined}><button className="hd" onClick={() => { setFlip(by === k ? -flip : 1); setBy(k); }}>{COLS[k][0]}{by === k ? (dir < 0 ? ' ▾' : ' ▴') : ''}</button></th>)}{act && <th></th>}</tr></thead><tbody>
    {(all ? rows : rows.slice(0, limit)).map(a => <tr key={a.id}><td><Who a={a} g={g} open={open} /></td>{team && <td><Team tid={a.tid} /></td>}{sex && <td className="wide-only"><span className={'sex ' + a.g}>{gName(a.g)}</span></td>}{cols.map(k => { const v = COLS[k][1](a, g); return <td key={k} className="n">{k === 'ovr' ? <Rt v={v} /> : k === 'pot' ? <Pot a={a} g={g} /> : k === 'sal' ? (a.c ? pct(v) : '–') : k === 'exp' ? (a.c ? v < Y(g) ? 'ended' : yr(v) : '–') : k === 'age' ? v : <span className={heat(v)}>{v}</span>}</td>; })}{act && <td className="n">{act(a)}</td>}</tr>)}
  </tbody></table></div>{rows.length > limit && <button className="quiet" onClick={() => setAll(!all)}>{all ? 'Show fewer' : `Show all ${rows.length}`}</button>}{!rows.length && <p className="hint">Nobody here.</p>}</>;
}
export function CapBar({ g, tid }: { g: Game; tid: string }) { const p = payroll(g, tid), at = (x: number) => `${Math.min(100, (x / HARD) * 100)}%`; return <div className="cap capx"><div className={'bar' + (p > HARD ? ' over' : p > FA_CAP ? ' high' : '')}><i style={{ width: at(p) }} /><s style={{ left: at(1) }} title="The cap" /><s style={{ left: at(FA_CAP) }} title="Limit for free agents of other teams" /></div><span>Payroll <strong>{pct(p)}</strong> of the cap · {p > HARD ? <b className="ill">{pct(p - HARD)} over the hard cap</b> : p > FA_CAP ? <>only your own athletes, trades and minimum contracts, {pct(HARD - p)} to the hard cap</> : <>{pct(FA_CAP - p)} for free agents, {pct(HARD - p)} to the hard cap</>}</span></div>; }
/** The athlete as a card in team colours. */
export function Card({ a, g, open, top, main, sub, foot, bars }: { a: Athlete; g: Game; open: Open; top?: any; main?: any; sub?: any; foot?: any; bars?: any }) {
  const t = a.tid ? TD[a.tid] : null;
  return <div className="pcard" style={{ '--c': t?.color ?? '#4a5a6c', '--c2': t?.color2 ?? '#9fb0c0' } as any}>{t && <span className="pc-wm" aria-hidden="true"><Emblem tid={a.tid!} size={104} /></span>}{top && <span className="pc-top">{top}</span>}<button className="pc-b" onClick={() => open(a)}><Face a={a} age={ageOf(a, Y(g))} size={76} />{main != null && <span className="pc-main">{main}</span>}<strong>{a.first} {a.last}</strong></button><span className="pc-sub"><Flag nat={a.nat} /> {sub}</span>{bars}<span className={'pc-ovr' + (ovr(a) >= 90 ? ' top' : '')}>{ovr(a)}</span>{foot && <div className="pc-foot">{foot}</div>}</div>;
}
export const status = (g: Game, a: Athlete) => (ill(g, a) ? `Out: ${g.hurt[a.id]}, ${g.out[a.id]} ${g.out[a.id] > 1 ? 'events' : 'event'}` : covering(g, a) ? 'Called up: races the World Cup' : a.res ? 'Reserve: races the IBU Cup' : 'World Cup starter');

/** The top of a page: what it is, the figures that matter now, and its buttons, over a ridge in the team's colours. */
export function Band({ g, k, h, sub, chips = [], children }: { g: Game; k: string; h: any; sub?: any; chips?: [any, any][]; children?: any }) {
  const t = TD[g.me]; return <header className="band" style={{ '--c': t.color, '--c2': t.color2 } as any}><Ridge c1={t.color} c2={t.color2} k={k} /><div className="bt"><h1>{h}</h1>{sub && <p>{sub}</p>}</div>{chips.length > 0 && <dl>{chips.map(([l, v], i) => <div key={i}><dt>{l}</dt><dd>{v}</dd></div>)}</dl>}{children && <div className="bc">{children}</div>}</header>;
}
const heat = (v: number) => (v >= 90 ? 'h4' : v >= 82 ? 'h3' : v >= 72 ? 'h2' : v >= 62 ? 'h1' : 'h0');
/** Place: the first three stand out. */
export const Pl = ({ n }: { n: number }) => <span className={'pl p' + (n <= 3 ? n : 0)}>{n}</span>;
export const Meter = ({ v, max, c, e }: { v: number; max: number; c?: string; /** the edge: the second colour of a team, so that a black one is seen as well */ e?: string }) => <span className="meter"><i style={{ width: `${Math.max(1.5, (v / Math.max(1, max)) * 100)}%`, background: c, ...(e && { boxShadow: `inset 0 0 0 1.5px ${e}` }) }} /></span>;
