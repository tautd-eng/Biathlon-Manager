import { useEffect, useMemo, useReducer, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Athlete, G, ageOf, lost, ovr, parseAthletes, parseLegends, rangeR, shotR, skiR } from './model';
import { DISC, fmt, pointsFor, relayPoints } from './race';
import { Done, Game, Lvl, RaceDef, cal, draftOn, eligible, freeAgents, ill, live, name, newGame, nextSeason, onClock, pick, potential, ready, release, runNext, setReserve, sign, squad, suggest, teamTable, toDraft, totals, trim } from './game';
import { ROUNDS, SQUAD, TEAMS } from './teams';
import { loadGame, saveGame } from './save';

const text = (id: string) => document.getElementById(id)!.textContent!;
const ALL = parseAthletes(text('athletes')), LEGENDS = parseLegends(text('legends'));
const TD = Object.fromEntries(TEAMS.map(t => [t.tid, t])), GS: G[] = ['W', 'M'];
const LV: Record<Lvl, string> = { WC: 'World Cup', IBU: 'IBU Cup', WCH: 'World Championships', OG: 'Olympic Games' };
const gName = (g: G | 'X') => (g === 'M' ? 'Men' : g === 'W' ? 'Women' : 'Mixed');
const day = (d: string) => new Date(d + 'T12:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
const yr = (s: number) => `${s - 1}–${String(s).slice(2)}`;
const title = (d: RaceDef) => (d.g === 'X' ? DISC[d.d].name : `${gName(d.g)}’s ${DISC[d.d].name}`);
type Open = (a: Athlete) => void;

const Tag = ({ tid }: { tid: string | null }) => { const t = tid ? TD[tid] : null; return <span className="tag" style={t ? { background: t.color, color: t.ink } : undefined}>{t ? t.name : tid ?? 'IBU Cup'}</span>; };
const Pips = ({ m }: { m: number[] }) => <span className="pips" aria-label={`misses ${m.join('+')}`}>{m.map((v, i) => <i key={i}>{[0, 1, 2, 3, 4].map(k => <b key={k} className={k < 5 - v ? 'hit' : ''} />)}</i>)}</span>;
const Rt = ({ v }: { v: number }) => <span className={'rt ' + (v >= 90 ? 'a' : v >= 80 ? 'b' : v >= 70 ? 'c' : 'd')}>{v}</span>;
const Seg = ({ v, set, o }: { v: string; set: (x: any) => void; o: [string, string][] }) => <div className="seg" role="group">{o.map(([k, l]) => <button key={k} aria-pressed={v === k} onClick={() => set(k)}>{l}</button>)}</div>;
const Who = ({ a, open }: { a: Athlete; open: Open }) => <button className="lnk" onClick={() => open(a)}>{a.first} <strong>{a.last}</strong> <small>{a.nat}</small></button>;

/** act: an extra column with a button or a status per athlete */
function List({ xs, g, open, act, sex }: { xs: Athlete[]; g: Game; open: Open; act?: (a: Athlete) => any; sex?: boolean }) {
  const [by, setBy] = useState('ovr'), val: Record<string, (a: Athlete) => number> = { age: a => -ageOf(a, g.season), ovr: a => ovr(a) - lost(a) / 1e4, pot: a => potential(a, g.season), ski: a => skiR(a), prone: a => shotR(a.prone), stand: a => shotR(a.stand), range: a => rangeR(a) };
  const H = ({ k, l }: { k: string; l: string }) => <th className="n" aria-sort={by === k ? 'descending' : undefined}><button className="hd" onClick={() => setBy(k)}>{l}{by === k ? ' ▾' : ''}</button></th>;
  return <div className="scroll"><table><thead><tr><th>Athlete</th>{sex && <th></th>}<H k="age" l="Age" /><H k="ovr" l="Overall" /><H k="pot" l="Potential" /><H k="ski" l="Ski" /><H k="prone" l="Prone" /><H k="stand" l="Stand" /><H k="range" l="Range" />{act && <th></th>}</tr></thead><tbody>
    {[...xs].sort((a, b) => val[by](b) - val[by](a)).map(a => <tr key={a.id}><td><Who a={a} open={open} /></td>{sex && <td>{gName(a.g)}</td>}<td className="n">{ageOf(a, g.season)}</td><td className="n"><Rt v={ovr(a)} /></td><td className="n"><Rt v={potential(a, g.season)} /></td><td className="n">{skiR(a)}</td><td className="n">{shotR(a.prone)}</td><td className="n">{shotR(a.stand)}</td><td className="n">{rangeR(a)}</td>{act && <td className="n">{act(a)}</td>}</tr>)}
  </tbody></table></div>;
}
function Result({ r, g, open }: { r: Done; g: Game; open: Open }) {
  const [at, setAt] = useState(-1), [all, setAll] = useState(false), rel = !!DISC[r.def.d].rel, k = r.rows[0].split.length, i = at < 0 || at >= k ? k - 1 : at, me = g.me;
  const rows = [...r.rows].sort((a, b) => a.split[i] - b.split[i]), t0 = rows[0].split[i], shown = rows.filter((x, j) => all || j < 15 || x.tid === me), big = r.def.lvl === 'WCH' || r.def.lvl === 'OG';
  const wind = r.cond.wind > 0.2 ? 'windy range' : r.cond.wind < -0.2 ? 'calm range' : 'light wind', snow = r.cond.pace > 1.03 ? 'slow snow' : r.cond.pace < 0.97 ? 'fast snow' : 'normal snow';
  return <section><header className="rh"><div><h2>{title(r.def)}</h2><p>{LV[r.def.lvl]} · {r.def.place} {r.def.nat} · {day(r.def.date)} · {wind}, {snow}</p></div>
    <Seg v={String(i)} set={x => setAt(+x)} o={Array.from({ length: k }, (_, j) => [String(j), j === k - 1 ? 'Finish' : rel ? `Leg ${j + 1}` : `Shoot ${j + 1}`])} /></header>
    <div className="scroll"><table><thead><tr><th className="n">#</th><th>{rel ? 'Team' : 'Athlete'}</th><th>{rel ? 'Line-up' : 'Team'}</th><th>{rel ? 'Loops' : 'Shooting'}</th><th className="n">{i === k - 1 ? 'Time' : 'Time so far'}</th><th className="n">{big ? '' : 'Pts'}</th></tr></thead><tbody>
      {shown.map(x => { const p = rows.indexOf(x) + 1, a = g.athletes[x.id], legs = (x as any).legs as string[] | undefined, n = rel ? (i + 1) * 2 : i === k - 1 ? x.miss.length : i + 1;
        return <tr key={x.id} className={x.tid === me ? 'me' : ''}><td className="n">{p}</td><td>{a ? <Who a={a} open={open} /> : <Tag tid={x.id} />}</td>
          <td>{legs ? <small>{legs.map(l => g.athletes[l]?.last).join(' · ')}</small> : <Tag tid={x.tid} />}</td><td>{rel ? x.miss.slice(0, n).reduce((q, v) => q + v, 0) : <Pips m={x.miss.slice(0, n)} />}</td>
          <td className="n">{p === 1 ? fmt(x.split[i]) : '+' + fmt(x.split[i] - t0)}</td><td className="n">{i === k - 1 && (big ? ['Gold', 'Silver', 'Bronze'][p - 1] ?? '' : (rel ? relayPoints(p) : pointsFor(p)) || '')}</td></tr>; })}
    </tbody></table></div>{r.rows.length > 15 && <button className="quiet" onClick={() => setAll(!all)}>{all ? 'Show top 15 and my team' : `Show all ${r.rows.length}`}</button>}</section>;
}
function Person({ a, g, close }: { a: Athlete; g: Game; close: () => void }) {
  useEffect(() => { const f = (e: KeyboardEvent) => e.key === 'Escape' && close(); addEventListener('keydown', f); return () => removeEventListener('keydown', f); }, []);
  const rs = g.done.filter(r => !DISC[r.def.d].rel).map(r => [r, r.rows.find(x => x.id === a.id)] as const).filter(x => x[1]), L = a.leg != null ? LEGENDS[a.leg] : null, medals = a.car.flatMap(c => c.medals.map(m => `${m} ${c.s}`));
  return <div className="veil" onClick={close}><div className="sheet" role="dialog" aria-modal="true" aria-label={name(a)} onClick={e => e.stopPropagation()}>
    <button className="x" autoFocus onClick={close} aria-label="Close">✕</button><h2>{name(a)}</h2><p>{a.nat} · {a.gone ? `retired in ${a.gone}` : `${ageOf(a, g.season)} years`} · {a.gone ? '' : <Tag tid={a.tid} />}{a.res ? ` · reserve${a.down ? ', races the IBU Cup' : ''}` : ''}</p>
    {a.drafted && <p>Drafted {a.drafted.s}, pick {a.drafted.pick}, by {TD[a.drafted.tid].name}</p>}{L && <p>Junior version of {L.first} {L.last}, who peaked at {L.pk}.</p>}
    <dl className="rates">{([['Overall', ovr(a)], ['Potential', potential(a, g.season)], ['Skiing', skiR(a)], ['Prone', shotR(a.prone)], ['Standing', shotR(a.stand)], ['Range speed', rangeR(a)]] as const).map(([l, v]) => <div key={l}><dt>{l}</dt><dd>{v}</dd></div>)}</dl>
    {a.car.length > 0 && <><h3>Career</h3><div className="scroll"><table><thead><tr><th>Season</th><th>Team</th><th className="n">OVR</th><th className="n">World Cup</th><th className="n">Points</th><th className="n">Wins</th><th className="n">Podiums</th><th className="n">IBU Cup</th></tr></thead><tbody>{[...a.car].reverse().map(c => <tr key={c.s}><td>{yr(c.s)}</td><td><Tag tid={c.tid} /></td><td className="n">{c.ovr}</td><td className="n">{c.rank ? '#' + c.rank : '–'}</td><td className="n">{c.pts || '–'}</td><td className="n">{c.wins || '–'}</td><td className="n">{c.pod || '–'}</td><td className="n">{c.ibu ? '#' + c.ibu : '–'}</td></tr>)}</tbody></table></div></>}
    {medals.length > 0 && <><h3>Medals</h3><ul>{medals.reverse().map((m, i) => <li key={i}>{m}</li>)}</ul></>}
    {rs.length > 0 && <><h3>This season</h3><div className="scroll"><table><tbody>{[...rs].reverse().map(([r, x]) => <tr key={r.def.n}><td>{day(r.def.date)}</td><td>{LV[r.def.lvl]}</td><td>{r.def.place}</td><td>{DISC[r.def.d].name}</td><td><Pips m={x!.miss} /></td><td className="n"><strong>{x!.rank}</strong></td></tr>)}</tbody></table></div></>}
  </div></div>;
}
function Table({ g, open }: { g: Game; open: Open }) {
  const [w, setW] = useState('T'), [d, setD] = useState(''), lvl: Lvl = w[0] === 'I' ? 'IBU' : 'WC', x = (w[1] ?? 'M') as G, rows = w === 'T' ? [] : totals(g, lvl, x, d);
  return <section><header className="rh"><h2>Standings {yr(g.season)}</h2><Seg v={w} set={setW} o={[['T', 'Teams'], ['WW', 'Women'], ['WM', 'Men'], ['IW', 'IBU Cup women'], ['IM', 'IBU Cup men']]} /></header>
    {w !== 'T' && <Seg v={d} set={setD} o={[['', 'Overall'], ['SP', 'Sprint'], ['PU', 'Pursuit'], w[0] === 'I' ? ['SI', 'Short Individual'] : ['IN', 'Individual'], ['MS', 'Mass Start']]} />}
    <div className="scroll"><table><thead><tr><th className="n">#</th><th>{w === 'T' ? 'Team' : 'Athlete'}</th>{w !== 'T' && <th>Team</th>}<th className="n">Wins</th><th className="n">Podiums</th><th className="n">Points</th></tr></thead><tbody>
      {w === 'T' ? teamTable(g).map((t, i) => <tr key={t.tid} className={t.tid === g.me ? 'me' : ''}><td className="n">{i + 1}</td><td><Tag tid={t.tid} /></td><td className="n">{t.wins}</td><td className="n">{t.pod}</td><td className="n"><strong>{t.pts}</strong></td></tr>)
        : rows.slice(0, 60).map((t, i) => { const a = g.athletes[t.id]; return <tr key={t.id} className={a.tid === g.me ? 'me' : ''}><td className="n">{i + 1}</td><td><Who a={a} open={open} /></td><td><Tag tid={a.tid} /></td><td className="n">{t.wins}</td><td className="n">{t.pod}</td><td className="n"><strong>{t.pts}</strong></td></tr>; })}
    </tbody></table></div>{w === 'T' ? <p className="hint">A team scores with its three best in every individual race; relay points count double.</p> : !rows.length && <p className="hint">No races yet.</p>}</section>;
}
function Teams({ g, open, change }: { g: Game; open: Open; change: () => void }) {
  const [t, setT] = useState(g.me), mine = t === g.me, edit = mine && g.phase === 'season';
  return <section><header className="rh"><h2>{mine ? 'My team' : 'Team'}</h2><select value={t} onChange={e => setT(e.target.value)} aria-label="Team">{TEAMS.map(x => <option key={x.tid} value={x.tid}>{x.name}</option>)}</select></header>
    {edit && <p className="hint">Four race the World Cup, the fifth is the reserve and steps in when a team-mate is ill. Or send the reserve to the IBU Cup: racing there helps athletes up to 25 develop, but nobody covers for illness that week.</p>}
    {GS.map(x => <div key={x}><h3>{gName(x)}</h3><List xs={squad(g, t, x)} g={g} open={open} act={a => { const sick = ill(g, a) ? <span className="ill">Ill</span> : null;
      if (!a.res) return <>{sick} {edit ? <button className="sm" onClick={() => { setReserve(g, t, x, a.id); change(); }}>Make reserve</button> : null}</>;
      return edit ? <>{sick} <button className="sm on" aria-pressed={!!a.down} onClick={() => { a.down = !a.down; change(); }}>{a.down ? 'Reserve: in the IBU Cup' : 'Reserve: with the team'}</button></> : <>{sick} {g.phase === 'season' ? (a.down ? 'Reserve, IBU Cup' : 'Reserve') : ''}</>; }} /></div>)}</section>;
}
function Prospects({ g, open }: { g: Game; open: Open }) {
  const [w, setW] = useState('A'), [x, setX] = useState('A'), src = w === 'A' ? eligible(g) : freeAgents(g);
  return <section><header className="rh"><h2>IBU Cup</h2><Seg v={w} set={setW} o={[['A', 'Next draft'], ['F', 'Free agents']]} /><Seg v={x} set={setX} o={[['A', 'All'], ['W', 'Women'], ['M', 'Men']]} /></header>
    <p className="hint">{w === 'A' ? 'Up to 23 years old and never on a team. Potential is our scouts’ guess: the younger the athlete, the less sure they are.' : 'Too old for the draft or released by a team. They can be signed before a season starts.'}</p><List xs={src.filter(a => x === 'A' || a.g === x)} g={g} open={open} sex /></section>;
}
function History({ g, open }: { g: Game; open: Open }) {
  const all = Object.values(g.athletes).map(a => ({ a, w: a.car.reduce((s, c) => s + c.wins, 0), p: a.car.reduce((s, c) => s + c.pod, 0), t: a.car.filter(c => c.rank === 1).length, m: a.car.reduce((s, c) => s + c.medals.filter(z => z[0] === 'G').length, 0) })).filter(x => x.w || x.t || x.m).sort((p, q) => q.w - p.w || q.p - p.p).slice(0, 25);
  if (!g.past.length) return <section><h2>History</h2><p className="hint">The first season is still being raced.</p></section>;
  const A = ({ id }: { id: string }) => (g.athletes[id] ? <Who a={g.athletes[id]} open={open} /> : null);
  return <><section><h2>Champions</h2><div className="scroll"><table><thead><tr><th>Season</th><th>Team</th><th>Women</th><th>Men</th><th>Championships</th></tr></thead><tbody>{[...g.past].reverse().map(p => <tr key={p.s}><td>{yr(p.s)}</td><td><Tag tid={p.teams[0]} /></td><td><A id={p.women[0]} /></td><td><A id={p.men[0]} /></td><td>{p.big.name}</td></tr>)}</tbody></table></div></section>
    <section><h2>Most World Cup wins</h2><div className="scroll"><table><thead><tr><th className="n">#</th><th>Athlete</th><th className="n">Wins</th><th className="n">Podiums</th><th className="n">Overall titles</th><th className="n">Gold medals</th></tr></thead><tbody>{all.map((x, i) => <tr key={x.a.id}><td className="n">{i + 1}</td><td><Who a={x.a} open={open} /></td><td className="n"><strong>{x.w}</strong></td><td className="n">{x.p}</td><td className="n">{x.t || ''}</td><td className="n">{x.m || ''}</td></tr>)}</tbody></table></div></section></>;
}
function Recap({ g, open }: { g: Game; open: Open }) {
  const p = g.past.at(-1)!, tt = teamTable(g), my = tt.findIndex(t => t.tid === g.me) + 1;
  return <section><h2>Season {yr(g.season)}</h2><p>{TD[g.me].name} finished {my}{['st', 'nd', 'rd'][my - 1] ?? 'th'} of {tt.length}.</p><div className="cols">{GS.map(x => <div key={x}><h3>{gName(x)}: World Cup overall</h3><ol>{(x === 'M' ? p.men : p.women).map(id => <li key={id}><Who a={g.athletes[id]} open={open} /></li>)}</ol></div>)}<div><h3>Teams</h3><ol>{p.teams.map(t => <li key={t}><Tag tid={t} /></li>)}</ol></div></div>
    <h3>{p.big.name}</h3><div className="scroll"><table><tbody>{p.big.gold.map(x => <tr key={x.race}><td>{x.race}</td><td><strong>{x.who}</strong></td></tr>)}</tbody></table></div></section>;
}
function Draft({ g, open, act }: { g: Game; open: Open; act: (f: () => void) => void }) {
  const [x, setX] = useState('A'), p = onClock(g), mine = p?.tid === g.me, sug = mine ? suggest(g, g.me) : undefined, n = (y: G) => squad(g, g.me, y).length;
  return <><section><header className="rh"><h2>Draft board</h2><Seg v={x} set={setX} o={[['A', 'All'], ['W', 'Women'], ['M', 'Men']]} /></header>
    {g.news.length > 0 && <ul>{g.news.map((t, i) => <li key={i}>{t}</li>)}</ul>}
    <p className="hint">You have {n('W')} women and {n('M')} men; five of each stay after the draft.{sug ? <> Scouts’ choice: <strong>{name(sug)}</strong></> : ''}</p>
    <List xs={eligible(g).filter(a => x === 'A' || a.g === x)} g={g} open={open} sex act={mine ? a => <button className="sm on" onClick={() => act(() => pick(g, a.id))}>Draft</button> : undefined} /></section>
    <Picks g={g} open={open} /></>;
}
const Picks = ({ g, open }: { g: Game; open: Open }) => <section><h2>Picks</h2><div className="cols">{Array.from({ length: ROUNDS }, (_, r) => <div key={r}><h3>Round {r + 1}</h3><ol start={r * TEAMS.length + 1} className="picks">{g.draft!.filter(p => p.round === r + 1).map(p => <li key={p.n} className={p.tid === g.me ? 'mine' : ''}><Tag tid={p.tid} /> {p.id && g.athletes[p.id] ? <Who a={g.athletes[p.id]} open={open} /> : ''}</li>)}</ol></div>)}</div></section>;
function Roster({ g, open, act }: { g: Game; open: Open; act: (f: () => void) => void }) {
  return <>{GS.map(x => { const q = squad(g, g.me, x), n = q.length; return <section key={x}><header className="rh"><h2>{gName(x)}</h2><p className={n === SQUAD ? '' : 'ill'}>{n} of {SQUAD}{n > SQUAD ? `: release ${n - SQUAD}` : n < SQUAD ? `: sign ${SQUAD - n}` : ''}</p></header>
    <List xs={q} g={g} open={open} act={a => <button className="sm" onClick={() => act(() => release(g, a.id))}>Release</button>} />
    <details><summary>Free agents</summary><List xs={freeAgents(g).filter(a => a.g === x)} g={g} open={open} act={a => <button className="sm" disabled={n >= SQUAD} onClick={() => act(() => sign(g, g.me, a.id))}>Sign</button>} /></details></section>; })}<Picks g={g} open={open} /></>;
}
function Start({ go }: { go: (g: Game) => void }) {
  const seed = useMemo(() => Math.floor(Math.random() * 1e9), []), g = useMemo(() => newGame(ALL, 'RBL', seed), [seed]);
  return <main className="start"><h1>Biathlon Manager</h1><p>Season 2026–27. Sixteen teams of five women and five men; everyone else races the IBU Cup and waits for the draft. Choose the team to run.</p>
    <div className="grid">{TEAMS.map(t => <button key={t.tid} className="team" style={{ background: t.color, color: t.ink }} onClick={() => go(newGame(ALL, t.tid, seed))}><b>{t.name}</b>{GS.map(x => <span key={x}>{squad(g, t.tid, x).slice(0, 2).map(a => a.last).join(', ')}</span>)}</button>)}</div></main>;
}
function Play({ g, quit }: { g: Game; quit: () => void }) {
  const [, bump] = useReducer(x => x + 1, 0), [tab, setTab] = useState('race'), [sel, setSel] = useState<number | null>(null), [who, setWho] = useState<Athlete | null>(null), [bad, setBad] = useState(false);
  const act = (f?: () => void) => { f?.(); bump(); saveGame(g).then(ok => setBad(!ok)); };
  const C = cal(g), isBg = (d: RaceDef) => d.lvl === 'IBU', nx = C.slice(g.next).find(d => !isBg(d)), cur = sel != null ? g.done[sel] : g.done.filter(r => !isBg(r.def)).at(-1);
  const run = (last: number) => act(() => { setSel(null); while (g.next < C.length && (g.next <= last || isBg(C[g.next]))) runNext(g); });
  const top = (() => {
    if (g.phase === 'season' && nx) return <><div><p>Next · {day(nx.date)} · {LV[nx.lvl]}</p><h1>{title(nx)}</h1><p>{nx.place} {nx.nat}</p></div><div className="acts"><button className="go" onClick={() => run(nx.n)}>Race</button><button onClick={() => run(C.filter(d => d.ev === nx.ev).at(-1)!.n)}>Finish {nx.place}</button><button onClick={() => run(C.length)}>To season end</button></div></>;
    if (g.phase === 'recap') return <><div><p>Season {yr(g.season)} is over</p><h1>{TD[g.past.at(-1)!.teams[0]].name} win the team title</h1></div><div className="acts"><button className="go" onClick={() => act(() => { toDraft(g, LEGENDS); draftOn(g); })}>Go to the draft</button></div></>;
    if (g.phase === 'draft') { const p = onClock(g)!; return <><div><p>Draft {g.season} · round {p.round} of {ROUNDS} · women and men in one pool</p><h1>Pick {p.n}: your turn</h1></div><div className="acts"><button className="go" onClick={() => act(() => { pick(g); draftOn(g); })}>Take the scouts’ choice</button><button onClick={() => act(() => { draftOn(g, true); trim(g, g.me); })}>Do the rest for me</button></div></>; }
    return <><div><p>Before season {yr(g.season + 1)}</p><h1>Choose your ten</h1></div><div className="acts"><button className="go" disabled={!ready(g)} onClick={() => act(() => { nextSeason(g, LEGENDS); setSel(null); })}>Start the season</button><button onClick={() => act(() => trim(g, g.me))}>Choose for me</button></div></>;
  })();
  const dact = (f: () => void) => act(() => { f(); draftOn(g); });
  return <><nav><b className="brand">Biathlon Manager</b><Seg v={tab} set={setTab} o={[['race', g.phase === 'season' ? 'Races' : g.phase === 'recap' ? 'Season' : g.phase === 'draft' ? 'Draft' : 'Squad'], ['teams', 'Teams'], ['table', 'Standings'], ['ibu', 'IBU Cup'], ['cal', 'Calendar'], ['hist', 'History']]} /><Tag tid={g.me} /><button className="quiet" onClick={() => { if (confirm('Start again? This game will be deleted.')) quit(); }}>New game</button></nav>
    <main>{bad && <p className="ill">This browser does not allow saving: the game is lost when you close the page.</p>}
      {tab === 'race' && <><div className="next">{top}</div>
        {g.phase === 'season' && g.news.length > 0 && <section><ul>{g.news.slice(0, 3).map((t, i) => <li key={i}>{t}</li>)}</ul></section>}
        {g.phase === 'season' && (cur ? <Result key={g.season + ':' + cur.def.n} r={cur} g={g} open={setWho} /> : <Teams g={g} open={setWho} change={act} />)}
        {g.phase === 'recap' && <Recap g={g} open={setWho} />}{g.phase === 'draft' && <Draft g={g} open={setWho} act={dact} />}{g.phase === 'roster' && <Roster g={g} open={setWho} act={act} />}</>}
      {tab === 'table' && <Table g={g} open={setWho} />}{tab === 'teams' && <Teams g={g} open={setWho} change={act} />}{tab === 'ibu' && <Prospects g={g} open={setWho} />}{tab === 'hist' && <History g={g} open={setWho} />}
      {tab === 'cal' && <section><h2>Calendar {yr(g.season)}</h2><div className="scroll"><table><tbody>{C.map(d => { const r = g.done[d.n], w = r?.rows[0]; return <tr key={d.n} className={isBg(d) ? 'dim' : ''}><td>{day(d.date)}</td><td>{LV[d.lvl]}</td><td>{d.place}</td><td>{r ? <button className="lnk" onClick={() => { setSel(d.n); setTab(g.phase === 'season' ? 'race' : 'res'); }}>{title(d)}</button> : title(d)}</td><td>{w ? g.athletes[w.id] ? <Who a={g.athletes[w.id]} open={setWho} /> : <Tag tid={w.id} /> : ''}</td></tr>; })}</tbody></table></div></section>}
      {tab === 'res' && cur && <Result r={cur} g={g} open={setWho} />}
    </main>{who && <Person key={who.id} a={who} g={g} close={() => setWho(null)} />}</>;
}
function App({ first }: { first: Game | null }) {
  const [g, setG] = useState(first);
  return g ? <Play key={g.me + g.rng[3]} g={g} quit={() => { saveGame(null); setG(null); }} /> : <Start go={v => { saveGame(v); setG(v); }} />;
}
loadGame().then(g => createRoot(document.getElementById('app')!).render(<App first={g} />));
