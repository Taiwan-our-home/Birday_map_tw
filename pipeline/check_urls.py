import json,concurrent.futures as cf,subprocess
new=json.load(open('new_offers_clean.json'))
urls=sorted({o['srcUrl'] for o in new if o['srcUrl']})
def code(u):
    try:
        r=subprocess.run(['curl','-sS','-o','/dev/null','-w','%{http_code}','-L','--max-time','25',
                          '-A','Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/120 Safari/537.36',u],
                         capture_output=True,text=True,timeout=35)
        return u, r.stdout.strip() or 'ERR'
    except Exception as e:
        return u,'ERR'
with cf.ThreadPoolExecutor(12) as ex:
    res=list(ex.map(code,urls))
json.dump(dict(res),open('url_status.json','w'),ensure_ascii=False,indent=1)
from collections import Counter
print(Counter(c for _,c in res))
for u,c in res:
    if c not in ('200','301','302'):
        print(c,u)
