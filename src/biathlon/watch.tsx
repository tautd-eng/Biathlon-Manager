// The race again, in half a minute: everybody on one track, the leaderboard changes at every shooting.
import { useEffect, useRef, useState } from 'react';
import { ageOf } from './model';
import { DISC, Row, fmt } from './race';
import type { Done, Game } from './game';
import { Emblem, Face, Flag } from './art';
import { Pips, TD, title } from './ui';
const hill = (u: number) => 74 - 20 * Math.sin(u * 9.4) - 11 * Math.sin(u * 23 + 1) - 7 * Math.sin(u * 41);
const N = 160, PATH = Array.from({ length: N + 1 }, (_, i) => `${i ? 'L' : 'M'}${(i / N) * 1000} ${hill(i / N).toFixed(1)}`).join(' ');
export function Watch({ r, g, close }: { r: Done; g: Game; close: () => void }) {
  const end = r.rows[0].t * 1.03, [t, setT] = useState(0), [speed, setSpeed] = useState(1), [on, setOn] = useState(true), raf = useRef(0), rel = !!DISC[r.def.d].rel;
  useEffect(() => { if (!on) return; let last = performance.now(); const f = (n: number) => { const d = n - last; last = n; setT(x => Math.min(end, x + (d / 30000) * end * speed)); raf.current = requestAnimationFrame(f); }; raf.current = requestAnimationFrame(f); return () => cancelAnimationFrame(raf.current); }, [on, speed]);
  useEffect(() => { const f = (e: KeyboardEvent) => e.key === 'Escape' && close(); addEventListener('keydown', f); return () => removeEventListener('keydown', f); }, []);
  const k = r.rows[0].split.length, prog = (x: Row) => { let p0 = x.start; for (let i = 0; i < k; i++) { if (t < x.split[i]) return Math.max(0, (i + (t - p0) / (x.split[i] - p0)) / k); p0 = x.split[i]; } return 1 + (1e4 - x.t) / 1e8; };
  const rows = r.rows.map(x => ({ x, p: prog(x) })).sort((a, b) => b.p - a.p), shot = (x: Row) => x.split.filter(s => s <= t).length, board = rows.filter((o, i) => i < 12 || (!rel && o.x.tid === g.me && i < 100)).slice(0, 18), tokens = rows.filter((o, i) => i < 8 || o.x.tid === g.me).reverse();
  const c0 = (x: Row, i: number) => (i === 0 ? '' : '+' + fmt(x.split[i - 1] - Math.min(...r.rows.filter(z => z.split[i - 1] <= t).map(z => z.split[i - 1]))));
  return <div className="veil"><div className="sheet wide" role="dialog" aria-modal="true" aria-label="Watch the race"><button className="x" autoFocus onClick={close} aria-label="Close">✕</button>
    <h2>{title(r.def)}, {r.def.place}</h2><p>{r.def.d === 'SP' || r.def.d === 'IN' || r.def.d === 'SI' ? 'Shown as if everyone had started together.' : ' '} Race clock <strong className="clock">{fmt(t)}</strong></p>
    <svg className="track" viewBox="0 -16 1000 146" aria-hidden="true"><path d={`${PATH} L1000 130 L0 130 Z`} className="snow" /><path d={PATH} className="line" />
      {Array.from({ length: k - 1 }, (_, i) => { const u = (i + 1) / k, y = hill(u); return <g key={i} transform={`translate(${u * 1000} ${y})`}><path d="M0 0 V-34" className="pole" /><circle cy="-40" r="9" className="tg" /><circle cy="-40" r="4" className="tg2" /></g>; })}
      <path d={`M994 ${hill(1)} V${hill(1) - 44} H1000`} className="pole" />
      {tokens.map(({ x, p }) => { const u = Math.min(1, p), a = g.athletes[x.id], mine = x.tid === g.me; return <g key={x.id} transform={`translate(${Math.max(14, Math.min(986, u * 1000))} ${hill(u) - 15})`}><circle r={mine ? 17 : 14} fill={TD[x.tid!]?.color ?? '#777'} stroke={mine ? 'var(--gold)' : '#fff'} strokeWidth={mine ? 3 : 1.5} />{a ? <g transform="translate(-12 -12)"><Face a={a} age={ageOf(a, g.season)} size={24} /></g> : <g transform="translate(-11 -11)"><Emblem tid={x.id} size={22} /></g>}</g>; })}
    </svg>
    <div className="acts"><button className="go" onClick={() => { if (t >= end) setT(0); setOn(t >= end || !on); }}>{t >= end ? 'Again' : on ? 'Pause' : 'Play'}</button>{[1, 2, 4].map(s => <button key={s} aria-pressed={speed === s} onClick={() => setSpeed(s)}>×{s}</button>)}<button onClick={() => setT(end)}>Skip to the finish</button></div>
    <ol className="board">{board.map(({ x }) => { const a = g.athletes[x.id], n = shot(x), i = rows.findIndex(o => o.x === x); return <li key={x.id} className={x.tid === g.me ? 'me' : ''}><span className="n">{i + 1}</span>{a ? <Face a={a} age={ageOf(a, g.season)} size={24} /> : <Emblem tid={x.id} size={22} />}<span className="nm">{a ? <><strong>{a.last}</strong> <Flag nat={a.nat} /></> : <strong>{TD[x.id]?.name}</strong>}</span><Pips m={rel ? x.miss.slice(Math.max(0, n * 2 - 2), n * 2) : x.miss.slice(0, n)} /><span className="n gap">{c0(x, n)}</span></li>; })}</ol>
  </div></div>;
}
