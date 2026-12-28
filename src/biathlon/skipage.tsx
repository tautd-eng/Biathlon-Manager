// Before a race: what is known in the morning, and a guess about the skis. After it: how warm it was, and what the guess was worth.
import type { Done, Game } from './game';
import { nextMain } from './game';
import { BAD, GOOD, MOST, degree, morning, pairFor, pairWords, times, type Sky } from './skis';
import { TEAMS } from './teams';
import { TD, Tip } from './ui';
const SKY: Record<Sky, [string, string]> = { sun: ['Sunny', 'Clear sky'], mix: ['Sun and clouds', 'Clouds and clear sky'], cloud: ['Cloudy', 'Cloudy'], snow: ['Snowing', 'Snowing'] };
const clock = (m: number) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`, s1 = (x: number) => `${Math.abs(x).toFixed(1)} s`;
const CLOUD = 'M10 27h16a6 6 0 0 0 .8-11.9A9 9 0 0 0 9.6 17 5.1 5.1 0 0 0 10 27z';
/** The sky as a small picture. */
const SkyPic = ({ k, night }: { k: Sky; night: boolean }) => <svg viewBox="0 0 36 36" width="40" height="40" aria-hidden="true">
  {k === 'sun' && (night ? <path d="M23 7a11.5 11.5 0 1 0 6.5 16.6A9.6 9.6 0 0 1 23 7z" fill="#dfe8f5" /> : <g stroke="#ffc83d" strokeWidth="2.4" strokeLinecap="round"><circle cx="18" cy="18" r="6.6" fill="#ffc83d" stroke="none" />{Array.from({ length: 8 }, (_, i) => { const a = (i * Math.PI) / 4, c = Math.cos(a), s = Math.sin(a); return <path key={i} d={`M${18 + 10 * c} ${18 + 10 * s}L${18 + 13.6 * c} ${18 + 13.6 * s}`} />; })}</g>)}
  {k === 'mix' && (night ? <path d="M27 4a7.5 7.5 0 1 0 5 11A6.6 6.6 0 0 1 27 4z" fill="#dfe8f5" /> : <circle cx="25" cy="11.5" r="6" fill="#ffc83d" />)}
  {k !== 'sun' && <path d={CLOUD} transform={k === 'snow' ? 'translate(0 -5)' : undefined} fill={k === 'mix' ? '#c4d2e1' : '#93a6ba'} />}
  {k === 'snow' && [[11, 27], [18, 30], [25, 27]].map(([x, y]) => <path key={x} d={`M${x - 2.4} ${y}h4.8M${x - 1.2} ${y - 2}l2.4 4M${x + 1.2} ${y - 2}l-2.4 4`} stroke="#eef5fc" strokeWidth="1.2" strokeLinecap="round" />)}</svg>;
const Thermo = ({ deg }: { deg: number }) => { const h = Math.max(2, Math.min(17, 9 + deg * 0.75)); return <svg viewBox="0 0 36 36" width="40" height="40" aria-hidden="true"><path d="M14 6a4 4 0 0 1 8 0v15.4a7 7 0 1 1-8 0z" fill="none" stroke="#93a6ba" strokeWidth="2" /><circle cx="18" cy="27" r="4.4" fill="#ff6b5e" /><rect x="16.2" y={23 - h} width="3.6" height={h + 3} rx="1.8" fill="#ff6b5e" /></svg>; };
const Clock = ({ m }: { m: number }) => { const a = (v: number, r: number) => [18 + r * Math.sin(v * 6.28318), 18 - r * Math.cos(v * 6.28318)].join(' '); return <svg viewBox="0 0 36 36" width="40" height="40" aria-hidden="true"><circle cx="18" cy="18" r="12.5" fill="none" stroke="#93a6ba" strokeWidth="2" /><path d={`M18 18L${a(((m / 60) % 12) / 12, 6.6)}M18 18L${a((m % 60) / 60, 9.6)}`} stroke="#e8eef5" strokeWidth="2.2" strokeLinecap="round" /></svg>; };
export function Skis({ g, act }: { g: Game; act: (f?: () => void) => void }) {
  const d = nextMain(g); if (!d || d.lvl === 'STAR') return null; const m = morning(g, d), now = g.skis?.[g.me], x = times(d), t = g.skt?.[g.me];
  return <section className="skis"><header className="rh"><h2>Skis for this race</h2>{t && t[0] > 0 && <p className="dim">Right in {t[1]} of {t[0]} races this winter</p>}</header>
    <Tip l="How it works">Every pair is made for certain temperatures, and these change from race to race. You know how cold it was in the morning, what the sky looks like and when the race starts. How warm it will be then, you have to guess. Sun in the middle of the day warms the snow, a clear evening cools it, under clouds and in falling snow little changes. None of it is certain. The other teams know the same and guess too. If you choose nothing, your athletes choose a pair themselves, and they are wrong a little more often than somebody who thinks about it.</Tip>
    <div className="cues"><div><Thermo deg={m.deg} /><span><strong>{degree(m.deg)}</strong><small>in the morning</small></span></div><div><SkyPic k={m.sky} night={m.evening} /><span><strong>{SKY[m.sky][m.evening ? 1 : 0]}</strong><small>{m.evening ? 'for the evening' : 'for the day'}</small></span></div><div><Clock m={m.start} /><span><strong>{clock(m.start)}</strong><small>start</small></span></div>{m.was != null && <div><Thermo deg={m.was} /><span><strong>{degree(m.was)}</strong><small>in the race before</small></span></div>}</div>
    <h3>How warm will it be at the start?</h3>
    <div className="pairs" role="group" aria-label="Skis for a temperature">{pairWords(m.cut).map((l, i) => <button key={l} className={'pr' + i} aria-pressed={now === i} onClick={() => act(() => { const k = (g.skis ??= {}); if (now === i) delete k[g.me]; else k[g.me] = i; })}><i aria-hidden="true" /><strong>{l}</strong><small>{now === i ? 'Your skis' : 'Take these'}</small></button>)}</div>
    <p className="hint odds"><b className="good">Right: mostly up to {GOOD * x} s won.</b> <b className="ill">Wrong: mostly up to {BAD * x} s lost.</b> Now and then it is up to {MOST * x} s either way. Chance decides how much, {x > 1 ? 'and it counts for the whole team' : 'and it is the same for all your athletes'}.{now == null && ' You have not chosen: your athletes will guess themselves.'}</p></section>;
}
/** Below a result: how warm it was, who had which skis, and what ours were worth. */
export function OurSkis({ r, g }: { r: Done; g: Game }) {
  const deg = r.cond.deg, cut = r.cond.cut, my = r.sk?.[g.me]; if (!r.sk || deg == null || !cut) return null; const at = pairFor(deg, cut), n = [0, 0, 0, 0]; for (const t of TEAMS) { const q = r.sk[t.tid]; if (q) n[q[0]]++; } const ran = !!my && r.rows.some(x => x.tid === g.me);
  return <div className="oursk"><p><strong>{degree(deg)} at the start.</strong> {ran ? <>The skis of {TD[g.me].name} were {my![0] === at ? <b className="good">right: {s1(my![1])} won</b> : <b className="ill">wrong: {s1(my![1])} lost</b>}. </> : null}{n[at] === 0 ? 'No team was right.' : `${n[at]} of ${n.reduce((a, b) => a + b, 0)} teams ${n[at] === 1 ? 'was' : 'were'} right.`}</p>
    <ul aria-label="Skis of all teams">{pairWords(cut).map((l, i) => <li key={l} className={`pr${i}` + (i === at ? ' hit' : '') + (my && my[0] === i ? ' mine' : '')}><i aria-hidden="true" /><span>{l}</span><b>{n[i]}</b></li>)}</ul></div>;
}
