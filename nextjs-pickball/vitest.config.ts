import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "path";

// Vitest 設定：Next.js 15+/16 專案以 @vitejs/plugin-react 搭配 happy-dom 執行單元測試
export default defineConfig({
  plugins: [react()],
  test: {
    environment: "happy-dom",
    setupFiles: ["./tests/setup.ts"],
    include: ["**/*.{test,spec}.{ts,tsx}"],
    exclude: [
      "node_modules",
      ".next",
      ".open-next",
      "**/node_modules/**",
      "**/e2e/**",
    ],
    coverage: {
      provider: "v8",
      reporter: ["text", "json", "html"],
      exclude: [
        "node_modules/",
        "tests/",
        "**/*.d.ts",
        "**/*.config.*",
        ".next/**",
        ".open-next/**",
      ],
    },
    globals: true,
    // next-intl 的 ESM 以無副檔名的 "next/navigation" 匯入，Node 原生解析會失敗，
    // 需交由 vite 處理才能載入真實的 next-intl/navigation
    server: { deps: { inline: ["next-intl"] } },
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./"),
    },
  },
});
