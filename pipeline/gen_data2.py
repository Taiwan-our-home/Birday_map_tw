# -*- coding: utf-8 -*-
import json, math, os
from offers import OFFERS

CATS = [
    ('fast', '速食', '🍔', '#FF5A5F'),
    ('tea', '手搖飲', '🧋', '#2EC4B6'),
    ('hotpot', '火鍋', '🍲', '#F2740B'),
    ('bbq', '燒肉', '🍖', '#C0392B'),
    ('noodle', '麵食炸雞', '🍜', '#E8A317'),
    ('dessert', '甜點麵包', '🍰', '#E056A0'),
    ('world', '異國料理', '🥢', '#7C6BFF'),
    ('buffet', '吃到飽', '🍱', '#0E9594'),
    ('hotel', '飯店體驗', '🏨', '#3D7DD8'),
]

OSM_KEYS = {
    'mcd': 'mcd', 'kfc': 'kfc', 'pizzahut': 'pizzahut', 'mos': 'mos', 'chun': 'chun',
    'jenjudan': 'jenjudan', 'daming': 'daming', 'seven': 'seven', 'longjiao': 'longjiao',
    'eggold': 'eggold', 'ice31': 'ice31', 'hotpot2202': 'hotpot2202', 'mii': 'mii',
    'shier': 'shier', 'sanchuang': 'sanchuang', 'xiaohun': 'xiaohun', 'tokyo': 'tokyo',
    'nara': 'nara', 'qingmu': 'qingmu', 'cosmos': 'cosmos', 'haochiu': 'haochiu',
    'dashixiong': 'dashixiong', 'fushengting': 'fushengting', 'zhoudafu': 'zhoudafu',
    'yuzhenxin': 'yuzhenxin', 'santong': 'santong', 'shanghai': 'shanghai',
}

places = json.load(open('/home/ubuntu/bday/places.json'))
osm = json.load(open('/home/ubuntu/bday/points.json'))


def dist(a, b):
    return math.hypot(a[0] - b[0], a[1] - b[1])


def merge(oid):
    pts = [dict(p) for p in places.get(oid, [])]
    key = OSM_KEYS.get(oid)
    if key:
        for p in osm.get(key, []):
            ll = p['ll']
            if any(dist(ll, q['ll']) < 0.0015 for q in pts):
                continue
            pts.append({'n': p.get('n', ''), 'll': ll, 'addr': p.get('addr', '')})
    return pts


data = {'cats': [{'id': c[0], 'label': c[1], 'emoji': c[2], 'color': c[3]} for c in CATS], 'offers': []}
for (oid, brand, cat, offer, cond, tags, src_label, src_url, query, token) in OFFERS:
    data['offers'].append({
        'id': oid, 'brand': brand, 'cat': cat, 'offer': offer, 'cond': cond,
        'tags': tags, 'srcLabel': src_label, 'srcUrl': src_url,
        'search': query, 'points': merge(oid),
    })

with open('/home/ubuntu/bdaymap/data.js', 'w') as f:
    f.write('window.BDAY_DATA = ')
    json.dump(data, f, ensure_ascii=False, separators=(',', ':'))
    f.write(';\n')

n_points = sum(len(o['points']) for o in data['offers'])
print('offers', len(data['offers']), 'points', n_points, 'size', os.path.getsize('/home/ubuntu/bdaymap/data.js'))
print('no points:', [o['brand'] for o in data['offers'] if not o['points']])
print('top:', sorted([(len(o['points']), o['brand']) for o in data['offers']], reverse=True)[:8])
