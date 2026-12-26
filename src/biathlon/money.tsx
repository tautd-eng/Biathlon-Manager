// Talking about money: type the sum, move it, or take a proposal; and the talks with our own athletes.
import { useEffect, useState } from 'react';
import type { Athlete } from './model';
import type { Game } from './game';
import { HARD, MAX, MIN, TALKS, Y, YEARS, ask, extAsk, nextPay, ownRoom, pct, bargain, talksOver } from './econ';
import { Seg } from './ui';
const half = (v: number) => Math.max(MIN, Math.min(MAX, Math.round(v * 200) / 200)), show = (v: number) => String(Math.round(v * 1000) / 10);
/** A salary in % of the cap: typed (12.5 or 12,5), by steps of 0.5, on the slider, or one of the proposals. */
export function Pay({ v, set, marks }: { v: number; set: (v: number) => void; marks: [string, number][] }) {
  const [t, setT] = useState(show(v)); useEffect(() => { setT(show(v)); }, [v]);
  const read = (x: string) => { const n = parseFloat(x.replace(',', '.').replace('%', '')); if (Number.isFinite(n)) { const h = half(n / 100); set(h); setT(show(h)); } else setT(show(v)); };
  return <div className="payin"><div className="payr"><button type="button" aria-label="Half a percent less" disabled={v <= MIN} onClick={() => set(half(v - 0.005))}>−</button><label><input inputMode="decimal" value={t} aria-label="Salary in percent of the cap" onFocus={e => e.target.select()} onChange={e => setT(e.target.value)} onBlur={e => read(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') read(e.currentTarget.value); if (e.key === 'ArrowUp') { e.preventDefault(); set(half(v + 0.005)); } if (e.key === 'ArrowDown') { e.preventDefault(); set(half(v - 0.005)); } }} /><span>%</span></label><button type="button" aria-label="Half a percent more" disabled={v >= MAX} onClick={() => set(half(v + 0.005))}>+</button></div>
    <input type="range" min={MIN * 100} max={MAX * 100} step={0.5} value={v * 100} aria-label="Salary" onChange={e => set(half(+e.target.value / 100))} /><div className="paym">{marks.filter(([, x], i) => marks.findIndex(m => half(m[1]) === half(x)) === i).map(([l, x]) => <button type="button" key={l} className="sm" aria-pressed={Math.abs(half(x) - v) < 1e-9} onClick={() => set(half(x))}>{l} <b>{pct(half(x))}</b></button>)}</div></div>;
}
/** The talks with one of our own: length, sum, answer. Three times no and the talks are over. */
export function Talk({ g, a, act, ext }: { g: Game; a: Athlete; act: (f?: () => void) => void; ext?: boolean }) {
  const price = (n: number) => (ext ? extAsk(g, a, n) : ask(g, a, n)), [on, setOn] = useState(false), [n, setN] = useState(2), [sal, setSal] = useState(() => price(2)), [say, setSay] = useState(''), she = a.g === 'W' ? 'She' : 'He', want = price(n), rm = ext ? HARD - nextPay(g, g.me) : ownRoom(g, g.me), over = sal > rm + 1e-9 && sal > MIN, no = a.neg?.s === Y(g) + (ext ? 0.5 : 0) ? a.neg!.no : 0;
  if (talksOver(g, a, ext)) return <p className="ill">{she} has broken off the talks. {ext ? 'You can talk again in the summer.' : 'You can bid in free agency.'}</p>;
  if (!on) return <div className="talk0"><span>Asks {pct(want)} for {n} {n > 1 ? 'years' : 'year'}</span><button className="sm on" onClick={() => { setSal(want); setOn(true); }}>Talk about a contract</button></div>;
  const offer = () => { let r = 'no'; act(() => { r = bargain(g, a.id, n, sal, ext); }); if (r === 'no') setSay(sal < want * 0.88 ? `${she} says no. That is far from what ${she.toLowerCase()} has in mind.` : `${she} says no, but you are close.`); else if (r === 'room') setSay('There is no room for this salary.'); };
  return <div className="talk"><Seg v={String(n)} set={v => { const k = +v; setSal(Math.abs(sal - want) < 1e-9 ? price(k) : sal); setN(k); setSay(''); }} o={YEARS.map(y => [String(y), `${y} ${y > 1 ? 'years' : 'year'}`])} /><Pay v={sal} set={v => { setSal(v); setSay(''); }} marks={[['Asks', want], ['A little less', want * 0.95], ['Try', want * 0.92]]} />
    {say && <p className="ill" role="status">{say}</p>}{over ? <p className="ill">You have room for {pct(Math.max(0, rm))} up to the hard cap.</p> : <p className="hint">{sal >= want - 1e-9 ? `${she} signs for this at once.` : `Under the price ${she.toLowerCase()} may say no.`} {no ? `${TALKS - no} ${TALKS - no === 1 ? 'more no ends' : 'more times no end'} the talks.` : `After ${TALKS} times no the talks are over.`}</p>}
    <div className="acts2"><button className="go" disabled={over} onClick={offer}>Offer {pct(sal)} for {n} {n > 1 ? 'years' : 'year'}</button><button className="sm" onClick={() => { setOn(false); setSay(''); }}>Not now</button></div></div>;
}
