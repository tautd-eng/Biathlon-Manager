import { useMemo, useReducer, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Athlete, G, ageOf, lost, ovr, parseAthletes, rangeR, shotR, skiR } from './model';
import { DISC, fmt, pointsFor, relayPoints } from './race';
import { Done, Lvl, RaceDef, Season, newSeason, runNext, teamTable, totals } from './season';
import { TEAMS } from './teams';
import { localStore } from '../store';

const ALL = parseAthletes(document.getElementById('athletes')!.textContent!);
const TD = Object.fromEntries(TEAMS.map(t => [t.tid, t]));
const LV: Record<Lvl, string> = { WC: 'World Cup', IBU: 'IBU Cup', WCH: 'World Championships' };
const gName = (g: G | 'X') => (g === 'M' ? 'Men' : g === 'W' ? 'Women' : 'Mixed');
const day = (d: string) => new Date(d + 'T12:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
// A save is only the seed, the team and how many races are done: the same seed always gives the same season.
interface Save { seed: number; tid: string; next: number }
const load = (): Save | null => { try { const s = JSON.parse(localStore.getItem('season') ?? 'null'); return s && TD[s.tid] ? s : null; } catch { return null; } };
const store = (s: Save | null) => { try { s ? localStore.setItem('season', JSON.stringify(s)) : localStore.removeItem('season'); } catch { /* private mode */ } };
const replay = (v: Save) => { const s = newSeason(ALL, v.seed); while (s.next < v.next && runNext(s)); return s; };

const Tag = ({ tid }: { tid: string | null }) => { const t = tid ? TD[tid] : null; return <span className="tag" style={t ? { background: t.color, color: t.ink } : undefined}>{t ? t.name : tid ?? 'IBU Cup'}</span>; };
const Pips = ({ m }: { m: number[] }) => <span className="pips" aria-label={`misses ${m.join('+')}`}>{m.map((v, i) => <i key={i}>{[0, 1, 2, 3, 4].map(k => <b key={k} className={k < 5 - v ? 'hit' : ''} />)}</i>)}</span>;
const Rt = ({ v }: { v: number }) => <span className={'rt ' + (v >= 90 ? 'a' : v >= 80 ? 'b' : v >= 70 ? 'c' : 'd')}>{v}</span>;
const Seg = ({ v, set, o }: { v: string; set: (x: any) => void; o: [string, string][] }) => <div className="seg" role="group">{o.map(([k, l]) => <button key={k} aria-pressed={v === k} onClick={() => set(k)}>{l}</button>)}</div>;
const title = (d: RaceDef) => DISC[d.d].rel && d.g === 'X' ? DISC[d.d].name : `${gName(d.g)}’s ${DISC[d.d].name}`;

function Squad({ xs, s, onA }: { xs: Athlete[]; s: Season; onA: (a: Athlete) => void }) {
  return <div className="scroll"><table><thead><tr><th>Athlete</th><th>Nat</th><th className="n">Age</th><th className="n">OVR</th><th className="n">Ski</th><th className="n">Prone</th><th className="n">Stand</th><th className="n">Range</th></tr></thead><tbody>
    {[...xs].sort((a, b) => lost(a) - lost(b)).map(a => <tr key={a.id}><td><button className="lnk" onClick={() => onA(a)}>{a.first} <strong>{a.last}</strong></button></td><td>{a.nat}</td><td className="n">{ageOf(a, s.season)}</td><td className="n"><Rt v={ovr(a)} /></td><td className="n">{skiR(a)}</td><td className="n">{shotR(a.prone)}</td><td className="n">{shotR(a.stand)}</td><td className="n">{rangeR(a)}</td></tr>)}
  </tbody></table></div>;
}
function Result({ r, s, me, onA }: { r: Done; s: Season; me: string; onA: (a: Athlete) => void }) {
  const [at, setAt] = useState(-1), [all, setAll] = useState(false);
  const rel = !!DISC[r.def.d].rel, k = r.rows[0].split.length, i = at < 0 || at >= k ? k - 1 : at;
  const rows = [...r.rows].sort((a, b) => a.split[i] - b.split[i]), t0 = rows[0].split[i], shown = rows.filter((x, j) => all || j < 15 || x.tid === me);
  const wind = r.cond.wind > 0.2 ? 'Windy range' : r.cond.wind < -0.2 ? 'Calm range' : 'Light wind', snow = r.cond.pace > 1.03 ? 'slow snow' : r.cond.pace < 0.97 ? 'fast snow' : 'normal snow';
  return <section><header className="rh"><div><h2>{title(r.def)}</h2><p>{LV[r.def.lvl]} · {r.def.place} {r.def.nat} · {day(r.def.date)} · {wind}, {snow}</p></div>
    <Seg v={String(i)} set={x => setAt(+x)} o={Array.from({ length: k }, (_, j) => [String(j), j === k - 1 ? 'Finish' : rel ? `Leg ${j + 1}` : `Shoot ${j + 1}`])} /></header>
    <div className="scroll"><table><thead><tr><th className="n">#</th><th>{rel ? 'Team' : 'Athlete'}</th><th>{rel ? 'Line-up' : 'Team'}</th><th>Shooting</th><th className="n">{i === k - 1 ? 'Time' : 'Time so far'}</th><th className="n">Pts</th></tr></thead><tbody>
      {shown.map(x => { const p = rows.indexOf(x) + 1, a = s.athletes[x.id], legs = (x as any).legs as string[] | undefined, n = rel ? (i + 1) * 2 : i === k - 1 ? x.miss.length : i + 1;
        return <tr key={x.id} className={x.tid === me ? 'me' : ''}><td className="n">{p}</td><td>{a ? <button className="lnk" onClick={() => onA(a)}>{a.first} <strong>{a.last}</strong> <small>{a.nat}</small></button> : <Tag tid={x.id} />}</td>
          <td>{legs ? <small>{legs.map(l => s.athletes[l].last).join(' · ')}</small> : <Tag tid={x.tid} />}</td><td>{rel ? <small>{x.miss.slice(0, n).reduce((q, v) => q + v, 0)} loops</small> : <Pips m={x.miss.slice(0, n)} />}</td>
          <td className="n mono">{p === 1 ? fmt(x.split[i]) : '+' + fmt(x.split[i] - t0)}</td><td className="n">{i === k - 1 && r.def.lvl !== 'WCH' ? (rel ? relayPoints(p) : pointsFor(p)) || '' : ''}</td></tr>; })}
    </tbody></table></div>{r.rows.length > 15 && <button className="quiet" onClick={() => setAll(!all)}>{all ? 'Show top 15 and my team' : `Show all ${r.rows.length}`}</button>}</section>;
}
function Person({ a, s, close }: { a: Athlete; s: Season; close: () => void }) {
  const rs = s.done.filter(r => !DISC[r.def.d].rel).map(r => [r, r.rows.find(x => x.id === a.id)] as const).filter(x => x[1]);
  return <div className="veil" onClick={close}><div className="sheet" role="dialog" aria-label={`${a.first} ${a.last}`} onClick={e => e.stopPropagation()}>
    <button className="x" onClick={close} aria-label="Close">✕</button><h2>{a.first} {a.last}</h2><p>{a.nat} · {ageOf(a, s.season)} years · <Tag tid={a.tid} /></p>
    <dl className="rates">{([['Overall', ovr(a)], ['Skiing', skiR(a)], ['Prone', shotR(a.prone)], ['Standing', shotR(a.stand)], ['Range speed', rangeR(a)]] as const).map(([l, v]) => <div key={l}><dt>{l}</dt><dd>{v}</dd></div>)}</dl>
    {rs.length ? <div className="scroll"><table><tbody>{[...rs].reverse().map(([r, x]) => <tr key={r.def.n}><td>{day(r.def.date)}</td><td>{r.def.place}</td><td>{DISC[r.def.d].name}{r.def.lvl === 'WCH' ? ' (WCh)' : ''}</td><td><Pips m={x!.miss} /></td><td className="n"><strong>{x!.rank}</strong></td></tr>)}</tbody></table></div> : <p>No races yet this season.</p>}
  </div></div>;
}
function Table({ s, me, onA }: { s: Season; me: string; onA: (a: Athlete) => void }) {
  const [w, setW] = useState('T'); const lvl: Lvl = w[0] === 'I' ? 'IBU' : 'WC', g = (w[1] ?? 'M') as G;
  return <section><header className="rh"><h2>Standings</h2><Seg v={w} set={setW} o={[['T', 'Teams'], ['WM', 'Men'], ['WW', 'Women'], ['IM', 'IBU Cup men'], ['IW', 'IBU Cup women']]} /></header><div className="scroll"><table>
    <thead><tr><th className="n">#</th><th>{w === 'T' ? 'Team' : 'Athlete'}</th>{w !== 'T' && <th>Team</th>}<th className="n">Wins</th><th className="n">Podiums</th><th className="n">Points</th></tr></thead><tbody>
    {w === 'T' ? teamTable(s).map((t, i) => <tr key={t.tid} className={t.tid === me ? 'me' : ''}><td className="n">{i + 1}</td><td><Tag tid={t.tid} /></td><td className="n">{t.wins}</td><td className="n">{t.pod}</td><td className="n"><strong>{t.pts}</strong></td></tr>)
      : totals(s, lvl, g).slice(0, 50).map((t, i) => { const a = s.athletes[t.id]; return <tr key={t.id} className={a.tid === me ? 'me' : ''}><td className="n">{i + 1}</td><td><button className="lnk" onClick={() => onA(a)}>{a.first} <strong>{a.last}</strong> <small>{a.nat}</small></button></td><td><Tag tid={a.tid} /></td><td className="n">{t.wins}</td><td className="n">{t.pod}</td><td className="n"><strong>{t.pts}</strong></td></tr>; })}
  </tbody></table></div>{w === 'T' && <p className="hint">A team scores with its three best in every individual race; relay points count double.</p>}{w !== 'T' && !totals(s, lvl, g).length && <p className="hint">No races yet.</p>}</section>;
}
function Start({ go }: { go: (v: Save) => void }) {
  const seed = useMemo(() => Math.floor(Math.random() * 1e9), []), s = useMemo(() => newSeason(ALL, seed), [seed]);
  return <main className="start"><h1>Biathlon Manager</h1><p>Season 2026–27. Sixteen teams, six men and six women each. Everyone else races the IBU Cup. Choose the team to run.</p>
    <div className="grid">{TEAMS.map(t => { const xs = Object.values(s.athletes).filter(a => a.tid === t.tid).sort((a, b) => lost(a) - lost(b)), top = (g: G) => xs.filter(a => a.g === g).slice(0, 2).map(a => a.last).join(', ');
      return <button key={t.tid} className="team" style={{ background: t.color, color: t.ink }} onClick={() => go({ seed, tid: t.tid, next: 0 })}><b>{t.name}</b><span>{top('W')}</span><span>{top('M')}</span></button>; })}</div></main>;
}
function Game({ save, quit }: { save: Save; quit: () => void }) {
  const [s] = useState(() => replay(save)), [, bump] = useReducer(x => x + 1, 0), me = save.tid;
  const [tab, setTab] = useState('race'), [sel, setSel] = useState<number | null>(null), [who, setWho] = useState<Athlete | null>(null), [team, setTeam] = useState(me), [g, setG] = useState<G>('M');
  // the IBU Cup runs in the background: the buttons stop at the races of the World Cup teams
  const nx = s.cal.slice(s.next).find(d => d.lvl !== 'IBU'), cur = sel != null ? s.done[sel] : s.done.filter(r => r.def.lvl !== 'IBU').at(-1);
  const run = (last: number) => { while (s.next < s.cal.length && (s.next <= last || s.cal[s.next].lvl === 'IBU')) runNext(s); store({ ...save, next: s.next }); setSel(null); bump(); };
  const wkEnd = () => run(s.cal.filter(d => d.place === nx!.place && d.lvl === nx!.lvl).at(-1)!.n);
  return <><nav><b className="brand">Biathlon Manager</b><Seg v={tab} set={setTab} o={[['race', 'Races'], ['table', 'Standings'], ['teams', 'Teams'], ['ibu', 'IBU Cup'], ['cal', 'Calendar']]} /><Tag tid={me} /><button className="quiet" onClick={() => { if (confirm('Leave this season? It will be deleted.')) quit(); }}>New season</button></nav>
    <main>
      {tab === 'race' && <><div className="next">{nx ? <><div><p>Next · {day(nx.date)} · {LV[nx.lvl]}</p><h1>{title(nx)}</h1><p>{nx.place} {nx.nat}</p></div><div className="acts"><button className="go" onClick={() => run(nx.n)}>Race</button><button onClick={wkEnd}>Finish {nx.place}</button><button onClick={() => run(s.cal.length)}>To season end</button></div></>
        : <div><p>Season 2026–27 is over</p><h1>{TD[teamTable(s)[0].tid].name} win the team title</h1><p>Overall winners: {(['W', 'M'] as G[]).map(q => { const a = s.athletes[totals(s, 'WC', q)[0].id]; return `${a.first} ${a.last}`; }).join(' and ')}</p></div>}</div>
        {cur ? <Result key={cur.def.n} r={cur} s={s} me={me} onA={setWho} /> : <section><h2>Your team</h2><Squad xs={Object.values(s.athletes).filter(a => a.tid === me && a.g === 'W')} s={s} onA={setWho} /><Squad xs={Object.values(s.athletes).filter(a => a.tid === me && a.g === 'M')} s={s} onA={setWho} /></section>}</>}
      {tab === 'table' && <Table s={s} me={me} onA={setWho} />}
      {tab === 'teams' && <section><header className="rh"><h2>Teams</h2><select value={team} onChange={e => setTeam(e.target.value)} aria-label="Team">{TEAMS.map(t => <option key={t.tid} value={t.tid}>{t.name}</option>)}</select></header>{(['W', 'M'] as G[]).map(q => <div key={q}><h3>{gName(q)}</h3><Squad xs={Object.values(s.athletes).filter(a => a.tid === team && a.g === q)} s={s} onA={setWho} /></div>)}</section>}
      {tab === 'ibu' && <section><header className="rh"><h2>IBU Cup athletes</h2><Seg v={g} set={setG} o={[['M', 'Men'], ['W', 'Women']]} /></header><p className="hint">Athletes without a World Cup team. The draft will pick from here.</p><Squad xs={Object.values(s.athletes).filter(a => !a.tid && a.g === g)} s={s} onA={setWho} /></section>}
      {tab === 'cal' && <section><h2>Calendar</h2><div className="scroll"><table><tbody>{s.cal.map(d => { const r = s.done[d.n], w = r?.rows[0]; return <tr key={d.n} className={d.lvl === 'IBU' ? 'dim' : ''}><td>{day(d.date)}</td><td>{LV[d.lvl]}</td><td>{d.place}</td><td>{r ? <button className="lnk" onClick={() => { setSel(d.n); setTab('race'); }}>{title(d)}</button> : title(d)}</td><td>{w ? s.athletes[w.id] ? `${s.athletes[w.id].first} ${s.athletes[w.id].last}` : TD[w.id]?.name ?? w.id : ''}</td></tr>; })}</tbody></table></div></section>}
    </main>{who && <Person a={who} s={s} close={() => setWho(null)} />}</>;
}
function App() {
  const [save, setSave] = useState(load);
  return save ? <Game key={save.seed} save={save} quit={() => { store(null); setSave(null); }} /> : <Start go={v => { store(v); setSave(v); }} />;
}
createRoot(document.getElementById('app')!).render(<App />);
