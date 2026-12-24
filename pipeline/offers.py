# -*- coding: utf-8 -*-
# id, brand, cat, offer, cond, tags, source_label, source_url, places_query, name_token
TH = 'Threads 討論串'
THU = 'https://www.threads.com/share/_8YPJ5aR6'
BT = 'BEAUTY 美人圈'
BTU = 'https://www.beauty321.com/post/73819'
SS = '食尚玩家'
SSU = 'https://supertaste.tvbs.com.tw/food/361436'
JC = 'Janet Chen 部落格｜2026壽星生日優惠懶人包'
JCU = 'https://janetchen0707.com/birthday-deals-taiwan/'

OFFERS = [
    # ---------- 速食 ----------
    ('mcd', '麥當勞', 'fast', '生日禮 89 元兌換券（大麥克／勁辣雞腿堡＋小薯）', '當月壽星，需麥當勞 APP 會員', ['member', 'coupon'], TH, THU, '麥當勞', '麥當勞'),
    ('kfc', '肯德基', 'fast', 'PK 雙饗卡生日禮金 50 元（滿 79 折抵）', '當月壽星，需加入 PK 雙饗卡', ['member', 'coupon'], BT, BTU, '肯德基', '肯德基'),
    ('pizzahut', '必勝客', 'fast', 'PK 雙饗卡生日禮金 50 元（滿 79 折抵）', '當月壽星，需加入 PK 雙饗卡', ['member', 'coupon'], BT, BTU, '必勝客', '必勝客'),
    ('mos', '摩斯漢堡', 'fast', '紅茶買一送一', '網友分享，依門市公告為準', ['bogo'], TH, THU, '摩斯漢堡', '摩斯'),
    # ---------- 手搖飲 ----------
    ('chun', '鮮茶道', 'tea', '免費兌換紅茶一杯', '當月壽星，需會員／APP', ['free', 'member'], TH, THU, '鮮茶道', '鮮茶道'),
    ('jenjudan', '珍煮丹', 'tea', '買一送一', '當月壽星，多為 Ocard 或官方會員發券', ['bogo', 'member'], TH, THU, '珍煮丹', '珍煮丹'),
    ('daming', '大茗本位製茶堂', 'tea', '會員生日禮：消費任一飲品贈酪梨奶蓋冬瓜露（依券面）', '當月壽星，需 Ocard 會員並綁定官方 LINE；本人兌換需攜帶身分證明文件', ['free', 'member', 'month', 'id'], '大茗本位製茶堂官網｜會員制度', 'https://www.damingtea.com.tw/news-detail/1__4/', '大茗', '大茗'),
    ('seven', '七盞茶', 'tea', '免費換任一飲品', '加官方 LINE 即可領取', ['free', 'member'], TH, THU, '七盞茶', '七盞茶'),
    ('longjiao', '龍角手作茶', 'tea', 'Ocard 會員生日優惠', '網友推薦，券種依 Ocard 公告', ['member'], TH, THU, '龍角 手作茶', '龍角'),
    ('jiyuan', '季緣', 'tea', 'Ocard 領券享買一送一', '當月壽星，需 Ocard 會員', ['bogo', 'member'], BT, BTU, '季緣 手搖', '季緣'),
    ('ug', 'UG 三窨十五茉', 'tea', '生日月買一送一券（第二杯 0 元）', '加入 UG LINE 會員，當月自動發券', ['bogo', 'member'], BT, BTU, 'UG 三窨十五茉', 'UG'),
    ('sleep5', '再睡5分鐘', 'tea', '飲品買一送一券', '生日前 10 天內註冊會員，系統自動派券', ['bogo', 'member'], BT, BTU, '再睡5分鐘', '再睡'),
    # ---------- 火鍋 ----------
    ('hotpot2202', '22:02 火鍋。樂活', 'hotpot', '當日壽星幾歲就送幾片梅花豬肉', '生日當天用餐＋完成 Google 評論；素食可換菇類', ['birthday', 'review'], TH, THU, '22:02 火鍋', '22:02'),
    ('heye', '和爺麻辣（北門店）', 'hotpot', '當月壽星牛五花／梅花豬／蛤蜊三選一；龍蝦加購 588 元', '出示證件，當月每日可用（台南）', ['month', 'id'], TH, THU, '和爺麻辣', '和爺'),
    ('yimushi', '一畝食鍋', 'hotpot', '當日壽星幾歲送幾隻蝦', '生日當天＋Google 評論五星', ['birthday', 'review'], TH, THU, '一畝食鍋', '一畝'),
    ('shier', '十二段鍋物堂', 'hotpot', '會員生日禮：五花牛或梅花豬肉品兌換券', '當月壽星，需會員', ['member', 'coupon'], TH, THU, '十二段鍋物', '十二段'),
    ('tgmala', '天鍋麻辣鴛鴦鍋', 'hotpot', '當日壽星送慶生照、生日禮、小菜、飲品與生日蛋糕', '生日當天，點餐時出示證件', ['birthday', 'id'], SS, SSU, '天鍋麻辣', '天鍋'),
    ('xiaomengniu', '小蒙牛頂級麻辣養生鍋', 'hotpot', '4 人同行壽星半價，或換 30cm 牛牛公仔（二擇一）', '當日壽星，需出示證件、國曆生日', ['birthday', 'id'], SS, SSU, '小蒙牛', '小蒙牛'),
    ('ruduoduo', '肉多多火鍋', 'hotpot', '當月壽星送 200g 生日肉蛋糕', '需樂多多 APP 會員', ['member', 'free'], SS, SSU, '肉多多', '肉多多'),
    ('yeren', '野人 Shabu', 'hotpot', '當月壽星送肉盤一份，結帳再 9 折', '出示證件', ['month', 'id'], SS, SSU, '野人Shabu', '野人'),
    ('wanke', '萬客什鍋', 'hotpot', '生日好禮 6 選 1（板腱牛、梅花豬、花枝漿等）', '當月壽星出示證件；會員依券面日期', ['member', 'month', 'id'], SS, SSU, '萬客什鍋', '萬客'),
    ('jiuwei', '久違石頭火鍋', 'hotpot', '當月送玫瑰肉盤；當日壽星幾歲送幾片肉', '當日需 2 人以上、提前 3 天訂位、每日限量', ['birthday', 'id'], SS, SSU, '久違石頭火鍋', '久違'),
    ('taigun', '泰滾', 'hotpot', '當月壽星幾歲送幾隻蝦（單點滿 2,000 元）', '訂位備註慶生，每桌限一位，需證件', ['month', 'id'], SS, SSU, '泰滾', '泰滾'),
    ('zhujian', '築間幸福鍋物', 'hotpot', '當月壽星禮物券，可換指定肉品或海鮮', '會員生日當月發券', ['member', 'coupon'], SS, SSU, '築間幸福鍋物', '築間'),
    ('ju', '聚 日式鍋物', 'hotpot', '非當日 88 折；生日當天打卡送富士肉肉山', '需王品瘋美食 APP 領券', ['member', 'birthday'], SS, SSU, '聚 日式鍋物', '聚'),
    ('douniushi', '鬥牛士二鍋', 'hotpot', '生日當天招待炸薯條一份', '出示有效證件', ['birthday', 'id'], SS, SSU, '鬥牛士二鍋', '鬥牛士'),
    # ---------- 燒肉 ----------
    ('mii', '米炭火燒肉小酒館', 'bbq', '壽星送龍蝦；冬日限定蛤蛤鍋免費送', '網友分享與官方活動，依店家公告為準', ['free'], BT, BTU, '米炭火燒肉', '米炭火'),
    ('tanzuomali', '碳佐麻里精品燒肉', 'bbq', '當日壽星送慶生照、生日禮、蛋糕、小菜與飲品一壺', '生日當天出示證件；4 人以上招待大壺', ['birthday', 'id'], SS, SSU, '碳佐麻里', '碳佐麻里'),
    ('aniki', '燒肉 Aniki', 'bbq', '當月壽星送安格斯牛肋條或松阪豚；當日 2 人同行送頸枕', '需 IG／FB 打卡，二擇一', ['month', 'review'], SS, SSU, '燒肉Aniki', 'Aniki'),
    ('shaoroutonghua', '燒肉同話', 'bbq', '當月壽星送壽星肉蛋糕，生日當天再 9 折', '需這一鍋集團 APP 會員，每月 15 日領券', ['member', 'month'], SS, SSU, '燒肉同話', '燒肉同話'),
    ('shaorouzhong', '燒肉眾精緻炭火燒肉', 'bbq', '2 位成人同行，當月壽星本人 8 折', '需選指定吃到飽方案、出示證件', ['month', 'id'], SS, SSU, '燒肉眾', '燒肉眾'),
    ('yakiniku', '焼肉 LIKE', 'bbq', '生日月免費換 100g 肉盤（牛五花／豬五花／雞腿）', '需會員，生日券自動派發', ['free', 'member'], SS, SSU, '焼肉LIKE', 'LIKE'),
    ('sensen', '森森燒肉', 'bbq', '當月送永森花肉品；當日再 88 折，同行送外帶杯', '當日／當月壽星', ['month', 'birthday'], SS, SSU, '森森燒肉', '森森'),
    ('dagu', '大股熟成燒肉專門', 'bbq', '當月壽星打卡送安格斯牛排一份', '需 FB／IG 打卡', ['month', 'review'], SS, SSU, '大股熟成燒肉', '大股'),
    ('niujiao', '牛角日本燒肉專門店', 'bbq', '會員生日禮：200 元抵用券起，最高 4 人同行 8 折', '依會員等級（銅牛／金牛／白金牛）', ['member'], SS, SSU, '牛角日本燒肉', '牛角'),
    ('kimurato', '木村堂燒肉食べ放題', 'bbq', '當日壽星本人 5 折、同行全桌免 10% 服務費', '生日當天；當月壽星另送千層蛋糕', ['birthday'], SS, SSU, '木村堂燒肉', '木村堂'),
    ('yuanshao', '原燒 日式燒肉', 'bbq', '生日當天多人套餐 85 折；非當日送松阪豬玫瑰花', '需王品瘋美食 APP 生日券＋證件', ['member', 'birthday'], SS, SSU, '原燒', '原燒'),
    # ---------- 麵食炸雞 ----------
    ('sanchuang', '三商巧福', 'noodle', '原汁牛肉麵＋燙青菜＋飲料買一送一；三商炸雞買雞腿送雞柳條', '需三商 i 美食卡 APP', ['bogo', 'member'], TH, THU, '三商巧福', '三商巧福'),
    ('xiaohun', '大師兄銷魂麵舖', 'noodle', '當月壽星 Ocard 生日券：318元套餐買一送一＋拌麵1包免消費兌換', '需加入 Ocard 會員憑券兌換；套餐面額與補差額方式依門市券面為準（PLUS／機場店面額不同）', ['month', 'member', 'bogo', 'free'], JC, JCU, '大師兄銷魂麵舖', '銷魂'),
    ('fushengting', '福勝亭', 'noodle', '鮮嫩炸雞柳定食套餐買一送一', '當月壽星，需三商 i 美食卡 APP 會員憑生日禮券兌換', ['bogo', 'member', 'month'], '福勝亭官網｜i-美食 APP 會員好康', 'https://www.tonkatsu.com.tw/info/NewsDetail/e2e114ac3f5b4360986338147fa7311d', '福勝亭', '福勝亭'),
    ('zhoudafu', '粥大福', 'noodle', '買一送一（可不同口味，送低價者）', '當月壽星，需會員', ['bogo', 'member'], TH, THU, '粥大福', '粥大福'),
    # ---------- 甜點麵包 ----------
    ('ice31', '31 冰淇淋', 'dessert', '生日單球免費兌換', '當月壽星，需會員', ['free', 'member'], TH, THU, '31冰淇淋', '31冰淇淋'),
    ('puffy', '泡芙爺爺', 'dessert', '買兩顆泡芙送一顆日式泡芙', '當月壽星，需會員（品牌資訊來自網友分享，請先查門市）', ['member', 'coupon'], TH, THU, '泡芙爺爺', '泡芙爺爺'),
    ('beardpapa', 'beard papa\'s', 'dessert', '會員生日：買 2 送 1，資深會員可直接免費一顆', '需會員，當月壽星；依會員等級贈送，口味依門市供應（另有網友整理同為買二送一）', ['member', 'coupon', 'month'], BT, BTU, 'beard papa', 'papa'),
    ('eggold', '蛋金固古早味蛋糕', 'dessert', 'Ocard 會員生日優惠', '網友推薦，券種依 Ocard 公告', ['member'], TH, THU, '蛋金固', '蛋金固'),
    ('haochiu', '好丘 Good Cho\'s', 'dessert', '任意消費送一顆貝果', '當月壽星，需會員', ['free', 'member'], TH, THU, '好丘', '好丘'),
    ('yuzhenxin', '裕珍馨', 'dessert', '生日 100 元現折＋入會 30 元現折', '當月壽星，需會員', ['coupon', 'member'], TH, THU, '裕珍馨', '裕珍馨'),
    ('santong', '三統漢菓子', 'dessert', '100 點購物金無低消折抵', '註冊會員即可，當月壽星', ['member', 'coupon'], TH, THU, '三統漢菓子', '三統'),
    ('ladym', 'LADY M', 'dessert', '任選蛋糕一片＋飲料一杯 85 折，當月不限次數', '台北旗艦、遠百信義、台中 LaLaport、誠品 480', ['month', 'id'], BT, BTU, 'LADY M', 'LADY M'),
    # ---------- 異國料理 ----------
    ('ladynara', 'Lady nara', 'world', '低消 200 元換專屬甜點一份', '當月壽星，需會員電子券', ['member', 'coupon'], TH, THU, 'Lady nara', 'nara'),
    ('tokyo', '東京純豆腐', 'world', '來店消費換韭菜煎餅一份', '當月壽星，需電子優惠券', ['member', 'coupon'], TH, THU, '東京純豆腐', '東京純豆腐'),
    ('nara', 'NARA Thai Cuisine', 'world', '來店消費送摩摩喳喳一份', '當月壽星，需電子禮物券', ['member', 'coupon'], TH, THU, 'NARA Thai', 'NARA'),
    ('qingmu', '晴木千層豬排', 'world', '換起司迷你千層豬排一份', '當月壽星，需電子禮物券', ['member', 'coupon'], TH, THU, '晴木千層豬排', '晴木'),
    ('wacheng', '瓦城泰國料理', 'world', '當月壽星送摩摩喳喳一份', '內用，當月壽星', ['free'], BT, BTU, '瓦城', '瓦城'),
    ('juandoufu', '涓豆腐', 'world', '會員生日當月送韓式炸雞一份', '需涓豆腐會員', ['member', 'free'], BT, BTU, '涓豆腐', '涓豆腐'),
    ('leblanc', '金色三麥', 'world', '當日壽星消費滿 1,000 元送 6 吋蛋糕；當月會員送甜點', '內用，需會員', ['birthday', 'member'], BT, BTU, '金色三麥', '金色三麥'),
    # ---------- 吃到飽 ----------
    ('xiangshi', '饗食天堂', 'buffet', '生日當月單桌最多 8 人享 96 折', 'iEAT 饗愛吃 APP 會員生日券', ['member', 'month'], SS, SSU, '饗食天堂', '饗食天堂'),
    ('xiangxiang', '饗饗', 'buffet', '生日當月送生日甜品兌換券', 'iEAT 會員，生日前後三日內用', ['member', 'month'], SS, SSU, '饗饗', '饗饗'),
    ('xuji', '旭集', 'buffet', '壽星專屬生日獻禮一份', 'iEAT 會員，生日前後三日內用', ['member', 'month'], BT, BTU, '旭集', '旭集'),
    ('hanlai', '漢來海港餐廳', 'buffet', '生日當天平日 8 折、假日 85 折，另送咖啡或吸管組', '本人出示證件，折扣後加原價 10%', ['birthday', 'id'], SS, SSU, '漢來海港', '漢來海港'),
    ('daoyu', '島語', 'buffet', '生日當月送嚴選禮盒（瑪德蓮或茶禮二擇一）', '漢來美食 LINE 會員，憑券兌換', ['member', 'free'], BT, BTU, '島語 自助餐', '島語'),
    ('fengfood', '豐 FOOD 海陸百匯', 'buffet', '4 人同行平日 1 人免費、假日 1 人半價', '當月壽星，需典華會員領券', ['member', 'month'], SS, SSU, '豐FOOD', '豐FOOD'),
    ('caesar', '台北凱撒 Checkers', 'buffet', '4 人同行 1 人免費（平假日午晚餐）', '每桌限一位壽星，加原價 10%', ['month'], SS, SSU, '台北凱撒 Checkers', '凱撒'),
    ('brother', '兄弟大飯店 薔薇廳', 'buffet', '週一至週四晚餐 4 人同行 1 人免費、2 人同行 1 人半價', '當月壽星', ['month'], SS, SSU, '兄弟大飯店 薔薇廳', '兄弟'),
    ('kaida', '凱達大飯店 百宴', 'buffet', '2 人同行壽星半價、4 人同行壽星免費；當月送小蛋糕', '出示證件，當日再加送焗烤龍蝦', ['month', 'id'], SS, SSU, '凱達大飯店 百宴', '凱達'),
    ('lianshang', '聯上大飯店 帕里巴黎', 'buffet', '生日當天壽星平日 6 折、假日 8 折', '不得與其他優惠併用', ['birthday'], SS, SSU, '聯上大飯店 帕里巴黎', '聯上'),
    ('taisugar', '台糖長榮 吃遍天下', 'buffet', '當月壽星平日午晚餐 5 折', '國定假日與特殊節慶不適用，加 10%', ['month'], SS, SSU, '台糖長榮酒店 吃遍天下', '台糖長榮'),
    ('xingxiangdao', '星享道酒店 星饗道', 'buffet', '當月壽星 7 折，生日當天加送蛋糕', '需提前 2 天訂位並告知', ['month'], SS, SSU, '星享道 星饗道', '星饗道'),
    ('meifu', '美福大飯店 彩匯', 'buffet', '4 人同行當月壽星 1 人免費', '午晚餐，出示證件，加 10%', ['month', 'id'], BT, BTU, '美福大飯店 彩匯', '彩匯'),
    ('ruxi', '茹曦酒店 Sunny Buffet', 'buffet', '平日 2 人同行 1 人半價、4 人同行 1 人免費', '至 12/31，當月壽星', ['month'], BT, BTU, '茹曦酒店 Sunny Buffet', '茹曦'),
    ('garden', '台北花園大酒店 饗聚廚房', 'buffet', '4 人同行當日壽星免費、當月 7 折，加送蛋糕', '至 12/31，優惠擇一', ['birthday', 'month'], BT, BTU, '台北花園大酒店 饗聚廚房', '花園'),
    # ---------- 飯店體驗 ----------
    ('cosmos', '天成飯店 Cosmos CLUB', 'hotel', '入會 125 點換麵包／咖啡／蛋糕；生日當月送 120 元蛋糕券', '下載 APP 註冊並填生日（推薦碼 2026008388 多送 25 點）', ['member', 'month'], TH, THU, '天成飯店', '天成'),
    ('fulong', '福容大飯店 台北一館', 'hotel', '壽星專案入住升等豪華客房，含早餐、禮盒與蛋糕 DIY', '當月壽星，需訂專案', ['month'], BT, BTU, '福容大飯店 台北一館', '福容'),
    ('shanghai', '草山金工（台中）', 'hotel', '當月壽星手作體驗優惠（戒指／手環／項鍊）', '當月壽星，建議先私訊預約', ['month'], TH, THU, '草山金工', '草山金工'),
]
