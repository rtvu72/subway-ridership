import csv, sys, re, json, math, collections
std_csv, data_js, nb_js, out_json = sys.argv[1:5]
LMAP = {'경부선':'1','경인선':'1','장항선':'1','1호선':'1','일산선':'3','안산과천선':'4','경의중앙선':'GJ','분당선':'SB','수인선':'SB',
        '경춘선':'GC','경강선':'GG','인천국제공항선':'AR','우이신설선':'UI','수도권 경량도시철도 신림선':'SL','서해선':'WS',
        '서울 도시철도 9호선':'9','수도권  도시철도 9호선':'9','도시철도 7호선':'7'}
for d in '2345678': LMAP[d + '호선'] = d
ROOTS = {'WS': ['일산'], 'GC': ['청량리'], 'GJ': ['지평'], '6': ['응암'], 'SB': ['인천', '한대앞'], '7': ['장암']}
FIX = {
 '2': {'add': [('신정네거리','까치산')]},
 '1': {'del': [('구일','가산디지털단지'), ('관악','광명'), ('서동탄','세마'), ('외대앞','청량리')],
       'add': [('구로','가산디지털단지'), ('금천구청','광명'), ('병점','세마'), ('외대앞','회기'), ('회기','청량리')]},
 '4': {'del': [('범계','산본')], 'add': [('범계','금정'), ('금정','산본')]},
 '7': {'del': [('까치울','춘의')], 'add': [('까치울','부천종합운동장'), ('부천종합운동장','춘의')]},
 '8': {'add': [('동구릉','다산')]},
 'WS': {'del': [('부천종합운동장','소새울'), ('선부','시우')], 'add': [('능곡','김포공항'), ('부천종합운동장','소사'), ('소사','소새울'), ('선부','초지'), ('초지','시우')]},
 'GJ': {'del': [('광운대','중랑'), ('망우','구리'), ('지평','양원'), ('서강대','신촌'), ('효창공원앞','서울역'), ('효창공원앞','이촌'), ('왕십리','회기')],
        'add': [('망우','양원'), ('양원','구리'), ('가좌','신촌'), ('신촌','서울역'), ('효창공원앞','용산'), ('용산','이촌'),
                ('왕십리','청량리'), ('청량리','회기'), ('능곡','대곡'), ('대곡','곡산'), ('회기','광운대')]},
 '6': {'add': [('독바위','연신내')]},
 'SB': {'del': [('사리','달월'), ('매교','고색')], 'add': [('매교','수원'), ('수원','고색'), ('사리','한대앞'), ('달월','오이도'), ('왕십리','서울숲'), ('청량리','왕십리')]},
 'GC': {'del': [('광운대','중랑')], 'add': [('청량리','회기'), ('회기','중랑'), ('광운대','상봉')]},
}
GJ_GW = {'이촌','서빙고','한남','옥수','응봉','왕십리'}
def clean(n):
    n = n.strip()
    if n.endswith('역') and len(n) > 2 and n not in ('서울역',): n = n[:-1]
    n = re.sub(r'\s*\(.*\)$', '', n).strip()
    if n == '서울': n = '서울역'
    return {'능길': '신길온천'}.get(n, n)
# 우리 자료
t = open(data_js, encoding='utf-8').read()
ours = {}
for m in re.finditer(r'^(\w+),(\w+),([^,]+),', t, re.M):
    ours[(m.group(1), re.sub(r'\s*\(.*\)$', '', re.sub(r'\(\d\)$', '', m.group(3))))] = m.group(2)
sh = open(data_js.replace('data.js', 'shared.js'), encoding='utf-8').read()
for ln_, nm_, c_ in json.loads(re.search(r'SHARED_STATIONS = (\[.*\]);', sh).group(1)):
    ours[(ln_, nm_)] = c_ + '-' + ln_
label = {v: k[1] for k, v in ours.items()}
# 좌표
pos = collections.defaultdict(list); num = {}
for r in csv.DictReader(open(std_csv, encoding='utf-8')):
    nm = r['노선명']
    if nm == '경원선':
        n = clean(r['역사명']); ln = 'GJ' if n in GJ_GW else '1'
    else:
        ln = LMAP.get(nm); n = clean(r['역사명'])
    if not ln: continue
    try: la, lo = float(r['역위도']), float(r['역경도'])
    except ValueError: continue
    if (ln, n) in ours:
        pos[(ln, n)].append((la, lo)); num.setdefault((ln, n), r['역번호'])
def dist(a, b):
    (la1, lo1), (la2, lo2) = a, b
    x = math.radians(lo2 - lo1) * math.cos(math.radians((la1 + la2) / 2)); y = math.radians(la2 - la1)
    return 6371 * math.hypot(x, y)
P = {k: (sum(p[0] for p in v) / len(v), sum(p[1] for p in v) / len(v)) for k, v in pos.items()}
nbsrc = open(nb_js, encoding='utf-8').read()
old = json.loads(re.search(r'window\.STATION_NEIGHBORS = (\{.*?\});\s*$', nbsrc, re.M).group(1))
lines = sorted({k[0] for k in ours})
result, report = {}, []
for ln in lines:
    nodes = [k for k in ours if k[0] == ln]
    newn = [k for k in nodes if ours[k].startswith('n') or '-' in ours[k]]
    if not newn: continue
    nocoord = [k[1] for k in nodes if k not in P]
    nodes = [k for k in nodes if k in P]
    # Prim MST
    inT = {nodes[0]}; adj = collections.defaultdict(set); edges = []
    best = {k: (dist(P[k], P[nodes[0]]), nodes[0]) for k in nodes[1:]}
    while best:
        k = min(best, key=lambda x: best[x][0]); d, f = best.pop(k)
        adj[k].add(f); adj[f].add(k); edges.append((f[1], k[1], round(d, 1))); inT.add(k)
        for o in best:
            dd = dist(P[o], P[k])
            if dd < best[o][0]: best[o] = (dd, k)
    for x, y in FIX.get(ln, {}).get('del', []):
        kx, ky = (ln, x), (ln, y); adj[kx].discard(ky); adj[ky].discard(kx)
    for x, y in FIX.get(ln, {}).get('add', []):
        kx, ky = (ln, x), (ln, y); adj[kx].add(ky); adj[ky].add(kx)
    allk = set(adj)
    def orient(root):
        par = {root: None}; q = [root]
        while q:
            x = q.pop(0)
            for y in adj[x]:
                if y not in par: par[y] = x; q.append(y)
        return par
    def score(par):
        s = 0
        for k in allk:
            c = ours.get(k)
            if c in old:
                for nm, _ in old[c]['n']:
                    if par.get((ln, nm)) == k: s += 1
                for nm, _ in old[c]['p']:
                    if par.get(k) == (ln, nm): s += 1
        return s
    # 끊어진 구간(다른 호선 역을 사이에 둔 곳)은 따로 방향을 정한다
    parent, seen, roots = {}, set(), []
    for start in sorted(allk, key=lambda k: num.get(k, 'zzz')):
        if start in seen: continue
        comp = set(orient(start)); seen |= comp
        leaves = sorted([k for k in comp if len(adj[k]) <= 1], key=lambda k: num.get(k, 'zzz')) or [start]
        forced = [k for k in sorted(comp) if k[1] in ROOTS.get(ln, [])]
        r = forced[0] if forced else max(leaves, key=lambda r: (score(orient(r)), -leaves.index(r)))
        parent.update(orient(r)); roots.append(r[1])
    best_root = (ln, '/'.join(roots))
    for k in newn:
        if k not in adj: continue
        e = {'p': [], 'n': []}
        for f in sorted(adj[k], key=lambda f: f[1]):
            e['p' if parent.get(k) == f else 'n'].append([f[1], ours.get(f)])
        result[ours[k]] = e
    report.append((ln, 'root', best_root[1], 'score', score(parent)))
    continue
    # (아래는 예전 방식)
    anchor, away = None, 'n'
    for k in nodes:
        c = ours[k]
        if c in old:
            for f in adj[k]:
                if ours[f].startswith('n'):
                    side = 'n' if any(x[0] == f[1] for x in old[c]['n']) else ('p' if any(x[0] == f[1] for x in old[c]['p']) else None)
                    if side: anchor, away = k, side; break
        if anchor: break
    if not anchor:
        leaves = [k for k in nodes if len(adj[k]) == 1]
        anchor = min(leaves, key=lambda k: num.get(k, 'zzz')); away = 'n'
    toward = 'p' if away == 'n' else 'n'
    # BFS로 기준 역 쪽 이웃 찾기
    parent = {anchor: None}; q = [anchor]
    while q:
        x = q.pop(0)
        for y in adj[x]:
            if y not in parent: parent[y] = x; q.append(y)
    for k in newn:
        if k not in P: continue
        e = {'p': [], 'n': []}
        for f in sorted(adj[k], key=lambda f: f[1]):
            e[toward if parent.get(k) == f else away].append([f[1], ours[f]])
        result[ours[k]] = e
    long_edges = [e for e in edges if e[2] > 6]
    report.append((ln, len(nodes), 'anchor', anchor[1], away, 'nocoord', nocoord, 'long', long_edges))
    report.append(('edges', ln, edges))
# 갈래가 한쪽으로만 붙는 곳: 경춘선 광운대발 열차는 상봉으로 들어온다
for (ln_, nm_), e in {('GC', '상봉'): {'p': ['중랑', '광운대'], 'n': ['망우']}, ('GC', '광운대'): {'p': [], 'n': ['상봉']}}.items():
    c_ = ours[(ln_, nm_)]
    result[c_] = {k: [[x, ours.get((ln_, x))] for x in v] for k, v in e.items()}
json.dump(result, open(out_json, 'w', encoding='utf-8'), ensure_ascii=False)
for r in report: print(r)
print('new with nb', len(result))
