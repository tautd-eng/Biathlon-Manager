// bun test/drama.ts – what happens in the races, against what is known: misses by shot in the last bout (Lindner 2017: top ten 11.3 10.5 12.7 13.2 14.6 in pursuits, 10.6 11.8 10.2 10.6 15.4 in mass starts), hit rates 85.3 / 79.8 of the field.
import { readFileSync } from 'fs';
import { parseAthletes } from '../src/biathlon/model';
import { newGame, runNext } from '../src/biathlon/game';
const hit = { P: [0, 0], S: [0, 0] }, by: any = {}, ev: any = {}, lead: any = { lead: [0, 0, 0, 0], other: [0, 0, 0, 0] }, home = [0, 0, 0, 0]; let races = 0, starts = 0, meltdown = 0, lastBouts = 0, walls: number[] = [], held = 0, led = 0;
for (let seed = 1; seed <= +(process.argv[2] ?? 6); seed++) { const g = newGame(parseAthletes(readFileSync('data/athletes-2027.csv', 'utf8')), 'RBL', seed); let r;
  while ((r = runNext(g))) { if (r.def.lvl === 'IBU') continue; races++; starts += r.rows.length; const pos = { SP: 'PS', PU: 'PPSS', IN: 'PSPS', SI: 'PSPS', MS: 'PPSS' }[r.def.d as string];
    for (const x of r.rows) for (const e of x.d!.e ?? []) { ev[e.k] = (ev[e.k] ?? 0) + 1; if (e.k === 'wall') walls.push(e.s); }
    if (!pos) continue; for (const x of r.rows) x.d!.s.forEach((s, i) => { const h = hit[pos[i] as 'P']; h[0] += s.split('').filter(c => c === '1').length; h[1] += 5; });
    if (r.def.d !== 'PU' && r.def.d !== 'MS') continue; const n = 3, before = [...r.rows].sort((a, b) => (a.split[n - 1] + a.d!.l[n]) - (b.split[n - 1] + b.d!.l[n])).slice(0, 10); led++; if (before[0].rank === 1) held++;
    before.forEach((x, i) => { const s = x.d!.s[n], o = (by[r.def.d] ??= [[0, 0, 0, 0, 0], 0]); o[1]++; for (let k = 0; k < 5; k++) if (s[k] === '0') o[0][k]++; const L = i === 0 ? lead.lead : lead.other; L[1]++; L[0] += s.split('0').length - 1; if (s.slice(0, 4) === '1111') { L[3]++; if (s[4] === '0') L[2]++; } lastBouts++; if (s.split('0').length - 1 >= 3) meltdown++; }); } }
const pc = (a: number, b: number) => (100 * a / b).toFixed(1); console.log('hits prone', pc(...(hit.P as [number, number])), 'standing', pc(...(hit.S as [number, number])), '(85.3 / 79.8)');
for (const [d, o] of Object.entries(by) as any) console.log(d, 'last bout, top ten, missed by shot', o[0].map((x: number) => pc(x, o[1])).join(' '));
console.log('leader misses in the last bout', (lead.lead[0] / lead.lead[1]).toFixed(2), 'the next nine', (lead.other[0] / lead.other[1]).toFixed(2), '| last shot after four hits missed: leader', pc(lead.lead[2], lead.lead[3]), 'others', pc(lead.other[2], lead.other[3]));
console.log('leader into the last bout wins', pc(held, led), '% | three or more misses', pc(meltdown, lastBouts), '%'); console.log('per 100 starts', Object.entries(ev).map(([k, v]: any) => k + ' ' + (100 * v / starts).toFixed(2)).join(', '), '| races', races, '| wall costs, median', walls.sort((a, b) => a - b)[walls.length >> 1]);
