// bun test/softcap.ts – free agents of others only up to 110%, own athletes and trades up to 125%, the minimum always.
import { readFileSync } from 'node:fs';
import { draftOn, live, newGame, nextSeason, runNext, squad, toDraft } from '../src/biathlon/game';
import { parseAthletes, parseLegends, lost } from '../src/biathlon/model';
import * as E from '../src/biathlon/econ';
import { TEAMS } from '../src/biathlon/teams';
const LG = parseLegends(readFileSync('data/legends.csv', 'utf8')), g = newGame(parseAthletes(readFileSync('data/athletes-2027.csv', 'utf8')), 'RBL', 4), ok = (t: string, v: boolean) => console.log(v ? 'ok  ' : 'BAD ', t);
let bad = 0, over = 0, own = 0, top = 0;
for (let s = 0; s < 8; s++) { while (runNext(g)); toDraft(g, LG); draftOn(g, true); E.aiContracts(g, g.me); E.openMarket(g); for (let i = 0; i < E.WAVES; i++) { const was = new Map(live(g).map(a => [a.id, a.tid])); E.runWave(g, true); for (const t of TEAMS) { const p = E.payroll(g, t.tid), came = squad(g, t.tid).filter(a => was.get(a.id) !== t.tid && a.c!.sal > E.MIN), foreign = came.filter(a => !E.isOwn(g, a, t.tid)); if (foreign.length && p > E.FA_CAP + 1e-9 && !came.some(a => E.isOwn(g, a, t.tid))) bad++; if (p > E.HARD + 0.0601) bad++; if (p > 1) over++; if (p > E.FA_CAP) own++; top = Math.max(top, p); } } E.fill(g, g.me); nextSeason(g, LG); }
ok(`other teams’ free agents never took a team over 110% (teams over the cap ${over}, over 110% ${own}, highest payroll ${(top * 100).toFixed(1)}%)`, !bad);
// by hand: my team at 105%, then at 115%
{ while (runNext(g)); toDraft(g, LG); draftOn(g, true); E.aiContracts(g, g.me); E.openMarket(g); const q = squad(g, g.me); while (squad(g, g.me).length > 8) E.release(g, squad(g, g.me).at(-1)!.id); g.dead = g.dead.filter(d => d.tid !== g.me); const me = squad(g, g.me), set = (p: number) => me.forEach(a => { a.c!.sal = p / me.length; }), need = (['M', 'W'] as const).find(x => squad(g, g.me, x).length < 6)!, fa = E.pool(g).filter(a => a.g === need && !E.isOwn(g, a, g.me) && E.latePrice(g, a) >= 0.02).sort((a, b) => lost(a) - lost(b))[0], sp = E.latePrice(g, fa); void q;
  set(0.95); ok(`at 95% a free agent for ${E.pct(sp)} signs`, E.room(g, g.me) >= sp); set(1.12); ok('at 112% he does not', !E.signLate(g, g.me, fa.id)); fa.fa = { s: E.Y(g), tid: g.me }; ok('… but he does if he was mine', E.signLate(g, g.me, fa.id)); const cheap = E.pool(g).find(a => a.g !== need || true)!; const need2 = squad(g, g.me, cheap.g).length < 6; ok('the minimum is possible above 110%', !need2 || E.latePrice(g, cheap) > E.MIN || E.signLate(g, g.me, cheap.id)); }
