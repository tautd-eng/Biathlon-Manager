// Before a race: which four of the six start, and which two race the IBU Cup.
import { useState } from 'react';
import { Athlete, G } from './model';
import { DISC, expected } from './race';
import { Game, ill, nextMain, qualified, squad, starters, swapPlaces } from './game';
import { Card, GS, Open, gName, title } from './ui';
type Act = (f?: () => void) => void;
/** Do I choose who races next? At championships the nations are entered, at the World Team Challenge the fans vote. */
export const chooses = (g: Game) => { const d = nextMain(g); return g.phase === 'season' && !!d && (d.lvl === 'WC' || !!DISC[d.d].rel && d.lvl !== 'STAR'); };
export const willStart = (g: Game) => { const d = nextMain(g)!; return sexes(g).flatMap(x => starters(g, g.me, x)).filter(a => !qualified(g, a, d)); };
export const sexes = (g: Game): G[] => { const d = nextMain(g)!; return d.g === 'X' ? GS : [d.g as G]; };
/** Everybody of this gender with the seconds he or she should need more than the quickest of the six. */
export function outlook(g: Game, x: G) {
  const d = nextMain(g)!, q = squad(g, g.me, x), t = q.map(a => expected(a, d.d, d.place, g.season, g.tacs?.[d.d + a.id] ?? 'N')), lo = Math.min(...t);
  return q.map((a, i) => ({ a, t: t[i] - lo, no: ill(g, a) ? 'Out' : qualified(g, a, d) })).sort((p, z) => +!!p.no - +!!z.no || p.t - z.t);
}
export function Lineup({ g, open, act }: { g: Game; open: Open; act: Act }) {
  const [sel, setSel] = useState<string | null>(null), d = nextMain(g); if (!d || !chooses(g)) return null; const rel = !!DISC[d.d].rel, S = sel ? g.athletes[sel] : null, pu = d.d === 'PU';
  return <section className="lineup" id="lineup"><h2>Line-up · {title(d)}</h2><p className="hint">{pu ? 'The first 60 of the sprint start here, so the line-up is fixed. You can change it again for the next race.' : rel ? 'Four of each start for the team and may race the relay; choose the legs below.' : 'Four start, two race the IBU Cup.'}{d.d === 'MS' ? ' Only the 30 best of the World Cup standings may start here.' : ''} The big number is the time each should lose to your quickest on this course, today’s form and misses included.</p>
    {sexes(g).map(x => { const all = outlook(g, x), on = starters(g, g.me, x), best = all.filter(z => !z.no).slice(0, 4), done = best.every(z => on.includes(z.a)), rows = [...all].sort((p, z) => +!!p.a.res - +!!z.a.res || p.t - z.t);
      const bestFour = () => act(() => { for (const z of best) if (!starters(g, g.me, x).includes(z.a)) { const out = [...all].reverse().find(o => !o.a.res && !best.includes(o)); if (out) swapPlaces(g, z.a.id, out.a.id); } });
      return <div key={x}><header className="rh"><h3>{gName(x)}</h3>{!pu && <button className={'sm' + (done ? '' : ' on')} disabled={done} onClick={() => { bestFour(); setSel(null); }}>{done ? 'The best four start' : 'Send the best four'}</button>}</header>
        <div className="cards six">{rows.map(({ a, t, no }) => { const starts = on.includes(a), other = S && S.g === x && S !== a && !S.res !== !a.res;
          return <div key={a.id} className={(starts ? 'st' : 'rs') + (sel === a.id ? ' sel' : '')}><Card a={a} g={g} open={open} top={ill(g, a) ? '✚ Out' : starts && no ? 'Misses this one' : starts ? (a.res ? 'Called up' : 'Starts') : a.res ? 'IBU Cup' : 'Does not start'} main={t < 0.5 ? 'Best' : `+${Math.round(t)} s`} sub={formWord(a)}
            foot={<>{no && !ill(g, a) && <span>{no}</span>}{!pu && <button className={'sm' + (other ? ' on' : '')} aria-pressed={sel === a.id} onClick={() => { if (other) { act(() => swapPlaces(g, a.id, S!.id)); setSel(null); } else setSel(sel === a.id ? null : a.id); }}>{other ? `Swap with ${S!.last}` : sel === a.id ? 'Cancel' : 'Swap'}</button>}</>} /></div>; })}</div></div>; })}</section>;
}
/** Skiing form from the training plan, in words. */
const formWord = (a: Athlete) => { const f = -(a.form ?? 0) * 100; return f > 0.45 ? 'In top form' : f > 0.12 ? 'In good form' : f > -0.2 ? 'Normal form' : f > -0.6 ? 'A little tired' : 'Tired'; };
