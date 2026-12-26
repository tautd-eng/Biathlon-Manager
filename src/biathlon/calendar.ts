// The race calendar. 2026–27 is the real programme; 2027–28 to 2029–30 are the IBU's planned venues and weeks.
import type { G } from './model';
import type { Disc } from './race';
export type Lvl = 'WC' | 'IBU' | 'WCH' | 'OG' | 'STAR';
export interface RaceDef { n: number; ev: string; lvl: Lvl; place: string; nat: string; date: string; d: Disc; g: G | 'X' }
type Ev = [string, string, string];
const REAL27: Ev[] = [
  ['Kontiolahti', 'FIN', '1126 M IN,1127 W IN,1128 X MX,1128 X SX,1129 M SP,1129 W SP'], ['Hochfilzen', 'AUT', '1204 M SP,1204 W SP,1205 M PU,1205 W PU,1206 M RL,1206 W RL'],
  ['Le Grand-Bornand', 'FRA', '1210 W SP,1211 M SP,1212 M PU,1212 W PU,1213 M MS,1213 W MS'], ['Pokljuka', 'SLO', '0102 M SP,0102 W SP,0103 M RL,0103 W RL'],
  ['Ruhpolding', 'GER', '0106 W RL,0107 M RL,0108 W SP,0109 M SP,0110 M PU,0110 W PU'], ['Antholz-Anterselva', 'ITA', '0114 M IN,0115 W IN,0116 X MX,0116 X SX,0117 M MS,0117 W MS'],
  ['Nové Město', 'CZE', '0121 W SP,0122 M SP,0123 M RL,0123 W MS,0124 M MS,0124 W RL'], ['Oberhof', 'GER', '0304 M SP,0305 W SP,0306 M PU,0306 W PU,0307 M RL,0307 W RL'],
  ['Östersund', 'SWE', '0311 W IN,0312 M IN,0313 X MX,0313 X SX,0314 M MS,0314 W MS'], ['Oslo Holmenkollen', 'NOR', '0318 M SP,0319 W SP,0320 M PU,0320 W PU,0321 M MS,0321 W MS'],
];
const BIG27: Ev = ['Otepää', 'EST', '0210 X MX,0212 M SP,0213 W SP,0214 M PU,0214 W PU,0216 X SX,0217 M IN,0218 W IN,0219 M RL,0220 W RL,0221 M MS,0221 W MS'];
const IBU: Ev[] = [
  ['Idre Fjäll', 'SWE', '1126 M SP,1126 W SP,1128 M SP,1128 W SP,1129 M PU,1129 W PU'], ['Sjusjøen', 'NOR', '1203 M SI,1203 W SI,1204 M SP,1204 W SP,1205 M MS,1205 W MS'],
  ['Obertilliach', 'AUT', '1217 M SP,1217 W SP,1219 M MS,1219 W MS'], ['Arber', 'GER', '0107 M SI,0107 W SI,0109 M SP,0109 W SP,0110 M PU,0110 W PU'],
  ['Goms', 'SUI', '0116 M SP,0116 W SP,0117 M MS,0117 W MS'], ['Pokljuka', 'SLO', '0205 M SP,0205 W SP,0206 M PU,0206 W PU'],
  ['Ridnaun', 'ITA', '0304 M SI,0304 W SI,0306 M SP,0306 W SP,0307 M MS,0307 W MS'], ['Martell', 'ITA', '0312 M SP,0312 W SP,0313 M PU,0313 W PU'],
];
/** place, nation, first day of the event week */
const V: Record<string, string> = { Östersund: 'SWE', Kontiolahti: 'FIN', Otepää: 'EST', Lenzerheide: 'SUI', Ruhpolding: 'GER', 'Antholz-Anterselva': 'ITA', Hochfilzen: 'AUT', Oberhof: 'GER', 'Nové Město': 'CZE', 'Oslo Holmenkollen': 'NOR', 'Le Grand-Bornand': 'FRA', Pokljuka: 'SLO', 'Soldier Hollow': 'USA', Canmore: 'CAN', 'French Alps': 'FRA' };
interface Plan { wc: string; big: [string, string]; og?: boolean }
const PLANS: Plan[] = [
  { wc: 'Östersund 1126,Kontiolahti 1207,Otepää 1214,Lenzerheide 0104,Ruhpolding 0111,Antholz-Anterselva 0118,Oberhof 0229,Nové Město 0307,Oslo Holmenkollen 0314', big: ['Hochfilzen', '0207'] },
  { wc: 'Östersund 1121,Hochfilzen 1128,Le Grand-Bornand 1205,Pokljuka 1228,Nové Město 0102,Ruhpolding 0109,Antholz-Anterselva 0116,Oberhof 0220,Soldier Hollow 0306,Canmore 0313', big: ['Oslo Holmenkollen', '0205'] },
  { wc: 'Östersund 1123,Hochfilzen 1204,Pokljuka 1211,Nové Město 0101,Ruhpolding 0108,Antholz-Anterselva 0115,Lenzerheide 0226,Oberhof 0305,Oslo Holmenkollen 0312', big: ['French Alps', '0202'], og: true },
];
/** After the planned years: a rotation of these hosts (every fourth winter from 2030 is Olympic). */
const HOSTS = ['Ruhpolding', 'Kontiolahti', 'Antholz-Anterselva', 'Nové Město', 'Östersund', 'Pokljuka', 'Le Grand-Bornand', 'Oberhof', 'Lenzerheide'], OG_HOSTS = ['Soldier Hollow', 'Lenzerheide', 'Östersund', 'Antholz-Anterselva', 'Canmore'];
// day offset, class, discipline
const T: Record<string, string> = { A: '0 M IN,1 W IN,2 X MX,2 X SX,3 M SP,3 W SP', B: '0 M SP,1 W SP,2 M PU,2 W PU,3 M RL,3 W RL', C: '0 W SP,1 M SP,2 M PU,2 W PU,3 M MS,3 W MS', D: '0 W SP,1 M SP,2 M RL,2 W MS,3 M MS,3 W RL', E: '0 W IN,1 M IN,2 X MX,2 X SX,3 M MS,3 W MS' };
const WCH_T = '0 X MX,2 M SP,3 W SP,4 M PU,4 W PU,6 X SX,7 M IN,8 W IN,9 M RL,10 W RL,11 M MS,11 W MS', OG_T = '0 X MX,2 M IN,3 W IN,5 M SP,6 W SP,7 M PU,7 W PU,9 M RL,10 W RL,12 M MS,13 W MS';
export function calendar(season: number, star = true): RaceDef[] {
  const out: RaceDef[] = [], iso = (md: string) => `${+md.slice(0, 2) > 7 ? season - 1 : season}-${md.slice(0, 2)}-${md.slice(2, 4)}`;
  const put = (lvl: Lvl, place: string, nat: string, prog: [string, string][]) => { const ev = `${lvl}:${place}:${prog[0][0]}`; for (const [date, r] of prog) { const [g, d] = r.split(' '); out.push({ n: 0, ev, lvl, place, nat, date, d: d as Disc, g: g as any }); } };
  const fixed = (lvl: Lvl, e: Ev) => put(lvl, e[0], e[1], e[2].split(',').map(x => [iso(x), x.slice(5)]));
  const week = (lvl: Lvl, place: string, md: string, t: string, dow: number) => {
    const md2 = md === '0229' && season % 4 ? '0228' : md, d0 = new Date(iso(md2) + 'T12:00Z'); while (d0.getUTCDay() !== dow) d0.setUTCDate(d0.getUTCDate() + 1);
    put(lvl, place, V[place], t.split(',').map(x => { const [o, ...r] = x.split(' '), d = new Date(d0); d.setUTCDate(d.getUTCDate() + +o); return [d.toISOString().slice(0, 10), r.join(' ')]; }));
  };
  if (season === 2027) { REAL27.forEach(e => fixed('WC', e)); fixed('WCH', BIG27); }
  else {
    const i = season - 2028, og = season % 4 === 2, p = PLANS[i] ?? PLANS[og ? 2 : i % 2];
    let host = p.big[0]; if (i > 2) host = og ? OG_HOSTS[((season - 2034) / 4) % OG_HOSTS.length] : HOSTS[i % HOSTS.length];
    const wc = p.wc.split(',').map(x => [x.slice(0, -5), x.slice(-4)]).filter(x => x[0] !== host);
    const late = [2, 3].some(d => new Date(`${season}-01-0${d}T12:00Z`).getUTCDay() === 4);   // then the week of 28 December would be the same as that of 2 January
    wc.forEach(([pl, md], k) => week('WC', pl, md === '1228' && late ? '1214' : md, T[k === wc.length - 1 ? 'C' : 'ABCDBECBEB'[k]], 4));
    week(og ? 'OG' : 'WCH', host, p.big[1], og ? OG_T : WCH_T, og ? 6 : 3);
  }
  IBU.forEach(e => fixed('IBU', e));
  if (star) { const d = `${season - 1}-12-${season === 2027 ? 30 : out.some(r => r.date === `${season - 1}-12-28`) ? 27 : 28}`; put('STAR', 'Schalke', 'GER', [[d, 'X TM'], [d, 'X TP']]); }   // the World Team Challenge, no points
  out.sort((a, b) => a.date.localeCompare(b.date)); out.forEach((r, i) => { r.n = i; });
  return out;
}
