// The 24 World Cup teams. Names and colours live only here, so they can be swapped in one place. No logos are used: every team has a crest drawn for this game.
import { type Kit, usual } from './kit';
export interface Brand { name: string; ini: string; color: string; color2: string; em: number; cut: number; fr?: number; or?: number; kit?: Kit }
export interface TeamDef extends Brand { tid: string; ink: string }
const LIST: [string, string, string, string, string, string][] = [   // id, name, name in older games, initials, main colour, second colour
  ['RBL', 'Red Bull', 'Red Bull', 'RB', '#17215c', '#ffc60a'], ['MON', 'Monster Energy', 'Monster Energy', 'ME', '#58b30f', '#14170f'], ['SAL', 'Coca-Cola', 'Salomon', 'CC', '#e5101d', '#ffffff'], ['FIS', 'DHL', 'Fischer', 'DH', '#ffb91a', '#d40a1c'],
  ['ROS', 'Fanta', 'Rossignol', 'FA', '#571c94', '#ff8a00'], ['MAD', 'Starbucks', 'Madshus', 'SB', '#0c5539', '#f3e9d2'], ['ATO', 'Ferrari', 'Atomic', 'FE', '#a80828', '#ffd91a'], ['SWX', 'Pepsi', 'Swix', 'PE', '#0c47cf', '#ff3347'],
  ['VIE', 'Amazon', 'Viessmann', 'AM', '#9a6230', '#16202b'], ['AUD', 'Audi', 'Audi', 'AU', '#565e67', '#e8202c'], ['GAR', 'Google', 'Garmin', 'GO', '#f8fafc', '#2f74ee'], ['SUU', 'Mercedes', 'Suunto', 'MB', '#00a08f', '#cfd8de'],
  ['HEL', 'Netflix', 'Helly Hansen', 'NF', '#6d0a18', '#ff2a36'], ['MIL', 'Milka', 'Milka', 'MI', '#a47ce0', '#ffffff'], ['LID', 'Lidl', 'Lidl', 'LI', '#1a97ee', '#ffe100'], ['HUS', 'Samsung', 'Husqvarna', 'SA', '#b5d3ff', '#14289c'],
  ['ADI', 'Adidas', 'Adidas', 'AD', '#15181c', '#ffffff'], ['CRA', 'Nike', 'Craft', 'NI', '#d0ff1a', '#111411'], ['ODL', 'T-Mobile', 'Odlo', 'TM', '#e8178a', '#ffffff'], ['LEK', 'LEGO', 'Leki', 'LE', '#ff6a1f', '#ffe04a'],
  ['BMW', 'BMW', 'BMW', 'BM', '#5f7fa3', '#ffffff'], ['HOR', 'Spotify', 'Hörmann', 'SP', '#6ee7b0', '#101412'], ['VOL', 'Tesla', 'Volvo', 'TE', '#b9b4ab', '#c8102e'], ['POL', 'GoPro', 'Polar', 'GP', '#17c3e6', '#10151d'],
];
/** What makes every team unlike the others: mark and frame of the crest (crests.tsx), pattern of the suit, trousers and hat. The colours above were set apart by measuring how alike they look;
 *  no two teams of the usual league share a main colour or a pattern. */
const STYLE: Record<string, [mark: number, frame: number, cut: number, kit: Kit]> = {
  RBL: [27, 0, 0, { q: 'A', hc: 'B' }], MON: [1, 2, 11, {}], SAL: [28, 1, 4, { q: 'B' }], FIS: [33, 5, 3, { q: 'B', hc: 'B' }],
  ROS: [29, 9, 2, { q: 'B' }], MAD: [30, 1, 0, { q: 'B' }], ATO: [31, 0, 1, { q: 'A', hc: 'B' }], SWX: [32, 9, 1, { q: 'A', hc: 'B' }],
  VIE: [26, 3, 5, { q: 'B' }], AUD: [34, 6, 9, { q: 'A' }], GAR: [35, 1, 15, { q: 'A', hc: 'B' }], SUU: [48, 4, 13, { q: 'A' }],
  HEL: [47, 7, 2, { q: 'A' }], MIL: [38, 0, 8, { q: 'A', hc: 'B' }], LID: [24, 5, 14, { q: 'B' }], HUS: [39, 6, 12, { q: 'A', hc: 'B' }],
  ADI: [40, 2, 6, { hc: 'B' }], CRA: [41, 3, 7, { q: 'A' }], ODL: [42, 7, 13, { q: 'A' }], LEK: [43, 0, 10, { q: '#1553c4', hc: 'B' }],
  BMW: [44, 4, 5, { q: '#1b2f5c' }], HOR: [45, 2, 14, {}], VOL: [46, 6, 3, { q: 'A', hc: 'B' }], POL: [25, 5, 12, {}],
};
const light = (x: string) => { const n = parseInt(x.slice(1), 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; };
/** Dark or white letters on this colour. */
export const inkOn = (c: string) => (light(c) > 0.56 ? '#111111' : '#ffffff');
const base = (i: number): TeamDef => { const [tid, name, , ini, color, color2] = LIST[i]; return { tid, name, ini, color, color2, em: STYLE[tid][0], fr: STYLE[tid][1], or: 0, cut: STYLE[tid][2], kit: { ...usual(i), ...STYLE[tid][3] }, ink: inkOn(color) }; };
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
