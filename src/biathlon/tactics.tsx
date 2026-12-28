// Before a race: how fast everybody shoots, and who skis which leg of a relay.
import { Athlete, G, ageOf } from './model';
import { DISC, pairs, Tempo, stageCost } from './race';
import { Game, mySide, nextMain, squad, starters, totals, ill, name, qualified } from './game';
import { invited } from './star';
import { err } from './odds';
import { fxOf } from './tree';
import { Face } from './art';
import { Tip, GS, Open, Nm } from './ui';
type Act = (f?: () => void) => void;
const T: [Tempo, string][] = [['S', 'Safe'], ['N', 'Normal'], ['F', 'Fast']];
/** The athletes of my team in the next race. */
export function mineNext(g: Game): Athlete[] {
  const d = nextMain(g); if (!d) return []; if (DISC[d.d].rel) return legsOf(g).map(id => g.athletes[id]).filter((a, i, xs) => xs.indexOf(a) === i);
  const xs = d.lvl === 'IBU' ? squad(g, g.me, d.g as G).filter(a => a.res) : starters(g, g.me, d.g as G).filter(a => !qualified(g, a, d));
  return xs;
}
export function legsOf(g: Game): string[] { const d = nextMain(g); if (!d) return []; if (d.lvl === 'STAR') { const p = invited(g).find(z => z.tid === g.me); return p ? [p.w.id, p.m.id, p.w.id, p.m.id] : []; } return mySide(g, d)?.map(a => a.id) ?? []; }
const costs = (g: Game, a: Athlete) => { const d = nextMain(g)!; return T.map(([t]) => stageCost(a, d.d, t, fxOf(g, g.me)) + 2.2 * err(`tempo${g.season}${d.d}${t}${a.id}`)); };
/** How many of my athletes would gain three seconds or more with another way of shooting. */
export const tipsFor = (g: Game) => { const d = nextMain(g); return d ? mineNext(g).filter(a => { const c = costs(g, a); return c[T.findIndex(t => t[0] === (g.tacs?.[d.d + a.id] ?? 'N'))] - Math.min(...c) >= 2.5; }).length : 0; };
export function Tactics({ g, open, act }: { g: Game; open: Open; act: Act }) {
  const d = nextMain(g); if (!d) return null; const rel = !!DISC[d.d].rel, xs = mineNext(g), legs = rel ? legsOf(g) : [], pool = GS.flatMap(x => starters(g, g.me, x)); if (!xs.length) return null; const fixed = d.d === 'TP', star = d.lvl === 'STAR';
  const setLeg = (i: number, id: string) => act(() => { const o = [...legs], j = o.indexOf(id), was = o[i]; if (pairs(d.d)) { for (let k = i % 2; k < 4; k += 2) o[k] = id; } else { if (j >= 0) o[j] = was; o[i] = id; } (g.order ??= {})[d.d + d.g] = o; });
  return <section><h2>Tactics for this race</h2><Tip l="How it works">{rel ? 'Every leg shoots prone and then standing, with three spare rounds each time. ' : ''}Fast saves a few seconds on the mat, safe hits more. {['IN', 'SI'].includes(d.d) ? `A miss costs ${d.d === 'IN' ? 'a full minute' : '45 seconds'} here.` : rel ? '' : 'A miss costs a penalty loop.'} Under each way stands what it should cost him or her against the best of the three; the guess can be wrong by a few seconds. Your choice is remembered for the next race of this kind.</Tip>
    {(() => { const n = tipsFor(g), some = xs.some(a => { const c = costs(g, a); return c[T.findIndex(z => z[0] === (g.tacs?.[d.d + a.id] ?? 'N'))] - Math.min(...c) >= 0.5; }), all = () => act(() => { const m = (g.tacs ??= {}); for (const a of xs) { const c = costs(g, a), lo = Math.min(...c), k = d.d + a.id; if (c[T.findIndex(z => z[0] === (m[k] ?? 'N'))] - lo < 0.5) continue; const t = T[c.indexOf(lo)][0]; if (t === 'N') delete m[k]; else m[k] = t; } }); return <header className="rh"><h3>{n ? `${n} could gain three seconds or more` : some ? 'Nobody gains much by a change' : 'Everybody shoots the best way'}</h3>{some && !fixed && <button className={'sm' + (n ? ' on' : '')} onClick={all}>Take the best for all</button>}</header>; })()}
    <div className="tac">{(rel && !pairs(d.d) ? legs : xs.map(a => a.id)).map((id, i) => { const a = g.athletes[id], now = g.tacs?.[d.d + id] ?? 'N', cost = costs(g, a), lo = Math.min(...cost); return <div key={(rel ? i : '') + id} className="tr">
      <button className="who" onClick={() => open(a)}><Face a={a} age={ageOf(a, g.season)} size={44} /></button>
      <div className="tn">{rel ? <><small>{pairs(d.d) ? `Legs ${i + 1} and ${i + 3}` : `Leg ${i + 1}`}</small>{!star && <strong><button className="lnk" onClick={() => open(a)}>{name(a)}</button></strong>}{star && <select disabled={fixed} aria-label={`Leg ${i + 1}`} value={id} onChange={e => setLeg(i, e.target.value)}>{pool.filter(z => z.g === a.g).map(z => <option key={z.id} value={z.id}>{name(z)}</option>)}</select>}</> : <Nm a={a} full strong />}</div>
      <div className="tseg" role="group" aria-label={`Shooting of ${name(a)}`}>{T.map(([t, l], k) => <button key={t} aria-pressed={now === t} onClick={() => act(() => { const m = (g.tacs ??= {}); if (t === 'N') delete m[d.d + id]; else m[d.d + id] = t; })}>{l}<small className={cost[k] - lo < 0.5 ? 'good' : ''}>{cost[k] - lo < 0.5 ? 'best' : `${Math.max(1, Math.round(cost[k] - lo))} s slower`}</small></button>)}</div></div>; })}</div></section>;
}
