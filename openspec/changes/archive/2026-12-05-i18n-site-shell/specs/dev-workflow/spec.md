# Specification: dev-workflow

## ADDED Requirements

### Requirement: server 端翻譯 API 的測試替身

`nextjs-pickball/tests/setup.ts` MUST 全域 `vi.mock("next-intl/server")`：`getTranslations` 接受 `namespace` 字串或 `{ locale, namespace }` 兩種呼叫方式，以真實 `createTranslator` 與 `messages/<語系>.json` 實作（未指定 `locale` 時用目前測試語系）；`getLocale` 回傳目前測試語系；`getMessages` 回傳該語系的翻譯；`setRequestLocale` 不做事；其餘沿用原模組。工廠函式放在 `nextjs-pickball/tests/i18n-mock.ts`，該檔仍 SHALL NOT 匯入 `"next-intl"`，`createTranslator` 由 setup 的 factory 傳入。

#### Scenario: server 替身依語系回傳翻譯

- **WHEN** 呼叫 `getTranslations({ locale: "en", namespace: "notFound" })` 與 `getTranslations("notFound")`（測試語系為預設），並在 `setTestLocale("en")` 後呼叫 `getLocale()`
- **THEN** 前兩者的 `t("title")` 依序等於 `en.json` 與 `zh-TW.json` 的 `notFound.title`；`getLocale()` 回傳 `en`
- **驗收**：`nextjs-pickball/tests/i18n-server-mock.test.ts`，it 名稱「server 替身的 getTranslations 依指定語系回傳翻譯」與「server 替身的 getLocale 回傳目前的測試語系」

### Requirement: 翻譯替身遇缺少的翻譯即失敗

單元測試的翻譯替身（`useTranslations` 與 server 替身的 `getTranslations`）MUST 以 `onError` 把 next-intl 回報的錯誤直接丟出：缺少 key（`MISSING_MESSAGE`）與缺少 ICU 參數（`FORMATTING_ERROR`）時測試立即失敗，SHALL NOT 只印 console 後以 key 路徑代替文案。`t.has` 不受影響。

#### Scenario: 缺少 key 或參數時丟錯

- **WHEN** 以替身的 `useTranslations("notFound")` 取得的 `t` 呼叫不存在的 key；以 `getTranslations("health")` 取得的 `t` 呼叫 `t("service")` 而不傳 `service` 參數
- **THEN** 兩次呼叫都丟出錯誤；`t.has("title")` 為 `true`、`t.has("noSuchKey")` 為 `false` 且不丟錯
- **驗收**：`nextjs-pickball/tests/i18n-server-mock.test.ts`，it 名稱「替身的翻譯函式在缺少 key 或 ICU 參數時丟出錯誤」

### Requirement: 既有測試的中文比對來源

非 React 模組改為回傳翻譯 key 後，既有測試（單元與 E2E）原本自該模組匯入的中文常數 MUST 改自 `nextjs-pickball/tests/zh-text/<模組檔名>.ts` 匯入（撞名時放在以領域命名的子目錄）：該檔以**同名**匯出、值讀自 `messages/zh-TW.json`（需要時經該模組的 key 函式對應），讓既有測試只改匯入來源、斷言不變。`tests/zh-text/**` 只供測試使用，產品程式碼 SHALL NOT 匯入。本 change 的第一個檔案為 `tests/zh-text/sync-status.ts`（`syncStatusMessage`、`DATA_PENDING_MESSAGE`、`LOCAL_FALLBACK_ACTION_LABEL`、`LOCAL_FALLBACK_NOTICE`）。

#### Scenario: 中文對照常數與搬移前逐字相同

- **WHEN** 執行 `nextjs-pickball/lib/sync/sync-status.test.ts`（中文常數改自 `tests/zh-text/sync-status.ts` 匯入）
- **THEN** 八種狀態的中文文案、「正在載入資料…」、「先用這台裝置的資料」與本機提示全文皆與搬移前逐字相同
- **驗收**：`nextjs-pickball/lib/sync/sync-status.test.ts`，it 名稱「local、synced、saving 不顯示提示，其餘狀態各有固定文案」與「unavailable 取代內容，按鈕與本機提示文案為固定值」

#### Scenario: 產品程式碼不匯入中文對照檔

- **WHEN** 在 `nextjs-pickball/{app,components,hooks,lib,i18n,data}` 的非測試檔搜尋 `tests/zh-text`
- **THEN** 沒有任何命中
- **驗收**：tasks.md 指令驗收 C12 紀錄
