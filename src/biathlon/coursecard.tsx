// The course of the next race: map, profile, what it asks for, and whom of my team it suits. And the story of a finished race.
import { Athlete } from './model';
import { DISC, fmt } from './race';
import { demands, infoOf, realOf } from './courses';
import { courseOf } from './timeline';
import { traits } from './traits';
import { Done, Game, nextMain, name } from './game';
import { Open, Rich, Seg, TD } from './ui';
import { mineNext } from './tactics';
/** Share of the course time a course gives (minus) or takes from an athlete. */
export const suits = (g: Game, a: Athlete, place: string) => { const [c, d] = demands(place), z = traits(a, g.season); return -0.0028 * (z.cl * c + z.dn * d); };
void Seg;
const slope = (s: number) => (s > 0.05 ? '#ff6b57' : s < -0.05 ? '#59b4ff' : '#e8eef5');
export function CourseMap({ place, w = 360, h = 230 }: { place: string; w?: number; h?: number }) {
  const R = realOf(place); if (!R) return null; const big = w > 200, x0 = Math.min(...R.x), x1 = Math.max(...R.x), z0 = Math.min(...R.z), z1 = Math.max(...R.z), m = big ? 52 : 24, k = Math.min((w - m) / (x1 - x0), (h - m) / (z1 - z0)), p = (i: number) => [w / 2 + (R.x[i] - (x0 + x1) / 2) * k, h / 2 + (R.z[i] - (z0 + z1) / 2) * k], n = R.x.length, hm = Math.min(...R.h), hr = Math.max(...R.h) - hm;
  const all = R.x.map((_, i) => `${i ? 'L' : 'M'}${p(i).map(v => v.toFixed(1)).join(' ')}`).join(' ') + ' Z', th = big ? 3.4 : 2.4, at = p(0), top = p(R.h.indexOf(Math.max(...R.h)));
  return <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={`Map of the course in ${place}`}>{big && <g fill="none" strokeLinejoin="round" strokeLinecap="round">{[64, 48, 33, 19].map((r, i) => <path key={r} d={all} stroke={['#16283b', '#1a3046', '#1f3952', '#25435f'][i]} strokeWidth={r} />)}</g>}<path d={all} fill="none" stroke="#050a11" strokeWidth={th + 4} strokeLinejoin="round" opacity=".7" />
    {R.x.map((_, i) => { const a = p(i), b = p((i + 1) % n); return <line key={i} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={slope((R.h[(i + 1) % n] - R.h[i]) / (R.len / n))} strokeWidth={th + (1.6 * (R.h[i] - hm)) / hr} strokeLinecap="round" />; })}
    <g transform={`translate(${at[0]} ${at[1] - 32 * k})`}><rect x={-45 * k} y={-28 * k} width={90 * k} height={56 * k} rx="2.5" fill="#f0b429" />{big && [0, 1, 2, 3, 4].map(i => <circle key={i} cx={(i - 2) * 16 * k} r={6 * k} fill="#14100a" />)}</g>
    {big && <><circle cx={top[0]} cy={top[1]} r="4" fill="#fff" stroke="#0a111b" strokeWidth="2" /><text x={top[0] + (top[0] > w * 0.62 ? -9 : 9)} y={top[1] - 8} textAnchor={top[0] > w * 0.62 ? 'end' : 'start'} fontSize="12" fill="#e8eef5" stroke="#0a111b" strokeWidth="3" paintOrder="stroke">Top, +{Math.round(hr)} m</text></>}
    {(R.spots ?? []).map(([s, u]) => { const q = p(Math.round(u * n) % n), left = q[0] > w * 0.62; return <text key={s} x={q[0] + (left ? -8 : 8)} y={q[1] - 6} textAnchor={left ? 'end' : 'start'} fontSize="12" fill="#ffe3a0" stroke="#0a111b" strokeWidth="3" paintOrder="stroke">{s}</text>; })}</svg>;
}
export function Profile({ place, km = 3.3, w = 640, h = 150 }: { place: string; km?: number; w?: number; h?: number }) {
  const R = realOf(place), c = courseOf(place, km * 1000), N = 160, ax = h > 100 ? 18 : 0, raw = Array.from({ length: N + 1 }, (_, i) => (R ? R.h[Math.min(R.h.length - 1, Math.floor((i / N) * R.h.length))] : c.h(i / N))), ys = raw.map((_, i) => { let s = 0, m = 0; for (let j = -2; j <= 2; j++) if (raw[i + j] != null) { s += raw[i + j]; m++; } return s / m; }), lo = Math.min(...ys), hi = Math.max(...ys), X = (i: number) => (i / N) * w, Y = (y: number) => h - ax - 8 - ((y - lo) / Math.max(20, hi - lo)) * (h - ax - 32), id = 'pf' + place.replace(/\W/g, '') + h;
  return <svg viewBox={`0 0 ${w} ${h}`} className="prof" role="img" aria-label="Height profile of a lap"><defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#4b93cf" stopOpacity=".75" /><stop offset="1" stopColor="#1b3c5c" stopOpacity=".35" /></linearGradient></defs>{ax > 0 && [0, 10, 20, 30, 40, 50, 60].filter(z => z <= hi - lo + 4).map(z => <path key={z} d={`M0 ${Y(lo + z)} H${w}`} stroke="#ffffff12" />)}
    <path d={`M0 ${h - ax} ${ys.map((y, i) => `L${X(i).toFixed(1)} ${Y(y).toFixed(1)}`).join(' ')} L${w} ${h - ax} Z`} fill={`url(#${id})`} />{ys.slice(1).map((y, i) => <line key={i} x1={X(i)} y1={Y(ys[i])} x2={X(i + 1)} y2={Y(y)} stroke={slope((y - ys[i]) / ((km * 1000) / N))} strokeWidth="3" strokeLinecap="round" />)}
    {ax > 0 && Array.from({ length: Math.floor(km) }, (_, i) => <g key={i}><path d={`M${((i + 1) / km) * w} ${h - ax} v5`} stroke="#9dabbd" /><text x={Math.min(w - 18, ((i + 1) / km) * w)} y={h - 2} fontSize="11.5" textAnchor="middle" fill="#9dabbd">{i + 1} km</text></g>)}
    {(R?.spots ?? []).map(([s, u]) => <text key={s} x={Math.min(w - 40, Math.max(40, u * w))} y={Math.max(13, Y(ys[Math.round(u * N)]) - 9)} fontSize="12" textAnchor="middle" fill="#ffe3a0" stroke="#0a111b" strokeWidth="3" paintOrder="stroke">{s}</text>)}</svg>;
}
export function CourseCard({ g, open }: { g: Game; open: Open }) {
  const d = nextMain(g); if (!d) return null; const i = infoOf(d.place), [c, t] = demands(d.place), D = DISC[d.d], km = D.km[d.g === 'M' ? 'M' : 'W'] / (D.pos.length + 1), word = (x: number, a: string, b: string, m: string) => (x > 0.5 ? a : x < -0.5 ? b : m);
  const xs = mineNext(g).map(a => [a, suits(g, a, d.place)] as const).sort((p, q) => p[1] - q[1]);
  return <section><h2>The course in {d.place}</h2><div className="course">{i.real && <CourseMap place={d.place} />}<div><Profile place={d.place} km={km} />
    <p className="cs">{i.real ? <><span><b>{Math.round(i.hd)} m</b> height difference</span><span><b>{Math.round(i.tc)} m</b> of climbing in {(i.len / 1000).toFixed(1)} km</span><span><b>{Math.round(i.mc)} m</b> longest climb</span><span><b>{Math.round(i.steep * 100)}%</b> steepest 100 m</span></> : <span>No map of this venue: an invented course with the climbs of an average one.</span>}</p>
    <p>{word(c, 'A course for climbers', 'Easier climbs than usual', 'Climbs like most others')}, {word(t, 'with fast descents and many corners', 'with simple descents', 'with ordinary descents')}. {i.real && <span className="dim">Red is uphill, blue is downhill.</span>}</p>
    {xs.length > 0 && <p className="fit">{xs.map(([a, s]) => <button key={a.id} className="lnk" onClick={() => open(a)}>{name(a)} <b className={s < -0.0008 ? 'up' : s > 0.0008 ? 'ill' : ''}>{s < 0 ? '−' : '+'}{Math.abs(s * km * (D.pos.length + 1) * (a.g === 'M' ? 135.5 : 154.8)).toFixed(1)} s</b></button>)}<span className="dim">What this course gives or takes compared with an average one.</span></p>}</div></div></section>;
}
/** Three or four sentences on how the race was decided. */
const secs = (x: number) => (x < 60 ? `${x.toFixed(1)} s` : fmt(x));
export function story(r: Done, g: Game): string[] {
  const D = DISC[r.def.d], rel = !!D.rel, nm = (x: Done['rows'][0]) => (rel ? TD[x.id].name : name(g.athletes[x.id])), out: string[] = [], w = r.rows[0], e = (x: Done['rows'][0]) => x.d?.e ?? [], miss = (x: Done['rows'][0]) => x.miss.reduce((a, b) => a + b, 0), n = w.split.length - 2;
  if (!w.d) return out; const lead = [...r.rows].sort((a, b) => a.split[n] - b.split[n])[0], after = rel ? 'after the third leg' : 'after the last shooting';
  if (lead !== w) out.push(`${nm(lead)} led ${after} by ${secs(w.split[n] - lead.split[n])}, but ${nm(w)} came past and won by ${secs(r.rows[1].t - w.t)}.`); else out.push(`${nm(w)} ${rel ? 'led into the last leg' : 'left the last shooting in front'} and won by ${secs(r.rows[1].t - w.t)}${miss(w) ? '' : rel ? ' without a penalty loop' : ' with every target down'}.`);
  if (!rel) { const st = w.miss.length - 1, before = [...r.rows].sort((a, b) => (st ? a.split[st - 1] : a.start) + a.d!.l[st] - ((st ? b.split[st - 1] : b.start) + b.d!.l[st])), f = before[0]; if (f !== w && f !== lead && f.miss[st]) out.push(`${nm(f)} came to the last shooting first, missed ${f.miss[st]} and finished ${f.rank}${['th', 'st', 'nd', 'rd'][f.rank % 10 < 4 && Math.floor(f.rank / 10) !== 1 ? f.rank % 10 : 0]}.`); }
  for (const x of r.rows) for (const q of e(x)) { const big = x.rank <= 12 || x.tid === g.me || (!rel && g.athletes[x.id].ski < 0.002); if (!big || out.length > 5) continue; const s = nm(x);
    if (q.k === 'wall') out.push(`${s} hit the wall and lost ${Math.round(q.s)} s on a single lap.`); if (q.k === 'fall') out.push(`${s} fell and lost ${Math.round(q.s)} s.`); if (q.k === 'pole' && q.s > 8) out.push(`${s} broke a pole.`); if (q.k === 'gun') out.push(`${s} had trouble with the rifle, ${Math.round(q.s)} s gone.`); if (q.k === 'cross') out.push(`${s} shot at the wrong targets: five misses.`); if (q.k === 'nerve' && !out.some(t => t.startsWith(s))) out.push(`${s} was ${['', 'first', 'second', 'third'][q.u] ?? 'close behind'} at the last shooting and missed ${x.miss[q.i]}.`); }
  return [...new Set(out)];
}
export const Story = ({ r, g }: { r: Done; g: Game }) => { const s = story(r, g); return s.length ? <ul className="story">{s.map((t, i) => <li key={i}><Rich g={g} text={t} /></li>)}</ul> : null; };
