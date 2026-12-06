# Specification: dev-workflow

## ADDED Requirements

### Requirement: 部署前檢查清單涵蓋英文版

root `README.md`「部署前手動檢查清單」第 7 步（`preview`）SHALL 寫明要確認 `/` 與 `/en` 皆回 200；第 8 步 SHALL 在部署順序之外寫明 push 後的確認：`nextjs-pickball` 的 deploy log 出現 `Populating Workers static assets...`，且正式站 `/` 與 `/en` 皆回 200。理由：兩語系首頁都是預先產生的頁面，`/` 經中間件改寫到 `/zh-TW`、`/en` 不改寫直接對應，各驗一條路徑（中間件沒生效時只有 `/` 404）；部署若沒經 OpenNext 填入靜態資產快取，兩語系的預產頁全部 404，而 CF Dashboard 的 deploy 設定在本機驗不出來。清單仍為八步，順序不變。

#### Scenario: 檢查清單寫明兩個語系的確認

- **WHEN** 閱讀 root `README.md` 的「部署前手動檢查清單」
- **THEN** 第 7 步含「`/`、`/en` 皆 200」；第 8 步含 `Populating Workers static assets...` 與正式站 `/`、`/en` 200 的確認；步驟數仍為 8
- **驗收**：tasks.md 指令驗收 C7 紀錄

### Requirement: 多語系的開發慣例記載於 CLAUDE.md

root `CLAUDE.md` SHALL 有一節「新增使用者可見文案」：文案進 `nextjs-pickball/messages/zh-TW.json` 與 `en.json` 的同一個 key、元件以 next-intl 取用、單元測試以翻譯替身（`setTestLocale`）、E2E 以匯入 `messages/*.json` 取文案、不得新增 `hardcoded-han-allowlist.ts` 項目、英文用語依術語表（寫明位置：`docs/i18n-runbook-l1-l9.md`「術語表」）；結構圖 SHALL 列出 `nextjs-pickball/messages/`、`nextjs-pickball/i18n/`、`nextjs-pickball/middleware.ts`。`nextjs-pickball/CLAUDE.md` 的多語系段 SHALL 反映上線後狀態：`/en` 可被索引、語系切換鈕、允許清單最終狀態、`ReloadOnPathnameChange` 的導覽 API 例外、各頁 metadata 不得回傳 `openGraph`。

#### Scenario: CLAUDE.md 記載上線後的多語系慣例

- **WHEN** 閱讀 root `CLAUDE.md` 與 `nextjs-pickball/CLAUDE.md`
- **THEN** root 有「新增使用者可見文案」一節且含上述五點；結構圖含三個路徑；`nextjs-pickball/CLAUDE.md` 不再出現「上線前」「noindex」對 `/en` 的描述，且含上述五項上線後狀態
- **驗收**：tasks.md 指令驗收 C8 紀錄

## MODIFIED Requirements

### Requirement: 站內導覽 API 一律經 @/i18n/navigation

前端原始碼 SHALL NOT 直接匯入 `next/link`，也 SHALL NOT 從 `next/navigation` 匯入 `useRouter`、`usePathname`、`redirect`、`permanentRedirect`；一律改用 `nextjs-pickball/i18n/navigation.ts` 的同名 API。`notFound`、`useSearchParams`、`useParams` 等與語系無關者不在此限。規則 MUST 由 `nextjs-pickball/eslint.config.mjs` 的 `no-restricted-imports`（`error`）強制，訊息指出改用 `@/i18n/navigation`；只豁免測試檔（`**/*.test.ts(x)`）與 `nextjs-pickball/tests/**`。唯一例外：`ReloadOnPathnameChange.tsx` 的 `usePathname`，MUST 以行內 disable 註解寫明理由。

#### Scenario: 直接匯入 next/link 會被 lint 擋下

- **WHEN** 以 ESLint 檢查一段內容為 `import Link from "next/link";` 的原始碼（以 `--stdin --stdin-filename components/Probe.tsx` 餵入）
- **THEN** 回報 1 個 `no-restricted-imports` error，訊息含 `@/i18n/navigation`；改成 `import { notFound } from "next/navigation";` 則 0 error
- **驗收**：tasks.md 指令驗收 C12 紀錄

#### Scenario: 產品原始碼沒有直接匯入

- **WHEN** 在 `nextjs-pickball/{app,components,hooks,lib}` 的非測試檔中搜尋 `from "next/link"` 與從 `next/navigation` 匯入 `useRouter`／`usePathname`／`redirect`
- **THEN** 唯一命中為 `components/layout/ReloadOnPathnameChange.tsx` 的 `usePathname`，其上一行為帶理由的 `eslint-disable-next-line no-restricted-imports`；`pnpm --filter ./nextjs-pickball lint` 為 0 error
- **驗收**：tasks.md 指令驗收 C3 紀錄（`i18n-launch`）

### Requirement: 英文 E2E 以 i18n project 執行

語系路由與英文介面的 E2E spec SHALL 放在 `nextjs-pickball/tests/e2e/i18n/`，只由第八個 Playwright project 執行：`name: "i18n"`、`testDir: "./tests/e2e/i18n"`、`use: { ...devices["Desktop Chrome"] }`，SHALL NOT 設定 `storageState`。既有七個 project 與 `webServer` 設定 SHALL NOT 修改。理由：英文版驗的是語系路由與翻譯是否接上，與瀏覽器引擎無關，放進五個瀏覽器 project 會讓測試數乘以五。需要假攝影機的英文情境放在既有 `tests/e2e/recording/`，需要登入態的放在 `tests/e2e/user-data/`；涉及 navbar 版面與切換鈕導覽（瀏覽器引擎相關）的中文頁情境放在 `tests/e2e/specs/`。

#### Scenario: 英文 spec 只在 i18n project 執行

- **WHEN** 執行 `pnpm --filter ./nextjs-pickball exec playwright test --list`
- **THEN** `tests/e2e/i18n/` 下的 test 只出現在 `[i18n]`；`[i18n]` 沒有其他目錄的 test；change `i18n-launch` 相對於其開工前，chromium、firefox、webkit、mobile-chrome、mobile-safari 各只多出 `navbar-locale-switcher.spec.ts` 的 test，recording 只多出 `i18n-locale-switch.spec.ts`，user-data 只多出 `locale-switch.spec.ts`
- **驗收**：tasks.md 指令驗收 C4 紀錄（`i18n-launch`）

#### Scenario: 既有 project 設定不變

- **WHEN** 檢查 `nextjs-pickball/playwright.config.ts` 相對於本 change 前的差異
- **THEN** 無任何差異
- **驗收**：tasks.md 指令驗收 C5 紀錄（`i18n-launch`）
