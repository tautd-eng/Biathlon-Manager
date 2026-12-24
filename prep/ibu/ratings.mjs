// Real race results → ability of every athlete in every season.
// race: { s season (year it ends), l level (1 World Cup, 2 IBU Cup, 3 Junior Cup), d discipline, g 'M'|'W', pos 'PSPS'…,
//         rows: [id, rank (0 = did not finish), total s, "0+1", course s | null, range s | null][] }
const LOOP = 24, PRIOR_SHOTS = 60;
/** How much worse (logit; prone, standing) the average IBU Cup and Junior Cup field shoots than a World Cup field. */
const FIELD = { 1: [0, 0], 2: [-0.36, -0.37], 3: [-0.74, -0.63] };
const mean = a => a.reduce((s, x) => s + x, 0) / a.length;
const median = a => { const b = [...a].sort((x, y) => x - y); return b[b.length >> 1]; };
export const logit = p => Math.log(p / (1 - p));
const sigm = x => 1 / (1 + Math.exp(-x));
export const positions = r => r.pos || (r.d === 'SP' ? 'PS' : r.d === 'IN' || r.d === 'SI' ? 'PSPS' : 'PPSS');

/** Ski time of a row: the measured course time, or (older races) the total without the penalties. */
export function skiTime(r, x) {
  if (x[4]) return x[4];
  if (!x[2] || r.d === 'PU') return null;                       // a pursuit's total also holds the start gap
  const miss = String(x[3]).split('+').reduce((s, v) => s + (+v || 0), 0);
  return x[2] - miss * (r.d === 'IN' ? 60 : r.d === 'SI' ? 45 : LOOP);
}
/**
 * log time = how slow the race was + how slow the athlete is, solved together for one season and gender.
 * World Cup and IBU Cup races share athletes, so both levels land on one scale even though the fields differ.
 */
export function abilities(races, time) {
  const obs = [], byA = new Map();
  races.forEach((r, ri) => {
    const t = r.rows.map(x => [x[0], time(r, x)]).filter(x => x[1] > 0);
    if (t.length < 10) return;
    const m = median(t.map(x => Math.log(x[1])));
    for (const [id, v] of t) { const y = Math.log(v); if (y - m < 0.3 && y - m > -0.25) obs.push({ id, ri, y }); }
  });
  const R = new Map(), a = new Map();
  for (const o of obs) (byA.get(o.id) ?? byA.set(o.id, []).get(o.id)).push(o);
  const byR = new Map(); for (const o of obs) (byR.get(o.ri) ?? byR.set(o.ri, []).get(o.ri)).push(o);
  for (let it = 0; it < 40; it++) {
    for (const [ri, os] of byR) R.set(ri, median(os.map(o => o.y - (a.get(o.id) ?? 0))));
    for (const [id, os] of byA) a.set(id, os.reduce((s, o) => s + o.y - R.get(o.ri), 0) / (os.length + 0.5));
  }
  const top = [...a.entries()].filter(([id]) => byA.get(id).length >= 4).sort((x, y) => x[1] - y[1]).slice(0, 30).map(x => x[1]);
  const zero = top.length ? mean(top) : 0;                       // 0 = the average of the 30 best of that season
  return { a: new Map([...a].map(([k, v]) => [k, v - zero])), n: new Map([...byA].map(([k, v]) => [k, v.length])),
    res: obs.map(o => ({ id: o.id, ri: o.ri, e: o.y - R.get(o.ri) - a.get(o.id) })) };
}
/** Prone and standing hits: how much better (logit) than the field he shot against, pulled to average on few shots. */
export function shooting(races) {
  const out = new Map();
  for (const r of races) {
    const pos = positions(r), rows = r.rows.map(x => [x[0], String(x[3]).split('+').map(Number)]).filter(x => x[1].length === pos.length && x[1].every(v => v >= 0 && v <= 5));
    if (rows.length < 10) continue;
    for (const [pi, P] of [[0, 'P'], [1, 'S']]) {
      const hit = rows.map(([id, m]) => { let h = 0, n = 0; m.forEach((v, i) => { if (pos[i] === P) { h += 5 - v; n += 5; } }); return [id, h, n]; });
      const p = hit.reduce((s, x) => s + x[1], 0) / hit.reduce((s, x) => s + x[2], 0), pw = sigm(logit(p) - FIELD[r.l][pi]);
      for (const [id, h, n] of hit) { const o = out.get(id) ?? out.set(id, [[0, 0, 0, 0], [0, 0, 0, 0]]).get(id); o[pi][0] += h; o[pi][1] += n; o[pi][2] += p * n; o[pi][3] += pw * n; }
    }
  }
  return out;   // id → [prone, standing] = [hits, shots, hits expected of this field, … of a World Cup field]
}
/** Better than a World Cup field (logit). Few shots: pulled to the field he shot in, not to the World Cup. */
export const shotSkill = ([h, n, e, w]) => (n ? logit(Math.min(0.985, (h + PRIOR_SHOTS * e / n) / (n + PRIOR_SHOTS))) - logit(w / n) : 0);

/** Every athlete's seasons: { id: { g, s: [[season, starts, World Cup starts, ski, range, prone[3], standing[3], best World Cup rank, wins, podiums]] } } */
export function careers(races) {
  const out = {};
  for (const g of ['M', 'W']) for (const s of [...new Set(races.map(r => r.s))].sort()) {
    const rs = races.filter(r => r.s === s && r.g === g); if (!rs.length) continue;
    const ski = abilities(rs, skiTime), rng = abilities(rs.map(r => ({ ...r, rows: r.rows.map(x => [x[0], 0, 0, '', 0, x[5] && x[5] / positions(r).length]) })), (r, x) => x[5]);
    const sh = shooting(rs), wc = new Map();
    for (const r of rs) if (r.l === 1) for (const x of r.rows) if (x[1]) { const w = wc.get(x[0]) ?? wc.set(x[0], [0, 999, 0, 0]).get(x[0]); w[0]++; w[1] = Math.min(w[1], x[1]); if (x[1] === 1) w[2]++; if (x[1] <= 3) w[3]++; }
    for (const [id, a] of ski.a) { const w = wc.get(id) ?? [0, 0, 0, 0], q = sh.get(id) ?? [[0, 0, 0, 0], [0, 0, 0, 0]];
      (out[id] ??= { g, s: [] }).s.push([s, ski.n.get(id), w[0], a, rng.a.get(id) ?? 0, q[0], q[1], w[1], w[2], w[3]]); }
  }
  return out;
}
/** Ability at the start of a game: this season and half of the one before it, weighted by how much he raced. */
export function current(c, season) {
  let W = 0, ski = 0, rng = 0; const p = [0, 0, 0, 0], st = [0, 0, 0, 0];
  for (const x of c.s) { const k = season - x[0]; if (k < 0 || k > 1) continue; const w = [1, 0.5][k];
    W += w * x[1]; ski += w * x[1] * x[3]; rng += w * x[1] * x[4]; for (let i = 0; i < 4; i++) { p[i] += w * x[5][i]; st[i] += w * x[6][i]; } }
  return W ? { n: W, ski: ski / W, rng: rng / W, prone: shotSkill(p), stand: shotSkill(st) } : null;
}
