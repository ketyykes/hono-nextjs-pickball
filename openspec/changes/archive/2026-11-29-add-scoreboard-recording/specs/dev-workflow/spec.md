# Specification: dev-workflow

## ADDED Requirements

### Requirement: 錄影 E2E 以假攝影機 project 執行

需要相機與麥克風的 E2E spec SHALL 放在 `nextjs-pickball/tests/e2e/recording/`，並只由第七個 Playwright project `recording` 執行。該 project 在 `nextjs-pickball/playwright.config.ts` MUST 設定為：

- `name: "recording"`、`testDir: "./tests/e2e/recording"`
- `use` 為 `{ ...devices["Desktop Chrome"] }`，另加 `permissions: ["camera", "microphone"]` 與 `launchOptions.args` 的 `--use-fake-device-for-media-stream`、`--use-fake-ui-for-media-stream`（Chromium 以合成畫面與音訊取代真實裝置，並自動同意權限）
- SHALL NOT 設定 `storageState`：錄影 spec 一律以訪客執行，不讀寫雲端使用者資料

既有五個瀏覽器 project 與 `user-data` project 的設定 SHALL NOT 為此修改：它們的 `testDir` 為 top-level 的 `./tests/e2e/specs` 或 `./tests/e2e/user-data`，本來就不會執行 `tests/e2e/recording/`。理由：假裝置旗標只有 Chromium 認得，Firefox 與 WebKit 的 Playwright 版本沒有等價的可靠設定；把錄影 spec 放進五個 project 再逐一 `test.skip`，會讓旗標混進不認得它的瀏覽器。

iPhone Safari 的實際錄影行為（錄出 mp4、存到「照片」、Wake Lock、背景中斷、長時間錄影的記憶體）SHALL NOT 以 Playwright 的 `webkit` 或 `mobile-safari` project 代替驗證——兩者不是 iOS Safari；這些項目由使用者以真機手動確認，不列為合併前的必要條件。

#### Scenario: 錄影 spec 只在 recording project 執行

- **WHEN** 執行 `pnpm --filter ./nextjs-pickball exec playwright test --list`
- **THEN** `tests/e2e/recording/` 下的 test 只出現在 `[recording]`；`[recording]` 沒有 `tests/e2e/specs/` 或 `tests/e2e/user-data/` 下的 test；既有五個瀏覽器 project 與 `user-data` 的 test 數與本 change 前相同
- **驗收**：tasks.md 指令驗收的 `--list` 紀錄

#### Scenario: 既有 project 設定不變且 recording project 不帶登入態

- **WHEN** 檢查 `nextjs-pickball/playwright.config.ts` 相對於本 change 前的差異
- **THEN** 只新增 `recording` project；既有六個 project 的設定逐字未變；`recording` project 的 `use` 不含 `storageState`
- **驗收**：tasks.md 指令驗收的 diff 閱讀紀錄
