// bun test/tactics.ts – what fast and safe shooting is worth: the estimate shown to the player against simulated races.
import { readFileSync } from 'fs';
import { parseAthletes, ovr } from '../src/biathlon/model';
import { newGame, live, runNext, side, starters, cal } from '../src/biathlon/game';
import { solo, stageCost, Disc, Tempo } from '../src/biathlon/race';
import { Rng } from '../src/rng';
const g = newGame(parseAthletes(readFileSync('data/athletes-2027.csv', 'utf8')), 'RBL', 3), xs = live(g).filter(a => a.tid && a.g === 'M').sort((a, b) => b.prone + b.stand - a.prone - a.stand), pick = [xs[0], xs[60], xs.at(-1)!];
const T: Tempo[] = ['S', 'N', 'F'];
for (const d of ['SP', 'IN'] as Disc[]) for (const a of pick) { const est = T.map(t => stageCost(a, d, t)), sim = T.map(t => { const b = { ...a, tac: t === 'N' ? undefined : t } as any, rng = new Rng(5); let s = 0; const N = 6000; for (let i = 0; i < N; i++) { const r = solo([b], d, rng, { wind: 0, pace: 1 })[0]; s += r.t - r.ski; } return s / N; }); console.log(d, a.last.padEnd(16), 'estimate S-N, F-N', (est[0] - est[1]).toFixed(1), (est[2] - est[1]).toFixed(1), '| simulated', (sim[0] - sim[1]).toFixed(1), (sim[2] - sim[1]).toFixed(1)); }
const best: Record<string, number> = {}; for (const d of ['SP', 'IN', 'RL'] as Disc[]) for (const a of xs) { const b = d + T.reduce((p, q) => (stageCost(a, d, q) < stageCost(a, d, p) ? q : p)); best[b] = (best[b] ?? 0) + 1; } console.log('best way', best);
// my own relay line-up is used, a wrong one is not
while (cal(g)[g.next].d !== 'RL') runNext(g); const d = cal(g)[g.next], me = g.me, q = starters(g, me, d.g as any).slice(0, 4).map(a => a.id).reverse(); (g.order ??= {})['RL' + d.g] = q; const r = runNext(g)!; console.log('order used', JSON.stringify((r.rows.find(x => x.id === me) as any).legs) === JSON.stringify(q), '| wrong gender refused', side(starters(g, me, 'M'), 'RL', 'M', starters(g, me, 'W').map(a => a.id))?.every(a => a.g === 'M'));
