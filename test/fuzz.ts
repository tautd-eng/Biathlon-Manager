// bun test/fuzz.ts [seeds] [seasons] – a manager who does random things in every phase; after every step the league must still be in order.
import { readFileSync } from 'fs';
import { Rng, parseAthletes, parseLegends } from '../src/biathlon/model';
import { Game, cal, draftOn, eligible, ill, live, name, newGame, nextSeason, onClock, pick, ready, runNext, setReserve, squad, toDraft } from '../src/biathlon/game';
import { HARD, MAX, MIN, WAVES, YEARS, Y, ask, expiring, extBlock, extend, fill, floorAsk, openMarket, payroll, pickKey, picksOf, pool, propose, release, resign, runWave, shop, signLate, swapBlock, swapIn, doTrade, aiContracts } from '../src/biathlon/econ';
import { LOADS, WAYS } from '../src/biathlon/train';
import { mood } from '../src/biathlon/league';
import { TREE, confirm, draft, drop, left, picks, take, undo } from '../src/biathlon/tree';
import { SQUAD, START, TEAMS } from '../src/biathlon/teams';
const ALL = readFileSync('data/athletes-2027.csv', 'utf8'), LEG = parseLegends(readFileSync('data/legends.csv', 'utf8')), seen: Record<string, number> = {}, acts: Record<string, number> = {};
const bad = (g: Game, at: string, m: string) => { const k = m.replace(/[A-Z]{3}\b.*/, ''); if ((seen[k] = (seen[k] ?? 0) + 1) <= 3) console.log('BAD', g.season, g.phase, 'after', at, '·', m); };
export function check(g: Game, at: string) {
  const T = new Set(TEAMS.map(t => t.tid)), sea = g.phase === 'season';
  for (const a of Object.values(g.athletes)) { if (a.tid && !T.has(a.tid)) bad(g, at, `team of ${name(a)}`); if (a.gone && a.c2) bad(g, at, 'retired with extension'); for (const k of ['ski', 'range', 'prone', 'stand'] as const) if (!Number.isFinite(a[k])) bad(g, at, `NaN ${k}`); if (a.gone) continue; if (!a.tid && (a.c || a.c2 || a.res)) bad(g, at, `free but bound: ${name(a)} ${JSON.stringify([a.c, a.c2, a.res])}`); if (a.tid && !a.c && g.phase !== 'fantasy') bad(g, at, `no contract: ${name(a)} ${a.tid}`); if (a.c && (a.c.sal < MIN - 1e-9 || a.c.sal > MAX + 1e-9 || !Number.isFinite(a.c.exp))) bad(g, at, `salary ${a.c.sal}`); if (a.tid && sea && a.c && a.c.exp < g.season) bad(g, at, `ended contract races: ${name(a)}`); }
  for (const t of TEAMS) for (const x of ['M', 'W'] as const) { const q = squad(g, t.tid, x); if (sea && q.length !== SQUAD) bad(g, at, `${q.length} ${x} in ${t.tid}`); if (sea && q.filter(a => a.res).length !== SQUAD - START) bad(g, at, `${q.filter(a => a.res).length} reserves ${x} in ${t.tid}`); }
  for (const t of TEAMS) { const p = payroll(g, t.tid); if (sea && p > HARD + 0.001 || !Number.isFinite(p)) bad(g, at, `payroll ${(p * 100).toFixed(1)} of ${t.tid}${t.tid === g.me ? ' (me)' : ''}`); }
  const K = new Set(g.picks.map(pickKey)); if (K.size !== g.picks.length) bad(g, at, 'double picks'); if (g.picks.some(p => !T.has(p.owner))) bad(g, at, 'pick owner'); for (const id of [...(g.block ?? []), ...Object.keys(g.req ?? {})]) if (!g.athletes[id]) bad(g, at, 'list with a missing athlete');
  for (const d of g.done.slice(-1)) if (d.sk) for (const t in d.sk) if (!Number.isFinite(d.sk[t][1]) || Math.abs(d.sk[t][1]) > 13) bad(g, at, `skis of ${t}`);
  for (const o of g.offers) { if (o.wants.some(k => k.startsWith('p:') ? false : g.athletes[k]?.tid !== g.me) || o.gives.some(k => k.startsWith('p:') ? false : g.athletes[k]?.tid !== o.from)) bad(g, at, 'stale offer'); }
}
if (import.meta.main) {
  const seeds = +(process.argv[2] ?? 4), seasons = +(process.argv[3] ?? 5);
  for (let sd = 1; sd <= seeds; sd++) { const r = new Rng(sd * 77), g = newGame(parseAthletes(ALL), r.pick(TEAMS).tid, sd, sd % 3 === 0), did = (k: string, ok: any) => { acts[k + (ok ? ' ok' : ' no')] = (acts[k + (ok ? ' ok' : ' no')] ?? 0) + 1; check(g, k); };
    if (g.phase === 'fantasy') { while (onClock(g)) { if (onClock(g)!.tid === g.me) { const el = eligible(g); pick(g, r.pick(el.slice(0, 60)).id); } else pick(g); } check(g, 'fantasy draft'); }
    const mine = () => squad(g, g.me), trade = () => { const t = r.pick(TEAMS).tid; if (t === g.me) return; const nx = cal(g)[g.next]; if (r.chance(0.6)) { const as = [r.pick(mine()), ...(r.chance(0.3) ? [r.pick(mine())] : [])].filter((a, i, z) => a && z.indexOf(a) === i).map(a => a.id), ps = picksOf(g, g.me).map(pickKey), ks = [...as, ...(r.chance(0.4) && ps.length ? [r.pick(ps)] : [])]; const S = shop(g, ks, nx); if (S.length) { const o = r.pick(S); doTrade(g, o.from, g.me, o.gives, ks); did('shop deal', true); } else did('shop deal', false); }
      else { const a = r.pick(mine()), b = r.pick(squad(g, t)); if (a && b) did('proposal', propose(g, t, [a.id, ...(r.chance(0.5) && picksOf(g, g.me).length ? [pickKey(r.pick(picksOf(g, g.me)))] : [])], [b.id], nx).ok); } };
    for (let s = 0; s < seasons; s++) {
      while (g.phase === 'season') {
        if (r.chance(0.12)) trade();
        if (r.chance(0.06)) { const o = r.pick(mine()), f = pool(g).filter(a => a.g === o.g); if (f.length) { const a = r.pick(f.slice(0, 40)); did('late signing', !swapBlock(g, a.id, o.id) && swapIn(g, a.id, o.id)); } }
        if (r.chance(0.3)) { (g.skis ??= {})[g.me] = Math.floor(r.next() * 4); did('skis', true); }
        if (r.chance(0.25)) { const k = r.pick(TREE.flatMap(b => b.steps.flat())).k, was = picks(g, g.me).join(), v = r.next(); if (v < 0.6) did('skill', take(g, k)); else if (v < 0.75) undo(g); else if (v < 0.85) drop(g, k); else { confirm(g); did('confirm', true); } if (!picks(g, g.me).join().startsWith(was)) bad(g, 'skill', 'a confirmed skill is gone'); if (left(g) < 0 || (v >= 0.85 && draft(g).length)) bad(g, 'skill', 'points or draft'); }
        if (r.chance(0.1)) { const a = r.pick(mine()); setReserve(g, g.me, a.g, a.id); did('reserve', a.res); }
        if (r.chance(0.1)) { const a = r.pick(mine()); if (!extBlock(g, a)) did('extend', extend(g, a.id, r.pick(YEARS))); }
        if (r.chance(0.05)) { for (const a of mine()) if (r.chance(0.5)) { a.ld = r.pick(LOADS)[0]; a.foc = r.pick(WAYS)[0]; } g.block = [r.pick(mine()).id]; did('plan', true); }
        if (r.chance(0.3) && g.offers.length) { const o = g.offers[0]; doTrade(g, o.from, g.me, o.gives, o.wants); did('accept offer', true); }
        const n = g.next; runNext(g); check(g, 'race ' + n); for (const a of mine()) { const m = mood(g, a); if (!Number.isFinite(m.v)) bad(g, 'mood', 'NaN mood'); }
      }
      toDraft(g, LEG); check(g, 'summer'); while (onClock(g)) { if (r.chance(0.1)) trade(); if (onClock(g)!.tid === g.me && r.chance(0.7)) { const el = eligible(g); pick(g, r.pick(el.slice(0, 30)).id); } else pick(g); } check(g, 'draft'); if (g.phase === 'draft') bad(g, 'draft', 'phase stays');
      for (let i = 0; i < 4; i++) { if (r.chance(0.5)) trade(); const e = expiring(g, g.me); if (e.length) { const a = r.pick(e); did('resign', resign(g, a.id, r.pick(YEARS))); } if (r.chance(0.3)) { release(g, r.pick(mine()).id); did('release', true); } }
      for (const t of TEAMS) if (t.tid !== g.me) aiContracts(g, t.tid); openMarket(g); check(g, 'market opens');
      for (let w = 0; w < WAVES; w++) { for (let i = 0; i < 6; i++) { const f = pool(g), a = r.pick(f.slice(0, 80)), n = r.pick(YEARS); g.bids = g.bids.filter(b => b.id !== a.id); g.bids.push({ tid: g.me, id: a.id, sal: floorAsk(g, a, n), n }); } const h = mine().length; runWave(g); did('bids', mine().length > h); }
      for (let i = 0; i < 6 && !ready(g); i++) { const f = pool(g).filter(a => squad(g, g.me, a.g).length < SQUAD); if (f.length) did('sign late', signLate(g, g.me, r.pick(f).id)); } fill(g, g.me); if (!ready(g)) { for (const a of [...mine()].sort((p, q) => q.c!.sal - p.c!.sal)) { if (ready(g)) break; if (payroll(g, g.me) > 1.05) { release(g, a.id); fill(g, g.me); } } if (!ready(g)) bad(g, 'fill', `not ready: ${mine().length} men and women, payroll ${payroll(g, g.me).toFixed(3)}`); }
      nextSeason(g, LEG); check(g, 'new season'); } void ask; void ill; void live; }
  console.log(JSON.stringify(acts, null, 0)); console.log('kinds of trouble', JSON.stringify(seen));
}
