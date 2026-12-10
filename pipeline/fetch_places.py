# -*- coding: utf-8 -*-
import json, math, os, re, sys, time, urllib.parse, urllib.request
from offers import OFFERS

BASE = os.environ['PLACES_PROXY_URL']
KEY = os.environ['PLACES_PROXY_KEY']
BBOX = (21.5, 25.6, 119.0, 122.5)
CITY_Q = ['台北', '桃園', '台中', '台南', '高雄', '花蓮']
BIG = {'mcd', 'kfc', 'pizzahut', 'mos'}
os.makedirs('/home/ubuntu/bday/cache', exist_ok=True)


def api(path, params):
    params = dict(params, key=KEY, language='zh-TW', region='tw')
    url = f"{BASE}/v1/maps/proxy{path}?" + urllib.parse.urlencode(params)
    for attempt in range(3):
        try:
            with urllib.request.urlopen(url, timeout=30) as r:
                return json.load(r)
        except Exception as e:
            time.sleep(2 + attempt * 2)
    return {'status': 'ERR', 'results': []}


def search(q, pages=3):
    out, token = [], None
    for page in range(pages):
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


def dedupe(points):
    out = []
    for p in points:
        if any(dist(p['ll'], q['ll']) < 0.0012 for q in out):
            continue
        out.append(p)
    return out


def clean_addr(a):
    if not a:
        return ''
    a = re.sub(r'^\d{3,5}', '', a).strip()
    return a


results = {}
for idx, o in enumerate(OFFERS):
    oid, brand, query, token = o[0], o[1], o[8], o[9]
    pts = []
    queries = [f'{query} {c}' for c in CITY_Q] if oid in BIG else [query]
    pages = 3 if oid in BIG else 3
    for q in queries:
        for r in search(q, pages):
            loc = r.get('geometry', {}).get('location')
            name = r.get('name', '')
            if not loc or not in_tw(loc):
                continue
            if norm(token) not in norm(name):
                continue
            pts.append({
                'n': name,
                'll': [round(loc['lat'], 5), round(loc['lng'], 5)],
                'addr': clean_addr(r.get('formatted_address', '')),
                'pid': r.get('place_id'),
            })
        time.sleep(0.4)
    results[oid] = dedupe(pts)
    print(f"[{idx+1}/{len(OFFERS)}] {brand}: {len(results[oid])}", flush=True)

json.dump(results, open('/home/ubuntu/bday/places.json', 'w'), ensure_ascii=False)
print('done', sum(len(v) for v in results.values()))
