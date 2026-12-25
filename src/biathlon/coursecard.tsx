// The course of the next race: map, profile, what it asks for, and whom of my team it suits. And the story of a finished race.
import { Athlete } from './model';
import { DISC } from './race';
import { demands, infoOf, realOf } from './courses';
import { courseOf } from './timeline';
import { traits } from './traits';
import { Done, Game, cal, name } from './game';
import { Open, Rich, Seg, TD } from './ui';
import { mineNext } from './tactics';
/** Share of the course time a course gives (minus) or takes from an athlete. */
export const suits = (g: Game, a: Athlete, place: string) => { const [c, d] = demands(place), z = traits(a, g.season); return -0.0028 * (z.cl * c + z.dn * d); };
void Seg;
export function CourseMap({ place, w = 360, h = 230 }: { place: string; w?: number; h?: number }) {
  const R = realOf(place); if (!R) return null; const x0 = Math.min(...R.x), x1 = Math.max(...R.x), z0 = Math.min(...R.z), z1 = Math.max(...R.z), k = Math.min((w - 40) / (x1 - x0), (h - 40) / (z1 - z0)), p = (i: number) => [w / 2 + (R.x[i] - (x0 + x1) / 2) * k, h / 2 + (R.z[i] - (z0 + z1) / 2) * k], n = R.x.length, hm = Math.min(...R.h), hr = Math.max(...R.h) - hm;
  return <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={`Map of the course in ${place}`}>{R.x.map((_, i) => { const a = p(i), b = p((i + 1) % n), up = (R.h[(i + 1) % n] - R.h[i]) / (R.len / n), c = up > 0.05 ? '#ff6b57' : up < -0.05 ? '#59b4ff' : '#e8eef5'; return <line key={i} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={c} strokeWidth={3 + (2 * (R.h[i] - hm)) / hr} strokeLinecap="round" />; })}
    <rect x={p(0)[0] - 45 * k} y={p(0)[1] - 60 * k} width={90 * k} height={55 * k} fill="#f0b429" opacity="0.85" />{(R.spots ?? []).map(([s, u]) => { const q = p(Math.round(u * n) % n), left = q[0] > w * 0.62; return <text key={s} x={q[0] + (left ? -8 : 8)} y={q[1] - 6} textAnchor={left ? 'end' : 'start'} fontSize="12" fill="#ffe3a0" stroke="#0a111b" strokeWidth="3" paintOrder="stroke">{s}</text>; })}</svg>;
}
export function Profile({ place, km = 3.3, w = 640, h = 120 }: { place: string; km?: number; w?: number; h?: number }) {
  const R = realOf(place), c = courseOf(place, km * 1000), N = 160, ys = Array.from({ length: N + 1 }, (_, i) => (R ? R.h[Math.min(R.h.length - 1, Math.floor((i / N) * R.h.length))] : c.h(i / N))), lo = Math.min(...ys), hi = Math.max(...ys), X = (i: number) => (i / N) * w, Y = (y: number) => h - 8 - ((y - lo) / Math.max(20, hi - lo)) * (h - 30);
  return <svg viewBox={`0 0 ${w} ${h}`} className="prof" role="img" aria-label="Height profile of a lap"><path d={`M0 ${h} ${ys.map((y, i) => `L${X(i).toFixed(1)} ${Y(y).toFixed(1)}`).join(' ')} L${w} ${h} Z`} fill="#2f6fb0" opacity="0.55" /><path d={ys.map((y, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(y).toFixed(1)}`).join(' ')} fill="none" stroke="#9fd0ff" strokeWidth="2.5" />{(R?.spots ?? []).map(([s, u]) => <text key={s} x={Math.min(w - 40, Math.max(40, u * w))} y={Math.max(13, Y(ys[Math.round(u * N)]) - 7)} fontSize="12" textAnchor="middle" fill="#ffe3a0">{s}</text>)}</svg>;
}
export function CourseCard({ g, open }: { g: Game; open: Open }) {
  const d = cal(g)[g.next]; if (!d) return null; const i = infoOf(d.place), [c, t] = demands(d.place), D = DISC[d.d], km = D.km[d.g === 'M' ? 'M' : 'W'] / (D.pos.length + 1), word = (x: number, a: string, b: string, m: string) => (x > 0.5 ? a : x < -0.5 ? b : m);
  const xs = mineNext(g).map(a => [a, suits(g, a, d.place)] as const).sort((p, q) => p[1] - q[1]);
  return <section><h2>The course in {d.place}</h2><div className="course">{i.real && <CourseMap place={d.place} />}<div><Profile place={d.place} km={km} />
    <p className="cs">{i.real ? <><span><b>{Math.round(i.hd)} m</b> height difference</span><span><b>{Math.round(i.tc)} m</b> of climbing in {(i.len / 1000).toFixed(1)} km</span><span><b>{Math.round(i.mc)} m</b> longest climb</span><span><b>{Math.round(i.steep * 100)}%</b> steepest 100 m</span></> : <span>No map of this venue: an invented course with the climbs of an average one.</span>}</p>
    <p>{word(c, 'A course for climbers', 'Easier climbs than usual', 'Climbs like most others')}, {word(t, 'with fast descents and many corners', 'with simple descents', 'with ordinary descents')}. {i.real && <span className="dim">Red is uphill, blue is downhill.</span>}</p>
    {xs.length > 0 && <p className="fit">{xs.map(([a, s]) => <button key={a.id} className="lnk" onClick={() => open(a)}>{name(a)} <b className={s < -0.0008 ? 'up' : s > 0.0008 ? 'ill' : ''}>{s < 0 ? '−' : '+'}{Math.abs(s * km * (D.pos.length + 1) * (a.g === 'M' ? 135.5 : 154.8)).toFixed(1)} s</b></button>)}<span className="dim">What this course gives or takes compared with an average one.</span></p>}</div></div></section>;
}
/** Three or four sentences on how the race was decided. */
export function story(r: Done, g: Game): string[] {
  const D = DISC[r.def.d], rel = !!D.rel, nm = (x: Done['rows'][0]) => (rel ? TD[x.id].name : name(g.athletes[x.id])), out: string[] = [], w = r.rows[0], e = (x: Done['rows'][0]) => x.d?.e ?? [], miss = (x: Done['rows'][0]) => x.miss.reduce((a, b) => a + b, 0), n = w.split.length - 2;
  if (!w.d) return out; const lead = [...r.rows].sort((a, b) => a.split[n] - b.split[n])[0], after = rel ? 'after the third leg' : 'after the last shooting';
  if (lead !== w) out.push(`${nm(lead)} led ${after} by ${(w.split[n] - lead.split[n]).toFixed(1)} s, but ${nm(w)} came past and won by ${(r.rows[1].t - w.t).toFixed(1)} s.`); else out.push(`${nm(w)} ${rel ? 'led into the last leg' : 'left the last shooting in front'} and won by ${(r.rows[1].t - w.t).toFixed(1)} s${miss(w) ? '' : rel ? ' without a penalty loop' : ' with every target down'}.`);
  if (!rel) { const st = w.miss.length - 1, before = [...r.rows].sort((a, b) => (st ? a.split[st - 1] : a.start) + a.d!.l[st] - ((st ? b.split[st - 1] : b.start) + b.d!.l[st])), f = before[0]; if (f !== w && f !== lead && f.miss[st]) out.push(`${nm(f)} came to the last shooting first, missed ${f.miss[st]} and finished ${f.rank}${['th', 'st', 'nd', 'rd'][f.rank % 10 < 4 && Math.floor(f.rank / 10) !== 1 ? f.rank % 10 : 0]}.`); }
  for (const x of r.rows) for (const q of e(x)) { const big = x.rank <= 12 || x.tid === g.me || (!rel && g.athletes[x.id].ski < 0.002); if (!big || out.length > 5) continue; const s = nm(x);
    if (q.k === 'wall') out.push(`${s} hit the wall and lost ${Math.round(q.s)} s on a single lap.`); if (q.k === 'fall') out.push(`${s} fell and lost ${Math.round(q.s)} s.`); if (q.k === 'pole' && q.s > 8) out.push(`${s} broke a pole.`); if (q.k === 'gun') out.push(`${s} had trouble with the rifle, ${Math.round(q.s)} s gone.`); if (q.k === 'cross') out.push(`${s} shot at the wrong targets: five misses.`); if (q.k === 'nerve' && !out.some(t => t.startsWith(s))) out.push(`${s} was ${['', 'first', 'second', 'third'][q.u] ?? 'close behind'} at the last shooting and missed ${x.miss[q.i]}.`); }
  return [...new Set(out)];
}
export const Story = ({ r, g }: { r: Done; g: Game }) => { const s = story(r, g); return s.length ? <ul className="story">{s.map((t, i) => <li key={i}><Rich g={g} text={t} /></li>)}</ul> : null; };
