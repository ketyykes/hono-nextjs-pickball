import path from "node:path";
import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

// monorepo workspace root（hono-nextjs-pickball/）。
// pnpm 把 dependencies hoist 到此處的 .pnpm store；nextjs-pickball/node_modules
// 內的 next 等套件其實是 symlink 指到上面。Turbopack 與 outputFileTracingRoot
// 都必須以此為界，否則跨 symlink 解析會被阻擋。
// Next.js 16 規定 turbopack.root 與 outputFileTracingRoot 兩者若同時設定必須相等；
// OpenNext（@opennextjs/cloudflare）解析 standalone output 時也依賴
// outputFileTracingRoot 指向 workspace root 才能正確處理 monorepo 路徑。
const workspaceRoot = path.resolve(import.meta.dirname, "..");

const nextConfig: NextConfig = {
  outputFileTracingRoot: workspaceRoot,
  // 核心套件的 exports 直接指向 .ts 原始碼（無建置產物），需由 Next.js 轉譯。
  transpilePackages: ["@pickball/core"],
  turbopack: {
    root: workspaceRoot,
  },
  experimental: {
    // 啟用 React 19 <ViewTransition> 與 Next.js App Router 的整合，
    // 讓 router.push / <Link transitionTypes> 在路由切換時觸發 view transition。
    viewTransition: true,
    // 語系在動態 segment 底下，未匹配的網址交由 app/global-not-found.tsx 渲染完整文件。
    globalNotFound: true,
    // 只影響 next dev。預設的 debug channel 以 transferSize === 0 判斷頁面來自快取並重新載入，
    // Firefox 在文件傳完前這個值就是 0，會連續重載多次並中斷 script 下載，E2E 因此失敗。
    // 升級 Next.js 後可拿掉再測：Firefox 開首頁 20 次，每次只應有一個文件請求。
    reactDebugChannel: false,
  },
};

const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

export default withNextIntl(nextConfig);

// 讓 `next dev` 期間能以 getCloudflareContext() 存取 wrangler.jsonc 宣告的
// bindings（例如 HONO_API service binding，搭配另一個終端機的 wrangler dev）。
initOpenNextCloudflareForDev();
