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
const FILES = ["index.html", "styles.css", "app.js", "data.js"];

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
const ONE_HOUR = ["/og-image.png"];

const HEADERS =
  VERSIONED.map(
    (p) => `${p}\n  ! Cache-Control\n  Cache-Control: public, max-age=31536000, immutable`,
  )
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
    if (name === "index.html" && DEPLOY_SHA) {
      const html = fs.readFileSync(src, "utf8");
      // 只取網站本體三個版本化資源，不碰第三方 CDN URL。
      const versioned = html.replace(
        /((?:styles\.css|data\.js|app\.js))(\?v=)[0-9a-z]+/gi,
        `$1$2${DEPLOY_SHA}`,
      );
      fs.writeFileSync(target, versioned);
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

  fs.writeFileSync(path.join(DIST, "_headers"), HEADERS);
  console.log(`  _headers`);

  console.log(
    `dist/ 完成：${FILES.length + 2} 個檔案，共 ${(total / 1024 / 1024).toFixed(2)} MB`,
  );
  console.log(`資源版號：${DEPLOY_SHA || "本機保留 index.html 的既有 ?v="}`);
}

main();
