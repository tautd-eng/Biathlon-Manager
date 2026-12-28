// The pictures between the figures: discipline marks, the state of the season at a glance, movers, causes, the payroll as a wall of faces, news as cards.
import { type ReactNode, useState } from 'react';
import { type Athlete, type G, ageOf, ovr, rangeR, shotR, skiR } from './model';
import { DISC, type Disc, fmt } from './race';
import { type Done, type Game, type News, type RaceDef, cal, live, name, squad, teamTable, totals } from './game';
import { FA_CAP, HARD, Y, payroll, pct } from './econ';
import { Emblem, Face, Flag, Icon, Ridge, skyOf } from './art';
import { type Why, causes } from './progress';
import { GS, Nm, type Open, Rich, TD, Team, day, gName, nth, title } from './ui';

/** What a race is made of: the way, and every shooting as five targets, lying or standing. */
export function DiscMark({ d, g }: { d: Disc; g: G | 'X' }) {
  const D = DISC[d], km = g === 'X' ? D.km.W : D.km[g]; return <span className="dm" aria-label={`${km} km, shootings: ${[...D.pos].map(p => (p === 'P' ? 'prone' : 'standing')).join(', ')}`}><b>{D.rel ? '4 × ' : ''}{km}<small> km</small></b>{[...D.pos].map((p, i) => <i key={i} className={p === 'P' ? 'dp' : 'ds'}><svg viewBox="0 0 34 22" width="34" height="22" aria-hidden="true">{p === 'P' ? <path d="M2 17h13l6-4h6M21 13l3 5M27 11h6" fill="none" stroke="currentColor" strokeWidth="2.400" strokeLinecap="round" strokeLinejoin="round" /> : <path d="M11 21l1.500-7.500L10 8l5-1.500M12.500 13.500L16 21M15 6.500h16M15 6.500l4 3" fill="none" stroke="currentColor" strokeWidth="2.400" strokeLinecap="round" strokeLinejoin="round" />}<circle cx={p === 'P' ? 24 : 10.5} cy={p === 'P' ? 8.5 : 3.6} r="2.900" fill="currentColor" /></svg><em>{[0, 1, 2, 3, 4].map(k => <u key={k} />)}</em></i>)}</span>;
}
const major = (l: string) => l === 'WCH' || l === 'OG';
/** The season in four pictures: my team, the two yellow bibs, and where the circus goes next. */
export function Dash({ g, open, go }: { g: Game; open: Open; go: (t: string) => void }) {
  const tt = teamTable(g), at = tt.findIndex(t => t.tid === g.me), me = tt[at], T = TD[g.me], raced = g.done.some(r => r.def.lvl === 'WC'), last = g.done.filter(r => r.def.lvl !== 'IBU' && r.def.lvl !== 'STAR').slice(-8).map(r => { const x = r.rows.find(q => q.tid === g.me); return { r, k: x?.rank ?? 99 }; });
  const evs: RaceDef[] = []; for (const d of cal(g).slice(g.next)) if (d.lvl !== 'IBU' && evs.at(-1)?.ev !== d.ev) evs.push(d); const up = evs.slice(0, 4), max = Math.max(1, tt[0].pts);
  return <div className="dash">
    <button className="dt dteam" style={{ '--c': T.color, '--c2': T.color2 } as any} onClick={() => go('table')}><span className="dwm"><Emblem tid={g.me} size={150} /></span><small>My team</small><strong>{raced ? nth(at + 1) : '–'}</strong><span className="dpts">{me.pts} pts{at > 0 && raced && <> · {tt[0].pts - me.pts} behind {TD[tt[0].tid].name}</>}</span><span className="dprog"><i style={{ width: `${(100 * me.pts) / max}%` }} /></span>{last.length > 0 && <span className="dform" aria-label="Best places in the last races">{last.map(({ r, k }) => <i key={r.def.n} className={k <= 3 ? 'g' : k <= 10 ? 'b' : k <= 40 ? 'c' : 'n'} title={`${title(r.def)}, ${r.def.place}: ${k < 99 ? nth(k) : 'nobody'}`}>{k < 99 ? k : '–'}</i>)}</span>}</button>
    {GS.map(x => { const q = raced ? totals(g, 'WC', x) : [], a = q[0] ? g.athletes[q[0].id] : live(g).filter(z => z.g === x && z.tid).sort((m, n) => ovr(n) - ovr(m))[0]; if (!a) return null; const t = a.tid ? TD[a.tid] : null; return <button key={x} className="dt dlead" style={{ '--c': t?.color ?? '#456', '--c2': t?.color2 ?? '#9ab' } as any} onClick={() => open(a)}><Face a={a} age={ageOf(a, Y(g))} size={92} /><span className="dld"><small>{raced ? `${gName(x)}, overall` : `${gName(x)}, favourite`}</small><strong>{a.last}</strong><span className="dpts"><Flag nat={a.nat} /> {t?.name}</span>{q[0] ? <span className="dgap"><b>{q[0].pts}</b>{q[1] && <> +{q[0].pts - q[1].pts} on {g.athletes[q[1].id].last}</>}</span> : <span className="dgap"><b>{ovr(a)}</b> overall</span>}</span>{raced && <span className="dbib" aria-hidden="true">1</span>}</button>; })}
    <button className="dt dnext" onClick={() => go('cal')}><small>Next stops</small><ol>{up.map(d => <li key={d.ev} className={major(d.lvl) ? 'big' : ''}><i>{day(d.date)}</i><Flag nat={d.nat} /><b>{d.place}</b>{major(d.lvl) && <em>★</em>}</li>)}{!up.length && <li><b>The winter is over</b></li>}</ol></button></div>;
}
/** The four skills as small columns. */
export const Bars = ({ a }: { a: Athlete }) => <span className="bars4">{([['Ski', skiR(a)], ['Prone', shotR(a.prone)], ['Stand', shotR(a.stand)], ['Range', rangeR(a)]] as [string, number][]).map(([l, v]) => <span key={l} title={`${l} ${v}`}><i className={v >= 90 ? 'g' : v >= 80 ? 'b' : v >= 70 ? 'c' : 'd'}><u style={{ height: `${Math.max(6, ((v - 40) / 59) * 100)}%` }} /></i><b>{v}</b><small>{l}</small></span>)}</span>;

const KIND: [RegExp, string, string][] = [[/^Season|^Races/, '#4fb3e8', 'Season'], [/^Breakthrough/, '#f0b429', 'Breakthrough'], [/^Growing|^Race exp/, '#5fd39a', 'Growing up'], [/^Age|^Best/, '#ff9a5c', 'Age'], [/^Trained/, '#2fc7b5', 'Training'], [/^Luck|^The body/, '#c9d3de', 'Luck'], [/field$/, '#a98bff', 'The others'], [/./, '#7f8fa3', 'Earlier seasons']];
const kind = (l: string) => KIND.find(k => k[0].test(l))!;
/** Why somebody has changed, as a bar: what helped to the right of the middle, what cost to the left. */
export function CauseBar({ w, max = 6 }: { w: Why; max?: number }) {
  const xs = causes(w).filter(c => Math.abs(c[1]) >= 0.15), side = (s: number) => xs.filter(c => Math.sign(c[1]) === s), W = (v: number) => `${Math.min(100, (Math.abs(v) / max) * 100)}%`;
  const Half = ({ s }: { s: number }) => <span className={s < 0 ? 'cbn' : 'cbp'}>{side(s).map(([l, v]) => <i key={l} style={{ width: W(v), background: kind(l)[1] }} title={`${l} ${v > 0 ? '+' : '−'}${Math.abs(v).toFixed(1)}`} />)}</span>;
  return <span className="cbar" role="img" aria-label={xs.map(([l, v]) => `${l} ${v > 0 ? 'plus' : 'minus'} ${Math.abs(v).toFixed(1)}`).join(', ') || 'no change'}><Half s={-1} /><Half s={1} /></span>;
}
export const CauseKey = () => <p className="ckey">{KIND.map(([, c, l]) => <span key={l}><i style={{ background: c }} />{l}</span>)}</p>;
/** Those who changed the most, as cards. */
export const Movers = ({ xs, g, open, step }: { xs: Athlete[]; g: Game; open: Open; step: (a: Athlete) => number }) => <div className="mvrs">{xs.map(a => { const t = a.tid ? TD[a.tid] : null, d = step(a); return <button key={a.id} className={'mv1 ' + (d > 0 ? 'u' : 'd')} style={{ '--c': t?.color ?? '#4a5a6c' } as any} onClick={() => open(a)}><Face a={a} age={ageOf(a, Y(g))} size={62} /><span><b>{a.last}</b><small><Flag nat={a.nat} /> {a.dw!.age} yrs{t && <Emblem tid={a.tid!} size={18} />}</small></span><strong>{d > 0 ? '+' : '−'}{Math.abs(d)}<small>{ovr(a) - d} → {ovr(a)}</small></strong></button>; })}</div>;

/** The payroll as a wall: everybody as wide as the salary, up to the hard cap. */
export function PayWall({ g, tid, open }: { g: Game; tid: string; open: Open }) {
  const xs = squad(g, tid).filter(a => a.c).sort((p, q) => q.c!.sal - p.c!.sal), p = payroll(g, tid), full = Math.max(HARD, p), rest = p - xs.reduce((s, a) => s + a.c!.sal, 0), t = TD[tid], W = (v: number) => `${(100 * v) / full}%`;
  return <div className="pwall" style={{ '--c': t.color, '--c2': t.color2 } as any}><div className="pw">{xs.map(a => <button key={a.id} style={{ width: W(a.c!.sal) }} onClick={() => open(a)} title={`${name(a)}: ${pct(a.c!.sal)}`} aria-label={`${name(a)} ${pct(a.c!.sal)}`}>{a.c!.sal >= 0.04 && <Face a={a} age={ageOf(a, Y(g))} size={a.c!.sal >= 0.09 ? 46 : 34} />}{a.c!.sal >= 0.1 && <span>{a.c!.sal >= 0.19 && <b>{a.last}</b>}<small>{pct(a.c!.sal)}</small></span>}</button>)}{rest > 0.004 && <i className="pdead" style={{ width: W(rest) }} title={`Released athletes: ${pct(rest)}`} />}</div>
    <div className="pmk"><s style={{ left: W(1) }}><small>cap</small></s><s style={{ left: W(FA_CAP) }}><small>free agents</small></s><s style={{ left: W(HARD) }} className="end"><small>hard cap</small></s></div><p><strong>{pct(p)}</strong> of the cap used <span>{pct(Math.max(0, FA_CAP - p))} for free agents</span> <span>{pct(Math.max(0, HARD - p))} to the hard cap</span></p></div>;
}

const NC: Record<News['k'], string> = { trade: '#f0b429', health: '#ff8f85', win: '#5fd39a', sign: '#4fb3e8', retire: '#b9a3ff', draft: '#2fc7b5', award: '#ffd35c', grow: '#8fd14f' }, NI: Record<News['k'], string> = { trade: 'trade', health: 'heal', win: 'race', sign: 'fa', retire: 'hist', draft: 'draft', award: 'feats', grow: 'train' };
/** News as a front page: the story of the day large, the others around it. */
export function Front({ g, xs, open, label }: { g: Game; xs: News[]; open: Open; label: Record<News['k'], string> }) {
  const lead = xs.find(n => n.big && n.id && g.athletes[n.id]) ?? xs.find(n => n.id && g.athletes[n.id]); if (!xs.length) return null; const rest = xs.filter(n => n !== lead);
  const Who = ({ n, s }: { n: News; s: number }) => { const a = n.id ? g.athletes[n.id] : undefined; return a ? <button className="who" onClick={() => open(a)} aria-label={name(a)}><Face a={a} age={ageOf(a, g.season)} size={s} /></button> : n.tid && TD[n.tid] ? <Team tid={n.tid} short size={s * 0.86} /> : <span className="ni"><Icon k={NI[n.k]} s={s * 0.6} /></span>; };
  const tone = (n: News) => { const t = n.tid ? TD[n.tid] : n.id ? TD[g.athletes[n.id]?.tid ?? ''] : null; return { '--c': t?.color ?? '#33475c', '--c2': t?.color2 ?? '#9fb0c0', '--k': NC[n.k] } as any; };
  return <div className="front">{lead && <article className="lead1" style={tone(lead)}><Ridge c1={lead.tid ? TD[lead.tid]?.color ?? '#33475c' : '#33475c'} c2="#f0b429" k={lead.k === 'win' ? 'table' : 'news'} /><Who n={lead} s={150} /><div><span className="nk2"><Icon k={NI[lead.k]} s={16} />{label[lead.k]} · {day(lead.d)}</span><h2><Rich g={g} text={lead.t} /></h2></div></article>}{rest.map(n => <article key={n.n} className="nc" style={tone(n)}><Who n={n} s={54} /><div><span className="nk2"><Icon k={NI[n.k]} s={14} />{label[n.k]} · {day(n.d)}</span><p><Rich g={g} text={n.t} /></p></div></article>)}</div>;
}
/** The three best teams or athletes on their blocks. */
export function Steps3({ xs }: { xs: { k: string; c: string; c2: string; pic: ReactNode; name: ReactNode; v: ReactNode; s?: ReactNode }[] }) { return xs.length < 3 ? null : <div className="pods">{[1, 0, 2].map(j => { const x = xs[j]; return <div key={x.k} className={'pod p' + (j + 1)} style={{ '--c': x.c, '--c2': x.c2 } as any}>{x.pic}{x.name}<b>{x.v}</b>{x.s && <small>{x.s}</small>}<i>{j + 1}</i></div>; })}</div>; }
/** Every season as a banner: the team, and the two who won the big globes. */
export function Champions({ g, open, yr }: { g: Game; open: Open; yr: (s: number) => string }) {
  return <div className="chb">{[...g.past].reverse().map(p => { const t = TD[p.teams[0]], A = [p.women[0], p.men[0]].map(id => g.athletes[id]); return <article key={p.s} style={{ '--c': t.color, '--c2': t.color2 } as any}><Ridge c1={t.color} c2={t.color2} k="hist" sky={skyOf(p.big.name)} /><header><small>{yr(p.s)}</small><Emblem tid={p.teams[0]} size={86} /><Team tid={p.teams[0]} /></header><div className="chg">{A.map((a, i) => a && <button key={i} className="who" onClick={() => open(a)}><Face a={a} age={ageOf(a, p.s)} size={62} /><span><b>{a.last}</b><small>{i ? 'Men' : 'Women'}</small></span></button>)}</div><p>{p.big.name}</p></article>; })}</div>;
}
/** The balls still in the drum: the bigger the bar, the better the chance. */
export const Odds = ({ xs, me }: { xs: { t: string; o: string; p: number }[]; me: string }) => <div className="odd">{xs.map(({ t, o, p }) => <div key={t} className={t === me || o === me ? 'me' : ''}><Emblem tid={t} size={30} /><span><Team tid={t} />{o !== t && <small> to {TD[o].name}</small>}</span><i><u style={{ width: `${p * 6}%`, background: TD[t].color }} /></i><b>{p}%</b></div>)}</div>;
/** The stage of the venue: who starts for us. */
export const Squad4 = ({ xs, g, open }: { xs: Athlete[]; g: Game; open: Open }) => <div className={'sq4' + (xs.length > 4 ? ' many' : '')}>{xs.map(a => <button key={a.id} onClick={() => open(a)} aria-label={name(a)}><Face a={a} age={ageOf(a, g.season)} size={78} /><b>{a.last}</b></button>)}</div>;
/** One result line with a face, for the race just run. */
export const Medal3 = ({ r, g, open }: { r: Done; g: Game; open: Open }) => <>{r.rows.slice(0, 3).map(x => { const a = g.athletes[x.id], t = TD[x.tid ?? x.id]; return <div key={x.id} className={'m3 r' + x.rank} style={{ '--c': t?.color ?? '#456', '--c2': t?.color2 ?? '#9ab' } as any}><i>{x.rank}</i>{a ? <button className="who" onClick={() => open(a)} aria-label={name(a)}><Face a={a} age={ageOf(a, g.season)} size={70} /></button> : <Emblem tid={x.id} size={64} />}<span><b>{a ? <Nm a={a} /> : t.name}</b><small>{a ? <><Flag nat={a.nat} /> {t?.name}</> : [...new Set((x as any).legs as string[] ?? [])].map(id => g.athletes[id]?.last).filter(Boolean).join(', ')}</small></span><strong>{x.rank === 1 ? fmt(x.t) : `+${fmt(x.t - r.rows[0].t)}`}</strong></div>; })}</>;
