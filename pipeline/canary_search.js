#!/usr/bin/env node
// 指紋巡邏：每週用本站指紋（pipeline/canary.json）搜尋外站，找出整站／整份資料被複製的頁面，
// 並存證（頁面 HTML 的 SHA-256、擷取時間、Wayback Machine 快照連結）。
//
// 搜尋引擎是盡力而為：Bing、DuckDuckGo、Mojeek 都可能擋雲端主機，被擋時標成「被擋」，
// 不算失敗。有找到命中時 exit code = 2（給 workflow 建立 Issue 用），沒有命中或全部被擋 exit 0。
//
// 用法：
//   node pipeline/canary_search.js            人類看的摘要
//   node pipeline/canary_search.js --json     輸出 JSON（給 workflow 用）
// 環境變數：SITE_HOST（預設 birthday-tw.joker-23c.workers.dev）、NO_ARCHIVE=1 不存 Wayback

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const CANARY = JSON.parse(fs.readFileSync(path.join(__dirname, "canary.json"), "utf8")).value;
const SITE_HOST = process.env.SITE_HOST || "birthday-tw.joker-23c.workers.dev";
const JSON_OUT = process.argv.includes("--json");
const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";

const get = async (url, opts = {}) => {
  const r = await fetch(url, {
    redirect: opts.redirect || "follow",
    signal: AbortSignal.timeout(opts.timeout || 25000),
    headers: { "user-agent": UA, "accept-language": "zh-TW,zh;q=0.9,en;q=0.8", accept: "text/html,*/*" },
  });
  const body = r.status < 400 || r.status >= 500 ? await r.text() : "";
  return { status: r.status, url: r.url, body };
};

// Bing 的結果網址包一層 https://www.bing.com/ck/a?...&u=a1<base64url>
function unwrapBing(u) {
  try {
    const x = new URL(u, "https://www.bing.com");
    if (!/bing\.com$/.test(x.hostname)) return u;
    const raw = x.searchParams.get("u") || "";
    if (!raw.startsWith("a1")) return u;
    return Buffer.from(raw.slice(2).replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf8");
  } catch (_) {
    return u;
  }
}

const strip = (s) => s.replace(/<[^>]+>/g, "").replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d))).replace(/&amp;/g, "&").trim();

const ENGINES = [
  {
    name: "Bing",
    url: (q) => `https://www.bing.com/search?q=${encodeURIComponent(q)}&mkt=zh-TW&setlang=zh-TW&cc=TW`,
    parse(html) {
      const out = [];
      for (const m of html.matchAll(/<li class="b_algo"[\s\S]*?<h2[^>]*><a[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)) {
        out.push({ url: unwrapBing(m[1].replace(/&amp;/g, "&")), title: strip(m[2]) });
      }
      return out;
    },
    blocked: (h) => !/b_algo/.test(h),
  },
  {
    name: "DuckDuckGo",
    url: (q) => `https://html.duckduckgo.com/html/?q=${encodeURIComponent(q)}`,
    parse(html) {
      const out = [];
      for (const m of html.matchAll(/<a[^>]+class="result__a"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)) {
        let u = m[1].replace(/&amp;/g, "&");
        const mm = u.match(/[?&]uddg=([^&]+)/);
        if (mm) u = decodeURIComponent(mm[1]);
        out.push({ url: u, title: strip(m[2]) });
      }
      return out;
    },
    blocked: (h) => /anomaly-modal|captcha|challenge/i.test(h),
  },
  {
    name: "Mojeek",
    url: (q) => `https://www.mojeek.com/search?q=${encodeURIComponent(q)}`,
    parse(html) {
      const out = [];
      for (const m of html.matchAll(/<a class="ob"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)) {
        out.push({ url: m[1].replace(/&amp;/g, "&"), title: strip(m[2]) });
      }
      return out;
    },
    blocked: (h) => /<title>Captcha/i.test(h),
  },
];

async function search(q) {
  const res = [];
  for (const e of ENGINES) {
    try {
      const r = await get(e.url(q));
      if (r.status !== 200) {
        res.push({ engine: e.name, status: "blocked", detail: `HTTP ${r.status}` });
        continue;
      }
      if (e.blocked(r.body)) {
        res.push({ engine: e.name, status: "blocked", detail: "驗證頁" });
        continue;
      }
      const hits = e.parse(r.body);
      res.push({ engine: e.name, status: hits.length ? "ok" : "empty", count: hits.length, hits });
    } catch (err) {
      res.push({ engine: e.name, status: "blocked", detail: String(err.cause?.code || err.message).slice(0, 60) });
    }
  }
  return res;
}

async function archive(url) {
  if (process.env.NO_ARCHIVE) return { skipped: true };
  try {
    // Wayback 第一次回應多半是 302 指向 /web/<時間>/<網址>
    const r = await fetch(`https://web.archive.org/save/${url}`, {
      redirect: "manual",
      signal: AbortSignal.timeout(90000),
      headers: { "user-agent": UA },
    });
    const loc = r.headers.get("location");
    if (loc) return { snapshot: new URL(loc, "https://web.archive.org").href };
    return { snapshot: `https://web.archive.org/web/2026/${url}` };
  } catch (err) {
    return { error: String(err.cause?.code || err.message).slice(0, 80) };
  }
}

async function main() {
  const queries = [`"${CANARY}"`, `${CANARY} 生日`];
  const seen = new Map();
  const engines = [];
  for (const q of queries) {
    for (const r of await search(q)) {
      engines.push({ q, ...r });
      for (const h of r.hits || []) {
        let host = "";
        try { host = new URL(h.url).hostname; } catch (_) { continue; }
        if (host === SITE_HOST || host.endsWith("bing.com") || host.endsWith("duckduckgo.com") || host.endsWith("mojeek.com") || host.endsWith("web.archive.org")) continue;
        if (!seen.has(h.url)) seen.set(h.url, { ...h, engines: [] });
        seen.get(h.url).engines.push(r.engine);
      }
    }
  }

  // 存證：實際抓一次頁面，確認指紋真的出現在內容裡
  const hits = [];
  for (const h of seen.values()) {
    const ev = { url: h.url, title: h.title, engines: [...new Set(h.engines)], checkedAt: new Date().toISOString() };
    try {
      const r = await get(h.url, { timeout: 30000 });
      ev.status = r.status;
      ev.containsCanary = r.body.includes(CANARY);
      ev.sha256 = crypto.createHash("sha256").update(r.body).digest("hex");
      ev.bytes = Buffer.byteLength(r.body);
      if (ev.containsCanary) Object.assign(ev, await archive(r.url || h.url));
    } catch (err) {
      ev.status = 0;
      ev.error = String(err.cause?.code || err.message).slice(0, 80);
    }
    hits.push(ev);
  }
  const confirmed = hits.filter((h) => h.containsCanary);

  const report = {
    checkedAt: new Date().toISOString(),
    canary: CANARY,
    site: SITE_HOST,
    engines: engines.map(({ hits: _h, ...e }) => e),
    hits,
    confirmed: confirmed.length,
  };

  if (JSON_OUT) {
    console.log(JSON.stringify(report, null, 1));
  } else {
    console.log(`指紋：${CANARY}`);
    for (const e of report.engines) console.log(`  ${e.engine}｜${e.q}｜${e.status}${e.count != null ? " " + e.count : ""}${e.detail ? "｜" + e.detail : ""}`);
    console.log(`\n外站結果 ${hits.length} 筆，內容含指紋 ${confirmed.length} 筆`);
    for (const h of hits) console.log(`  ${h.containsCanary ? "✗" : "·"} ${h.status} ${h.url}\n    ${h.title}${h.snapshot ? "\n    " + h.snapshot : ""}`);
  }
  process.exitCode = confirmed.length ? 2 : 0;
}

if (require.main === module) main();
else module.exports = { ENGINES, unwrapBing };
