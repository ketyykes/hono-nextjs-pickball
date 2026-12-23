# Proposal: guide-sign-in-from-in-app-browser

## Why

本站的連結多半在 LINE 群組裡流傳，點開就落在 LINE 內建的瀏覽器。[LINE 官方 FAQ](https://developers.line.biz/en/faq/tags/line-app/) 寫明：在那裡用 Google 登入會出現 403 `disallowed_useragent`，因為 Google 不允許內嵌瀏覽器發出授權請求。目前登入頁沒有任何提示，使用者只會看到 Google 的錯誤頁。

## What Changes

- 登入頁辨識 LINE 與其他 App 的內建瀏覽器，說明原因並引導改用手機的瀏覽器。
- 從 Google 的錯誤頁按上一頁時，Google 按鈕恢復可用（原本會一直停用）。
- LINE 另提供「用瀏覽器開啟」，連結帶 [`openExternalBrowser=1`](https://developers.line.biz/en/docs/line-login/using-line-url-scheme/)。

沒有 **BREAKING** 變更，不新增相依，不改後端。

不做：在其他頁面要求跳出（看規則、看板、測驗在 LINE 內可用，跳出還會看不到原本的名單）；隱藏 Google 按鈕；匯出與下載的提示（LINE 一般內建瀏覽器是否支援下載，官方沒有寫，須先實機確認）。

## Capabilities

### New Capabilities

無。

### Modified Capabilities

- `auth`：ADDED「在 App 內建瀏覽器開啟登入頁的提示」

## Impact

以下路徑皆在 `nextjs-pickball/` 下。

- **新增**：`lib/in-app-browser.ts`、`components/auth/InAppBrowserNotice.tsx`
- **修改**：`components/auth/LoginForm.tsx`、`messages/{zh-TW,en}.json`（`login`）、`CLAUDE.md`
- **測試**：新增 2 個單元測試檔與 `tests/e2e/i18n/login-in-app.spec.ts`；登入頁既有測試零修改
- **不動**：後端、核心套件、`i18n/client-namespaces.ts`、`package.json`
