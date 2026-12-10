# 台灣壽星生日優惠地圖

把台灣各家餐廳、飲料店、樂園、飯店的「壽星生日優惠」整理成可互動地圖：開啟定位或選擇地點後，按距離由近到遠排序，點卡片就看得到優惠內容、使用條件、原始出處連結，以及離你最近的門市。

線上版：<https://birthday-tw.joker-23c.workers.dev>

作者：Joker

## 功能

- **定位或選點**：用瀏覽器定位，或直接選城市／點地圖任意位置，卡片依直線距離重新排序。
- **由近到遠**：每張卡片顯示距離與所在縣市，右上角是排序名次。
- **出處證據**：每筆優惠的「查看出處」都指向實際提到該優惠的頁面（品牌官網、Facebook 貼文、部落格或優惠整理站），不是憑空生成。
- **全台門市**：連鎖品牌會列出所有分店（Google Places 座標＋地址），點「共 N 間分店」可看全台清單，也能就近導航。
- **篩選**：13 個類別（火鍋、燒肉、牛排、吃到飽、日式料理、異國中式、麵食炸雞、速食、手搖飲咖啡、甜點麵包、娛樂樂園、購物會員、飯店體驗）＋條件標籤（免費、買一送一、需先加入會員、生日當日、整個月）。
- **與我聯絡／回報**：右上角「與我聯絡」按鈕連到 Notion 表單，可回報新的生日優惠、已失效的優惠（店家歇業、活動結束），或其他意見。表單網址設定在 `app.js` 最上方的 `CONTACT_FORM_URL`。

目前收錄 **415 筆優惠、4,627 個門市點**，其中 7 筆查無對應門市（卡片會標示「待查門市」）。

## 資料說明

- 優惠內容來自公開網路資訊，**實際以店家公告為準**；多數需要出示證件，部分要提前訂位、告知壽星、加入會員或打卡。
- 不限定 12 月，任何月份生日的人都適用同樣的整理方式。
- 門市座標與地址全部來自 Google Places Text Search，並以約 120–150 公尺做去重。
- 失效的出處連結已改指品牌官網。

## 專案結構

```
.
├── index.html          # 頁面結構
├── styles.css          # 樣式（手機 flex 版面／桌機 grid 版面）
├── app.js              # 地圖互動：定位、排序、彈窗、分店面板、篩選
├── data.js             # 網站資料（由 pipeline 產生，勿手改）
├── routes.json         # 路由／頁面標題設定（舊平台遺留，目前網站未使用）
└── pipeline/           # 資料蒐集與產生程式（Python / Node）
```

### 技術

Leaflet 1.9.4 ＋ markercluster（分群），底圖用 Esri World Street Map，純靜態 HTML/CSS/JS，不需要後端。

## 本機執行

```bash
python3 -m http.server 3000
# 開啟 http://localhost:3000
```

## 部署

靜態檔案直接上傳到 Cloudflare Pages（專案 `bday-map-tw`），不需要建置流程：

```bash
npx wrangler pages deploy . --project-name bday-map-tw --branch main
```

網址：<https://birthday-tw.joker-23c.workers.dev/>

## 資料產生流程（pipeline/）

```
offers.py ─┐
offers2.py ├─→ offers3.py ─→ gen_data4.py ─→ ../data.js
           │        ↑
           │   new_offers_clean.json（Wide research 新收集的優惠）
           │        ↑
           │   build_offers3.py（去重、分類、產生 id）
           │        ↑
           │   new_raw.json（平行研究 12 類別的原始結果）
           │
places.json ──┐
places_new.json ┴→ Google Places 門市座標／地址
```

| 檔案 | 用途 |
| --- | --- |
| `offers.py` / `offers2.py` / `offers3.py` | 優惠主資料（品牌、類別、優惠、條件、出處連結） |
| `new_raw.json` | 平行研究 12 類別的原始輸出 |
| `build_offers3.py` | 過濾、去重、產生 id 與搜尋關鍵字，輸出 `new_offers_clean.json`、`new_brands.json` |
| `fetch_new.py` / `fetch_fix.py` | 用 Google Places Text Search 抓各品牌全台門市（含分頁、去重、限流重試） |
| `places.json` / `places_new.json` | 既有／新增品牌的門市座標、地址、place_id |
| `gen_data4.py` | 合併優惠與門市，輸出網站用的 `data.js` |
| `check_urls.py` | 檢查所有出處連結的 HTTP 狀態 |
| `audit.js` | 座標健檢（檢查落在台灣範圍外或名稱不符的點） |
| `smoke.js` | jsdom ＋ Leaflet 樁的煙霧測試（卡片數、篩選、選卡、分店面板） |

重新產生網站資料：

```bash
cd pipeline
python3 build_offers3.py     # 整理新優惠 → new_offers_clean.json
python3 fetch_new.py         # 抓新品牌門市 → places_new.json（需要 Google Places 代理金鑰）
python3 gen_data4.py         # 產生 ../data.js
node smoke.js                # 煙霧測試
```

> `fetch_new.py` 需要環境變數 `PLACES_PROXY_URL`、`PLACES_PROXY_KEY`（Google Places 代理）；金鑰不在版控內。pipeline 內的腳本使用絕對路徑 `/home/ubuntu/bday/…`，搬到其他機器時請自行改成相對路徑。

## 授權

程式碼可自由參考使用；優惠資訊版權屬各店家與原始出處所有。
