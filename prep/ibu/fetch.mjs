// Downloads every individual race since 1985–86 from the IBU data centre (biathlonresults.com) → data/ibu-races.json.gz
// node prep/ibu/fetch.mjs [first season, default 1986]   – needs access to www.biathlonresults.com
import { writeFileSync, mkdirSync } from 'fs';
import { gzipSync } from 'zlib';
const API = 'https://www.biathlonresults.com/modules/sportapi/api/', FIRST = +(process.argv[2] ?? 1986);
const get = async p => { for (let k = 0; k < 4; k++) { try { const r = await fetch(API + p); if (r.ok) return await r.json(); if (r.status === 404) return null; } catch { /* again */ } await new Promise(z => setTimeout(z, 800 * (k + 1))); } throw new Error('failed: ' + p); };
const sec = t => (t && /^[+\d:.]+$/.test(t.trim()) ? t.replace('+', '').trim().split(':').map(Number).reduce((a, b) => a * 60 + b, 0) : null);
const pool = async (xs, n, f) => { let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < xs.length) await f(xs[i++]); })); };
const ends = s => { const a = +s.slice(0, 2); return (a > 50 ? 1900 : 2000) + a + 1; };
const LEVELS = [[1, 0], [2, 2015], [3, 2021]];                    // World Cup always; IBU Cup and Junior Cup from these seasons
const now = new Date(), last = now.getFullYear() + (now.getMonth() >= 7 ? 1 : 0);
const seasons = (await get('Seasons')).map(x => x.SeasonId).filter(s => ends(s) >= FIRST && ends(s) <= last);
const events = [], comps = [], races = [], names = {};
await pool(seasons.flatMap(s => LEVELS.filter(l => ends(s) >= l[1]).map(l => [s, l[0]])), 4, async ([s, l]) => { for (const e of (await get(`Events?SeasonId=${s}&Level=${l}`)) ?? []) if (e.EventId.startsWith('BT')) events.push({ s, l, e }); });
await pool(events, 4, async x => { for (const c of (await get('Competitions?EventId=' + x.e.EventId)) ?? []) if (['SP', 'IN', 'PU', 'MS', 'SI'].includes(c.DisciplineId) && c.StatusId === 11) comps.push({ ...x, c }); });
await pool(comps, 5, async ({ s, l, c }) => {
  const an = t => (c.HasAnalysis && ends(s) > 2000 ? get(`AnalyticResults?RaceId=${c.RaceId}&TypeId=${t}`) : null);
  const [r, cr, rg] = await Promise.all([get('Results?RaceId=' + c.RaceId), an('CRST'), an('RNGT')]);
  const map = q => new Map((q?.Results ?? []).map(x => [x.IBUId, sec(x.TotalTime)])), C = map(cr), R = map(rg), rows = [];
  for (const x of r?.Results ?? []) if (x.IBUId && !x.IsTeam) { names[x.IBUId] = [x.FamilyName, x.GivenName, x.Nat]; rows.push([x.IBUId, x.IRM ? 0 : +x.Rank || 0, sec(x.TotalTime), x.Shootings ?? '', C.get(x.IBUId) ?? null, R.get(x.IBUId) ?? null]); }
  races.push({ s: ends(s), l, id: c.RaceId, d: c.DisciplineId, g: c.catId.endsWith('M') ? 'M' : 'W', cat: c.catId, km: +c.km, pos: c.ShootingPositions, rows });
});
mkdirSync('data', { recursive: true });
writeFileSync('data/ibu-races.json.gz', gzipSync(JSON.stringify({ names, races })));
console.log(races.length, 'races,', Object.keys(names).length, 'athletes');
