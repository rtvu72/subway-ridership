import zipfile, sys, re, csv, xml.etree.ElementTree as ET
src, out = sys.argv[1:3]
z = zipfile.ZipFile(src)
ns = {'m': 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}
ss = []
if 'xl/sharedStrings.xml' in z.namelist():
    for si in ET.fromstring(z.read('xl/sharedStrings.xml')).findall('m:si', ns):
        ss.append(''.join(t.text or '' for t in si.iter('{%s}t' % ns['m'])))
sheet = sorted(n for n in z.namelist() if re.match(r'xl/worksheets/sheet\d+\.xml', n))[0]
root = ET.fromstring(z.read(sheet))
col = lambda ref: sum((ord(ch) - 64) * 26 ** i for i, ch in enumerate(reversed(re.match(r'[A-Z]+', ref).group())))
rows = []
for r in root.iter('{%s}row' % ns['m']):
    vals = {}
    for c in r.findall('m:c', ns):
        v = c.find('m:v', ns); t = c.get('t')
        if t == 'inlineStr': x = ''.join(e.text or '' for e in c.iter('{%s}t' % ns['m']))
        elif v is None: x = ''
        elif t == 's': x = ss[int(v.text)]
        else: x = v.text
        vals[col(c.get('r')) - 1] = x
    if vals: rows.append([vals.get(i, '') for i in range(max(vals) + 1)])
with open(out, 'w', encoding='utf-8', newline='') as f: csv.writer(f).writerows(rows)
print(len(rows), rows[0])
