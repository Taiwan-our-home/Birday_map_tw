# -*- coding: utf-8 -*-
"""補抓 fetch_new.py 查無門市的品牌：改用較寬鬆的名稱比對（品牌前 2 字或英文詞）。"""
import json, math, os, re, time, urllib.parse, urllib.request

BASE = os.environ['PLACES_PROXY_URL']
KEY = os.environ['PLACES_PROXY_KEY']
BBOX = (21.5, 25.6, 119.0, 122.5)
SRC = '/home/ubuntu/bday/new_brands.json'
P = '/home/ubuntu/bday/places_new.json'
todo = json.load(open(SRC))
places = json.load(open(P))


def api(params):
    params = dict(params, key=KEY, language='zh-TW', region='tw')
    url = f"{BASE}/v1/maps/proxy/maps/api/place/textsearch/json?" + urllib.parse.urlencode(params)
    for attempt in range(4):
        try:
            with urllib.request.urlopen(url, timeout=30) as r:
                d = json.load(r)
            if d.get('status') in ('OK', 'ZERO_RESULTS'):
                return d
        except Exception as e:
            print('  err', e, flush=True)
        time.sleep(3)
    return {'results': []}


def norm(s):
    return re.sub(r'[\s\-_·・．.,，。、()（）\[\]【】/|+&]', '', s or '').lower()


def dist(a, b):
    return math.hypot(a[0] - b[0], a[1] - b[1])


def clean_addr(a):
    return re.sub(r'^\d{3,5}', '', a or '').strip()


miss = [(k, v) for k, v in todo.items() if not places.get(k)]
print('retry', len(miss), flush=True)
for i, (oid, b) in enumerate(miss):
    brand = b['brand']
    nb = norm(brand)
    keys = [nb[:2]]
    cjk = re.sub(r'[^\u4e00-\u9fff]', '', brand)
    if len(cjk) >= 2 and cjk[:2] not in keys:
        keys.append(cjk[:2])
    if len(cjk) >= 4:
        keys.append(cjk[:4])
    pts = []
    for q in (brand, brand.split()[0] if ' ' in brand else brand, cjk[:4] or brand):
        d = api({'query': q + ' 台灣'})
        for r in d.get('results', []):
            loc = r.get('geometry', {}).get('location')
            name = norm(r.get('name', ''))
            if not loc or not (BBOX[0] <= loc['lat'] <= BBOX[1] and BBOX[2] <= loc['lng'] <= BBOX[3]):
                continue
            if not any(k and k in name for k in keys):
                continue
            p = {'n': r.get('name', ''), 'll': [round(loc['lat'], 5), round(loc['lng'], 5)],
                 'addr': clean_addr(r.get('formatted_address', '')), 'pid': r.get('place_id')}
            if any(dist(p['ll'], x['ll']) < 0.0012 for x in pts):
                continue
            pts.append(p)
        if len(pts) >= 3:
            break
        time.sleep(1.0)
    if pts:
        places[oid] = pts
    print(f"[{i+1}/{len(miss)}] {brand}: {len(pts)}", flush=True)
    time.sleep(1.0)

json.dump(places, open(P, 'w'), ensure_ascii=False)
print('done', len(places), 'brands', sum(len(v) for v in places.values()), 'points', flush=True)
