## MODIFIED Requirements

### Requirement: 建置與開發不連線到字型服務

`nextjs-pickball` 的建置與 dev server SHALL NOT 連線到 `fonts.googleapis.com`、`fonts.gstatic.com` 或其他字型服務；字型檔 SHALL 由 `dependencies` 內釘住確切版本的 npm 套件提供，隨 `pnpm install` 取得，或 commit 在 repo 內（目前為 `app/site-fonts/`）；產生後者的腳本 SHALL 只由人手動執行，SHALL NOT 加入建置或 dev 流程。原因：push 即自動部署，建置時即時下載約 110 個字型檔，任一次失敗都會讓部署失敗。`nextjs-pickball/CLAUDE.md` SHALL 記載新增與升級字型的方式。

#### Scenario: 前端程式碼不從 Google 載入字型

- **WHEN** 掃描 `nextjs-pickball` 的 `app`、`components`、`hooks`、`i18n`、`lib` 下非測試的 `.ts`、`.tsx`、`.css`
- **THEN** 沒有檔案出現 `next/font/google`、`fonts.googleapis.com` 或 `fonts.gstatic.com`
- **驗收**：`nextjs-pickball/app/fonts.test.ts`，it 名稱「前端程式碼不從 Google 載入字型」

#### Scenario: 封鎖對外連線後仍能建置

- **GIVEN** 已執行 `pnpm install`、`nextjs-pickball/.next` 已清除，且執行環境只允許連線到 localhost
- **WHEN** 執行 OpenNext build
- **THEN** 建置成功
- **驗收**：tasks.md 指令驗收 C1 紀錄

#### Scenario: 封鎖對外連線後仍能啟動 dev server

- **GIVEN** 與前一個 Scenario 相同的環境
- **WHEN** 啟動 `next dev` 並依序請求 `/`、`/en` 與不存在的網址
- **THEN** 依序回應 200、200、404
- **驗收**：tasks.md 指令驗收 C1 紀錄

#### Scenario: CLAUDE.md 記載字型的來源與升級方式

- **WHEN** 閱讀 `nextjs-pickball/CLAUDE.md` 的「專案規範提醒」
- **THEN** 說明字型由套件提供、不用 `next/font/google` 的原因、CSS 變數與後備字型的位置，升級套件後要確認的項目，以及 repo 內字型的產生方式
- **驗收**：tasks.md 指令驗收 C4 紀錄
