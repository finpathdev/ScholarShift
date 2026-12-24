"""Produce a small, public, institution-level offline index. No user data or key."""
import csv, io, json, re, urllib.request, zipfile, datetime, pathlib
BASE = 'https://ed-public-download.scorecard.network/downloads/'
fallback = 'Most-Recent-Cohorts-Institution_05192025.zip'
dest = pathlib.Path('colleges.json')
def fetch(url):
    req = urllib.request.Request(url, headers={'User-Agent':'ScholarShift/1.0 (public college data refresh)'})
    with urllib.request.urlopen(req, timeout=90) as response:
        return response.read()
def date(name):
    return datetime.datetime.strptime(name[-12:-4],'%m%d%Y').date()
files = {fallback,'Most-Recent-Cohorts-Institution_11022026.zip','Most-Recent-Cohorts-Institution_06102026.zip'}
for url in ['https://catalog.data.gov/dataset/college-scorecard','https://collegescorecard.ed.gov/data/']:
    try:
        html = fetch(url).decode()
        if 'collegescorecard.ed.gov' in url:
            from urllib.parse import urljoin
            scripts=re.findall(r'<script[^>]*?src="([^"]+\.js[^"]*)"',html)
            for script in scripts[:20]:
                src=urljoin(url,script)
                if src.startswith('https://collegescorecard.ed.gov/'):
                    try:
                        html += fetch(src).decode()
                    except Exception:
                        continue
            print('Official data page releases:',set(re.findall(r'Most-Recent-Cohorts-Institution_\d{8}\.zip',html)))
        files.update(re.findall(r'Most-Recent-Cohorts-Institution_\d{8}\.zip',html))
    except Exception as e:
        print('Catalog unavailable',e)
old = json.loads(dest.read_text()) if dest.exists() else {}
def amount(row,key):
    try:
        x = float(row[key])
        if 0 <= x <= 999999:
            return int(x) if x.is_integer() else x
    except (TypeError, ValueError, KeyError):
        pass
    return None
for name in sorted(files,key=date,reverse=True):
    if old.get('release','') > date(name).isoformat():
        break
    try:
        print('Checking',name,flush=True)
        archive = zipfile.ZipFile(io.BytesIO(fetch(BASE+name)))
        entry = next(n for n in archive.namelist() if n.lower().endswith('.csv') and '__MACOSX' not in n)
        rows=[]
        with archive.open(entry) as raw:
            for r in csv.DictReader(io.TextIOWrapper(raw,encoding='utf-8-sig')):
                if r.get('CURROPER')=='0' or not r['UNITID'].isdigit(): continue
                rate=amount(r,'C150_4' if r.get('ICLEVEL')=='1' else 'C150_L4')
                rows.append([int(r['UNITID']),r['INSTNM'],r['CITY'],r['STABBR'],amount(r,'TUITIONFEE_IN'),amount(r,'TUITIONFEE_OUT'),rate,amount(r,'GRAD_DEBT_MDN'),amount(r,'MD_EARN_WNE_P10')])
        if len(rows)<3000 or any(sum(x[i] is not None for x in rows)<500 for i in [4,5,6,7,8]):
            raise ValueError('Unexpected coverage. Keeping previous index.')
        obj=dict(release=date(name).isoformat(),source=BASE+name,rows=rows)
        dest.write_text(json.dumps(obj,ensure_ascii=False,separators=(',',':'))+'\n')
        print('Indexed',len(rows),'institutions')
        break
    except Exception as e:
        print('Could not process',name,e)
else:
    raise SystemExit('No validated release available')
