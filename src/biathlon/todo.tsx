// What waits for a decision, with the way to it: nobody should lose an athlete because a page was not opened.
import { Athlete, lost, ovr } from './model';
import { Game, name, cal, ill, setReserve, squad } from './game';
import { HARD, deadline, extAsk, extBlock, nextPay, pct, teamName } from './econ';
import { canShoot } from './star';
import { Emblem, Face, Icon } from './art';
import { ageOf } from './model';
import { GS, Open, Rich } from './ui';
import { treeLine } from './treepage';
import { nextWeek } from './train';
type Act = (f?: () => void) => void;
interface Item { /** whose matter it is */ a?: Athlete; tid?: string; k: string; i: string; t: string; b: string; f: () => void; hot?: boolean }
export function todo(g: Game, open: Open, act: Act, go: (t: string) => void): Item[] {
  if (g.phase !== 'season') return []; const out: Item[] = [], mine = squad(g, g.me), nx = cal(g)[g.next], shut = !nx || deadline(nx), nm = (a: Athlete) => name(a);
  { const t = treeLine(g); if (t) out.push({ k: 'tree', i: 'tree', t, b: 'Spend them', f: () => go('tree') }); }
  { const xs = mine.filter(a => !a.ld); if (xs.length && nextWeek(g) >= 0) out.push({ a: xs.length === 1 ? xs[0] : undefined, k: 'train', i: 'train', t: xs.length === mine.length ? 'Nobody has a training plan yet: all of them train normally. How hard, and at what?' : xs.length === 1 ? `${nm(xs[0])} has no training plan yet and trains normally.` : `${xs.length} athletes have no training plan yet and train normally.`, b: 'Set it once', f: () => go('train') }); }
  for (const o of g.offers) out.push({ tid: o.from, k: 'o' + o.from + o.wants[0], i: 'trade', t: `${teamName(o.from)} want ${o.wants.map(k => (g.athletes[k] ? nm(g.athletes[k]) : 'a pick')).join(' and ')} and have made an offer.`, b: 'See the offer', f: () => go('trade'), hot: true });
  for (const a of mine) if (g.req?.[a.id]) out.push({ a, k: 'r' + a.id, i: 'fa', t: shut ? `${nm(a)} wants to leave and will not sign again.` : `${nm(a)} wants to leave. Trade ${a.g === 'M' ? 'him' : 'her'} before 1 February, or ${a.g === 'M' ? 'he' : 'she'} goes for nothing when the contract ends.`, b: 'Why', f: () => open(a), hot: true });
  for (const x of GS) { const q = squad(g, g.me, x), r = q.find(a => a.res), w = q.filter(a => !a.res && !ill(g, a)).sort((a, b) => lost(b) - lost(a))[0]; if (r && w && !ill(g, r) && lost(w) > lost(r) + 3 && ovr(r) > ovr(w)) out.push({ a: r, k: 'l' + x, i: 'teams', t: `${nm(r)} (${ovr(r)}) sits in reserve while ${nm(w)} (${ovr(w)}) starts.`, b: 'Swap them', f: () => act(() => setReserve(g, g.me, x, w.id)) }); }
  const ends = mine.filter(a => a.c?.exp === g.season && !a.c2 && ovr(a) >= 72), can = ends.filter(a => !extBlock(g, a)), free = HARD - nextPay(g, g.me);
  for (const a of can.slice(0, 3)) { const s = Math.min(...[1, 2, 3, 4].map(n => extAsk(g, a, n))); out.push({ a, k: 'c' + a.id, i: 'money', t: `The contract of ${nm(a)} (${ovr(a)}) ends this season. ${s <= free ? `${a.g === 'M' ? 'He' : 'She'} would stay for ${pct(s)} of the cap.` : 'There is no room under next season’s hard cap.'}`, b: 'Talk', f: () => open(a) }); }
  if (!shut) { const later = cal(g).slice(g.next).filter(d => d.lvl !== 'IBU' && d.ev !== nx.ev); if (later.length && deadline(later[0])) out.push({ k: 'd', i: 'trade', t: 'This is the last event before the trade deadline.', b: 'To the trades', f: () => go('trade') }); }
  if (canShoot(g)) out.push({ k: 's', i: 'star', t: 'The shoot-out of the World Team Challenge can begin.', b: 'Go there', f: () => go('star') });
  return out;
}
export function Todo({ g, open, act, go }: { g: Game; open: Open; act: Act; go: (t: string) => void }) {
  const xs = todo(g, open, act, go); if (!xs.length) return null;
  return <section className="todo"><h2>Waiting for you</h2><ul>{xs.map(x => <li key={x.k} className={x.hot ? 'hot' : ''}><span className="tdp">{x.a ? <Face a={x.a} age={ageOf(x.a, g.season)} size={52} /> : x.tid ? <Emblem tid={x.tid} size={46} /> : null}<i className={x.a || x.tid ? 'on' : ''}><Icon k={x.i} s={x.a || x.tid ? 14 : 26} /></i></span><span><Rich g={g} text={x.t} /></span><button className="sm" onClick={x.f}>{x.b}</button></li>)}</ul></section>;
}
