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
//   交叉確認：連不上或 5xx 的，先用 check-host.net 的 3 個海外節點再打一次。
//            至少 2 個節點拿到 2xx／3xx 就改判 blocked（例：GitHub runner 的 IP 被擋，
//            但一般使用者打得開）。4xx 不用交叉確認，那是網址真的沒了。
//            設 CROSSCHECK=0 可關掉。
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

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// 用 check-host.net（免費、免金鑰）從海外節點再打一次，判斷「只是擋這台主機的 IP」還是「真的壞」
async function crossCheck(url) {
  const H = { accept: "application/json" };
  try {
    const r = await fetch("https://check-host.net/check-http?host=" + encodeURIComponent(url) + "&max_nodes=3", {
      headers: H,
      signal: AbortSignal.timeout(15000),
    });
    if (!r.ok) return null;
    const j = await r.json();
    const nodes = Object.keys(j.nodes || {});
    if (!j.request_id || !nodes.length) return null;
    for (let i = 0; i < 10; i++) {
      await sleep(3000);
      const rr = await fetch("https://check-host.net/check-result/" + j.request_id, {
        headers: H,
        signal: AbortSignal.timeout(15000),
      });
      const res = await rr.json();
      if (!nodes.every((n) => res[n] != null)) continue;
      const parsed = nodes.map((n) => {
        const x = (res[n] || [])[0];
        return x ? { node: n, ok: x[1] === 1, status: x[3], msg: x[2] } : { node: n, ok: false, status: null, msg: "no result" };
      });
      // 以狀態碼為準：check-host 把 301 也算 x[1]=0，但重導向的網址使用者打得開
      const alive = parsed.filter((p) => { const n = Number(p.status); return n >= 200 && n < 400; }).length;
      return { alive: alive >= 2, nodes: parsed };
    }
  } catch (_) {
    return null;
  }
  return null;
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

  // 連不上／5xx 的再從海外節點確認（只給沒被清單跳過、也不是 4xx 的）
  if (process.env.CROSSCHECK !== "0") {
    for (const r of results) {
      if (r.verdict !== "dead" || (r.status >= 400 && r.status < 500)) continue;
      const cc = await crossCheck(r.url);
      if (!cc) continue;
      r.crossCheck = cc.nodes.map((p) => `${p.node.split(".")[0]}:${p.status || p.msg}`);
      if (cc.alive) {
        r.verdict = "blocked";
        r.note = "本機連不上，但海外節點打得開（擋雲端 IP）";
      }
      if (!JSON_OUT) console.log(`  交叉確認 ${cc.alive ? "可開" : "仍失敗"} ${r.url}（${r.crossCheck.join("、")}）`);
    }
  }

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

if (require.main === module) main();
else module.exports = { crossCheck };
