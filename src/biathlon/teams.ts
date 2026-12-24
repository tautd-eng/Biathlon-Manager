// The 16 World Cup teams. Names and colours live only here, so they can be swapped in one place. No logos are used.
export interface TeamDef { tid: string; name: string; color: string; ink: string }
export const TEAMS: TeamDef[] = ([
  ['RBL', 'Red Bull', '#1b2a6b'], ['MON', 'Monster Energy', '#5fae1f'], ['SAL', 'Salomon', '#c8102e'], ['FIS', 'Fischer', '#e0b400'],
  ['ROS', 'Rossignol', '#d9552b'], ['MAD', 'Madshus', '#0f7d8c'], ['ATO', 'Atomic', '#a3182f'], ['SWX', 'Swix', '#2456a6'],
  ['VIE', 'Viessmann', '#e8501e'], ['AUD', 'Audi', '#5b6470'], ['GAR', 'Garmin', '#1583c7'], ['SUU', 'Suunto', '#3b4a57'],
  ['HEL', 'Helly Hansen', '#8f1d2c'], ['MIL', 'Milka', '#7a5bb0'], ['LID', 'Lidl', '#1c60ad'], ['HUS', 'Husqvarna', '#24407a'],
] as const).map(([tid, name, color]) => ({ tid, name, color, ink: tid === 'FIS' || tid === 'MON' ? '#111' : '#fff' }));
export const SQUAD = 5;    // men and women each: four race, one is the reserve
export const ROUNDS = 3;   // of the draft, men and women in one pool
