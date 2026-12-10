# -*- coding: utf-8 -*-
import json, math, os
from offers2 import OFFERS2

CATS = [
    ('hotpot', '火鍋', '🍲', '#F2740B'),
    ('bbq', '燒肉', '🍖', '#C0392B'),
    ('steak', '牛排', '🥩', '#A63D40'),
    ('buffet', '吃到飽', '🍱', '#0E9594'),
    ('world', '異國中式', '🥢', '#7C6BFF'),
    ('noodle', '麵食炸雞', '🍜', '#E8A317'),
    ('fast', '速食', '🍔', '#FF5A5F'),
    ('tea', '手搖飲咖啡', '🧋', '#2EC4B6'),
    ('dessert', '甜點麵包', '🍰', '#E056A0'),
    ('entertainment', '娛樂樂園', '🎡', '#5C7CFA'),
    ('shopping', '購物會員', '🛍️', '#8D6E63'),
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
            # 已有 Google 門市時，略過沒有地址的 OSM 點（多半是舊資料或位置粗略）
            if pts and not p.get('addr'):
                continue
            pts.append({'n': p.get('n', ''), 'll': ll, 'addr': p.get('addr', '')})
    return pts


data = {'cats': [{'id': c[0], 'label': c[1], 'emoji': c[2], 'color': c[3]} for c in CATS], 'offers': []}
for o in OFFERS2:
    data['offers'].append({
        'id': o['id'], 'brand': o['brand'], 'cat': o['cat'], 'offer': o['offer'],
        'cond': o['cond'], 'tags': o['tags'], 'region': o.get('region', '全台'),
        'srcLabel': o['srcLabel'], 'srcUrl': o['srcUrl'], 'search': o['search'],
        'points': merge(o['id']),
    })

with open('/home/ubuntu/bdaymap/data.js', 'w') as f:
    f.write('window.BDAY_DATA = ')
    json.dump(data, f, ensure_ascii=False, separators=(',', ':'))
    f.write(';\n')

n_points = sum(len(o['points']) for o in data['offers'])
print('offers', len(data['offers']), 'points', n_points, 'size', os.path.getsize('/home/ubuntu/bdaymap/data.js'))
print('no points:', len([o for o in data['offers'] if not o['points']]),
      [o['brand'] for o in data['offers'] if not o['points']][:20])
print('top:', sorted([(len(o['points']), o['brand']) for o in data['offers']], reverse=True)[:10])
