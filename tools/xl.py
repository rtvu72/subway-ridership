import sys, zipfile, re, csv, os
import xml.etree.ElementTree as ET
N='{http://schemas.openxmlformats.org/spreadsheetml/2006/main}'
R='{http://schemas.openxmlformats.org/officeDocument/2006/relationships}'
src, outdir = sys.argv[1:3]
z=zipfile.ZipFile(src)
ss=[]
if 'xl/sharedStrings.xml' in z.namelist():
    for si in ET.fromstring(z.read('xl/sharedStrings.xml')).iter(N+'si'):
        ss.append(''.join(t.text or '' for t in si.iter(N+'t')))
rels={r.get('Id'):r.get('Target') for r in ET.fromstring(z.read('xl/_rels/workbook.xml.rels'))}
wb=ET.fromstring(z.read('xl/workbook.xml'))
def col(ref):
    c=re.match(r'[A-Z]+',ref).group(); n=0
    for ch in c: n=n*26+ord(ch)-64
    return n-1
for i,sh in enumerate(wb.iter(N+'sheet')):
    tgt=rels[sh.get(R+'id')].lstrip('/'); tgt=tgt if tgt.startswith('xl/') else 'xl/'+tgt
    rows=[]
    for row in ET.fromstring(z.read(tgt)).iter(N+'row'):
        cells={}
        for c in row.iter(N+'c'):
            v=c.find(N+'v'); t=c.get('t')
            if t=='inlineStr': val=''.join(x.text or '' for x in c.iter(N+'t'))
            elif v is None: continue
            elif t=='s': val=ss[int(v.text)]
            else: val=v.text
            cells[col(c.get('r'))]=val
        if cells: rows.append([cells.get(k,'') for k in range(max(cells)+1)])
    p=os.path.join(outdir,f'{i}.csv')
    csv.writer(open(p,'w',encoding='utf-8',newline='')).writerows(rows)
    print(i, sh.get('name'), len(rows))
