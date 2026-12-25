# 台灣壽星生日優惠地圖

把台灣各家餐廳、飲料店、樂園、飯店的「壽星生日優惠」整理成可互動地圖：開啟定位或選擇地點後，按距離由近到遠排序，點卡片就看得到優惠內容、使用條件、原始出處連結，以及離你最近的門市。

線上版：<https://birthday.sharendou.com>

作者：Joker

## 功能

- **定位或選點**：用瀏覽器定位，或直接選城市／點地圖任意位置，卡片依直線距離重新排序。
- **由近到遠**：每張卡片顯示距離與所在縣市，右上角是排序名次。
- **出處證據**：每筆優惠的「查看出處」都指向實際提到該優惠的頁面（品牌官網、Facebook 貼文、部落格或優惠整理站），不是憑空生成。
- **全台門市**：連鎖品牌會列出所有分店（Google Places 座標＋地址），點「共 N 間分店」可看全台清單，也能就近導航。
- **篩選（可複選）**：13 個類別（火鍋、燒肉、牛排、吃到飽、日式料理、異國中式、麵食炸雞、速食、手搖飲咖啡、甜點麵包、娛樂樂園、購物會員、飯店體驗）可同時勾選多個，結果取聯集（例如「火鍋＋甜點」）；再點一次取消，「全部」清空。條件標籤（免費、買一送一、需先加入會員、生日當日、整個月）之間也是聯集。
- **回到剛剛瀏覽的位置**：自己拖曳、縮放地圖瀏覽某一區後，點店家看資訊，左上角會出現「↩ 回到剛剛瀏覽的位置」，按一下就回到原本的地圖中心與縮放，清單捲動位置也會還原；連續看幾家店，回到的仍是同一處。關閉資訊窗不會自動跳回，由使用者自己決定。
- **會員入口**：需加入會員的優惠（共 272 筆），卡片與資訊窗直接顯示「加入會員」按鈕，連到品牌官方入會頁（官網註冊、官方 LINE、品牌或集團 App Store 頁、Ocard 會員頁）；資訊窗會標示入會連結最後確認日期。只有 7 筆沒有可靠的官方線上入口，會直接寫出原因（例如「需到門市辦卡」「會員 App 已停用」），先看「查看出處」確認。
- **與我聯絡／回報**：右上角「與我聯絡」按鈕連到 Notion 表單，可回報新的生日優惠、已失效的優惠（店家歇業、活動結束），或其他意見。表單網址設定在 `app.js` 最上方的 `CONTACT_FORM_URL`。

目前收錄 **540 筆優惠、5,685 個門市點**，另有 4 筆無門市點位，收在清單下方的「無門市專區」。清單最下方顯示「資料更新：YYYY-MM-DD」，日期是優惠或入會資料最後一次變動的日期（取自 `pipeline/offers*.py`、`joins.json`、`pending_join_notes.json` 最後一個 commit）。

## 資料說明

- 優惠內容來自公開網路資訊，**實際以店家公告為準**；多數需要出示證件，部分要提前訂位、告知壽星、加入會員或打卡。
- 不限定 12 月，任何月份生日的人都適用同樣的整理方式。
- 需加會員的優惠有官方入會連結時（`joinUrl`／`joinLabel`）會顯示「加入會員」按鈕。目前 265 筆有連結、7 筆待補；待補原因寫在 `pipeline/pending_join_notes.json`（id → 一句話原因），`gen_data4.py` 會要求每筆「需會員但沒有連結」的優惠都要有原因，沒寫就中止。
- 補充的入會連結集中在 `pipeline/joins.json`（每筆有 joinUrl、joinLabel、kind、evidence 證據頁、confidence、note），`gen_data4.py` 會把沒有寫在 `offers*.py` 裡的 id 用它補上；只接受官方來源，找不到不猜。
- 門市座標與地址全部來自 Google Places Text Search，並以約 120–150 公尺做去重。
- 失效的出處連結已改指品牌官網。

---

## 資料更新規則（維護 SOP）

這一節是這個專案的核心規則。任何人（包含用 AI 接手的人）要新增或修改優惠資料，都照這套規則走；規則的精神是**「每一筆優惠都要有一則能點進去、看得到它被提到的原始連結」**，不是憑印象或品牌名氣補資料。

### 規則一：來源怎麼找

按優先順序撈資料，三種以上來源交叉比對最好：

1. **社群貼文與串文**：Threads 主文**和底下串文的每一則回覆**都要讀（很多優惠只出現在回覆裡）；IG 貼文、輪播圖、限動截圖；Facebook 粉專貼文與留言。
2. **部落格、媒體、整理文**：生日優惠懶人包、美食部落格、新聞稿。
3. **品牌官方**：官網活動頁、菜單頁、APP 公告、粉專置頂文、Google 商家檔案的最新貼文。

讀取方式：一則一則地讀文字 → 內容在圖片裡就做圖片辨識（OCR／看圖）→ 從中抓出「店名、優惠內容、使用條件、期間」→ 再去確認是哪一家商家。

### 規則二：出處要指到「講到這件事的那一則」

- `srcUrl` **必須是實際提到該優惠的那一則貼文／文章／官方公告頁**，點進去就看得到證據，不能只放品牌首頁。
- `srcLabel` 寫成「平台｜帳號或文章名」，例如 `Threads｜couplelovemoney 壽星優惠圖文`、`Facebook｜某某火鍋官方粉專`。
- 同一筆優惠有多個來源時，主要出處取最原始或最官方的一則，其餘在條件欄註明「另有網友實測」等，不要重複開成兩筆。
- 官方公告頁面失效或刪文時，先找同品牌的替代頁面（官網活動頁＞粉專貼文），最後才退回官網首頁並在條件欄標註「原出處已下架」。

### 規則三：不限定 12 月

網站是給**所有當月壽星**用的，不是 12 月專屬。文字一律寫「當月壽星」「生日當日」「生日前後 N 天」，不要把月份寫死；若某品牌真的只辦 12 月活動，才在條件欄註明。

### 規則四：先判斷是不是連鎖，是連鎖就抓全台門市

1. 先用品牌名 +「門市」「分店」查官網門市頁或 Google 地圖，判斷是單店還是連鎖。
2. **連鎖品牌要列出全台所有門市**：用 Google Places Text Search 逐頁抓（含分頁、限流重試），每間要有名稱、地址、座標、`place_id`。
3. 去重規則：同一品牌兩點距離約 120–150 公尺內視為同一間，保留資料較完整的那筆。
4. 只收台灣本島與離島門市；海外分店不收。
5. 門市資料存回 `pipeline/places.json`（既有品牌）或 `places_new.json`（新品牌），不要手改 `data.js`。

### 規則五：座標一定要健檢

座標錯會讓「就近找」整個失準，所以每次新增門市都要檢查：

- 座標是否落在台灣主島範圍（約 21.8–25.4°N、119.4–122.1°E）。金門（約 118.3–118.5°E）、馬祖、澎湖不在這個框內，改用地址判斷：地址要含「金門／連江／馬祖／澎湖」才放行，否則視為境外座標。
- 點位的商家名稱是否和品牌對得上（不能是隔壁店或同名不同店）。
- 地址是否合理（同一地址被很多品牌共用，通常是查詢詞太廣，要重抓）。
- 有問題就先修；修不到就保留但標「待查門市」，不要硬塞一個亂猜的座標。

### 規則六：欄位格式

`data.js` 由 pipeline 產生，結構固定：

| 欄位 | 說明 |
| --- | --- |
| `id` | 穩定短代號（品牌＋方案），重跑不要變，例如 `mcd` |
| `brand` | 品牌名稱 |
| `cat` | 類別代碼，13 類：`hotpot` 火鍋、`bbq` 燒肉、`steak` 牛排、`buffet` 吃到飽、`japanese` 日式料理、`world` 異國中式、`noodle` 麵食炸雞、`fast` 速食、`tea` 手搖飲咖啡、`dessert` 甜點麵包、`entertainment` 娛樂樂園、`shopping` 購物會員、`hotel` 飯店體驗 |
| `offer` | 優惠內容，一句話講清楚給什麼 |
| `cond` | 使用條件（證件、會員、預約、日期限制） |
| `tags` | 條件標籤：`free` 免費、`bogo` 買一送一、`coupon` 兌換券、`member` 需先加入會員、`id` 需出示證件、`birthday` 生日當日、`month` 整個月、`review` 需打卡或評論 |
| `region` | 適用範圍（`全台` 或縣市） |
| `srcLabel` / `srcUrl` | 出處標籤與連結，規則二 |
| `search` | 抓門市用的查詢字串（通常是品牌名，太廣就加上「分店」） |
| `points` | 門市陣列：`n` 名稱、`ll` 座標、`addr` 地址、`pid` Google place_id |

`id` 必須全站唯一，不同品牌不可共用（例如「鬥牛士二鍋」是 `douniushi`，「鬥牛士經典牛排」是 `douniushi-classic`）。`gen_data4.py`、`offers2.py`、`offers3.py` 都有唯一性檢查，重複會直接中止。

品牌名稱比對會忽略直引號／彎引號、全形／半形括號與空白，所以 `beard papa's` 與 `beard papa’s` 視為同一個品牌，不會被拆成兩筆。

### 規則七：不要重複收錄

- 同一品牌同一方案只算一筆，分店放進 `points`，不要每間店開一筆。
- 同品牌不同檔期／不同方案（例如「生日當日主餐 5 折」與「當月甜點免費」）才算兩筆。
- 換季或活動改版時，**更新原本那一筆**，不要疊一筆新的。

### 規則八：每次更新的流程

```bash
cd pipeline
python3 build_offers3.py     # 整理新優惠、去重、分類 → new_offers_clean.json
python3 fetch_new.py         # 抓新品牌全台門市 → places_new.json（需要 Places 代理金鑰）
python3 gen_data4.py         # 合併輸出 ../data.js
node audit.js                # 座標健檢
node smoke.js                # 煙霧測試（卡片數、複選篩選、選卡、回到瀏覽位置、會員入口、分店面板）
```

- `gen_data4.py` 預設讀同目錄的 `places.json`／`places_new.json`，輸出到 `../data.js`；在其他佈局上跑可用 `BDAY_DATA_DIR`、`BDAY_OUT` 覆寫。輸出前會檢查重複 id 與境外座標，有問題直接中止。
- 門市座標輸出時統一取到小數 5 位（約 1 公尺），並在 130 公尺內去重。
- 改完把 `index.html` 內資源版本參數 `?v=YYYYMMDDx` 往上跳一版，避免瀏覽器吃到舊快取。
- 最後重新部署，開線上版確認地圖、卡片、出處連結都正常，再開 PR／commit。

### 規則九：不要做的事

- 不要捏造優惠或出處；沒找到可點擊的證據就不收錄。
- 不要把品牌首頁當成「有提到優惠」的證據（除非那頁就是活動公告）。
- 不要手改 `data.js`，一律改 pipeline 再重跑。
- 不要把門市座標猜在品牌總部或捷運站。
- 不要只收 12 月壽星，也不要預設使用者住在哪個城市。

### 定期更新：每月調查一次

資料隨時都可能過期（店家歇業、活動結束、條件改變），所以這個專案的目標是每月調查並更新一次，讓共同維護的專案永遠拿到最新的資料。

每月 5 號全量查證的結果登記在 `pipeline/verification.json`（key 為 offer id）：`status` 分 `verified`（已查證存在且內容相符）、`uncertain`（查不到，所以不確定——查不到不等於下架）、`changed`（內容已變更，`note` 寫舊→新）、`delisted`（官方明示取消），並附 `checkedAt` 查證日期。未登記的優惠視為尚未查證，網站不顯示標示，也不宣稱已查證。查證報告經維護者確認後，才走 PR 更新此檔與地圖內容。

實用篩選標記（不用提前加入／一人也能用／不用證件）登記在 `pipeline/practical_flags.json`，依優惠條件文字推導並附判定依據 `basis`：文字證據支持才標 `true`、明示相反標 `false`、不足以判定就不標（篩選時不通過）。新增或修改優惠條件時，請一併檢查該筆標記是否還成立。

### 給想用 Vibe coding 接手的人

1. 先讀完這一節，再動程式碼。
2. 新增資料只改 `pipeline/offers*.py`，或把 Wide research 的結果放進 `new_raw.json` 交給 `build_offers3.py` 處理。
3. 卡住或發現錯誤優惠，走網站右上角「與我聯絡」表單回報，附上出處連結最快。

---

## 專案結構

```
.
├── index.html          # 頁面結構
├── styles.css          # 樣式（手機 flex 版面／桌機 grid 版面）
├── app.js              # 地圖互動：定位、排序、彈窗、分店面板、篩選
├── data.js             # 網站資料（由 pipeline 產生，勿手改）
├── routes.json         # 路由／頁面標題設定（舊平台遺留，目前網站未使用）
├── wrangler.jsonc      # Cloudflare Workers 設定（部署 dist/）
├── .github/workflows/  # GitHub Actions：品質閘門、部署驗證、每週連結檢查
└── pipeline/           # 資料蒐集與產生程式（Python / Node）
    ├── joins.json      # 官方入會入口補充（id → joinUrl／joinLabel／證據／確認日期）
    ├── pending_join_notes.json # 入會入口待補的原因（給使用者看的一句話）
    ├── check_links.js  # 連結健康檢查：出處與入會連結是否還打得開
    ├── canary.json     # 本站指紋（防搬站存證用）
    ├── canary_search.js # 指紋巡邏：用指紋搜尋外站副本並存證
    └── build_dist.js   # 打包網站本體到 dist/（白名單，只有它會被公開）
worker/
└── index.js          # data.js 限流（同一 IP 每分鐘 30 次），其他路徑不經過它
```

### 技術

Leaflet 1.9.4 ＋ markercluster（分群），底圖用 Esri World Street Map，純靜態 HTML/CSS/JS，不需要後端。

## 本機執行

```bash
python3 -m http.server 3000
# 開啟 http://localhost:3000
```

## 部署

純靜態檔案，部署在 Cloudflare Workers 靜態資產（worker `birthday-tw`）。merge 到 `main` 後由 **Cloudflare Workers Builds** 自動部署，不需要手動上傳。

部署只會公開網站本體，**不會**把 `pipeline/`、`README.md`、`.gitignore` 一起傳上去（wrangler 的 `.assetsignore` 實測在 4.173 版沒生效，所以改用白名單打包）：

```bash
npx wrangler deploy   # 先跑 build.command 產生 dist/，再上傳 dist/
```

`wrangler.jsonc` 的 `build.command`（`node pipeline/build_dist.js`）會把 `index.html`、`styles.css`、`app.js`、`data.js` 複製到 `dist/`，並產生 `dist/_headers`（HTML 每次回源，帶 `?v=` 版本號的 `app.js`／`styles.css`／`data.js` 可以快取一年並標成 immutable，`og-image.png` 快取一小時）。Workers Builds 提供的 commit SHA 會自動寫入三個 `?v=` 參數，所以不必手動改版號，也不會出現新 HTML 搭舊 JS 的情況。

### 品質閘門與部署監測

部署採用單一路徑：**GitHub Actions 負責品質閘門，Cloudflare Workers Builds 負責正式部署**。Actions 不再部署，因此不需要在 GitHub 保存 Cloudflare API token，也不會重複上傳同一版。

| 階段 | 執行者 | 行為 |
| --- | --- | --- |
| 合併前 | GitHub Actions `資料健檢` | `npm ci`、資料完整性檢查、UI 煙霧測試、白名單打包、確認 commit SHA 已寫入資源版號。這個 check 是 `main` 的必要條件，紅燈不能合併。 |
| 合併後 | Cloudflare Workers Builds | 跑 `wrangler deploy`，其內建 `build.command` 會產生 `dist/` 再發布。 |
| 合併後 | GitHub Actions `正式站部署驗證` | 等待 Workers Builds，確認線上正式站是本次 commit、網站檔案為 200、內部檔案為 404、`data.js` 快取標頭正確。 |
| 失敗時 | GitHub Actions | 自動建立或更新「正式站部署或驗證失敗」Issue，成功的後續部署會自動關閉它。 |
| 每週三 10:00 | GitHub Actions `指紋巡邏` | 用本站指紋搜尋外站，找到含指紋的頁面就存證（SHA-256、擷取時間、Wayback Machine 快照）並建立或更新「疑似搬站」Issue，沒有命中時自動關閉。搜尋引擎擋 runner 時會註明「搜尋被擋」。 |
| 每週一 09:00 | GitHub Actions `連結健康檢查` | 檢查所有「出處」與「入會連結」，有 404／連不上就建立或更新「生日優惠連結失效」Issue，沒有壞連結時自動關閉。401／403／429 這類擋機器人的網站不算壞；確定會擋雲端主機 IP 的網址列在 `pipeline/link_check_ignore.json`（每筆寫原因，每半年人工用瀏覽器確認一次）。連不上或 5xx 的網址，會再用 check-host.net 的 3 個海外節點確認一次，至少 2 個節點打得開就當作「擋雲端 IP」，不算壞連結。也可以在本機跑 `node pipeline/check_links.js`。 |

> 請保留 Cloudflare Worker → Settings → Build 的 GitHub 連線；這是唯一正式部署者。

### 發生問題怎麼還原

1. 到 Cloudflare Dashboard → **Workers & Pages** → **birthday-tw** → **Deployments**。
2. 找上一個正常版本，右側選單點 **Rollback**。
3. 回滾後修正問題，另開 PR；不要 force-push 或直接改 `main`。

Workers 保留最近的版本，Rollback 會產生新的 deployment，將 100% 流量導回選擇的版本。這個網站沒有資料庫；唯一的 binding 是 `data.js` 限流器（`DATA_LIMITER`，設定寫在 `wrangler.jsonc`），回滾時會跟著版本一起換，不需要額外處理。

目前線上版：<https://birthday.sharendou.com/>

> 曾試過 Cloudflare Pages（專案 `bday-map-tw`），但該帳號的 `pages.dev` 主機名一直回 HTTP 500，連單檔最小專案都一樣，屬帳號層級問題，因此改走 Workers 靜態資產。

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
| `smoke.js` | jsdom ＋ Leaflet 樁的煙霧測試（卡片數、複選篩選、選卡、回到瀏覽位置、會員入口、分店面板） |

重新產生網站資料：

```bash
cd pipeline
python3 build_offers3.py     # 整理新優惠 → new_offers_clean.json
python3 fetch_new.py         # 抓新品牌門市 → places_new.json（需要 Google Places 代理金鑰）
python3 gen_data4.py         # 產生 ../data.js
node smoke.js                # 煙霧測試
```

> `fetch_new.py` 需要環境變數 `PLACES_PROXY_URL`、`PLACES_PROXY_KEY`（Google Places 代理）；金鑰不在版控內。pipeline 內的腳本使用絕對路徑 `/home/ubuntu/bday/…`，搬到其他機器時請自行改成相對路徑。

## 防護與存證

這個網站本來就是公開的：資料整理自公開來源，任何人 `curl` 一次就能拿到 `data.js`。所以這裡不做「防盜」，只做三件事，讓搬站變慢、留下證據、講清楚規則。

| 措施 | 位置 | 作用 |
| --- | --- | --- |
| `data.js` 限流 | `worker/` ＋ `wrangler.jsonc` | 同一 IP 每分鐘 30 次，超過回 429（一般瀏覽一次只用 1 次）。只有 `/data.js` 會經過 Worker（`assets.run_worker_first`），其他頁面不受影響。限流是每個 Cloudflare 機房各自計算的近似值；Worker 出錯時一律放行。 |
| 本站指紋 | `pipeline/canary.json` | `gen_data4.py` 寫進 `data.js` 的 `canary` 欄位，`build_dist.js` 寫進 `index.html` 的 `<meta name="x-fingerprint">`。整站或整份資料被複製時通常會一起帶走。 |
| 指紋巡邏 | `canary_search.js`、`canary-watch.yml` | 每週用 Bing、DuckDuckGo、Mojeek 搜尋指紋，外站頁面實際含指紋才列入，並存 SHA-256、擷取時間與 Wayback 快照。`node pipeline/canary_search.js` 可本機跑（`NO_ARCHIVE=1` 不存檔）。 |
| 安全標頭 | `build_dist.js` 產生的 `_headers` | CSP（只放行 Google Fonts、unpkg、ArcGIS 圖磚）、`nosniff`、`Referrer-Policy`、`frame-ancestors 'none'` 等。改外部資源時要同步改 CSP，否則畫面會被擋；`正式站部署驗證`會檢查標頭存在。 |
| 內容訊號 | `_headers`、`robots.txt` | `Content-Signal: search=yes, ai-input=yes, ai-train=no`：歡迎搜尋引擎與 AI 助理引用並註明出處，不允許拿去訓練模型。 |

注意事項：

- 換掉 `canary.json` 的值，之前的證據就對不上，一般不要改。
- 指紋只能抓「整份照抄」的人，刻意改寫的人抓不到；它的價值是留下證據，不是阻止複製。
- 想要更嚴格的防護（例如登入才看得到資料、Cloudflare WAF 限流規則、Bot 管理），需要改資料架構或升級 Cloudflare 方案，屬另一個層級的決定。

## 生日月模式與流量統計

- **生日月模式**：在篩選列上方選自己的生日月份，清單上方會出現當月可領筆數與提前加入提醒（明示需提前加入的品牌、入會時機未明示的筆數、當月加入來得及的筆數），類別／條件／搜尋篩選照常疊加。多數優惠是生日當月或當日制、不分月份，所以模式不篩掉任何優惠，只把提醒講清楚。月份只存在使用者裝置的 localStorage，不上傳、不問完整生日。
- **匿名流量統計**：前端用 `sendBeacon` 把事件送到同源 `/api/event`（Worker 驗證白名單後寫入 Cloudflare D1 `birday-analytics` 的 `event_counts` 聚合計數表），不用 cookie、不存 IP、不收集個人資料。事件：`pageview`（含來源網域、手機／桌機）、`search`（只記結果數級距，不存搜尋詞）、`card_open`、`join_click`、`navigate_click`、`source_click`（含品牌 id）、`share_click`、`menu_click`（點店名看菜單，含官方直達／Google 搜尋分類）、`maps_click`（點門市 Google Maps 看菜單/照片/評論）、`month_mode`（只記月份）、`sort_savings`、`sheet_snap`。同一 IP 每分鐘超過 60 次事件會被丟棄，避免計數灌水。
- **怎麼讀數字**：到 Cloudflare 後台 → Workers & Pages → D1 → `birday-analytics` → Console，跑 SQL 例如：
  - 每日瀏覽：`SELECT day, SUM(count) FROM event_counts WHERE event='pageview' GROUP BY day ORDER BY day DESC LIMIT 30;`
  - 品牌入會點擊排行：`SELECT brand, SUM(count) AS n FROM event_counts WHERE event='join_click' GROUP BY brand ORDER BY n DESC LIMIT 20;`
  - 搜尋不到的詞：`SELECT dim, SUM(count) AS n FROM event_counts WHERE event='search' AND dim2='0' GROUP BY dim ORDER BY n DESC LIMIT 20;`

## 約省金額與排序

- 卡片與資訊窗的「約省 NT$X」是依優惠文字推估的參考值，不是店家標價：明示金額（折抵／禮金／券面額）取面額，免費贈品以台灣常見價格估，買一送一省一份，折扣型以類別典型消費估；點數、抽獎、贈品未明示等無法合理估的優惠不顯示金額。每筆估算依據寫在卡片小字與 `pipeline/savings.json`，口徑與價格假設在 `pipeline/estimate_savings.py`，改口徑後重跑該檔再跑 `gen_data4.py`。
- 篩選列「約省金額排序」可依推估金額由高到低排（無法估的排最後），與搜尋、類別、實用篩選、生日月模式、卡片瀏覽照常疊加。實際能省多少依店家條件與個人消費為準。

## 加到主畫面與單卡分享

- 手機瀏覽器可把地圖「加入主畫面」（PWA，`manifest.webmanifest`＋圖示；圖示在 repo 以 base64 文字存放，build 時還原 PNG）。未安裝的手機會出現一次低調提示，關閉後不再顯示。
- 每張優惠卡（清單、資訊窗、卡片瀏覽）有「分享」按鈕，連結格式為 `/#<優惠 id>`；開啟分享連結會定位並高亮該優惠，優惠已下架時顯示提示並回到全部清單。

## 支持地圖維護

地圖免費開放，不收費、不賣排名、不收上架費。維護成本（每月逐筆查證優惠是否還在、補門市點位、修網站）靠大家贊助支持：

- 方格子贊助：<https://vocus.cc/pay/donate/@jokerandsharen?donateSourceType=exclusiveLink>（訪客不用登入也能贊助，支援 LINE Pay／PayPal）

贊助金額與用途公開，專款用於地圖維護與每月查證。贊助不影響任何品牌的收錄、排序或呈現方式。

## 授權

本專案採雙授權：程式碼與資料分開看。

- **程式碼：AGPL-3.0**（見 [`LICENSE`](LICENSE)）。網站與 pipeline 腳本可以自由使用、修改與散布，包括商業用途；但修改後的版本若對外提供服務或散布，必須以相同授權公開原始碼。
- **資料：CC BY-NC-SA 4.0**（見 [`LICENSE-DATA`](LICENSE-DATA)）。優惠彙整、門市點位、入會入口、分類與地圖整理等資料集（`pipeline/` 內的資料檔與產生的 `data.js` 資料內容）可以轉載與改作，但必須標示出處（「資料來源：生日優惠地圖 Taiwan」並附上 https://birthday.sharendou.com/）、**禁止商業使用**、衍生資料以相同授權釋出。

各品牌優惠資訊的原始權利屬各店家與原始出處所有；上述授權涵蓋的是本站的彙整、查證、分類與整理成果。

歡迎貢獻：送出 Pull Request 即表示你同意你的貢獻依上述相同授權（程式碼 AGPL-3.0、資料 CC BY-NC-SA 4.0）釋出。資料貢獻請附證據連結與門市地址，規則見上方「資料更新規則（維護 SOP）」。
