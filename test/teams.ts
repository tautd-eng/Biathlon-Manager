// bun test/teams.ts [seasons] – every race of the main league is between the teams, and who is said to qualify does start.
import { readFileSync } from 'fs';
import { parseAthletes, parseLegends } from '../src/biathlon/model';
import { arrive, draftOn, newGame, nextMain, nextSeason, qualified, runNext, squad, starters, toDraft } from '../src/biathlon/game';
import { WAVES, aiContracts, fill, openMarket, runWave } from '../src/biathlon/econ';
import { DISC } from '../src/biathlon/race';
import { TEAMS } from '../src/biathlon/teams';
const g = newGame(parseAthletes(readFileSync('data/athletes-2027.csv', 'utf8')), 'MON', 6), leg = parseLegends(readFileSync('data/legends.csv', 'utf8')); let races = 0, big = 0, noTeam = 0, wrong = 0; const n: Record<string, number[]> = {}, gold: Record<string, number> = {};
for (let s = 0; s < +(process.argv[2] ?? 4); s++) {
  for (;;) { const d = nextMain(g); if (!d) break; arrive(g);
    const say = DISC[d.d].rel || d.lvl === 'STAR' ? null : new Set(TEAMS.flatMap(t => starters(g, t.tid, d.g as any)).filter(a => !qualified(g, a, d)).map(a => a.id)); void squad;
    const r = runNext(g)!; races++; if (d.lvl === 'WCH' || d.lvl === 'OG') { big++; (n[d.lvl + ' ' + d.d] ??= []).push(r.rows.length); gold[r.rows[0].tid!] = (gold[r.rows[0].tid!] ?? 0) + 1; }
    noTeam += r.rows.filter(x => !x.tid).length; if (say) { const ids = new Set(r.rows.map(x => x.id)); for (const t of TEAMS) for (const a of starters(g, t.tid, d.g as any)) if (say.has(a.id) !== ids.has(a.id)) wrong++; } }
  while (runNext(g)); toDraft(g, leg); draftOn(g, true); aiContracts(g, g.me); openMarket(g); for (let i = 0; i < WAVES; i++) runWave(g, true); fill(g, g.me); nextSeason(g, leg); }
console.log('races', races, 'at championships', big, JSON.stringify(n), '| rows without a team', noTeam, '| qualified said wrong', wrong, '| golds', JSON.stringify(gold));
