# Proposal: fix-contrast-and-dark-mode-leak

## Why

計分板最重要的資訊看不清楚：發球方的分數是萊姆綠字配白底，對比只有 1.53:1，大字的最低要求是 3:1。系統開深色模式的人還會在白底頁面上看到測驗跑出黑塊，這也會出現在他們分享的截圖裡。兩者和其他幾處可讀性問題都集中在少數檔案，一次修完。

依據是本站實測（`~/pickball-e2e-resume/research/round-3.json` 角度 C，2026-12-23，正式建置產物），不是外部數據。撰寫提案時已重讀程式碼，並以 Tailwind 4.3.0 與相同色值重算對比，成因都仍存在：

| 問題 | 現況 | 修改後（計算值） |
|---|---|---|
| 發球方分數對白底 | lime-400，1.54:1（實測 1.53） | 深色字對淺萊姆底 19.5:1 |
| 計分板「11 分制」 | 淺灰字再乘 70% 透明，實測 2.73:1 | 4.61:1 |
| 鍵盤焦點框對白底 | 50% 透明的 slate-400，實測 1.56:1 | slate-600，7.56:1 |
| 指南橘色小字（10～12px） | orange-500，2.89:1 | orange-700，5.23:1；橘色淺底上 4.93:1 |
| 系統深色模式 | `dark:` 樣式跟隨系統設定單獨生效，頁面仍是白底 | 不再生效 |
| 首屏向下箭頭 | 元件與動畫各位移一次 -50%，偏左 14px；矮視窗疊在按鈕上 | 置中、不重疊 |

## What Changes

- **計分板發球方**：分數一律深色字；發球方面板改以淺萊姆底色加 4px 深萊姆外框標示，外框不佔版面。「11 分制」拿掉 70% 透明。
- **計分板中文**：按鈕「Undo」改「撤銷」，「Server #2」改「發球員 #2」。英文版不變。
- **系統深色模式**：全站固定為淺色外觀，`dark:` 樣式不再跟隨系統；測驗與健康檢查頁自己寫的 `dark:` 樣式一併刪除。
- **鍵盤焦點框**：改為不透明的 slate-600；首屏、結語、互動體驗等深色底改用白色；參賽者卡片的底色由使用者自選，按鈕與焦點框之間加白色間隔；連結由 1px 改為 2px 實線。
- **指南小字**：橘色段落標籤、「常見迷思」與提醒卡標籤改用較深的橘色；色邊與圖示不變。
- **首屏**：向下箭頭置中且不與按鈕重疊；寬度小於 375px 時隱藏會壓到標題的浮球。
- **標題**：`h1`～`h3` 平衡斷行，減少最後一行只剩一個字的情況。

沒有 **BREAKING** 變更，沒有新增相依或翻譯 key，不改 localStorage、API 或計分行為。

不做：深色主題或切換鈕；品牌主色與版面；放大字級 200% 的導覽列；全站按鈕高度；首屏白色半透明小字的對比。

## Capabilities

### New Capabilities

- `site-appearance`：全站只有淺色外觀、鍵盤焦點框的對比、標題平衡斷行。這三條跨所有頁面，不屬於任何一頁的規格；研究原建議寫進 `quiz`，但外漏的樣式同時影響計分板、對戰分配與測驗，寫一處即可，所以 `quiz` 不需 delta。

### Modified Capabilities

- `scoreboard`：ADDED「發球方面板的標示與可讀性」「計分板的中文用語」；MODIFIED「計分板英文語系呈現」「落地得分制的發球指示與提示」「發球得分制雙打的發球位置」（只改寫死的「Server #N」與「以分數顏色表達發球權」的敘述）與「Undo 機制」（只把兩處「按下「Undo」」改為「按下撤銷按鈕」；其餘的 Undo 是機制名稱，不改）
- `pickleball-guide-page`：ADDED「首屏向下箭頭置中且不與按鈕重疊」「指南小字標籤的對比」；MODIFIED「Hero 浮球與主內容避開 fixed nav 合計高度」（極窄視窗不顯示浮球；本文同時精簡，要求不變）
- `tour-experience`：MODIFIED「首屏裝飾不攔截點擊」（箭頭平時不再與按鈕重疊）。Scenario「向下箭頭與 CTA 重疊時 CTA 仍可點擊」的 GIVEN 改寫為重疊只在例外情況發生，名稱與驗收測試不變

## Impact

以下路徑皆在 `nextjs-pickball/` 下。

- **產品程式碼**（26 檔）：`components/ui/dialog.tsx`、`components/quiz/{QuestionCard,DailyResultSummary}.tsx`、`components/matchmaker/MatchmakerTabs.tsx`、`components/guide/shared/ComparisonTable.tsx`、`app/globals.css`、`app/[locale]/health/page.tsx`、`messages/zh-TW.json`、`components/ui/{button,input,textarea,select}.tsx`、`components/layout/{SiteNavbar.tsx,navItemStyles.ts}`、`components/guide/{Hero,TocBar,Conclusion}.tsx`、`components/guide/shared/{Section,MythRow,TipCard}.tsx`、`components/tour/{TourShell,TourSkipButton}.tsx`、`components/quiz/{QuestionCard,WrongAnswerReview}.tsx`、`components/matchmaker/{PlayerCard,RollCallDialog}.tsx`、`components/scoreboard/TeamPanel.tsx`；另有 2 檔 `components/scoreboard/ServeIndicator.tsx`、`components/tour/stages/ClosingStage.tsx` 只改註解
- **測試**：新增單元測試 8 檔、helper 2 檔、E2E 1 檔；修改既有測試 6 檔（逐項列在 design「授權修改的既有測試」）
- **文件**：`CLAUDE.md` 加一條外觀規則
- **影響範圍**：焦點框、標題斷行與 `dark:` 的改動套用到全站所有頁面
- 不影響：後端、核心套件、資料庫、英文文案

## 與其他 change 的關係

- **合併順序**：排在 `fix-doubles-serve-side`、`fix-mobile-blocked-controls` 之後，`add-session-recap-image` 之前。不依賴任何排在後面的 change。
- **`fix-doubles-serve-side`（先合併）**：它新增的「發球得分制雙打的發球位置」情境寫死「Server #1 · 右場」，本 change 必須以 MODIFIED 改成「發球員 #N」。delta 以它目前的草稿為現文，開工前要對照主 spec 再同步一次（tasks 1.2）。它也改 `ServeIndicator.tsx` 與 `TeamPanel.tsx` 的發球位置計算，和本 change 的改動在不同行。
- **`fix-mobile-blocked-controls`（先合併）**：它改 `scoreboard`「專注模式」與 `select.tsx`、`ActionBar.tsx` 的層級和焦點還原，沒有同名的 MODIFIED；`select.tsx` 本 change 只改觸發鈕的光環顏色。它也改 `PlayerCard.tsx` 的按鈕事件，本 change 只在同一批按鈕加 class。
- **`add-daily-quiz-challenge`（先合併）**：E2E 用 `/quiz/daily` 固定題目來比較兩種模式。
- **後合併者的 delta**：`add-session-recap-image`、`add-player-type-quiz`、`add-round-text-share`、`add-roll-call-to-empty-stage`、`fix-guide-print-styles` 都沒有與本 change 同名的 MODIFIED。`add-roll-call-to-empty-stage` 也改 `RollCallDialog.tsx`（觸發按鈕與套用流程），並讓對戰頁共用這個對話框；本 change 只改捲動容器的內外距，兩頁都適用。`fix-guide-print-styles` 會在 `Hero`、`Section`、`TipCard`、`MythRow`、`Conclusion`、`TocBar` 加 `data-print` 屬性並在 `globals.css` 加列印規則，與本 change 同檔不同段落；首屏多出的 80px 底部內距在列印時由它決定是否取消。
