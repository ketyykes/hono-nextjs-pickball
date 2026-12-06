# Proposal: e2e-timing-stability

## Why

README「部署前手動檢查清單」要求推送前跑完整 E2E，但多個 change 的合併前 gate 反覆出現三個與產品行為無關的計時假失敗：`i18n/metadata.spec.ts` 的多頁 metadata test 在整組 i18n project 執行時 28～32 秒、撞 30 秒預設上限（`main` 同樣失敗）；`specs/tour.spec.ts` 首頁 CTA 導向 `/tour` 偶發超過 `toHaveURL` 5 秒預設（多為 WebKit 系 shard 3，chromium 也發生過）；user-data 的 `GET /api/session` 偶爾收到 `ECONNRESET`。這些假失敗會讓使用者在推送前誤判，屬雙語系後續修補 runbook 的 F1，排在 F2～F4 之前先清掉。

## What Changes

- **多頁 metadata test 自訂上限**：`nextjs-pickball/tests/e2e/i18n/metadata.spec.ts` 的 test「英文各頁的標題為英文且不含中日韓字元，中文各頁維持原文」開頭加 `test.setTimeout(120_000)`，比照 `seo.spec.ts` 兩條多頁 test
- **CTA 導向的網址斷言帶明確逾時**：`nextjs-pickball/tests/e2e/specs/tour.spec.ts` 的 test「首頁有 CTA 並能導向 /tour」，`expect(page).toHaveURL(/\/tour$/)` 加 `{ timeout: 15_000 }`
- **取得預期帳號標頭時只對 `ECONNRESET` 重試一次**：`nextjs-pickball/tests/e2e/helpers/user-data.ts` 的 `expectedUserHeaders()` 呼叫 `request.get("/api/session")` 時帶 Playwright 內建選項 `maxRetries: 1`（內建只重試 `ECONNRESET`）。`history-sync.spec.ts` 的 `seedCloudPlayers` 與另外五個 user-data spec（共 7 個中的 6 個）都經由這個 helper 取得標頭，一處修正全部受惠
- 不新增、不刪除任何 test，不改 test 名稱；不改產品程式碼、`playwright.config.ts`、相依

## Capabilities

### New Capabilities

（無）

### Modified Capabilities

- `dev-workflow`：ADDED「E2E 測試的等待上限須涵蓋實際負載」——限於正常負載（load < 20）的合併前 gate 跨多次重現的三個計時假失敗：整組執行下接近預設上限的多頁 test 以 `test.setTimeout` 自訂上限、曾因冷編譯失敗的網址斷言帶明確逾時、`expectedUserHeaders()` 的 session 請求只對 `ECONNRESET` 重試一次

## Impact

- **測試基礎設施修改**（皆為既有檔，逐檔理由見 design「既有測試檔變動清單」）：`nextjs-pickball/tests/e2e/i18n/metadata.spec.ts`（+1 行）、`nextjs-pickball/tests/e2e/specs/tour.spec.ts`（1 行）、`nextjs-pickball/tests/e2e/helpers/user-data.ts`（1 行替換＋JSDoc 1 行）
- **產品程式碼**：零變動（`app/**`、`components/**`、`hooks/**`、`lib/**`、`messages/**`、`middleware.ts`、後端、核心套件皆不動）
- **測試數**：單元測試不變（前端 254／1535、後端 29／240、核心 13／36）；`playwright test --list` 仍為 1019 tests in 50 files
- **TDD**：三項皆屬 `tests/**` 測試基礎建設（`nextjs-pickball/CLAUDE.md` TDD 例外層），沒有產品行為可紅燈；以 regression guard／E2E 驗收（合併前 gate）驗證，不安排紅燈
- **preview**：不跑 preview（workerd）矩陣——產品與建置設定零變動，preview 驗不到測試檔改動
- **spec**：delta 一份（`dev-workflow` ADDED 一條，本文 ≤ 500 字），封存後 `validate --specs --strict` 不增加 WARNING
- **不在範圍**：dev server 長序列後變慢的根因、Next dev server keep-alive 行為、其他未觀察到逾時的多次導覽 test（盤點與排除理由見 design）、`playwright.config.ts` 全域 `timeout`／`expect.timeout`
