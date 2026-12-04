import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import staticAssetsIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache";

// 預產頁改由 Workers 靜態資源快取回應，並啟用快取攔截。
// 原因：app/[locale]/layout.tsx 設了 dynamicParams = false，預產頁若在 worker 內
// 改走即時渲染，會被判為「未匹配」而 404，必須直接從快取回應。
// 限制：此快取唯讀，不支援 revalidate / ISR（屆時需改用 R2）。
// 快取內容由 opennextjs-cloudflare preview / deploy / upload 填入
// （wrangler deploy 也會轉呼叫 OpenNext deploy），不需要新增 binding。
export default defineCloudflareConfig({
  incrementalCache: staticAssetsIncrementalCache,
  enableCacheInterception: true,
});
