import sys,csv,io,re,collections,json
inc, kor, guri_dir, std, data_js, names_js = sys.argv[1:7]
M=['2025-%02d'%m for m in range(1,13)]
add=collections.OrderedDict()   # (line,name) -> [12]
# 서해선 (코레일)
WS=['소새울','시흥대야','신천','신현','시흥시청','시흥능곡','달미','선부','시우','원시']
ln=''; k=collections.defaultdict(lambda:[0]*12)
for r in csv.reader(open(kor,encoding='utf-8')):
    if len(r)<15: continue
    if r[0]: ln=r[0]
    if ln=='서해선' and r[1] in WS and r[2] in('승차','하차'):
        k[r[1]]=[a+int(float(b)) for a,b in zip(k[r[1]],r[3:15])]
for s in WS: add[('WS',s)]=k[s]
# 7호선 (인천교통공사)
rows=list(csv.reader(io.StringIO(open(inc,'rb').read().decode('cp949'))))
k=collections.defaultdict(lambda:[0]*12)
for r in rows[1:]:
    if r[2]!='7' or not r[1].startswith('2025'): continue
    n=re.sub(r'\(.*\)$','',r[4]); k[n][int(r[1][5:7])-1]+=sum(int(x or 0) for x in r[6:])
for s in ['까치울','춘의','신중동','부천시청','상동','삼산체육관','굴포천','부평구청','산곡','석남']: add[('7',s)]=k[s]
# 8호선 (구리도시공사): 시트 1~3, 승차 합계(A)=col2, 하차 합계=col9
import glob,os
for f in sorted(glob.glob(os.path.join(guri_dir,'[1-3].csv'))):
    rs=list(csv.reader(open(f,encoding='utf-8')))
    v=[0]*12
    for r in rs:
        m=re.match(r'2025/(\d\d)$',r[0])
        if m: v[int(m.group(1))-1]=int(r[2])+int(r[9])
    add[('8',None,f)]=v
# 구리 시트 이름은 xl.py 출력 순서: 1 구리, 2 장자호수공원, 3 동구릉
gk=[x for x in add if x[0]=='8']
for key,nm in zip(gk,['구리','장자호수공원','동구릉']): add[('8',nm)]=add.pop(key)
for key,v in add.items(): assert all(v), (key,v)
# data.js 고치기
t=open(data_js,encoding='utf-8').read()
codes={}
for m in re.finditer(r'^(\w+),(\w+),([^,]+),',t,re.M): codes[(m.group(1),re.sub(r'\(.*\)$','',m.group(3)))]=m.group(2)
nxt=max(int(c[1:]) for c in codes.values() if c.startswith('n'))+1
body_end=t.rindex('`;')
new_rows=[]; newcodes={}
for (ln,s),v in add.items():
    c=codes.get((ln,s))
    if c:  # 기존 줄 지우고 다시
        t=re.sub(r'^%s,%s,[^\n]*\n'%(ln,c),'',t,flags=re.M)
        lab=s
    else:
        c='n%03d'%nxt; nxt+=1; newcodes[c]=(ln,s); lab=s
    for m,x in zip(M,v): new_rows.append(f'{ln},{c},{lab},{m},{x}')
body_end=t.rindex('`;')
t=t[:body_end]+'\n'.join(new_rows)+'\n'+t[body_end:]
t=t.replace("window.STATIONS_CSV","// 서해선 소새울~원시는 한국철도공사 ‘2025년 광역철도 수송(홈페이지).xlsx’의 승차+하차, 7호선 까치울~석남은 인천교통공사\n// ‘역별 일별 시간대별 이용인원현황’의 승차+하차를 달별로 더한 것, 8호선 구리·동구릉·장자호수공원은 구리도시공사\n// ‘8호선 구리구간 월간 수송인원’의 승차 합계+하차 합계다.\nwindow.STATIONS_CSV",1)
open(data_js,'w',encoding='utf-8',newline='\n').write(t)
# 영어 이름
LM={'WS':'서해선','7':'도시철도 7호선','8':'8호선'}
en={}
for r in csv.DictReader(open(std,encoding='utf-8')):
    n=re.sub(r'\(.*\)$','',r['역사명'].strip()); n=n[:-1] if n.endswith('역') and len(n)>2 else n
    en.setdefault(n,r['영문역사명'].strip())
out={}
for c,(ln,s) in newcodes.items():
    e=en.get(s) or en.get(s+'역')
    e=re.sub(r'\s+\(',' (',e or ''); e=re.sub(r'\bstation\b','Station',e)
    out[c]=e
print(json.dumps(out,ensure_ascii=False,indent=0))
n=open(names_js,encoding='utf-8').read().rstrip()
assert n.endswith('});')
n=n[:-3].rstrip()+', '+', '.join(f'"{c}": "{e}"' for c,e in out.items())+' });\n'
open(names_js,'w',encoding='utf-8',newline='\n').write(n)
print('added',len(newcodes),'replaced',len(add)-len(newcodes))
