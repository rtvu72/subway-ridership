import sys,csv,io,re,json,collections
hour, kor, std, root = sys.argv[1:5]
J=lambda p: root+'/js/'+p
M=['2025-%02d'%m for m in range(1,13)]
# 1) 부산교통공사: 하루·시간대 → 달별 승차+하차
rows=list(csv.reader(open(hour,encoding='utf-8-sig')))
v=collections.defaultdict(lambda:[0]*12); nm={}
for r in rows[1:]:
    v[r[0]][int(r[2][5:7])-1]+=int(r[5]); nm[r[0]]=r[1]
def bline(no): n=int(no); return 'B1' if n<200 else 'B'+str(n//100)
st=[]  # (line, code, name, months)
for no in sorted(v,key=int): st.append((bline(no),'b'+no,nm[no],v[no]))
# 2) 동해선(코레일 파일, 부산 쪽 부전~태화강)
ln=''; dv=collections.defaultdict(lambda:[0]*12); order=[]
for r in csv.reader(open(kor,encoding='utf-8')):
    if len(r)<15: continue
    if r[0]: ln=r[0]
    if ln=='동해선' and r[1] and r[2] in('승차','하차'):
        n=re.sub(r'\(부산\)$','',r[1])
        if n not in order: order.append(n)
        dv[n]=[a+int(float(b)) for a,b in zip(dv[n],r[3:15])]
stdrows=list(csv.DictReader(open(std,encoding='utf-8')))
dnum={re.sub(r'역$','',r['역사명']):r['역번호'] for r in stdrows if r['노선명']=='동해선'}
for n in order: st.append(('DH','d'+dnum[n],n,dv[n]))
for s in st: assert all(s[3]), s[:3]
# data.js
t=open(J('data.js'),encoding='utf-8').read()
assert ',b95,' not in t
i=t.rindex('`;')
t=t[:i]+''.join(f'{l},{c},{n},{m},{x}\n' for l,c,n,ms in st for m,x in zip(M,ms))+t[i:]
t=t.replace('window.STATIONS_CSV','// 부산 1~4호선은 부산교통공사 ‘시간대별 승하차인원’(2025년 하루·역·시간대별)의 승차와 하차를 달별로 더한 것, 동해선 부전~태화강은\n// 한국철도공사 ‘2025년 광역철도 수송(홈페이지).xlsx’의 승차+하차다.\nwindow.STATIONS_CSV',1)
open(J('data.js'),'w',encoding='utf-8',newline='\n').write(t)
# 같이 쓰는 역: 3호선 수영 → 2호선 수영, 4호선 미남 → 3호선 미남 (개찰구가 하나라 한 호선 쪽에만 잡힘)
code={(l,n):c for l,c,n,_ in st}
sh=[['B3','수영',code[('B2','수영')]],['B4','미남',code[('B3','미남')]]]
s=open(J('shared.js'),encoding='utf-8').read()
arr=json.loads(re.search(r'= (\[.*\]);',s).group(1))+sh
s=re.sub(r'= \[.*\];','= '+json.dumps(arr,ensure_ascii=False)+';',s)
open(J('shared.js'),'w',encoding='utf-8',newline='\n').write(s)
for l,n,c in sh: code[(l,n)]=c+'-'+l
# 영어 이름
LM={'부산 도시철도 1호선':'B1','부산 도시철도 2호선':'B2','부산 도시철도 3호선':'B3','부산 경량도시철도 4호선':'B4','동해선':'DH'}
en={}
for r in stdrows:
    l=LM.get(r['노선명'])
    if l: en[(l,re.sub(r'역$','',r['역사명']).strip())]=r['영문역사명'].strip()
alias={'경성대부경대':'경성대·부경대','국제금융센터부산은행':'국제금융센터·부산은행','윗반송':'동부산대학'}
out={}
for l,c,n,_ in st:
    e=en.get((l,n)) or en.get((l,alias.get(n,''))) or next((v for (ll,nn),v in en.items() if ll==l and nn.replace('·','').startswith(n[:3])),None)
    if not e: print('noEN',l,n); continue
    e=re.sub(r'\s*\(',' (',e).replace('’',"'")
    out[c]=e
nj=open(J('names.js'),encoding='utf-8').read().rstrip(); assert nj.endswith('});')
nj=nj[:-3].rstrip()+', '+', '.join(f'"{c}": "{e}"' for c,e in out.items())+' });\n'
open(J('names.js'),'w',encoding='utf-8',newline='\n').write(nj)
# 앞뒤 역: 역 번호 순서 (동해선은 코레일 파일 순서)
seq={'B1':[n for l,c,n,_ in st if l=='B1'],'B2':[n for l,c,n,_ in st if l=='B2'],
     'B3':['수영']+[n for l,c,n,_ in st if l=='B3'],'B4':['미남']+[n for l,c,n,_ in st if l=='B4'],'DH':order}
nb={}
for l,ns in seq.items():
    for i,n in enumerate(ns):
        nb[code[(l,n)]]={'p':[[ns[i-1],code[(l,ns[i-1])]]] if i else [], 'n':[[ns[i+1],code[(l,ns[i+1])]]] if i+1<len(ns) else []}
s=open(J('neighbors.js'),encoding='utf-8').read().rstrip()+'\n'
s+=('// 부산 1~4호선은 부산교통공사 역 번호 순서(다대포해수욕장→노포, 장산→양산, 수영→대저, 미남→안평), 동해선은 한국철도공사 파일의 역 순서(부전→태화강)를 따랐다.\n'
    'Object.assign(window.STATION_NEIGHBORS, '+json.dumps(nb,ensure_ascii=False,separators=(',',':'))+');\n')
open(J('neighbors.js'),'w',encoding='utf-8',newline='\n').write(s)
# 갈아타기: 표준데이터의 환승노선명 (부산)
TR=[('서면',['B1','B2']),('연산',['B1','B3']),('교대',['B1','DH']),('동래',['B1','B4']),('벡스코',['B2','DH']),('수영',['B2','B3']),
    ('덕천',['B2','B3']),('거제',['B3','DH']),('미남',['B3','B4']),('사상',['B2','BGL']),('대저',['B3','BGL'])]
RAIL={('B1','부산역'):['KTX','ITX'],('B3','구포'):['KTX','ITX'],('DH','부전'):['KTX']}
s=open(J('transfers.js'),encoding='utf-8').read()
i=s.index('window.STATION_TRANSFER = ')
d=json.loads(s[i+len('window.STATION_TRANSFER = '):].rstrip().rstrip(';'))
for n,ls in TR:
    for l in ls:
        if (l,n) in code: d[code[(l,n)]]=[[o, code.get((o,n))] for o in ls if o!=l]
for (l,n),rs in RAIL.items(): d.setdefault(code[(l,n)],[]); d[code[(l,n)]]+= [[x,None] for x in rs]
s=s[:i]+'window.STATION_TRANSFER = '+json.dumps(dict(sorted(d.items())),ensure_ascii=False,separators=(',',':'))+';\n'
open(J('transfers.js'),'w',encoding='utf-8',newline='\n').write(s)
print('stations',len(st),'en',len(out),'nb',len(nb))
