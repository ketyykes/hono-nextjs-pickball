# Proposal: return-to-matchmaker-after-sign-in

## Why

登入後一律回首頁。訪客在參賽者頁建好名單、按「登入後匯入雲端」，登入完卻到了首頁，而匯入的提示只在參賽者頁與對戰頁出現，容易以為名單已經存好。已有帳號的人在對戰頁登入，也要自己再走回去。

登入後送錯地方是常見問題：Baymard 的[調查](https://baymard.com/blog/account-sign-in-flows)標題寫有 34% 的網站做錯（只看到搜尋摘要，對象是電商；2026 年的[另一篇](https://baymard.com/research-articles/current-state-accounts-selfservice)摘要寫 55%）。沒有本站的流量數字，不預估效果。

## What Changes

- 由對戰分配的五個頁面登入，成功後回到原頁；其他頁面維持回首頁。

沒有 **BREAKING** 變更，不新增相依，不改後端。

不做：
- 其他頁面回原頁：那些頁面登入前後內容相同，或像計分板有未完成的狀態，要另外確認。
- 登入後自動匯入名單：使用者定案匯入要自己按。
- 已登入時開著登入頁的「回首頁」連結改為回原頁：少見，維持現狀。
- LINE 內「用瀏覽器開啟」保留來源頁：換瀏覽器後看不到原本的名單，回首頁即可。

## Capabilities

### New Capabilities

（無）

### Modified Capabilities

- `auth`：ADDED「登入後回到原本的對戰分配頁」；MODIFIED「本機測試帳號登入頁」、「前端 Google 登入的請求契約」、「上次登入提示的儲存與清除」
- `site-navbar`：MODIFIED「navbar 帳號入口於各寬度可見且預留固定寬度」
- `player-roster`：MODIFIED「訪客名單可能被瀏覽器清掉的提示」

## Impact

以下路徑皆在 `nextjs-pickball/` 下。

- **新增**：`lib/auth/login-return.ts`
- **修改**：`lib/auth/session-client.ts`、`components/auth/LoginForm.tsx`、`components/layout/AccountEntry.tsx`、`components/matchmaker/IdleStorageNotice.tsx`、`CLAUDE.md`
- **測試**：新增 `lib/auth/login-return.test.ts`、`components/auth/LoginForm.return.test.tsx`、`components/layout/AccountEntry.return.test.tsx`、`tests/e2e/user-data/login-return.spec.ts`；更新 `app/[locale]/matchmaker/players/page.idle-notice.test.tsx`、`lib/auth/session-client.redirects.test.ts`、`hono-pickball/test/auth-google.test.ts`（repo root 起算）
- **不動**：後端程式、核心套件、翻譯檔、`package.json`
