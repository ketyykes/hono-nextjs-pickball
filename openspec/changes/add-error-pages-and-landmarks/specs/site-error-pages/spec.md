# Specification: site-error-pages

## Purpose

頁面或文件外殼發生執行期錯誤時的畫面：說明、重試與回首頁，並依語系呈現。找不到網址的畫面由 `site-not-found` 規範。

## ADDED Requirements

### Requirement: 頁面內容出錯時的錯誤頁

任一頁面的內容在執行期出錯時，SHALL 以 `nextjs-pickball/app/[locale]/error.tsx` 取代該頁內容，導覽列照常可用、網址不變。錯誤頁 SHALL 以目前語系顯示一個 `h1`、一段說明、「重試」按鈕與「回首頁」連結，放在 `main` 內並避開固定導覽列，文案取自 `errorPage` namespace。「重試」SHALL 重新取得並繪製該頁。「回首頁」SHALL 整頁載入目前語系的首頁：首頁自己出錯時，站內換頁的網址沒有改變，畫面不會恢復。錯誤頁 SHALL NOT 顯示錯誤內容或堆疊，SHALL NOT 對外傳送資料。

#### Scenario: 中文錯誤頁

- **GIVEN** 語系為 `zh-TW`
- **WHEN** 渲染錯誤頁
- **THEN** `main` 內恰有一個 `h1`「這個頁面出了點問題」、說明「內容沒有載入成功。請重試一次；如果還是不行，請回首頁再進來。」、按鈕「重試」與連結「回首頁」，連結指向 `/`；畫面不含錯誤物件的訊息
- **驗收**：`nextjs-pickball/app/[locale]/error.test.tsx`，it 名稱「錯誤頁以中文顯示說明、重試與回首頁，不顯示錯誤內容」

#### Scenario: 按重試

- **WHEN** 在錯誤頁按「重試」
- **THEN** 框架提供的重試函式恰被呼叫 1 次
- **驗收**：`nextjs-pickball/app/[locale]/error.test.tsx`，it 名稱「按重試會重新取得並繪製這一頁」

#### Scenario: 英文錯誤頁

- **GIVEN** 語系為 `en`
- **WHEN** 渲染錯誤頁
- **THEN** 四段文字等於 `en.json` 的 `errorPage`，不含中日韓字元；連結指向 `/en`
- **驗收**：`nextjs-pickball/app/[locale]/error.test.tsx`，it 名稱「英文語系的錯誤頁為英文，回首頁連結帶 /en」

#### Scenario: 瀏覽器中出錯後重試恢復

- **GIVEN** 前後端 dev server 皆已啟動，瀏覽器的一個 API 被設定成在計分板頁丟出錯誤
- **WHEN** 開啟 `/scoreboard` 與 `/en/scoreboard`，看到錯誤頁後把該 API 恢復正常，再按「重試」
- **THEN** 出錯時導覽列仍可見，`h1` 為該語系的錯誤標題，首頁連結分別指向 `/` 與 `/en`；按下後錯誤標題消失，計分板的 `h1` 出現，網址不變
- **驗收**：`nextjs-pickball/tests/e2e/i18n/error-pages.spec.ts`，test 名稱「頁面內容出錯時顯示該語系的錯誤頁，按重試後恢復」（E2E 驗收，合併前 gate）

#### Scenario: 瀏覽器中按回首頁

- **GIVEN** 同上，計分板頁顯示錯誤頁
- **WHEN** 按「回首頁」
- **THEN** 以整頁載入前往該語系的首頁（按下前寫在 `window` 的標記不再存在），首頁的 `h1` 可見
- **驗收**：`nextjs-pickball/tests/e2e/i18n/error-pages.spec.ts`，test 名稱「頁面內容出錯時顯示該語系的錯誤頁，按重試後恢復」（E2E 驗收，合併前 gate）

### Requirement: 文件外殼出錯時的全站錯誤頁

導覽列或文件外殼出錯時，SHALL 以 `nextjs-pickball/app/global-error.tsx` 取代整份文件。它 SHALL 自行輸出 `<html>`、`<body>`、`<title>` 與站台的樣式及字型，SHALL NOT 依賴翻譯 provider、導覽列或頁面路由狀態。內容 SHALL 中英文並列、各自標示 `lang`，每個語系都有標題、說明、重試與指向該語系首頁的連結；整份文件恰有一個 `main` 與一個 `h1`。文案來自 `nextjs-pickball/app/global-error-messages.json`，SHALL 與兩個翻譯檔的 `errorPage` 相同。它會隨每一頁送出，所以 SHALL NOT 匯入整份翻譯檔。

#### Scenario: 中英文並列的完整文件

- **WHEN** 渲染全站錯誤頁
- **THEN** `<html>` 的 `lang` 為 `zh-Hant`，`<title>` 為「這個頁面出了點問題 | Something went wrong」；`main` 內有兩個區塊，`lang` 依序為 `zh-Hant`、`en`；中文標題為 `h1`、英文標題為 `h2`
- **驗收**：`nextjs-pickball/app/global-error.test.tsx`，it 名稱「全站錯誤頁是完整文件且中英文並列」

#### Scenario: 兩個語系都能重試與回首頁

- **WHEN** 依序按下兩個語系的重試按鈕，並讀取兩個首頁連結
- **THEN** 重試函式被呼叫 2 次；連結依序指向 `/` 與 `/en`
- **驗收**：`nextjs-pickball/app/global-error.test.tsx`，it 名稱「兩個語系都有可用的重試與首頁連結」

#### Scenario: 文案與翻譯檔一致

- **WHEN** 比較 `global-error-messages.json` 與兩個翻譯檔的 `errorPage`，並讀取 `global-error.tsx` 的匯入
- **THEN** 兩個語系的內容完全相同；`global-error.tsx` 沒有從 `@/messages/` 匯入任何檔案
- **驗收**：`nextjs-pickball/app/global-error.test.tsx`，it 名稱「全站錯誤頁的文案與翻譯檔相同，且不匯入整份翻譯檔」

#### Scenario: 瀏覽器中外殼出錯後重試恢復

- **GIVEN** 前後端 dev server 皆已啟動，瀏覽器的一個 API 被設定成在導覽列丟出錯誤
- **WHEN** 開啟 `/en/quiz`，看到全站錯誤頁後把該 API 恢復正常，再按英文的「Try again」
- **THEN** 出錯時中英文標題都可見、沒有導覽列；按下後導覽列與測驗頁的 `h1` 出現，網址不變
- **驗收**：`nextjs-pickball/tests/e2e/i18n/error-pages.spec.ts`，test 名稱「導覽列出錯時顯示中英文並列的全站錯誤頁，按重試後恢復」（E2E 驗收，合併前 gate）
