// Who signed where in the last free agency, and why: every offer as the athlete saw it.
import { useState } from 'react';
import { type Athlete, ageOf, lost, ovr } from './model';
import { type Choice, type Signing, WAVES, Y, pct } from './econ';
import { START } from './teams';
import { type Game, name } from './game';
import { cares, wishOf } from './league';
import { Emblem, Face } from './art';
import { type Open, Seg, TD, Team } from './ui';

const yrsOf = (n: number) => `${n} ${n > 1 ? 'years' : 'year'}`, sg = (v: number) => (Math.abs(v) < 0.0005 ? '0' : `${v > 0 ? '+' : '−'}${pct(Math.abs(v))}`), WORD = ['winning', 'money', 'World Cup starts', 'staying put'];
/** All offers side by side: salary, and what the rest was worth to him in the same money. */
export function Offers({ x, a, g }: { x: Signing; a: Athlete; g: Game }) {
  const her = a.g === 'W' ? 'her' : 'him', w = cares(g, a), took = x.m ?? x.t; if (!x.of.length) return null;
  const worth = (o: Choice) => o.s * (1 + (o.p ? o.p.reduce((s, v) => s + v, 0) : 0));
  return <div className="sgo"><div className="scroll"><table><thead><tr><th>Offer from</th><th className="n">Salary</th><th className="n">Winning</th><th className="n">Place in the team</th><th className="n">Old team</th><th className="n">Countrymen</th><th className="n">Feeling</th><th className="n">Worth to {her}</th></tr></thead><tbody>
    {x.of.map(o => <tr key={o.t} className={(o.t === took ? 'took' : '') + (o.t === g.me ? ' me' : '')}><td className="keep"><Team tid={o.t} />{o.t === took && <b className="sgt">{x.m ? 'accepted' : 'chosen'}</b>}</td><td className="n" data-l="Salary">{pct(o.s)}<small className="dim"> {yrsOf(o.n)}</small></td>{o.p ? <>{o.p.map((v, i) => <td key={i} data-l={['Winning', 'Place in the team', 'Old team', 'Countrymen', 'Feeling'][i]} className={'n ' + (v * o.s > 0.0005 ? 'up' : v * o.s < -0.0005 ? 'down' : 'dim')} title={i === 0 ? `Number ${o.at} by strength` : i === 1 ? `Number ${o.pos} in the squad${o.pos! <= START ? ', a starter' : ', a reserve'}` : undefined}>{sg(v * o.s)}{i === 0 && <small className="dim"> no. {o.at}</small>}{i === 3 && !!o.own && <small className="dim"> {o.own}</small>}{i === 1 && <small className="dim"> {o.pos! <= START ? 'starter' : 'reserve'}</small>}</td>)}<td className="n" data-l={`Worth to ${her}`}><b>{pct(worth(o))}</b></td></> : <td colSpan={6} className="dim">Did not count: {o.no}</td>}</tr>)}</tbody></table></div>
    <p className="hint">{x.m ? `${TD[x.t]?.name} had the right to match and kept ${her}. ` : ''}All in shares of the cap. {a.last} cares about {WORD.map((t, i) => [t, w[i]] as const).sort((p, q) => q[1] - p[1]).slice(0, 2).map(z => z[0]).join(' and ')} most.</p></div>;
}
const line = (x: Signing) => (x.m ? `${TD[x.t]?.name} matched the offer of ${TD[x.m]?.name}. ${x.why.replace(/^/, 'The choice before that: ')}` : x.why);
export function Signings({ g, open, live }: { g: Game; open: Open; live?: boolean }) {
  const all = g.signs ?? [], last = Math.max(0, ...all.map(x => x.w)), [r, setR] = useState(live ? 'L' : 'A'), [who, setWho] = useState('A'), [more, setMore] = useState(false); if (!all.length) return null;
  const now = live && g.wave > WAVES && all.some(x => !x.w) ? 0 : last, mine = (x: Signing) => x.t === g.me || x.m === g.me || x.of.some(o => o.t === g.me);
  const xs = all.filter(x => (r === 'A' || x.w === now || (now === 0 && x.w === last)) && (who === 'A' || mine(x))).sort((p, q) => +mine(q) - +mine(p) || lost(g.athletes[p.id]) - lost(g.athletes[q.id])), shown = more ? xs : xs.slice(0, 12);
  return <section className="sgs"><header className="rh"><h2>Who signed, and why</h2><div className="acts">{live && last > 1 && <Seg v={r} set={setR} o={[['L', 'Last round'], ['A', 'All summer']]} />}<Seg v={who} set={setWho} o={[['A', 'All teams'], ['M', 'My offers']]} /></div></header>
    {!shown.length && <p className="hint">{who === 'M' ? 'Nobody you made an offer to has signed yet.' : 'Nobody has signed yet.'}</p>}
    <ul>{shown.map(x => { const a = g.athletes[x.id]; return <li key={x.id + x.w} className={mine(x) ? 'me' : ''} style={{ '--c': TD[x.t]?.color } as any}><button className="who" onClick={() => open(a)} aria-label={name(a)}><Face a={a} age={ageOf(a, Y(g))} size={62} /></button><span className="sgto" aria-hidden="true"><i>→</i><Emblem tid={x.t} size={50} /></span><div><p className="sgh"><button className="lnk" onClick={() => open(a)}><strong>{name(a)}</strong></button> <span className="dim">{ovr(a)}</span> <strong>{TD[x.t]?.name}</strong> <span className="dim">{pct(x.s)}, {yrsOf(x.n)}{x.w ? `, round ${x.w}` : ', after the rounds'}</span></p><p>{line(x)}</p>{x.of.length > 0 && <details><summary>{x.of.length === 1 ? 'See the offer' : `Compare all ${x.of.length} offers`}</summary><Offers x={x} a={a} g={g} /></details>}</div></li>; })}</ul>
    {xs.length > 12 && <button className="quiet" onClick={() => setMore(!more)}>{more ? 'Show fewer' : `Show all ${xs.length}`}</button>}</section>;
}
/** On the card of somebody who signed last summer. */
export function WhyHere({ a, g }: { a: Athlete; g: Game }) { const x = [...(g.signs ?? [])].reverse().find(z => z.id === a.id && z.t === a.tid); return x ? <div className="ag sgc"><h3>Why {TD[x.t]?.name}</h3><p>{line(x)}</p>{x.of.length > 0 && <details><summary>{x.of.length === 1 ? 'See the offer' : `Compare all ${x.of.length} offers`}</summary><Offers x={x} a={a} g={g} /></details>}</div> : !a.tid && !a.gone && g.phase === 'market' ? <p className="hint">Cares most about {wishOf(g, a)}.</p> : null; }
