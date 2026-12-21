# -*- coding: utf-8 -*-
"""第二版優惠資料：合併原有 75 筆與 Threads 貼文／圖片辨識／部落格新增的優惠。
每筆都有 srcLabel / srcUrl，指向提到該優惠的原始貼文或文章（證據連結）。
"""
import re
from offers import OFFERS as OLD

# ---------- 來源（證據連結） ----------
C = ('Threads｜couplelovemoney 壽星優惠圖文',
     'https://www.threads.com/@couplelovemoney/post/DgU6nCck5wl')
T1 = ('Threads｜ttzz.12.80 牛排篇', 'https://www.threads.com/@ttzz.12.80/post/DghlmDQk1_8')
T2 = ('Threads｜ttzz.12.80 日式篇', 'https://www.threads.com/@ttzz.12.80/post/DghlmGaE_f3')
T3 = ('Threads｜ttzz.12.80 泰式篇', 'https://www.threads.com/@ttzz.12.80/post/DghlmCbk8et')
T4 = ('Threads｜ttzz.12.80 中式特色篇', 'https://www.threads.com/@ttzz.12.80/post/DghlmC_kzWf')
T4b = ('Threads｜ttzz.12.80 中式特色篇（續）', 'https://www.threads.com/@ttzz.12.80/post/DghlmBSE1BO')
T5 = ('Threads｜ttzz.12.80 甜點飲料速食篇', 'https://www.threads.com/@ttzz.12.80/post/DghlmDEk9Dt')
RF = ('Threads｜record.food_j 14 家清單', 'https://www.threads.com/@record.food_j/post/DV29V8SkqBz')
SUN = ('Threads｜sunny921104 生日優惠蒐集', 'https://www.threads.com/@sunny921104/post/DgPat7sE4mb')
JIQ = ('Threads｜jiq_.in 壽星優惠', 'https://www.threads.com/@jiq_.in/post/DgVdegQARy5')
MX = ('Threads｜mzx_9052 原始討論串', 'https://www.threads.com/@mzx_9052/post/DgpyQqCmB-B')
GW = ('Threads｜gwyulai 分享串', 'https://www.threads.com/@gwyulai/post/DgtO5PPEnUz')
RACH = ('2026生日壽星優惠懶人包｜貪食瑞秋', 'https://rachel.tw/birthday/')

BASE = []
for (oid, brand, cat, offer, cond, tags, sl, su, q, tok) in OLD:
    BASE.append(dict(id=oid, brand=brand, cat=cat, offer=offer, cond=cond, tags=tags,
                     srcLabel=sl, srcUrl=su, search=q, token=tok, region='全台'))

# (id, brand, cat, offer, cond, tags, src, query, token, region)
NEW = [
    # ---------- 火鍋（couplelovemoney 圖文） ----------
    ('chianye', '千葉火鍋', 'hotpot', '憑味來黑卡不限人數 9 折；當月壽星本人 5 折', '當月壽星出示證件；黑卡會員不限人數', ['member', 'month', 'id'], C, '千葉火鍋', '千葉'),
    ('wuxianji', '五鮮級鍋物專賣', 'hotpot', '當月壽星送小海拼或小蔬拼一份', '需會員，當月壽星', ['month', 'member'], C, '五鮮級鍋物', '五鮮級'),
    ('laosichuan', '老四川巴蜀麻辣燙', 'hotpot', '當月壽星可享遊戲轉盤一次機會', '當月壽星，出示會員', ['month', 'member'], C, '老四川', '老四川'),
    ('dingwang', '鼎王麻辣鍋', 'hotpot', '當月壽星會員消費點數 2 倍，並贈枸杞菊花露一壺或梅花豬一份', '需會員，當月壽星', ['month', 'member'], C, '鼎王麻辣鍋', '鼎王'),
    ('wulaoguo', '無老鍋', 'hotpot', '當月壽星會員消費點數 2 倍，並贈無老菊花飲一壺或梅花豬一份', '需會員，當月壽星', ['month', 'member'], C, '無老鍋', '無老'),
    ('shuannaiye', '涮乃葉', 'hotpot', '當日壽星送櫻桃鴨肉丸或小鮑魚；當月壽星免費升級蛤蜊風味鮮湯或麻辣湯', '當日／當月壽星，出示證件', ['birthday', 'month'], C, '涮乃葉', '涮乃葉'),
    ('zhujian', '築間幸福鍋物', 'hotpot', '當月壽星加入會員贈肉品／海鮮 7 選 1 兌換券', '需加入會員，當月壽星', ['month', 'member'], C, '築間幸福鍋物', '築間'),
    ('wankeshi', '萬客什鍋', 'hotpot', '當月壽星贈極上板腱牛、雪紋梅花豬、特選五花羊等好料六選一', '當月壽星，出示證件', ['month', 'id'], C, '萬客什鍋', '萬客'),
    ('roudodo', '肉多多火鍋', 'hotpot', '當月壽星會員送生日肉蛋糕', '需會員，當月壽星', ['month', 'member'], C, '肉多多火鍋', '肉多多'),
    ('xiaomenniu', '小蒙牛頂級麻辣養生鍋', 'hotpot', '當月壽星四人同行一人半價，或贈絨毛牛牛公仔', '四人同行，當月壽星', ['month'], C, '小蒙牛', '小蒙牛'),
    ('yangguo', '養鍋', 'hotpot', 'Google 評論後當月壽星享火鍋料四選一；當日壽星 66 折', '需 Google 評論；當日／當月壽星', ['review', 'birthday'], C, '養鍋', '養鍋'),
    ('guotainuan', '鍋泰暖', 'hotpot', '當月壽星幾歲送幾片肉', '當月壽星，出示證件', ['month', 'id'], T3, '鍋泰暖', '鍋泰暖'),
    ('heiniuwu', '黑毛屋', 'hotpot', '當月壽星預約送特製甜點一份', '需預約，當月壽星', ['month'], T2, '黑毛屋', '黑毛屋'),
    ('sukiyaki1', '壽喜燒一丁二代目', 'hotpot', '當月壽星預約平日四人同行壽星免費', '需預約，平日四人同行', ['month'], T2, '壽喜燒一丁', '壽喜燒一丁'),
    ('qiaoshan', '橋山壽喜燒', 'hotpot', '當月壽星送黑毛豬／板腱牛／提拉米蘇三選一', '當月壽星', ['month'], T2, '橋山壽喜燒', '橋山'),
    ('jindachu', '金大鋤壽喜燒', 'hotpot', '當月壽星四人同行一人半價，或贈大鋤寶寶公仔', '四人同行，當月壽星', ['month'], C, '金大鋤壽喜燒', '金大鋤'),
    ('gouwo', '尬鍋台式鍋物', 'hotpot', '消費即贈現蒸壽桃乙份', '需王品瘋美食會員', ['member'], C, '尬鍋', '尬鍋'),
    ('heniushuan', '和牛涮', 'hotpot', '和牛套餐 9 折', '需王品瘋美食會員', ['member'], C, '和牛涮', '和牛涮'),
    ('qinghuajiao', '青花驕', 'world', '消費即贈青花椒冰淇淋乙份', '需王品瘋美食會員', ['member'], C, '青花驕', '青花驕'),
    ('jiushao', '九勺涮涮鍋', 'hotpot', '壽星生日前後七天開兩鍋送 12 隻蝦、三鍋 20 隻蝦，上限六鍋 50 隻蝦', '生日前後七天，中南部', ['birthday'], C, '九勺涮涮鍋', '九勺'),
    ('chunxi', '春囍打邊爐', 'hotpot', '當日壽星送 50 隻蝦＋生日蛋糕；當月壽星送春囍肉盤＋生日蛋糕', '當日／當月壽星，中南部', ['birthday', 'month'], C, '春囍打邊爐', '春囍'),
    ('jixian', '極鮮火鍋', 'hotpot', '當日壽星與同行者 9 折＋贈精美禮物；當月壽星贈精美禮物', '當日／當月壽星，中南部', ['birthday', 'month'], C, '極鮮火鍋', '極鮮'),
    ('harou', '哈肉鍋', 'hotpot', '壽星生日前後七天開兩鍋送 12 隻蝦、三鍋 20 隻蝦；當月壽星送手打花枝漿一份', '生日前後七天，中南部', ['birthday', 'month'], C, '哈肉鍋', '哈肉鍋'),

    # ---------- 燒肉 ----------
    ('tianjifaye', '田季發爺燒肉', 'bbq', '壽星會員生日前三日發送四人同行壽星半價優惠券', '需會員，生日前三日派券', ['member', 'coupon'], C, '田季發爺', '田季'),
    ('aikaoaidui', '愛烤愛對囉', 'bbq', '四人同行當月壽星 7 折，八人同行當月壽星免費', '需揪團同行', ['month'], C, '愛烤愛對囉', '愛烤'),
    ('kkerou', '嗑肉石鍋', 'bbq', '當月壽星消費一份套餐並打卡，即享指定湯底、肉品免費', '需打卡，當月壽星', ['month', 'review'], C, '嗑肉石鍋', '嗑肉'),
    ('farrow', '發肉燒肉', 'bbq', '當月壽星會員贈肉肉生日花＋升級一公升大生啤', '需會員，當月壽星', ['month', 'member'], C, '發肉燒肉', '發肉'),
    ('waqi', '瓦崎燒烤', 'bbq', '當月壽星贈巨無霸海虎蝦一隻', '當月壽星', ['month'], C, '瓦崎燒烤', '瓦崎'),
    ('chifuji', '赤富士日式燒肉鍋物', 'bbq', '當月壽星本人 85 折，打卡再送日本大扇貝或文甲花枝', '需打卡，當月壽星', ['month', 'review'], C, '赤富士', '赤富士'),
    ('laoyebbg', '老爺燒肉', 'bbq', '當日壽星 65 折；當月壽星 85 折', '當日／當月壽星，中南部', ['birthday', 'month'], C, '老爺燒肉', '老爺'),
    ('chaliu', '茶六燒肉堂', 'bbq', '與當日壽星同桌全桌餐點 9 折', '當日壽星，中南部', ['birthday'], C, '茶六燒肉', '茶六'),
    ('haohaochirou', '好好吃肉', 'bbq', '當月壽星用餐全桌餐點 9 折', '當月壽星，中南部', ['month'], C, '好好吃肉', '好好'),
    ('wuma', '屋馬燒肉', 'bbq', '當日壽星 9 折＋專屬甜點＋壽星轉轉樂；當月壽星 95 折＋專屬甜點', '當日／當月壽星，中南部', ['birthday', 'month'], C, '屋馬燒肉', '屋馬'),
    ('roucifang', '肉次方', 'bbq', '指定套餐 9 折', '需王品瘋美食會員', ['member'], C, '肉次方', '肉次方'),

    # ---------- 異國料理／中式 ----------
    ('beicun', '北村豆腐家', 'world', '當月壽星 APP 會員送首爾韓式炸雞年糕一份', '需 APP 會員，當月壽星', ['month', 'member'], C, '北村豆腐家', '北村'),
    ('juandoufu', '涓豆腐', 'world', '當月壽星 APP 會員送韓式炸雞一份', '需 APP 會員，當月壽星', ['month', 'member'], C, '涓豆腐', '涓豆腐'),
    ('fridays', 'TGI FRIDAYS', 'world', '當月會員壽星消費滿 1200 元，免費兌換田納西威士忌雙拼一份', '需會員，滿 1200 元', ['month', 'member'], C, 'TGI FRIDAYS', 'FRIDAYS'),
    ('rencongzhong', '人從衆厚切牛排', 'steak', '四人同行當月壽星排餐免費', '四人同行，當月壽星', ['month'], C, '人從衆牛排', '人從衆'),
    ('tangjikede', '唐吉訶德', 'shopping', '當月壽星會員贈優惠券，消費滿 500 元折 100 元', '需會員，滿 500 元', ['month', 'member', 'coupon'], C, '唐吉訶德', '唐吉'),
    ('leiyale', '樂雅樂家庭餐廳', 'world', '當月壽星出示 LINE 好友優惠券享 88 折，或 4 人同行 1 人免費', '需 LINE 好友券，當月壽星', ['month', 'member'], C, '樂雅樂', '樂雅樂'),
    ('tinos', '堤諾比薩', 'world', '當月壽星會員消費滿低消贈綜合莓果甜星一份', '需會員，滿低消', ['month', 'member'], C, '堤諾比薩', '堤諾'),
    ('zheweitaiai', '這味泰泰', 'world', '當月壽星會員主餐買一送一', '需會員，當月壽星', ['month', 'member', 'bogo'], C, '這味泰泰', '這味'),
    ('weiduo', '微兜 Petit Dou', 'world', 'APP 會員當日壽星 2 人以下贈雲朵瓦帕、3 人以上贈瓦帕鬆餅；當月壽星贈切片蛋糕', '需 APP 會員', ['birthday', 'month', 'member'], C, '微兜', '微兜'),
    ('xienxiang', '享享鍋物', 'hotpot', '當月壽星會員牛五花、鮮魚片、梅花豬、豆拼盤好禮四選一', '需會員，當月壽星', ['month', 'member'], C, '享享鍋物', '享享'),
    ('wuzangye', '武藏野森珈琲', 'world', '當日壽星消費贈特製鬆餅一份；當月壽星會員贈指定甜點一份', '當日／當月壽星', ['birthday', 'month'], C, '武藏野森珈琲', '武藏野'),
    ('tianmu', '天母盛鑫食堂', 'steak', '壽星當日套餐 5 折，同行者享 9 折優待', '當日壽星，北部', ['birthday'], C, '天母盛鑫', '盛鑫'),
    ('pengyuan', '彭園湘菜', 'world', '當月壽星贈壽桃與桌邊慶生（依各店公告）', '需提前預約，當月壽星', ['month'], MX, '彭園', '彭園'),
    ('xiangduck', '享鴨', 'world', '消費即贈冰糖醬香鴨翅乙份', '需王品瘋美食會員', ['member'], C, '享鴨', '享鴨'),
    ('putien', '莆田', 'world', '消費 500 元贈荔枝蝦球乙份', '需王品瘋美食會員', ['member'], C, '莆田', '莆田'),
    ('fenghe', '豐禾台式小館', 'world', '消費 500 元贈豬腳麵線乙份', '需王品瘋美食會員', ['member'], C, '豐禾台式小館', '豐禾'),
    ('banqian', '阪前鐵板燒', 'world', '消費 1880 套餐贈水果寶石生乳捲乙份', '需王品瘋美食會員', ['member'], C, '阪前鐵板燒', '阪前'),
    ('jiuxiang', '就饗鐵板燒', 'world', '消費即贈松露起司烘蛋乙份', '需王品瘋美食會員', ['member'], C, '就饗', '就饗'),

    # ---------- 牛排 ----------
    ('longhou', '瀧厚炙燒熟成牛排', 'steak', '當月壽星會員點主餐送豬排', '需會員，當月壽星', ['month', 'member'], C, '瀧厚牛排', '瀧厚'),
    ('xiaoshihou', '小時厚牛排', 'steak', '當月壽星於生日前加入會員並有消費紀錄，單點滿 100 元享排餐免費 10 選 1', '需提前加入會員且有消費紀錄', ['month', 'member'], C, '小時厚牛排', '小時厚'),
    ('guizushijia', '貴族世家', 'steak', '當月壽星會員香煎干貝 3 顆、大蝦 1 隻、比目魚排 1 份三選一', '需會員，當月壽星', ['month', 'member'], C, '貴族世家', '貴族'),
    ('texasroad', '德州鮮切牛排', 'steak', '當月會員壽星消費滿 1200 元，免費兌換 6oz 火烤德州牛排一份', '需會員，滿 1200 元', ['month', 'member'], C, '德州鮮切牛排', '德州'),
    ('lawrys', 'Lawry’s 勞瑞斯牛排', 'steak', '當月壽星填寫資料可獲 Email 寄送 600 元壽星餐飲優惠券', '需線上填資料，當月壽星', ['month', 'coupon'], C, 'Lawry’s 勞瑞斯', 'Lawry'),
    ('wangpin', '王品牛排', 'steak', '單客套餐 9 折', '需王品瘋美食會員', ['member'], T1, '王品牛排', '王品'),
    ('cayennes', '凱恩斯岩燒牛排', 'steak', '當月壽星四人同行一人免費', '四人同行，當月壽星', ['month'], T1, '凱恩斯岩燒牛排', '凱恩斯'),
    ('mita', '米塔炙燒牛排', 'steak', '當日壽星四人用餐，幾歲送幾隻雞翅', '當日壽星，四人用餐', ['birthday'], T1, '米塔炙燒牛排', '米塔'),
    ('lebang', '樂邦牛排館', 'steak', '招待壽星生日甜點畫盤', '當月壽星', ['month'], T1, '樂邦牛排館', '樂邦'),
    ('niushi', '牛室炙燒牛排', 'steak', '當月壽星送熊熊奶茶；生日前後三天消費再送小蛋糕', '當月壽星', ['month'], T1, '牛室炙燒牛排', '牛室'),
    ('godfather', '教父牛排', 'steak', '當月壽星招待小蛋糕', '當月壽星', ['month'], T1, '教父牛排', '教父'),
    ('ponderosa', '龐德羅莎', 'steak', '貴賓卡會員當月生日獨享 6 折優惠（限持卡人乙次，服務費不折扣）', '需實體貴賓卡並攜帶卡片，當月壽星；生日當月新辦卡不適用當月6折，須隔年起使用', ['member', 'month'], ('龐德羅莎官網｜貴賓卡優惠', 'https://www.ponderosa.com.tw/ec99/rwd1225/service.asp'), '龐德羅莎', '龐德'),
    ('douniushi-classic', '鬥牛士經典牛排', 'steak', '生日前後三天，兩人同行最低半價', '生日前後三天，兩人同行', ['birthday'], T1, '鬥牛士經典牛排', '鬥牛士'),
    ('chigui', '赤鬼牛排', 'steak', '當月壽星享 8 折＋冰火千層派', '當月壽星', ['month'], T1, '赤鬼牛排', '赤鬼'),
    ('sundongbao', '孫東寶台式牛排', 'steak', '會員生日禮，炸物四選一', '需會員，當月壽星', ['member', 'month'], T1, '孫東寶', '孫東寶'),

    # ---------- 日式 ----------
    ('ippudo', '一風堂', 'world', '當月壽星白丸元味拉麵買一送一', '當月壽星', ['month', 'bogo'], T2, '一風堂', '一風堂'),
    ('lemenya', '樂麵屋', 'world', '當月壽星送純手工烤布丁', '當月壽星', ['month'], T2, '樂麵屋', '樂麵屋'),
    ('menyaittou', '麵屋一燈', 'world', '當月壽星送味噌燉牛筋', '當月壽星', ['month'], T2, '麵屋一燈', '麵屋一燈'),
    ('yoshinoya', '吉野家', 'world', '當月壽星生日禮享 9 折', '需會員，當月壽星', ['month', 'member'], T2, '吉野家', '吉野家'),
    ('jisanwa', '雞三和', 'world', '美食通會員生日當月全單 8 折券', '需先下載美食通 APP 註冊會員；生日當月領全單 8 折券（當月新註冊約三個工作日內發券）；8 折券為六角／王座集團共用，全品牌限用一次，各品牌使用規範依券面為主', ['month', 'member'], ('銀座杏子日式豬排官網｜美食通APP會員', 'https://ikingza.com/%E5%85%AD%E8%A7%92%E7%BE%8E%E9%A3%9F%E9%80%9A/'), '雞三和 美食通', '雞三和'),
    ('anzu', '杏子日式豬排', 'world', '當月壽星出示證件贈甜點三選一；美食通會員生日當月全單 8 折券', '需先下載美食通 APP 註冊會員；生日當月領全單 8 折券（當月新註冊約三個工作日內發券）；8 折券為六角／王座集團共用，全品牌限用一次，各品牌使用規範依券面為主；服務費以原價計；甜點須出示證件', ['month', 'member'], ('銀座杏子日式豬排官網｜美食通APP會員', 'https://ikingza.com/%E5%85%AD%E8%A7%92%E7%BE%8E%E9%A3%9F%E9%80%9A/'), '杏子日式豬排 銀座杏子 美食通', '杏子'),
    ('kyotokatsugyu', '京都勝牛', 'world', '美食通會員生日當月全單 8 折券', '需先下載美食通 APP 註冊會員；生日當月領全單 8 折券（當月新註冊約三個工作日內發券）；8 折券為六角／王座集團共用，全品牌限用一次，各品牌使用規範依券面為主', ['month', 'member'], ('銀座杏子日式豬排官網｜美食通APP會員', 'https://ikingza.com/%E5%85%AD%E8%A7%92%E7%BE%8E%E9%A3%9F%E9%80%9A/'), '京都勝牛 美食通', '勝牛'),
    ('saboten', '勝博殿', 'world', '當月壽星會員送唐揚雞塊或薩摩炸魚板', '需會員，當月壽星', ['month', 'member'], T2, '勝博殿', '勝博殿'),
    ('maojiang', '貓將壽司', 'world', '會員生日禮 96 折優惠券', '需 iEAT 會員，當月壽星', ['month', 'member'], C, '貓將壽司', '貓將'),
    ('sushiexpress', '爭鮮', 'world', '當月壽星會員贈鮭魚三味一份', '需會員，當月壽星', ['month', 'member'], C, '爭鮮', '爭鮮'),
    ('yayoiken', 'YAYOI 彌生軒', 'world', '當月壽星會員享 85 折券', '需會員，當月壽星', ['month', 'member'], T2, '彌生軒', '彌生'),
    ('teishoku8', '定食 8', 'world', '當月壽星會員送黃金脆薯一份', '需會員，當月壽星', ['month', 'member'], T2, '定食8', '定食8'),
    ('osakaou', '大阪王將', 'world', '生日優惠待官方確認（彙整網站稱美食通全單 8 折券）', '美食通官網適用品牌名單未列大阪王將，原「全品項 9 折不限次數」說法查無官方證據；下載美食通 APP 註冊後以券面與門市公告為準', ['month', 'member'], ('COOLSIS｜2026生日優惠整理（大阪王將）', 'https://coolsis.cool-style.com.tw/life-style/food/32021'), '大阪王將 美食通', '大阪王將'),
    ('kaneko', '金子半之助', 'world', '會員生日禮，天丼系列 8 折券', '需會員，當月壽星', ['month', 'member'], T2, '金子半之助', '金子'),
    ('takagi', '高木和牛食堂', 'world', '當月壽星享特製甜點一份', '當月壽星', ['month'], T2, '高木和牛食堂', '高木'),

    # ---------- 泰式 ----------
    ('pataijia', '帕泰家', 'world', '當月壽星會員招待泰式奶茶一杯', '需會員，當月壽星', ['month', 'member'], T3, '帕泰家', '帕泰'),
    ('xintai', '心泰泰式料理', 'world', '當月壽星送摩摩喳喳一份', '當月壽星', ['month'], T3, '心泰', '心泰'),
    ('jingtangchi', '晶湯匙', 'world', '當月壽星送泰式奶茶；當日壽星送泰味炸雞翅', '當日／當月壽星', ['month', 'birthday'], T3, '晶湯匙', '晶湯匙'),
    ('verythai', '非常泰', 'world', '當月壽星甜點兌換券或美食金', '需會員，當月壽星', ['month', 'member'], T3, '非常泰', '非常泰'),
    ('daxin', '大心泰式麵食', 'world', '當月壽星甜點兌換券或美食金', '需會員，當月壽星', ['month', 'member'], T3, '大心泰式麵食', '大心'),
    ('xiangtaiduo', '饗泰多', 'world', '當月壽星會員 96 折券', '需 iEAT 會員，當月壽星', ['month', 'member'], C, '饗泰多', '饗泰多'),
    ('papaya', 'PAPAYA 泰', 'world', '當月壽星招待巴斯克，或預約送蝦活動', '當月壽星', ['month'], T3, 'PAPAYA 泰', 'PAPAYA'),
    ('narathai', 'NARA Thai Cuisine', 'world', '當月壽星會員招待摩摩喳喳', '需會員，當月壽星', ['month', 'member'], T3, 'NARA Thai', 'NARA'),
    ('ladynara', 'Lady Nara', 'world', '當月壽星甜點兌換券', '當月壽星', ['month'], T3, 'Lady Nara', 'Nara'),
    ('chutai', '初泰 Pikul', 'world', '會員生日禮美食金 200 元', '需會員，當月壽星', ['month', 'member'], T3, '初泰', '初泰'),
    ('chutai2', '初泰泰無限', 'world', '會員生日禮 75 折優惠券', '需會員，當月壽星', ['month', 'member'], T3, '初泰泰無限', '初泰'),
    ('lanxiangting', '藍象廷', 'world', '會員生日禮招待涼拌海鮮', '需會員，當月壽星', ['month', 'member'], T3, '藍象廷', '藍象廷'),

    # ---------- 中式／台式／特色 ----------
    ('yabikitchen', 'YABI KITCHEN', 'world', '會員生日禮甜點券＋美食金', '需會員，當月壽星', ['month', 'member'], T4, 'YABI KITCHEN', 'YABI'),
    ('tianhaoyun', '添好運', 'world', 'Ocard會員生日禮：內用折抵100元＋添好運流沙包1份', '當月壽星，需加入Ocard會員憑券兌換；100元抵用券限內用，流沙包任一消費可換、內用外帶皆可，依App券面為準', ['month', 'member', 'free'], ('Janet Chen 部落格｜2026壽星生日優惠懶人包', 'https://janetchen0707.com/birthday-deals-taiwan/'), '添好運', '添好運'),
    ('letian', '樂天皇朝', 'world', '會員生日禮送壽星小籠包 6 顆', '需會員，當月壽星', ['month', 'member'], T4, '樂天皇朝', '樂天'),
    ('diandianxin', '點點心', 'world', '會員生日禮，滿 900 元可折抵 300 元', '需會員，滿 900 元', ['month', 'member'], T4, '點點心', '點點心'),
    ('mingshuiran', '明水然・樂', 'world', '當月壽星招待生日蛋糕', '當月壽星', ['month'], T4, '明水然', '明水然'),
    ('shangcai', '上菜', 'world', '當月壽星招待絲粑白糖粿', '當月壽星', ['month'], T4, '上菜', '上菜'),
    ('shizhu', '拾煮', 'world', '當月壽星贈舒芙蕾一份', '當月壽星', ['month'], T4, '拾煮', '拾煮'),
    ('xiangshou', '饗瘦鐵板燒', 'world', '當月壽星招待鮮活鮑魚或北海道干貝', '當月壽星', ['month'], T4, '饗瘦鐵板燒', '饗瘦'),
    ('kaifan', '開飯川食堂', 'world', '會員生日禮 96 折優惠券', '需 iEAT 會員，當月壽星', ['month', 'member'], C, '開飯川食堂', '開飯'),
    ('zhenzhu', '真珠台灣佳味', 'world', '會員生日禮 96 折優惠券', '需 iEAT 會員，當月壽星', ['month', 'member'], C, '真珠台灣佳味', '真珠'),
    ('xiangcai', '享鴨', 'world', '會員生日禮滿額送冰糖醬香鴨翅', '需會員，當月壽星', ['month', 'member'], T4, '享鴨', '享鴨'),
    ('pintian', '品田牧場', 'world', '單客任一套餐 88 折', '需王品瘋美食會員', ['member'], C, '品田牧場', '品田'),
    ('eryu', '貳樓 Second Floor', 'world', '當月壽星會員贈蛋糕；10 歲以下當月壽星可兌換動物造型甜點、氣球和生日小禮', '需會員，當月壽星', ['month', 'member'], C, '貳樓', '貳樓'),
    ('pokepoke', 'PokéPoké', 'world', '會員生日禮券 100 元', '需會員，當月壽星', ['month', 'member'], T4b, 'PokéPoké', 'Poké'),
    ('yinggelili', '英格莉莉輕食館', 'world', '美食通會員生日當月全單 8 折券', '需先下載美食通 APP 註冊會員；生日當月領全單 8 折券（當月新註冊約三個工作日內發券）；8 折券為六角／王座集團共用，全品牌限用一次，各品牌使用規範依券面為主', ['month', 'member'], ('銀座杏子日式豬排官網｜美食通APP會員', 'https://ikingza.com/%E5%85%AD%E8%A7%92%E7%BE%8E%E9%A3%9F%E9%80%9A/'), '英格莉莉 Engolili 美食通', '英格'),
    ('thechips', 'The Chips 美式餐廳', 'world', '當月壽星招待雞翅薯條＋超濃起司醬', '當月壽星', ['month'], T4b, 'The Chips', 'chips'),
    ('lezi', '樂子 the Diner', 'world', '會員生日禮甜點券＋現金折抵券', '需會員，當月壽星', ['month', 'member'], T4b, '樂子 the Diner', '樂子'),
    ('moer', '默爾義大利餐廳', 'world', '當月壽星義大利麵買一送一', '當月壽星', ['month', 'bogo'], T4b, '默爾', '默爾'),
    ('meatup', 'Meat Up 覓晌', 'world', '當月壽星招待生日限定甜點一份', '當月壽星', ['month'], T4b, 'Meat Up', 'Meat'),
    ('movempick', '莫凡彼', 'dessert', '會員生日禮送甜點一份', '需會員，當月壽星', ['month', 'member'], T4b, '莫凡彼', '莫凡彼'),
    ('gulage', '古拉爵', 'world', '當月壽星送甜點；當日壽星加送飲品', '當月／當日壽星', ['month', 'birthday'], T4b, '古拉爵', '古拉爵'),
    ('yayoi', '彌生軒', 'world', '當月壽星會員 85 折券', '需會員，當月壽星', ['month', 'member'], T2, '彌生軒', '彌生'),
    ('dongshouwan', '動手玩', 'entertainment', '當日壽星甜點 7 折，當月壽星甜點 89 折', '當日／當月壽星，中南部', ['birthday', 'month'], C, '動手玩', '動手玩'),
    ('qilingsheng', '柒零生手做', 'entertainment', '當日壽星免費 DIY 5 吋原味海綿蛋糕；當月壽星任選一份甜點製作 79 折', '當日／當月壽星，中南部', ['birthday', 'month'], C, '柒零生手做', '柒零'),

    # ---------- 速食／甜點／飲料 ----------
    ('dicos', '德克士炸雞', 'fast', '當月壽星 APP 會員贈炸雞桶 5 折券兩張', '需 APP 會員，當月壽星', ['month', 'member'], C, '德克士', '德克士'),
    ('dindon', '頂呱呱', 'fast', '會員生日禮 85 折優惠券一張', '需會員，當月壽星', ['month', 'member'], T5, '頂呱呱', '頂呱呱'),
    ('lady_m', 'LADY M', 'dessert', '當月壽星任選蛋糕一片及飲料一杯享 85 折，點數雙倍送', '需會員，當月壽星', ['month', 'member'], C, 'LADY M', 'LADY'),
    ('wusa', '屋莎洋食鬆餅屋', 'dessert', '會員生日禮帕瑪松露細薯電子券', '需會員，當月壽星', ['month', 'member'], T5, '屋莎', '屋莎'),
    ('shuncheng', '順成蛋糕', 'dessert', '免費整條提拉米蘇（生日當月）', '需會員，當月壽星', ['member', 'month', 'free'], RF, '順成蛋糕', '順成'),
    ('tosilia', '吐司利亞', 'dessert', '免費生日蛋糕', '需會員，當月壽星', ['member', 'month', 'free'], RF, '吐司利亞', '吐司利亞'),
    ('mateas', 'Mateas 茶飲', 'tea', '生日飲料買一送一', '需會員，當月壽星', ['bogo', 'member'], RF, 'Mateas', 'Mateas'),
    ('chayatohui', '茶湯會', 'tea', '生日優惠券：飲品單杯85折、單杯折10元、免費加料（依券面）', '需 Ocard 會員，當月壽星，憑券兌換', ['member', 'coupon'], RACH, '茶湯會', '茶湯會'),
    ('gui_ji', '龜記茗品', 'tea', '會員生日禮飲品折價券', '需會員，當月壽星', ['month', 'member'], T5, '龜記茗品', '龜記'),
    ('dayuanzi', '大苑子', 'tea', '會員生日禮飲品優惠券', '需會員，當月壽星', ['month', 'member'], T5, '大苑子', '大苑子'),
    ('chatime', '日出茶太', 'tea', '美食通會員生日當月全單 8 折券', '需先下載美食通 APP 註冊會員；生日當月領全單 8 折券（當月新註冊約三個工作日內發券）；8 折券為六角／王座集團共用，全品牌限用一次，各品牌使用規範依券面為主', ['month', 'member'], ('銀座杏子日式豬排官網｜美食通APP會員', 'https://ikingza.com/%E5%85%AD%E8%A7%92%E7%BE%8E%E9%A3%9F%E9%80%9A/'), '日出茶太 Chatime 美食通', '日出茶太'),
    ('tenren', '天仁茗茶', 'tea', '會員生日禮優惠券，金／綠卡飲品買一送一', '需會員，當月壽星', ['month', 'member'], T5, '天仁茗茶', '天仁'),
    ('tsujiri', '辻利茶舖', 'tea', '會員生日禮買一片切片蛋糕，贈 150 元以下飲品一杯', '需會員，當月壽星', ['month', 'member'], T5, '辻利茶舖', '辻利', '台北市'),
    ('cremia', 'CREMIA', 'dessert', '會員生日禮 20 元折價券', '需會員，當月壽星', ['month', 'member'], T5, 'CREMIA', 'CREMIA'),
    ('haagendazs', '哈根達斯', 'dessert', '當月壽星全品項 88 折一次', '當月壽星', ['month'], T5, '哈根達斯', '哈根'),
    ('starbucks', '星巴克', 'tea', '綠／金星級會員中杯以上送蛋糕一片，指定商品 85 折', '需綠／金星級會員，當月壽星', ['month', 'member'], T5, '星巴克', '星巴克'),

    # ---------- 娛樂／樂園 ----------
    ('u2', 'U2 電影館', 'entertainment', '當日會員壽星免費看一部電影；當月壽星享彩伴價，團體票加贈 10 點', '需會員，當日／當月壽星', ['birthday', 'month', 'member'], C, 'U2 電影館', 'U2'),
    ('cashbox', '錢櫃 KTV', 'entertainment', '當月壽星會員贈美式炸點 500E 禮券、滿 12 人包廂升等', '需會員，當月壽星', ['month', 'member'], C, '錢櫃 KTV', '錢櫃'),
    ('holiday', '好樂迪 KTV', 'entertainment', '當月壽星會員平日買 3H 送 3H，假日買 3H 送 1H 並贈精美好禮', '需會員，當月壽星', ['month', 'member'], C, '好樂迪', '好樂迪'),
    ('kaiyue', '凱悅 KTV', 'entertainment', '當日壽星好禮四選一；當月壽星贈炸物四拼盤', '當日／當月壽星', ['birthday', 'month'], C, '凱悅 KTV', '凱悅'),
    ('yingui', '銀櫃 KTV', 'entertainment', '當月壽星歡唱費全免等優惠（各分店不同）', '當月壽星，中南部', ['month'], C, '銀櫃 KTV', '銀櫃'),
    ('superstar', '超級巨星 KTV', 'entertainment', '當日壽星紅酒、蛋糕等好禮五選一＋餐飲券 600 元', '當日壽星，中南部', ['birthday'], C, '超級巨星 KTV', '超級巨星'),
    ('xiaorenguo', '小人國主題樂園', 'entertainment', '當月壽星贈 DIY 置物盒＋100 元餐飲券，當日壽星加贈合影券', '當月／當日壽星，中南部', ['month', 'birthday'], C, '小人國', '小人國'),
    ('jiuzu', '九族文化村', 'entertainment', '線上預約，當月壽星享門票特價、頭目慶生會；當日壽星再加碼門票 500 元與驚喜禮物', '需線上預約，當月／當日壽星', ['month', 'birthday'], C, '九族文化村', '九族'),
    ('eda', '義大遊樂世界', 'entertainment', '當日壽星 199 元，當月壽星 666 元；贈蛋糕兌換券', '當日／當月壽星，中南部', ['birthday', 'month'], C, '義大遊樂世界', '義大'),
    ('hala', '哈拉影城', 'entertainment', '當月壽星電影票買一送一', '當月壽星', ['month', 'bogo'], C, '哈拉影城', '哈拉'),

    # ---------- 購物／會員 ----------
    ('ikea', 'IKEA 宜家', 'shopping', '當月壽星會員主餐第二件半價，贈 100 元優惠券一張', '需會員，當月壽星', ['month', 'member'], C, 'IKEA', 'IKEA'),
    ('urliving', 'UR LIVING', 'shopping', '生日 200 元折價券', '需會員，當月壽星', ['month', 'member'], RF, 'UR LIVING', 'UR'),
    ('laojing', '老井極上燒肉', 'bbq', '當日壽星全桌 9 折、招待甜點一份、似顏繪', '當日壽星', ['birthday'], JIQ, '老井極上燒肉', '老井'),
    ('wusa2', '屋莎鬆餅屋', 'dessert', '招待松露細薯條一份', '需會員，當月壽星', ['member'], JIQ, '屋莎鬆餅屋', '屋莎'),
    ('zhoudafu2', '粥大福', 'noodle', '加入會員當月壽星享主餐買一送一', '需會員，當月壽星', ['month', 'member', 'bogo'], C, '粥大福', '粥大福'),
    ('daming2', '大茗本位製茶堂', 'tea', '會員生日禮酪梨奶蓋冬瓜露或蘋果玉露青', '需會員，當月壽星', ['month', 'member'], SUN, '大茗', '大茗'),
    ('tianma', '天馬星空餐酒館', 'world', '當日壽星送活體波士頓龍蝦', '生日當天，需出示證件（台南）', ['birthday'], MX, '天馬星空餐酒館', '天馬'),
    ('fanqiecunhanbao', '蕃茄村漢堡', 'fast', '當月壽星專屬優惠（依店內公告）', '需出示證件，當月壽星', ['month'], MX, '蕃茄村漢堡', '蕃茄村'),
]

seen = {}
for o in BASE:
    seen[re.sub(r'\s+', '', o['brand']).lower()] = o

# 既有品牌若有更精確的貼文出處，改成指向該貼文
EVIDENCE = {
    '麥當勞': C, '肯德基': C, '必勝客': C, '摩斯漢堡': C, '31冰淇淋': C, '金色三麥': C,
    '漢來海港': C, '饗食天堂': C, '饗饗': C, '旭集': C, '島語': C, '豐FOOD': C,
    '燒肉同話': C, '牛角日本燒肉專門店': C, '燒肉眾精緻炭火燒肉': C, '貴族世家': C,
    '涮乃葉': C, '丸龜製麵': C, '築間幸福鍋物': C, '粥大福': C, '薄多義': C,
    '肉多多火鍋': C, '小蒙牛頂級麻辣養生鍋': C, '萬客什鍋': C, '鼎王麻辣鍋': C,
    '無老鍋': C, '老四川巴蜀麻辣燙': C, '千葉火鍋': C, '養鍋': C, '22:02 火鍋。樂活': C,
    '燒肉 Aniki': C, '這味泰泰': C, '原燒 日式燒肉': C, '陶板屋': T4, '西堤牛排': T1,
    '聚 北海道昆布鍋': T4, '藝奇': T4, '夏慕尼': T4, '品田牧場': C, '享鴨': T4,
    '莆田': T4, '豐禾台式小館': T4, '瓦城': T3, '非常泰': T3, '大心泰式麵食': T3,
    '饗泰多': T3, '添好運': T4, '三商巧福': T4, '福勝亭': T2, '爭鮮': C,
    '再睡5分鐘': T5, 'UG 三窨十五茉': T5, '季緣': RF, '泡芙爺爺': RF,
    '珍煮丹': T5, '鮮茶道': SUN, '大茗本位製茶堂': SUN, '頂呱呱': T5,
}
for o in BASE:
    ev = EVIDENCE.get(o['brand'])
    if ev:
        o['srcLabel'], o['srcUrl'] = ev
    if 'share/_8YPJ5aR6' in o['srcUrl']:
        o['srcLabel'], o['srcUrl'] = MX

# 同一品牌的重複條目（保留資料較完整的一筆）
DROP = {'wusa2', 'yayoi', 'xiangcai'}
BASE = [o for o in BASE if o['id'] not in DROP]

added = 0
for i, row in enumerate(NEW):
    oid, brand, cat, offer, cond, tags, src, q, tok, *rest = row
    if oid in {'wusa2', 'yayoi', 'xiangcai'}:
        continue
    region = rest[0] if rest else '全台'
    key = re.sub(r'\s+', '', brand).lower()
    if key in seen:
        continue
    o = dict(id=oid or f'x{i:02d}', brand=brand, cat=cat, offer=offer, cond=cond, tags=tags,
             srcLabel=src[0], srcUrl=src[1], search=q, token=tok, region=region)
    seen[key] = o
    added += 1

def brand_key(b):
    # 品牌正規化：空白、直引號／彎引號、括號、連接符一律忽略，避免同一品牌被當成兩個
    return re.sub(r'[\s\'\u2019\u2018"\u201c\u201d()\uff08\uff09\-\u30fb\u00b7\uff0e.,\u3001/|+&]', '', b or '').lower()

FINAL = []
_keys = set()
for o in seen.values():
    k = brand_key(o['brand'])
    if k in _keys:
        continue
    _keys.add(k)
    FINAL.append(o)
OFFERS2 = FINAL

_dup = [o['id'] for o in OFFERS2 if [x['id'] for x in OFFERS2].count(o['id']) > 1]
assert not _dup, 'duplicate id in OFFERS2: %s' % sorted(set(_dup))
print('total', len(OFFERS2), 'added', added)
