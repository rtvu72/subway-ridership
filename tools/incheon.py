# 인천교통공사 ‘일별 역별 시간대별 이용인원현황’ 중 1·2호선(2025년)을 월별 자료로 바꿔 data.js·names.js·neighbors.js·transfers.js에 덧붙인다.
# 같은 도구를 두 번 돌리면 중복되니, 돌리기 전에 js/를 복사해 두세요.
# 사용: python -I tools/incheon.py 인천.csv std.csv 프로젝트폴더
import sys, csv, re, json, collections
inc, std, root = sys.argv[1:4]
J = lambda p: root + '/js/' + p
base = lambda n: re.sub(r'\(.*\)$', '', n).strip()
rows = [r for r in csv.reader(open(inc, encoding='cp949', newline=''))][1:]
v = collections.defaultdict(lambda: [0] * 12); nm = {}; ln = {}
for r in rows:
    if r[2] not in ('1', '2') or not r[1].startswith('2025') or r[5] not in ('승차', '하차'): continue
    c = 'i' + r[3]; ln[c] = 'I' + r[2]; nm[c] = base(r[4])
    v[c][int(r[1][5:7]) - 1] += sum(int(x or 0) for x in r[6:26])
codes = sorted(v, key=lambda c: (ln[c], int(c[1:])))
M = ['2025-%02d' % m for m in range(1, 13)]
# data.js
t = open(J('data.js'), encoding='utf-8').read(); assert ',i3110,' not in t
i = t.rindex('`;')
t = t[:i] + ''.join(f'{ln[c]},{c},{nm[c]},{m},{x}\n' for c in codes for m, x in zip(M, v[c]) if x) + t[i:]
t = t.replace('window.STATIONS_CSV', '// 인천 1·2호선은 인천교통공사 ‘일별 역별 시간대별 이용인원현황’(2025년)의 승차와 하차를 달마다 더한 것. 2025년 6월에 문을 연 검단호수공원·신검단중앙·아라는 6월부터 있다.\nwindow.STATIONS_CSV', 1)
open(J('data.js'), 'w', encoding='utf-8', newline='\n').write(t)
# 영어 이름
LM = {'I1': '인천지하철 1호선', 'I2': '인천지하철 2호선'}
en = {}
for r in csv.DictReader(open(std, encoding='utf-8')):
    for k, l in LM.items():
        if r['노선명'] == l: en[(k, base(r['역사명']).removesuffix('역'))] = r['영문역사명'].strip()
out = {}
for c in codes:
    e = en.get((ln[c], nm[c]))
    if not e: print('noEN', ln[c], nm[c]); continue
    out[c] = re.sub(r'\s*\(', ' (', e).replace('’', "'")
n = open(J('names.js'), encoding='utf-8').read().rstrip(); assert n.endswith('});')
n = n[:-3].rstrip() + ', ' + ', '.join(f'"{c}": "{e}"' for c, e in out.items()) + ' });\n'
open(J('names.js'), 'w', encoding='utf-8', newline='\n').write(n)
# 앞뒤 역: 역 번호 순서
s = open(J('neighbors.js'), encoding='utf-8').read()
m = re.search(r'window\.STATION_NEIGHBORS = (\{.*\});', s); nb = json.loads(m.group(1))
for l in ('I1', 'I2'):
    seq = [c for c in codes if ln[c] == l]
    for k, c in enumerate(seq):
        nb[c] = {'p': [[nm[seq[k - 1]], seq[k - 1]]] if k else [], 'n': [[nm[seq[k + 1]], seq[k + 1]]] if k + 1 < len(seq) else []}
s = s.replace(m.group(0), 'window.STATION_NEIGHBORS = ' + json.dumps(nb, ensure_ascii=False, separators=(',', ':')) + ';')
open(J('neighbors.js'), 'w', encoding='utf-8', newline='\n').write(s)
# 갈아타기: 이 사이트에 숫자가 없어 null이던 인천 1·2호선 표시를 실제 역으로 잇고, 반대쪽에도 넣는다
s = open(J('transfers.js'), encoding='utf-8').read()
m = re.search(r'window\.STATION_TRANSFER = (\{.*\});', s); tr = json.loads(m.group(1))
dat = collections.defaultdict(dict)
for r in re.finditer(r'^([A-Z0-9]+),([^,\s]+),([^,]+),2025-01,', t, re.M): dat[r.group(1)][base(r.group(3))] = r.group(2)
inv = {}
for c, lst in list(tr.items()):
    for e in lst:
        if e[0] in ('I1', 'I2') and e[1] is None:
            own = next((l for l, d in dat.items() if c in d.values()), None)
            nmx = next((n for l, d in dat.items() for n, cc in d.items() if cc == c), None)
            tgt = next((cc for cc in codes if ln[cc] == e[0] and nm[cc] == nmx), None)
            print('연결', c, own, nmx, '→', e[0], tgt)
            if tgt: e[1] = tgt; inv.setdefault(tgt, []).append([own, c])
for a in codes:                     # 인천 1호선과 2호선 사이: 인천시청
    for b in codes:
        if a != b and ln[a] != ln[b] and nm[a] == nm[b]: inv.setdefault(a, []).append([ln[b], b])
for c, lst in inv.items():
    seen = []; [seen.append(x) for x in lst if x not in seen]; tr[c] = seen
s = s.replace(m.group(0), 'window.STATION_TRANSFER = ' + json.dumps(tr, ensure_ascii=False, separators=(',', ':')) + ';')
open(J('transfers.js'), 'w', encoding='utf-8', newline='\n').write(s)
print('역', len(codes), {l: sum(1 for c in codes if ln[c] == l) for l in ('I1', 'I2')})
