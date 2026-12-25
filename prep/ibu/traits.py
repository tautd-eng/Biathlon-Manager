# What the result lists say about the finer traits: World Cup races with course times, github.com/RomainFl50/biathlon-data (copies of the IBU data centre).
# python3 -I prep/ibu/traits.py <folder with the season files> <venue demands json> [out.csv]
import gzip, json, sys, glob, collections, math
import numpy as np
DIR, DEM = sys.argv[1], json.load(open(sys.argv[2])); LOOP = 24
def sec(t):
    try: return sum(float(x) * 60 ** i for i, x in enumerate(reversed(t.replace('+', '').strip().split(':'))))
    except Exception: return None
races, names, born = [], {}, {}; orgs = collections.Counter()
for f in sorted(glob.glob(DIR + '/[0-9]*.json.gz')):
    d = json.load(gzip.open(f)); s = d['season_id']; end = 2000 + int(s[2:]) if int(s[2:]) < 80 else 1900 + int(s[2:]); org = {e['EventId']: e['OrganizerId'] for e in d['events']}
    for r in d['races']:
        c = r['race']; k = c['DisciplineId']
        if k not in ('SP', 'IN', 'PU', 'MS', 'SI'): continue
        ct = {x['IBUId']: sec(x['TotalTime'] or '') for x in r['course_times'] if x.get('TotalTime')}; rows = []
        for x in r['results']:
            i = x['IBUId']
            if not i or x['IsTeam']: continue
            names[i] = (x['FamilyName'] or '', x['GivenName'] or '', x['Nat'])
            try: born[i] = int(i[10:14]) + (int(i[8:10]) - 1) / 12
            except Exception: pass
            sh = [int(v) for v in (x['Shootings'] or '').split('+')] if (x['Shootings'] or '').replace('+', '').isdigit() else []
            rows.append((i, int(x['Rank']) if (x['Rank'] or '').isdigit() else 0, ct.get(i), sh, x.get('IRM')))
        o = org.get(r['event_id'], '?'); orgs[o] += 1
        try: km = float(c['km'])
        except Exception: continue
        races.append(dict(s=end, d=k, g=c['catId'][-1], km=km, o=o, t=c['StartTime'], ev=r['event_id'], pos=c.get('ShootingPositions') or {'SP': 'PS', 'IN': 'PSPS', 'SI': 'PSPS'}.get(k, 'PPSS'), rows=rows))
print(len(races), 'races', len(names), 'athletes', 'unknown venues', [o for o in orgs if o not in DEM][:20])
# ski: log course time = race + athlete in that season
abil, resid, nst = {}, [], {}
for g in 'MW':
    for s in sorted({r['s'] for r in races}):
        rs = [r for r in races if r['s'] == s and r['g'] == g]; obs = []
        for ri, r in enumerate(rs):
            t = [(x[0], math.log(x[2])) for x in r['rows'] if x[2]]
            if len(t) < 20: continue
            m = np.median([v for _, v in t]); obs += [(i, ri, v) for i, v in t if -.2 < v - m < .2]
        if not obs: continue
        A = collections.defaultdict(float); R = {}
        bA, bR = collections.defaultdict(list), collections.defaultdict(list)
        for o in obs: bA[o[0]].append(o); bR[o[1]].append(o)
        for _ in range(30):
            for ri, os in bR.items(): R[ri] = float(np.median([o[2] - A[o[0]] for o in os]))
            for i, os in bA.items(): A[i] = sum(o[2] - R[o[1]] for o in os) / (len(os) + .5)
        z = np.mean(sorted(v for i, v in A.items() if len(bA[i]) >= 4)[:30])
        for i in A: abil[i, s] = A[i] - z; nst[i, s] = len(bA[i])
        for i, ri, v in obs: resid.append((i, s, g, rs[ri], v - R[ri] - A[i]))
print(len(resid), 'course times, spread of a day %.4f' % np.std([x[4] for x in resid if abil[x[0], x[1]] < .06]))
S0 = float(np.std([x[4] for x in resid if abil[x[0], x[1]] < .06]))
def slopes(pts, sd):
    """per athlete: slope, its error, reliability check on odd and even races"""
    out = {}; halves = []
    for i, p in pts.items():
        x = np.array([a for a, _ in p]); y = np.array([b for _, b in p]); xc = x - x.mean(); q = (xc ** 2).sum()
        if q <= 0 or len(p) < 12: continue
        out[i] = (float((xc * y).sum() / q), sd * sd / q, len(p))
        h = []
        for k in (0, 1):
            a, b = x[k::2], y[k::2]; ac = a - a.mean(); qq = (ac ** 2).sum(); h.append(((ac * b).sum() / qq, qq) if qq > 0 else None)
        if all(h) and len(p) >= 40: halves.append((h[0][0], h[1][0], len(p)))
    b = np.array([v[0] for v in out.values()]); v = np.array([v[1] for v in out.values()]); w = 1 / (v + np.median(v)); mu = (w * b).sum() / w.sum(); t2 = max(0, float((w * ((b - mu) ** 2 - v)).sum() / w.sum()))
    H = np.array(halves); rr = np.corrcoef(H[:, 0], H[:, 1])[0, 1] if len(H) > 9 else float('nan')
    return out, mu, t2, rr, len(H)
def report(name, res):
    out, mu, t2, rr, n = res; rel = [t2 / (t2 + v[1]) if t2 else 0 for v in out.values()]; big = [t2 / (t2 + v[1]) if t2 else 0 for v in out.values() if v[2] >= 60]
    print(f'{name:12s} athletes {len(out)}, real spread {math.sqrt(t2):.4f}, half-half correlation {rr:.2f} (n {n}), reliability median {np.median(rel):.2f}, with 60+ {np.median(big) if big else 0:.2f}')
    return {i: ((v[0] - mu) / math.sqrt(t2) * (t2 / (t2 + v[1])), t2 / (t2 + v[1])) for i, v in out.items()} if t2 else {}
T = {}
P = collections.defaultdict(list)
for i, s, g, r, e in resid: P[i].append((math.log(r['km'] / (10 if g == 'M' else 7.5)), e))
T['en'] = report('endurance', slopes(P, S0))
P = collections.defaultdict(list)
for i, s, g, r, e in resid:
    if r['d'] in ('SP', 'IN', 'SI'): P[i].append((math.log(r['km'] / (10 if g == 'M' else 7.5)), e))
report(' (own start)', slopes(P, S0))
for k, nm in ((0, 'climbing'), (1, 'downhill')):
    P = collections.defaultdict(list)
    for i, s, g, r, e in resid:
        if r['o'] in DEM: P[i].append((DEM[r['o']][k], e))
    T['cl' if k == 0 else 'dn'] = report(nm, slopes(P, S0))
# consistency: spread of the days
out = {}; halves = []
D = collections.defaultdict(list)
for i, s, g, r, e in resid: D[i].append(e)
L = {i: (math.log(np.std(v)), 1 / (2 * len(v)) * 1.6, len(v)) for i, v in D.items() if len(v) >= 14}
b = np.array([v[0] for v in L.values()]); v = np.array([x[1] for x in L.values()]); t2 = max(1e-9, float(np.mean((b - b.mean()) ** 2 - v))); h = np.array([(math.log(np.std(D[i][0::2])), math.log(np.std(D[i][1::2]))) for i in D if len(D[i]) >= 40])
T['co'] = report('consistency', (L, float(b.mean()), t2, float(np.corrcoef(h.T)[0, 1]), len(h)))
# shooting: wind = hits in hard races against easy ones; nerve = the last bout of races against others
lg = lambda p: math.log(p / (1 - p)); sg = lambda x: 1 / (1 + math.exp(-x))
own = collections.defaultdict(lambda: [0, 0, 0.0]); bouts = []
for r in races:
    n = len(r['pos']); rows = [x for x in r['rows'] if len(x[3]) == n]
    if len(rows) < 20: continue
    for b in range(n):
        p = 1 - np.mean([x[3][b] for x in rows]) / 5; p = min(.97, max(.4, p))
        for x in rows: bouts.append((x[0], r, b, 5 - x[3][b], p)); o = own[x[0], r['pos'][b]]; o[0] += 5 - x[3][b]; o[1] += 5; o[2] += p * 5
skill = {k: lg(min(.985, (o[0] + 40 * o[2] / o[1]) / (o[1] + 40))) - lg(o[2] / o[1]) for k, o in own.items()}
base = {q: np.mean([p for _, r, b, _, p in bouts if r['pos'][b] == q]) for q in 'PS'}
P = collections.defaultdict(list); N = collections.defaultdict(list)
for i, r, b, h, p in bouts:
    q = r['pos'][b]; e = sg(lg(p) + skill[i, q]); y = (h - 5 * e) / math.sqrt(5 * e * (1 - e)); w = math.sqrt(5 * e * (1 - e))
    P[i].append(((lg(base[q]) - lg(p)) * w, y))
    if q == 'S': N[i].append(((1.0 if b == len(r['pos']) - 1 and r['d'] in ('PU', 'MS', 'IN', 'SI') else 0.0) * w, y))
sd = 1.09
T['wi'] = {i: (-a, b) if False else (a, b) for i, (a, b) in report('wind', slopes(P, sd)).items()}; T['ne'] = report('last bout', slopes(N, sd))
# health: weekends missed between the first and the last start of a season, regulars only
W = collections.defaultdict(list); evs = collections.defaultdict(dict)
for r in races: evs[r['s'], r['g']].setdefault(r['ev'], min(r['t'], evs[r['s'], r['g']].get(r['ev'], 'z')))
seen = collections.defaultdict(set)
for r in races:
    for x in r['rows']: seen[x[0], r['s'], r['g']].add(r['ev'])
for (i, s, g), e in seen.items():
    o = sorted(evs[s, g], key=lambda k: evs[s, g][k]); 
    if len(e) >= 5 and abil.get((i, s), 1) < .035: W[i].append((len(o), len(o) - len(e)))
X = {i: (sum(a for a, _ in v), sum(b for _, b in v), len(v)) for i, v in W.items() if len(v) >= 3}; m = sum(x[1] for x in X.values()) / sum(x[0] for x in X.values())
b = np.array([x[1] / x[0] for x in X.values()]); v = np.array([m * (1 - m) / x[0] * 1.5 for x in X.values()]); t2 = max(1e-9, float(np.mean((b - m) ** 2 - v)))
hh = np.array([(np.mean([b / a for a, b in v[0::2]]), np.mean([b / a for a, b in v[1::2]])) for v in W.values() if len(v) >= 4])
T['bo'] = report('missed', ({i: (x[1] / x[0], m * (1 - m) / x[0] * 1.5, x[2] * 25) for i, x in X.items()}, m, t2, float(np.corrcoef(hh.T)[0, 1]), len(hh)))
json.dump(dict(T={k: v for k, v in T.items()}, names=names, born=born), open('/tmp/traits.json', 'w'))
# ------------------------------------------------------------ how the young come up
first = collections.defaultdict(dict); best = {}
for r in races:
    y, mo = int(r['t'][:4]), int(r['t'][5:7])
    for i, rk, *_ in r['rows']:
        if i not in born: continue
        a = y + (mo - .5) / 12 - born[i]; f = first[i]
        for k, n in (('debut', 999), ('top 40', 40), ('top 15', 15), ('top 6', 6), ('top 3', 3)):
            if rk and rk <= n: f[k] = min(f.get(k, 99), a)
stand = collections.defaultdict(float)
PT = [90, 75, 65, 55, 50, 45, 41, 37, 34, 31, 30, 29, 28, 27, 26, 25, 24, 23, 22, 21, 20, 19, 18, 17, 16, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1]
for r in races:
    for i, rk, *_ in r['rows']:
        if 0 < rk <= 40: stand[i, r['s'], r['g']] += PT[rk - 1]
tab = collections.defaultdict(list)
for (i, s, g), p in stand.items(): tab[s, g].append((-p, i))
for k, v in tab.items():
    for n, (_, i) in enumerate(sorted(v)): best[i] = min(best.get(i, 999), n + 1)
bestS = {}
for (i, s, g), p in stand.items():
    if p > bestS.get(i, (0, 0))[0]: bestS[i] = (p, s)
for lo, hi in ((1, 6), (7, 15), (16, 30)):
    xs = [i for i in best if lo <= best[i] <= hi and i in born and 1983 <= born[i] <= 1997]
    print('best', lo, hi, 'n', len(xs), ', '.join(f"{k} {np.mean([first[i][k] for i in xs if k in first[i]]):.1f}±{np.std([first[i][k] for i in xs if k in first[i]]):.1f}" for k in ('debut', 'top 40', 'top 15', 'top 6', 'top 3')), 'age of best season', np.percentile([bestS[i][1] - born[i] for i in xs], [10, 50, 90]).round(1))
dl = collections.defaultdict(list); sd2 = collections.defaultdict(list)
for (i, s), a in abil.items():
    if (i, s + 1) in abil and i in born and min(nst[i, s], nst[i, s + 1]) >= 6: dl[int(s + 1.1 - born[i])].append(abil[i, s + 1] - a)
print('ski change, 0.1% (minus = faster):', ' | '.join(f'{a}: {np.mean(v)*1000:.1f}±{np.std(v)*1000:.0f} n{len(v)}' for a, v in sorted(dl.items()) if len(v) > 14 and a < 37))
hs = collections.defaultdict(lambda: collections.defaultdict(lambda: [0, 0, 0.0]))
for i, r, b, h, p in bouts: o = hs[i][r['s']]; o[0] += h; o[1] += 5; o[2] += 5 * p
ds = collections.defaultdict(list)
for i, q in hs.items():
    for s, o in q.items():
        if s + 1 in q and i in born and min(o[1], q[s + 1][1]) >= 80: f = lambda z: lg(min(.97, z[0] / z[1])) - lg(z[2] / z[1]); ds[int(s + 1.1 - born[i])].append(f(q[s + 1]) - f(o))
print('shooting change, logit:', ' | '.join(f'{a}: {np.mean(v):+.3f}±{np.std(v):.2f} n{len(v)}' for a, v in sorted(ds.items()) if len(v) > 14 and a < 37))
top = collections.defaultdict(list)
for (s, g), v in tab.items():
    if s >= 2012 and s < 2027: 
        for _, i in sorted(v)[:30]:
            if i in born: top[s].append(int(s + .1 - born[i]))
print('top 30: mean age', round(np.mean(sum(top.values(), [])), 1), 'aged 22 or younger per gender', round(np.mean([sum(a <= 22 for a in v) / 2 for v in top.values()]), 1))
# ------------------------------------------------------------ → src/biathlon/measured.ts: posterior mean (in SDs, + is good) and reliability, only for people in the game
import unicodedata, re, os
norm = lambda s: re.sub('[^a-z]', '', unicodedata.normalize('NFKD', (s or '').lower().replace('ø', 'oe').replace('æ', 'ae').replace('ß', 'ss').replace('ł', 'l')).encode('ascii', 'ignore').decode())
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..'); by = {norm(n[0]) + '|' + norm(n[1]): i for i, n in names.items()}; loose = collections.defaultdict(list)
for i, n in names.items(): loose[norm(n[0]) + '|' + norm(n[1].split(' ')[0].split('-')[0])].append(i)
KEYS = [('cl', -1), ('dn', -1), ('en', -1), ('co', -1), ('wi', 1), ('bo', -1)]; lines, miss = [], 0
for f in ('athletes-2027.csv', 'legends.csv'):
    for l in open(f'{root}/data/{f}', encoding='utf8'):
        p = l.strip().split(',')
        if len(p) < 6 or l[0] == '#': continue
        q = loose.get(norm(p[0]) + '|' + norm(p[1].split(' ')[0].split('-')[0]), []); i = by.get(norm(p[0]) + '|' + norm(p[1])) or (q[0] if len(q) == 1 else None)
        if not i: miss += 1; continue
        v = []
        for k, sg_ in KEYS:
            x = T[k].get(i); v.append(f'{round(sg_ * x[0] * 100)}/{round(x[1] * 100)}' if x and x[1] >= .08 else '')
        if any(v): lines.append(f'{p[0]}|{p[1]}:' + ','.join(v))
lines = sorted(set(lines)); print(len(lines), 'people measured,', miss, 'not found in World Cup results'); print([l for l in lines if re.match('Boe\\|Johannes|Perrot|Laegreid|Jeanmonnot|Fourcade\\|Martin|Oeberg\\|Hanna', l)])
open(f'{root}/src/biathlon/measured.ts', 'w', encoding='utf8').write('// Written by prep/ibu/traits.py: climbing, downhill, endurance, consistency, wind, health – hundredths of a standard deviation / reliability in percent.\nexport const MEASURED = `' + '\n'.join(lines) + '`;\n')
