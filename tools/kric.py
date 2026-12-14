# 철도통계(KRiC) ‘역별 승강차실적(월)’ 2025년 조회 화면을 저장한 HTML에서 신분당선·용인 에버라인·의정부경전철을 월별 자료로 바꿔
# data.js·names.js·neighbors.js·transfers.js에 덧붙인다. 같은 도구를 두 번 돌리면 중복되니, 돌리기 전에 js/를 복사해 두세요.
# 화면 주소: http://www.kric.go.kr/jsp/industry/rss/citystapassList.jsp?q_fdate=2025&q_org_cd=기관코드
# 기관코드: 새서울철도 A010010053·네오트랜스 A010010045·경기철도 A010010046(신분당선 셋), 용인경량전철 A010010042, 의정부경전철 A010010043
# 사용: python -I tools/kric.py 저장한HTML폴더 std.csv 프로젝트폴더   (폴더 안 파일 이름: 기관코드.html)
import sys, csv, re, json, html, collections
from html.parser import HTMLParser
d, std, root = sys.argv[1:4]
J = lambda p: root + '/js/' + p
LINES = {'SD': (['A010010053', 'A010010045', 'A010010046'], '신분당선'), 'EV': (['A010010042'], '에버라인'), 'UJ': (['A010010043'], '의정부')}
OTHER = {'SD': 'SBD', 'EV': 'EVER', 'UJ': 'UJB'}          # 갈아타기 표시에 임시로 쓰던 이름
norm = lambda n: re.sub(r'\(.*?\)', '', n).replace('역', '').replace('/', '').replace('·', '').replace(' ', '')
class P(HTMLParser):
    def __init__(s): super().__init__(); s.rows = []; s.cur = None; s.cell = None
    def handle_starttag(s, t, a):
        if t == 'tr': s.cur = []
        if t in ('td', 'th') and s.cur is not None: s.cell = ''
    def handle_endtag(s, t):
        if t in ('td', 'th') and s.cell is not None: s.cur.append(re.sub(r'\s+', ' ', html.unescape(s.cell)).strip().replace(',', '')); s.cell = None
        if t == 'tr' and s.cur is not None: s.rows.append(s.cur); s.cur = None
    def handle_data(s, x):
        if s.cell is not None: s.cell += x
kric = {}   # 기관 → {정규화한 역 이름: [12달 승차+하차]}
for org in {o for os_, _ in LINES.values() for o in os_}:
    p = P(); p.feed(open(f'{d}/{org}.html', encoding='utf-8', errors='replace').read())
    for r in p.rows:
        if len(r) == 28 and r[0] != '합 계' and r[2].isdigit():
            on = [int(r[4 + 2 * m]) for m in range(12)]; off = [int(r[5 + 2 * m]) for m in range(12)]
            # 월합이 연간 합계와 맞는지
            assert abs(sum(on) - int(r[2])) <= 1 and abs(sum(off) - int(r[3])) <= 1, r[0]
            kric[(org, norm(r[0]))] = [a + b for a, b in zip(on, off)]
M = ['2025-%02d' % m for m in range(1, 13)]
order = {l: [] for l in LINES}; en = {}
for r in csv.DictReader(open(std, encoding='utf-8')):
    for l, (_, nm) in LINES.items():
        if r['노선명'] == nm: order[l].append((r['역번호'], re.sub(r'\(.*?\)', '', r['역사명']).strip(), r['영문역사명'].strip()))
t = open(J('data.js'), encoding='utf-8').read()
have = set(re.findall(r'^[A-Z0-9]+,([^,\s]+),', t, re.M))
rows = []; site = {}; seq = {}
for l, (orgs, _) in LINES.items():
    seq[l] = []
    for no, name, e in sorted(order[l]):
        key = next(((o, norm(name)) for o in orgs if (o, norm(name)) in kric), None)
        code = no.lower()
        if not key: print('자료 없음', l, no, name); seq[l].append((name, None)); continue
        assert code not in have, code
        v = kric[key]; assert all(v), (name, v)
        rows += [f'{l},{code},{name},{m},{x}' for m, x in zip(M, v)]
        site[code] = (l, name, re.sub(r'\s*\(', ' (', e).replace('’', "'")); seq[l].append((name, code))
i = t.rindex('`;')
t = t[:i] + '\n'.join(rows) + '\n' + t[i:]
t = t.replace('window.STATIONS_CSV', '// 신분당선·용인 에버라인·의정부경전철은 국토교통부 철도통계 ‘역별 승강차실적(월)’(2025년, 각 운영기관이 보고한 값)의 승차와 하차를 달마다 더한 것. 이 자료는 참고용이다.\nwindow.STATIONS_CSV', 1)
open(J('data.js'), 'w', encoding='utf-8', newline='\n').write(t)
n = open(J('names.js'), encoding='utf-8').read().rstrip(); assert n.endswith('});')
n = n[:-3].rstrip() + ', ' + ', '.join(f'"{c}": "{v[2]}"' for c, v in site.items()) + ' });\n'
open(J('names.js'), 'w', encoding='utf-8', newline='\n').write(n)
s = open(J('neighbors.js'), encoding='utf-8').read()
m = re.search(r'window\.STATION_NEIGHBORS = (\{.*\});', s); nb = json.loads(m.group(1))
for l, sq in seq.items():
    for k, (nm, c) in enumerate(sq):
        if not c: continue
        nb[c] = {'p': [[sq[k - 1][0], sq[k - 1][1]]] if k else [], 'n': [[sq[k + 1][0], sq[k + 1][1]]] if k + 1 < len(sq) else []}
s = s.replace(m.group(0), 'window.STATION_NEIGHBORS = ' + json.dumps(nb, ensure_ascii=False, separators=(',', ':')) + ';')
open(J('neighbors.js'), 'w', encoding='utf-8', newline='\n').write(s)
s = open(J('transfers.js'), encoding='utf-8').read()
m = re.search(r'window\.STATION_TRANSFER = (\{.*\});', s); tr = json.loads(m.group(1))
dat = collections.defaultdict(dict)
for r in re.finditer(r'^([A-Z0-9]+),([^,\s]+),([^,]+),2025-01,', t, re.M): dat[r.group(2)] = (r.group(1), norm(r.group(3)))
inv = {}
for c, lst in list(tr.items()):
    for e in lst:
        l = next((k for k, v in OTHER.items() if v == e[0]), None)
        if l and e[1] is None:
            tgt = next((cc for cc, v in site.items() if v[0] == l and norm(v[1]) == dat[c][1]), None)
            print('연결', c, dat[c], '→', e[0], tgt)
            if tgt: e[0] = l; e[1] = tgt; inv.setdefault(tgt, []).append([dat[c][0], c])
for c, lst in inv.items(): tr[c] = lst
s = s.replace(m.group(0), 'window.STATION_TRANSFER = ' + json.dumps(tr, ensure_ascii=False, separators=(',', ':')) + ';')
open(J('transfers.js'), 'w', encoding='utf-8', newline='\n').write(s)
print({l: sum(1 for v in site.values() if v[0] == l) for l in LINES})
