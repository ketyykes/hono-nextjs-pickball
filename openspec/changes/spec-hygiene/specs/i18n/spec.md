# Specification: i18n

## MODIFIED Requirements

### Requirement: 各頁 metadata 依語系產生

`nextjs-pickball/app/[locale]/` 下有自有 metadata 的頁面（例如 `login`、`scoreboard`、`tour`、`quiz`、`health` 的 `page.tsx`）與 `not-found.tsx` SHALL 匯出 `generateMetadata`，以 `params` 的語系（not-found 拿不到時改用 `getLocale()`）呼叫 `nextjs-pickball/i18n/page-metadata.ts` 的 `pageMetadata(locale, namespace, extra)`：`title` 取該 namespace 的 `metaTitle`；namespace 有 `metaDescription` 時才輸出 `description`；`extra` 原樣併入；沒有值的欄位 SHALL NOT 以 `undefined` 出現在回傳物件。SHALL NOT 以匯入整份翻譯檔的方式取靜態 metadata。中文值 MUST 與變更前逐字相同，英文值依 `messages/en.json`。

#### Scenario: helper 依語系取標題與描述

- **GIVEN** 測試語系替身提供真實翻譯檔
- **WHEN** 以 `("en", "scoreboard")` 與 `("zh-TW", "login", { robots: { index: false, follow: false } })` 呼叫 `pageMetadata`
- **THEN** 前者回傳 `{ title: "Scoreboard | Pickleball Guide", description: <en 的 scoreboard.metaDescription> }` 且沒有其他 key；後者回傳 `{ title: "登入 | 匹克球指南", robots: { index: false, follow: false } }`，不含 `description` key
- **驗收**：`nextjs-pickball/i18n/page-metadata.test.ts`，it 名稱「依語系回傳 namespace 的 metaTitle 與 metaDescription」與「namespace 沒有 metaDescription 時不輸出 description，額外欄位原樣併入」

#### Scenario: 各頁 generateMetadata 依語系回傳

- **WHEN** 以 `params` 為 `{ locale: "zh-TW" }` 與 `{ locale: "en" }` 分別呼叫 `login`、`scoreboard`、`tour`、`quiz`、`health` 頁與 `not-found.tsx` 的 `generateMetadata`
- **THEN** 中文的 `title`、`description` 與變更前的字面值逐字相同；英文依序為「Sign In | Pickleball Guide」「Scoreboard | Pickleball Guide」「Pickleball for Beginners · Interactive Tour | Pickleball Guide」「Rules Quiz | Pickleball Guide」「API Connection Status | Pickleball Guide」「Page Not Found | Pickleball Guide」，且不含中日韓字元；`scoreboard`、`tour`、`quiz` 的回傳值不含 `robots` key，`login`、`health` 的 `robots.index` 為 `false`
- **驗收**：`nextjs-pickball/app/[locale]/metadata.test.ts`，it 名稱「各頁 generateMetadata 在中文語系回傳原有的標題與描述」「各頁 generateMetadata 在英文語系回傳英文標題與描述」「公開內容頁的 generateMetadata 不設定 robots」

#### Scenario: 英文各頁的文件標題

- **GIVEN** 前後端 dev server 皆已啟動
- **WHEN** 依序開啟 `/en/login`、`/en/scoreboard`、`/en/tour`、`/en/quiz`、`/en/health`，再開啟對應的中文網址
- **THEN** 英文頁的 `<title>` 等於 `messages/en.json` 對應 namespace 的 `metaTitle` 且不含中日韓字元；有 `metaDescription` 的頁面 `meta[name="description"]` 亦同；中文頁的 `<title>` 與變更前逐字相同
- **驗收**：`nextjs-pickball/tests/e2e/i18n/metadata.spec.ts`，test 名稱「英文各頁的標題為英文且不含中日韓字元，中文各頁維持原文」
