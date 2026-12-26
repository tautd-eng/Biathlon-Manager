// The start list of the next race, with the prediction above it.
import { useMemo, useState } from 'react';
import { Athlete, G, ageOf } from './model';
import { DISC, chase, fmt, pairs } from './race';
import { BIB, bibsOf } from './bibs';
import { Emblem, Face, Flag } from './art';
import { type Done, Game, entries, nextMain, settled, teamTable, totals } from './game';
import { odds } from './odds';
import { BibMark, Open, TD, Team, title } from './ui';

const pc = (x: number) => (x <= 0 ? '–' : x < 0.01 ? '<1%' : `${Math.round(x * 100)}%`);
export function StartList({ g, open }: { g: Game; open: Open }) {
  const d = nextMain(g), [all, setAll] = useState(false), key = `${g.next}|${g.at}|${Object.keys(g.out)}|${JSON.stringify(g.order ?? {})}|${Object.values(g.athletes).filter(a => a.tid && !a.gone).map(a => a.id + a.tid + (a.res ? 1 : 0))}`;
  const L = useMemo(() => { if (!d || g.phase !== 'season' || d.lvl === 'STAR') return null; const es = entries(g, d); return es.length ? { es, od: odds(g, d, es), bibs: bibsOf(g, d), rank: new Map((DISC[d.d].rel ? teamTable(g).map(t => t.tid) : totals(g, 'WC', d.g as G).filter(t => t.pts).map(t => t.id)).map((id, i) => [id, i + 1])) } : null; }, [key]);
  if (!d || !L) return null; const rel = !!DISC[d.d].rel, two = pairs(d.d), ch = chase(d.d), O = new Map(L.od.map(o => [o.id, o])), top = L.od.slice(0, 5), mine = L.od.filter(o => (rel ? o.id : g.athletes[o.id].tid) === g.me && !top.includes(o)).slice(0, rel ? 1 : 2), shown = L.es.map((e, i) => ({ e, i })).filter(({ e, i }) => all || i < (rel ? 8 : 10) || e.tid === g.me), hi = Math.max(0.01, top[0].win);
  const who = (id: string) => (rel ? <Team tid={id} size={34} /> : <><button className="who" onClick={() => open(g.athletes[id])}><Face a={g.athletes[id]} age={ageOf(g.athletes[id], g.season)} size={40} /><span><strong>{g.athletes[id].last}</strong></span></button></>);
  return <section className="startl"><header className="rh"><h2>Start list · {title(d)}</h2></header>
    <h3>Prediction</h3><ol className="predl">{[...top, ...mine].map(o => <li key={o.id} className={(rel ? o.id : g.athletes[o.id].tid) === g.me ? 'me' : ''}><b className="pr-n">{L.od.indexOf(o) + 1}</b><span className="pr-w">{who(o.id)}</span><span className="pr-b" aria-hidden="true"><i style={{ width: `${Math.max(1, (o.win / hi) * 100)}%` }} /></span><span className="pr-p"><b>{pc(o.win || 0.001)}</b> to win<small>{pc(o.pod || 0.001)} podium</small></span></li>)}</ol>
    <p className="hint">{ch ? 'Worked out from the gaps of the sprint, the ratings and the form.' : 'Worked out from the ratings, the form and the course.'} It does not know who has a good day, so the favourite loses more often than not.{settled(g, d) ? '' : ' Somebody may still fall ill before the event begins.'}</p>
    <h3>{ch ? 'Who starts when' : rel ? 'Teams and legs' : d.d === 'MS' ? 'Start numbers by the World Cup standings' : 'Start numbers, one every 30 seconds'}</h3>
    <div className="scroll"><table className="stlt"><thead><tr><th className="n">No.</th><th>{rel ? 'Team' : 'Athlete'}</th>{rel ? <th>Legs</th> : <th className="wide-only">Team</th>}{ch && <th className="n">Start</th>}<th className="n wide-only">{rel ? 'Team table' : 'World Cup'}</th><th className="n">To win</th></tr></thead><tbody>{shown.map(({ e, i }) => { const a = e.legs[0], r = L.rank.get(e.id); return <tr key={e.id} className={e.tid === g.me ? 'me' : ''}><td className="n">{i + 1}</td>
      <td>{rel ? <Team tid={e.id} /> : <span className="stn"><Flag nat={a.nat} /><BibMark k={L.bibs.get(a.id)} /><button className="lnk" onClick={() => open(a)}>{a.last}</button><span className="phone-t"><Emblem tid={e.tid ?? undefined} size={18} /></span></span>}</td>
      {rel ? <td><span className="stlg">{(two ? e.legs.slice(0, 2) : e.legs).map((x: Athlete, j) => <span key={j}><i style={{ background: BIB[j + 1][0], color: j === 2 ? '#111' : '#fff' }}>{two ? `${j + 1}·${j + 3}` : j + 1}</i><button className="lnk" onClick={() => open(x)}>{x.last}</button></span>)}</span></td> : <td className="wide-only"><Team tid={e.tid} /></td>}{ch && <td className="n">{i ? `+${fmt(e.gap)}` : '0:00'}</td>}<td className="n wide-only">{r ?? '–'}</td><td className="n">{pc(O.get(e.id)?.win ?? 0)}</td></tr>; })}</tbody></table></div>
    {shown.length < L.es.length || all ? <button className="sm" aria-expanded={all} onClick={() => setAll(!all)}>{all ? 'Show fewer' : `Show all ${L.es.length}`}</button> : null}</section>;
}
/** What was predicted, beside the result. */
export const Predicted = ({ r, g, open }: { r: Done; g: Game; open: Open }) => { const rel = !!DISC[r.def.d].rel, at = (id: string) => r.rows.find(x => x.id === id)?.rank; return r.odds?.length ? <p className="predr"><b>Prediction before the race:</b> {r.odds.slice(0, 3).map(([id, p]) => <span key={id}>{rel ? TD[id]?.name : <button className="lnk" onClick={() => open(g.athletes[id])}>{g.athletes[id]?.last}</button>} {p}% <small>(finished {at(id) ?? '–'})</small></span>)}</p> : null; };
