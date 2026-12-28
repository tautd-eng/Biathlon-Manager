// What a team races with: rifle, skis, poles, boots, suit pattern, what they wear on the head and in the face. It is all looks, nobody gets faster by it.
/** A colour: A and B are the team's own two, everything else is written out. */
export type Tint = string;
export interface Kit { /** rifle, skis, poles, boots: the design and its colour */ r?: [number, Tint]; s?: [number, Tint]; p?: [number, Tint]; b?: [number, Tint]; /** on the head */ h?: number; /** colour of the glasses, 0 = everybody his own */ l?: number; gl?: Tint; /** in the face */ f?: number; ft?: Tint; /** colour of the trousers (black when left out) and of what is on the head */ q?: Tint; hc?: Tint }
export const CUTS = ['Yoke', 'Sash', 'Facets', 'Band', 'Stripes', 'Chevron', 'Halves', 'Lightning', 'Nordic', 'Fade', 'Blocks', 'Slashes', 'Hoops', 'Checks', 'Waves', 'Confetti'];
export const BLACK = '#15191f';
export const RIFLES = ['Walnut', 'Birch', 'Laminate', 'Carbon', 'Painted', 'Snow camo', 'Shards', 'Flames'];
export const SKIS = ['Classic', 'Plain', 'Fade', 'Diagonal', 'Tips', 'Checkers', 'Shards', 'Lightning'];
export const POLES = ['Carbon', 'Plain', 'Candy cane', 'Fade', 'Two halves', 'Rings'];
export const BOOTS = ['Black', 'White', 'Plain', 'Two-tone', 'Speed lines', 'Carbon'];
export const HEADS = ['Everybody as they like', 'Hats', 'Headbands'];
export const FACES = ['None', 'War stripes', 'Tape', 'Crest on the cheek', 'Eye black', 'Half painted', 'Lightning', 'Snowflakes'];
export const LENSES: [string, string][] = [['Everybody as they like', ''], ['Orange', '#ff7a2a'], ['Red', '#d8452a'], ['Blue', '#2f7fd0'], ['Black', '#262a31'], ['Gold', '#d9ae35'], ['Green', '#2fae6d'], ['Violet', '#8a4fd0'], ['Silver', '#c3ccd6']];
export const tint = (b: { color: string; color2: string }, t: Tint | undefined, d: Tint = 'A') => { const v = t ?? d; return v === 'A' ? b.color : v === 'B' ? b.color2 : v; };
/** The usual teams, each with a set of its own. */
export const usual = (i: number): Kit => ({ r: [(i * 5 + 4) % 8, i % 3 ? 'A' : 'B'], s: [(i * 3 + 1) % 8, i % 4 === 2 ? 'B' : 'A'], p: [(i * 5 + (i >> 2)) % 6, i % 2 ? 'A' : 'B'], b: [(i * 7 + 1) % 6, i % 3 === 1 ? 'B' : 'A'], gl: i % 4 === 1 ? '#f1f4f7' : i % 4 === 3 ? 'A' : '#15191f' });
