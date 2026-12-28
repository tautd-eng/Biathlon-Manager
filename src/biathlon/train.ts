// Training. Everybody has two settings, made once and kept until somebody changes them: how hard he trains, and at what.
// Who trains harder grows more in the course of the winter, but goes tired into the races: slower, less steady at the range, and ill or hurt more often.
import { type Athlete, K4, REAL, type Rng, type Skill, WORTH, ageOf, hitP, ovr } from './model';
import { hash, live, tell } from './game';
import type { Game } from './game';
import { cal } from './game';
import { human, resting } from './mates';

import { raw } from './progress';
import { fxOf } from './tree';
export type Load = 'L' | 'N' | 'H';
export type Way = 'all' | 'ski' | 'shoot' | 'range';
export const LOADS: [Load, string][] = [['L', 'Light'], ['N', 'Normal'], ['H', 'Hard']];
export const WAYS: [Way, string][] = [['all', 'All-round'], ['ski', 'Skiing'], ['shoot', 'Shooting'], ['range', 'Range speed']];
/** How tired somebody gets in the end, 0 to 1, and how much of it comes in a week. */
const TIRED: Record<Load, number> = { L: 0.15, N: 0.4, H: 0.8 }, SOON = 0.45, FRESH = 0.4;
const GROW: Record<Load, number> = { L: 0.35, N: 1, H: 2 };
/** Points of the overall rating in a whole winter of normal training: much up to 23, less up to 27, next to nothing up to 30, nothing after that. */
const YEAR = [1, 1, 1, 1, 1, 1, 0.8, 0.7, 0.55, 0.45, 0.15, 0.12, 0.08, 0];
const yearly = (age: number) => YEAR[Math.max(0, Math.min(YEAR.length - 1, age - 18))];
/** No winter brings more than this. */
export const capOf = (age: number) => (age <= 23 ? 3 : age <= 27 ? 2 : age <= 30 ? 0.8 : 0);
export interface Week { ev: string; place: string; nat: string; lvl: string; date: string; weeks: number }
/** The events of the season and the weeks of training before each. */
export function weeksOf(g: Game): Week[] {
  const out: Week[] = []; for (const d of cal(g)) if (d.lvl !== 'IBU' && d.lvl !== 'STAR' && out.at(-1)?.ev !== d.ev) out.push({ ev: d.ev, place: d.place, nat: d.nat, lvl: d.lvl, date: d.date, weeks: 0 });
  out.forEach((w, i) => { w.weeks = i ? Math.max(1, Math.round((+new Date(w.date) - +new Date(out[i - 1].date)) / 6048e5)) : 4; }); return out;
}
const AVG = { ski: [0.056, 0.036], range: [0.097, 0.062], prone: [-0.19, -0.47], stand: [-0.19, -0.4] } as const;
/** The weaker somebody is at a thing, the quicker he learns it. */
const room = (a: Athlete, k: keyof typeof AVG) => Math.max(0.5, Math.min(1.7, 1 + 0.35 * ((a[k] - AVG[k][0]) / AVG[k][1])));
const shoot = (a: Athlete) => { const p = room(a, 'prone'), s = room(a, 'stand'); return { p: p / (p + s), v: (p + s) / 2 }; };
/** How well a way of training pays for him, against the all-round one. */
export function pays(a: Athlete, w: Way): number { if (w === 'all') return 1; const s = room(a, 'ski'), h = shoot(a).v, r = room(a, 'range'), all = 0.45 * s + 0.42 * h + 0.13 * r; return Math.max(0.6, Math.min(1.35, (w === 'ski' ? s : w === 'shoot' ? h : r) / all)); }
const auto = (a: Athlete): Way => WAYS.map(w => w[0]).reduce((p, w) => (pays(a, w) > pays(a, p) + 0.06 ? w : p), 'all' as Way);
/** What a sensible coach would set: the young train hard, who carries the team trains normally, the old ones keep fresh. */
export function advised(g: Game, a: Athlete): { ld: Load; foc: Way } {
  const age = ageOf(a, g.season), h = hash(`${a.tid}${a.id}${g.season}load`), ld: Load = age <= 21 ? 'H' : age <= 23 ? (a.res || h < 0.45 ? 'H' : 'N') : age <= 25 ? (a.res && h < 0.6 ? 'H' : 'N') : age <= 29 ? 'N' : age <= 30 ? (h < 0.3 ? 'L' : 'N') : h < 0.55 ? 'L' : 'N'; return { ld, foc: auto(a) };
}
const own = (g: Game, a: Athlete) => !!a.tid && human(g, a.tid) && !resting(g, a.tid);
export const loadOf = (g: Game, a: Athlete): Load => (own(g, a) ? a.ld ?? 'N' : advised(g, a).ld);
export const wayOf = (g: Game, a: Athlete): Way => (own(g, a) ? a.foc ?? 'all' : advised(g, a).foc);
/** Talent and the winter itself: some take to it better than others. */
const knack = (g: Game, a: Athlete) => 0.75 + 0.5 * hash(`${a.id}${g.season}grow`);
/** The higher the rating, the harder the next step: easy below 75, slow above 80, hardly anything around 90. */
export const steep = (v: number) => { const T: [number, number][] = [[70, 1.4], [75, 1.2], [80, 0.8], [85, 0.5], [90, 0.25], [95, 0.12]]; if (v <= T[0][0]) return T[0][1]; for (let i = 1; i < T.length; i++) if (v <= T[i][0]) { const [a, b] = [T[i - 1], T[i]]; return a[1] + ((b[1] - a[1]) * (v - a[0])) / (b[0] - a[0]); } return 0.12; };
/** Far below what is in him he grows quicker, at his limit only slowly. */
const head = (a: Athlete) => Math.max(0.5, Math.min(1.25, 0.6 + 0.07 * (raw({ ...a.tal, g: a.g }) - raw(a))));
/** Points of the overall rating for a part of the winter. */
const gain = (g: Game, a: Athlete, part: number, ld: Load, w: Way, luck: number) => yearly(ageOf(a, g.season)) * GROW[ld] * part * pays(a, w) * head(a) * steep(raw(a)) * luck;
/** Turns points into skills: most into the big ones, a little into the finer ones that go with them. */
function learn(a: Athlete, pts: number, w: Way): Skill {
  const way = (a.g === 'M' ? 10 : 7.5) * REAL.perKm[a.g], sec = pts / 0.2, d: Skill = { ski: 0, range: 0, prone: 0, stand: 0 }, up = (a.up ??= {}), fine = (ks: string[], s: number) => { const v = s / (way * ks.reduce((q, k) => q + WORTH[k], 0)); for (const k of ks) up[k] = Math.min(1.5, (up[k] ?? 0) + v); };
  const ski = (s: number) => { d.ski -= (0.85 * s) / way; fine(['cl', 'dn', 'en', 'fi'], 0.15 * s); }, hits = (s: number) => { const q = shoot(a).p, one = (st: boolean, x: number) => { const p = hitP(a, st); return x / (5 * REAL.loop[a.g] * Math.max(0.05, p * (1 - p))); }; d.prone += one(false, 0.9 * s * q); d.stand += one(true, 0.9 * s * (1 - q)); fine(['ne', 'wi'], 0.1 * s); }, range = (s: number) => { d.range -= s / (2 * REAL.range[a.g]); };
  if (w === 'ski') ski(sec); else if (w === 'shoot') hits(sec); else if (w === 'range') range(sec); else { ski(0.45 * sec); hits(0.42 * sec); range(0.13 * sec); up.bo = Math.min(1.5, (up.bo ?? 0) + 0.06 * pts); up.co = Math.min(1.5, (up.co ?? 0) + 0.04 * pts); }
  return d;
}
/** Share of the course time a tired body loses (+) or a fresh one wins (−). */
const slow = (fat: number, hard: number) => { const e = (fat - FRESH) / FRESH; return e > 0 ? 0.0035 * e * (1 - hard) : 0.003 * e; };
/** … and what it does to the chance of a hit. */
export const shaky = (a: Athlete, hard: number) => 0.045 * Math.max(0, ((a.fat ?? FRESH) - FRESH) / FRESH) * (1 - hard);
/** Seconds a sprint is slower (+) or faster (−) when he is so tired, skiing and shooting. */
export function costOf(g: Game, a: Athlete, fat = a.fat ?? FRESH): number { const f = fxOf(g, a.tid).hard, p = hitP(a, false), q = hitP(a, true), way = (a.g === 'M' ? 10 : 7.5) * REAL.perKm[a.g]; return slow(fat, f) * way + shaky({ ...a, fat }, f) * 5 * REAL.loop[a.g] * (p * (1 - p) + q * (1 - q)); }
/** How much more often somebody falls ill or gets hurt when he is so tired. */
export const strain = (a: { fat?: number }) => { const e = ((a.fat ?? FRESH) - FRESH) / FRESH; return e > 0 ? 1 + 1.1 * e : 1 + 0.4 * e; };
/** Tired bodies break rather than catch a cold. */
export const breaks = (a: Athlete) => 0.25 + 0.15 * Math.max(0, ((a.fat ?? FRESH) - FRESH) / FRESH);
const later = (fat: number, ld: Load, weeks: number) => { for (let i = 0; i < weeks; i++) fat += (TIRED[ld] - fat) * SOON; return fat; };
/** What a setting means: tired in the end, seconds a sprint, illness, and the points still to come this winter. */
export function outlook(g: Game, a: Athlete, ld: Load, w: Way): { fat: number; s: number; ill: number; more: number } {
  const W = weeksOf(g), all = W.reduce((s, x) => s + x.weeks, 0), i = nextWeek(g, W), left = i < 0 ? 0 : W.slice(i).reduce((s, x) => s + x.weeks, 0), room = Math.max(0, capOf(ageOf(a, g.season)) - (a.gp ?? 0)); return { fat: TIRED[ld], s: costOf(g, a, TIRED[ld]), ill: strain({ fat: TIRED[ld] }), more: Math.min(room, gain(g, a, left / all, ld, w, 1)) };
}
/** The event whose training is still to come, −1 when the winter is over. */
export function nextWeek(g: Game, W = weeksOf(g)): number { if (g.phase !== 'season') return -1; const cur = g.done.filter(r => r.def.lvl !== 'IBU' && r.def.lvl !== 'STAR').at(-1)?.def.ev, i = W.findIndex(w => w.ev === cur); return i + 1 < W.length ? i + 1 : -1; }
const plus = (a: Skill, d: Skill, k = 1): Skill => ({ ski: a.ski + d.ski * k, range: a.range + d.range * k, prone: a.prone + d.prone * k, stand: a.stand + d.stand * k });
/** Called when an event begins: the training of the weeks before it. */
export function train(g: Game, ev: string, rng: Rng) {
  const W = weeksOf(g), i = W.findIndex(x => x.ev === ev); if (i < 0) return; const all = W.reduce((s, x) => s + x.weeks, 0), up = new Map<string, string[]>();
  for (const a of live(g)) {
    a.wave = i && a.wave != null ? REAL.waveKeep * a.wave + Math.sqrt(1 - REAL.waveKeep ** 2) * REAL.waveSd * rng.normal() : REAL.waveSd * rng.normal(); if (!a.tid) { a.form = a.wave; a.fat = FRESH; continue; }
    const out = !!g.out[a.id], ld = out ? 'L' : loadOf(g, a), was = ovr(a), p = raw(a), age = ageOf(a, g.season); a.fat = later(a.fat ?? FRESH, ld, W[i].weeks);
    if (!out) {   // who is ill does not get better at anything
      const pts = Math.min(capOf(age) - (a.gp ?? 0), gain(g, a, W[i].weeks / all, ld, wayOf(g, a), knack(g, a))); if (pts > 0) { const d = learn(a, pts, wayOf(g, a)); for (const k of K4) { a[k] += d[k]; a.tal[k] += 0.5 * d[k]; } a.gw = plus(a.gw ?? { ski: 0, range: 0, prone: 0, stand: 0 }, d); a.gp = (a.gp ?? 0) + raw(a) - p; }
      const v = ovr(a); if (v > was && own(g, a)) up.set(a.tid, [...(up.get(a.tid) ?? []), `${a.first} ${a.last} ${was} → ${v}`]);
    }
    const n = a.lw ?? [0, 0, 0], tired = slow(a.fat, fxOf(g, a.tid).hard); a.lw = [n[0] + (ld === 'H' ? 1 : ld === 'L' ? -1 : 0) * W[i].weeks, n[1] + W[i].weeks, n[2] + tired * W[i].weeks]; a.form = tired + a.wave;
  }
  for (const [tid, xs] of up) tell(g, 'grow', `Training pays: ${xs.join(', ')}.`, { tid, big: true });
}
/** Skills in the middle of the winter, with the tiredness in them: what the results of a season have to be measured against. */
export const middle = <T extends Athlete>(a: T): T => { const w = a.lw, t = w?.[1] ? w[2] / w[1] : 0; return a.gw || t ? { ...a, ...plus(a, a.gw ?? { ski: 0, range: 0, prone: 0, stand: 0 }, -0.5), ski: a.ski - 0.5 * (a.gw?.ski ?? 0) + t } : a; };
/** −1 a light winter, +1 a hard one: from 28 on it counts in the summer. */
export const hardness = (a: Athlete) => (a.lw?.[1] ? a.lw[0] / a.lw[1] : 0);
export function startTraining(g: Game) { for (const a of live(g)) { a.u0 = { ...a.up }; if (a.up) for (const k in a.up) a.up[k]! *= 0.92; a.fat = FRESH; a.form = 0; a.o0 = ovr(a); delete a.gp; delete a.gw; delete a.lw; } }
/** Sets what is advised for everybody of a team. */
export function adviseAll(g: Game, tid = g.me) { for (const a of live(g)) if (a.tid === tid) { const x = advised(g, a); a.ld = x.ld; a.foc = x.foc; } }
