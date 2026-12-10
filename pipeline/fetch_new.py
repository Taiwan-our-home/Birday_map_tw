# -*- coding: utf-8 -*-
"""抓取新增品牌的 Google 門市，寫入 places_new.json。
用法：先準備 new_brands.json（{id: {brand, search, token}}），再 python3 fetch_new.py
"""
import json, math, os, re, time, urllib.parse, urllib.request

BASE = os.environ['PLACES_PROXY_URL']
KEY = os.environ['PLACES_PROXY_KEY']
BBOX = (21.5, 25.6, 119.0, 122.5)
SRC = '/home/ubuntu/bday/new_brands.json'
P = '/home/ubuntu/bday/places_new.json'
todo = json.load(open(SRC))
places = json.load(open(P)) if os.path.exists(P) else {}


def api(params):
    params = dict(params, key=KEY, language='zh-TW', region='tw')
    url = f"{BASE}/v1/maps/proxy/maps/api/place/textsearch/json?" + urllib.parse.urlencode(params)
    for attempt in range(5):
        try:
            with urllib.request.urlopen(url, timeout=30) as r:
                d = json.load(r)
            st = d.get('status')
            if st in ('OK', 'ZERO_RESULTS'):
                return d
            print('  status', st, 'retry', attempt, flush=True)
        except Exception as e:
            print('  err', e, 'retry', attempt, flush=True)
        time.sleep(3 + attempt * 3)
    return {'status': 'ERR', 'results': []}


def norm(s):
    return re.sub(r'\s+', '', s or '').lower()


def in_tw(loc):
    return BBOX[0] <= loc['lat'] <= BBOX[1] and BBOX[2] <= loc['lng'] <= BBOX[3]


def dist(a, b):
    return math.hypot(a[0] - b[0], a[1] - b[1])


def clean_addr(a):
    return re.sub(r'^\d{3,5}', '', a or '').strip()


def fetch(brand, query, token):
    pts = []
    token_next = None
    for page in range(3):
        params = {'query': query}
        if token_next:
            params['pagetoken'] = token_next
            time.sleep(2.2)
        d = api(params)
        for r in d.get('results', []):
            loc = r.get('geometry', {}).get('location')
            name = r.get('name', '')
            if not loc or not in_tw(loc) or norm(token) not in norm(name):
                continue
            p = {'n': name, 'll': [round(loc['lat'], 5), round(loc['lng'], 5)],
                 'addr': clean_addr(r.get('formatted_address', '')), 'pid': r.get('place_id')}
            if any(dist(p['ll'], q['ll']) < 0.0012 for q in pts):
                continue
            pts.append(p)
        token_next = d.get('next_page_token')
        if not token_next:
            break
    return pts


ids = [k for k in todo if not places.get(k)]
print('to fetch', len(ids), flush=True)
for i, oid in enumerate(ids):
    b = todo[oid]
    pts = fetch(b['brand'], b['search'], b['token'])
    if pts:
        places[oid] = pts
    print(f"[{i+1}/{len(ids)}] {b['brand']}: {len(pts)}", flush=True)
    if (i + 1) % 5 == 0:
        json.dump(places, open(P, 'w'), ensure_ascii=False)
    time.sleep(1.0)

json.dump(places, open(P, 'w'), ensure_ascii=False)
print('done', len(places), 'brands', sum(len(v) for v in places.values()), 'points', flush=True)
