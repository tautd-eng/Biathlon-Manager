// The commentator: the browser's own English voice reads short sentences about what has just happened. Nothing is said that has not been seen.
const pick = <X,>(xs: X[]): X => xs[Math.floor(Math.random() * xs.length)];
export class Voice {
  private q: { s: string; p: number; t: number }[] = []; private v: SpeechSynthesisVoice | null = null; private busy = 0; private last = ''; lastAt = 0;
  static can = () => typeof speechSynthesis !== 'undefined';
  constructor() { const find = () => { const vs = speechSynthesis.getVoices(), en = vs.filter(v => /^en(-|_|$)/i.test(v.lang)); this.v = en.find(v => /natural|neural|premium|enhanced/i.test(v.name) && /GB/i.test(v.lang)) ?? en.find(v => /natural|neural|premium|enhanced/i.test(v.name)) ?? en.find(v => /GB/i.test(v.lang)) ?? en[0] ?? null; }; find(); speechSynthesis.addEventListener?.('voiceschanged', find); }
  /** p: how much it matters, 0–3. The most important thing goes first, stale news is dropped. */
  say(s: string, p = 1) { if (s === this.last) return; this.q.push({ s, p, t: performance.now() }); if (p >= 3 && this.busy < 3 && speechSynthesis.speaking) speechSynthesis.cancel(); this.run(); }
  run() { const now = performance.now(); this.q = this.q.filter(z => now - z.t < 2500 + z.p * 2500).sort((a, b) => b.p - a.p || a.t - b.t).slice(0, 4); if (speechSynthesis.speaking || speechSynthesis.pending) return; const n = this.q.shift(); if (!n) { this.busy = 0; return; }
    const u = new SpeechSynthesisUtterance(n.s); if (this.v) u.voice = this.v; u.lang = this.v?.lang ?? 'en-GB'; u.rate = n.p >= 3 ? 1.22 : 1.12; u.pitch = n.p >= 3 ? 1.12 : 1; u.volume = 1; this.busy = n.p; this.last = n.s; this.lastAt = now; u.onend = u.onerror = () => { this.busy = 0; this.lastAt = performance.now(); }; speechSynthesis.speak(u); }
  stop() { this.q = []; speechSynthesis.cancel(); }
}
const place = (n: number) => ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth'][n - 1] ?? `${n}th`;
/** What there is to say, in a few different ways. */
export const lines = {
  hello: (race: string, where: string, comp: string) => `Welcome to ${where}, and to the ${race} of the ${comp}.`,
  stars: (a: string, b: string) => pick([`Keep an eye on ${a} and ${b} today.`, `${a} and ${b} are among the favourites.`]),
  start: () => pick(['And they are on their way!', 'The race is on!', 'Off they go!']),
  clean: (n: string, pos: number) => pick([`Five out of five for ${n}!`, `${n} shoots clean${pos <= 3 ? ', and that is worth a lot' : ''}.`, `No mistake from ${n}.`]),
  miss: (n: string, k: number, loop: boolean) => (k === 1 ? pick([`One miss for ${n}.`, `${n} leaves one standing.`]) : pick([`${k} misses for ${n}, that hurts!`, `Oh no, ${k} mistakes from ${n}!`])) + (loop && k > 2 ? ' A long time on the penalty loop.' : ''),
  pass: (a: string, b: string, pos: number) => pos === 1 ? pick([`${a} takes the lead from ${b}!`, `And ${a} goes to the front!`]) : pick([`${a} goes past ${b}, into ${place(pos)}.`, `${b} cannot hold ${a}. That is ${place(pos)} place now.`]),
  clock: (n: string, pos: number, at: string) => pos === 1 ? pick([`Fastest time for ${n} at ${at}!`, `${n} leads at ${at}!`]) : `${n}, ${place(pos)} at ${at}.`,
  home: (n: string, pos: number, live: boolean) => pos === 1 ? (live ? pick([`${n} wins! What a race!`, `Victory for ${n}!`]) : `${n} takes the lead at the finish!`) : `${n} comes home ${place(pos)}${live ? '' : ' for now'}.`,
  won: (n: string) => `So it is official: ${n} is the winner.`,
  gap: (n: string, s: number) => (s < 2 ? pick([`It is very close at the front, nobody lets ${n} go.`, `They are all still together behind ${n}.`]) : pick([`${n} is ${Math.round(s)} seconds clear.`, `${Math.round(s)} seconds, that is the lead of ${n}.`])),
};
