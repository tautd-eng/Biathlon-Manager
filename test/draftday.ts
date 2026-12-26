// bun test/draftday.ts [seasons] – swaps on draft day: how many, are they fair, what do I get offered, does the draft stay whole.
import { readFileSync } from 'node:fs';
import { draftOn, name, newGame, nextSeason, onClock, pick, runNext, squad, toDraft } from '../src/biathlon/game';
import { parseAthletes, parseLegends, returners } from '../src/biathlon/model';
import * as E from '../src/biathlon/econ';
const A = parseAthletes(readFileSync('data/athletes-2027.csv', 'utf8')), LG = returners(parseLegends(readFileSync('data/legends.csv', 'utf8')), A), g = newGame(A, 'RBL', 31); let ups = 0, off = 0, took = 0, turns = 0, ms = 0; const ex: string[] = [];
for (let s = 0; s < +(process.argv[2] ?? 8); s++) { while (runNext(g)); { const t = g.picks.filter(p => p.s === g.season && p.round === 1), w = t.find(p => p.orig === ['FIS', 'ODL', 'SUU', 'HEL', 'MAD', 'LEK', 'VIE', 'ATO'][s % 8]); if (w) w.owner = g.me; }
  toDraft(g, LG); const n0 = g.newsN; let guard = 0;
  while (onClock(g) && guard++ < 200) { if (onClock(g)!.tid === g.me) { turns++; off += g.offers.length; const o = g.offers[0], n = onClock(g)!.n; if (o && took < 6) { const before = E.gainOf(g, g.me, o.wants, o.gives); if (!E.doTrade(g, o.from, g.me, o.gives, o.wants)) console.log('BAD offer cannot be taken'); else { took++; if (ex.length < 6) ex.push(`mine at ${n}: ${o.gives.map(k => E.assetName(g, k)).join(' + ')} (worth to me ${before.toFixed(3)})`); if (onClock(g)!.tid !== o.from) console.log('BAD clock'); } g.offers = []; } } const t = performance.now(); pick(g); ms = Math.max(ms, performance.now() - t); }
  ups += g.news.filter(z => z.n > n0 && / move up to number /.test(z.t)).length; if (!s || s === 3) ex.push(...g.news.filter(z => z.n > n0 && / move up to number /.test(z.t)).slice(0, 2).map(z => z.t));
  const d = g.past.at(-1)!.draft!; if (new Set(d.map(p => p.id)).size !== d.length || d.some(p => !p.id)) console.log('BAD draft', d.length); if (onClock(g)) console.log('BAD stuck');
  E.aiContracts(g, g.me); E.openMarket(g); for (let i = 0; i < E.WAVES; i++) E.runWave(g, true); E.fill(g, g.me); nextSeason(g, LG); }
console.log(`swaps between computer teams per draft ${(ups / +(process.argv[2] ?? 8)).toFixed(1)}; my turns ${turns}, offers ${off}, taken ${took}; slowest pick ${ms.toFixed(0)} ms`); console.log(ex.join('\n')); void draftOn; void name; void squad;
