#!/usr/bin/env node
// 連結健康檢查：讀 data.js，逐一檢查每筆優惠的「出處」與「入會連結」還打不打得開。
//
// 分類規則（不要太敏感，避免每週都誤報）：
//   ok       2xx／3xx（跟到最後）
//   blocked  401／403／405／429／503／999：多半是網站擋機器人（例如 Ocard、Shopline、
//            Cloudflare 驗證頁）；Facebook／Instagram／Threads 對沒登入的機器人一律回 400，
//            也歸在這裡。用瀏覽器打得開，不算壞連結，只列出筆數
//   dead     404／410 等 4xx，或重試後仍連不上（DNS、逾時、5xx）
//   ignored  在 pipeline/link_check_ignore.json 裡：確定會擋雲端 IP、但瀏覽器打得開。
//            不檢查，也不算壞（清單裡每筆要寫原因，每半年人工確認一次）
//
// 用法：
//   node pipeline/check_links.js            人類看的摘要
//   node pipeline/check_links.js --json     輸出 JSON（給 workflow 用）
//   node pipeline/check_links.js --only join 只檢查入會連結
// 有 dead 連結時 exit code = 2（blocked 不算）。

const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const TIMEOUT_MS = Number(process.env.LINK_TIMEOUT_MS || 20000);
const CONCURRENCY = Number(process.env.LINK_CONCURRENCY || 10);
const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";
const BLOCKED = new Set([401, 403, 405, 429, 503, 999]);
const SOCIAL = /(^|\.)(facebook\.com|fb\.com|instagram\.com|threads\.(com|net))$/i;
const JSON_OUT = process.argv.includes("--json");
const ONLY = (() => {
  const i = process.argv.indexOf("--only");
  return i > -1 ? process.argv[i + 1] : null;
})();

global.window = {};
eval(fs.readFileSync(path.join(ROOT, "data.js"), "utf8"));
const D = window.BDAY_DATA;

const IGNORE = (() => {
  try {
    return JSON.parse(fs.readFileSync(path.join(__dirname, "link_check_ignore.json"), "utf8")).ignore || [];
  } catch (_) {
    return [];
  }
})();
function ignoredHost(host) {
  const h = host.toLowerCase();
  return IGNORE.find((e) => h === e.host || h.endsWith("." + e.host)) || null;
}

// 同一個網址只檢查一次，但記下哪些優惠用到它
const targets = new Map();
function add(url, offer, kind) {
  if (!url || !/^https?:\/\//.test(url)) return;
  if (ONLY && kind !== ONLY) return;
  if (!targets.has(url)) targets.set(url, []);
  targets.get(url).push({ id: offer.id, brand: offer.brand, kind });
}
for (const o of D.offers) {
  add(o.srcUrl, o, "src");
  add(o.joinUrl, o, "join");
}

async function once(url) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      method: "GET",
      redirect: "follow",
      signal: ctrl.signal,
      headers: { "user-agent": UA, accept: "text/html,application/xhtml+xml,*/*;q=0.8", "accept-language": "zh-TW" },
    });
    // 不讀完整內容，只把連線關掉
    try { await res.body?.cancel(); } catch (_) {}
    return { status: res.status, final: res.url };
  } finally {
    clearTimeout(t);
  }
}

async function check(url) {
  let last = { status: 0, error: "" };
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      // 一律 GET：實測有些主機對 HEAD 回 404、504 或無限導向（GET 卻是 200），
      // 只用 HEAD 會誤報。讀到標頭就取消內容，不真正下載整頁。
      const r = await once(url, "GET");
      last = r;
      if (r.status && r.status < 500 && r.status !== 429) break; // 有明確結果，不用再試
    } catch (e) {
      last = { status: 0, error: e.name === "AbortError" ? "timeout" : String(e.cause?.code || e.message || e) };
    }
    if (attempt < 2) await new Promise((r) => setTimeout(r, 2000 * (attempt + 1)));
  }
  const s = last.status;
  let host = "";
  try { host = new URL(url).hostname; } catch (_) {}
  const socialBot = SOCIAL.test(host) && s === 400;
  const ign = ignoredHost(host);
  const verdict =
    s >= 200 && s < 400 ? "ok" : ign ? "ignored" : BLOCKED.has(s) || socialBot ? "blocked" : "dead";
  return { url, status: s, final: last.final || "", error: last.error || "", verdict };
}

async function checkOne(url) {
  let host = "";
  try { host = new URL(url).hostname; } catch (_) {}
  const ign = ignoredHost(host);
  if (ign) return { url, status: 0, final: "", error: "", verdict: "ignored", reason: ign.reason };
  return check(url);
}

async function pool(items, n, fn) {
  const out = new Array(items.length);
  let i = 0;
  await Promise.all(
    Array.from({ length: Math.min(n, items.length) }, async () => {
      while (i < items.length) {
        const k = i++;
        out[k] = await fn(items[k]);
      }
    }),
  );
  return out;
}

async function main() {
  const urls = [...targets.keys()];
  if (!JSON_OUT) console.log(`檢查 ${urls.length} 個網址（${D.offers.length} 筆優惠）…`);
  let done = 0;
  const results = await pool(urls, CONCURRENCY, async (u) => {
    const r = await checkOne(u);
    if (!JSON_OUT && (++done % 50 === 0)) console.log(`  已檢查 ${done}/${urls.length}`);
    return r;
  });

  const by = { ok: 0, blocked: 0, ignored: 0, dead: 0 };
  for (const r of results) by[r.verdict]++;
  const bad = results
    .filter((r) => r.verdict !== "ok")
    .map((r) => ({ ...r, offers: targets.get(r.url) }))
    .sort((a, b) => (a.verdict < b.verdict ? -1 : 1));

  if (JSON_OUT) {
    console.log(JSON.stringify({ checkedAt: new Date().toISOString(), updated: D.updated, urls: urls.length, by, bad }, null, 1));
  } else {
    console.log(`\n結果：正常 ${by.ok}｜擋機器人（不算壞）${by.blocked}｜已知擋雲端 IP（跳過）${by.ignored}｜壞連結 ${by.dead}`);
    for (const r of bad.filter((x) => x.verdict === "dead")) {
      const who = [...new Map(r.offers.map((o) => [o.id, o])).values()].map((o) => `${o.brand}(${o.kind})`).join("、");
      console.log(`  ✗ ${r.status || r.error} ${r.url}\n    → ${who}`);
    }
    const blocked = bad.filter((x) => x.verdict === "blocked");
    if (blocked.length) {
      console.log("\n擋機器人（瀏覽器打得開，不用處理）：");
      for (const r of blocked) console.log(`  · ${r.status} ${r.url}`);
    }
    const ignored = bad.filter((x) => x.verdict === "ignored");
    if (ignored.length) {
      console.log("\n已知擋雲端 IP（清單在 pipeline/link_check_ignore.json）：");
      for (const r of ignored) console.log(`  · ${new URL(r.url).hostname}｜${r.reason}`);
    }
  }
  process.exitCode = by.dead ? 2 : 0;
}

main();
