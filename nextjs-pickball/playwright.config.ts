import { defineConfig, devices } from "@playwright/test";

// Playwright E2E 測試配置
export default defineConfig({
  testDir: "./tests/e2e/specs",
  // 在 webServer 啟動後執行：seed 測試帳號並產生登入用 storage state（缺帳密時略過）
  globalSetup: "./tests/e2e/global-setup.ts",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: [
    ["html", { outputFolder: "playwright-report" }],
    ["json", { outputFile: "test-results/results.json" }],
    ["list"],
  ],
  use: {
    baseURL: "http://localhost:3005",
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
    testIdAttribute: "data-testid",
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "firefox", use: { ...devices["Desktop Firefox"] } },
    { name: "webkit", use: { ...devices["Desktop Safari"] } },
    { name: "mobile-chrome", use: { ...devices["Pixel 5"] } },
    { name: "mobile-safari", use: { ...devices["iPhone 12"] } },
    // 使用者資料 spec 共用同一個測試帳號，單 worker 避免互改同一份雲端資料；
    // 不在 project 層設 storageState，由各 spec 以 test.use 取用
    {
      name: "user-data",
      testDir: "./tests/e2e/user-data",
      workers: 1,
      fullyParallel: false,
      use: { ...devices["Desktop Chrome"] },
    },
    // 錄影 spec 需要假攝影機與麥克風，這些 Chromium 旗標不能帶進其他瀏覽器，
    // 因此獨立成一個 project；同樣不設 storageState，維持訪客狀態
    {
      name: "recording",
      testDir: "./tests/e2e/recording",
      use: {
        ...devices["Desktop Chrome"],
        permissions: ["camera", "microphone"],
        launchOptions: {
          args: [
            "--use-fake-device-for-media-stream",
            "--use-fake-ui-for-media-stream",
          ],
        },
      },
    },
    // 語系路由與英文介面的 spec；不設 storageState，維持訪客狀態
    {
      name: "i18n",
      testDir: "./tests/e2e/i18n",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: [
    {
      command: "pnpm --filter hono-pickball dev",
      // 必須指向真的回 2xx 的端點：hono-pickball 的 root path 刻意回 404
      // （對外 API 一律掛 /api/*），拿 "/" 當 readiness 探測會永遠等不到而逾時。
      url: "http://localhost:8787/api/health",
      reuseExistingServer: !process.env.CI,
      timeout: 120000,
    },
    {
      command: "pnpm dev",
      url: "http://localhost:3005",
      reuseExistingServer: !process.env.CI,
      timeout: 120000,
    },
  ],
});
