# -*- coding: utf-8 -*-
"""第四版：OFFERS3（含 Wide research 新抓的優惠）→ 網站 data.js。
門市座標來源：places.json（既有）＋ places_new.json（新品牌），全部是 Google Places。

路徑：預設讀同目錄的 places.json / places_new.json，輸出到 ../data.js；
在其他機器或舊的 /home/ubuntu/bday 佈局上跑時，可用環境變數覆寫：
    BDAY_DATA_DIR=/path/to/pipeline BDAY_OUT=/path/to/data.js python3 gen_data4.py
"""
import json, math, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

from offers3 import OFFERS3


def _resolve_paths():
    data_dir = os.environ.get('BDAY_DATA_DIR')
    if not data_dir:
        data_dir = HERE if os.path.exists(os.path.join(HERE, 'places.json')) else '/home/ubuntu/bday'
    out = os.environ.get('BDAY_OUT')
    if not out:
        candidate = os.path.join(HERE, '..', 'data.js')
        out = candidate if os.path.exists(os.path.join(HERE, '..', 'index.html')) else '/home/ubuntu/bdaymap/data.js'
    return data_dir, out


DATA_DIR, OUT = _resolve_paths()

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

places = json.load(open(os.path.join(DATA_DIR, 'places.json'), encoding='utf-8'))
try:
    new_places = json.load(open(os.path.join(DATA_DIR, 'places_new.json'), encoding='utf-8'))
except FileNotFoundError:
    new_places = {}

# 座標精度：5 位小數約 1 公尺，定位夠用；多餘位數只是讓檔案變大，也讓 120–150 公尺去重不穩。
PRECISION = 5
DEDUPE_DEG = 0.0012  # 約 130 公尺：同品牌兩點在此範圍內視為同一間

# 離島例外：主島框外的點，地址要對得上離島才放行（金門、馬祖、澎湖）
ISLANDS = ('金門', '連江', '馬祖', '澎湖')


def dist(a, b):
    return math.hypot(a[0] - b[0], a[1] - b[1])


def norm_point(p):
    q = dict(p)
    q['ll'] = [round(float(p['ll'][0]), PRECISION), round(float(p['ll'][1]), PRECISION)]
    return q


def merge(oid):
    pts = []
    for src in (places.get(oid, []), new_places.get(oid, [])):
        for p in src:
            q = norm_point(p)
            if any(dist(q['ll'], r['ll']) < DEDUPE_DEG for r in pts):
                continue
            pts.append(q)
    return pts


def outside_tw(ll, addr):
    lat, lng = ll
    if 21.8 <= lat <= 25.4 and 119.4 <= lng <= 122.1:
        return False
    return not any(k in (addr or '') for k in ISLANDS)


data = {'cats': [{'id': c[0], 'label': c[1], 'emoji': c[2], 'color': c[3]} for c in CATS],
        'offers': []}

# 官方入會入口補充：pipeline/joins.json（id → joinUrl / joinLabel / evidence）
# 條目內已有 joinUrl 的以條目為準，其餘用 joins.json 補；資料來源與說明見該檔。
_joins_path = os.path.join(HERE, 'joins.json')
JOINS = json.load(open(_joins_path, encoding='utf-8')) if os.path.exists(_joins_path) else {}
_used = set()

# 入會入口待補的原因（給使用者看的一句話）；沒有列在裡面、又是待補狀態，就直接中止，
# 避免新增「需會員但沒連結也沒說明」的優惠。
_notes_path = os.path.join(HERE, 'pending_join_notes.json')
PENDING_NOTES = json.load(open(_notes_path, encoding='utf-8')) if os.path.exists(_notes_path) else {}

# 實用篩選標記（不用提前加入／一人也能用／不用證件）：pipeline/practical_flags.json
# 只有文字證據支持才標 true、明示相反標 false，未列出＝不足以判定（篩選不通過）。
_flags_path = os.path.join(HERE, 'practical_flags.json')
PRACTICAL = json.load(open(_flags_path, encoding='utf-8')) if os.path.exists(_flags_path) else {}
PRACTICAL_KEYS = ('noAdvanceJoin', 'solo', 'noId')

# 每月查證狀態：pipeline/verification.json（verified/uncertain/changed/delisted + checkedAt）
# 未列出＝尚未查證，網站不顯示標示，不可無證據宣稱已查證。
_ver_path = os.path.join(HERE, 'verification.json')
VERIFICATION = json.load(open(_ver_path, encoding='utf-8')) if os.path.exists(_ver_path) else {}
VER_STATUSES = ('verified', 'uncertain', 'changed', 'delisted')

# 約省金額估算：pipeline/savings.json（estimate_savings.py 產生，口徑見該檔與 savings.json _meta）
# amount null＝無法合理估，網站不顯示金額、排序排最後；不宣稱精確。
# 官方菜單直達：pipeline/menus.json（id → url/label/evidence，逐筆開頁查證）
# 未列出＝無可驗證官方菜單頁，前端 fallback Google 搜尋「品牌 菜單」，不編造網址。
_menus_path = os.path.join(HERE, 'menus.json')
MENUS = json.load(open(_menus_path, encoding='utf-8')) if os.path.exists(_menus_path) else {}
MENU_LABELS = ('官方菜單', '官方商品', '官方票價')

# 推薦怎麼點：pipeline/recommendations.json（id → item/how/reason/sources/strength/checkedAt）
# 至少兩邊一致證據才收錄；未列出＝尚無推薦，前端不顯示按鈕，不編造。
_rec_path = os.path.join(HERE, 'recommendations.json')
RECOMMENDATIONS = json.load(open(_rec_path, encoding='utf-8')) if os.path.exists(_rec_path) else {}

_sav_path = os.path.join(HERE, 'savings.json')
SAVINGS = json.load(open(_sav_path, encoding='utf-8')) if os.path.exists(_sav_path) else {}


def _data_updated():
    """資料最後變動日：offers*.py／joins.json／pending_join_notes.json 最後一次 commit 的日期；
    這些檔有未提交的修改時用今天（台灣時間）。也可用環境變數 BDAY_UPDATED 指定。"""
    env = os.environ.get('BDAY_UPDATED')
    if env:
        return env
    tracked = ['offers.py', 'offers2.py', 'offers3.py', 'joins.json', 'pending_join_notes.json', 'practical_flags.json', 'verification.json', 'savings.json', 'menus.json', 'recommendations.json']
    import subprocess, datetime
    try:
        dirty = subprocess.run(['git', 'status', '--porcelain', '--'] + tracked, cwd=HERE,
                               capture_output=True, text=True).stdout.strip()
        last = subprocess.run(['git', 'log', '-1', '--format=%cs', '--'] + tracked, cwd=HERE,
                              capture_output=True, text=True).stdout.strip()
    except Exception:
        dirty, last = '', ''
    if dirty or not last:
        return datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=8))).strftime('%Y-%m-%d')
    return last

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
    elif JOINS.get(o['id'], {}).get('joinUrl'):
        j = JOINS[o['id']]
        assert j['joinUrl'].startswith('https://'), 'joinUrl not https: %s' % o['id']
        assert j.get('joinLabel'), 'joinLabel missing: %s' % o['id']
        assert 'member' in o['tags'], 'joins.json id without member tag: %s' % o['id']
        _used.add(o['id'])
        _d['joinUrl'] = j['joinUrl']
        _d['joinLabel'] = j['joinLabel']
        if j.get('verifiedAt'):
            _d['verified'] = j['verifiedAt']
    if 'member' in o['tags'] and not _d.get('joinUrl'):
        assert o['id'] in PENDING_NOTES, 'member offer without joinUrl and pending note: %s' % o['id']
        _d['joinNote'] = PENDING_NOTES[o['id']]
    _pf = PRACTICAL.get(o['id'], {}).get('flags', {})
    _true_flags = [k for k in PRACTICAL_KEYS if _pf.get(k) is True]
    assert all(k in PRACTICAL_KEYS for k in _pf), 'unknown practical flag: %s' % o['id']
    if _true_flags:
        _d['practical'] = _true_flags
    # 生日月模式的「需提前加入」提醒：cond 明示需提前（noAdvanceJoin=false）才標，
    # 未判定（345 筆）不標，網站只會說時機不明、建議提早，不編造期限。
    if _pf.get('noAdvanceJoin') is False:
        _d['advanceJoin'] = True
    _ver = VERIFICATION.get(o['id'])
    if _ver:
        assert _ver.get('status') in VER_STATUSES, 'bad verification status: %s' % o['id']
        assert _ver.get('checkedAt'), 'verification without checkedAt: %s' % o['id']
        _d['verification'] = {'status': _ver['status'], 'checkedAt': _ver['checkedAt']}
        if _ver.get('note'):
            _d['verification']['note'] = _ver['note']
    _menu = MENUS.get(o['id'])
    if _menu:
        assert _menu.get('label') in MENU_LABELS, 'bad menu label: %s' % o['id']
        assert re.match(r'^https?://', _menu.get('url', '')), 'bad menu url: %s' % o['id']
        assert _menu.get('evidence'), 'menu without evidence: %s' % o['id']
        _d['menu'] = {'url': _menu['url'], 'label': _menu['label']}
    _rec = RECOMMENDATIONS.get(o['id'])
    if _rec:
        assert _rec.get('item') and _rec.get('how') and _rec.get('reason'), 'recommendation incomplete: %s' % o['id']
        assert _rec.get('strength') in ('strong', 'medium'), 'bad recommendation strength: %s' % o['id']
        assert _rec.get('checkedAt'), 'recommendation without checkedAt: %s' % o['id']
        _srcs = _rec.get('sources') or []
        assert len(_srcs) >= 2, 'recommendation needs >=2 sources: %s' % o['id']
        for _src in _srcs:
            assert _src.get('label') and re.match(r'^https?://', _src.get('url', '')), 'bad recommendation source: %s' % o['id']
        _d['recommend'] = {'item': _rec['item'], 'how': _rec['how'], 'reason': _rec['reason'],
                           'sources': _srcs, 'strength': _rec['strength'], 'checkedAt': _rec['checkedAt']}
    _sav = SAVINGS.get(o['id'])
    if _sav and _sav.get('amount') is not None:
        assert isinstance(_sav['amount'], int) and _sav['amount'] % 10 == 0 and _sav['amount'] > 0, 'bad savings amount: %s' % o['id']
        assert _sav.get('confidence') in ('high', 'medium', 'low'), 'bad savings confidence: %s' % o['id']
        assert _sav.get('basis'), 'savings without basis: %s' % o['id']
        _d['savings'] = {'amount': _sav['amount'], 'basis': _sav['basis'], 'confidence': _sav['confidence']}
    data['offers'].append(_d)

_orphan = sorted(set(JOINS) - _used - {o['id'] for o in OFFERS3 if o.get('joinUrl')})
assert not _orphan, 'joins.json ids not used: %s' % _orphan
_pending_ids = {o['id'] for o in data['offers'] if 'joinNote' in o}
_stale_notes = sorted(set(PENDING_NOTES) - _pending_ids)
assert not _stale_notes, 'pending_join_notes.json ids no longer pending: %s' % _stale_notes
_offer_ids = {o['id'] for o in OFFERS3}
_orphan_flags = sorted(set(PRACTICAL) - _offer_ids - {'_meta'})
assert not _orphan_flags, 'practical_flags.json orphan ids: %s' % _orphan_flags
_orphan_ver = sorted(set(VERIFICATION) - _offer_ids - {'_meta'})
assert not _orphan_ver, 'verification.json orphan ids: %s' % _orphan_ver
_orphan_menus = sorted(set(MENUS) - _offer_ids - {'_meta'})
assert not _orphan_menus, 'menus.json orphan ids: %s' % _orphan_menus
_orphan_sav = sorted(set(SAVINGS) - _offer_ids - {'_meta'})
assert not _orphan_sav, 'savings.json orphan ids: %s' % _orphan_sav
_orphan_rec = sorted(set(RECOMMENDATIONS) - _offer_ids - {'_meta'})
assert not _orphan_rec, 'recommendations.json orphan ids: %s' % _orphan_rec
data['updated'] = _data_updated()
# 本站指紋：整份資料被複製時會跟著帶走，canary_search.js 每週用它搜尋外站
with open(os.path.join(HERE, 'canary.json'), encoding='utf-8') as _f:
    data['canary'] = json.load(_f)['value']

# ---- 輸出前檢查：重複 id、境外座標 ----
ids = [o['id'] for o in data['offers']]
dups = sorted({i for i in ids if ids.count(i) > 1})
assert not dups, 'duplicate id: %s' % dups

bad = [(o['brand'], p['n'], p['ll'], p.get('addr', ''))
       for o in data['offers'] for p in o['points'] if outside_tw(p['ll'], p.get('addr'))]
assert not bad, 'coordinates outside Taiwan: %s' % bad

with open(OUT, 'w', encoding='utf-8') as f:
    f.write('window.BDAY_DATA = ' + json.dumps(data, ensure_ascii=False) + ';\n')

points = sum(len(o['points']) for o in data['offers'])
print('offers', len(data['offers']), 'points', points)
missing = [o['brand'] for o in data['offers'] if not o['points']]
print('no points:', len(missing), missing)
print('written to', OUT)
