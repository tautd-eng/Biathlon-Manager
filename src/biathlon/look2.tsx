// More pictures: trades as two sides of a table, the trophy cabinet of a team.
import { type ReactNode, useContext, useMemo } from 'react';
import { type Athlete, ageOf, ovr } from './model';
import { type Game, live, name } from './game';
import { Y, assetName, isPick, pct, pickOf } from './econ';
import { Emblem, Face, Flag, Icon } from './art';
import { Nav, type Open, Rt, TD, yr } from './ui';
import { TEAMS } from './teams';

const col = (tid: string) => ({ '--c': TD[tid]?.color ?? '#456', '--c2': TD[tid]?.color2 ?? '#9ab' }) as any;
/** A draft pick as a small ticket with the crest of the team it came from. */
const Tick = ({ s, r, orig, own }: { s: string | number; r: string | number; orig: string; own?: boolean }) => <span className="tk" style={col(orig)}><Emblem tid={orig} size={26} /><span><b>Round {r}</b><small>{s}{own ? '' : ` · ${TD[orig]?.name}`}</small></span></span>;
const Man = ({ a, g, open, end }: { a: Athlete; g: Game; open: Open; end?: ReactNode }) => <span className="mn"><button className="who" onClick={() => open(a)}><Face a={a} age={ageOf(a, Y(g))} size={44} /><span><b>{a.last}</b><small><Flag nat={a.nat} /> {ageOf(a, Y(g))} yrs{end ? ', ' : ''}{end}</small></span></button></span>;
/** One asset by its key: an athlete or a pick. */
export const Asset = ({ k, g, open }: { k: string; g: Game; open: Open }) => { if (isPick(k)) { const p = pickOf(g, k); return p ? <Tick s={p.s} r={p.round} orig={p.orig} own={p.orig === p.owner} /> : null; } const a = g.athletes[k]; return a ? <span className="mnr"><Man a={a} g={g} open={open} end={a.c ? pct(a.c.sal) : ''} /><Rt v={ovr(a)} /></span> : null; };
/** What one side gets, on the colour of that team. */
export const Half = ({ tid, h, children }: { tid: string; h: string; children: ReactNode }) => { const nav = useContext(Nav); return <div className="hf" style={col(tid)}><header><button className="hfb" onClick={() => nav.team(tid)}><Emblem tid={tid} size={36} /><span><strong>{TD[tid]?.name}</strong><small>{h}</small></span></button></header><div className="hf-l">{children}</div></div>; };
/** The trades already made, each as two halves. The log keeps them as a sentence, so this reads it back. */
export function Deals({ g, open, n = 20 }: { g: Game; open: Open; n?: number }) {
  const who = useMemo(() => new Map(Object.values(g.athletes).map(a => [name(a), a])), [Object.keys(g.athletes).length]), tn = (s: string) => TEAMS.find(t => t.name === s)?.tid;
  const read = (s: string) => { const m = /^(.+?) get (.+?)\.?$/.exec(s.trim()), t = m && tn(m[1]); return t ? { t, xs: m![2].split(', ') } : null; };
  return <div className="dls">{g.trades.slice(0, n).map((x, i) => { const [a, b] = x.text.split('; ').map(read); if (!a || !b) return <p key={i}>{x.text}</p>;
    const one = (s: string, own: string, k: number) => { const p = /^(\d{4}) round (\d) pick(?: \((.+)\))?$/.exec(s), z = who.get(s); return p ? <Tick key={k} s={p[1]} r={p[2]} orig={(p[3] && tn(p[3])) || own} own={!p[3]} /> : z ? <Man key={k} a={z} g={g} open={open} /> : <span key={k} className="mn">{s}</span>; };
    return <article key={i} className={'dlr' + (x.mine ? ' mine' : '')}><small className="dly">{yr(x.s)}</small><Half tid={a.t} h="Get">{a.xs.map((s, k) => one(s, b.t, k))}</Half><i className="dlx" aria-hidden="true"><Icon k="trade" s={20} /></i><Half tid={b.t} h="Get">{b.xs.map((s, k) => one(s, a.t, k))}</Half></article>; })}</div>;
}
/** The two sides of a trade being put together. */
export const DealTable = ({ g, open, me, them, mine, theirs, drop, mid }: { g: Game; open: Open; me: string; them: string; mine: string[]; theirs: string[]; drop: (k: string, mine: boolean) => void; mid?: ReactNode }) => { const side = (tid: string, ks: string[], own: boolean) => <Half tid={tid} h={own ? 'You give' : 'They give'}>{ks.map(k => <span key={k} className="dtk"><Asset k={k} g={g} open={open} /><button className="x" onClick={() => drop(k, own)} aria-label={`Take ${assetName(g, k)} out`}>✕</button></span>)}{!ks.length && <p className="dte">{own ? 'Choose from your squad below' : 'Choose from theirs below'}</p>}</Half>;
  return <div className="dtb">{side(me, mine, true)}<i className="dlx" aria-hidden="true"><Icon k="trade" s={26} /></i>{side(them, theirs, false)}{mid && <div className="dtm">{mid}</div>}</div>; };

/** Cups and globes, drawn. */
export type Prize = 'cup' | 'silver' | 'globe' | 'small' | 'medal' | 'med2' | 'med3' | 'vote';
export const Trophy = ({ k: k0, s = 74 }: { k: Prize; s?: number }) => { const k = k0 === 'med2' || k0 === 'med3' ? 'medal' : k0, c = k0 === 'med2' ? ['#ffffff', '#c3cfdb', '#66758a'] : k0 === 'med3' ? ['#ffd9b8', '#c98a55', '#6d4222'] : k === 'vote' ? ['#fff6d8', '#f6c945', '#a8730c'] : k === 'cup' || k === 'medal' ? ['#fff0b8', '#f0b429', '#93600a'] : k === 'silver' ? ['#ffffff', '#c3cfdb', '#66758a'] : ['#ffffff', '#9fdcff', '#3f86b8'], id = 'tr' + k0;
  return <svg width={s} height={s} viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={c[0]} /><stop offset=".45" stopColor={c[1]} /><stop offset="1" stopColor={c[2]} /></linearGradient></defs>
    {k === 'globe' || k === 'small' ? <g transform={k === 'small' ? 'translate(9 14) scale(.72)' : ''}><path d="M24 46h16l5 14H19z" fill="#22303f" /><path d="M24 46h16l1.500 4h-19z" fill="#40566d" /><circle cx="32" cy="26" r="21" fill={`url(#${id})`} /><path d="M11 26h42M32 5c-12 11-12 31 0 42M32 5c12 11 12 31 0 42M15 14c10 6 24 6 34 0M15 38c10-6 24-6 34 0" fill="none" stroke="#fff" strokeOpacity=".6" strokeWidth="1.200" /><ellipse cx="24" cy="16" rx="7" ry="4.500" fill="#fff" opacity=".6" transform="rotate(-32 24 16)" /></g>
      : k === 'vote' ? <path d="m32 6 7.800 16.200 17.800 2.200-13 12.400 3.300 17.800L32 46l-15.900 8.600 3.300-17.800-13-12.400 17.800-2.200z" fill={`url(#${id})`} stroke={c[2]} strokeWidth="1.500" strokeLinejoin="round" />
      : k === 'medal' ? <><path d="M20 4h10l4 18h-8zM44 4H34l-4 18h8z" fill="#2f6fae" /><circle cx="32" cy="40" r="18" fill={`url(#${id})`} stroke={c[2]} strokeWidth="1.500" /><path d="m32 29 3.300 6.900 7.500.9-5.500 5.200 1.400 7.500-6.700-3.700-6.700 3.700 1.400-7.500-5.500-5.200 7.500-.9z" fill="#fff" opacity=".85" /></>
      : <><path d="M16 11H6c0 12 5 17 13 18M48 11h10c0 12-5 17-13 18" fill="none" stroke={c[1]} strokeWidth="3.500" /><path d="M15 6h34v14c0 12-7 19-17 19S15 32 15 20z" fill={`url(#${id})`} /><path d="M21 9v11c0 7 2 11 5 13" stroke="#fff" strokeOpacity=".65" strokeWidth="3" fill="none" strokeLinecap="round" /><path d="M28 38h8l2 10H26z" fill={c[1]} /><path d="M20 48h24v5H20z" fill="#40566d" /><path d="M16 53h32v7H16z" fill="#22303f" /></>}</svg>; };
/** The trophy cabinet of a team: what it won, and what its athletes won in its colours. */
export function Cabinet({ g, tid, open, cups, ti }: { g: Game; tid: string; open: Open; cups: [string, string][]; ti: Record<string, string> }) {
  const t: { k: Prize; l: string; s: number[] }[] = [], own = g.past.filter(p => p.teams[0] === tid).map(p => p.s); if (own.length) t.push({ k: 'cup', l: 'Team title', s: own });
  for (const [k, l] of cups) if (k) { const s = g.past.filter(p => p.cups?.[k] === tid).map(p => p.s); if (s.length) t.push({ k: 'silver', l: `${l} cup`, s }); }
  const men = live(g).filter(a => a.tid === tid).flatMap(a => { const m = new Map<string, number[]>(); for (const c of a.car) if (c.tid === tid) for (const k of c.ti ?? (c.rank === 1 ? ['ALL'] : [])) m.set(k, [...(m.get(k) ?? []), c.s]); return [...m].map(([k, s]) => ({ a, k, s })); }).sort((p, q) => +(q.k === 'ALL') - +(p.k === 'ALL') || q.s.length - p.s.length);
  const last = Math.max(0, ...[...t, ...men].flatMap(z => z.s)); if (!t.length && !men.length) return <div className="cab none"><Trophy k="silver" s={92} /><p>The cabinet is empty so far.</p></div>;
  const yrs = (s: number[]) => [...s].sort((a, b) => a - b).map(yr).join(', ');
  return <><div className="cab">{t.map(z => <figure key={z.l} className={z.k}><Trophy k={z.k} s={z.k === 'cup' ? 96 : 74} />{z.s.length > 1 && <em>{z.s.length}×</em>}<figcaption><b>{z.l}</b><small>{yrs(z.s)}</small></figcaption></figure>)}
    {men.map(z => <figure key={z.a.id + z.k} className={z.k === 'ALL' ? 'globe' : 'small'}><Trophy k={z.k === 'ALL' ? 'globe' : 'UO'.includes(z.k[0]) ? 'medal' : 'small'} s={z.k === 'ALL' ? 96 : 74} />{z.s.length > 1 && <em>{z.s.length}×</em>}<button className="who" onClick={() => open(z.a)}><Face a={z.a} age={ageOf(z.a, Y(g))} size={34} /><b>{z.a.last}</b></button><figcaption><span>{ti[z.k]}</span><small>{yrs(z.s)}</small></figcaption></figure>)}</div>{last > 0 && men.length > 0 && <p className="hint">Titles of athletes who are still in the team.</p>}</>;
}
/** A record: the one who holds it large, on the colours of the team, the next four below. */
export const Record1 = ({ a, tid, g, open, v, s }: { a?: Athlete; tid?: string | null; g: Game; open: Open; v: ReactNode; s: string }) => { const nav = useContext(Nav), t = tid ?? a?.tid ?? ''; return <button className="rc1" style={col(t)} onClick={() => (a ? open(a) : nav.team(t))}>{a ? <Face a={a} age={ageOf(a, Y(g))} size={74} /> : <Emblem tid={t} size={64} />}<span><strong>{a ? a.last : TD[t]?.name}</strong><small>{a && <Flag nat={a.nat} />} {s}</small></span><b>{v}</b></button>; };
