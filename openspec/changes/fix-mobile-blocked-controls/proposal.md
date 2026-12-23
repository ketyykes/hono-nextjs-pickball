# Proposal: fix-mobile-blocked-controls

## Why

手機橫放時，「新增參賽者」對話框的送出、取消與關閉都在畫面外、也捲不到，第一次來用對戰分配的主揪會卡在第一步。同一次檢查還量到三個相關問題：直向小螢幕的導覽列蓋住對話框標題、關閉對話框後鍵盤焦點遺失、計分板專注模式的退出鈕蓋住「關閉提示」。

依據是本站實測（`~/pickball-e2e-resume/research/round-3.json` 角度 C，2026-12-23，正式建置產物），不是外部數據：

| 問題 | 量測 |
|---|---|
| 對話框超出畫面 | 667×375 時對話框 y 為 -70～446，送出鈕在 384.5～420.5；844×390 時送出鈕在 392～428。捲動無效，只能按 Enter 送出。Chromium 與 WebKit 相同 |
| 標題被導覽列蓋住 | 導覽列高 56px；標題在 375×667 英文為 35～53、375×553 中文為 16～34 |
| 焦點遺失 | 新增、編輯、刪除參賽者與重置比賽，按 Esc 關閉後焦點在 `body` |
| 退出鈕蓋住關閉鈕 | 375×667 重疊 28×36px，點關閉鈕中心會退出專注模式；320～390 寬的 7 種直向尺寸皆重現 |

提案階段已重讀程式碼，成因都仍存在（design「Context」）；座標引自該次量測，沒有重新開瀏覽器量。

## What Changes

- **對話框與確認框**：高度不超過視窗，內容過高時在框內捲動。貼上接龍、分享看板等自訂高度的對話框不變。
- **層級**：對話框、遮罩與下拉選單由 50 提高到 130，高於導覽列（110）與換發提示（120）。
- **關閉鈕**：點擊範圍由 16×16px 擴大為 44×44px，圖示大小與位置不變。
- **焦點**：新增、編輯、刪除參賽者與重置比賽的對話框關閉後，焦點回到開啟它的按鈕；按鈕已消失時移到名單標題。
- **專注模式**：直向的「建議橫向使用」提示右側讓出退出鈕的位置，兩顆按鈕都點得到。

沒有新增或修改文案、相依或資料格式，沒有 **BREAKING** 變更。

**與研究 scope 的出入**：研究建議專注模式直接不顯示提示。查證後不採用：橫幅消失會讓上方的贏球鈕上移，在 360×660 與錄影懸浮框的預設位置相交，違反 `scoreboard-recording` 的現行規格，也會讓兩個既有 E2E 失敗（design D6）。改為讓出位置，效果是一樣點得到。

不做：小於 390 寬的計分板版面（規格已列為接受的限制）、表單欄位或流程、全站其他小於 44px 的按鈕、導覽列本身、比賽結束對話框與錄影的兩個確認框（捨棄、離開）的焦點還原。

## Capabilities

### New Capabilities

無。

### Modified Capabilities

- `site-navbar`：ADDED「對話框與下拉選單疊在導覽列之上」——跨頁的層級規則只寫在這裡，其他規格引用它。
- `player-roster`：ADDED「參賽者對話框在矮視窗可完整操作」「參賽者對話框關閉後還原焦點」。
- `scoreboard`：MODIFIED「專注模式」（只改對話框層級的敘述）；ADDED「專注模式的轉向提示與退出鈕不重疊」「重置確認關閉後焦點回到重置按鈕」。
- `scoreboard-recording`：MODIFIED「相機預覽懸浮框」——只改對話框層級的敘述，懸浮框低於 50 的規定不變。
- `user-data-sync`：MODIFIED「session 無法確認時的阻擋畫面與本機備援」——只改對話框遮罩的層級數字。

## Impact

以下路徑除另註明外皆在 `nextjs-pickball/` 下。

- **新增**：`lib/dialogFocus.ts`；單元測試 5 檔（`components/ui/dialog.layout.test.tsx`、`lib/dialogFocus.test.ts`、`app/[locale]/matchmaker/players/page.focus.test.tsx`、`components/scoreboard/ActionBar.focus.test.tsx`、`components/scoreboard/Scoreboard.focus-mode.test.tsx`）；E2E 1 檔（`tests/e2e/specs/dialog-small-viewport.spec.ts`）
- **修改**：`components/ui/{dialog,alert-dialog,select}.tsx`、`app/[locale]/matchmaker/players/page.tsx`、`components/matchmaker/{PlayerList,PlayerCard,EmptyRoster,PlayerForm}.tsx`、`components/scoreboard/{ActionBar,Scoreboard,OrientationHint}.tsx`、`CLAUDE.md`
- **只改註解**：`components/scoreboard/recording/RecordingPanel.tsx`、`components/sync/LocalFallbackBanner.tsx`、`components/sync/LocalFallbackBanner.test.tsx`、`tests/e2e/recording/{scoreboard-recording,i18n-scoreboard-recording}.spec.ts`
- **既有測試新增 it**：`components/matchmaker/PlayerForm.test.tsx`
- **調整既有 E2E 的量測**：`tests/e2e/i18n/matchmaker-play.spec.ts`（排除關閉鈕的偽元素）
- **檔尾新增 E2E**：`tests/e2e/specs/scoreboard.spec.ts`、`tests/e2e/i18n/dialog-close.spec.ts`
- **影響範圍**：共用元件的改動會套用到全站所有對話框與下拉選單，包括計分板的比賽結束對話框。
- 不影響：後端、核心套件、資料庫、API、`messages/*.json`

## 與其他 change 的關係

- **合併順序**：排在 `fix-doubles-serve-side` 之後、`fix-contrast-and-dark-mode-leak` 之前。研究列的 `dependsOn: add-roll-call-to-empty-stage` 不成立：貼上接龍對話框已自訂高度並使用 Trigger，本 change 不改它，也不依賴任何排在後面的 change。
- **先合併者**：`fix-doubles-serve-side` 新增 `scoreboard`「發球得分制雙打的發球位置」，並改 `scoreboard`「計分規則 — Traditional Side-Out」與 `scoreboard-recording`「比分字幕檔」、`show-hero-before-hydration` 改 `scoreboard`「視覺回饋 Toast」，`add-share-preview-and-search-metadata` 改 `scoreboard` 的 metadata，都不是本 change 修改的 Requirement。`add-next-step-and-live-share-entry` 為分享看板加上的 `max-h-[90dvh]` 保持不變。
- **後合併者**：`fix-contrast-and-dark-mode-leak` 新增 `scoreboard`「發球方面板的標示與可讀性」「計分板的中文用語」，並改「計分板英文語系呈現」「落地得分制的發球指示與提示」「發球得分制雙打的發球位置」，都與本 change 不同條；它也改 `select.tsx`，但只動觸發鈕的光環，本 change 只動選單的層級。`add-session-recap-image`、`add-player-type-quiz`、`add-round-text-share`、`add-roll-call-to-empty-stage`、`fix-guide-print-styles` 的 delta 都沒有與本 change 同名的 MODIFIED Requirement。程式碼另有兩處同檔、不同段落：
  - `add-session-recap-image` 會搬移 `RecordingPanel.tsx` 的一個函式（本 change 只改該檔一行註解）；它的預覽對話框自訂 `max-h-[90dvh]`，會自動取得新的層級。
  - `add-roll-call-to-empty-stage` 會改 `players/page.tsx` 的套用函式（本 change 改的是對話框開關）。
