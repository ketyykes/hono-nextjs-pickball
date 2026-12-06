# Specification: dev-workflow

## MODIFIED Requirements

### Requirement: E2E 測試的等待上限須涵蓋實際負載

下列在正常負載（load < 20）的合併前 gate 跨多次重現、與產品行為無關的 E2E 計時假失敗，SHALL 只在該 test、該斷言或該請求層級處理，不改全域設定：

- 單一 test 依序導覽多個頁面、整組執行時實測接近 Playwright 預設 30 秒上限者，SHALL 在 test 開頭以 `test.setTimeout` 自訂上限（`nextjs-pickball/tests/e2e/i18n/metadata.spec.ts` 的各頁 metadata test 為 240 秒）。
- 實測曾因冷編譯超過 5 秒預設而失敗的網址斷言 SHALL 帶明確逾時（`nextjs-pickball/tests/e2e/specs/tour.spec.ts` 首頁 CTA 導向 `/tour` 為 15 秒）。
- `expectedUserHeaders()` 的 `GET /api/session` SHALL 帶 `maxRetries: 1`：只對 `ECONNRESET` 重試一次；其他錯誤與非 2xx 回應照常失敗，SHALL NOT 另寫重試迴圈。

#### Scenario: 多頁 metadata test 在整組 i18n project 執行下通過

- **GIVEN** 已預熱的 dev server
- **WHEN** coordinator 於合併前 gate 以 `--project=i18n` 整組連跑兩次
- **THEN** 兩次皆全數通過，test「英文各頁的標題為英文且不含中日韓字元，中文各頁維持原文」沒有逾時
- **驗收**：tasks.md 合併前 gate 紀錄

#### Scenario: 首頁 CTA 導向 /tour 在 WebKit 分片執行下通過

- **GIVEN** 已預熱的 dev server
- **WHEN** coordinator 於合併前 gate 以 `--project=webkit --shard=3/3` 連跑兩次
- **THEN** 兩次皆全數通過，test「首頁有 CTA 並能導向 /tour」沒有在網址斷言逾時
- **驗收**：tasks.md 合併前 gate 紀錄

#### Scenario: session 請求只對 ECONNRESET 重試

- **WHEN** 檢查 `nextjs-pickball/tests/e2e/helpers/user-data.ts` 的 `expectedUserHeaders()`
- **THEN** `request.get("/api/session")` 帶 `maxRetries: 1`，函式內沒有其他 try／catch 或重試迴圈，非 2xx 與無 user 仍 throw；合併前 gate 的 user-data project 全數通過
- **驗收**：tasks.md 指令驗收與合併前 gate 紀錄
