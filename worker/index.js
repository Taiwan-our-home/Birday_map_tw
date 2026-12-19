// 生日優惠地圖 Taiwan：data.js 限流。
//
// 靜態網站本來就是公開的，這個 Worker 不是「防盜」，而是讓「整份資料一次抓走」變慢：
// 同一 IP 每分鐘最多拿 30 次 data.js（一般使用者一次瀏覽只用 1 次，換頁也只會讀快取）。
// 超過就回 429，並在回應裡註明出處要求。
//
// 只有 /data.js 會進來這裡（見 wrangler.jsonc 的 assets.run_worker_first），
// 其他頁面與資源仍是純靜態，不增加延遲。限流是每個 Cloudflare 機房各自計算，屬近似值。
// 限流服務本身出錯時一律放行，避免網站因為防護而壞掉。

const LIMIT_PER_MIN = 30;

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname === "/data.js") {
      try {
        const ip = request.headers.get("cf-connecting-ip") || "unknown";
        const { success } = await env.DATA_LIMITER.limit({ key: ip });
        if (!success) {
          return new Response(
            JSON.stringify({
              error: "請求太頻繁，請一分鐘後再試。資料整理自公開來源，轉載請註明出處：https://birthday-tw.joker-23c.workers.dev/",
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

