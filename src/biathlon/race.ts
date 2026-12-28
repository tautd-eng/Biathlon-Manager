// One race, lap by lap: ski, shoot, penalty. Every number behind it comes from real races (REAL in model.ts).
import { Athlete, G, REAL, hitP, Rng } from './model';
import { beside, demands, infoOf } from './courses';
import { Traits, traits } from './traits';
import { type Fx, NO } from './tree';
import { shaky as unsteady } from './train';
export type Disc = 'SP' | 'PU' | 'IN' | 'MS' | 'RL' | 'MX' | 'SX' | 'SI' | 'TM' | 'TP';
/** one woman and one man take turns */
export const pairs = (d: Disc) => d === 'SX' || d === 'TM' || d === 'TP';
/** started with the gaps of the race before */
export const chase = (d: Disc) => d === 'PU' || d === 'TP';
export const DISC: Record<Disc, { name: string; km: { M: number; W: number }; pos: string; rel?: boolean }> = {
  SP: { name: 'Sprint', km: { M: 10, W: 7.5 }, pos: 'PS' }, PU: { name: 'Pursuit', km: { M: 12.5, W: 10 }, pos: 'PPSS' },
  IN: { name: 'Individual', km: { M: 20, W: 15 }, pos: 'PSPS' }, SI: { name: 'Short Individual', km: { M: 15, W: 12.5 }, pos: 'PSPS' },
  MS: { name: 'Mass Start', km: { M: 15, W: 12.5 }, pos: 'PPSS' }, RL: { name: 'Relay', km: { M: 7.5, W: 6 }, pos: 'PS', rel: true },
  MX: { name: 'Mixed Relay', km: { M: 6, W: 6 }, pos: 'PS', rel: true }, SX: { name: 'Single Mixed Relay', km: { M: 3, W: 3 }, pos: 'PS', rel: true },
  TM: { name: 'Pairs Mass Start', km: { M: 2.75, W: 2.75 }, pos: 'PS', rel: true }, TP: { name: 'Pairs Pursuit', km: { M: 2.75, W: 2.75 }, pos: 'PS', rel: true },
};
export interface Cond { wind: number; pace: number; /** cold and dry, fresh, wet; races of older games do not know it */ s?: 'C' | 'F' | 'W'; /** degrees at the start, and the temperatures that parted the four pairs of skis */ deg?: number; cut?: number[] }
export const weather = (rng: Rng): Cond => ({ wind: REAL.windSd * rng.normal(), pace: 1 + REAL.paceSd * rng.normal() });
export interface Row { id: string; tid: string | null; t: number; start: number; miss: number[]; ski: number; range: number; split: number[]; rank: number; /** relays: spare rounds used at every shooting */ sp?: number[];
  /** the race in detail, for the live view: seconds of every lap and every visit to the range, and every shot (1 hit, 0 miss; after the 5th the spares) */
  d?: { l: number[]; r: number[]; s: string[]; e?: Inc[]; /** what he decided on the way to the range, against the plan */ c?: Call } }
const SPARE = 8.5, FIXED = 60;   // seconds per spare round; per miss in the individual

/** Seconds one miss costs. In the individual races it is added to the time, elsewhere skied in the loop. */
export const penalty = (d: Disc, g: G) => (d === 'IN' ? FIXED : d === 'SI' ? 45 : REAL.loop[g] * (pairs(d) ? 0.5 : 1));
export const added = (d: Disc) => d === 'IN' || d === 'SI';
/** Shooting fast or safely: what it does to the time on the mat and to the chance of a hit. */
export type Tempo = 'S' | 'N' | 'F';
export const TEMPO: Record<Tempo, { time: number; hit: number }> = { S: { time: 1.055, hit: 0.15 }, N: { time: 1, hit: 0 }, F: { time: 0.945, hit: -0.15 } };
/** Where a miss costs a minute everybody takes care anyway, so that slowing down brings less there and hurrying costs less; in relays everybody hurries already, and hurrying even more costs more. */
const CARE: Partial<Record<Disc, number>> = { IN: 0.45, SI: 0.6, RL: 1.35, MX: 1.35, SX: 1.6, TM: 1.6, TP: 1.6 };
/** Average cost in seconds of all visits to the range in a race: time on the mat, spares, loops or added time. */
/** How a way of shooting works for a team that has put points into it. */
const eased = (T: { time: number; hit: number }, f: Fx) => ({ time: T.time > 1 ? 1 + (T.time - 1) * (1 - f.tempo) : T.time, hit: T.hit < 0 ? T.hit * (1 - f.tempo) : T.hit });
export function stageCost(a: Athlete, d: Disc, t: Tempo, f: Fx = NO): number {
  const D = DISC[d], T = eased(TEMPO[t], f), care = CARE[d] ?? 1; let s = 0;
  for (const p0 of D.pos) { const p = hitP(a, p0 === 'S', 0, T.hit * care), q = 1 - p; s += REAL.range[a.g] * (1 + a.range) * T.time; if (!D.rel) { s += 5 * q * (penalty(d, a.g) + (added(d) ? 0 : 1)); continue; }
    let st = [0, 0, 0, 0, 0, 0]; for (let m = 0; m <= 5; m++) st[m] = [1, 5, 10, 10, 5, 1][m] * q ** m * p ** (5 - m); for (let k = 0; k < 3; k++) { const n = [st[0], 0, 0, 0, 0, 0]; for (let m = 1; m <= 5; m++) { s += st[m] * SPARE; n[m] += st[m] * q; n[m - 1] += st[m] * p; } st = n; } for (let m = 1; m <= 5; m++) s += st[m] * m * penalty(d, a.g); }
  return s;
}
/** The finer traits only shift strength between courses and laps, for the ratings are measured over all of them. What is learnt in training comes on top: it never makes anybody slower. */
const learnt = (a: Athlete, laps: number) => (a.up ? 0.0028 * ((a.up.dn ?? 0) + (a.up.cl ?? 0)) + 0.0022 * 0.9 * (a.up.en ?? 0) + (0.0042 / laps) * (a.up.fi ?? 0) : 0);
/** What a race should take this athlete, luck aside: skiing on this course in today's form, and the range. Only differences mean something. */
export function expected(a: Athlete, d: Disc, place: string, season: number, t: Tempo): number {
  const z = traits(a, season), [C, T2] = beside(place, season), D = DISC[d]; return D.km[a.g] * REAL.perKm[a.g] * (1 + a.ski + (a.form ?? 0) - 0.0028 * (z.cl * C + z.dn * T2) - 0.0022 * z.en * LONG[d] - learnt(a, D.pos.length + 1)) + stageCost(a, d, t);
}
/** Things that happen: a fall, a broken pole, the wall on the last laps, trouble with the rifle, somebody else's targets, nerves. */
export interface Inc { k: 'fall' | 'pole' | 'wall' | 'gun' | 'cross' | 'nerve'; /** lap or visit to the range, counted over the whole race */ i: number; s: number; /** where on the lap */ u: number }
/** In a race against each other an athlete now and then shoots otherwise than planned, because of what he sees around him. Once in a race at most.
 *  lead: far ahead, takes his time · pack: must be away before somebody who is quicker on skis · skis: quicker than the one next to him, takes his time · hunt: the podium is in reach · gust: waits for the wind · sure: wants no more misses */
export interface Call { /** which shooting */ i: number; /** 1 faster than planned, -1 more carefully */ q: 1 | -1; k: 'lead' | 'pack' | 'skis' | 'hunt' | 'gust' | 'sure'; /** against whom */ to?: string; /** seconds it is about */ s?: number }
const ORDER: Tempo[] = ['S', 'N', 'F'], /** faster than fast: everything on one card */ ALL = { time: 0.9, hit: -0.3 };
function decide(x: Run, place: number, order: Run[], t: number[], l: number, wind: number, u: number): Call | undefined {
  const plan = x.legs[0].tac ?? 'N', near = [place - 1, place + 1].filter(i => order[i] && Math.abs(t[i] - t[place]) < 5).map(i => order[i]), sk = (z: Run) => z.legs[0].ski + (z.legs[0].form ?? 0) + z.form[0], me = sk(x), quick = near.sort((a, b) => sk(a) - sk(b))[0], final = l === 3, late = l >= 2, r1 = (v: number) => Math.round(v * 10) / 10;
  const back = order[place + 1] ? t[place + 1] - t[place] : 0, pod = place > 2 ? t[place] - t[2] : 0, had = l ? x.miss[l - 1] : 0, C: [boolean, number, Omit<Call, 'i'>][] = [
    [final && place === 0 && back > 27, 0.6, { q: -1, k: 'lead', s: r1(back) }],
    [final && place > 2 && place < 10 && pod > 5 && pod < 38, 0.4, { q: 1, k: 'hunt', s: r1(pod) }],
    [late && place < 15 && !!quick && me - sk(quick) > 0.007, final ? 0.45 : 0.18, { q: 1, k: 'pack', to: quick?.id }],
    [late && place < 15 && near.length > 0 && near.every(z => me - sk(z) < -0.009), final ? 0.35 : 0.12, { q: -1, k: 'skis', to: near[0]?.id }],
    [wind > 0.42, 0.22, { q: -1, k: 'gust' }],
    [had >= 2, 0.15, { q: -1, k: 'sure', s: had }]];
  for (const [is, p, c] of C) if (is && (c.q === 1 || plan !== 'S')) return u < p ? { i: l, ...c } : undefined; return undefined;
}
export interface Venue { place: string; nat: string; season: number; big?: boolean; /** what the season points of every team do */ fx?: Record<string, Fx> }
// misses by shot in the last bouts of pursuits and mass starts, 11 seasons (Lindner 2017): the fifth standing shot is the hardest
const SHOT_S = [0.17, 0.12, -0.05, -0.04, -0.22], SHOT_P = [-0.1, -0.02, 0.06, 0.07, 0], LONG: Record<Disc, number> = { SP: -0.6, PU: 0.2, IN: 1, SI: 0.4, MS: 0.4, RL: -0.6, MX: -0.8, SX: -1, TM: -1, TP: -1 };
export const FACTS = { fall: 0.0022, pole: 0.001, wall: 0.004, gun: 0.0022, cross: 0.0003 };   // per lap, lap, race, bout, bout
/** Penalty loops are skied, not only counted: 150 metres more for tired legs every time. They are felt afterwards, the most on the last lap, and the more so the more there were;
 *  endurance softens it. Where a miss only adds time nobody gets more tired. */
export const weary = (loops: number, way: number, en: number, d: Disc) => (!loops || added(d) ? 0 : 0.0021 * (loops * (pairs(d) ? 0.5 : 1)) ** 1.3 * way * Math.max(0.35, Math.min(1.8, 1 - 0.4 * en)));
/** How much faster the chasers ski than the leader who controls his race, how much slower those who have given up (pursuit, mass start), and the first again on the last lap, when a leader with a margin eases off. */
export const HUNT = [0.006, 0.006, 0.035, 0.035];
/** In a race against each other the kick of the last lap is worth more than in one against the clock. */
const KICK = 0.007;
interface Run { id: string; tid: string | null; legs: Athlete[]; start: number; t: number; ski: number; range: number; miss: number[]; split: number[]; d: NonNullable<Row['d']>; form: number[]; wall: number; tr: Traits[] }
/** Whoever hangs on behind somebody saves strength, whoever pulls the group alone does not get away easily: small gaps shrink on a lap. */
function draft(lap: [Run, number, number][], k: number) {
  lap.sort((a, b) => a[0].t - b[0].t); let prev = lap[0][0].t, raw = prev;
  lap.forEach(([x, was, s], i) => { const t = x.t; if (i) { const gap = t - raw, near = was - lap[i - 1][1] < 12 ? 1 : 0; const g2 = near && gap < 8 ? gap * (1 - k * (1 - gap / 8)) : gap; const nt = Math.max(prev + g2, was + s * 0.965); raw = t; x.ski += nt - t; x.t = nt; prev = nt; } x.d.l.push(Math.round((x.t - was) * 10) / 10); });
}
/** The whole field lap by lap, so that everybody knows on the range what is at stake. */
function race(runs: Run[], disc: Disc, c: Cond, rng: Rng, v: Venue) {
  const D = DISC[disc], laps = D.pos.length + 1, rel = !!D.rel, L = rel ? 4 : 1, [C, S2] = beside(v.place, v.season), T2 = demands(v.place)[1], bunch = disc === 'MS' || rel, r1 = (x: number) => Math.round(x * 10) / 10, high = infoOf(v.place).low > 1250 ? 1.4 : 1, luck = new Map(runs.map(x => [x, new Rng(Math.floor(rng.next() * 4294967296))])),   /* everybody has his own luck: a second won by one changes nothing for the shots of the others */ fxs = v.fx, fx = (a: Athlete) => (fxs && a.tid && fxs[a.tid]) || NO;
  for (let q = 0; q < L; q++) for (let l = 0; l < laps; l++) {
    const last = l === laps - 1, n = q * laps + l, lap: [Run, number, number][] = [], first = Math.min(...runs.map(x => x.t));
    for (const x of runs) { const rng = luck.get(x)!, a = x.legs[q], z = x.tr[q], f = fx(a), km = D.km[a.g] / laps;
      // the first lap is quick, the middle ones slower, the last one again quick
      const pace = l === 0 ? -0.006 : last ? -0.005 : 0.011 / (laps - 2), tired = -0.006 * z.en * (l / (laps - 1) - 0.5) - 0.0022 * z.en * LONG[disc], fin = -0.0042 * z.fi * (last ? 1 : 0) + (0.0042 / laps) * z.fi - (last && (bunch || chase(disc)) ? KICK * z.fi : 0) - (last ? f.last : 0) - (l ? 0 : f.first) - (rel ? f.leg : bunch || chase(disc) ? f.pack : f.clock);
      let dev = a.ski + (a.form ?? 0) + x.form[q] - 0.0028 * (z.cl * C + z.dn * S2) + tired + fin + weary(x.miss.slice(q * (laps - 1), q * (laps - 1) + l).reduce((p, v) => p + v, 0), l / (laps - 1), z.en, disc) * (1 - f.loops) - learnt(a, laps) + REAL.lapSd * Math.sqrt(laps / 3) * Math.exp(-0.12 * z.co) * rng.normal(); if (bunch && q === 0 && l === 0) dev *= rel ? 0.9 : 0.5;   // nobody pulls clear of the pack on the first lap
      let s = km * REAL.perKm[a.g] * c.pace * (1 + dev + pace); const e = rng.next(), u = 0.12 + 0.76 * rng.next(), w = rng.next();
      if (l === 0) x.wall = !rel || L === 1 ? (rng.chance(FACTS.wall * Math.exp(-0.6 * z.en) * (1 + 0.8 * LONG[disc]) * high * (1 - 0.5 * f.loops) * (1.75 + 1.2 * Math.max(0, (a.fat ?? 0.4) - 0.4))) ? Math.max(1, laps - 1 - (rng.chance(0.25) ? 1 : 0)) : 99) : 99;
      const fall = FACTS.fall * Math.exp(-0.4 * z.dn) * (1 + 0.35 * T2) * (c.pace > 1.03 ? 1.3 : 1) * (bunch && l === 0 ? 1.8 : 1); if (e < fall) { const lost = 5 + 16 * w * w; s += lost; (x.d.e ??= []).push({ k: 'fall', i: n, s: r1(lost), u }); } else if (e < fall + FACTS.pole) { const lost = 4 + 12 * w; s += lost; (x.d.e ??= []).push({ k: 'pole', i: n, s: r1(lost), u }); }
      if (l >= x.wall) { const lost = s * (0.035 + 0.1 * w * w); s += lost; (x.d.e ??= []).push({ k: 'wall', i: n, s: r1(lost), u: 0.1 }); }
      // in a race against each other nobody in front goes flat out alone while those behind chase; whoever is out of it saves himself for the next race.
      // Set so that the gaps at the finish are those of the World Cup 2015–2026: in a pursuit 17, 28 and 87 s to places two, three and ten, in a mass start 9, 16 and 60 s
      if (!rel && l && (bunch || chase(disc))) { const gap = x.t - first; s *= 1 - HUNT[last ? 3 : 0] * Math.min(1, gap / 40) * (1 - Math.max(0, Math.min(1, (gap - 100) / 60))) + HUNT[bunch ? 2 : 1] * Math.max(0, Math.min(1, (gap - 110) / 130)); }
      const was = x.t; x.t += s; x.ski += s; if (bunch || chase(disc)) lap.push([x, was, s]); else x.d.l.push(r1(s)); }
    if (lap.length) draft(lap, last && q === L - 1 ? 0.46 : rel ? 0.14 : disc === 'MS' ? 0.6 : 0.35);
    if (last) { for (const x of runs) if (rel || q === L - 1) x.split.push(x.t); continue; }
    const order = [...runs].sort((p, k) => p.t - k.t), stand = D.pos[l] === 'S', final = l === laps - 2 && q === L - 1, st = q * (laps - 1) + l, come = order.map(x => x.t);   // when everybody came to the range
    order.forEach((x, place) => { const rng = luck.get(x)!, a = x.legs[q], z = x.tr[q], f = fx(a), hot = Math.max(0.1, 1 - 0.42 * z.ne) * (1 - f.cool);
      const stake = final ? (place === 0 ? 1 : place < 3 ? 0.7 : place < 6 ? 0.45 : place < 15 ? 0.25 : place < 30 ? 0.12 : 0) : l === laps - 2 && place < 3 ? 0.25 : 0, wind = c.wind + 0.12 * rng.normal(), w = wind > 0 ? wind * Math.max(0.3, 1 - 0.3 * z.wi) * (1 - f.wind) : wind * (1 + 0.1 * z.wi);
      const call = !rel && (bunch || chase(disc)) && !x.d.c ? decide(x, place, order, come, l, wind, rng.next()) : undefined, nr = ORDER.indexOf(a.tac ?? 'N') + (call?.q ?? 0), T = eased(nr > 2 ? ALL : TEMPO[ORDER[nr]], f), hit = T.hit * (CARE[disc] ?? 1) + (stand ? f.stand : f.prone) - unsteady(a, f.hard) + (call ? f.call : 0); if (call) x.d.c = call;
      // the best miss more in front of their own crowd (Harb-Wu & Krumer 2019); leaders miss more when it counts (Lindner 2017)
      const home = a.nat === v.nat && a.ski < 0.012 ? 0.1 * hot : 0, day = 0.17 - (rel && !pairs(disc) ? 0.13 : 0) - 0.24 * steady(rng.normal(), z.co), off = day - 0.18 * x.form[q] / REAL.daySd - home - 0.14 * stake * hot * (v.big ? 1.25 : 1);
      let m = 0, sh = '', shaky = 0; const p5 = (i: number) => hitP(a, stand, w, hit + off + (stand ? SHOT_S : SHOT_P)[i] - (i === 4 && m === 0 ? 0.2 * stake * hot : 0) - shaky + (sh.endsWith('0') ? f.miss : 0) + (i === 4 && !m ? f.full : 0));
      const alien = rng.next() < FACTS.cross; for (let i = 0; i < 5; i++) if (alien || !rng.chance(p5(i))) { m++; sh += '0'; if (stake && stand) shaky += 0.08 * stake * hot; } else sh += '1';
      let r = REAL.range[a.g] * (1 + a.range) * T.time * (1 - f.range - (bunch || chase(disc) ? f.side : 0) - (call ? 0.08 * f.call : 0)) * Math.exp(REAL.rangeSd * rng.normal()) + 1.5 * stake * hot; const g = rng.next();
      if (alien) (x.d.e ??= []).push({ k: 'cross', i: st, s: 0, u: 0 }); else if (g < FACTS.gun) { const lost = 10 + 24 * rng.next(); r += lost; (x.d.e ??= []).push({ k: 'gun', i: st, s: r1(lost), u: 0 }); } else if (stake >= 0.35 && m >= 3) (x.d.e ??= []).push({ k: 'nerve', i: st, s: 0, u: place + 1 });
      if (rel) { const p = hitP(a, stand, w, hit + off - 0.1 + f.spareHit); let sp = 3; while (sp > 0 && m > 0) { sp--; r += SPARE * (1 - f.spare); if (rng.chance(p)) { m--; sh += '1'; } else sh += '0'; } }
      x.t += r; x.range += r; x.miss.push(m); x.d.r.push(r1(r)); x.d.s.push(sh); x.t += m * penalty(disc, a.g); if (!rel) x.split.push(x.t); });
  }
}
/** Consistent athletes have fewer bad days, and hardly fewer good ones. v: a normal draw, bad: above 0 it is a bad one. */
const steady = (v: number, co: number) => v * Math.exp((v > 0 ? -0.2 : -0.02) * co);
const rankRows = <T extends { t: number; rank: number }>(rows: T[]) => { rows.sort((a, b) => a.t - b.t); rows.forEach((r, i) => { r.rank = i + 1; }); return rows; };
const HOME: Venue = { place: '', nat: '', season: 2027 };
const start = (id: string, tid: string | null, legs: Athlete[], t: number, rng: Rng, v: Venue): Run => { const day = new Map(legs.map(a => [a.id, REAL.daySd * (1 + 5 * Math.max(-0.02, Math.min(0.04, a.ski))) * steady(rng.normal(), traits(a, v.season).co)])); return { id, tid, legs, start: t, t, ski: 0, range: 0, miss: [], split: [], d: { l: [], r: [], s: [] }, form: legs.map(a => day.get(a.id)!), wall: 99, tr: legs.map(a => traits(a, v.season)) }; };
const rowOf = (x: Run): Row => ({ id: x.id, tid: x.tid, start: x.start, rank: 0, t: x.t, ski: x.ski, range: x.range, miss: x.miss, split: x.split, d: x.d, ...(x.legs.length > 1 && { sp: x.d.s.map(s => s.length - 5) }) });
/** Loops and spare rounds of a relay team as on television, "1+5"; upto: only the first shootings. Old races know only the loops. */
export const tally = (x: Row, upto = 99) => { const add = (v: number[]) => v.slice(0, upto).reduce((a, b) => a + b, 0), sp = x.sp ?? x.d?.s.map(s => Math.max(0, s.length - 5)); return `${add(x.miss)}${sp ? `+${add(sp)}` : ''}`; };
/** gaps: seconds behind at the start of a pursuit */
export function solo(field: Athlete[], d: Disc, rng: Rng, c: Cond, gaps?: Record<string, number>, v: Venue = HOME): Row[] { const runs = field.map(a => start(a.id, a.tid, [a], gaps?.[a.id] ?? 0, rng, v)); race(runs, d, c, rng, v); return rankRows(runs.map(rowOf)); }
export function relay(teams: { tid: string; legs: Athlete[] }[], d: Disc, rng: Rng, c: Cond, v: Venue = HOME, gaps?: Record<string, number>): (Row & { legs: string[] })[] { const runs = teams.map(x => start(x.tid, x.tid, x.legs, gaps?.[x.tid] ?? 0, rng, v)); race(runs, d, c, rng, v); return rankRows(runs.map(x => ({ ...rowOf(x), legs: x.legs.map(a => a.id) }))); }
/** World Cup points for places 1–40. */
export const POINTS = [90, 75, 65, 55, 50, 45, 41, 37, 34, 31, ...Array.from({ length: 30 }, (_, i) => 30 - i)];
export const pointsFor = (rank: number) => POINTS[rank - 1] ?? 0;
export const relayPoints = (rank: number) => Math.round(pointsFor(rank) * 2);
export const fmt = (x: number) => { const s = Math.round(x * 10) / 10, m = Math.floor(s / 60), r = s - m * 60; return m >= 60 ? `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}:${r.toFixed(1).padStart(4, '0')}` : `${m}:${r.toFixed(1).padStart(4, '0')}`; };
export type { G };
