import csv, sys, re, collections, json
std_csv, data_js, out_js = sys.argv[1:4]
LMAP = {'경부선':'1','경인선':'1','장항선':'1','1호선':'1','일산선':'3','안산과천선':'4','경의중앙선':'GJ','분당선':'SB','수인선':'SB',
        '경춘선':'GC','경강선':'GG','인천국제공항선':'AR','우이신설선':'UI','수도권 경량도시철도 신림선':'SL','서해선':'WS',
        '서울 도시철도 9호선':'9','수도권  도시철도 9호선':'9','도시철도 7호선':'7','7호선':'7'}
GJ_GW = {'이촌','서빙고','한남','옥수','응봉','왕십리'}
base = lambda n: re.sub(r'\s*\(.*\)$', '', n).strip()
cand = collections.defaultdict(list)  # name -> [(line, en)]
for r in csv.DictReader(open(std_csv, encoding='utf-8')):
    en = r['영문역사명'].strip()
    if not en: continue
    n = base(re.sub(r'역$', '', r['역사명'].strip()) if re.search(r'\)역$', r['역사명'].strip()) else r['역사명'])
    ln = LMAP.get(r['노선명'])
    keys = {n}
    if n.endswith('역') and len(n) > 2: keys.add(n[:-1])
    for k in keys:
        if r['노선명'] == '경원선': ln = 'GJ' if k in GJ_GW else '1'
        cand[k].append((ln, en))
t = open(data_js, encoding='utf-8').read()
new = sorted({(m.group(1), m.group(2), m.group(3)) for m in re.finditer(r'^(\w+),(n\d+),([^,]+),', t, re.M)})
res, miss, guess = {}, [], []
for l, code, n in new:
    c = cand.get(n) or cand.get(n + '역')
    if not c: miss.append((l, n)); continue
    same = [e for ln, e in c if ln == l]
    pick = collections.Counter(same or [e for _, e in c]).most_common(1)[0][0]
    if not same: guess.append((l, n, pick))
    # 표기 맞추기: 괄호 앞 공백 없애기 (서울교통공사 표기와 같게), 끝의 station 대문자
    pick = re.sub(r'\s+\(', '(', pick).strip()
    pick = re.sub(r'\bstation$', 'Station', pick)
    res[code] = pick
with open(out_js, 'w', encoding='utf-8', newline='\n') as f:
    f.write(json.dumps(res, ensure_ascii=False, indent=0))
print('new', len(new), 'got', len(res), 'miss', miss)
print('other-line guesses', len(guess)); [print(' ', g) for g in guess[:30]]
for k in list(res)[:8]: print(k, res[k])
