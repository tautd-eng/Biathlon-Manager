// What a race brought to the teams, below its result.
import { useMemo, useState } from 'react';
import { DISC } from './race';
import { type Done, Game, around, racePoints } from './game';
import { Open, Team } from './ui';

/** Places won or lost. */
export const Move = ({ was, now }: { was?: number; now?: number }) => { const m = was && now ? was - now : 0; return m ? <em className={'pmv ' + (m > 0 ? 'up' : 'ill')} aria-label={m > 0 ? `up ${m}` : `down ${-m}`}>{m > 0 ? '▲' : '▼'}{Math.abs(m)}</em> : null; };
export function RacePoints({ r, g, open }: { r: Done; g: Game; open: Open }) {
  const [all, setAll] = useState(false), T = useMemo(() => racePoints(r), [r]), S = useMemo(() => around(g, r), [r]); if (!T.length) return null; const rel = !!DISC[r.def.d].rel, hi = Math.max(1, T[0].pts);
  const rows = T.map((t, i) => ({ t, p: T.findIndex(z => z.pts === t.pts) + 1, i })).filter(({ t, i }) => all || i < 10 || t.tid === g.me);
  const from = (t: (typeof T)[0]) => t.by.filter(x => x.pts).map(x => <span key={x.id}><button className="lnk" onClick={() => open(g.athletes[x.id])}>{g.athletes[x.id]?.last}</button> {x.pts}</span>);
  return <div className="rpts"><h3>Points for the teams</h3><p className="hint">{rel ? 'Relays bring double points.' : 'The three best of each team count.'}</p><div className="scroll"><table><thead><tr><th className="n">#</th><th>Team</th><th className="n">Points</th>{!rel && <th className="rpw">From</th>}<th className="n wide-only">In total</th><th className="n">Team table</th></tr></thead><tbody>{rows.map(({ t, p }) => { const a = S.teams[0].get(t.tid), b = S.teams[1].get(t.tid); return <tr key={t.tid} className={t.tid === g.me ? 'me' : ''}><td className="n">{p}</td><td className="keep"><Team tid={t.tid} />{!rel && <span className="ptf">{from(t)}</span>}</td><td className="n rpb"><i style={{ width: `${(t.pts / hi) * 100}%` }} aria-hidden="true" /><b>{t.pts ? `+${t.pts}` : 0}</b></td>{!rel && <td className="rpw">{from(t)}</td>}<td className="n wide-only">{b?.pts}</td><td className="n">{b?.at}{!S.first && <> <Move was={a?.at} now={b?.at} /></>}</td></tr>; })}</tbody></table></div>{T.length > 10 && <button className="quiet" onClick={() => setAll(!all)}>{all ? 'Show the top 10 and my team' : `Show all ${T.length} teams`}</button>}</div>;
}
