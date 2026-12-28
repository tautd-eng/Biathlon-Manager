// Before a race: the snow in the forecast and the skis for it. After it: what they were worth.
import { DISC } from './race';
import type { Done, Game } from './game';
import { nextMain } from './game';
import { GLIDE, PREP, SNOW, type Snow, bestOf, forecast, mean, wayOf } from './skis';
import { Icon } from './art';
import { TD, Tip } from './ui';
const S: Snow[] = ['C', 'F', 'W'], pct = (x: number) => `${Math.round(x * 100)}%`, sec = (x: number) => { const v = Math.round(Math.abs(x)); return `${v || '<1'} s`; };
export function Skis({ g, act }: { g: Game; act: (f?: () => void) => void }) {
  const d = nextMain(g); if (!d || d.lvl === 'STAR') return null; const f = forecast(g, d), best = bestOf(f), now = g.skis?.[g.me] ?? best, way = wayOf(d), rel = !!DISC[d.d].rel, was = g.done.find(r => r.cond.s && r.def.place === d.place && r.def.date === d.date && r.def.lvl === d.lvl);
  return <section className="skis"><h2>Skis for this race</h2><Tip l="How it works">A pair made for the snow that lies there is quicker than an all-round one, on the wrong snow it is slower. The forecast is the same for all teams, and most of them take the pair that is best on average. Another one is a risk: it pays when the others are wrong.{rel ? ' The seconds are for the whole team.' : ''}</Tip>
    <div className="fcast" role="img" aria-label={`Forecast: ${S.map(s => `${SNOW[s]} ${pct(f[s])}`).join(', ')}`}>{S.map(s => <div key={s} className={'sn' + s} style={{ flexGrow: f[s] }}><b>{pct(f[s])}</b></div>)}</div><ul className="fcl">{S.map(s => <li key={s}><i className={'sn' + s} />{SNOW[s]} <b>{pct(f[s])}</b></li>)}</ul>{was && <p className="hint">It is the snow of the race before: {SNOW[was.cond.s!].toLowerCase()}.</p>}
    <div className="skp" role="group" aria-label="Skis">{PREP.map(([p, l]) => { const m = (mean(f, p) - mean(f, best)) * way; return <button key={p} aria-pressed={now === p} onClick={() => act(() => { const k = (g.skis ??= {}); if (p === best) delete k[g.me]; else k[g.me] = p; })}><strong>{l}</strong><small className={p === best ? 'good' : ''}>{p === best ? 'Best on average' : `${sec(m)} slower on average`}</small>{p === 'A' ? <span className="sko">Never wrong, never quick</span> : <span className="sko">{S.map(s => { const v = GLIDE[p][s] * way; return <em key={s} className={v < 0 ? 'good' : 'ill'}><i className={'sn' + s} />{v < 0 ? '−' : '+'}{sec(v)}</em>; })}</span>}</button>; })}</div></section>;
}
/** One line below a result. */
export function OurSkis({ r, g }: { r: Done; g: Game }) {
  const p = r.sk?.[g.me], s = r.cond.s; if (!p || !s || !r.rows.some(x => x.tid === g.me)) return null; const v = GLIDE[p][s] * wayOf(r.def), n = Object.values(r.sk!).filter(q => GLIDE[q][s] < 0).length, all = Object.keys(r.sk!).length;
  return <p className="oursk"><Icon k="skis" s={16} /> <span><b>{PREP.find(q => q[0] === p)![1]} skis</b> of {TD[g.me].name} on {SNOW[s].toLowerCase()}: {v < 0 ? <b className="good">{sec(v)} won</b> : v > 0 ? <b className="ill">{sec(v)} lost</b> : 'nothing won, nothing lost'} against an all-round pair. {n ? `${n} of ${all} teams had the right ones.` : 'No team had the right ones.'}</span></p>;
}
