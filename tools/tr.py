import csv,sys,re,json,math,collections
std, data_js, out = sys.argv[1:4]
LM={'경부선':'1','경인선':'1','장항선':'1','1호선':'1','일산선':'3','안산과천선':'4','과천선':'4','안산선':'4','진접선':'4',
 '경의중앙선':'GJ','경의선':'GJ','중앙선':'GJ','경의중앙':'GJ','분당선':'SB','수인선':'SB','분당':'SB','수인분당선':'SB',
 '경춘선':'GC','전절경춘선':'GC','경춘':'GC','경강선':'GG','인천국제공항선':'AR','공항':'AR','공항철도':'AR','공항철도1호선':'AR','우이신설선':'UI','신림선':'SL',
 '경량신림선':'SL','서해선':'WS','8호선':'8','별내선':'8','김포도시철도':'GOLD','김포골드라인':'GOLD','신분당선':'SBD',
 '인천1호선':'I1','인천2호선':'I2','의정부':'UJB','의정부경전철':'UJB','에버라인':'EVER','용인경전철':'EVER','GTX-A':'GTXA','GTXA':'GTXA','수도권광역급행철도':'GTXA'}
for d in '234567': LM[d+'호선']=d
LM['9호선']='9'
GJ_GW={'이촌','서빙고','한남','옥수','응봉','왕십리'}
ALIAS={'총신대입구':'이수','능길':'신길온천','서울':'서울역'}
def clean(n):
    n=n.strip()
    if n.endswith('역') and len(n)>2 and n!='서울역': n=n[:-1]
    n=re.sub(r'\s*\(.*\)$','',n).strip()
    if n.endswith('역') and len(n)>2 and n!='서울역': n=n[:-1]
    return ALIAS.get(n,n)
def lname(nm, st):
    k=re.sub(r'수도권|서울|도시철도|광역철도|경량|\s','',nm)
    k={'인천도시철도1호선':'인천1호선','인천1':'인천1호선'}.get(k,k)
    if nm.startswith('인천') and '1호선' in nm and '국제' not in nm: return 'I1'
    if nm.startswith('인천') and '2호선' in nm: return 'I2'
    if k=='경원선': return 'GJ' if st in GJ_GW else '1'
    if k in LM: return LM[k]
    if nm in LM: return LM[nm]
    return None
rows=list(csv.DictReader(open(std,encoding='utf-8')))
unk=collections.Counter()
recs=[]
for r in rows:
    n=clean(r['역사명']); ln=lname(r['노선명'],n)
    if not ln: unk[r['노선명']]+=1; continue
    try: p=(float(r['역위도']),float(r['역경도']))
    except ValueError: p=None
    tl=set()
    for t in re.split(r'[+,\n]',r['환승노선명']):
        t=t.strip()
        if not t: continue
        x=lname(t,n)
        if x: tl.add(x)
        else: unk['T:'+t]+=1
    recs.append((ln,n,p,tl))
def dist(a,b):
    x=math.radians(b[1]-a[1])*math.cos(math.radians((a[0]+b[0])/2)); y=math.radians(b[0]-a[0]); return 6371000*math.hypot(x,y)
# 같은 이름 & 300m 안 = 한 환승역
t=open(data_js,encoding='utf-8').read()
ours={}
for m in re.finditer(r'^(\w+),(\w+),([^,]+),',t,re.M):
    ours[(m.group(1),re.sub(r'\(.*\)$','',m.group(3)))]=m.group(2)
res={}; report=[]
for (ln,n),code in ours.items():
    mine=[r for r in recs if r[0]==ln and r[1]==n]
    if not mine: report.append(('NOSTD',ln,n)); continue
    lines=set()
    for r in mine: lines|=r[3]
    for r in recs:
        if r[1]==n and r[2] and any(m[2] and dist(m[2],r[2])<350 for m in mine): lines.add(r[0])
    lines.discard(ln)
    if lines: res[code]=sorted(lines)
json.dump(res,open(out,'w',encoding='utf-8'),ensure_ascii=False)
print(unk.most_common(40)); print(report); print(len(res))
