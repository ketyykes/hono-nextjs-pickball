# Test Plan: target-score-lock-reason

> RED 階段的承諾文件：只寫「測什麼、預期結果、為何先寫」，不寫實作。
> Test name 欄為 vitest 的 it 名稱或 Playwright 的 test 名稱（繁體中文，與 delta spec 的「驗收」逐字一致）。
> **真紅燈**：標「**真紅燈**」的列在現況（`main@17950c40`）執行必定失敗，propose 時已在 `/tmp` APFS 複本實測（design D6：3 檔 38 測試，11 failed／27 passed）。
> **regression guard**：行為已存在，加入或改寫後即綠，照實寫。**SHALL NOT 以改斷言、暫時改實作再改回等 mutation 方式製造或宣稱紅燈**。
> **E2E 驗收（合併前 gate）**：E2E 檔本 change 不改；實作期間任何角色都不跑 `playwright test`（`--list` 除外），由 coordinator 在合併前全瀏覽器 gate 一次執行。

單檔指令（`--run` 前不可加 `--`；不要用 `pnpm --dir <root> --filter`）：
- `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run lib/matchmaker/scoreboard-binding.test.ts i18n/hardcoded-han-final.test.ts i18n/hardcoded-han-matchmaker.test.ts`

## round-lifecycle

### Requirement: 開始計分後鎖定本輪目標分數

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 無任何場次完成且無計分板槽時目標分數未鎖定（既有，兩行斷言改為 `toStrictEqual`） | 尚未開始計分時可更改目標分數 | 一場 `pending`、無槽 → `toStrictEqual({ locked: false })` | **真紅燈**：現況多回傳 `reason: null` | unit |
| 任一場次的計分板槽非 setup 時目標分數鎖定（既有，同上） | 有場次的計分板已開打時鎖定 | 兩場 `pending`、`m1` 槽 `playing` → `toStrictEqual({ locked: true })` | **真紅燈**：現況多回傳中文 `reason` | unit |
| 槽存在但仍為 setup 時不視為已開始計分（既有，同上） | 槽存在但一球未打時不鎖定 | `m1` 槽 `setup` 0-0 → `toStrictEqual({ locked: false })` | **真紅燈** | unit |
| 已有場次完成時目標分數鎖定，不論比分來源（既有，同上） | 手動輸入完成一場後亦鎖定 | 一場 `completed`、無槽 → `toStrictEqual({ locked: true })` | **真紅燈** | unit |

### Requirement: 目標分數鎖定只計入本輪場次的計分板槽

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 前一輪殘留的計分板槽不鎖定新一輪的目標分數（既有，同上） | 前一輪殘留的計分板槽不鎖定新一輪的目標分數 | 只有鍵 `old` 的 `playing` 槽 → `toStrictEqual({ locked: false })` | **真紅燈**：Scenario THEN 由 `reason` 改為 `{ locked: false }` | unit |
| 本輪場次的槽仍為 setup 時非本輪的 finished 槽不使其鎖定（既有，同上） | 本輪場次的槽仍為 setup 時非本輪的 finished 槽不使其鎖定 | `m1` 槽 `setup`＋`old` 槽 `finished` → `toStrictEqual({ locked: false })` | **真紅燈** | unit |
| 本輪場次的槽已開始時仍鎖定且不受殘留槽影響（既有，同上） | 本輪場次的槽已開始時仍鎖定且不受殘留槽影響 | `m2` 槽 `playing`＋`old` 槽 `playing` → `toStrictEqual({ locked: true })` | **真紅燈**：Scenario THEN 由 `reason` 改為 `{ locked: true }` | unit |
| 鎖定判定以槽集合的鍵比對本輪場次而非槽內容的 matchId（既有，不改） | 以槽集合的鍵判定是否屬於本輪 | 不變（只斷言 `.locked`） | **regression guard** | unit |
| 前一輪殘留的計分板進度不鎖定新一輪的目標分數與計時設定（既有 `nextjs-pickball/tests/e2e/specs/scoreboard-binding.spec.ts`，不改） | E2E 前一輪殘留的計分板進度不鎖定新一輪的設定 | 不變 | E2E 驗收（合併前 gate） | e2e |

### Requirement: 目標分數鎖定時 UI 停用並說明原因

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 本輪開始計分後目標分數控制項停用並說明原因（既有 `scoreboard-binding.spec.ts`，不改） | 鎖定時 UI 停用並說明原因 | 不變：三顆選項 `disabled`，顯示「本輪已開始計分，目標分數不可更改。」 | E2E 驗收（合併前 gate）：確認刪 `reason` 不影響畫面（文案本來就取自翻譯檔） | e2e |

### Requirement: 目標分數鎖定判定為只回傳是否鎖定的純函式

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 鎖定判定的回傳值只有 locked 欄位（**新增** it，`nextjs-pickball/lib/matchmaker/scoreboard-binding.test.ts`） | 鎖定判定只回傳是否鎖定 | 一場 `pending`、無槽，以及一場 `scoring`、無槽，各呼叫一次 → `Object.keys(result)` 皆為 `["locked"]` | **真紅燈**：現況為 `["locked", "reason"]`；這是 Requirement 的核心契約 | unit |

### Requirement: 目標分數鎖定判定與 setTargetScore 的拒絕條件方向一致

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 場次為 scoring 時目標分數鎖定（既有，兩行斷言改為 `toStrictEqual`） | 場次為 scoring 時鎖定 | 一場 `scoring`、無槽 → `toStrictEqual({ locked: true })` | **真紅燈**：現況多回傳中文 `reason` | unit |

## match-stage

### Requirement: 目標分數選擇器

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 目標分數選項為 11／15／21 且預設選中 11（既有 `nextjs-pickball/components/matchmaker/RoundControls.test.tsx`，不改） | 選項為 11／15／21 且預設 11 | 不變 | **regression guard**：Requirement 只是拆分，行為不變 | unit |

### Requirement: 目標分數選擇器的鎖定委派與說明

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 本輪已開始計分時目標分數選擇器 disabled 並顯示鎖定原因（既有 `RoundControls.test.tsx`；只改該 it 上方一行註解） | 本輪已開始計分時鎖定 | 不變：三顆 `disabled`、選中 15、顯示「本輪已開始計分，目標分數不可更改。」 | **regression guard**：確認刪 `reason` 後元件仍只依 `.locked` 並顯示翻譯檔文案 | unit |

### Requirement: 目標分數選擇器在開始計分前可更改

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 回合存在但尚未開始計分時目標分數選擇器 enabled 且變更委派 setTargetScore（既有 `RoundControls.test.tsx`，不改） | 回合存在但尚未開始計分時仍可更改 | 不變 | **regression guard** | unit |

### Requirement: 目標分數選擇器的鍵盤操作

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 目標分數 radiogroup 支援方向鍵導覽與 roving tabindex（既有 `nextjs-pickball/tests/e2e/specs/match-stage.spec.ts`，不改） | 方向鍵導覽與 roving tabindex | 不變 | E2E 驗收（合併前 gate） | e2e |

## i18n

### Requirement: 對戰頁與參賽者頁不在寫死漢字的允許清單內

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 允許清單沒有涵蓋對戰頁與參賽者頁範圍的檔案（既有 `nextjs-pickball/i18n/hardcoded-han-matchmaker.test.ts`，不改） | 本 change 翻譯的檔案不被允許清單涵蓋 | 不變 | **regression guard** | unit |
| matchmaker 目錄項目已收窄、round-storage 與 storage 為永久逐檔項目且 scoreboard-binding 不在清單內（既有 it **改名**，`PERMANENT_LIB_PATHS` 刪一行並加斷言） | matchmaker 目錄項目已收窄且只剩兩個例外檔為永久項目 | 無兩個目錄項目；`round-storage.ts`、`storage.ts` 各恰一項且 `removeIn` 為 `null`；`path` 為 `…/scoreboard-binding.ts` 的項目為 `[]` | **真紅燈**：現況清單仍有該項 | unit |
| 允許清單只剩永久項目且與最終清單完全相同（既有 `nextjs-pickball/i18n/hardcoded-han-final.test.ts`；`FINAL_PATHS` 刪一行） | （主 spec「允許清單的最終狀態」Scenario「允許清單只剩永久項目」，Requirement 不改） | `path` 排序後等於新 `FINAL_PATHS` | **真紅燈**：現況清單多一項 | unit |
| 原始碼中寫死的漢字都在允許清單內（既有 `nextjs-pickball/i18n/hardcodedHan.test.ts`，不改） | 對戰頁與參賽者頁範圍掃描不到寫死的漢字 | 不變 | **regression guard**：GREEN 後須仍綠（常數已刪，該檔不再有命中） | unit |
| 允許清單的每一項都還涵蓋含漢字的原始碼（既有 `hardcodedHan.test.ts`，不改） | （主 spec「寫死漢字的允許清單只減不增」，Requirement 不改） | 不變 | **regression guard**：GREEN 若只刪常數不刪清單項目會轉紅（design D6 實測），用來確認兩者同時完成 | unit |

## 無 delta 的整理項（design D7）

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| `RoundControls.test.tsx` 全部 it（只改第 163、515～517 行註解） | — | 該檔照常全綠、測試數不變 | 不適用 TDD：只改註解 | unit |
| `packages/pickball-core/src/matchmaker/labels.ts` JSDoc、`RoundControls.tsx:56`、`:100` 註解、`hooks/useRoundStore.ts:133-134`、`:316` 註解（`RoundControls.tsx:56` 與 `useRoundStore.ts` 兩處依 design Open Questions 5 擴大） | — | `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/packages/pickball-core typecheck` 與根目錄 tsc exit 0；`hardcodedHan.test.ts` 綠；改動檔 ESLint 0 errors | 不適用 TDD：只改註解 | unit |

指令驗收（記入 tasks 紀錄）：

| 檢查 | 指令 | 期望 |
|---|---|---|
| 欄位與常數已清除 | `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball grep -n TARGET_SCORE_LOCKED_REASON -- nextjs-pickball packages hono-pickball`；`git -C /Users/m2_24gb/Desktop/project/nextjs-pickball grep -n reason -- nextjs-pickball/lib/matchmaker/scoreboard-binding.ts nextjs-pickball/lib/matchmaker/scoreboard-binding.test.ts` | 兩者皆無輸出 |
| 允許清單已收窄 | `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball grep -n 'lib/matchmaker/scoreboard-binding.ts' -- nextjs-pickball/i18n/hardcoded-han-allowlist.ts nextjs-pickball/i18n/hardcoded-han-final.test.ts` | 無輸出（`hardcoded-han-matchmaker.test.ts` 的「不在清單內」斷言依 D5 必然含該路徑，不列入；coordinator 依 Open Questions 4 修正） |
| 型別 | `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit` | exit 0 |
| delta 驗收錨點 | delta 中每個「it 名稱」「test 名稱」以 `git grep -F` 在對應測試檔各恰出現一次 | 全部恰 1 次 |

---

## Checklist

- [x] Every requirement has at least one matching test
- [x] Every Scenario (####) has at least one matching test
- [x] Every row has a Tier value (unit | integration | e2e)
- [x] Test names use imperative form（本專案以 delta 驗收的中文 it／test 名稱為準）
