"""Build a public index from the official API. Only publish validated records."""
import urllib.error,json,os,datetime,urllib.request,urllib.parse,pathlib,time,sys,math
base='https://api.data.gov/ed/collegescorecard/v1/schools.json'
key=os.getenv('SCORECARD_API_KEY') or 'DEMO_KEY'
dest=pathlib.Path('colleges.json')
now=datetime.datetime.now(datetime.timezone.utc)
date=now.date().isoformat()
old=json.loads(dest.read_text()) if dest.exists() else {}
fresh=old.get('cycle')==date[:7]
start=old['next'] if fresh else 0
if fresh and not start:
    sys.exit(0)
fields=['id','school.name','school.city','school.state','latest.cost.tuition.in_state','latest.cost.tuition.out_of_state','latest.completion.rate_suppressed.overall','latest.aid.median_debt.completers.overall','latest.earnings.10_yrs_after_entry.median']
def number(x):
    return x if type(x) in [int,float] and math.isfinite(x) and 0<=x<=999999 else None
records={r[0]:r for r in old.get('rows',[])}
seen=set(old.get('seen',[]) if fresh else [])
total=0
for page in range(start,start+(25 if key=='DEMO_KEY' else 110)):
    params={'school.operating':1,'sort':'latest.student.size:desc','fields':','.join(fields),'per_page':100,'page':page}
    req=urllib.request.Request(base+'?'+urllib.parse.urlencode(params),headers={'X-Api-Key':key})
    try:
        with urllib.request.urlopen(req,timeout=35) as response:
            data=json.load(response)
    except urllib.error.HTTPError as e:
        print('API status',e.code,e.read(260).decode(errors='ignore').replace(key,'[key]'))
        if page>start and e.code==429:break
        raise
    total=data['metadata']['total']
    batch=data['results']
    if not batch or total<3000:raise ValueError('Incomplete response')
    if page==start:print('Total',total,'fields',list(batch[0].keys()),flush=True)
    for obj in batch:
        row=[obj.get(k) for k in fields]
        if not isinstance(row[0],int) or not row[1]:raise ValueError('Missing ID or name')
        records[row[0]]=row[:4]+[number(x) for x in row[4:]]+[date]
        seen.add(row[0])
    if (page+1)*100>=total:break
    time.sleep(.25)
if len(seen)<500 or sum(r[4]!=None for r in records.values())<300:raise ValueError('Unexpected tuition coverage')
nextpage=(len(seen)+99)//100
if len(seen)>=total*.995:
    nextpage=0
    records={k:r for k,r in records.items() if k in seen}
    seen=set()
obj=dict(cycle=date[:7],next=nextpage,seen=sorted(seen),release=date,total=total,rows=list(records.values()))
print('Indexed',len(records),'coverage',[sum(r[i]!=None for r in records.values()) for i in range(4,9)])
dest.write_text(json.dumps(obj,ensure_ascii=False,separators=(',',':'))+'\n')
