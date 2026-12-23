# Proposal: improve-tour-two-bounce-and-landscape

## Why

`/tour` 是首屏主要按鈕的目的地，但有兩段看不到該看的內容：

- **兩跳規則看不懂**：標題寫「最關鍵的一條」，畫面卻只有一條地面線、一條虛線與一顆球，沒有球網、球員與說明。球走直線、虛線是弧線，兩者不重合。看完不知道規則是什麼（已讀程式碼查證）。
- **手機橫放時被裁掉**：667×375 量測，六段有五段的內容高於可視高度，中英文相同。第一段標題整個在導覽列後面，結論落在畫面外；最後的按鈕底部被切掉 7px。頁面強制停靠，捲不到被裁掉的部分（`~/pickball-e2e-resume/research/round-3.json` 角度 C，Chromium 實測）。

做法參考華盛頓郵報的疫情模擬圖（2020-03）：把現實簡化成一個畫面，只改一條規則，讓讀者自己比較。郵報投稿新聞獎時**自述**它是該報史上最多人看的文章，沒有公布瀏覽量（<https://awards.journalists.org/entries/covid-19-2020/>）。紐約時報圖表組的經驗則提醒，讀者主要是捲動，核心內容不能藏在點擊後面（<https://garciamedia.com/?p=2509>，媒體**轉述**）。以上不代表本站會有相同效果，上線後也沒有統計可以驗證。

## What Changes

- **兩跳規則段落重做**：側視球場，自動演出 1 發球、落地、2 回發球、落地、3 第三拍、4 可以截擊，約 5 秒。落地處留下標記，圖外列出四拍，下方固定一行說明。不必操作就看得懂。
- **可選的犯規對照**：按「如果直接截擊回發球？」，同一個畫面停在犯規的瞬間並說明原因，再按恢復。
- **減少動態**：直接顯示四拍與兩次落地都標好的完整圖。
- **手機橫放版面**：高度不超過 480px 且寬度至少 480px 時，六段改用較小的標題與圖，圖文左右並排，「跳過」按鈕靠近角落。
- **英文標題避開進度條**：直向手機上，結尾、廚房與玩家成長三段的標題留出左右空間、改為兩行，不再壓到左側進度條。
- 新增 11 個翻譯 key，兩語系同 key。不新增相依；沒有 **BREAKING** 變更。

不做：拖曳或滑桿（與強制停靠衝突）；「網球場可以放幾塊匹克球場」的猜題；改其他五段的內容與順序；取消強制停靠；廚房動量的互動；重播按鈕。

## Capabilities

### New Capabilities

無。

### Modified Capabilities

- `tour-experience`：
  - ADDED「兩跳規則 stage 的內容」「直接截擊回發球的犯規對照」「互動體驗在手機橫放時不裁切」「標題不與左側進度條重疊」
  - MODIFIED「互動體驗在 320px 寬不裁切、不與跳過按鈕重疊」：原文規定修正只作用於 375px 以下，改為允許橫放的矮視窗另有版面，並允許標題避開進度條的內距
  - MODIFIED「互動體驗的英文語系呈現」：中文逐字不變的例外加上兩跳規則段落的文字

**同名衝突**：「互動體驗的英文語系呈現」的現文以 `add-error-pages-and-landmarks` 的 delta 為準（它又以 `add-next-step-and-live-share-entry` 為底）。「互動體驗在 320px 寬…」沒有其他 change 修改，現文為主 spec。

## Impact

路徑皆在 `nextjs-pickball/` 下。

- **產品程式碼**
  - 新增 `components/tour/stages/twoBounceScene.ts`
  - 重寫 `components/tour/stages/TwoBounceStage.tsx`
  - 修改 `components/tour/stages/{CourtSizeStage,PlayerGrowthStage,KitchenViolationStage,MaterialsSpectrumStage,ClosingStage}.tsx`、`components/tour/TourSkipButton.tsx`（只加 class）、`components/tour/shared/ScrollTimelineProvider.tsx`、`hooks/useEnterAnimationProgress.ts`、`app/globals.css`、`messages/zh-TW.json`、`messages/en.json`
- **測試**
  - 新增單元測試 3 檔；既有 2 檔各加 1 個 it；共 17 個新 it
  - 更新 1 個快照（兩跳規則段落的文字）
  - E2E 修改 1 個 helper、2 個檔各加 1 個 test（列表 ＋6）；既有的 375px 英文 test 加上進度條檢查
- **文件**：`nextjs-pickball/CLAUDE.md` 一處
- **不動**：後端、核心套件、資料庫、部署設定、`package.json`
- **相依**：排在 `add-error-pages-and-landmarks` 之後；使用 `fix-contrast-and-dark-mode-leak` 的 `tests/helpers/compile-globals.ts` 與白色焦點框。
- **已知限制**：橫放版面的高度是估算，實際量測在合併前的 E2E；iPhone 真機未驗證。
