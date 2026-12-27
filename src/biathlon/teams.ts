// The 24 World Cup teams. Names and colours live only here, so they can be swapped in one place. No logos are used: every team has a crest drawn for this game.
import { type Kit, usual } from './kit';
export interface Brand { name: string; ini: string; color: string; color2: string; em: number; cut: number; fr?: number; or?: number; kit?: Kit }
export interface TeamDef extends Brand { tid: string; ink: string }
const LIST: [string, string, string, string, string, string][] = [   // id, name, name in older games, initials, main colour, second colour
  ['RBL', 'Red Bull', 'Red Bull', 'RB', '#1b2a6b', '#f2b705'], ['MON', 'Monster Energy', 'Monster Energy', 'ME', '#5fae1f', '#15180f'], ['SAL', 'Coca-Cola', 'Salomon', 'CC', '#d3121f', '#ffffff'], ['FIS', 'DHL', 'Fischer', 'DH', '#f5c400', '#c4101f'],
  ['ROS', 'Fanta', 'Rossignol', 'FA', '#ee7a10', '#1f3f9a'], ['MAD', 'Starbucks', 'Madshus', 'SB', '#0b6b45', '#f1ece0'], ['ATO', 'Ferrari', 'Atomic', 'FE', '#a80d1a', '#ffd21f'], ['SWX', 'Pepsi', 'Swix', 'PE', '#12499e', '#e6334a'],
  ['VIE', 'Amazon', 'Viessmann', 'AM', '#263445', '#ff9a1f'], ['AUD', 'Audi', 'Audi', 'AU', '#5b6470', '#d7262b'], ['GAR', 'Google', 'Garmin', 'GO', '#eef1f5', '#3b78e7'], ['SUU', 'Mercedes', 'Suunto', 'MB', '#a9b3bb', '#0f9d92'],
  ['HEL', 'Netflix', 'Helly Hansen', 'NF', '#1a1416', '#e0121c'], ['MIL', 'Milka', 'Milka', 'MI', '#7a5bb0', '#f6eaff'], ['LID', 'Lidl', 'Lidl', 'LI', '#1c60ad', '#ffd500'], ['HUS', 'Samsung', 'Husqvarna', 'SA', '#2b3f9e', '#cfdcff'],
  ['ADI', 'Adidas', 'Adidas', 'AD', '#2b2f36', '#e9edf2'], ['CRA', 'Nike', 'Craft', 'NI', '#f4f3ef', '#ff5a13'], ['ODL', 'T-Mobile', 'Odlo', 'TM', '#d6156c', '#ffffff'], ['LEK', 'LEGO', 'Leki', 'LE', '#d8301f', '#ffd21c'],
  ['BMW', 'BMW', 'BMW', 'BM', '#2f7fc4', '#e8eef5'], ['HOR', 'Spotify', 'Hörmann', 'SP', '#1aa851', '#101412'], ['VOL', 'Tesla', 'Volvo', 'TE', '#c9ced4', '#b3122a'], ['POL', 'GoPro', 'Polar', 'GP', '#1597c9', '#10151d'],
];
/** Which mark (crests.tsx) and which frame each team wears, in the order of the list. */
const CREST: [number, number][] = [[27, 0], [1, 2], [28, 1], [26, 0], [29, 3], [30, 0], [31, 0], [32, 0], [33, 3], [34, 2], [35, 1], [36, 0], [37, 1], [38, 3], [24, 2], [39, 2], [40, 3], [41, 1], [42, 0], [43, 3], [44, 0], [45, 2], [46, 2], [25, 0]];
const ORN = [1, 1, 2, 0, 0, 2, 1, 1, 0, 0, 0, 2, 2, 0, 0, 0, 2, 0, 0, 1, 0, 0, 0, 0];   // crown 1, laurel 2
const light = (x: string) => { const n = parseInt(x.slice(1), 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; };
/** Dark or white letters on this colour. */
export const inkOn = (c: string) => (light(c) > 0.56 ? '#111111' : '#ffffff');
const base = (i: number): TeamDef => { const [tid, name, , ini, color, color2] = LIST[i]; return { tid, name, ini, color, color2, em: CREST[i][0], fr: CREST[i][1], or: ORN[i], cut: (i * 7 + (i >> 2)) % 10, kit: usual(i), ink: inkOn(color) }; };
/** All the teams there are. */
export const ALL: TeamDef[] = LIST.map((_, i) => base(i));
/** The teams of the league that is open now; which ones, and how many athletes they have, is decided when a game is made. */
export const TEAMS: TeamDef[] = [...ALL];
/** How a league is made: who is in it, how many women and men start for a team in a race, and how many it may have of each. */
export interface Form { t: string[]; start: number; squad: number; /** the highest salary: a quarter of the cap with 24 teams, less when the same stars are spread over fewer */ top?: number }
/** The leagues one can choose: always 96 at the start. The first one is the usual one; games from before there was a choice have the second. */
export const FORMS = [{ n: 16, start: 6, squad: 8, top: 0.18 }, { n: 24, start: 4, squad: 6, top: 0.25 }];
export const CLASSIC: Form = { t: ALL.map(t => t.tid), start: 4, squad: 6 };
/** Sixteen to begin with. */
export const USUAL = ['RBL', 'MON', 'SAL', 'FIS', 'SWX', 'VIE', 'AUD', 'GAR', 'SUU', 'HEL', 'MIL', 'LID', 'HUS', 'ADI', 'CRA', 'LEK'];
/** Men and women each: so many race, the others are the reserves. */
export let SQUAD = 6, START = 4, MAX = 0.25;
/** Sets everything to the league of this game. */
export function shape(f: Form = CLASSIC) { if (SQUAD === f.squad && START === f.start && MAX === (f.top ?? 0.25) && TEAMS.length === f.t.length && TEAMS.every(t => f.t.includes(t.tid))) return; SQUAD = f.squad; START = f.start; MAX = f.top ?? 0.25; TEAMS.splice(0, TEAMS.length, ...ALL.filter(t => f.t.includes(t.tid))); }
/** Small numbers in words. */
export const word = (n: number) => ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'][n] ?? String(n), Word = (n: number) => word(n)[0].toUpperCase() + word(n).slice(1);
/** Names the teams had before the big brands came, by id. */
export const FORMER: Record<string, string> = Object.fromEntries(LIST.map(l => [l[0], l[2]]));
const FORMER_COL: Record<string, [string, string]> = { SAL: ['#c8102e', '#ffffff'], FIS: ['#e0b400', '#1a1a1a'], ROS: ['#d9552b', '#1d2f6f'], MAD: ['#0f7d8c', '#d8f3f0'], ATO: ['#a3182f', '#f4d9d0'], SWX: ['#2456a6', '#e63946'], VIE: ['#e8501e', '#3a3f45'], GAR: ['#1583c7', '#0b1d2b'], SUU: ['#3b4a57', '#ff5a36'], HEL: ['#8f1d2c', '#f3f3f3'], HUS: ['#24407a', '#ff9f1c'], CRA: ['#b3541e', '#1f2a37'], ODL: ['#a02070', '#ffd1ea'], LEK: ['#c23b22', '#2a2d34'], HOR: ['#17508a', '#ffcc00'], VOL: ['#44576d', '#c9d4df'], POL: ['#7d1f2f', '#ffffff'] };
/** What a team looked like in an older game. */
export const former = (tid: string): Brand | null => { const c = FORMER_COL[tid], t = base(LIST.findIndex(l => l[0] === tid)); return c ? { name: FORMER[tid], ini: FORMER[tid].split(' ').map(w => w[0]).join('').padEnd(2, FORMER[tid][1]).slice(0, 2).toUpperCase(), color: c[0], color2: c[1], em: t.em, fr: t.fr, or: t.or, cut: t.cut } : null; };
/** The teams as this game knows them: the usual ones, and the ones somebody has made his own. Everything on the screen reads these objects. */
export function wear(own?: Record<string, Brand>) { ALL.forEach((t, i) => { Object.assign(t, base(i), own?.[t.tid] ?? {}); t.ink = inkOn(t.color); }); }
export const ROUNDS = 3;   // of the draft, men and women in one pool
