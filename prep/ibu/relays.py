# Real relays against simulated ones, leg by leg. python3 prep/ibu/relays.py <folder with the season files> sim-relays.json
import json, gzip, glob, sys, collections, math
import numpy as np
def sec(t):
    try: return sum(float(x) * 60 ** i for i, x in enumerate(reversed(t.replace('+', '').strip().split(':'))))
    except Exception: return None
real = []
for s in ['1819', '1920', '2021', '2122', '2223', '2324', '2425', '2526', '2627']:
    for r in json.load(gzip.open(f'{sys.argv[1]}/{s}.json.gz'))['races']:
        d, c = r['race']['DisciplineId'], r['race']['catId']
        if d not in ('RL', 'SR'): continue
        T = {}
        for x in r['results']:
            if x['IsTeam']: T[x['Nat']] = dict(rank=int(x['Rank']) if (x['Rank'] or '').isdigit() else 0, t=sec(x['TotalTime'] or ''), legs=[None] * 4, loops=[None] * 4, spares=[None] * 4, stand=[None] * 4)
            elif x['Nat'] in T and 1 <= (x['Leg'] or 0) <= 4:
                q = T[x['Nat']]; l = x['Leg'] - 1; q['legs'][l] = sec(x['TotalTime'] or '')
                try: s2 = [tuple(map(int, z.split('+'))) for z in x['Shootings'].split()]; q['loops'][l] = sum(z[0] for z in s2); q['spares'][l] = sum(z[1] for z in s2); q['stand'][l] = s2[1]
                except Exception: pass
        t = sorted([q for q in T.values() if q['rank'] and q['t']], key=lambda q: q['rank'])
        if len(t) >= 12: real.append(dict(k='SX' if d == 'SR' else 'MX' if c == 'MX' else 'RL' + c[-1], teams=t))
def study(R):
    o = collections.defaultdict(lambda: collections.defaultdict(list))
    for r in R:
        m, T = o[r['k']], r['teams']; w = T[0]; full = [q for q in T if all(v is not None for v in q['legs'] + q['loops'])]
        m['winning time, min'].append(w['t'] / 60)
        for k in (2, 3, 6, 10, 15): m[f'gap to {k}. %'].append((T[k - 1]['t'] / w['t'] - 1) * 100) if len(T) >= k else 0
        for nm, f in (('of a team', full), ('of the winner', [w] if None not in w['loops'] else []), ('of the first 6', [q for q in T[:6] if None not in q['loops']])):
            if f: m['loops ' + nm].append(np.mean([sum(q['loops']) for q in f])); m['spares ' + nm].append(np.mean([sum(q['spares']) for q in f]))
        st = [z for q in full for z in q['stand'] if z]; m['loops in a standing bout'].append(np.mean([z[0] for z in st])); m['spares in a standing bout'].append(np.mean([z[1] for z in st]))
        for l in range(4):
            v = sorted((q['legs'][l], i) for i, q in enumerate(T) if q['legs'][l])
            if len(v) < 12: continue
            for k in (3, 10): m[f'after leg {l + 1}: gap to {k}., s'].append(v[k - 1][0] - v[0][0])
            if l < 3: m[f'leader after leg {l + 1} wins'].append(100 * (v[0][1] == 0)); m[f'place of the winner after leg {l + 1}'].append([i for _, i in v].index(0) + 1 if 0 in [i for _, i in v] else 9)
    return o
A, B = study(real), study(json.load(open(sys.argv[2])))
for k in ('RLM', 'RLW', 'MX', 'SX'):
    print(f'\n{k}: {len(A[k]["winning time, min"])} real, {len(B[k]["winning time, min"])} simulated')
    for q in A[k]: a, b = A[k][q], B[k].get(q, [0]); print(f'  {q:34}{np.mean(a):8.2f} ±{np.std(a) / math.sqrt(len(a)):5.2f} {np.mean(b):8.2f} ±{np.std(b) / math.sqrt(len(b)):5.2f}')
