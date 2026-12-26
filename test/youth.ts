// bun test/youth.ts [seasons] – do the young ones come up like the real ones? Real milestones: Jonsson Kårström et al. 2024 (World Cup top 30 of ten seasons).
import { readFileSync } from 'fs';
import { ageOf, ovr, parseAthletes, parseLegends, returners } from '../src/biathlon/model';
import { draftOn, live, newGame, nextSeason, runNext, toDraft, totals, Y } from '../src/biathlon/game';
import * as econ from '../src/biathlon/econ';
const N = +(process.argv[2] ?? 14), ALL = parseAthletes(readFileSync('data/athletes-2027.csv', 'utf8')), LEG = returners(parseLegends(readFileSync('data/legends.csv', 'utf8')), parseAthletes(readFileSync('data/athletes-2027.csv', 'utf8'))), g = newGame(ALL, 'RBL', +(process.argv[3] ?? 4));
const med = (x: number[]) => x.sort((a, b) => a - b)[x.length >> 1], q = (x: number[], p: number) => x.sort((a, b) => a - b)[Math.floor(p * (x.length - 1))];
const ages = (t: string) => console.log(t, [18, 19, 20, 21, 22, 23, 24, 25].map(a => { const x = live(g).filter(z => ageOf(z, g.season) === a).map(z => ovr(z)); return x.length ? `${a}: n${x.length} ${q(x, 0.5)}/${q(x, 0.9)}/${x.at(-1)}` : `${a}: –`; }).join(' | ')); ages('real 2026-27, overall by age, median/90%/best');
const first: Record<string, Record<string, number>> = {}, best: Record<string, number> = {}, born0 = new Set(live(g).map(a => a.id)); let top30: number[] = [], u23: number[] = [], pods: number[] = [];
for (let s = 0; s < N; s++) {
  let r; while ((r = runNext(g))) { if (r.def.lvl === 'IBU' || (r.rows[0] as any).legs) continue; for (const x of r.rows) { const a = g.athletes[x.id], f = (first[x.id] ??= {}), age = Date.parse(r.def.date) / 31557600000 + 1970 - a.born; for (const [k, n] of [['debut', 999], ['top 40', 40], ['top 15', 15], ['top 6', 6], ['top 3', 3]] as const) if (x.rank <= n && !(k in f)) f[k] = age; } }
  for (const x of ['M', 'W'] as const) { const t = totals(g, 'WC', x).slice(0, 30); t.forEach((z, i) => { best[z.id] = Math.min(best[z.id] ?? 99, i + 1); }); if (s > 4) { const A = t.map(z => ageOf(g.athletes[z.id], g.season)); top30.push(...A); u23.push(A.filter(a => a <= 22).length); pods.push(...A.slice(0, 3)); } }
  if (s % 4 === 3) ages('season ' + g.season); toDraft(g, LEG); draftOn(g, true); econ.autoSummer?.(g); summer(); }
function summer() { const e = econ as any; for (const a of e.expiring(g, g.me)) e.resign(g, a.id, 2); e.openMarket(g); while (g.wave <= e.WAVES) e.runWave(g); e.fill(g, g.me); nextSeason(g, LEG); if (g.phase !== 'season') throw Error('stuck in ' + g.phase); }
const real: any = { 6: [20.7, 21.2, 21.7, 22.8, 23.7], 15: [21.5, 22.1, 23.6, 24.6, 25.8], 30: [22.1, 22.8, 24.4, 25.4, 26.0] };
for (const [lo, hi] of [[1, 6], [7, 15], [16, 30]]) { const xs = Object.keys(best).filter(id => !born0.has(id) && best[id] >= lo && best[id] <= hi && g.athletes[id]?.car.length >= 5); console.log(`career best ${lo}-${hi}: n ${xs.length}`, ['debut', 'top 40', 'top 15', 'top 6', 'top 3'].map((k, i) => { const v = xs.map(id => first[id]?.[k]).filter(z => z != null) as number[]; return `${k} ${v.length ? (v.reduce((a, b) => a + b, 0) / v.length).toFixed(1) : '–'} (${real[hi][i]})`; }).join(', ')); }
console.log('World Cup top 30: mean age', (top30.reduce((a, b) => a + b, 0) / top30.length).toFixed(1), 'aged 22 or younger', (u23.reduce((a, b) => a + b, 0) / u23.length).toFixed(1), 'overall top three: median age', med(pods));
void Y;
