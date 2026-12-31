#!/usr/bin/env python3
# 約省金額估算 — 依優惠/條件文字規則推估，每筆附 basis 與 confidence，可稽核。
# 讀 ../data.js 的 offers，寫 savings.json。改口徑後重跑本檔再跑 gen_data4.py。
# 2026-12-31 Van 核實口徑：不確定的不顯示。low confidence（階梯折扣取最優、
# 買一送一以類別消費估、幾歲送幾份等）一律 amount=null，徽章與「此區最省」
# 自動排除；免費贈品多品項只計最高一項（避免同品項重複計價、不同時段疊加）；
# 蛋糕依吋數計價；房價折扣/買一送一無公開房價者不估；購物折扣無消費門檻者不估。
import json, re

import os
_here = os.path.dirname(os.path.abspath(__file__))
_raw = open(os.path.join(_here, '..', 'data.js'), encoding='utf-8').read()
_data = json.loads(_raw[len('window.BDAY_DATA = '):-2])
offers = [{k: o[k] for k in ('id', 'brand', 'cat', 'offer', 'cond', 'tags')} for o in _data['offers']]

# 類別典型消費（每人一餐/一次，NT$）— 折扣型估算假設
CAT_SPEND = {'hotpot':600,'bbq':800,'buffet':900,'steak':800,'japanese':600,
 'world':500,'dessert':200,'tea':60,'fast':150,'noodle':200,'shopping':1000,
 'hotel':4000,'entertainment':500}
CAT_NAME = {'hotpot':'火鍋','bbq':'燒肉','buffet':'吃到飽','steak':'牛排','japanese':'日式料理',
 'world':'異國料理','dessert':'甜點','tea':'手搖飲','fast':'速食','noodle':'麵食',
 'shopping':'購物','hotel':'住宿','entertainment':'娛樂'}

# 免費贈品典型價格（關鍵字 -> (價格, 名稱)），由具體到一般排序
ITEM_PRICE = [
 (r'肉蛋糕|肉肉山|肉肉蛋糕|一盤肉|肉一盤|肉肉花', 280, '肉盤'),
 (r'巴斯克', 150, '巴斯克蛋糕'),
 (r'雙拼|拼盤', 320, '拼盤'),
 (r'6吋蛋糕|六吋蛋糕', 600, '6吋生日蛋糕'),
 (r'5吋蛋糕|五吋蛋糕', 450, '5吋生日蛋糕'),
 (r'4吋蛋糕|四吋蛋糕', 350, '4吋生日蛋糕'),
 (r'3吋蛋糕|三吋蛋糕', 200, '3吋生日蛋糕'),
 (r'整顆蛋糕|生日蛋糕|蛋糕乙顆|蛋糕一顆|一整顆.*蛋糕|整顆.*蛋糕', 450, '整顆生日蛋糕（吋數未明示，保守估）'),
 (r'切片蛋糕|蛋糕切片|蛋糕乙片|蛋糕一片|蛋糕一份|蛋糕一塊|單片.*蛋糕|蛋糕單片', 120, '切片蛋糕'),
 (r'蛋糕', 150, '蛋糕'),
 (r'肉盤|肉品拼盤|肉肉蛋糕|肉蛋糕', 280, '肉盤'),
 (r'海鮮拼盤|海鮮盤|海鮮塔', 380, '海鮮拼盤'),
 (r'龍蝦', 500, '龍蝦'),
 (r'干貝', 180, '干貝'),
 (r'生蠔|牡蠣', 150, '生蠔'),
 (r'鮑魚', 200, '鮑魚'),
 (r'和牛', 400, '和牛品項'),
 (r'牛排', 450, '牛排'),
 (r'豬排|雞排|魚排', 280, '排餐主餐'),
 (r'披薩|pizza', 300, '披薩'),
 (r'漢堡', 120, '漢堡'),
 (r'炸雞', 120, '炸雞'),
 (r'雞翅|雞腿', 100, '雞翅/雞腿'),
 (r'薯條', 55, '薯條'),
 (r'冰淇淋|霜淇淋|聖代', 80, '冰淇淋'),
 (r'布丁|奶酪|果凍', 70, '布丁/奶酪'),
 (r'甜點|甜品', 110, '甜點'),
 (r'鬆餅', 180, '鬆餅'),
 (r'可頌|麵包|吐司|貝果|甜甜圈|泡芙|蛋塔|蛋撻|餅乾|馬卡龍|可麗露|費南雪|達克瓦茲|司康|磅蛋糕|布朗尼|提拉米蘇|千層', 80, '烘焙點心'),
 (r'黑輪|甜不辣|米血|貢丸湯', 60, '小吃'),
 (r'流沙包|西多士|菠蘿油|鴨翅|細薯|薯餅|銅鑼燒|冰酥', 90, '餐點'),
 (r'唐揚雞|鹽酥雞|炸雞塊|雞塊', 110, '炸雞品項'),
 (r'海拼|蔬拼', 200, '拼盤'),
 (r'飯糰', 70, '飯糰'),
 (r'白糖粿|絲粑|壽桃|壽喜桃|桃酥', 60, '傳統點心'),
 (r'三明治|漢堡排', 70, '三明治'),
 (r'煎餅|甩餅|蔥油餅|抓餅|蛋餅', 80, '餅類'),
 (r'摩摩喳喳|紅豆湯|綠豆湯|甜湯|湯圓|芋圓|粉圓', 70, '甜湯'),
 (r'比司吉|司康', 60, '比司吉'),
 (r'禮盒', 300, '禮盒'),
 (r'松阪|涎雞|油雞|醉雞|口水雞|白斬雞|烤雞|燒雞|雞肉', 200, '肉品'),
 (r'肉品', 180, '肉品'),
 (r'豆花|愛玉|仙草|剉冰|刨冰|雪花冰', 70, '冰品/豆花'),
 (r'咖啡|拿鐵|美式', 100, '咖啡'),
 (r'珍珠奶茶|奶茶|手搖|飲品|飲料|茶飲|紅茶|綠茶|烏龍|青茶|果茶|檸檬茶|冬瓜茶|酸梅湯|可樂|汽水|果汁|奶昔|冰沙|楊枝甘露|豆漿|鮮奶|牛奶', 60, '飲料'),
 (r'啤酒|調酒|SHOT|紅酒|白酒|清酒|梅酒|香檳|shot', 180, '酒類飲品'),
 (r'壽麵|長壽麵|麵線', 90, '壽麵'),
 (r'拉麵|烏龍麵|義大利麵|拌麵|乾麵|湯麵|米線|河粉', 180, '麵食'),
 (r'壽司|生魚片|刺身|丼飯|牛丼|丼|鰻魚飯|定食|便當|炒飯|燉飯|咖哩飯|滷肉飯', 220, '日式/飯食'),
 (r'火鍋|鍋物|湯底|鍋底', 350, '火鍋品項'),
 (r'沙拉|前菜|開胃菜|小菜|涼拌|泡菜|毛豆|花生', 90, '小菜/前菜'),
 (r'湯品|濃湯|例湯|味噌湯|雞湯', 80, '湯品'),
 (r'水果|果盤|水果盤', 120, '水果'),
 (r'蛋餃|魚餃|燕餃|貢丸|魚丸|花枝漿|蝦滑|餃子|水餃|煎餃|燒賣|小籠包|蒸餃|包子|饅頭', 90, '餃類/火鍋料'),
 (r'蝦子|白蝦|草蝦|天使紅蝦|蝦', 150, '蝦品'),
 (r'蛤蜊|蛤蠣|文蛤', 120, '蛤蜊'),
 (r'螃蟹|蟹', 300, '螃蟹'),
 (r'魚片|鯛魚|鱸魚|鮭魚|魚', 180, '魚品'),
 (r'豬肉|牛肉|羊肉|雞肉|鴨肉|肉片|梅花豬|五花|雪花|培根|香腸|臘肉', 200, '肉品'),
 (r'蔬菜|菜盤|菇類|豆腐|豆皮|玉米|芋頭|南瓜|地瓜|馬鈴薯', 80, '蔬菜/配料'),
 (r'白飯|米飯|飯', 30, '白飯'),
 (r'門票|入場券|入園', 400, '門票'),
 (r'電影票|電影', 300, '電影票'),
 (r'住宿|房晚|一晚', 3000, '住宿一晚'),
 (r'按摩|SPA|spa|足浴', 800, '按摩/SPA'),
 (r'旅行組|旅行套組', 300, '旅行組'),
 (r'護手霜|面膜|保養|化妝|口紅|香水|乳液|洗髮|沐浴|牙膏|牙刷|毛巾|杯子|馬克杯|保溫瓶|提袋|帆布袋|購物袋|鑰匙圈|吊飾|貼紙|徽章|玩偶|公仔', 150, '小禮品'),
]

def r10(x): return int(round(x/10.0)*10)

def estimate(o):
    text = o['offer']; cond = o['cond']; both = text + ' ' + cond
    cat = o['cat']; spend = CAT_SPEND.get(cat, 500)
    parts = []  # (amount, basis, confidence, rule)

    # --- 明確金額型 ---
    # 折抵/現折/抵用/禮金/購物金/折價券/抵用券 X 元（取最大一筆，避免重複計）
    money_hits = []
    for pat, label in [
        (r'(?:折抵|現折|抵用|折價|抵|減)\s*\$?\s*(\d[\d,]*)\s*元', '折抵'),
        (r'(?:禮金|購物金|禮券|折價券|抵用券|優惠券|現金券|回饋金|紅包|儲值金)\s*\$?\s*(\d[\d,]*)\s*元', '禮金/券'),
        (r'\$?\s*(\d[\d,]*)\s*元\s*(?:折價券|抵用券|優惠券|禮券|現金券|購物金|禮金|折抵|抵用)', '券面額'),
        (r'價值\s*\$?\s*(\d[\d,]*)\s*元', '標示價值'),
        (r'(?:送|贈|發放|獲得|領取)\s*\$?\s*(\d[\d,]*)\s*元(?!\s*(?:起|以上|兌換))', '贈送金額'),
        (r'(?:現折|折)\s*\$\s*(\d[\d,]*)', '折抵'),
        (r'(?:滿[^，。]{0,8}?)?折\s*(\d[\d,]*)\s*元', '折抵'),
        (r'\$?\s*(\d[\d,]*)\s*元[^，。；]{0,4}?(?:抵用券|折價券|優惠券|禮券|餐飲券|現金券|購物金)', '券面額'),
        (r'\$?\s*(\d[\d,]*)\s*元(?:兌換)?券', '券面額'),
        (r'價值\s*\$\s*(\d[\d,]*)', '標示價值'),
        (r'\$\s*(\d[\d,]*)\s*(?:抵用券|折價券|禮券|優惠券)', '券面額'),
        (r'(\d[\d,]*)\s*元現折', '折抵'),
        (r'\$\s*(\d[\d,]*)\s*內', '標示價值'),
        (r'(?:美食金|生日券|優惠券)\s*\$?\s*(\d[\d,]*)\s*元', '禮金/券'),
        (r'(?:抵|禮金|折抵)\s*\$\s*(\d[\d,]*)', '折抵'),
    ]:
        for m in re.finditer(pat, text):
            v = int(m.group(1).replace(',', ''))
            if 10 <= v <= 10000:
                money_hits.append((v, label))
    # 排除「滿X折抵Y」中的門檻誤抓：折抵 pattern 已只抓折抵後數字；滿額本身不抓
    if money_hits:
        v, label = max(money_hits)
        cm = re.search(r'(\d[\d,]*)\s*元[^，。；]{0,8}?(\d+)\s*張', text)
        if cm and int(cm.group(1).replace(',','')) == v and int(cm.group(2)) <= 12:
            n = int(cm.group(2)); v = v * n
            parts.append((v, f'優惠明示{label} NT${cm.group(1)} × {n} 張', 'high', 'explicit_money'))
        else:
            parts.append((v, f'優惠明示{label} NT${v}', 'high', 'explicit_money'))

    sp = re.search(r'特價\s*\$?(\d[\d,]*).*?原價\s*\$?(\d[\d,]*)', text)
    if sp:
        save = int(sp.group(2).replace(',','')) - int(sp.group(1).replace(',',''))
        if save > 0: money_hits.append((save, '特價價差'))
    cn = {'一':1,'二':2,'兩':2,'三':3,'四':4,'五':5,'六':6,'七':7,'八':8,'九':9}
    for m in re.finditer(r'(?:現折|折)([一二兩三四五六七八九])(百|十)', text):
        v = cn[m.group(1)] * (100 if m.group(2)=='百' else 10)
        money_hits.append((v, '折抵'))
    if money_hits and not parts:
        v, label = max(money_hits)
        parts.append((v, f'優惠明示{label} NT${v}', 'high', 'explicit_money'))

    # --- 折扣型 X折 ---
    zhe = []
    for m in re.findall(r'(\d+(?:\.\d+)?)\s*折', text):
        z = float(m)
        if z >= 10: z = z / 10.0
        if 1 <= z < 10: zhe.append(z)
    # 飯店類折扣若是用餐而非訂房，以餐飲消費估
    if cat == 'hotel' and re.search(r'用餐|餐廳|咖啡廳|下午茶|自助餐|buffet', text, re.I) and not re.search(r'訂房|入住|房價|住宿', text):
        spend = 900
    pct = [int(m) for m in re.findall(r'(\d+)\s*%\s*(?:off|折扣|優惠)', text, re.I)]
    if zhe and not money_hits:
        z = min(zhe)  # 最優折扣；階梯型取最優並註明
        tiered = len(set(zhe)) > 1
        dspend = spend
        for pat, price, name in ITEM_PRICE:
            if re.search(pat, text) and price > dspend:
                dspend = price; break
        amt = r10(dspend * (10 - z) / 10)
        n_coupon = re.search(r'(\d+)\s*張[^，。]{0,4}券|券\s*(\d+)\s*張', text)
        mult = 1
        if n_coupon:
            mult = min(int(n_coupon.group(1) or n_coupon.group(2)), 12)
            amt = r10(amt * mult)
        basis = f'{z:g}折，以典型消費 NT${dspend} 估' + (f'，共 {mult} 張券' if mult > 1 else '')
        if tiered: basis += '（階梯折扣取最優級距，實際依消費門檻）'
        parts.append((amt, basis, 'low' if tiered else 'medium', 'discount_zhe'))
    elif pct and not money_hits:
        p = max(pct); amt = r10(spend * p / 100)
        parts.append((amt, f'{p}% 折扣，以{CAT_NAME.get(cat,"")}典型消費 NT${spend} 估', 'medium', 'discount_pct'))

    # 半價
    if re.search(r'半價', text) and not zhe and not money_hits:
        amt = r10(spend * 0.5)
        parts.append((amt, f'半價，以{CAT_NAME.get(cat,"")}典型消費 NT${spend} 估', 'medium', 'half_price'))

    # 免服務費
    if re.search(r'免服務費|服務費全免|不收服務費', text) and not parts:
        amt = r10(spend * 0.1)
        parts.append((amt, f'免一成服務費，以典型消費 NT${spend} 估', 'medium', 'no_service_fee'))

    # --- 買一送一 ---
    if re.search(r'買一送一|買1送1|買二送一|第二件半價|第二杯半價|第二份半價', text):
        if re.search(r'第二.半價', text):
            frac, flabel = 0.25, '第二件半價約省四分之一'
        elif re.search(r'買二送一', text):
            frac, flabel = 1/3, '買二送一約省三分之一'
        else:
            frac, flabel = 0.5, '買一送一約省一半'
        # 找品項價
        item = None
        for pat, price, name in ITEM_PRICE:
            if re.search(pat, text):
                item = (price, name); break
        if item:
            amt = r10(item[0]) if frac == 0.5 else r10(item[0] * frac * 2)
            parts.append((amt, f'{flabel}，{item[1]}以 NT${item[0]} 估', 'medium', 'bogo'))
        else:
            amt = r10(spend) if frac == 0.5 else r10(spend * frac * 2)
            parts.append((amt, f'{flabel}，以{CAT_NAME.get(cat,"")}典型消費 NT${spend} 估', 'low', 'bogo_cat'))

    # --- 免費贈品（無明確金額時才計，避免與券重複）---
    free_ctx = re.search(r'免費|招待|贈送|贈|送|兌換|享用|品嚐|品嘗|生日禮|領取|換', text) or (re.search(r'壽星|生日', text) and not parts)
    explicit_label = parts[0][1] if parts and parts[0][3]=='explicit_money' else ''
    gift_value_explicit = bool(re.search(r'贈送金額|標示價值', explicit_label)) or ('兌換券' in text and bool(explicit_label))
    if free_ctx and not gift_value_explicit and not re.search(r'買一送一|買1送1|買二送一', text):
        # 壽星免費（整餐/入場）型
        if re.search(r'(?:壽星|生日)(?:本人)?免費(?=[，。；、]|用餐|入場|入園|暢玩|玩|體驗|住宿|招待$)|免費入場|免費入園|免費暢玩|免費住宿|免費一晚', text):
            amt = r10(spend)
            parts.append((amt, f'壽星免費，以{CAT_NAME.get(cat,"")}典型消費 NT${spend} 估', 'medium', 'free_full'))
        elif re.search(r'同行.*免費|一人免費|1人免費|一位免費|免費一位|免費一人', text):
            amt = r10(spend)
            parts.append((amt, f'同行一人免費，以{CAT_NAME.get(cat,"")}每人典型消費 NT${spend} 估', 'medium', 'free_companion'))
        else:
            scan = re.sub(r'加購[^，。；]*', '', text)
            GROUPS = [{'整顆生日蛋糕','切片蛋糕','巴斯克蛋糕','蛋糕'},
                      {'拼盤','海鮮拼盤'}, {'龍蝦','蝦品'}, {'肉盤','切片蛋糕','蛋糕'}]
            found = []
            for pat, price, name in ITEM_PRICE:
                if any(name in g and any(n in g for _, n in found) for g in GROUPS): continue
                if name == '烘焙點心' and any(n == '排餐主餐' for _, n in found): continue
                if name == '門票' and not re.search(r'免費[^，。]{0,6}門票|門票免費', text): continue
                if re.search(pat, scan) and name not in [f[1] for f in found]:
                    found.append((price, name))
                if len(found) >= 2: break
            # 已有折扣型估算且無明確贈品動詞時，不以品項名誤判贈品
            if any(p[3].startswith('discount') for p in parts) and not re.search(r'送|贈|招待|免費|兌換', text):
                found = []
            if found:
                # 保守口徑：多品項只計最高一項，避免同品項重複計價
                # （如生魚片蛋糕同時命中蛋糕與壽司）與不同時段贈品疊加。
                p, n = max(found)
                amt = r10(p)
                names = f'{n}約 NT${p}' + ('（多品項只計最高一項）' if len(found) > 1 else '')
                conf = 'low' if re.search(r'幾歲|歲數', text) else 'medium'
                parts.append((amt, f'免費贈品：{names}', conf, 'free_item'))

    if not parts:
        # null 理由分類
        if re.search(r'點數|積點|紅利', both): reason = '點數/紅利型，換算依各品牌規則，無法合理估'
        elif re.search(r'抽獎|抽中|機會|轉盤', both): reason = '抽獎型，中獎與否不定，無法合理估'
        elif re.search(r'幾歲|歲數|年齡', both): reason = '依年齡浮動（幾歲送幾份），無法合理估單一金額'
        elif re.search(r'禮物|小禮|神秘|驚喜|福袋|禮包|好禮', both): reason = '贈品內容未明示，無法合理估'
        elif re.search(r'升級|升等|延遲退房|提早入住|迎賓', both): reason = '權益/升級型，無公開價格可估'
        elif re.search(r'資格|專屬|優先|預約', both): reason = '資格/權益型，無法合理估'
        else: reason = '優惠內容無金額或可估品項，無法合理估'
        return {'amount': None, 'basis': reason, 'confidence': 'low', 'rule': 'null'}

    # 合併：明確金額 + 贈品可疊加；折扣與贈品取較大（避免重複計同一優惠）
    rules = [p[3] for p in parts]
    if 'explicit_money' in rules:
        total = sum(p[0] for p in parts if p[3] in ('explicit_money', 'free_item', 'bogo'))
        basis = '；'.join(p[1] for p in parts if p[3] in ('explicit_money', 'free_item', 'bogo'))
        conf = 'high' if len(parts) == 1 else 'medium'
        rule = '+'.join(rules)
    else:
        best = max(parts, key=lambda p: p[0])
        total, basis, conf, rule = best
    return {'amount': r10(total), 'basis': basis, 'confidence': conf, 'rule': rule}

# 人工覆寫：規則會誤判的個案，逐筆註明理由（2026-12-24 抽查）
OVERRIDES = {
 'eslitehotel': {'amount': 180, 'basis': '用餐8折，以餐飲典型消費 NT$900 估；入住贈餐飲折抵金金額未明示，不計', 'confidence': 'medium', 'rule': 'manual'},
 'xiangwenxinktv': {'amount': None, 'basis': '免費慶生服務與代訂蛋糕，無公開價格，無法合理估', 'confidence': 'low', 'rule': 'manual'},
 'qishiyaoyikoucanti': {'amount': 180, 'basis': '免費生日蛋糕雞尾酒，以調酒約 NT$180 估', 'confidence': 'medium', 'rule': 'manual'},
 'jinriyushi': {'amount': 350, 'basis': '免費贈單份料理（鮭魚龍蝦沙拉披薩壽司），以 NT$350 估', 'confidence': 'medium', 'rule': 'manual'},
 'zhuanyunzhanmaozho': {'amount': 250, 'basis': '免費招待主餐一份，以 NT$250 估', 'confidence': 'medium', 'rule': 'manual'},
 'lanew': {'amount': None, 'basis': '依會員等級派發金額差異大，一般會員金額未明示，不確定不顯示', 'confidence': 'low', 'rule': 'manual'},
 'heyifandian': {'amount': None, 'basis': '房價8折但公開房價未明示，無法正確計算，不顯示', 'confidence': 'low', 'rule': 'manual'},
 'tainanyuandongxian2': {'amount': 180, 'basis': '館內餐廳8折，以餐飲典型消費 NT$900 估；入住贈蛋糕紅酒不疊加', 'confidence': 'medium', 'rule': 'manual'},
 'owndays': {'amount': 360, 'basis': '8折，以門檻消費 NT$1,790 計算（1,790×20%）', 'confidence': 'medium', 'rule': 'manual'},
 'ohher': {'amount': None, 'basis': '85折但無消費門檻或典型金額可核實，不確定不顯示', 'confidence': 'low', 'rule': 'manual'},
 'hansheaimer': {'amount': None, 'basis': '獨家生日禮內容未明示，無法合理估，不顯示', 'confidence': 'low', 'rule': 'manual'},
 'quchenshi': {'amount': None, 'basis': '9折最高折 NT$300 為上限而非實際金額，依消費而定，不確定不顯示', 'confidence': 'low', 'rule': 'manual'},
 'meiledi': {'amount': 100, 'basis': '優惠明示現折 NT$100（2至3人同行；4人以上 NT$200，保守取一般情形）', 'confidence': 'high', 'rule': 'manual'},
 'chayatohui': {'amount': None, 'basis': '券面三種優惠依券而定，實際金額不確定，不顯示', 'confidence': 'low', 'rule': 'manual'},
 'laonebakery': {'amount': 300, 'basis': '優惠明示生日禮金 NT$150＋蛋糕禮金 NT$150', 'confidence': 'high', 'rule': 'manual'},
 'powerbeef': {'amount': 120, 'basis': '免費贈品三選一（薯條／生啤酒／炸雞），以炸雞約 NT$120 估（多品項只計最高一項）', 'confidence': 'medium', 'rule': 'manual'},
 'meifu_gmt': {'amount': None, 'basis': '主廚套餐兩人同行一人免費，但套餐價格未明示，無法正確計算，不顯示', 'confidence': 'low', 'rule': 'manual'},
 'meifu_haruyama': {'amount': None, 'basis': '炭火套餐兩人同行一人免費，但套餐價格未明示，無法正確計算，不顯示', 'confidence': 'low', 'rule': 'manual'},
}

results = {}
for o in offers:
    r = OVERRIDES.get(o['id']) or estimate(o)
    if r['amount'] is not None and r['confidence'] == 'low':
        r = {'amount': None, 'basis': r['basis'] + '；信心低，不確定不顯示',
             'confidence': 'low', 'rule': r['rule']}
    results[o['id']] = r

out = {'_meta': {
  '說明': '約省金額估算：依優惠文字規則推估，非店家標價。amount 為 NT$（四捨五入至十位），null＝無法合理估。basis 為估算依據，confidence 為 high/medium/low。',
  '口徑': '2026-12-31 核實版：明示金額取面額；免費贈品以台灣常見價格估且多品項只計最高一項；蛋糕依吋數；買一送一省一份（品項不明者不估）；單一折扣以類別典型消費估，階梯折扣/房價折扣/無門檻購物折扣不估；low confidence 一律不顯示。',
  '產生方式': 'pipeline/estimate_savings.py（規則＋人工覆寫清單），2026-12-24 首版，2026-12-31 依 Van 核實口徑修訂。',
}}
out.update(results)
json.dump(out, open(os.path.join(_here, 'savings.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
from collections import Counter
print('total', len(results))
print('null', sum(1 for r in results.values() if r['amount'] is None))
print(Counter(r['rule'] for r in results.values()))
print(Counter(r['confidence'] for r in results.values() if r['amount'] is not None))
amts = sorted(r['amount'] for r in results.values() if r['amount'] is not None)
print('median', amts[len(amts)//2], 'p90', amts[int(len(amts)*0.9)], 'max', amts[-1])
byid = {o['id']: o for o in offers}
top = sorted(results.items(), key=lambda kv: -(kv[1]['amount'] or 0))[:25]
for i, r in top:
    print(r['amount'], byid[i]['brand'], '|', byid[i]['offer'][:60], '|', r['basis'], r['confidence'], r['rule'])
