# Puts the ski speed of the 2026–27 athletes on the scale of real World Cup races. The rating joins World Cup and IBU Cup through those who race both; that makes the
# regulars about 0.6% too slow and those who hardly ever start in the World Cup about 0.8% too fast.
# python3 prep/ibu/worldcup.py real.json athletes.csv out.csv   (real.json: World Cup races as in favourites.py, seasons 2026 and 2027 are used)
import json, collections, unicodedata, math, sys
import numpy as np
norm = lambda s: ''.join(c for c in unicodedata.normalize('NFD', s.replace('ø', 'o').replace('Ø', 'O').replace('æ', 'ae').replace('ß', 'ss').replace('đ', 'd').replace('ł', 'l')) if c.isalpha()).upper()
def abilities(rs):
    obs = []
    for ri, r in enumerate(rs):
        t = [(x[0], math.log(x[4])) for x in r['rows'] if x[4]]
        if len(t) < 20: continue
        m = np.median([v for _, v in t]); obs += [(i, ri, v) for i, v in t if -.2 < v - m < .2]
    A, bA, bR, R = collections.defaultdict(float), collections.defaultdict(list), collections.defaultdict(list), {}
    for i, ri, v in obs: bA[i].append((ri, v)); bR[ri].append((i, v))
    for _ in range(40):
        for ri, l in bR.items(): R[ri] = np.median([v - A[i] for i, v in l])
        for i, l in bA.items(): A[i] = sum(v - R[ri] for ri, v in l) / (len(l) + .3)
    return A, {i: len(l) for i, l in bA.items()}
races, lines = json.load(open(sys.argv[1])), open(sys.argv[2]).read().split('\n'); wc = {}
for g in 'MW':
    rs = [r for r in races if r['s'] in (2026, 2027) and r['g'] == g]; A, n = abilities(rs); nm = {x[0]: x[5] for r in rs for x in r['rows']}; z = np.mean(sorted(a for i, a in A.items() if n[i] >= 8)[:30])
    for i in A: wc[(g, norm(nm[i]))] = ((A[i] - z) * 1000, n[i])
g, new = None, []
for l in lines:
    p = l.split(',')
    if l in ('M', 'W'): g = l
    if len(p) < 8 or l[0] == '#': new.append([l, None, g]); continue
    own = float(p[4]) * (0.8 if float(p[4]) < 0 else 1) + 9; w = wc.get((g, norm(p[0] + p[1]))); k = w[1] / (w[1] + 5) if w else 0
    new.append([p, own if not w else k * w[0] + (1 - k) * own, g])
for x in 'MW':
    v = sorted(n[1] for n in new if n[1] is not None and n[2] == x)[:30]; print(x, 'best 30 on average', round(np.mean(v), 1), 'first five', [round(a, 1) for a in v[:5]])
out = []
for a, v, _ in new:
    if v is None: out.append(a)
    else: a[4] = str(round(v)); out.append(','.join(a))
open(sys.argv[3], 'w').write('\n'.join(out))
