#!/usr/bin/env node
// 把網站本體打包到 repo 根目錄的 dist/，交給 Cloudflare Workers 靜態資產部署。
//
// 為什麼要多這一步：wrangler 的 .assetsignore 在 4.173 版實測沒有生效，
// 直接以 "./" 當資產目錄會把 pipeline/、README.md、.gitignore 一起公開出去
// （線上 /pipeline/places.json 就是這樣被下載的）。改成白名單打包最保險。
//
// 用法：node pipeline/build_dist.js

const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const DIST = path.join(ROOT, "dist");

// 白名單：只有這些檔案會上線
const FILES = ["index.html", "styles.css", "app.js", "data.js", "manifest.webmanifest"];

// 分享預覽圖 og-image.png 是二進位檔，推送工具只支援 UTF-8 文字檔，
// 所以 repo 裡以 base64 文字（og-image.png.b64）存放，build 時還原成 PNG。
const OG_IMAGE_B64 = "og-image.png.b64";

// 每次部署用 commit 短 SHA 當資源版號。Cloudflare Workers Builds 會提供
// WORKERS_CI_COMMIT_SHA；GitHub Actions 提供 GITHUB_SHA；本機則保留原本的版號。
// 這樣 index.html、app.js、styles.css、data.js 永遠是同一個部署版本，
// 不再需要手動改三個 ?v= 字串。
const DEPLOY_SHA = (
  process.env.WORKERS_CI_COMMIT_SHA ||
  process.env.GITHUB_SHA ||
  ""
)
  .replace(/[^a-f0-9]/gi, "")
  .slice(0, 12);

// 快取策略：HTML 每次都回源（Workers 預設就是 max-age=0，不用寫），所以瀏覽器
// 每次都會拿到最新 index.html，裡面帶著新的 ?v= commit 版號。網站本體三個資源的
// 網址因此「一改版就變」，可以放心快取一年並標成 immutable，舊版網址不會再被請求。
// og-image.png 的網址不帶版號，仍只快取一小時。
// 一定要先 `! Cache-Control` 拆掉預設值，不然兩個 max-age 會串成
// `max-age=0, must-revalidate, max-age=3600`，瀏覽器會當成 max-age=0。
const VERSIONED = ["/app.js", "/styles.css", "/data.js"];
const ONE_HOUR = ["/og-image.png", "/icon-180.png", "/icon-192.png", "/icon-512.png", "/manifest.webmanifest", "/sitemap.xml", "/llms.txt", "/robots.txt"];

// 所有路徑共用的安全標頭。外部資源只有 Google Fonts、unpkg（Leaflet）和 ArcGIS 圖磚，
// 所以 CSP 只放行這三個來源；頁面沒有 inline script，script-src 不需要 unsafe-inline。
// Content-Signal（Cloudflare 的內容訊號政策）：歡迎搜尋引擎與 AI 助理引用並註明出處，
// 不允許拿去訓練模型。
const COMMON = `/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: geolocation=(self), camera=(), microphone=(), payment=()
  X-Frame-Options: DENY
  Strict-Transport-Security: max-age=15552000
  Content-Signal: search=yes, ai-input=yes, ai-train=no
  Content-Security-Policy: default-src 'self'; script-src 'self' https://unpkg.com; style-src 'self' 'unsafe-inline' https://unpkg.com https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data: https://server.arcgisonline.com; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'`;

// 本站指紋：寫進 index.html 的 meta 和 data.js（gen_data4.py）。
// 整站被複製時會跟著帶走，canary_search.js 每週用它在搜尋引擎找外站副本。
const CANARY = JSON.parse(fs.readFileSync(path.join(__dirname, "canary.json"), "utf8")).value;

const ROBOTS = `# 生日優惠地圖 Taiwan
# 歡迎搜尋引擎與 AI 助理引用本站內容並註明出處（Content-Signal: search=yes, ai-input=yes）。
# 整份資料或整站轉載請先告知
User-agent: *
Allow: /

Sitemap: https://birthday.sharendou.com/sitemap.xml
`;


// llms.txt：給 AI 爬蟲/助理的站點摘要（據實，不誇大）
const LLMS = `# 生日優惠地圖（台灣）

> 台灣生日（壽星）優惠地圖：678 個優惠、6,613 個門市點位、326 個加入會員連結、6 個無門市優惠。免費、免註冊。資料更新至 2026-12-23，2027-01-05 起每月 5 號全量查證。

## 這個站做什麼
- 用定位或縣市找附近的生日優惠門市，由近到遠排序、一鍵導航。
- 篩選：免費招待 125 筆、不用提前加入 318 筆、一人也能用 617 筆、不用證件 219 筆、生日當日 113 筆、生日當月 551 筆。
- 生日月份模式：提醒哪些優惠需提前加入會員（明示需提前 15 筆；345 筆時機未明示）。
- 約省金額為估計值（592 筆可估），依面額/常見價格推估，實際依店家條件。

## 資料方法
- 每筆優惠附原始出處連結，官方頁面優先；非官方來源（貼文/部落格）誠實標示，不冒充官方。
- 每月全量查證分四類：確認存在／內容變更／已下架／查不到・不確定。查不到不等於下架。
- 門市點位經地址查證與去重；無實體門市的優惠不放地圖，另列一區。

## 引用方式
- 歡迎搜尋引擎與 AI 助理引用並註明出處：生日優惠地圖 https://birthday.sharendou.com/
- 內容訊號：search=yes, ai-input=yes, ai-train=no（不允許用於模型訓練）。
- 優惠內容以各品牌官方公告為準；引用數字請註明資料日期。
`;

const HEADERS =
  [COMMON]
    .concat(VERSIONED.map(
    (p) => `${p}\n  ! Cache-Control\n  Cache-Control: public, max-age=31536000, immutable`,
  ))
    .concat(
      ONE_HOUR.map((p) => `${p}\n  ! Cache-Control\n  Cache-Control: public, max-age=3600`),
    )
    .join("\n\n") + "\n";

function main() {
  fs.rmSync(DIST, { recursive: true, force: true });
  fs.mkdirSync(DIST, { recursive: true });

  let total = 0;
  for (const name of FILES) {
    const src = path.join(ROOT, name);
    if (!fs.existsSync(src)) {
      console.error(`缺少檔案：${name}`);
      process.exit(1);
    }
    const target = path.join(DIST, name);
    if (name === "index.html") {
      let html = fs.readFileSync(src, "utf8");
      // 只取網站本體三個版本化資源，不碰第三方 CDN URL。
      if (DEPLOY_SHA) {
        html = html.replace(
          /((?:styles\.css|data\.js|app\.js))(\?v=)[0-9a-z]+/gi,
          `$1$2${DEPLOY_SHA}`,
        );
      }
      // 指紋 meta：放在 og:url 之後，整站被複製時會一起帶走
      const marker = '<meta property="og:url"';
      const at = html.indexOf(marker);
      if (at < 0 || !html.includes('name="x-fingerprint"')) {
        const meta = `<meta name="x-fingerprint" content="${CANARY}" />\n    `;
        html = at < 0 ? html.replace("</head>", `  ${meta}</head>`) : html.slice(0, at) + meta + html.slice(at);
      }
      fs.writeFileSync(target, html);
    } else {
      fs.copyFileSync(src, target);
    }
    const kb = (fs.statSync(src).size / 1024).toFixed(0);
    console.log(`  ${name.padEnd(12)} ${kb} KB`);
    total += fs.statSync(src).size;
  }

  const ogSrc = path.join(ROOT, OG_IMAGE_B64);
  if (!fs.existsSync(ogSrc)) {
    console.error(`缺少檔案：${OG_IMAGE_B64}`);
    process.exit(1);
  }
  const ogPng = Buffer.from(fs.readFileSync(ogSrc, "utf8").trim(), "base64");
  fs.writeFileSync(path.join(DIST, "og-image.png"), ogPng);
  console.log(`  ${"og-image.png".padEnd(12)} ${(ogPng.length / 1024).toFixed(0)} KB`);
  total += ogPng.length;

  // PWA 圖示同 og-image：repo 存 base64 文字，build 還原 PNG
  for (const icon of ["icon-180.png", "icon-192.png", "icon-512.png"]) {
    const src = path.join(ROOT, icon + ".b64");
    if (!fs.existsSync(src)) { console.error(`缺少檔案：${icon}.b64`); process.exit(1); }
    const png = Buffer.from(fs.readFileSync(src, "utf8").trim(), "base64");
    fs.writeFileSync(path.join(DIST, icon), png);
    console.log(`  ${icon.padEnd(12)} ${(png.length / 1024).toFixed(0)} KB`);
    total += png.length;
  }

  fs.writeFileSync(path.join(DIST, "_headers"), HEADERS);
  console.log(`  _headers`);

  fs.writeFileSync(path.join(DIST, "robots.txt"), ROBOTS);
  console.log(`  robots.txt`);
  const today = new Date().toISOString().slice(0, 10);
  fs.writeFileSync(path.join(DIST, "sitemap.xml"),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url>\n    <loc>https://birthday.sharendou.com/</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>1.0</priority>\n  </url>\n</urlset>\n`);
  console.log(`  sitemap.xml`);

  fs.writeFileSync(path.join(DIST, "llms.txt"), LLMS);
  console.log(`  llms.txt`);


  console.log(
    `dist/ 完成：${FILES.length + 5} 個檔案，共 ${(total / 1024 / 1024).toFixed(2)} MB`,
  );
  console.log(`資源版號：${DEPLOY_SHA || "本機保留 index.html 的既有 ?v="}`);
}

main();
