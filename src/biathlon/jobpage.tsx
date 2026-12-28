// The end of a season: stay, or take over another team.
import { useState } from 'react';
import type { Game } from './game';
import { type JobOffer, jobs } from './jobs';
import { pct } from './econ';
import { Emblem, Face, Ridge } from './art';
import { ageOf } from './model';
import { TD, nth } from './ui';

/** go: does it; gives a sentence when it could not be done. */
export function Future({ g, go }: { g: Game; go: (tid: string) => Promise<string | void> }) {
  const [all, setAll] = useState(false), [pick, setPick] = useState(''), [busy, setBusy] = useState(false), [msg, setMsg] = useState(''), xs = jobs(g), keen = xs.filter(x => x.keen), T = TD[g.me];
  const One = ({ o }: { o: JobOffer }) => { const t = TD[o.tid], a = g.athletes[o.star], on = pick === o.tid; return <article className={'job' + (on ? ' on' : '')} style={{ '--c': t.color, '--c2': t.color2 } as any}><Ridge c1={t.color} c2={t.color2} k="team" /><header><Emblem tid={o.tid} size={o.keen ? 62 : 46} /><div><b>{t.name}</b><small>{nth(o.place)} this season</small></div></header>{(o.keen || o.shut) && <p>{o.why}</p>}{a && <div className="jstar"><Face a={a} age={ageOf(a, g.season)} size={40} /><span><b>{a.last}</b><small>best athlete, {o.ovr}</small></span></div>}<dl><div><dt>Room</dt><dd>{pct(o.room)}</dd></div><div><dt>Picks</dt><dd>{o.picks}</dd></div></dl>
    {on ? <div className="jyes"><p>Leave {T.name} and run {t.name} from this summer?</p><button className="go" disabled={busy} onClick={async () => { setBusy(true); setMsg(''); const m = await go(o.tid); if (m) { setMsg(m); setBusy(false); } }}>{busy ? 'One moment…' : 'Yes, take over'}</button><button disabled={busy} onClick={() => setPick('')}>No</button></div> : o.shut ? null : <button className={o.keen ? 'go' : ''} onClick={() => { setPick(o.tid); setMsg(''); }}>Take over</button>}</article>; };
  return <section className="jobs"><header className="rh"><h2>Your future</h2><button aria-expanded={all} onClick={() => setAll(!all)}>{all ? 'Only those who ask for you' : 'All teams'}</button></header>{msg && <p className="bad" role="alert">{msg}</p>}
    <div className="jobg"><article className="job stay" style={{ '--c': T.color, '--c2': T.color2 } as any}><Ridge c1={T.color} c2={T.color2} k="hist" /><header><Emblem tid={g.me} size={62} /><div><b>{T.name}</b><small>your team</small></div></header><p>Go on to the summer and you stay.</p></article>{(all ? xs : keen).map(o => <One key={o.tid} o={o} />)}</div>
    {!keen.length && !all && <p className="hint">Nobody asks for you this summer, but you may knock on any door.</p>}</section>;
}
