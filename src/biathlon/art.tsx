// Pictures drawn in code: portraits, team emblems (original badges with initials, no real marks), flags, icons.
import { memo } from 'react';
import type { Athlete } from './model';
import { TEAMS } from './teams';
const TD = Object.fromEntries(TEAMS.map(t => [t.tid, t]));
const h01 = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };
const rgb = (x: string) => { const n = parseInt(x.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const hex = (c: number[]) => '#' + c.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
export const shade = (x: string, f: number) => hex(rgb(x).map(v => v * f));
export const mix = (a: string, b: string, t: number) => { const p = rgb(a), q = rgb(b); return hex(p.map((v, i) => v + (q[i] - v) * t)); };
export const lum = (x: string) => { const [r, g, b] = rgb(x); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; };
const pick = <T,>(xs: T[], r: number) => xs[Math.min(xs.length - 1, Math.floor(r * xs.length))];
const EAST = new Set(['JPN', 'CHN', 'KOR']);

/** The same face every time; a "Jr." looks like every other junior of that champion. */
export const Face = memo(function Face({ a, age, size = 32 }: { a: Athlete; age: number; size?: number }) {
  const key = a.leg != null ? 'leg' + a.leg : a.first + a.last, h = (k: string) => h01(key + k), W = a.g === 'W', t = a.tid ? TD[a.tid] : null;
  const c1 = t?.color ?? '#5d6b7a', c2 = t?.color2 ?? '#c9d2db';
  const skin = EAST.has(a.nat) ? pick(['#efcfa8', '#e8c196', '#ddb286'], h('s')) : pick(['#f6dac0', '#f3d2b3', '#eec6a2', '#e8b98f', '#dba67c'], h('s') * h('s') + 0.1), sd = shade(skin, 0.84);
  const old = age >= 36 && h('gr') < 0.5, hair = old ? '#a3a39f' : EAST.has(a.nat) ? '#17130f' : pick(['#d9b26a', '#c79a52', '#9a6b3a', '#6a452a', '#4a2f1d', '#2c1d14', '#a4512a', '#e5c98a'], h('hc'));
  const w = (W ? 23.5 : 25.5) + 3 * h('w'), H = (W ? 31 : 32) + 3 * h('h'), top = 15, bot = top + H, cx = 32, ey = top + H * 0.52, ex = 4.8 + 1.2 * h('e'), jaw = w * (W ? 0.46 + 0.12 * h('j') : 0.58 + 0.2 * h('j'));
  const eye = pick(['#3b6ea5', '#4d7c5a', '#5a3d25', '#3d2b1c', '#6b8fb3'], EAST.has(a.nat) ? 0.7 : h('ec')), head = `M${cx - w / 2} ${top + H * 0.4} C${cx - w / 2} ${top - 2}, ${cx + w / 2} ${top - 2}, ${cx + w / 2} ${top + H * 0.4} C${cx + w / 2} ${top + H * 0.76}, ${cx + jaw / 2} ${bot}, ${cx} ${bot} C${cx - jaw / 2} ${bot}, ${cx - w / 2} ${top + H * 0.76}, ${cx - w / 2} ${top + H * 0.4} Z`;
  const wear = h('hat') < 0.42 ? 'hat' : h('hat') < 0.88 ? 'band' : 'none', style = W ? pick(['pony', 'braid', 'long', 'bun', 'pony'], h('hs')) : pick(['short', 'quiff', 'parted', 'buzz', 'curly', 'short'], h('hs')), beard = W || age < 21 ? 'none' : pick(['none', 'none', 'stubble', 'beard', 'stubble', 'mustache'], h('b'));
  const by = ey - 5 - h('br'), my = top + H * 0.8, mw = 4 + 2 * h('m'), hatTop = top + H * 0.27, id = 'f' + Math.round(h('id') * 1e8);
  const cap = `M${cx - w / 2 - 1} ${top + H * 0.36} C${cx - w / 2 - 2} ${top - 8}, ${cx + w / 2 + 2} ${top - 8}, ${cx + w / 2 + 1} ${top + H * 0.36} C${cx + w * 0.3} ${top + H * 0.16}, ${cx - w * 0.3} ${top + H * 0.16}, ${cx - w / 2 - 1} ${top + H * 0.36} Z`;
  return <svg className="face" width={size} height={size} viewBox="0 0 64 64" aria-hidden="true"><defs><clipPath id={id}><circle cx="32" cy="32" r="32" /></clipPath><linearGradient id={id + 'g'} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={mix(c1, '#dfe9f2', 0.55)} /><stop offset="1" stopColor={mix(c1, '#0c1420', 0.35)} /></linearGradient></defs><g clipPath={`url(#${id})`}>
    <rect width="64" height="64" fill={`url(#${id}g)`} />
    {W && style !== 'bun' && <path d={style === 'long' ? `M${cx - w / 2 - 3} ${top + 6} C${cx - w / 2 - 6} ${bot - 4}, ${cx - w / 2 - 3} ${bot + 6}, ${cx - 8} ${bot + 6} H${cx + 8} C${cx + w / 2 + 3} ${bot + 6}, ${cx + w / 2 + 6} ${bot - 4}, ${cx + w / 2 + 3} ${top + 6} Z` : `M${cx + w / 2 - 4} ${top + 8} C${cx + w / 2 + 10} ${top + 14}, ${cx + w / 2 + 8} ${bot}, ${cx + w / 2 + 3} ${bot + 10} C${cx + w / 2 - 3} ${bot}, ${cx + w / 2} ${top + 22}, ${cx + w / 2 - 6} ${top + 14} Z`} fill={shade(hair, 0.85)} />}
    {W && style === 'braid' && [0, 1, 2, 3].map(i => <path key={i} d={`M${cx + w / 2 + 2} ${top + 20 + i * 6} l5 3`} stroke={shade(hair, 0.6)} strokeWidth="1" />)}
    {W && style === 'bun' && wear !== 'hat' && <circle cx={cx} cy={top - 5} r="6" fill={shade(hair, 0.9)} />}
    <path d={`M1 66 C3 54, 18 ${bot + 4}, 32 ${bot + 4} C46 ${bot + 4}, 61 54, 63 66 Z`} fill={c1} /><path d={`M8 66 C11 58, 16 55, 20 ${bot + 6} L24 ${bot + 5} C20 56, 16 60, 14 66 Z M56 66 C53 58, 48 55, 44 ${bot + 6} L40 ${bot + 5} C44 56, 48 60, 50 66 Z`} fill={c2} />
    <path d={`M${cx - 7} ${bot - 4} H${cx + 7} V${bot + 4} Q${cx} ${bot + 8} ${cx - 7} ${bot + 4} Z`} fill={sd} /><path d={`M${cx - 9} ${bot + 3} Q${cx} ${bot + 10} ${cx + 9} ${bot + 3} L${cx + 8} ${bot + 7} Q${cx} ${bot + 13} ${cx - 8} ${bot + 7} Z`} fill={shade(c1, 0.7)} />
    <ellipse cx={cx - w / 2} cy={ey + 1} rx="2.6" ry="3.8" fill={sd} /><ellipse cx={cx + w / 2} cy={ey + 1} rx="2.6" ry="3.8" fill={sd} /><path d={head} fill={skin} />
    <ellipse cx={cx - ex - 2.5} cy={ey + 6.5} rx="3.2" ry="2" fill="#e2776a" opacity={W ? 0.28 : 0.2} /><ellipse cx={cx + ex + 2.5} cy={ey + 6.5} rx="3.2" ry="2" fill="#e2776a" opacity={W ? 0.28 : 0.2} />
    {beard === 'beard' && <path d={`M${cx - w / 2 + 0.4} ${top + H * 0.56} C${cx - w / 2 + 1} ${top + H * 0.86}, ${cx - jaw / 2} ${bot + 2}, ${cx} ${bot + 2} C${cx + jaw / 2} ${bot + 2}, ${cx + w / 2 - 1} ${top + H * 0.86}, ${cx + w / 2 - 0.4} ${top + H * 0.56} C${cx + w * 0.32} ${my - 5}, ${cx + 5} ${my - 4}, ${cx} ${my - 4} C${cx - 5} ${my - 4}, ${cx - w * 0.32} ${my - 5}, ${cx - w / 2 + 0.4} ${top + H * 0.56} Z`} fill={shade(hair, 0.85)} />}
    {beard === 'stubble' && <path d={`M${cx - w / 2 + 1.5} ${top + H * 0.62} C${cx - w / 2 + 2} ${top + H * 0.88}, ${cx - jaw / 2} ${bot}, ${cx} ${bot} C${cx + jaw / 2} ${bot}, ${cx + w / 2 - 2} ${top + H * 0.88}, ${cx + w / 2 - 1.5} ${top + H * 0.62} C${cx + 6} ${my - 4}, ${cx - 6} ${my - 4}, ${cx - w / 2 + 1.5} ${top + H * 0.62} Z`} fill={shade(hair, 0.7)} opacity="0.22" />}
    {beard === 'mustache' && <path d={`M${cx - mw - 1} ${my - 1} Q${cx} ${my - 5.5} ${cx + mw + 1} ${my - 1} Q${cx} ${my - 2.4} ${cx - mw - 1} ${my - 1} Z`} fill={shade(hair, 0.8)} />}
    {wear !== 'hat' && <><path d={cap} fill={hair} opacity={style === 'buzz' ? 0.65 : 1} />{style === 'quiff' && <path d={`M${cx - 9} ${top - 1} C${cx - 5} ${top - 11}, ${cx + 11} ${top - 9}, ${cx + 10} ${top} Z`} fill={hair} />}{style === 'curly' && [-9, -4, 1, 6, 10].map(d => <circle key={d} cx={cx + d} cy={top - 2 + Math.abs(d) * 0.2} r="3.6" fill={hair} />)}{style === 'parted' && <path d={`M${cx - 4} ${top - 4} L${cx - 1} ${top + 4}`} stroke={shade(hair, 0.65)} strokeWidth="1" />}</>}
    {wear === 'band' && <><path d={`M${cx - w / 2 - 1} ${hatTop - 1} Q${cx} ${hatTop - 6} ${cx + w / 2 + 1} ${hatTop - 1} V${hatTop + 6} Q${cx} ${hatTop + 1} ${cx - w / 2 - 1} ${hatTop + 6} Z`} fill={c1} /><path d={`M${cx - w / 2 - 1} ${hatTop + 2} Q${cx} ${hatTop - 3} ${cx + w / 2 + 1} ${hatTop + 2}`} stroke={c2} strokeWidth="1.6" fill="none" /></>}
    {wear === 'hat' && <><path d={`M${cx - w / 2 - 2} ${hatTop + 3} C${cx - w / 2 - 3} ${top - 13}, ${cx + w / 2 + 3} ${top - 13}, ${cx + w / 2 + 2} ${hatTop + 3} Z`} fill={c1} /><path d={`M${cx - w / 2 - 1} ${top - 1} Q${cx} ${top - 7} ${cx + w / 2 + 1} ${top - 1}`} stroke={c2} strokeWidth="2" fill="none" /><rect x={cx - w / 2 - 2.5} y={hatTop - 1} width={w + 5} height="6" rx="2.5" fill={shade(c1, 0.75)} /></>}
    <g stroke={old ? '#80807c' : shade(hair, 0.7)} strokeWidth={W ? 1.2 : 1.7} strokeLinecap="round" fill="none"><path d={`M${cx - ex - 3.2} ${by + 1} Q${cx - ex} ${by - 1} ${cx - ex + 2.6} ${by + 0.4}`} /><path d={`M${cx + ex - 2.6} ${by + 0.4} Q${cx + ex} ${by - 1} ${cx + ex + 3.2} ${by + 1}`} /></g>
    {[-1, 1].map(s => <g key={s}><ellipse cx={cx + s * ex} cy={ey} rx="2.6" ry="1.8" fill="#fff" /><circle cx={cx + s * ex} cy={ey} r="1.45" fill={eye} /><circle cx={cx + s * ex} cy={ey} r="0.7" fill="#111" /><path d={`M${cx + s * ex - 2.8} ${ey - 0.8} Q${cx + s * ex} ${ey - 2.8} ${cx + s * ex + 2.8} ${ey - 0.8}`} stroke={W ? '#2a1c14' : shade(skin, 0.55)} strokeWidth={W ? 1.1 : 0.8} fill="none" /></g>)}
    <path d={`M${cx - 0.4} ${ey + 2} Q${cx - 2.8 - h('n')} ${ey + 8} ${cx - 1.4} ${ey + 8.4} Q${cx} ${ey + 9.2} ${cx + 1.6} ${ey + 8.4}`} stroke={shade(skin, 0.7)} strokeWidth="1.1" fill="none" strokeLinecap="round" />
    <path d={`M${cx - mw} ${my} Q${cx} ${my + 2.6 + h('sm') * 1.6} ${cx + mw} ${my}`} stroke={W ? '#b4564f' : shade(skin, 0.55)} strokeWidth={W ? 1.8 : 1.4} fill="none" strokeLinecap="round" />
  </g></svg>;
});

const FONT = { fontFamily: "'Barlow Condensed','Arial Narrow',sans-serif", fontWeight: 700 } as const;
/** Six badge shapes from the sport: target, summit, ski tracks, shield, bib, snow crystal. */
export const Emblem = memo(function Emblem({ tid, size = 22 }: { tid: string; size?: number }) {
  const t = TD[tid]; if (!t) return null; const i = TEAMS.indexOf(t), a = t.color, b = t.color2, ink = t.ink, d = shade(a, 0.6), m = t.name.split(' ').length > 1 ? t.name.split(' ').map(w => w[0]).join('') : t.name.slice(0, 2).toUpperCase();
  const T = (y: number, s: number, f = ink, x = 50) => <text x={x} y={y} textAnchor="middle" fontSize={s} fill={f} {...FONT}>{m}</text>;
  const shapes = [
    <><circle cx="50" cy="50" r="47" fill={b} /><circle cx="50" cy="50" r="41" fill={a} /><circle cx="50" cy="50" r="31" fill="none" stroke={b} strokeWidth="3" />{[0, 90, 180, 270].map(r => <rect key={r} x="48" y="3" width="4" height="15" fill={a} transform={`rotate(${r} 50 50)`} />)}{T(65, 42)}</>,
    <><path d="M50 3 L97 88 Q98 95 91 95 H9 Q2 95 3 88 Z" fill={a} stroke={b} strokeWidth="4" strokeLinejoin="round" /><path d="M50 7 L66 36 L58 32 L50 41 L42 32 L34 36 Z" fill={b} />{T(84, 40)}</>,
    <><rect x="4" y="4" width="92" height="92" rx="22" fill={a} /><path d="M-4 84 L70 -4 H84 L10 100 Z M16 104 L104 8 V24 L34 104 Z" fill={b} opacity=".32" /><rect x="4" y="4" width="92" height="92" rx="22" fill="none" stroke={b} strokeWidth="4" />{T(67, 50)}</>,
    <><path d="M50 3 L93 15 V48 C93 73 74 89 50 97 C26 89 7 73 7 48 V15 Z" fill={a} stroke={b} strokeWidth="4" /><path d="M9 34 H91 V22 L50 10 L9 22 Z" fill={d} /><path d="M9 34 H91" stroke={b} strokeWidth="3" />{T(76, 40)}</>,
    <><path d="M20 6 H36 Q50 20 64 6 H80 L94 22 V94 H6 V22 Z" fill={a} stroke={b} strokeWidth="4" strokeLinejoin="round" /><rect x="8" y="78" width="84" height="8" fill={b} />{T(70, 44)}</>,
    <><path d="M50 2 L92 26 V74 L50 98 L8 74 V26 Z" fill={a} stroke={b} strokeWidth="4" />{[0, 60, 120].map(r => <path key={r} d="M50 10 V90 M42 17 L50 25 L58 17 M42 83 L50 75 L58 83" stroke={b} strokeWidth="3" fill="none" opacity=".4" transform={`rotate(${r} 50 50)`} />)}<circle cx="50" cy="50" r="25" fill={d} />{T(63, 36, lum(d) > 0.6 ? '#111' : '#fff')}</>,
  ];
  return <svg className="emb" width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">{shapes[(i * 5 + Math.floor(i / 6)) % 6]}</svg>;
});

/** h / v = stripes, x = Nordic cross (field, border, cross), o = disc, + = centred cross */
const F: Record<string, [string, ...string[]]> = {
  NOR: ['x', '#ba0c2f', '#fff', '#00205b'], SWE: ['x', '#006aa7', '#fecc00', '#fecc00'], FIN: ['x', '#fff', '#003580', '#003580'], DEN: ['x', '#c8102e', '#fff', '#fff'], FRA: ['v', '#0055a4', '#fff', '#ef4135'], ITA: ['v', '#008c45', '#f4f5f0', '#cd212a'], BEL: ['v', '#111', '#fae042', '#ed2939'], ROU: ['v', '#002b7f', '#fcd116', '#ce1126'], CAN: ['v', '#d80621', '#fff', '#fff', '#d80621'],
  CZE: ['h', '#fff', '#d7141a'], GER: ['h', '#111', '#dd0000', '#ffce00'], AUT: ['h', '#ed2939', '#fff', '#ed2939'], EST: ['h', '#0072ce', '#111', '#fff'], LAT: ['h', '#9e3039', '#9e3039', '#fff', '#9e3039', '#9e3039'], LTU: ['h', '#fdb913', '#006a44', '#c1272d'], UKR: ['h', '#0057b7', '#ffd700'], POL: ['h', '#fff', '#dc143c'], BUL: ['h', '#fff', '#00966e', '#d62612'], RUS: ['h', '#fff', '#0039a6', '#d52b1e'], SLO: ['h', '#fff', '#005da4', '#ed1c24'], SVK: ['h', '#fff', '#0b4ea2', '#ee1c25'], CRO: ['h', '#ff0000', '#fff', '#171796'], SRB: ['h', '#c6363c', '#0c4076', '#fff'], MDA: ['v', '#0046ae', '#ffd200', '#cc092f'], BLR: ['h', '#ce1720', '#ce1720', '#007c30'], ESP: ['h', '#aa151b', '#f1bf00', '#f1bf00', '#aa151b'], GRE: ['h', '#0d5eaf', '#fff', '#0d5eaf', '#fff', '#0d5eaf'],
  JPN: ['o', '#fff', '#bc002d'], KOR: ['o', '#fff', '#cd2e3a'], KAZ: ['o', '#00afca', '#fec50c'], BRT: ['o', '#009739', '#fedd00'], BRA: ['o', '#009739', '#fedd00'], CHN: ['o', '#ee1c25', '#ffde00'], GRL: ['o', '#fff', '#d00c33'], SUI: ['+', '#da291c', '#fff'], GBR: ['+', '#012169', '#fff', '#c8102e'], AUS: ['o', '#012169', '#fff'], NZL: ['o', '#00247d', '#cc142b'], USA: ['h', '#b22234', '#fff', '#b22234', '#fff', '#b22234'],
};
export const Flag = memo(function Flag({ nat }: { nat: string }) {
  const f = F[nat]; if (!f) return <small>{nat}</small>; const [k, ...c] = f;
  return <svg className="flag" width="18" height="12" viewBox="0 0 18 12" role="img" aria-label={nat}><title>{nat}</title>{k === 'h' && c.map((x, i) => <rect key={i} y={(12 / c.length) * i} width="18" height={12 / c.length + 0.1} fill={x} />)}{k === 'v' && c.map((x, i) => <rect key={i} x={(18 / c.length) * i} width={18 / c.length + 0.1} height="12" fill={x} />)}
    {k === 'x' && <><rect width="18" height="12" fill={c[0]} /><path d="M6.5 0 V12 M0 6 H18" stroke={c[1]} strokeWidth="3.4" /><path d="M6.5 0 V12 M0 6 H18" stroke={c[2]} strokeWidth="1.8" /></>}{k === 'o' && <><rect width="18" height="12" fill={c[0]} /><circle cx="9" cy="6" r="3.2" fill={c[1]} /></>}
    {k === '+' && <><rect width="18" height="12" fill={c[0]} /><path d={c[2] ? 'M9 0 V12 M0 6 H18 M0 0 L18 12 M18 0 L0 12' : 'M9 2 V10 M5 6 H13'} stroke={c[1]} strokeWidth="2.6" />{c[2] && <path d="M9 0 V12 M0 6 H18" stroke={c[2]} strokeWidth="1.5" />}</>}{nat === 'CZE' && <path d="M0 0 L9 6 L0 12 Z" fill="#11457e" />}{nat === 'USA' && <rect width="8" height="7" fill="#3c3b6e" />}</svg>;
});
const I: Record<string, string> = {
  home: 'M3 11 L12 4 L21 11 M6 9 V20 H18 V9', race: 'M12 3 a9 9 0 1 0 .01 0 M12 8 a4 4 0 1 0 .01 0 M12 1 V5 M12 19 V23 M1 12 H5 M19 12 H23', teams: 'M12 3 L20 6 V12 C20 17 16 20 12 21 C8 20 4 17 4 12 V6 Z', table: 'M5 20 V11 M12 20 V4 M19 20 V14', stats: 'M12 13 a8 8 0 1 0 .01 0 M12 9 V13 L15 15 M9.5 2 H14.5 M12 2 V5 M19 6 L20.5 7.5', trade: 'M4 8 H19 M15 4 L19 8 L15 12 M20 16 H5 M9 12 L5 16 L9 20', money: 'M12 3 V21 M16 7 C15 5 9 5 8 8 C8 12 16 11 16 15 C15 19 9 19 8 16', fa: 'M10 12 a4 4 0 1 0 0 -8 a4 4 0 1 0 0 8 M3 21 C3 16 6 14.5 10 14.5 C12 14.5 13.5 15 14.5 16 M18 14 V21 M14.5 17.5 H21.5', ibu: 'M3 20 L10 8 L14 14 L16 11 L21 20 Z', draft: 'M5 4 H19 V20 H5 Z M9 9 H15 M9 13 H15', cal: 'M4 6 H20 V20 H4 Z M4 10 H20 M8 3 V7 M16 3 V7', hist: 'M7 4 H17 V10 C17 14 14 15 12 15 C10 15 7 14 7 10 Z M12 15 V20 M8 20 H16 M7 6 H4 C4 10 6 11 7 11 M17 6 H20 C20 10 18 11 17 11', train: 'M3 18 L9 11 L13 15 L21 6 M15 6 H21 V12', news: 'M6 17 V11 C6 7 9 5 12 5 C15 5 18 7 18 11 V17 L20 19 H4 Z M10 21 H14', menu: 'M4 7 H20 M4 12 H20 M4 17 H20',
};
export const Icon = ({ k, s = 20 }: { k: string; s?: number }) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={I[k]} /></svg>;
/** A winter ridge in the team's colours, behind the big headline. */
export const Ridge = ({ c1, c2 }: { c1: string; c2: string }) => <svg className="ridge" viewBox="0 0 900 200" preserveAspectRatio="none" aria-hidden="true">
  <path d="M0 200 V120 L90 70 L150 110 L240 40 L330 120 L420 66 L500 128 L610 34 L700 116 L780 74 L900 132 V200 Z" fill={mix(c1, '#ffffff', 0.18)} opacity=".55" /><path d="M240 40 L262 60 L246 66 L232 58 L214 62 Z M610 34 L634 56 L616 62 L600 54 L580 58 Z M420 66 L438 80 L424 84 L406 78 Z" fill="#fff" opacity=".8" />
  <path d="M0 200 V160 L120 128 L260 168 L400 130 L560 172 L700 138 L900 176 V200 Z" fill={mix(c1, '#0a111b', 0.45)} />{[30, 62, 96, 520, 548, 590, 780, 812, 850].map((x, i) => <path key={x} d={`M${x} ${188 - (i % 3) * 6} l-9 0 l9 -26 l9 26 Z`} fill={mix(c1, '#04120f', 0.7)} />)}<path d="M0 194 C200 176 380 200 560 186 S820 184 900 192 V200 H0 Z" fill={mix(c2, '#ffffff', 0.7)} opacity=".9" /></svg>;
