# Test Plan: e2e-timing-stability

<!--
  RED-phase commitment document. Do NOT describe implementation logic —
  only "what to test, expected outcome, why first".
  Apply reads this repeatedly as the source of "what to RED next".

  The `Tier` column is REQUIRED for every row (values: unit | integration | e2e).
-->

> **本 change 沒有 RED**：三項皆為 `nextjs-pickball/tests/**` 測試基礎建設（`nextjs-pickball/CLAUDE.md` TDD 例外層），沒有產品行為可紅燈；前端 Vitest 也排除 `**/e2e/**`。
> 下表的「測試」都是**既有** E2E test（名稱一字不改），作為 regression guard，於 coordinator 的合併前 gate 驗收；**實作期間不執行 E2E**（使用者指示），任何角色都不得宣稱看過紅燈，**不得以改斷言、縮短逾時等方式偽造紅燈**。
> 實作期間的載入檢查以「指令驗收」表為準。

## dev-workflow

### Requirement: E2E 測試的等待上限須涵蓋實際負載

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 既有 test「英文各頁的標題為英文且不含中日韓字元，中文各頁維持原文」（`nextjs-pickball/tests/e2e/i18n/metadata.spec.ts:56`） | 多頁 metadata test 在整組 i18n project 執行下通過 | 預熱後 `--project=i18n` 整組連跑兩次 → 兩次皆 82 passed，此 test 無 `Test timeout of 30000ms exceeded`；每跑完一次即從 list reporter 該列的 `(xx.xs)` 記下秒數（不依賴事後的 `results.json`，`--list` 會覆寫它） | regression guard（L9 起整組 28～32 秒撞上限） | e2e |
| 既有 test「首頁有 CTA 並能導向 /tour」（`nextjs-pickball/tests/e2e/specs/tour.spec.ts:31`） | 首頁 CTA 導向 /tour 在 WebKit 分片執行下通過 | 預熱後 `--project=webkit --shard=3/3` 連跑兩次 → 兩次皆全數通過（58 tests 中 skipped 數與基線相同），此 test 無 `toHaveURL` 逾時 | regression guard（多個 change 的 gate 在 WebKit 系 shard 3 偶發、chromium 亦曾發生，失敗點為此網址斷言） | e2e |
| 既有 user-data project 全部 test（其中 7 個 spec 的 6 個經 `expectedUserHeaders()` 取標頭，含 `history-sync.spec.ts` 的 `seedCloudPlayers`；`scoreboard-sync.spec.ts` 不使用） | session 請求只對 ECONNRESET 重試 | 合併前 gate `--project=user-data` → 50 passed、0 failed；程式碼審查：`request.get("/api/session", { maxRetries: 1 })`，函式內無其他 try／catch 或重試迴圈。重試成功時不留輸出；若訊息為 `Failed after 2 attempt(s): …`，代表首次 ECONNRESET 後重試仍失敗，照實記錄冒號後的第二次錯誤（為 ECONNRESET 即連續兩次重設） | regression guard（L9 gate 偶發 `read ECONNRESET`，無法在本機穩定重現） | e2e |

### 指令驗收（實作期間，免跑 E2E）

| 項目 | 指令 | 預期 |
|---|---|---|
| 型別 | `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit` | exit 0 |
| 改動檔 lint | `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec eslint <三個改動檔>` | 0 errors |
| E2E 載入 | `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec playwright test --list` | `Total: 1019 tests in 50 files`，各 project 數量與基線相同 |
| 分片位置 | 同上加 `--project=webkit --shard=3/3`（及 `mobile-safari`） | 列表含 `tour.spec.ts:31` |
| 範圍 | `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main --stat` | 只有三個改動檔與本 change 的 openspec 目錄 |

> `playwright test --list` 也會讓 json／html reporter 覆寫 `nextjs-pickball/test-results/results.json` 與 `playwright-report/`（皆 gitignore），屬預期副作用。

---

## Checklist

- [x] Every requirement has at least one matching test
- [x] Every Scenario (####) has at least one matching test
- [x] Every row has a Tier value (unit | integration | e2e)
- [x] Test names use imperative form（本 change 沿用既有 E2E test 名稱，不得改名，故以中文原名標示）
