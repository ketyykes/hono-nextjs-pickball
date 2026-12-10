import { defineConfig } from "vitest/config";

// 刻意用 node 環境且不開 globals：模組邊界測試要證明核心模組不依賴瀏覽器全域。
export default defineConfig({
  test: {
    environment: "node",
    include: ["test/**/*.test.ts"],
    // 逐一動態匯入全部核心模組的 it 在較慢或負載高的開發機上會超過 vitest 預設的 5 秒；
    // 統一在設定層放寬，不在個別測試檔另設逾時。
    testTimeout: 30_000,
  },
});
