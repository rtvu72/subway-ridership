import sys,re,json
data_js, shared_js, tr_js = sys.argv[1:4]
t=open(data_js,encoding='utf-8').read()
lab={}
for m in re.finditer(r'^(\w+),(\w+),([^,]+),',t,re.M): lab[m.group(2)]=(m.group(1),re.sub(r'\(.*\)$','',m.group(3)))
for l,n,c in json.loads(re.search(r'= (\[.*\]);',open(shared_js,encoding='utf-8').read()).group(1)): lab[c+'-'+l]=(l,n)
# 한국어 위키백과 각 열차 문서의 정차역(2024-12 ~ 2026-12 기준). 일부 열차만 서는 역도 넣었다.
KTX={'서울역','용산','영등포','광명','수원','행신','수서','평택지제','아산','청량리','상봉','덕소','양평','판교','부발'}
ITX={'서울역','용산','영등포','수원','오산','평택','천안','안양','아산','온양온천','신창','청량리','덕소','양평','용문',
     '옥수','왕십리','상봉','퇴계원','사릉','평내호평','마석','청평','가평','강촌','남춘천','춘천'}
ONLY={'양평':{'GJ'}}   # 5호선 양평은 다른 역
src=open(tr_js,encoding='utf-8').read()
i=src.index('window.STATION_TRANSFER = ')
d=json.loads(src[i+len('window.STATION_TRANSFER = '):].rstrip().rstrip(';'))
seen=set()
for c,(ln,n) in lab.items():
    if n in ONLY and ln not in ONLY[n]: continue
    for tag,S in (('KTX',KTX),('ITX',ITX)):
        if n in S:
            d.setdefault(c,[]); d[c]=[x for x in d[c] if x[0]!=tag]+[[tag,None]]; seen.add(n)
print(sorted((KTX|ITX)-seen))
head=src[:i].replace("// [노선,","// KTX(KTX-이음 포함)·ITX(새마을·마음·청춘) 정차역은 한국어 위키백과의 각 열차 문서(2024년 12월~2026년 12월 기준)에서 옮겼다. 일부 열차만 서는 역도 넣었다.\n// [노선,")
open(tr_js,'w',encoding='utf-8',newline='\n').write(head+'window.STATION_TRANSFER = '+json.dumps(dict(sorted(d.items())),ensure_ascii=False,separators=(',',':'))+';\n')
print(sum(1 for v in d.values() if any(x[0] in('KTX','ITX') for x in v)))
