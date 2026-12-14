import csv,sys,re,collections
src=open(sys.argv[3],encoding='utf-8').read()
ns={"re":re}; exec(src[src.index('LMAP ='):src.index('# 우리 자료')],ns)
LMAP,GJ_GW,clean=ns['LMAP'],ns['GJ_GW'],ns['clean']
t=open(sys.argv[2],encoding='utf-8').read()
ours=set()
for m in re.finditer(r'^(\w+),(\w+),([^,]+),',t,re.M):
    ours.add((m.group(1),re.sub(r'\s*\(.*\)$','',m.group(3))))
miss=collections.defaultdict(list)
for r in csv.DictReader(open(sys.argv[1],encoding='utf-8')):
    nm=r['노선명']; n=clean(r['역사명'])
    ln=('GJ' if n in GJ_GW else '1') if nm=='경원선' else LMAP.get(nm)
    if ln and (ln,n) not in ours: miss[ln].append(n+'('+nm[:4]+','+r['운영기관명'][:6]+')')
for k,v in miss.items(): print(k,len(v),' '.join(v))
