import json

pts = json.load(open('/home/ubuntu/bday/points.json'))

S = 'https://www.threads.com/share/_8YPJ5aR6'
SRC2 = 'https://www.threads.com/@missyou1202/post/DgaLsmBEg7R'

# id, brand, cat, offer, cond, tags, source, pointsKey, searchQuery, note
OFFERS = [
 ('mcd', '麥當勞', 'fast', '生日禮 89 元兌換券（大麥克／勁辣雞腿堡＋小薯）',
  '當月壽星，需麥當勞 APP 會員', ['member', 'coupon'], S, 'mcd', '麥當勞', ''),
 ('kfc', '肯德基', 'fast', 'PK 雙饗卡生日禮金 50 元（滿 79 折抵）',
  '當月壽星，需加入 PK 雙饗卡', ['member', 'coupon'], S, 'kfc', '肯德基', ''),
 ('pizzahut', '必勝客', 'fast', 'PK 雙饗卡生日禮金 50 元（滿 79 折抵）',
  '當月壽星，需加入 PK 雙饗卡', ['member', 'coupon'], S, 'pizzahut', '必勝客', ''),
 ('mos', '摩斯漢堡', 'fast', '紅茶買一送一',
  '網友分享，依門市公告為準', ['bogo'], S, 'mos', '摩斯漢堡', ''),
 ('chun', '鮮茶道', 'tea', '免費兌換紅茶一杯',
  '當月壽星，需會員／APP', ['free', 'member'], S, 'chun', '鮮茶道', ''),
 ('jenjudan', '珍煮丹', 'tea', '買一送一',
  '當月壽星，多為 Ocard 或官方會員發券', ['bogo'], S, 'jenjudan', '珍煮丹', ''),
 ('daming', '大茗本位製茶堂', 'tea', '酪梨奶蓋冬瓜露兌換券（消費任一飲品即送）',
  '當月壽星，需先加入會員', ['member', 'coupon'], S, 'daming', '大茗 生日禮', ''),
 ('seven', '七盞茶', 'tea', '免費換任一飲品',
  '加官方 LINE 即可領取', ['free', 'member'], S, 'seven', '七盞茶', ''),
 ('longjiao', '龍角手作茶', 'tea', 'Ocard 會員生日優惠',
  '網友推薦，券種依 Ocard 公告', ['member'], S, 'longjiao', '龍角 手作茶', ''),
 ('eggold', '蛋金固古早味蛋糕', 'dessert', 'Ocard 會員生日優惠',
  '網友推薦，券種依 Ocard 公告', ['member'], S, 'eggold', '蛋金固 古早味蛋糕', ''),
 ('ice31', '31 冰淇淋', 'dessert', '生日單球免費兌換',
  '當月壽星，需會員', ['free', 'member'], SRC2, 'ice31', '31冰淇淋', ''),
 ('hotpot2202', '22:02 火鍋。樂活', 'hotpot', '當日壽星幾歲就送幾片梅花豬肉',
  '生日當天用餐＋完成 Google 評論；素食可換菇類', ['birthday', 'review'], S, 'hotpot2202', '22:02 火鍋', ''),
 ('mii', '米炭火燒肉小酒館', 'hotpot', '壽星送龍蝦',
  '網友分享，依店家公告為準', ['free'], S, 'mii', '米炭火燒肉', ''),
 ('heye', '和爺麻辣（北門店）', 'hotpot', '當月壽星牛五花／梅花豬／蛤蜊三選一；龍蝦加購 588 元',
  '出示證件，當月每日可用（台南）', ['month', 'id'], S, 'heye', '和爺麻辣 台南', '需查門市'),
 ('yimushi', '一畝食鍋', 'hotpot', '當日壽星幾歲送幾隻蝦',
  '生日當天＋Google 評論五星', ['birthday', 'review'], SRC2, 'yimushi', '一畝食鍋', '需查門市'),
 ('shier', '十二段鍋物堂', 'hotpot', '會員生日禮：五花牛或梅花豬肉品兌換券',
  '當月壽星，需會員', ['member', 'coupon'], S, 'shier', '十二段鍋物堂', ''),
 ('sanchuang', '三商巧福', 'noodle', '原汁牛肉麵＋燙青菜＋飲料買一送一；三商炸雞買雞腿送雞柳條',
  '需三商 i 美食卡 APP', ['bogo', 'member'], S, 'sanchuang', '三商巧福', ''),
 ('xiaohun', '銷魂麵舖', 'noodle', 'Ocard 生日禮（網友評「真的頂」）',
  '當月壽星，需 Ocard 會員', ['member'], S, 'xiaohun', '銷魂麵舖', ''),
 ('dashixiong', '大師兄牛肉麵', 'noodle', '牛肉麵買一送一＋拌麵 1 包',
  '當月壽星，需會員', ['bogo', 'member'], SRC2, 'dashixiong', '大師兄牛肉麵', ''),
 ('fushengting', '福勝亭', 'noodle', '牛肉麵買一送一＋註冊禮燙青菜',
  '當月壽星，需會員', ['bogo', 'member'], SRC2, 'fushengting', '福勝亭', ''),
 ('zhoudafu', '粥大福', 'noodle', '買一送一（可不同口味，送低價者）',
  '當月壽星，需會員', ['bogo'], SRC2, 'zhoudafu', '粥大福', ''),
 ('puffy', '泡芙爺爺', 'dessert', '買兩顆泡芙送一顆日式泡芙',
  '當月壽星，需會員', ['member', 'coupon'], S, 'puffy', '泡芙爺爺', '需查門市'),
 ('haochiu', '好丘 Good Cho\'s', 'dessert', '任意消費送一顆貝果',
  '當月壽星，需會員', ['free', 'member'], SRC2, 'haochiu', '好丘', ''),
 ('yuzhenxin', '裕珍馨', 'dessert', '生日 100 元現折＋入會 30 元現折',
  '當月壽星，需會員', ['coupon', 'member'], SRC2, 'yuzhenxin', '裕珍馨', ''),
 ('santong', '三統漢菓子', 'dessert', '100 點購物金無低消折抵',
  '註冊會員即可，當月壽星', ['member', 'coupon'], SRC2, 'santong', '三統漢菓子', ''),
 ('ladynara', 'Lady nara', 'world', '低消 200 元換專屬甜點一份',
  '當月壽星，需會員電子券', ['member', 'coupon'], S, 'ladynara', 'Lady nara', '需查門市'),
 ('tokyo', '東京純豆腐', 'world', '來店消費換韭菜煎餅一份',
  '當月壽星，需電子優惠券', ['member', 'coupon'], S, 'tokyo', '東京純豆腐', ''),
 ('nara', 'NARA Thai Cuisine', 'world', '來店消費送摩摩喳喳一份',
  '當月壽星，需電子禮物券', ['member', 'coupon'], S, 'nara', 'NARA Thai Cuisine', ''),
 ('qingmu', '晴木千層豬排', 'world', '換起司迷你千層豬排一份',
  '當月壽星，需電子禮物券', ['member', 'coupon'], S, 'qingmu', '晴木千層豬排', ''),
 ('cosmos', '天成飯店 Cosmos CLUB', 'hotel', '入會 125 點換麵包／咖啡／蛋糕；生日當月送 120 元蛋糕券',
  '下載 APP 註冊並填生日（推薦碼 2026008388 多送 25 點）', ['member', 'month'], S, 'cosmos', '天成飯店', '需看證件'),
 ('shanghai', '草山金工（台中）', 'hotel', '當月壽星手作體驗優惠（戒指／手環／項鍊）',
  '當月壽星，建議先私訊預約', ['month'], S, 'shanghai', '草山金工 台中', ''),
]

CATS = [
 ('fast', '速食', '🍔', '#FF5A5F'),
 ('tea', '手搖飲', '🧋', '#2EC4B6'),
 ('hotpot', '火鍋燒肉', '🔥', '#F2740B'),
 ('noodle', '麵食炸雞', '🍜', '#E8A317'),
 ('dessert', '甜點麵包', '🍰', '#E056A0'),
 ('world', '異國料理', '🍽️', '#7C6BFF'),
 ('hotel', '飯店體驗', '🏨', '#3D7DD8'),
]

data = {'cats': [{'id': c[0], 'label': c[1], 'emoji': c[2], 'color': c[3]} for c in CATS], 'offers': [], 'points': pts}
for (oid, brand, cat, offer, cond, tags, src, pkey, search, note) in OFFERS:
    data['offers'].append({
        'id': oid, 'brand': brand, 'cat': cat, 'offer': offer, 'cond': cond,
        'tags': tags, 'src': src, 'points': pts.get(pkey, []), 'search': search, 'note': note,
    })

with open('/home/ubuntu/bdaymap/data.js', 'w') as f:
    f.write('window.BDAY_DATA = ')
    json.dump(data, f, ensure_ascii=False, separators=(',', ':'))
    f.write(';\n')

print('offers', len(data['offers']), 'with points', sum(1 for o in data['offers'] if o['points']))
import os
print('size', os.path.getsize('/home/ubuntu/bdaymap/data.js'))
