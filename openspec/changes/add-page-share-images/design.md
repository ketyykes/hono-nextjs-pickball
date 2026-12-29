# Design: add-page-share-images

## Context

- Next 的 metadata 是淺層合併：頁面一回傳 `openGraph`，就整個取代 layout 的，`og:locale` 與網站名稱會消失。規格因此禁止各頁回傳 `openGraph`。
- 全站的預覽圖由 `scripts/build-share-images.mjs` 以瀏覽器截圖產生，字型來自套件，不連線。

## Goals

- 貼出去的連結一眼看得出是什麼。

## Non-Goals

見 proposal「不做」。

## Decisions

### D1：由 `pageMetadata` 統一產生完整的 `openGraph`

各頁本來就經過 `pageMetadata`，在這裡依 namespace 查表，有自己的圖就用 `openGraphFor` 補齊語系、網站名稱等全部欄位。各頁不必改，也不可能漏欄位。原本「各頁不回傳 openGraph」的測試改為「除了預覽圖，其餘與 layout 相同」，守的是同一件事。標題與描述仍由 Next 取該頁自己的值。

### D2：靜態圖片，不在執行期產生

執行期產生圖片要在 Worker 內帶字型與繪圖程式，中文字型很大。頁面數固定，事先產生最簡單，社群爬蟲也拿得最快。

### D3：文字沿用工具總覽

每一頁的名稱與一句說明，工具總覽都已經有中英文，不另寫。球友類型用型別名稱與標語。

### D4：JPEG

60 張 PNG 約 5 MB，JPEG 約 3 MB。全站的兩張維持 PNG，網址不變。

### D5：以產生紀錄防止圖文不符

腳本把圖上的文字寫進 `share-images.generated.json`，單元測試與目前的翻譯檔比對，不同就失敗並提示重做的指令。產生圖片不需要網路，約 10 秒。工具總覽新增一頁卻沒有加圖時，也會失敗。

### D6：版面

中文標題縮到同一行為止（下限 80px），才不會斷在詞的中間；英文可折成兩行。文字超出範圍、與球重疊或字型沒載入時，腳本以錯誤結束，不寫任何檔案。

## 文案

沒有新增或修改；圖上的文字都取自既有的 key。

## 新增翻譯用語（合併時追加到 `docs/i18n-runbook-l1-l9.md`「術語表」）

| 中文 | English |
|---|---|

（無）

## Risks

- [Risk] 聊天軟體以網址快取圖片，之後改文案重做的圖，舊的預覽可能還會留一陣子 → 文字小改影響不大，接受；大改時改檔名，`CLAUDE.md` 已有說明。
- [Risk] repo 增加約 3 MB → 只在重做時才會再增加。
