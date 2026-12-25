# How often do the favourites win? The same questions to real World Cup races and to exported ones (test/export.ts).
# python3 -I prep/ibu/favourites.py real.json sim.json …
import json, sys, collections, math
import numpy as np
PTS = [90, 75, 65, 55, 50, 45, 41, 37, 34, 31] + list(range(30, 0, -1))
def study(races):
    S = collections.defaultdict(list)
    for r in races: S[(r.get('run', 0), r['s'], r['g'])].append(r)
    M = collections.defaultdict(list); D = collections.defaultdict(lambda: collections.defaultdict(list))
    for key, rs in S.items():
        rs.sort(key=lambda r: r['t']); full = len(rs) >= 15; form = {}; pts = collections.Counter(); wins = collections.Counter(); pod = collections.Counter(); best = {}
        for n, r in enumerate(rs):
            ok = [x for x in r['rows'] if x[1]]; ok.sort(key=lambda x: x[1]); ids = [x[0] for x in ok]; t = {x[0]: x[2] for x in ok if x[2]}
            if n >= 6:
                f = sorted([x[0] for x in r['rows']], key=lambda i: -(form.get(i, [0, 0])[0] / (form.get(i, [0, 0])[1] + 1.5))); fr = {i: k + 1 for k, i in enumerate(f)}; w = fr[ids[0]]
                for tag, d in (('all', D['all']), (r['d'], D[r['d']])):
                    d['fav wins'].append(w == 1); d['top3 wins'].append(w <= 3); d['top5 wins'].append(w <= 5); d['top10 wins'].append(w <= 10); d['outside 20 wins'].append(w > 20)
                    d['fav podium'].append(f[0] in ids[:3]); d['podium from top10'].append(np.mean([fr[i] <= 10 for i in ids[:3]])); d['fav median place'].append(ids.index(f[0]) + 1 if f[0] in ids else 99); d['fav outside 10'].append(f[0] not in ids[:10]); d['fav outside 20'].append(f[0] not in ids[:20])
                    top = [i for i in f[:30] if i in ids]; a = np.argsort(np.argsort([fr[i] for i in top])); b = np.argsort(np.argsort([ids.index(i) for i in top])); d['rank corr of the 30 best'].append(np.corrcoef(a, b)[0, 1])
            for d in (D['all'], D[r['d']]):
                b = t.get(ids[0])
                if b and r['d'] != 'PU':
                    for k in (2, 3, 10, 30, 60):
                        if len(ids) >= k and ids[k - 1] in t:
                            v = t[ids[k - 1]]; v = v if v > b * 0.9 else b + v; d[f'gap to {k}. %'].append((v / b - 1) * 100)
                ms = [sum(x[3]) for x in ok if len(x[3]) == len(r['pos'])]
                if ms: q = 5 * len(r['pos']); d['misses of the winner'].append(sum(ok[0][3]) if ok[0][3] else 0); d['misses of the podium'].append(np.mean([sum(x[3]) for x in ok[:3] if x[3]] or [0])); d['field missed %'].append(100 * np.mean(ms) / q); d['top30 missed %'].append(100 * np.mean([sum(x[3]) for x in ok[:30] if x[3]]) / q)
            sk = sorted([(x[4], x[0]) for x in ok if x[4]])
            if len(sk) > 25 and r['d'] != 'PU':
                cr = {i: k + 1 for k, (_, i) in enumerate(sk)}
                if ids[0] in cr: D['all']['winner is quickest skier'].append(cr[ids[0]] == 1); D['all']['winner in 5 quickest'].append(cr[ids[0]] <= 5); D['all']['winner skiing place'].append(cr[ids[0]])
            for i in form: form[i][0] *= 0.88; form[i][1] *= 0.88
            for x in r['rows']:
                z = form.setdefault(x[0], [0, 0]); z[0] += PTS[x[1] - 1] if 0 < x[1] <= 40 else 0; z[1] += 1
            for k, i in enumerate(ids[:40]): pts[i] += PTS[k]
            wins[ids[0]] += 1
            for i in ids[:3]: pod[i] += 1
        if full:
            T = [i for i, _ in pts.most_common()]; N = len(rs); W = wins.most_common()
            M['winners per 20 races'].append(len(wins) * (20 / N) ** 0.7); M['podium names per 20'].append(len(pod) * (20 / N) ** 0.7); M['most wins by one %'].append(100 * W[0][1] / N); M['overall 1st: wins %'].append(100 * wins[T[0]] / N); M['overall 1st: podiums %'].append(100 * pod[T[0]] / N)
            M['overall top 3: wins %'].append(100 * sum(wins[i] for i in T[:3]) / N); M['overall top 10: wins %'].append(100 * sum(wins[i] for i in T[:10]) / N); mx = 90 * N
            for k in (1, 2, 5, 10, 20, 30): M[f'points of {k}. overall %'].append(100 * pts[T[k - 1]] / mx)
    return D, M
if __name__ == '__main__':
    R = [(f.split('/')[-1][:-5], study(json.load(open(f)))) for f in sys.argv[1:]]
    def table(get, title):
        print('\n' + title); keys = [k for k in get(R[0][1])]; print(' ' * 28 + ''.join(f'{n:>16}' for n, _ in R))
        for k in keys:
            c = []
            for _, x in R:
                v = [float(z) for z in get(x)[k] if not math.isnan(float(z))]; pc = 100 if k.endswith('wins') and '%' not in k or k in ('fav podium', 'podium from top10', 'fav outside 10', 'fav outside 20', 'winner is quickest skier', 'winner in 5 quickest') else 1
                m = np.median(v) if 'median' in k else np.mean(v) if v else 0; c.append(f'{m * pc:8.2f} ±{np.std(v) * pc / math.sqrt(max(1, len(v))):4.2f}' if v else ' ' * 14)
            print(f'{k:28}' + ''.join(f'{z:>16}' for z in c))
    table(lambda x: x[0]['all'], 'race by race'); table(lambda x: x[1], 'over a season')
    for d in ('SP', 'PU', 'MS', 'IN'): table(lambda x: {k: v for k, v in x[0][d].items() if k in ('fav wins', 'top3 wins', 'top10 wins', 'outside 20 wins', 'gap to 2. %', 'gap to 10. %', 'gap to 30. %', 'gap to 60. %', 'misses of the winner', 'field missed %', 'top30 missed %')}, d)
