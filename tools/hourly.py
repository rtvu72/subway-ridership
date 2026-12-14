# 시간대별 승하차 자료(서울교통공사 일별 CSV, 부산교통공사 일별 CSV)를 역마다 20개 시간대 평균으로 줄여 js/hourly.js를 만든다.
# 사용: python -I tools/hourly.py 서울.csv 부산.csv 인천.csv 프로젝트폴더
# 서울 = 서울교통공사 구간 1~8호선(cp949), 부산 = 1~4호선(utf-8), 인천 = 인천교통공사 1·2·7호선(cp949). 코레일·공항철도·9호선·동해선 등은 시간대 자료가 없어 빠진다.
import sys, csv, re, json, collections, datetime
seoul, busan, incheon, root = sys.argv[1:5]
# 시간대 20칸: 06시 이전, 6-7시 … 23-24시, 24시 이후(자정~)
N = 20
# 휴일 = 토·일 + 2025년 공휴일·대체·임시공휴일
HOL = {'2025-01-01','2025-01-27','2025-01-28','2025-01-29','2025-01-30','2025-03-01','2025-03-03','2025-05-05','2025-05-06',
       '2025-06-03','2025-06-06','2025-08-15','2025-10-03','2025-10-05','2025-10-06','2025-10-07','2025-10-08','2025-10-09','2025-12-25'}
def rest(d): return datetime.date.fromisoformat(d).weekday() >= 5 or d in HOL
# [휴일여부][승차0/하차1] -> 합계와 일수
tot = collections.defaultdict(lambda: [[[0]*N for _ in range(2)] for _ in range(2)])
days = collections.defaultdict(lambda: [set(), set()])
def add(code, d, kind, v):
    r = rest(d); k = 0 if kind == '승차' else 1
    a = tot[code][r][k]
    for i in range(N): a[i] += v[i]
    days[code][r].add(d)
rows = list(csv.reader(open(seoul, encoding='cp949', newline='')))
for r in rows[1:]:
    if not r[1] or r[5] not in ('승차', '하차'): continue
    add(r[3], r[1], r[5], [int(x or 0) for x in r[6:26]])
for r in list(csv.reader(open(busan, encoding='utf-8-sig')))[1:]:
    if not r[2] or r[4] not in ('승차', '하차'): continue
    h = [int(x or 0) for x in r[6:30]]            # 01-02 … 23-24, 24-01
    code = 'b' + r[0]
    add(code, r[2], r[4], [sum(h[0:5])] + h[5:23] + [h[23]])
# 우리 사이트의 월별 합과 맞는지 본다
mon = collections.defaultdict(int); line = {}; byname = {}
data = open(root + '/js/data.js', encoding='utf-8').read()
for m in re.finditer(r'^([A-Z0-9]+),([^,\s]+),([^,]+),(2025-\d\d),(\d+)$', data, re.M):
    mon[m.group(2)] += int(m.group(5)); line[m.group(2)] = m.group(1); byname[(m.group(1), re.sub(r'\(.*\)$', '', m.group(3)))] = m.group(2)
# 인천교통공사 1·2·7호선: 호선과 이름으로 사이트의 역 코드를 찾는다
for r in list(csv.reader(open(incheon, encoding='cp949', newline='')))[1:]:
    if not r[1].startswith('2025') or r[5] not in ('승차', '하차') or r[2] not in ('1', '2', '7'): continue
    code = byname.get(('I' + r[2] if r[2] != '7' else '7', re.sub(r'\(.*\)$', '', r[4]).strip()))
    if code: add(code, r[1], r[5], [int(x or 0) for x in r[6:26]])
    elif r[1].endswith('01-01') and r[5] == '승차': print('코드 못 찾음', r[2], r[4])
out = {}; miss = []; skip = []; worst = (0, '')
for code in sorted(tot, key=lambda c: (c[0] == 'b', c)):
    if code not in mon: miss.append(code); continue
    n_wd, n_we = len(days[code][0]), len(days[code][1])
    whole = sum(sum(tot[code][r][k]) for r in (0, 1) for k in (0, 1))
    diff = abs(whole - mon[code]) / mon[code]
    if diff > 0.03: skip.append((code, line[code], round(diff, 3))); continue   # 월별 자료와 3% 넘게 다르면 다른 자료가 섞인 역이라 뺀다
    if diff > worst[0]: worst = (diff, code)
    avg = lambda r, k: [round(x / max(1, (n_we if r else n_wd))) for x in tot[code][r][k]]
    out[code] = [avg(0, 0), avg(0, 1), avg(1, 0), avg(1, 1)]
print('역', len(out), '사이트에 없는 코드', miss[:10], len(miss), '월합과 가장 크게 다른 역', worst)
print('뺀 역', skip)
print('평일', len(days['222'][0]), '일 휴일', len(days['222'][1]), '일')
head = ('// 시간대별 평균 승하차 인원. 서울교통공사 1~8호선 구간은 ‘역별 일별 시간대별 승하차인원’(2025년), 부산 1~4호선은 부산교통공사 ‘시간대별 승하차인원’(2025년), 인천 1·2호선과 7호선 인천 구간은 인천교통공사 ‘일별 역별 시간대별 이용인원현황’(2025년)을\n'
        '// 역마다 평일과 휴일(토·일·공휴일)로 나눠 하루 평균을 낸 것. 칸은 20개: 06시 이전, 6-7시 … 23-24시, 24시 이후. 순서는 [평일 승차, 평일 하차, 휴일 승차, 휴일 하차].\n')
open(root + '/js/hourly.js', 'w', encoding='utf-8', newline='\n').write(head + 'window.HOURLY = ' + json.dumps(out, separators=(',', ':')) + ';\n')
