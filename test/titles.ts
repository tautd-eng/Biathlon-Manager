// bun test/titles.ts – the first draft with and without the first class, the bibs before every race, and the titles of a few seasons.
import { readFileSync } from 'node:fs';
import { type Game, CUPS, draftOn, eligible, live, name, newGame, nextSeason, potential, runNext, teamTable, toDraft, totals } from '../src/biathlon/game';
import { ageOf, ovr, parseAthletes, parseLegends, returners } from '../src/biathlon/model';
import { WAVES, Y, aiContracts, fill, openMarket, runWave } from '../src/biathlon/econ';
import { bibsOf } from '../src/biathlon/bibs';
import { DISC } from '../src/biathlon/race';
import { upgrade } from '../src/biathlon/staff';
const A = parseAthletes(readFileSync('data/athletes-2027.csv', 'utf8')), LG = returners(parseLegends(readFileSync('data/legends.csv', 'utf8')), A);
const first = (seed: number, how: 'old' | 'new' | 'mid') => { const g = newGame(A, 'RBL', seed, false, undefined, how === 'new' ? LG : undefined); if (how === 'mid') { for (let i = 0; i < 20; i++) runNext(g); upgrade(g, A, LG); } const j = live(g).filter(a => a.leg != null).length; while (runNext(g)); toDraft(g, LG); const el = eligible(g).map(a => [ovr(a), potential(a, Y(g)), a.leg != null] as const).sort((p, q) => q[1] - p[1]); draftOn(g, true); const d = g.draft!.map(p => g.athletes[p.id!]); return { j, n: el.length, top: el.slice(0, 5).map(x => x[1]).join(' '), t24: el.slice(0, 24).reduce((s, x) => s + x[1], 0) / 24, t72: el.slice(0, 72).reduce((s, x) => s + x[1], 0) / 72, o24: el.slice(0, 24).reduce((s, x) => s + x[0], 0) / 24, r1: d.slice(0, 24).filter(a => a.leg != null).length, all: d.filter(a => a.leg != null).length }; };
for (const how of ['old', 'new', 'mid'] as const) for (const s of [1, 2, 3]) { const r = first(s, how); console.log(how, 'returning', r.j, '| can be drafted', r.n, '| best five', r.top, '| first 24: now', r.o24.toFixed(1), 'potential', r.t24.toFixed(1), '| 72:', r.t72.toFixed(1), '| returning in round 1', r.r1, 'of 72', r.all); }
const g: Game = newGame(A, 'RBL', 9, false, undefined, LG); let races = 0, bad = 0; const kinds: Record<string, number> = {};
for (let s = 0; s < 5; s++) {
  for (;;) { const before = structuredClone({ done: g.done.length }), r = runNext(g); if (!r) break; const m = bibsOf(g, r.def); void before; races++; for (const k of m.values()) kinds[r.def.lvl + ':' + k] = (kinds[r.def.lvl + ':' + k] ?? 0) + 1;
    if (DISC[r.def.d].rel && m.size) bad++; if (r.def.lvl === 'WC' && !DISC[r.def.d].rel) { const h = { ...g, done: g.done.slice(0, g.done.findIndex(z => z.def.n === r.def.n)) }, T = totals(h, 'WC', r.def.g as 'W')[0]; if (T?.pts && !m.get(T.id)?.includes('y')) bad++; const D = totals(h, 'WC', r.def.g as 'W', r.def.d)[0]; if (D?.pts && !m.get(D.id)?.includes('r')) bad++; for (const [id, k] of m) { const n = ageOf(g.athletes[id], g.season); if ((k.includes('b') && n >= 23) || (k.includes('s') && n < 33)) bad++; } } }
  const p = g.past.at(-1)!, aw = p.awards!; console.log(g.season, aw.length, 'awards;', CUPS.map(([k, l]) => `${l} ${k ? p.cups![k] : p.teams[0]}`).join(', ')); for (const [k] of CUPS) if (teamTable(g, k)[0].tid !== (k ? p.cups![k] : p.teams[0])) bad++;
  if (s < 2) for (const a of aw.filter(a => a.id && g.athletes[a.id].g === 'W')) console.log('  ', a.l, '–', name(g.athletes[a.id!]), a.v, a.top?.map(i => g.athletes[i].last).join(', ') ?? '');
  toDraft(g, LG); draftOn(g, true); aiContracts(g, g.me); openMarket(g); for (let i = 0; i < WAVES; i++) runWave(g, true); fill(g, g.me); nextSeason(g, LG);
}
console.log('races', races, 'bibs', JSON.stringify(kinds), 'wrong', bad);
