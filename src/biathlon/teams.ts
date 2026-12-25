// The 24 World Cup teams. Names and colours live only here, so they can be swapped in one place. No logos are used.
export interface TeamDef { tid: string; name: string; color: string; color2: string; ink: string }
const SECOND: Record<string, string> = {'RBL': '#f2b705', 'MON': '#15180f', 'SAL': '#ffffff', 'FIS': '#1a1a1a', 'ROS': '#1d2f6f', 'MAD': '#d8f3f0', 'ATO': '#f4d9d0', 'SWX': '#e63946', 'VIE': '#3a3f45', 'AUD': '#d7262b', 'GAR': '#0b1d2b', 'SUU': '#ff5a36', 'HEL': '#f3f3f3', 'MIL': '#f6eaff', 'LID': '#ffd500', 'HUS': '#ff9f1c', 'ADI': '#e9edf2', 'CRA': '#1f2a37', 'ODL': '#ffd1ea', 'LEK': '#2a2d34', 'BMW': '#e8eef5', 'HOR': '#ffcc00', 'VOL': '#c9d4df', 'POL': '#ffffff'};
export const TEAMS: TeamDef[] = ([
  ['RBL', 'Red Bull', '#1b2a6b'], ['MON', 'Monster Energy', '#5fae1f'], ['SAL', 'Salomon', '#c8102e'], ['FIS', 'Fischer', '#e0b400'],
  ['ROS', 'Rossignol', '#d9552b'], ['MAD', 'Madshus', '#0f7d8c'], ['ATO', 'Atomic', '#a3182f'], ['SWX', 'Swix', '#2456a6'],
  ['VIE', 'Viessmann', '#e8501e'], ['AUD', 'Audi', '#5b6470'], ['GAR', 'Garmin', '#1583c7'], ['SUU', 'Suunto', '#3b4a57'],
  ['HEL', 'Helly Hansen', '#8f1d2c'], ['MIL', 'Milka', '#7a5bb0'], ['LID', 'Lidl', '#1c60ad'], ['HUS', 'Husqvarna', '#24407a'],
  ['ADI', 'Adidas', '#2b2f36'], ['CRA', 'Craft', '#b3541e'], ['ODL', 'Odlo', '#a02070'], ['LEK', 'Leki', '#c23b22'],
  ['BMW', 'BMW', '#2f6fb0'], ['HOR', 'Hörmann', '#17508a'], ['VOL', 'Volvo', '#44576d'], ['POL', 'Polar', '#7d1f2f'],
] as const).map(([tid, name, color]) => ({ tid, name, color, color2: SECOND[tid], ink: tid === 'FIS' || tid === 'MON' ? '#111' : '#fff' }));
export const SQUAD = 6;    // men and women each: four race, two are the reserves
export const START = 4;
export const ROUNDS = 3;   // of the draft, men and women in one pool
