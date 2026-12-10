# -*- coding: utf-8 -*-
"""為 offers2 新增的品牌抓 Google Places 門市，合併進 places.json。"""
import json, math, os, re, time, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
from offers2 import OFFERS2

BASE = os.environ['PLACES_PROXY_URL']
KEY = os.environ['PLACES_PROXY_KEY']
BBOX = (21.5, 25.6, 119.0, 122.5)
CITY_Q = ['台北', '桃園', '台中', '台南', '高雄', '花蓮']
BIG = {'mcd', 'kfc', 'pizzahut', 'mos', 'mcdonald', 'ikea', 'family'}
P = '/home/ubuntu/bday/places.json'
places = json.load(open(P))


def api(path, params):
    params = dict(params, key=KEY, language='zh-TW', region='tw')
    url = f"{BASE}/v1/maps/proxy{path}?" + urllib.parse.urlencode(params)
    for attempt in range(3):
        try:
            with urllib.request.urlopen(url, timeout=30) as r:
                return json.load(r)
        except Exception:
            time.sleep(2 + attempt * 2)
    return {'status': 'ERR', 'results': []}


def search(q, pages=3):
    out, token = [], None
    for _ in range(pages):
        params = {'query': q}
        if token:
            params['pagetoken'] = token
            time.sleep(2.2)
        d = api('/maps/api/place/textsearch/json', params)
        out.extend(d.get('results', []))
        token = d.get('next_page_token')
        if not token:
            break
    return out


def norm(s):
    return re.sub(r'\s+', '', s or '').lower()


def in_tw(loc):
    return BBOX[0] <= loc['lat'] <= BBOX[1] and BBOX[2] <= loc['lng'] <= BBOX[3]


def dist(a, b):
    return math.hypot(a[0] - b[0], a[1] - b[1])


def clean_addr(a):
    return re.sub(r'^\d{3,5}', '', a or '').strip()


def dedupe(points):
    out = []
    for p in points:
        if any(dist(p['ll'], q['ll']) < 0.0012 for q in out):
            continue
        out.append(p)
    return out


def fetch(o):
    oid, brand, query, token = o['id'], o['brand'], o['search'], o['token']
    if oid in places and places[oid]:
        return oid, places[oid]
    pts = []
    queries = [f'{query} {c}' for c in CITY_Q] if oid in BIG else [query]
    for q in queries:
        for r in search(q):
            loc = r.get('geometry', {}).get('location')
            name = r.get('name', '')
            if not loc or not in_tw(loc) or norm(token) not in norm(name):
                continue
            pts.append({'n': name, 'll': [round(loc['lat'], 5), round(loc['lng'], 5)],
                        'addr': clean_addr(r.get('formatted_address', '')), 'pid': r.get('place_id')})
        time.sleep(0.3)
    return oid, dedupe(pts)


todo = [o for o in OFFERS2 if not places.get(o['id'])]
print('to fetch', len(todo), flush=True)
done = 0
with ThreadPoolExecutor(max_workers=5) as ex:
    for oid, pts in ex.map(fetch, todo):
        places[oid] = pts
        done += 1
        if done % 10 == 0:
            json.dump(places, open(P, 'w'), ensure_ascii=False)
            print(f'{done}/{len(todo)} {oid} {len(pts)}', flush=True)

json.dump(places, open(P, 'w'), ensure_ascii=False)
print('done', len(places), sum(len(v) for v in places.values()), flush=True)
