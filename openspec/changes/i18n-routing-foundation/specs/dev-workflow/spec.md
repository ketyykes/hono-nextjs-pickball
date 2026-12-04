# Specification: dev-workflow

## ADDED Requirements

### Requirement: 站內導覽 API 一律經 @/i18n/navigation

前端原始碼 SHALL NOT 直接匯入 `next/link`，也 SHALL NOT 從 `next/navigation` 匯入 `useRouter`、`usePathname`、`redirect`、`permanentRedirect`；一律改用 `nextjs-pickball/i18n/navigation.ts` 的同名 API。`notFound`、`useSearchParams`、`useParams` 等與語系無關者不在此限。規則 MUST 由 `nextjs-pickball/eslint.config.mjs` 的 `no-restricted-imports`（`error`）強制，訊息指出改用 `@/i18n/navigation`；只豁免測試檔（`**/*.test.ts(x)`）與 `nextjs-pickball/tests/**`。

#### Scenario: 直接匯入 next/link 會被 lint 擋下

- **WHEN** 以 ESLint 檢查一段內容為 `import Link from "next/link";` 的原始碼（以 `--stdin --stdin-filename components/Probe.tsx` 餵入）
- **THEN** 回報 1 個 `no-restricted-imports` error，訊息含 `@/i18n/navigation`；改成 `import { notFound } from "next/navigation";` 則 0 error
- **驗收**：tasks.md 指令驗收 C12 紀錄

#### Scenario: 產品原始碼沒有直接匯入

- **WHEN** 在 `nextjs-pickball/{app,components,hooks,lib}` 的非測試檔中搜尋 `from "next/link"` 與從 `next/navigation` 匯入 `useRouter`／`usePathname`／`redirect`
- **THEN** 無任何命中；`pnpm --filter ./nextjs-pickball lint` 為 0 error
- **驗收**：tasks.md 指令驗收 C2、C12 紀錄

### Requirement: 單元測試的翻譯替身

`nextjs-pickball/tests/setup.ts` MUST 全域 `vi.mock("next-intl")`：以 `importOriginal()` 取得原模組，`useTranslations`、`useLocale`、`useFormatter`、`useMessages` 改由原模組的 `createTranslator`／`createFormatter` 搭配真實的 `messages/<語系>.json` 實作，`NextIntlClientProvider` 換成透明外框，其餘沿用原模組。語系預設 `zh-TW`；`nextjs-pickball/tests/i18n-mock.ts` 匯出 `setTestLocale(locale)`，`afterEach` 自動還原。`tests/i18n-mock.ts` SHALL NOT 匯入 `"next-intl"`（會循環等待使 vitest 卡住），所需函式由 mock factory 傳入。

#### Scenario: 未指定語系時以 zh-TW 文案渲染

- **GIVEN** 一個以 `useTranslations("notFound")` 渲染 `title` 的測試元件，且測試未呼叫 `setTestLocale`
- **WHEN** 渲染該元件
- **THEN** 畫面文字等於 `messages/zh-TW.json` 的 `notFound.title`；`useLocale()` 回傳 `zh-TW`
- **驗收**：`nextjs-pickball/tests/i18n-mock.test.tsx`，it 名稱「未指定語系時 useTranslations 以 zh-TW 文案渲染」

#### Scenario: setTestLocale 切換語系並於測試後還原

- **GIVEN** 第一個測試呼叫 `setTestLocale("en")` 後渲染同一元件
- **WHEN** 第二個測試未呼叫 `setTestLocale` 再渲染一次
- **THEN** 第一個測試的文字等於 `messages/en.json` 的 `notFound.title`、`useLocale()` 為 `en`；第二個測試回到 zh-TW 文案
- **驗收**：`nextjs-pickball/tests/i18n-mock.test.tsx`，it 名稱「setTestLocale 切換為 en 後以英文文案渲染」與「下一個測試自動還原為 zh-TW」

### Requirement: 導覽 API 的測試替身

`nextjs-pickball/tests/setup.ts` MUST 全域 `vi.mock("@/i18n/navigation")`，把 `Link`、`usePathname`、`useRouter`、`redirect` 轉接回 `next/link`／`next/navigation`，讓既有測試對 `next/navigation` 的 `vi.mock` 照樣生效；`getPathname` 依 `routing` 設定計算網址（優先沿用原模組；L1 因原模組無法在部分 mock 下載入而採 design 的備案自行計算，見 design Open Questions「B 組實作紀錄」）。需要驗證真實 next-intl 導覽行為的測試（如 `nextjs-pickball/i18n/navigation.test.tsx`）MUST 在檔內以 `vi.unmock` 解除替身。

#### Scenario: 既有元件測試零修改

- **WHEN** 元件改用 `useTranslations` 與 `@/i18n/navigation` 後執行前端全套單元測試
- **THEN** 全綠，且相對 `main` 的既有測試檔變動只限 design.md「既有測試檔變動清單」列出者
- **驗收**：tasks.md 指令驗收 C3、C9 紀錄

#### Scenario: 替身下的 getPathname 依語系計算網址

- **GIVEN** 測試語系為 `en`
- **WHEN** 以 `{ href: "/login", locale: "en" }` 與 `{ href: "/", locale: "zh-TW" }` 呼叫替身下的 `getPathname`
- **THEN** 依序回傳 `/en/login` 與 `/`
- **驗收**：`nextjs-pickball/tests/i18n-mock.test.tsx`，it 名稱「替身下的 getPathname 依語系計算網址」

### Requirement: 英文 E2E 以 i18n project 執行

語系路由與英文介面的 E2E spec SHALL 放在 `nextjs-pickball/tests/e2e/i18n/`，只由第八個 Playwright project 執行：`name: "i18n"`、`testDir: "./tests/e2e/i18n"`、`use: { ...devices["Desktop Chrome"] }`，SHALL NOT 設定 `storageState`。既有七個 project 與 `webServer` 設定 SHALL NOT 修改。理由：英文版驗的是語系路由與翻譯是否接上，與瀏覽器引擎無關，放進五個瀏覽器 project 會讓測試數乘以五。需要假攝影機的英文情境放在既有 `tests/e2e/recording/`。

#### Scenario: 英文 spec 只在 i18n project 執行

- **WHEN** 執行 `pnpm --filter ./nextjs-pickball exec playwright test --list`
- **THEN** `tests/e2e/i18n/` 下的 test 只出現在 `[i18n]`；`[i18n]` 沒有其他目錄的 test；chromium、firefox、webkit、mobile-chrome、mobile-safari、user-data 的 test 數與本 change 前相同，recording 只多出 `i18n-leave.spec.ts` 的 1 條
- **驗收**：tasks.md 指令驗收 C6 紀錄

#### Scenario: 既有 project 設定不變

- **WHEN** 檢查 `nextjs-pickball/playwright.config.ts` 相對於本 change 前的差異
- **THEN** 只新增 `i18n` project；既有七個 project 與 `webServer` 設定逐字未變
- **驗收**：tasks.md 指令驗收 C7 紀錄
