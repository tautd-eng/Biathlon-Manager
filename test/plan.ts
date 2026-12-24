// bun test/plan.ts – no lap may cross itself or come too close, at any venue and length; its length must be right.
import { planOf } from '../src/biathlon/world';
import { calendar } from '../src/biathlon/calendar';
import { DISC } from '../src/biathlon/race';
const seen = new Map<string, number>(); for (let y = 2027; y < 2040; y++) for (const r of calendar(y)) for (const g of ['M', 'W'] as const) { const D = DISC[r.d]; if (r.g !== 'X' && r.g !== g) continue; seen.set(r.place + '|' + Math.round((D.km[g] / (D.pos.length + 1)) * 1000), 0); }
let bad = 0, lo = 1e9; for (const k of seen.keys()) { const [p, m] = k.split('|'), q = planOf(p, +m); let l = 0, turn = 1e9; for (let i = 1; i <= q.N; i++) l += Math.hypot(q.X[i] - q.X[i - 1], q.Z[i] - q.Z[i - 1]); for (let i = 6; i < q.N - 6; i++) { const a = Math.hypot(q.X[i] - q.X[i - 6], q.Z[i] - q.Z[i - 6]), b = Math.hypot(q.X[i + 6] - q.X[i], q.Z[i + 6] - q.Z[i]), c = Math.hypot(q.X[i + 6] - q.X[i - 6], q.Z[i + 6] - q.Z[i - 6]), s = (a + b + c) / 2, A = Math.sqrt(Math.max(1e-9, s * (s - a) * (s - b) * (s - c))); turn = Math.min(turn, (a * b * c) / (4 * A)); } lo = Math.min(lo, q.gap); if (q.gap < 26 || Math.abs(l - +m) > 12 || turn < 16) { bad++; console.log(k, 'gap', q.gap.toFixed(0), 'length', l.toFixed(0), 'tightest turn', turn.toFixed(0)); } }
console.log(seen.size, 'laps, bad', bad, 'smallest gap', lo.toFixed(0));
