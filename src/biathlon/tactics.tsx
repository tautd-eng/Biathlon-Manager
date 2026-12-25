// Before a race: how fast everybody shoots, and who skis which leg of a relay.
import { Athlete, G, ageOf } from './model';
import { DISC, pairs, Tempo, stageCost } from './race';
import { Game, nextMain, side, squad, starters, totals, ill, name } from './game';
import { invited } from './star';
import { Face } from './art';
import { GS, Open } from './ui';
type Act = (f?: () => void) => void;
const T: [Tempo, string][] = [['S', 'Safe'], ['N', 'Normal'], ['F', 'Fast']];
/** The athletes of my team in the next race. */
export function mineNext(g: Game): Athlete[] {
  const d = nextMain(g); if (!d) return []; if (DISC[d.d].rel) return legsOf(g).map(id => g.athletes[id]).filter((a, i, xs) => xs.indexOf(a) === i);
  const xs = d.lvl === 'IBU' ? squad(g, g.me, d.g as G).filter(a => a.res) : d.lvl === 'WC' ? starters(g, g.me, d.g as G) : squad(g, g.me, d.g as G).filter(a => !ill(g, a));
  if (d.d === 'PU') { const sp = [...g.done].reverse().find(r => r.def.ev === d.ev && r.def.g === d.g && r.def.d === 'SP'); return sp ? xs.filter(a => sp.rows.slice(0, 60).some(r => r.id === a.id)) : xs; }
  if (d.d === 'MS' && d.lvl === 'WC') { const top = new Set(totals(g, 'WC', d.g as G).slice(0, 30).map(z => z.id)); return top.size >= 30 ? xs.filter(a => top.has(a.id)) : xs; }
  return xs;
}
export function legsOf(g: Game): string[] { const d = nextMain(g); if (!d) return []; if (d.lvl === 'STAR') { const p = invited(g).find(z => z.tid === g.me); return p ? [p.w.id, p.m.id, p.w.id, p.m.id] : []; } return side(GS.flatMap(x => starters(g, g.me, x)), d.d, d.g, g.order?.[d.d + d.g])?.map(a => a.id) ?? []; }
export function Tactics({ g, open, act }: { g: Game; open: Open; act: Act }) {
  const d = nextMain(g); if (!d) return null; const rel = !!DISC[d.d].rel, xs = mineNext(g), legs = rel ? legsOf(g) : [], pool = GS.flatMap(x => starters(g, g.me, x)); if (!xs.length) return null; const fixed = d.d === 'TP';
  const setLeg = (i: number, id: string) => act(() => { const o = [...legs], j = o.indexOf(id), was = o[i]; if (pairs(d.d)) { for (let k = i % 2; k < 4; k += 2) o[k] = id; } else { if (j >= 0) o[j] = was; o[i] = id; } (g.order ??= {})[d.d + d.g] = o; });
  return <section><h2>Tactics for this race</h2><p className="hint">{rel ? 'Every leg shoots prone and then standing, with three spare rounds each time. ' : ''}Fast saves a few seconds on the mat, safe hits more. {['IN', 'SI'].includes(d.d) ? `A miss costs ${d.d === 'IN' ? 'a full minute' : '45 seconds'} here.` : rel ? '' : 'A miss costs a penalty loop.'} The numbers show what each way of shooting costs an athlete on average. Your choice is remembered for the next race of this kind.</p>
    <div className="tac">{(rel && !pairs(d.d) ? legs : xs.map(a => a.id)).map((id, i) => { const a = g.athletes[id], now = g.tacs?.[d.d + id] ?? 'N', cost = T.map(([t]) => stageCost(a, d.d, t)), lo = Math.min(...cost); return <div key={(rel ? i : '') + id} className="tr">
      <button className="who" onClick={() => open(a)}><Face a={a} age={ageOf(a, g.season)} size={44} /></button>
      <div className="tn">{rel ? <><small>{pairs(d.d) ? `Legs ${i + 1} and ${i + 3}` : `Leg ${i + 1}`}</small><select disabled={fixed} aria-label={`Leg ${i + 1}`} value={id} onChange={e => setLeg(i, e.target.value)}>{pool.filter(z => z.g === a.g).map(z => <option key={z.id} value={z.id}>{name(z)}</option>)}</select></> : <strong>{name(a)}</strong>}</div>
      <div className="tseg" role="group" aria-label={`Shooting of ${name(a)}`}>{T.map(([t, l], k) => <button key={t} aria-pressed={now === t} onClick={() => act(() => { const m = (g.tacs ??= {}); if (t === 'N') delete m[d.d + id]; else m[d.d + id] = t; })}>{l}<small>{cost[k] - lo < 0.05 ? 'best' : `+${(cost[k] - lo).toFixed(1)} s`}</small></button>)}</div></div>; })}</div></section>;
}
