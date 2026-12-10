import json, math, re

els = json.load(open('/home/ubuntu/bday/osm.json'))['elements'] + json.load(open('/home/ubuntu/bday/osm2.json'))['elements']

def pt(e):
    if 'lat' in e: return e['lat'], e['lon']
    c = e.get('center')
    if c: return c['lat'], c['lon']
    return None

BRANDS = {
    'mcd': dict(name='麥當勞', match=r'^麥當勞$|^林園麥當勞$'),
    'kfc': dict(name='肯德基', match=r'^肯德基'),
    'pizzahut': dict(name='必勝客', match=r'^必勝客|PIZZA HUT必勝客'),
    'mos': dict(name='摩斯漢堡', match=r'^摩斯漢堡$|^摩斯$'),
    'chun': dict(name='鮮茶道', match=r'^鮮茶道'),
    'jenjudan': dict(name='珍煮丹', match=r'^珍煮丹'),
    'daming': dict(name='大茗本位製茶堂', match=r'^大茗'),
    'seven': dict(name='七盞茶', match=r'^七盞茶'),
    'longjiao': dict(name='龍角手作茶', match=r'^龍角(?!埤)'),
    'eggold': dict(name='蛋金固古早味蛋糕', match=r'^蛋金固'),
    'ice31': dict(name='31冰淇淋', match=r'^31冰淇淋'),
    'hotpot2202': dict(name='22:02 火鍋。樂活', match=r'^22:02'),
    'mii': dict(name='米炭火燒肉小酒館', match=r'^米炭火'),
    'shier': dict(name='十二段鍋物堂', match=r'^十二段'),
    'sanchuang': dict(name='三商巧福', match=r'^三商巧福'),
    'xiaohun': dict(name='銷魂麵舖', match=r'^銷魂麵舖'),
    'tokyo': dict(name='東京純豆腐', match=r'^東京純豆腐'),
    'nara': dict(name='NARA Thai Cuisine', match=r'^NARA'),
    'qingmu': dict(name='晴木千層豬排', match=r'^晴木'),
    'cosmos': dict(name='天成飯店 Cosmos CLUB', match=r'^天成文旅|^天成飯店|^台北花園大酒店'),
    'haochiu': dict(name='好丘 Good Cho\'s', match=r'^好丘'),
    'dashixiong': dict(name='大師兄牛肉麵', match=r'^大師兄牛肉麵'),
    'fushengting': dict(name='福勝亭', match=r'^福勝亭'),
    'zhoudafu': dict(name='粥大福', match=r'^粥大福'),
    'yuzhenxin': dict(name='裕珍馨', match=r'^裕珍馨(?!觀光工廠)'),
    'santong': dict(name='三統漢菓子', match=r'^三統漢菓子|^三統鳳梨酥'),
    'shanghai': dict(name='草山金工', match=r'^草山金工'),
}

def dist(a, b):
    return math.hypot(a[0]-b[0], a[1]-b[1])

out = {}
for e in els:
    t = e.get('tags', {})
    n = t.get('name', '')
    p = pt(e)
    if not p: continue
    for key, b in BRANDS.items():
        if re.search(b['match'], n):
            lst = out.setdefault(key, [])
            # dedupe within ~120 m
            if any(dist(p, q['ll']) < 0.0012 for q in lst):
                continue
            lst.append({'n': n, 'll': [round(p[0], 5), round(p[1], 5)],
                        'addr': t.get('addr:full') or ' '.join(filter(None, [t.get('addr:city', ''), t.get('addr:district', ''), t.get('addr:street', ''), t.get('addr:housenumber', '')]))})
            break

# manual additions (verified coordinates)
extra = {
    'cosmos': [{'n': '天成文旅-華山町', 'll': [25.04354, 121.53041], 'addr': '台北市中正區忠孝東路二段79號'}],
}
for k, v in extra.items():
    out.setdefault(k, []).extend(v)

for k, v in out.items():
    print(k, len(v))
json.dump(out, open('/home/ubuntu/bday/points.json', 'w'), ensure_ascii=False)
print('total points', sum(len(v) for v in out.values()))
