# 철도통계(KRiC) ‘역별 승강차실적(월)’ 2025년 조회 화면을 저장한 HTML에서 김포골드라인·부산김해경전철·남양주도시공사 구간
# (4호선 진접선 3역, 8호선 별내선 2역)을 월별 자료로 바꿔 data.js·names.js·neighbors.js·transfers.js에 덧붙인다.
# 같은 도구를 두 번 돌리면 중복되니, 돌리기 전에 js/를 복사해 두세요.
# 화면 주소: http://www.kric.go.kr/jsp/industry/rss/citystapassList.jsp?q_fdate=2025&q_org_cd=기관코드
# 기관코드: 부산김해경전철 A010010041, 김포골드라인 A010010047, 남양주도시공사 A010010054
# 사용: python -I tools/kric2.py 저장한HTML폴더 std.csv 프로젝트폴더   (폴더 안 파일 이름: 기관코드.html)
#
# 원자료의 오류로 믿을 수 없는 달은 숫자를 지어내지 않고 빼서 EXCLUDED 에 적는다. data.js 끝의 window.EXCLUDED_MONTHS 로 화면에 알린다.
#  - 김포골드라인: 11월 하차가 모든 역에서 10월 하차와 같다(복사 오류). 장기역 3월 승차는 1,989명(다른 달은 약 21만 명)이라 오타다.
#  - 남양주도시공사 별내선(별내·다산): 11월 승차와 하차가 모두 10월과 같다(복사 오류).
import sys, csv, re, json, html, collections
from html.parser import HTMLParser
d, std, root = sys.argv[1:4]
J = lambda p: root + '/js/' + p
norm = lambda n: re.sub(r'\(.*?\)', '', n).replace('역', '').replace('/', '').replace('·', '').replace(' ', '')

# 줄 코드 → (기관, 노선 안 역 순서(북→남·서→동 쪽이 아니라 이 사이트의 앞→다음 순서), 새 역 코드 접두어)
# 4호선·8호선 역은 기존 줄에 붙인다.
PLAN = [
    # (줄, 기관코드, [역 이름...], 코드 접두어)
    ('4', 'A010010054', ['진접', '오남', '별내별가람'], 'n'),
    ('8', 'A010010054', ['별내', '다산'], 'n'),
    ('GP', 'A010010047', ['양촌', '구래', '마산', '장기', '운양', '걸포북변', '사우', '풍무', '고촌', '김포공항'], 'g'),
    ('BG', 'A010010041', ['사상', '괘법르네시떼', '서부산유통지구', '공항', '덕두', '등구', '대저', '평강', '대사', '불암', '지내', '김해대학', '인제대', '김해시청'], 'k'),
]
# 이 줄의 이어지는 역(이 사이트에 자료가 없는 역은 코드 없이 이름만)
TAIL = {'BG': ['부원', '봉황', '수로왕릉', '박물관', '연지공원', '장신대', '가야대']}
EXCLUDED = {  # 줄 → {역: [제외할 달]} ('*'는 그 줄 모든 역)
    'GP': {'*': [11], '장기': [3, 11]},
    '8': {'*': [11]},
}
STD_LINE = {'4': '진접선', '8': '수도권 광역철도 8호선', 'GP': '김포도시철도', 'BG': '부산김해경전철'}
PLACE = {'GP': 'GOLD', 'BG': 'BGL'}      # 갈아타기 표시에 임시로 쓰던 이름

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
kric = {}   # (기관, 정규화한 역 이름) → [12달 승차+하차]
for org in {o for _, o, _, _ in PLAN}:
    p = P(); p.feed(open(f'{d}/{org}.html', encoding='utf-8', errors='replace').read())
    for r in p.rows:
        if len(r) == 28 and r[0] != '합 계' and r[2].isdigit():
            on = [int(r[4 + 2 * m]) for m in range(12)]; off = [int(r[5 + 2 * m]) for m in range(12)]
            assert abs(sum(on) - int(r[2])) <= 1 and abs(sum(off) - int(r[3])) <= 1, r[0]   # 월합이 연간 합계와 맞는지
            kric[(org, norm(r[0]))] = [a + b for a, b in zip(on, off)]

M = ['2025-%02d' % m for m in range(1, 13)]
stdrow = {}
for r in csv.DictReader(open(std, encoding='utf-8')):
    for l, nm in STD_LINE.items():
        if r['노선명'] == nm: stdrow[(l, norm(r['역사명']))] = r
t = open(J('data.js'), encoding='utf-8').read()
used = set(re.findall(r'^[A-Z0-9]+,([^,\s]+),', t, re.M))
nxt = {pre: max([int(c[len(pre):]) for c in used if re.fullmatch(pre + r'\d+', c)] or [0]) + 1 for pre in 'ngk'}
rows = []; site = {}; seq = {}; excl = {}
for l, org, names, pre in PLAN:
    for nm in names:
        v = kric[(org, norm(nm))]
        out = set(EXCLUDED.get(l, {}).get('*', [])) | set(EXCLUDED.get(l, {}).get(nm, []))
        code = '%s%03d' % (pre, nxt[pre]); nxt[pre] += 1; assert code not in used
        for mo, x in enumerate(v, 1):
            if mo in out: continue
            assert x > 0, (nm, mo)
            rows.append(f'{l},{code},{nm},{M[mo - 1]},{x}')
        if out: excl[code] = sorted(out)
        e = stdrow[(l, norm(nm))]['영문역사명'].strip()
        site[code] = (l, nm, re.sub(r'\s*\(', ' (', e).replace('’', "'").replace('‘', "'"))
        seq.setdefault(l, []).append((nm, code))

# 데이터
i = t.rindex('`;')
t = t[:i] + '\n'.join(rows) + '\n' + t[i:]
note = ('// 김포골드라인·부산김해경전철·4호선 진접선(별내별가람·오남·진접)·8호선 별내선(다산·별내)은 국토교통부 철도통계 ‘역별 승강차실적(월)’(2025년, 각 운영기관이 보고한 값)의 승차+하차를 달마다 더한 것.\n'
        '// 원자료 오류로 믿을 수 없는 달(김포골드라인 11월·장기역 3월, 별내선 11월)은 숫자를 넣지 않고 아래 EXCLUDED_MONTHS에 적었다.\n'
        'window.STATIONS_CSV')
t = t.replace('window.STATIONS_CSV', note, 1)
t = t.rstrip('\n') + '\n// 원자료 오류로 뺀 달: 역 코드 → 달 목록. 화면에서 ‘자료 없음’과 구별해 보여 준다.\nwindow.EXCLUDED_MONTHS = ' + json.dumps(excl, separators=(',', ':')) + ';\n'
open(J('data.js'), 'w', encoding='utf-8', newline='\n').write(t)

# 영문 이름
n = open(J('names.js'), encoding='utf-8').read().rstrip(); assert n.endswith('});')
n = n[:-3].rstrip() + ', ' + ', '.join(f'"{c}": "{v[2]}"' for c, v in site.items()) + ' });\n'
open(J('names.js'), 'w', encoding='utf-8', newline='\n').write(n)

# 앞뒤 역 (앞 → 다음 순서. 4호선은 진접→오남→별내별가람→불암산, 8호선은 별내→다산→동구릉→구리→장자호수공원→암사역사공원)
s = open(J('neighbors.js'), encoding='utf-8').read()
m = re.search(r'window\.STATION_NEIGHBORS = (\{.*\});', s); nb = json.loads(m.group(1))
code_of = {}
for r in re.finditer(r'^([A-Z0-9]+),([^,\s]+),([^,]+),2025-\d\d,', t, re.M): code_of.setdefault((r.group(1), r.group(3)), r.group(2))
def link(chain):   # [(이름, 코드 또는 None)...]
    for k, (nm, c) in enumerate(chain):
        if not c: continue
        cur = nb.setdefault(c, {'p': [], 'n': []})
        if k: cur['p'] = [[chain[k - 1][0], chain[k - 1][1]]]
        if k + 1 < len(chain): cur['n'] = [[chain[k + 1][0], chain[k + 1][1]]]
link(seq['4'] + [('불암산', '409')])
link(seq['8'] + [(x, code_of[('8', x)]) for x in ['동구릉', '구리', '장자호수공원']] + [('암사역사공원', '2810')])
link(seq['GP'])
link(seq['BG'] + [(x, None) for x in TAIL['BG']])
s = s.replace(m.group(0), 'window.STATION_NEIGHBORS = ' + json.dumps(nb, ensure_ascii=False, separators=(',', ':')) + ';')
open(J('neighbors.js'), 'w', encoding='utf-8', newline='\n').write(s)

# 갈아타기: 테두리만 있던 표시(김포골드·김해경전철, 경춘선 별내의 8호선)를 새 역으로 이어 준다
s = open(J('transfers.js'), encoding='utf-8').read()
m = re.search(r'window\.STATION_TRANSFER = (\{.*\});', s); tr = json.loads(m.group(1))
dat = {}
for r in re.finditer(r'^([A-Z0-9]+),([^,\s]+),([^,]+),2025-\d\d,', t, re.M): dat.setdefault(r.group(2), (r.group(1), norm(r.group(3))))
inv = collections.defaultdict(list)
for c, lst in list(tr.items()):
    for e in lst:
        l = next((k for k, v in PLACE.items() if v == e[0]), None) or ('8' if e[0] == '8' and e[1] is None else None)
        if l and e[1] is None and c in dat:
            tgt = next((cc for cc, v in site.items() if v[0] == l and norm(v[1]) == dat[c][1]), None)
            print('연결', c, dat[c], '→', e[0], tgt)
            if tgt: e[0] = l; e[1] = tgt; inv[tgt].append([dat[c][0], c])
for c, lst in inv.items(): tr[c] = lst
s = s.replace(m.group(0), 'window.STATION_TRANSFER = ' + json.dumps(tr, ensure_ascii=False, separators=(',', ':')) + ';')
open(J('transfers.js'), 'w', encoding='utf-8', newline='\n').write(s)
print({l: sum(1 for v in site.values() if v[0] == l) for l in STD_LINE}, '제외', excl)
