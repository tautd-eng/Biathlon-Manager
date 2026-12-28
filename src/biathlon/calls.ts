// What an athlete decides for himself on the way to the range, in words.
import type { Call, Row } from './race';
/** Next to his name while he shoots. */
export const callWord = (c: Call) => (c.k === 'hunt' ? 'Risk' : c.q > 0 ? 'Fast' : 'Safe');
/** After the name: "Vittozzi …". */
export const callText = (c: Call, to = '') => ({ lead: `is in no hurry, ${c.s} s in hand`, hunt: `risks it: the podium is ${c.s} s away`, pack: `hurries to get away before ${to}`, skis: `takes the time: quicker on skis than ${to}`, gust: 'waits for the wind to drop', sure: `takes extra care after ${c.s} misses` })[c.k];
/** How it went. */
export const callEnd = (c: Call, x: Row) => { const m = x.miss[c.i]; return m ? `${m} ${m > 1 ? 'misses' : 'miss'}` : 'all five hit'; };
