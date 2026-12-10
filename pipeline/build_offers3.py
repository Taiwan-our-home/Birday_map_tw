# -*- coding: utf-8 -*-
"""把 Wide research 結果（new_raw.json）整理成 offers3.py 與 new_brands.json。
- 以現有網站資料（data.js 的 216 品牌）去重
- 新結果內部重複品牌合併
- id 用品牌拼音
"""
import json, re, sys
from pypinyin import lazy_pinyin

sys.path.insert(0, '/home/ubuntu/bday')
from offers2 import OFFERS2

RAW = json.load(open('/home/ubuntu/bday/new_raw.json'))
SITE = json.loads(open('/home/ubuntu/bdaymap/data.js').read().split('=', 1)[1].strip().rstrip(';'))

CATS = ['hotpot', 'bbq', 'steak', 'buffet', 'japanese', 'world', 'fast', 'tea',
        'dessert', 'entertainment', 'shopping', 'hotel']


def norm(s):
    return re.sub(r'[\s\-_·・．.,，。、()（）\[\]【】/|+&\u2019\u2018「」]', '', s or '').lower()


site_brands = {norm(o['brand']): o['brand'] for o in SITE['offers']}
site_brands.update({norm(o['brand']): o['brand'] for o in OFFERS2})

rows = []
for ti, t in enumerate(RAW['themes']):
    for o in t['offers']:
        rows.append((CATS[ti], o))

dropped = []
kept = {}
for cat, o in rows:
    brand = (o.get('brand') or '').strip()
    if not brand:
        dropped.append(('empty', o))
        continue
    k = norm(brand)
    if k in site_brands:
        dropped.append((brand, site_brands[k]))
        continue
    dup = None
    for ek, eb in site_brands.items():
        if len(ek) >= 3 and (ek in k or k in ek):
            dup = eb
            break
    if dup:
        dropped.append((brand, dup))
        continue
    if k in kept:
        # 同品牌重複：保留字數較多的說明，合併類別
        a = kept[k]
        if len(o.get('offer', '')) > len(a['o'].get('offer', '')):
            o['_altcat'] = a['cat']
            kept[k] = {'cat': cat, 'o': o}
        else:
            a['o'].setdefault('_altcat', cat)
        continue
    kept[k] = {'cat': cat, 'o': o}


def slug(brand, used):
    py = ''.join(lazy_pinyin(brand))
    s = re.sub(r'[^a-z0-9]', '', py.lower())
    s = s[:18] or 'store'
    base = s
    i = 2
    while s in used:
        s = base + str(i)
        i += 1
    used.add(s)
    return s


def token_of(brand):
    segs = [x for x in re.split(r'\s+', brand) if x]
    if len(segs) > 1:
        cjk = [x for x in segs if re.search(r'[\u4e00-\u9fff]', x)]
        if cjk:
            return re.sub(r'[^\u4e00-\u9fffA-Za-z0-9]', '', cjk[-1])[:6]
    if re.match(r'[\u4e00-\u9fff]', brand):
        return re.sub(r'[^\u4e00-\u9fffA-Za-z0-9]', '', brand)[:3]
    return re.sub(r'[^A-Za-z0-9]', '', brand.split()[0])[:12]


used = {o['id'] for o in OFFERS2}
new = []
for k, v in kept.items():
    o = v['o']
    brand = o['brand'].strip()
    oid = slug(brand, used)
    tags = [t for t in (o.get('tags') or []) if t in
            {'birthday', 'month', 'week', 'member', 'id', 'free', 'discount', 'gift'}]
    new.append(dict(
        id=oid, brand=brand, cat=v['cat'], offer=(o.get('offer') or '').strip(),
        cond=(o.get('cond') or '').strip(), tags=tags or ['month'],
        srcLabel=(o.get('sourceLabel') or '').strip(), srcUrl=(o.get('sourceUrl') or '').strip(),
        search=brand + ' 台灣', token=token_of(brand),
        region=(o.get('region') or '全台').strip(),
        official=(o.get('officialUrl') or '').strip(), note=(o.get('note') or '').strip(),
        evidence=(o.get('evidence') or '').strip(), altcat=o.get('_altcat')))

new.sort(key=lambda x: (CATS.index(x['cat']), x['brand']))
json.dump(new, open('/home/ubuntu/bday/new_offers_clean.json', 'w'), ensure_ascii=False, indent=1)
json.dump({o['id']: {'brand': o['brand'], 'search': o['search'], 'token': o['token']} for o in new},
          open('/home/ubuntu/bday/new_brands.json', 'w'), ensure_ascii=False, indent=1)

with open('/home/ubuntu/bday/new_offers_clean.tsv', 'w') as f:
    f.write('cat\tbrand\toffer\tcond\tsrc\tregion\n')
    for o in new:
        f.write('\t'.join([o['cat'], o['brand'], o['offer'], o['cond'], o['srcUrl'], o['region']]) + '\n')

print('dropped', len(dropped), 'new', len(new))
for d in dropped:
    print('  drop', d[0], '<->', d[1])
