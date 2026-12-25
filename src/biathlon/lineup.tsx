// Before a race: which four of the six start, and which two race the IBU Cup.
import { useState } from 'react';
import { Athlete, G, REAL } from './model';
import { DISC, expected } from './race';
import { Game, RaceDef, hash, ill, name, nextMain, qualified, squad, starters, swapPlaces } from './game';
import { Card, GS, Open, gName, title } from './ui';
type Act = (f?: () => void) => void;
/** Do I choose who races next? Always, but for the World Team Challenge: there the fans vote. */
export const chooses = (g: Game) => { const d = nextMain(g); return g.phase === 'season' && !!d && d.lvl !== 'STAR'; };
export const willStart = (g: Game) => { const d = nextMain(g)!; return sexes(g).flatMap(x => starters(g, g.me, x)).filter(a => !qualified(g, a, d)); };
export const sexes = (g: Game): G[] => { const d = nextMain(g)!; return d.g === 'X' ? GS : [d.g as G]; };
/** About normal, always the same for the same words. */
export const err = (k: string) => (hash(k + 'a') + hash(k + 'b') + hash(k + 'c') - 1.5) * 2;
/** What the coaches expect. They misjudge everybody a little all season, less once he has raced a lot, and nobody knows who has a good week. */
export const guess = (g: Game, a: Athlete, d: RaceDef) => { const km = DISC[d.d].km[a.g] * REAL.perKm[a.g]; return expected(a, d.d, d.place, g.season, 'N') + km * (0.018 * (1.25 - 0.6 * Math.min(1, a.starts / 25)) * err(`eye${g.season}${a.id}`) + 0.02 * err(`week${g.season}${d.ev}${a.id}`)); };
/** The six of this gender by the coaches' guess: seconds behind the one they rate quickest. */
export function outlook(g: Game, x: G) {
  const d = nextMain(g)!, q = squad(g, g.me, x), t = q.map(a => guess(g, a, d)), lo = Math.min(...t);
  return q.map((a, i) => ({ a, t: t[i] - lo, no: ill(g, a) ? 'Out' : d.g === x ? qualified(g, a, d) : '' })).sort((p, z) => +!!p.no - +!!z.no || p.t - z.t);
}
export function Lineup({ g, open, act, sick }: { g: Game; open: Open; act: Act; sick?: Athlete[] | null }) {
  const [sel, setSel] = useState<string | null>(null), d = nextMain(g); if (!d || !chooses(g)) return null; const rel = !!DISC[d.d].rel, S = sel ? g.athletes[sel] : null, pu = d.d === 'PU';
  return <section className="lineup" id="lineup"><h2>Line-up · {title(d)}</h2>{sick && <p className="sick" role="status"><strong>Out on arrival: {sick.map(a => `${name(a)}, ${g.hurt[a.id]}`).join('; ')}.</strong> The best reserve has been called up. Check the line-up, then start the race.</p>}<p className="hint">{pu ? 'The first 60 of the sprint start here, so the line-up is fixed. You can change it again for the next race.' : rel ? 'Four of each start for the team and may race the relay; choose the legs below.' : 'Four start, two race the IBU Cup.'}{d.d === 'MS' ? ' Only the 30 best placed starters of the World Cup standings race here.' : ''} The big number is a guess of your coaches: roughly how much each may lose to the quickest of the six here. They are often wrong about close ones, so look at form, attributes and recent results too.</p>
    {GS.filter(x => sexes(g).includes(x) || sick?.some(a => a.g === x)).map(x => { const all = outlook(g, x), on = starters(g, g.me, x), best = all.filter(z => !z.no).slice(0, 4), done = best.every(z => on.includes(z.a)), rows = [...all].sort((p, z) => +!!p.a.res - +!!z.a.res || p.t - z.t);
      const bestFour = () => act(() => { for (const z of best) if (!starters(g, g.me, x).includes(z.a)) { const out = [...all].reverse().find(o => !o.a.res && !best.includes(o)); if (out) swapPlaces(g, z.a.id, out.a.id); } });
      return <div key={x}><header className="rh"><h3>{gName(x)}</h3>{!pu && <button className={'sm' + (done ? '' : ' on')} disabled={done} onClick={() => { bestFour(); setSel(null); }}>{done ? 'The coaches’ four start' : 'Take the coaches’ four'}</button>}</header>
        <div className="cards six">{rows.map(({ a, t, no }) => { const starts = on.includes(a), other = S && S.g === x && S !== a && !S.res !== !a.res;
          return <div key={a.id} className={(starts ? 'st' : 'rs') + (sel === a.id ? ' sel' : '')}><Card a={a} g={g} open={open} top={ill(g, a) ? '✚ Out' : starts && no ? 'Misses this one' : starts ? (a.res ? 'Called up' : 'Starts') : a.res ? 'IBU Cup' : 'Does not start'} main={t === 0 ? 'Top guess' : t < 7.5 ? 'Close' : `~${Math.round(t / 10) * 10} s`} sub={formWord(a)}
            foot={<>{no && !ill(g, a) && <span>{no}</span>}{!pu && <button className={'sm' + (other ? ' on' : '')} aria-pressed={sel === a.id} onClick={() => { if (other) { act(() => swapPlaces(g, a.id, S!.id)); setSel(null); } else setSel(sel === a.id ? null : a.id); }}>{other ? `Swap with ${S!.last}` : sel === a.id ? 'Cancel' : 'Swap'}</button>}</>} /></div>; })}</div></div>; })}</section>;
}
/** Skiing form now: the training plan and the good and bad weeks everybody has. */
export const formWord = (a: Athlete) => { const f = -(a.form ?? 0) * 100; return f > 1 ? 'In top form' : f > 0.4 ? 'In good form' : f > -0.4 ? 'Normal form' : f > -1 ? 'Not at the best' : 'Out of form'; };
