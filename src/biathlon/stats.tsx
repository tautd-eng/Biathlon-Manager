// Statistics: who skis and shoots fastest and best – during a race (only what has happened), after it, and over the season.
import { useMemo, useState } from 'react';
import { Athlete, G, ageOf } from './model';
import { DISC, fmt } from './race';
import type { Done, Game } from './game';
import { type Season, regulars, season, unpack } from './figures';
import { OLD, YOUNG } from './bibs';
import { Live, liveOf } from './timeline';
import { Emblem, Face, Flag } from './art';
import { Band, GS, Open, Seg, TD, Team, Who, gName, nth, useKept, yr } from './ui';
/** From the first shot to the last takes the middle half of the time at the range (timeline.ts, shotTime). */
const SHOTS = 0.5;
interface Entry { a: Athlete; tid: string | null; key: string; laps: number[]; bouts: { t: number; miss: number; pos: string; n: number }[]; whole: boolean }
/** Every athlete's laps and shootings finished by the time T; in relays every leg on its own. */
export function entries(L: Live, g: Game, T = Infinity): Entry[] {
  const pos = DISC[L.r.def.d].pos, out: Entry[] = [];
  for (const q of L.racers) for (let leg = 0; leg < L.legs; leg++) { const a = g.athletes[q.who[Math.min(leg, q.who.length - 1)]]; if (!a) continue; const e: Entry = { a, tid: q.x.tid, key: q.x.id + leg, laps: [], bouts: [], whole: false };
    for (const s of q.segs) { if (s.leg !== leg || s.t1 > T) continue; if (s.k === 'ski') e.laps.push(s.t1 - s.t0); else if (s.k === 'range') e.bouts.push({ t: (s.t1 - s.t0) * SHOTS, miss: s.n, pos: pos[s.lap], n: s.lap + 1 }); }
    e.whole = e.laps.length === L.laps; if (e.laps.length || e.bouts.length) out.push(e); }
  return out;
}
interface Line { e: Entry; v: number; s: string; x?: string }
interface Board { k: string; h: string; hint?: string; rows: Line[] }
const sum = (v: number[]) => v.reduce((a, b) => a + b, 0), one = (x: number) => (x < 60 ? x.toFixed(1) + ' s' : fmt(x));
export function boards(L: Live, xs: Entry[], live: boolean): Board[] {
  const km = L.lapM / 1000, exact = L.r.rows.some(x => x.d), out: Board[] = [], add = (k: string, h: string, rows: Line[], hint?: string) => { rows.sort((a, b) => a.v - b.v); if (rows.length > 1) out.push({ k, h, hint, rows }); }, P = (p: string) => (p === 'P' ? 'prone' : 'standing');
  add('ski', live ? 'Fastest on skis so far' : 'Fastest on skis', xs.filter(e => (live ? e.laps.length : e.whole)).map(e => { const t = sum(e.laps), v = (km * e.laps.length) / (t / 3600); return { e, v: live ? -v : t, s: live ? `${v.toFixed(1)} km/h` : fmt(t), x: live ? `${e.laps.length} ${e.laps.length > 1 ? 'laps' : 'lap'}` : `${v.toFixed(1)} km/h` }; }), 'Time on the course, without the range and the penalty loop');
  add('lap', 'Fastest lap', xs.filter(e => e.laps.length).map(e => { const t = Math.min(...e.laps); return { e, v: t, s: fmt(t), x: `lap ${e.laps.indexOf(t) + 1}` }; }));
  if (!live) add('last', 'Fastest last lap', xs.filter(e => e.whole).map(e => { const t = e.laps.at(-1)!; return { e, v: t, s: fmt(t) }; }));
  if (exact) add('bout', 'Fastest shooting', xs.filter(e => e.bouts.length).map(e => { const b = [...e.bouts].sort((p, q) => p.t - q.t)[0]; return { e, v: b.t, s: one(b.t), x: `${P(b.pos)}${e.bouts.length > 1 || !live ? ` ${b.n}` : ''}, ${b.miss ? `${b.miss} missed` : 'clean'}` }; }), 'From the first shot to the last');
  if (!live || xs.some(e => e.bouts.length > 1)) add('time', live ? 'Shooting time per stage' : 'Shooting time in all', xs.filter(e => (live ? e.bouts.length : e.whole && e.bouts.length)).map(e => { const t = sum(e.bouts.map(b => b.t)), v = live ? t / e.bouts.length : t; return { e, v, s: one(v), x: `${e.bouts.length} ${e.bouts.length > 1 ? 'stages' : 'stage'}` }; }));
  add('hit', 'Best shooting', xs.filter(e => e.bouts.length).map(e => { const m = sum(e.bouts.map(b => b.miss)), n = e.bouts.length * 5; return { e, v: m / n - n / 1e4 + sum(e.bouts.map(b => b.t)) / 1e7, s: `${n - m}/${n}`, x: L.legs > 1 ? `${m} ${m === 1 ? 'loop' : 'loops'}` : one(sum(e.bouts.map(b => b.t))) }; }), L.legs > 1 ? 'Targets down, spare rounds included' : 'Ties go to the faster one');
  return out;
}
const Row = ({ l, i, me, open, first }: { l: Line; i: number; me: string; open: Open; first: Line }) => <li className={l.e.tid === me ? 'me' : ''}><b>{i + 1}</b>{l.e.tid && TD[l.e.tid] ? <Emblem tid={l.e.tid} size={20} /> : <i />}<button className="lnk" onClick={() => open(l.e.a)}>{l.e.a.last}</button><Flag nat={l.e.a.nat} /><span className="sx">{l.x}</span><strong>{l.s}</strong><u style={{ width: `${Math.max(4, Math.min(100, 100 - Math.abs((l.v - first.v) / (Math.abs(first.v) || 1)) * 700))}%` }} /></li>;
const Boardd = ({ b, me, open, n = 6 }: { b: Board; me: string; open: Open; n?: number }) => { const at = b.rows.map((l, i) => ({ l, i })), top = at.slice(0, n), mine = at.slice(n).filter(z => z.l.e.tid === me).slice(0, 2); return <div className="sb"><h3>{b.h}</h3>{b.hint && <p className="hint">{b.hint}</p>}<ol>{[...top, ...mine].map(({ l, i }) => <Row key={l.e.key} l={l} i={i} me={me} open={open} first={b.rows[0]} />)}</ol></div>; };
const mixed = (r: Done) => r.def.g === 'X';
/** After a race. */
export function RaceStats({ r, g, open }: { r: Done; g: Game; open: Open }) {
  const [x, setX] = useState<G>('W'), L = useMemo(() => liveOf(r, g), [r]), bs = useMemo(() => boards(L, entries(L, g).filter(e => !mixed(r) || e.a.g === x), false), [L, x]);
  return <div className="stats2">{mixed(r) && <Seg v={x} set={setX} o={[['W', 'Women'], ['M', 'Men']]} />}<div className="sbs">{bs.map(b => <Boardd key={b.k} b={b} me={g.me} open={open} n={8} />)}</div></div>;
}
/** During a race: nothing that has not happened yet. */
export function LiveStats({ L, g, T, open }: { L: Live; g: Game; T: number; open: Open }) {
  const [k, setK] = useState('ski'), [x, setX] = useState<G>('W'), bs = boards(L, entries(L, g, T).filter(e => !mixed(L.r) || e.a.g === x), true), b = bs.find(z => z.k === k) ?? bs[0];
  if (!b) return <p className="hint">The first figures come after the first lap.</p>;
  return <div className="lst"><Seg v={b.k} set={setK} o={bs.map(z => [z.k, { ski: 'Skiing', lap: 'Laps', bout: 'Shooting', time: 'Per stage', hit: 'Hits' }[z.k] ?? z.h] as [string, string])} />{mixed(L.r) && <Seg v={x} set={setX} o={[['W', 'Women'], ['M', 'Men']]} />}<Boardd b={b} me={g.me} open={open} n={10} /></div>;
}
const COL: [keyof Season, string, string, (v: number) => string, number][] = [['n', 'Races', 'Individual races', v => String(v), -1], ['ski', 'Ski', 'Average time behind the fastest on skis', v => `+${v.toFixed(1)}%`, 1], ['rank', 'Ski rank', 'Average place by course time', v => v.toFixed(1), 1], ['best', 'Best skis', 'Races with the fastest course time', v => String(v || ''), -1], ['hit', 'Hits', 'All targets', v => `${v.toFixed(0)}%`, -1], ['prone', 'Prone', 'Prone targets', v => `${v.toFixed(0)}%`, -1], ['stand', 'Standing', 'Standing targets', v => `${v.toFixed(0)}%`, -1], ['time', 'Shot time', 'Average time from the first shot to the last', v => `${v.toFixed(1)} s`, 1], ['clean', 'Clean', 'Races without a miss', v => String(v || ''), -1]];
export function StatsPage({ g, open }: { g: Game; open: Open }) {
  const [l, setL] = useKept<'WC' | 'IBU'>('st.l', 'WC'), [x, setX] = useKept<G>('st.x', 'W'), [by, setBy] = useKept<keyof Season>('st.by', 'ski'), [d, setD] = useKept('st.d', ''), [o, setO] = useKept('st.o', ''), [all, setAll] = useState(false), xs = regulars(season(g, l, x, l === 'IBU' && d === 'IN' ? 'SI' : d || undefined)).filter(s => { const n = ageOf(s.a, g.season); return !o || (o === 'U' ? n < YOUNG : o === 'O' ? n >= OLD : s.a.tid === g.me); }), col = COL.find(c => c[0] === by)!, rows = [...xs].sort((p, q) => ((p[by] as number) - (q[by] as number)) * col[4] || p.ski - q.ski), top = (k: keyof Season, d: number, tie: (s: Season) => number = s => s.ski) => [...xs].sort((p, q) => ((p[k] as number) - (q[k] as number)) * d || tie(p) - tie(q)).slice(0, 5), CO = innerWidth < 900 ? [col, ...COL.filter(c => c !== col)] : COL, shown = rows.map((s, i) => ({ s, i })).filter(({ s, i }) => all || i < 25 || s.a.tid === g.me);
  const heads: [string, keyof Season, number, (s: Season) => string][] = [['Fastest on skis', 'ski', 1, s => (s.ski < 0.05 ? 'best' : `+${s.ski.toFixed(1)}%`)], ['Fastest shooting', 'time', 1, s => `${s.time.toFixed(1)} s`], ['Best prone', 'prone', -1, s => `${s.prone.toFixed(0)}%`], ['Best standing', 'stand', -1, s => `${s.stand.toFixed(0)}%`]];
  return <><Band g={g} k="stats" h={`Statistics ${yr(g.season)}`} sub={xs.length ? `${gName(x)}, ${l === 'WC' ? 'World Cup and championships' : 'IBU Cup'}: everybody with at least half of the races` : g.done.length ? 'Nobody fits this choice yet' : 'The first figures come after the first race'} chips={[['Races', Math.max(0, ...xs.map(s => s.n))], ['Athletes', xs.length]]}><Seg v={x} set={setX} o={GS.map(k => [k, gName(k)] as [string, string])} /><Seg v={l} set={setL} o={[['WC', 'World Cup'], ['IBU', 'IBU Cup']]} /><Seg v={d} set={setD} o={[['', 'All races'], ['SP', 'Sprint'], ['PU', 'Pursuit'], ['IN', 'Individual'], ['MS', 'Mass start']]} /><Seg v={o} set={setO} o={[['', 'Everybody'], ['U', 'Under 23'], ['O', '33 and older'], ['T', 'My team']]} /></Band>
    {xs.length > 0 && <><div className="heads">{heads.map(([h, k, d, f]) => { const q = top(k, d); return <section key={h}><h3>{h}</h3><button className="hd1" onClick={() => open(q[0].a)}><Face a={q[0].a} age={ageOf(q[0].a, g.season)} size={64} /><span><strong>{q[0].a.last}</strong><small>{q[0].a.tid ? TD[q[0].a.tid].name : 'IBU Cup'}</small></span><b>{f(q[0])}</b></button><ol start={2}>{q.slice(1).map((s, i) => <li key={s.a.id}><b>{i + 2}</b>{s.a.tid ? <Emblem tid={s.a.tid} size={20} /> : <i />}<button className="lnk" onClick={() => open(s.a)}>{s.a.last}</button><Flag nat={s.a.nat} /><strong>{f(s)}</strong></li>)}</ol></section>; })}</div>
      <section className="stt"><div className="scroll"><table><thead><tr><th className="n">#</th><th>Athlete</th><th className="wide-only">Team</th>{CO.map(([k, h, t]) => <th key={k} className="n" title={t} aria-sort={by === k ? 'descending' : undefined}><button className="hd" onClick={() => setBy(k)}>{h}{by === k ? ' ▾' : ''}</button></th>)}</tr></thead><tbody>{shown.map(({ s, i }) => <tr key={s.a.id} className={s.a.tid === g.me ? 'me' : ''}><td className="n">{i + 1}</td><td><Who a={s.a} g={g} open={open} /></td><td className="wide-only"><Team tid={s.a.tid} /></td>{CO.map(([k, , , f]) => <td key={k} className={'n' + (by === k ? ' by' : '')}>{f(s[k] as number)}</td>)}</tr>)}</tbody></table></div>{rows.length > 25 && <button className="quiet" onClick={() => setAll(!all)}>{all ? 'Show the top 25 and my team' : `Show all ${rows.length}`}</button>}<p className="hint">Ski is the average time lost on the course to the fastest of the day. Shot time runs from the first shot to the last of a stage. Relays are not counted.</p></section></>}</>;
}
/** Where an athlete stands this season. */
export function Marks({ a, g }: { a: Athlete; g: Game }) {
  const xs = regulars(season(g, 'WC', a.g)), me = xs.find(s => s.a.id === a.id); if (!me || xs.length < 5) return null;
  const pl = (k: keyof Season, d: number) => 1 + xs.filter(s => ((s[k] as number) - (me[k] as number)) * d < -1e-9).length, M: [string, string, number][] = [['Ski', me.ski < 0.05 ? 'fastest' : `+${me.ski.toFixed(1)}%`, pl('ski', 1)], ['Prone', `${me.prone.toFixed(0)}%`, pl('prone', -1)], ['Standing', `${me.stand.toFixed(0)}%`, pl('stand', -1)], ['Shot time', `${me.time.toFixed(1)} s`, pl('time', 1)]];
  return <div className="ag"><h3>This season against the World Cup</h3><div className="marks">{M.map(([h, v, p]) => <div key={h}><span>{h}</span><strong>{v}</strong><small>{nth(p)} of {xs.length}</small></div>)}</div></div>;
}
/** The figures of a season that is over, as they were kept with the careers. */
export function PastStats({ g, s, x, open }: { g: Game; s: number; x: G; open: Open }) {
  const [by, setBy] = useKept<keyof Season>('ps.by', 'ski'), [all, setAll] = useState(false), T = new Map<string, string | null>(), xs = regulars(Object.values(g.athletes).flatMap(a => { const c = a.g === x ? a.car.find(z => z.s === s) : undefined; if (!c?.st) return []; T.set(a.id, c.tid); return [unpack(a, c.st)]; })), col = COL.find(c => c[0] === by)!, rows = [...xs].sort((p, q) => ((p[by] as number) - (q[by] as number)) * col[4] || p.ski - q.ski), CO = innerWidth < 900 ? [col, ...COL.filter(c => c !== col)] : COL;
  if (!rows.length) return <p className="hint">The figures of this season were not kept.</p>;
  return <><div className="scroll"><table><thead><tr><th className="n">#</th><th>Athlete</th><th className="wide-only">Team</th>{CO.map(([k, h, t]) => <th key={k} className="n" title={t} aria-sort={by === k ? 'descending' : undefined}><button className="hd" onClick={() => setBy(k)}>{h}{by === k ? ' ▾' : ''}</button></th>)}</tr></thead><tbody>{rows.map((z, i) => ({ z, i })).filter(({ z, i }) => all || i < 30 || T.get(z.a.id) === g.me).map(({ z, i }) => <tr key={z.a.id} className={T.get(z.a.id) === g.me ? 'me' : ''}><td className="n">{i + 1}</td><td><Who a={z.a} g={g} open={open} /></td><td className="wide-only"><Team tid={T.get(z.a.id) ?? null} short /></td>{CO.map(([k, , , f]) => <td key={k} className={'n' + (by === k ? ' by' : '')}>{f(z[k] as number)}</td>)}</tr>)}</tbody></table></div>{rows.length > 30 && <button className="quiet" onClick={() => setAll(!all)}>{all ? 'Show the first 30 and my team' : `Show all ${rows.length}`}</button>}</>;
}
