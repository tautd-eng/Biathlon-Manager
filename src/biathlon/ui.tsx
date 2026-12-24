// Shared pieces of the interface.
import { useState } from 'react';
import { Athlete, G, ageOf, lost, ovr, rangeR, shotR, skiR } from './model';
import { DISC } from './race';
import { Game, Lvl, RaceDef, covering, ill, potential } from './game';
import { Y, eur, payroll } from './econ';
import { TEAMS } from './teams';
import { Emblem, Face, Flag } from './art';
export const TD = Object.fromEntries(TEAMS.map(t => [t.tid, t])), GS: G[] = ['W', 'M'];
export const LV: Record<Lvl, string> = { WC: 'World Cup', IBU: 'IBU Cup', WCH: 'World Championships', OG: 'Olympic Games' };
export const gName = (g: G | 'X') => (g === 'M' ? 'Men' : g === 'W' ? 'Women' : 'Mixed');
export const day = (d: string) => new Date(d + 'T12:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
export const yr = (s: number) => `${s - 1}–${String(s).slice(2)}`;
export const title = (d: RaceDef) => (d.g === 'X' ? DISC[d.d].name : `${gName(d.g)}’s ${DISC[d.d].name}`);
export const nth = (n: number) => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th');
export type Open = (a: Athlete) => void;
export const Team = ({ tid, short }: { tid: string | null; short?: boolean }) => (tid && TD[tid] ? <span className="team-tag"><Emblem tid={tid} size={20} />{!short && TD[tid].name}</span> : <span className="team-tag dim">{tid ?? 'IBU Cup'}</span>);
export const Pips = ({ m }: { m: number[] }) => <span className="pips" aria-label={`misses ${m.join('+')}`}>{m.map((v, i) => <i key={i}>{[0, 1, 2, 3, 4].map(k => <b key={k} className={k < 5 - v ? 'hit' : ''} />)}</i>)}</span>;
export const Rt = ({ v }: { v: number }) => <span className={'rt ' + (v >= 90 ? 'a' : v >= 80 ? 'b' : v >= 70 ? 'c' : 'd')}>{v}</span>;
export const Seg = ({ v, set, o }: { v: string; set: (x: any) => void; o: [string, string][] }) => <div className="seg" role="group">{o.map(([k, l]) => <button key={k} aria-pressed={v === k} onClick={() => set(k)}>{l}</button>)}</div>;
export const Who = ({ a, g, open, size = 28 }: { a: Athlete; g: Game; open: Open; size?: number }) => <button className="who" onClick={() => open(a)}><Face a={a} age={ageOf(a, Y(g))} size={size} /><span>{a.first} <strong>{a.last}</strong></span><Flag nat={a.nat} />{ill(g, a) && a.tid && <span className="ill" title={`Out with ${g.hurt[a.id]}`}>✚ {g.out[a.id]}</span>}</button>;
const COLS: Record<string, [string, (a: Athlete, g: Game) => number]> = {
  age: ['Age', (a, g) => ageOf(a, Y(g))], ovr: ['Overall', a => ovr(a)], pot: ['Potential', (a, g) => potential(a, Y(g))], ski: ['Ski', a => skiR(a)], prone: ['Prone', a => shotR(a.prone)], stand: ['Stand', a => shotR(a.stand)], range: ['Range', a => rangeR(a)], sal: ['Salary', a => a.c?.sal ?? 0], exp: ['Until', a => a.c?.exp ?? 0],
};
/** act: an extra column with buttons or a status */
export function List({ xs, g, open, act, sex, money, team, limit = 40 }: { xs: Athlete[]; g: Game; open: Open; act?: (a: Athlete) => any; sex?: boolean; money?: boolean; team?: boolean; limit?: number }) {
  const [by, setBy] = useState('ovr'), [all, setAll] = useState(false), cols = ['age', 'ovr', 'pot', 'ski', 'prone', 'stand', 'range', ...(money ? ['sal', 'exp'] : [])], dir = by === 'age' ? 1 : -1;
  const rows = xs.map(a => [COLS[by][1](a, g) * dir + lost(a) / 1e4, a] as const).sort((p, q) => p[0] - q[0]).map(x => x[1]);
  return <><div className="scroll"><table><thead><tr><th>Athlete</th>{team && <th>Team</th>}{sex && <th></th>}{cols.map(k => <th key={k} className="n" aria-sort={by === k ? 'descending' : undefined}><button className="hd" onClick={() => setBy(k)}>{COLS[k][0]}{by === k ? ' ▾' : ''}</button></th>)}{act && <th></th>}</tr></thead><tbody>
    {(all ? rows : rows.slice(0, limit)).map(a => <tr key={a.id}><td><Who a={a} g={g} open={open} /></td>{team && <td><Team tid={a.tid} /></td>}{sex && <td className={'sex ' + a.g}>{gName(a.g)}</td>}{cols.map(k => { const v = COLS[k][1](a, g); return <td key={k} className="n">{k === 'ovr' || k === 'pot' ? <Rt v={v} /> : k === 'sal' ? (a.c ? eur(v) : '–') : k === 'exp' ? (a.c ? v < Y(g) ? 'ended' : yr(v) : '–') : v}</td>; })}{act && <td className="n">{act(a)}</td>}</tr>)}
  </tbody></table></div>{rows.length > limit && <button className="quiet" onClick={() => setAll(!all)}>{all ? 'Show fewer' : `Show all ${rows.length}`}</button>}{!rows.length && <p className="hint">Nobody here.</p>}</>;
}
export function CapBar({ g, tid }: { g: Game; tid: string }) { const p = payroll(g, tid); return <div className="cap"><div className={'bar' + (p > 1 ? ' over' : '')}><i style={{ width: `${Math.min(100, p * 100)}%` }} /></div><span>Payroll <strong>{eur(p)}</strong> of {eur(1)} · {p > 1 ? <b className="ill">{eur(p - 1)} over the cap</b> : <>{eur(1 - p)} free</>}</span></div>; }
/** The athlete as a card in team colours. */
export function Card({ a, g, open, top, main, sub, foot }: { a: Athlete; g: Game; open: Open; top?: any; main?: any; sub?: any; foot?: any }) {
  const t = a.tid ? TD[a.tid] : null;
  return <div className="pcard" style={{ '--c': t?.color ?? '#4a5a6c', '--c2': t?.color2 ?? '#9fb0c0' } as any}>{top && <span className="pc-top">{top}</span>}<button className="pc-b" onClick={() => open(a)}><Face a={a} age={ageOf(a, Y(g))} size={76} />{main != null && <span className="pc-main">{main}</span>}<strong>{a.first} {a.last}</strong><span className="pc-sub"><Flag nat={a.nat} /> {sub}</span></button><span className="pc-ovr">{ovr(a)}</span>{foot && <div className="pc-foot">{foot}</div>}</div>;
}
export const status = (g: Game, a: Athlete) => (ill(g, a) ? `Out: ${g.hurt[a.id]}, ${g.out[a.id]} ${g.out[a.id] > 1 ? 'events' : 'event'}` : covering(g, a) ? 'Called up: races the World Cup' : a.res ? 'Reserve: races the IBU Cup' : 'World Cup starter');
