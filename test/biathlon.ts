// bun test/biathlon.ts [seasons] – does a simulated World Cup look like the real ones of 2022–2026?
import { readFileSync } from 'fs';
import { parseAthletes, lost } from '../src/biathlon/model';
import { newSeason, runNext, totals, teamTable } from '../src/biathlon/season';
import { DISC } from '../src/biathlon/race';
const N = +(process.argv[2] ?? 200), all = parseAthletes(readFileSync('data/athletes-2027.csv', 'utf8'));
const avg = (a: number[]) => a.reduce((s, x) => s + x, 0) / a.length;
const R: any = {}; const push = (k: string, v: number) => (R[k] ??= []).push(v); const champ: any = { M: {}, W: {} };
for (let i = 0; i < N; i++) {
  const s = newSeason(all, 1000 + i); while (runNext(s));
  for (const g of ['M', 'W'] as const) {
    const rs = s.done.filter(r => r.def.lvl === 'WC' && r.def.g === g && !DISC[r.def.d].rel), w: any = {};
    for (const r of rs) { w[r.rows[0].id] = (w[r.rows[0].id] ?? 0) + 1; push(g + ' ' + r.def.d + ' time', r.rows[0].t / 60); if (r.def.d === 'SP') { push(g + ' gap10', r.rows[9].t - r.rows[0].t); push(g + ' gap30', r.rows[29].t - r.rows[0].t); push(g + ' winner misses', r.rows[0].miss.reduce((a, b) => a + b, 0)); } }
    push(g + ' winners', Object.keys(w).length); push(g + ' most wins', Math.max(...Object.values(w) as number[]));
    const c = s.athletes[totals(s, 'WC', g)[0].id].last; champ[g][c] = (champ[g][c] ?? 0) + 1;
  }
  const t = teamTable(s); push('team 1st/last', t[0].pts / t[15].pts);
  push('squads', Math.max(...t.map(x => Math.abs(Object.values(s.athletes).filter(a => a.tid === x.tid).length - 12))));
}
for (const k of Object.keys(R).sort()) console.log(k.padEnd(18), avg(R[k]).toFixed(1));
for (const g of ['M', 'W']) console.log(g, 'champions', Object.entries(champ[g]).sort((a: any, b: any) => b[1] - a[1]).slice(0, 7).map(x => x.join(' ')).join(', '));
