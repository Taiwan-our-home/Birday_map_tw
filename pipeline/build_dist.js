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

// 快取策略：HTML 每次都回源（Workers 預設就是 max-age=0，不用寫），
// 帶 ?v= 版本號的資源可以快取一小時。
// 一定要先 `! Cache-Control` 拆掉預設值，不然兩個 max-age 會串成
// `max-age=0, must-revalidate, max-age=3600`，瀏覽器會當成 max-age=0。
const CACHEABLE = ["/app.js", "/styles.css", "/data.js"];

const HEADERS =
  CACHEABLE.map(
    (p) => `${p}\n  ! Cache-Control\n  Cache-Control: public, max-age=3600`
  ).join("\n\n") + "\n";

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
    fs.copyFileSync(src, path.join(DIST, name));
    const kb = (fs.statSync(src).size / 1024).toFixed(0);
    console.log(`  ${name.padEnd(12)} ${kb} KB`);
    total += fs.statSync(src).size;
  }

  fs.writeFileSync(path.join(DIST, "_headers"), HEADERS);
  console.log(`  _headers`);

  console.log(`dist/ 完成：${FILES.length + 1} 個檔案，共 ${(total / 1024 / 1024).toFixed(2)} MB`);
}

main();
