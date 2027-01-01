// 生日優惠地圖 Taiwan：data.js 限流 + 匿名流量統計。
//
// 靜態網站本來就是公開的，這個 Worker 不是「防盜」，而是讓「整份資料一次抓走」變慢：
// 同一 IP 每分鐘最多拿 30 次 data.js（一般使用者一次瀏覽只用 1 次，換頁也只會讀快取）。
// 超過就回 429，並在回應裡註明出處要求。
//
// /api/event 是同源匿名事件計數：前端用 sendBeacon 送 pageview、search、card_open、
// join_click、navigate_click、source_click、share_click、menu_click、maps_click，Worker 驗證白名單後寫入
// D1 聚合計數（依日期／事件／品牌），不存 IP、不用 cookie、不收集個人資料。
// 目的是知道有多少人用、哪些品牌被查看與點擊，之後才能向品牌證明價值。
//
// 只有 /data.js 與 /api/event 會進來這裡（見 wrangler.jsonc 的 assets.run_worker_first），
// 其他頁面與資源仍是純靜態，不增加延遲。限流是每個 Cloudflare 機房各自計算，屬近似值。
// 限流或統計服務本身出錯時一律放行／靜默，避免網站因為防護或統計而壞掉。

const LIMIT_PER_MIN = 30;

const EVENTS = new Set([
  "pageview",
  "search",
  "card_open",
  "join_click",
  "navigate_click",
  "source_click",
  "share_click",
  "menu_click",
  "maps_click",
  "month_mode",
  "intime_filter",
  "max_savings_click",
  "recommend_click",
  "sort_savings",
  "sheet_snap",
  "subscribe",
]);
// 需要帶品牌 id 的事件
const BRAND_EVENTS = new Set(["card_open", "join_click", "navigate_click", "source_click", "share_click", "menu_click", "maps_click", "max_savings_click", "recommend_click"]);
const BRAND_RE = /^[a-z0-9][a-z0-9_-]{0,63}$/;
const HOST_RE = /^[a-z0-9.-]{1,80}$/i;
const MAX_BODY = 1024;
// 只收本站頁面送出的事件（擋瀏覽器跨站灌水；curl 偽造 Origin 擋不了，靠限流與欄位收斂兜底）
const ALLOWED_ORIGINS = new Set([
  "https://birthday.sharendou.com",
  "https://birthday-tw.joker-23c.workers.dev",
]);
// pageview 來源只記分類不記完整 host，避免任意 host 灌出新列
function refCategory(ref) {
  if (typeof ref !== "string" || !HOST_RE.test(ref)) return "direct";
  const h = ref.toLowerCase();
  if (/(^|\.)google\.|(^|\.)bing\.com$|(^|\.)yahoo\.|duckduckgo\.com$/.test(h)) return "search";
  if (/(threads\.(com|net)|instagram\.com|facebook\.com|line\.me|t\.co|twitter\.com|x\.com)$/.test(h)) return "social";
  if (h === "vocus.cc" || h.endsWith(".vocus.cc")) return "vocus";
  if (h === "github.com") return "github";
  if (h === "birthday.sharendou.com" || h.endsWith(".workers.dev")) return "direct";
  return "other";
}

let tableReady = null;
function ensureTable(db) {
  if (!tableReady) {
    tableReady = db
      .prepare(
        `CREATE TABLE IF NOT EXISTS event_counts (
           day TEXT NOT NULL,
           event TEXT NOT NULL,
           brand TEXT NOT NULL DEFAULT '',
           dim TEXT NOT NULL DEFAULT '',
           dim2 TEXT NOT NULL DEFAULT '',
           count INTEGER NOT NULL DEFAULT 0,
           PRIMARY KEY (day, event, brand, dim, dim2)
         )`,
      )
      .run()
      .catch(() => {
        tableReady = null; // 下次請求再試
      });
  }
  return tableReady;
}

function taipeiDay() {
  // en-CA 格式為 YYYY-MM-DD；以台灣日期切分，方便之後出月報
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Taipei" }).format(new Date());
}

async function handleEvent(request, env) {
  const noContent = new Response(null, { status: 204, headers: { "cache-control": "no-store" } });
  if (request.method !== "POST") {
    return new Response(null, { status: 405, headers: { allow: "POST", "cache-control": "no-store" } });
  }
  // Origin 檢查：sendBeacon 同源必帶 Origin；缺失或非本站一律丟棄
  if (!ALLOWED_ORIGINS.has(request.headers.get("origin") || "")) return noContent;
  // 預覽站不繼承頂層 bindings（沒有 DB／EVENT_LIMITER）：靜默放行，不擋預覽
  if (!env.DB) return noContent;
  try {
    if (env.EVENT_LIMITER) {
      const ip = request.headers.get("cf-connecting-ip") || "unknown";
      const { success } = await env.EVENT_LIMITER.limit({ key: ip });
      if (!success) return noContent; // 超過頻率就丟棄，不回錯誤避免前端重試
    }
    const text = await request.text();
    if (!text || text.length > MAX_BODY) return noContent;
    const body = JSON.parse(text);
    const event = body && body.event;
    if (!EVENTS.has(event)) return noContent;

    let brand = "";
    if (BRAND_EVENTS.has(event)) {
      brand = typeof body.brand === "string" ? body.brand : "";
      // share_click 可不帶品牌（分享整個地圖）；帶了就必須是合法 id
      if (brand && !BRAND_RE.test(brand)) return noContent;
      if (!brand && event !== "share_click") return noContent;
    }
    let dim = "";
    let dim2 = "";
    if (event === "pageview") {
      dim = refCategory(body.ref);
      dim2 = body.device === "mobile" || body.device === "desktop" ? body.device : "";
    } else if (event === "month_mode") {
      // 只記月份的聚合計數（哪個月的壽星在用），不連到任何個人
      const m = Number(body.month);
      if (!Number.isInteger(m) || m < 1 || m > 12) return noContent;
      dim = String(m);
    } else if (event === "intime_filter") {
      // 「來得及嗎」分組點擊：只記選了哪一組（ok／advance／unknown／clear），不記月份
      if (body.dim !== "ok" && body.dim !== "advance" && body.dim !== "unknown" && body.dim !== "clear") return noContent;
      dim = body.dim;
    } else if (event === "sheet_snap") {
      // 手機底部抽屜吸附段的聚合計數（peek／half／full）
      if (body.snap !== "peek" && body.snap !== "half" && body.snap !== "full") return noContent;
      dim = body.snap;
    } else if (event === "menu_click") {
      // 官方菜單直達 vs Google Maps fallback，只記分類（search 為舊版前端，併入 maps）
      dim = body.dim === "direct" ? "direct" : (body.dim === "maps" || body.dim === "search") ? "maps" : "";
    } else if (event === "search") {
      // 不存搜尋詞原文（隱私＋防灌列）：只記結果數級距。舊版前端送來的 term 一律忽略。
      const n = Number(body.results);
      if (!Number.isFinite(n) || n < 0 || n > 10000) return noContent;
      dim2 = n === 0 ? "0" : n <= 10 ? "1-10" : n <= 50 ? "11-50" : n <= 200 ? "51-200" : "201+";
    }

    await ensureTable(env.DB);
    await env.DB.prepare(
      `INSERT INTO event_counts (day, event, brand, dim, dim2, count) VALUES (?, ?, ?, ?, ?, 1)
       ON CONFLICT (day, event, brand, dim, dim2) DO UPDATE SET count = count + 1`,
    )
      .bind(taipeiDay(), event, brand, dim, dim2)
      .run();
  } catch (_) {
    // 統計失敗靜默，絕不影響使用者
  }
  return noContent;
}

// ---- 免費電子報訂閱（Van 2027-01-01：可選、不強迫）----
// 只存 Email＋生日月份（選填）；不賣個資。寄送尚未接通，先登記名單。
// 退訂 token 只存 SHA-256 hash；明文 token 只出現在新訂閱回應的退訂連結與之後的信件裡，
// 重複訂閱不回傳 token，避免別人用你的 Email 換到退訂連結。
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
let subTableReady = null;
function ensureSubTable(db) {
  if (!subTableReady) {
    subTableReady = db
      .prepare(
        `CREATE TABLE IF NOT EXISTS subscribers (
           email TEXT PRIMARY KEY,
           birth_month INTEGER,
           status TEXT NOT NULL DEFAULT 'active',
           token_hash TEXT NOT NULL,
           consent_at TEXT NOT NULL,
           created_at TEXT NOT NULL,
           updated_at TEXT NOT NULL,
           source TEXT NOT NULL DEFAULT 'birday-map'
         )`,
      )
      .run()
      .catch(() => { subTableReady = null; });
  }
  return subTableReady;
}
async function sha256Hex(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function newToken() {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function jsonRes(obj, status) {
  return new Response(JSON.stringify(obj), {
    status: status || 200,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex" },
  });
}
async function handleSubscribe(request, env) {
  if (request.method !== "POST") return jsonRes({ ok: false, error: "method" }, 405);
  if (!ALLOWED_ORIGINS.has(request.headers.get("origin") || "")) return jsonRes({ ok: false, error: "origin" }, 403);
  if (!env.DB) return jsonRes({ ok: false, error: "preview" }, 503);
  try {
    if (env.SUBSCRIBE_LIMITER) {
      const ip = request.headers.get("cf-connecting-ip") || "unknown";
      const { success } = await env.SUBSCRIBE_LIMITER.limit({ key: ip });
      if (!success) return jsonRes({ ok: false, error: "rate" }, 429);
    }
    const text = await request.text();
    if (!text || text.length > 2048) return jsonRes({ ok: false, error: "body" }, 400);
    const body = JSON.parse(text);
    if (body.website) return jsonRes({ ok: true }); // honeypot：機器人填了就假裝成功
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    if (!email || email.length > 254 || !EMAIL_RE.test(email)) return jsonRes({ ok: false, error: "email" }, 400);
    if (body.consent !== true) return jsonRes({ ok: false, error: "consent" }, 400);
    let month = null;
    if (body.birth_month !== null && body.birth_month !== undefined && body.birth_month !== "") {
      month = Number(body.birth_month);
      if (!Number.isInteger(month) || month < 1 || month > 12) return jsonRes({ ok: false, error: "month" }, 400);
    }
    await ensureSubTable(env.DB);
    const now = new Date().toISOString();
    const existing = await env.DB.prepare("SELECT status FROM subscribers WHERE email = ?").bind(email).first();
    if (existing && existing.status === "active") {
      if (month !== null) {
        await env.DB.prepare("UPDATE subscribers SET birth_month = ?, updated_at = ? WHERE email = ?").bind(month, now, email).run();
      }
      return jsonRes({ ok: true, already: true });
    }
    const token = newToken();
    const tokenHash = await sha256Hex(token);
    await env.DB.prepare(
      `INSERT INTO subscribers (email, birth_month, status, token_hash, consent_at, created_at, updated_at)
       VALUES (?, ?, 'active', ?, ?, ?, ?)
       ON CONFLICT (email) DO UPDATE SET birth_month = excluded.birth_month, status = 'active',
         token_hash = excluded.token_hash, consent_at = excluded.consent_at, updated_at = excluded.updated_at`,
    ).bind(email, month, tokenHash, now, now, now).run();
    // 匿名計數（不存 email）：只記月份級距供之後寄送規劃
    try {
      await ensureTable(env.DB);
      await env.DB.prepare(
        `INSERT INTO event_counts (day, event, brand, dim, dim2, count) VALUES (?, 'subscribe', '', ?, '', 1)
         ON CONFLICT (day, event, brand, dim, dim2) DO UPDATE SET count = count + 1`,
      ).bind(taipeiDay(), month === null ? "" : String(month)).run();
    } catch (_) {}
    return jsonRes({ ok: true, unsubscribe_url: "https://birthday.sharendou.com/api/unsubscribe?token=" + token });
  } catch (_) {
    return jsonRes({ ok: false, error: "server" }, 500);
  }
}
async function handleUnsubscribe(request, env) {
  const page = (msg) => new Response(
    `<!doctype html><html lang="zh-Hant"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>退訂電子報</title><body style="font-family:system-ui,sans-serif;padding:40px 20px;text-align:center"><p>${msg}</p><p><a href="https://birthday.sharendou.com/">回到生日優惠地圖</a></p></body></html>`,
    { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex" } },
  );
  if (!env.DB) return page("目前無法處理退訂，請寄信到 jokersohandsome@gmail.com，我會手動幫你退訂。");
  try {
    const token = new URL(request.url).searchParams.get("token") || "";
    if (!/^[a-f0-9]{64}$/.test(token)) return page("退訂連結不完整，請寄信到 jokersohandsome@gmail.com，我會手動幫你退訂。");
    await ensureSubTable(env.DB);
    const tokenHash = await sha256Hex(token);
    const res = await env.DB.prepare(
      "UPDATE subscribers SET status = 'unsubscribed', updated_at = ? WHERE token_hash = ? AND status = 'active'",
    ).bind(new Date().toISOString(), tokenHash).run();
    if (res.meta && res.meta.changes > 0) return page("退訂完成，之後不會再收到電子報。謝謝你曾經訂閱。");
    return page("這個連結已經退訂過了，或連結已失效。不會再收到電子報。");
  } catch (_) {
    return page("退訂時出錯，請寄信到 jokersohandsome@gmail.com，我會手動幫你退訂。");
  }
}

const OLD_HOST = "birthday-tw.joker-23c.workers.dev";
const NEW_ORIGIN = "https://birthday.sharendou.com";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const { pathname } = url;
    // 舊網址永久轉址到自有網域（2026-12-24 遷移）：保留路徑與查詢字串；
    // #hash 不會送到伺服器，由瀏覽器在轉址後自動保留，分享連結 /#id 不受影響。
    // /api/event 例外不轉：舊頁面快取送出的統計 POST 經 301 會被改成 GET 而遺失。
    if (url.hostname === OLD_HOST && pathname !== "/api/event" && pathname !== "/api/subscribe") {
      return Response.redirect(NEW_ORIGIN + pathname + url.search, 301);
    }
    if (pathname === "/api/event") {
      return handleEvent(request, env);
    }
    if (pathname === "/api/subscribe") {
      return handleSubscribe(request, env);
    }
    if (pathname === "/api/unsubscribe") {
      return handleUnsubscribe(request, env);
    }
    if (pathname === "/data.js") {
      try {
        const ip = request.headers.get("cf-connecting-ip") || "unknown";
        const { success } = await env.DATA_LIMITER.limit({ key: ip });
        if (!success) {
          return new Response(
            JSON.stringify({
              error: "請求太頻繁，請一分鐘後再試。資料整理自公開來源，轉載請註明出處：https://birthday.sharendou.com/",
            }),
            {
              status: 429,
              headers: {
                "content-type": "application/json; charset=utf-8",
                "cache-control": "no-store",
                "retry-after": "60",
                "x-robots-tag": "noindex",
              },
            },
          );
        }
      } catch (_) {
        // 限流不可用時照常回傳資料
      }
    }
    return env.ASSETS.fetch(request);
  },
};
