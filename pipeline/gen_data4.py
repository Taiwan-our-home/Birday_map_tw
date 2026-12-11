# -*- coding: utf-8 -*-
"""第四版：OFFERS3（含 Wide research 新抓的優惠）→ 網站 data.js。
門市座標來源：places.json（既有）＋ places_new.json（新品牌），全部是 Google Places。
"""
import json, math
from offers3 import OFFERS3

CATS = [
    ('hotpot', '火鍋', '🍲', '#F2740B'),
    ('bbq', '燒肉', '🍖', '#C0392B'),
    ('steak', '牛排', '🥩', '#A63D40'),
    ('buffet', '吃到飽', '🍱', '#0E9594'),
    ('japanese', '日式料理', '🍣', '#2A9D8F'),
    ('world', '異國中式', '🥢', '#7C6BFF'),
    ('noodle', '麵食炸雞', '🍜', '#E8A317'),
    ('fast', '速食', '🍔', '#FF5A5F'),
    ('tea', '手搖飲咖啡', '🧋', '#2EC4B6'),
    ('dessert', '甜點麵包', '🍰', '#E056A0'),
    ('entertainment', '娛樂樂園', '🎡', '#5C7CFA'),
    ('shopping', '購物會員', '🛍️', '#8D6E63'),
    ('hotel', '飯店體驗', '🏨', '#3D7DD8'),
]

places = json.load(open('/home/ubuntu/bday/places.json'))
try:
    new_places = json.load(open('/home/ubuntu/bday/places_new.json'))
except FileNotFoundError:
    new_places = {}


def dist(a, b):
    return math.hypot(a[0] - b[0], a[1] - b[1])


def merge(oid):
    pts = [dict(p) for p in places.get(oid, [])]
    for p in new_places.get(oid, []):
        if any(dist(p['ll'], q['ll']) < 0.0012 for q in pts):
            continue
        pts.append(dict(p))
    return pts


data = {'cats': [{'id': c[0], 'label': c[1], 'emoji': c[2], 'color': c[3]} for c in CATS],
        'offers': []}
for o in OFFERS3:
    _d = {
        'id': o['id'], 'brand': o['brand'], 'cat': o['cat'], 'offer': o['offer'],
        'cond': o['cond'], 'tags': o['tags'], 'region': o.get('region', '全台'),
        'srcLabel': o['srcLabel'], 'srcUrl': o['srcUrl'], 'search': o['search'],
        'points': merge(o['id']),
    }
    if o.get('joinUrl'):
        _d['joinUrl'] = o['joinUrl']
        _d['joinLabel'] = o.get('joinLabel')
    data['offers'].append(_d)

out = '/home/ubuntu/bdaymap/data.js'
with open(out, 'w') as f:
    f.write('window.BDAY_DATA = ' + json.dumps(data, ensure_ascii=False) + ';\n')
print('offers', len(data['offers']), 'points', sum(len(o['points']) for o in data['offers']))
missing = [o['brand'] for o in data['offers'] if not o['points']]
print('no points:', len(missing), missing)
