# Design: fix-mobile-blocked-controls

以下路徑除另註明外皆在 `nextjs-pickball/` 下；行號為 2026-12-23 `change/add-daily-quiz-challenge` 分支的位置。

## Context

提案階段逐項查證的現況：

| # | 項目 | 現況 |
|---|---|---|
| 1 | 對話框 | `components/ui/dialog.tsx:44`（遮罩）、`:68`（內容）與 `alert-dialog.tsx:39`、`:61` 皆為 `fixed … z-50`；內容以 `top-[50%]`、`translate-y-[-50%]` 置中，沒有高度上限與捲動 |
| 2 | 已自訂高度者 | `RollCallDialog.tsx`、`LiveShareSection.tsx` 的 `DialogContent` 為 `className="flex max-h-[90dvh] flex-col"`，內層自行捲動。以 repo 的 `tailwind-merge` 3.6.0 實測：與新的預設 class 合併後留下 `flex`、`max-h-[90dvh]`，`grid` 與預設高度上限被取代，`overflow-y-auto` 保留 |
| 3 | 下拉選單 | `select.tsx:65` 為 `z-50`；Radix 的 popper 外層複製內容的計算後 `z-index`（`@radix-ui/react-popper` 1.3.0），所以只改內容的 class 即可。對話框內的下拉能顯示在上層，是因為 portal 較晚掛到 `body` |
| 4 | 其他層級 | 導覽列 `SiteNavbar.tsx:51` 為 110、`TocBar.tsx:32` 為 100、換發提示 `Scoreboard.tsx:308` 為 120；專注模式的退出鈕（`Scoreboard.tsx:219`）與浮動操作列（`ActionBar.tsx:48`）為 40；錄影懸浮框與本機備援提示為 30。沒有任何元素高於 120 |
| 5 | 焦點 | `@radix-ui/react-dialog` 1.1.16 的 modal 在關閉時先執行呼叫端的 `onCloseAutoFocus`，未被取消才 `preventDefault()` 並聚焦 Trigger。新增、編輯、刪除與重置都以 state 開啟、沒有 Trigger，ref 為 `null`，焦點就留在 `body` |
| 6 | 還原時機 | `@radix-ui/react-focus-scope` 1.1.9 在內容卸載後以 `setTimeout(0)` 觸發還原，回呼取最後一次 render 的版本。列表元件整個卸載時（刪掉最後一位）仍會執行 |
| 7 | 刪除後的名單 | 本機與雲端 store 都立即從名單移除（`useRemoteRosterStore.removePlayer` 先更新畫面再送出），所以還原焦點時可以用 `isConnected` 判斷該列是否還在 |
| 8 | 轉向提示 | `OrientationHint` 高約 53px，關閉鈕 36px 靠右；專注模式的外層沒有頂部留白，退出鈕固定在 `top-2 right-2`、36px，佔用右側 44px，兩者因此重疊 |
| 9 | 錄影懸浮框 | 直向預設在 `top-16`，夾在頂端與上方贏球鈕之間。`tests/e2e/recording/scoreboard-recording.spec.ts` 的「窄螢幕開啟錄影後比分開關與畫質同列且不遮住贏球鈕」在專注模式 360×660、360×740 驗收，註解寫明「關掉（提示列）會使贏球鈕上移而相交」 |
| 10 | 既有測試 | 沒有單元測試斷言對話框的 class；兩個錄影 E2E 斷言懸浮框的 `z-index` 小於 50，改完仍成立。「下拉選單展開時不被 navbar 遮擋」「計分方式下拉展開時不被 navbar 遮擋」守住下拉位置 |
| 11 | hook 清單 | `hooks/hooksInventory.test.ts` 比對 `hooks/` 與主 spec，新增 hook 會在封存前一直是紅燈。因此還原焦點做成 `lib/` 的純函式 |
| 12 | 專注模式與全螢幕 | 支援全螢幕時，進入專注模式會附帶 `requestFullscreen()`。2026-12-23 以 repo 的 Playwright 1.66.1 在 375×667 空白頁實測：無頭 Firefox 進入全螢幕後視窗變成 1366×768（橫向），此時 `useOrientation` 回傳 `landscape`，提示橫幅不渲染；先讓 `document.fullscreenEnabled` 回傳 `false` 則不進全螢幕，375×667、320×568 都維持直向。`useFullscreen` 的 `isSupported` 即取自該值 |

## Goals / Non-Goals

**Goals**

- 手機橫放與直向小螢幕上，對話框的每個操作都點得到、標題看得到
- 關閉對話框後鍵盤與讀螢幕使用者留在原來的位置
- 層級規則只有一處定義，並由測試守住

**Non-Goals**

- 小於 390 寬的計分板版面、表單欄位或流程、導覽列、其他小於 44px 的按鈕
- 比賽結束對話框、錄影的捨棄確認與離開確認關閉後的焦點：開啟者分別是會被停用的贏球鈕、會消失的按鈕與站內連結，去處要另外設計
- 手機螢幕鍵盤開啟時的版面：`dvh` 在 iPhone 不隨鍵盤縮小，維持瀏覽器原本的捲動行為

## Decisions

### D1：高度上限放在共用元件

`DialogContent` 與 `AlertDialogContent` 的基底 class，在 `grid` 之後加入：

```
max-h-[calc(100dvh-2rem)] overflow-y-auto
```

- 上下至少各留 1rem，與既有的左右留白（`max-w-[calc(100%-2rem)]`）一致。
- 整個內容一起捲動，關閉鈕與標題會隨內容捲走；此時表單底部的「取消」可用。667×375 只有 343px 可用，固定標題會再佔掉約 60px。
- `RollCallDialog`、`LiveShareSection` 不改。外層多了 `overflow-y-auto`，但內層會先縮小，外層不會出現捲動。

**Alternatives**

- 只在新增與編輯兩處加 class：編輯與新增之外的確認框、比賽結束對話框仍有同樣風險，每個新對話框都要記得加。不選。
- 新增與編輯改成「固定標題、內文捲動」：要拆表單結構才能固定送出列，超出「不改表單」的範圍。不選。

### D2：對話框、遮罩、下拉選單一律 `z-[130]`

`dialog.tsx`、`alert-dialog.tsx` 的遮罩與內容，以及 `select.tsx` 的內容，把 `z-50` 改為 `z-[130]`。五處同值，保留目前「後掛載者在上」的關係（對話框內的下拉、分享看板內的停止確認）。

**Alternatives**

- 下拉選單設得更高（例如 140）：同層已經正確，多一個數字沒有好處。不選。
- 降低導覽列層級：導覽列、目錄列、換發提示的相對關係都要重驗，且「不改導覽列」。不選。
- 抽成 CSS 變數：只有三個檔案，且 shadcn 元件以 class 覆寫為慣例。不選。

`ScoreboardSetup.tsx` 的註解與 `scoreboard`「賽前設定與階段鎖定」說明下拉為何要用 `popper`，理由是避免面板壓進導覽列。層級提高後，壓進去的症狀會從「被遮住」變成「蓋住導覽列」，但「面板上緣不小於導覽列下緣」的要求不變，所以不改。

### D3：關閉鈕以偽元素擴大點擊範圍

`dialog.tsx` 右上角關閉鈕的 class 加入：

```
after:absolute after:-inset-3.5
```

按鈕已是 `absolute`，偽元素向四邊各外擴 14px，合計 44×44px，外緣距對話框邊緣 2px，不會造成捲動。Tailwind 4 的 `after:` 會自動帶 `content`（已查 `tailwindcss` 4.3.0 原始碼）。

**Alternatives**：`p-3.5 -m-3.5`：焦點外框會跟著變成 44px，離邊緣只剩 2px，外框 4px 會被捲動容器裁掉。不選。

### D4：關閉後還原焦點

新增 `lib/dialogFocus.ts`：

```ts
/**
 * 對話框沒有 Trigger 時，關閉後把焦點還給開啟它的按鈕；按鈕已不在畫面上時改用 fallback。
 * 開啟者由點擊事件記下，不讀 document.activeElement：部分瀏覽器以指標點擊時不讓按鈕取得焦點。
 * 不捲動頁面：刪除名單下方的參賽者後，焦點移到標題不該讓畫面跳回頂端。
 */
export function returnFocusOnClose(
	event: Event,
	opener: HTMLElement | null,
	fallback: HTMLElement | null,
): void {
	event.preventDefault();
	const target = opener?.isConnected ? opener : fallback;
	target?.focus({ preventScroll: true });
}
```

`app/[locale]/matchmaker/players/page.tsx`：

```tsx
const titleRef = useRef<HTMLHeadingElement>(null);
// 開啟對話框的按鈕，關閉後把焦點還給它；每次開啟都會覆寫，不需要清除
const addOpenerRef = useRef<HTMLElement | null>(null);
const editOpenerRef = useRef<HTMLElement | null>(null);

function openAddDialog(opener: HTMLElement) {
	addOpenerRef.current = opener;
	setIsAddOpen(true);
}

function openEditDialog(player: Player, opener: HTMLElement) {
	editOpenerRef.current = opener;
	setEditingPlayer(player);
}
```

- `<h1 ref={titleRef} tabIndex={-1} className="text-2xl font-bold">`；焦點外框沿用全站預設（同測驗頁的標題）
- 頁首按鈕：`onClick={(event) => openAddDialog(event.currentTarget)}`
- `<EmptyRoster onAddPlayer={openAddDialog} />`、`<PlayerList … onEdit={openEditDialog} fallbackFocusRef={titleRef} />`
- 兩個 `DialogContent` 各加 `onCloseAutoFocus={(event) => returnFocusOnClose(event, addOpenerRef.current, titleRef.current)}`（編輯用 `editOpenerRef`）

元件簽章：

| 檔案 | 改動 |
|---|---|
| `EmptyRoster.tsx` | `onAddPlayer: (opener: HTMLElement) => void`；按鈕 `onClick={(event) => onAddPlayer(event.currentTarget)}` |
| `PlayerCard.tsx` | `onEdit`、`onDeleteRequest` 改為 `(opener: HTMLElement) => void`；兩顆按鈕傳 `event.currentTarget` |
| `PlayerList.tsx` | `onEdit: (player: Player, opener: HTMLElement) => void`；新增選填的 `fallbackFocusRef?: RefObject<HTMLElement \| null>`；以 `deleteOpenerRef` 記下刪除鈕；`AlertDialogContent` 加 `onCloseAutoFocus={(event) => returnFocusOnClose(event, deleteOpenerRef.current, fallbackFocusRef?.current ?? null)}` |

`fallbackFocusRef` 為選填，既有的 `PlayerList` 測試不必修改；頁面有沒有接上由 `page.focus.test.tsx` 守住。以上改法已用 repo 的 ESLint（含 `react-hooks` 7.1.1）檢查頁面與 `PlayerList`，0 errors。

**Alternatives**

- 在共用 `DialogContent` 記住開啟當下的 `document.activeElement`：不必改呼叫端，但 Safari 點按鈕不會讓它取得焦點，會還原到 `body`。不選。
- 新增與編輯改用 `DialogTrigger`：新增有兩個入口、編輯每列一個，一個對話框只能記一個 Trigger。不選。
- 刪除後移到下一列的「刪除」：連按 Enter 容易誤刪下一位，名單刪光時還是要有替代。不選。
- 寫成 hook：見 Context 11；而且呼叫端仍要自己記開啟者，沒有比較簡單。不選。

### D5：重置改用 `AlertDialogTrigger`

`ActionBar.tsx` 只有一顆重置按鈕，直接用 Trigger，由 Radix 還原焦點。移除 `confirmOpen` state 與 `useState` 匯入，重置按鈕移進 `<AlertDialog>`：

```tsx
<AlertDialog>
	<AlertDialogTrigger asChild>
		<Button variant="outline" aria-label={t("actions.resetLabel")}>
			<RotateCcw className="mr-2 size-4" />
			{t("actions.reset")}
		</Button>
	</AlertDialogTrigger>
	<AlertDialogContent>{/* 內容不變 */}</AlertDialogContent>
</AlertDialog>
```

整段放在 Undo 與錄影按鈕之間；`AlertDialog` 不輸出 DOM，三顆按鈕的順序與間距不變。重置按鈕會多出 `aria-haspopup="dialog"` 與 `aria-expanded`，名稱不變。

**Alternatives**：沿用 state 加 `returnFocusOnClose`：多一個 ref，沒有好處。不選。

### D6：轉向提示讓出退出鈕的位置，不隱藏

`OrientationHint` 新增選填的 `focusMode?: boolean`（預設 `false`），橫幅的 class 改為：

```tsx
className={cn(
	"flex items-center justify-between gap-2 border-b border-lime-500/20 bg-lime-500/10 px-4 py-2 text-sm",
	// 專注模式右上角有浮動退出鈕（right-2、36px），讓出位置才點得到關閉鈕
	focusMode && "pr-14",
)}
```

`Scoreboard.tsx` 改為 `<OrientationHint visible={!isLandscape} focusMode={focusMode} />`。關閉鈕右緣距視窗 56px，與退出鈕相隔 12px。以字級估算，320 寬時中文仍為一行；英文在 375 寬以下原本就折成兩行，390 寬最多多折一行（約高 4px），贏球鈕只會往下移，不會碰到懸浮框。

**與研究 scope 不同的原因**：研究選的是專注模式不顯示提示。依版面 class 估算，360×660 專注模式少掉 53px 的橫幅後，上方贏球鈕約由 y 255 上移到 222，錄影懸浮框從 y 64 開始、高約 150～170px，會與它相交（估算值；與 Context 9 的註解一致）。這違反 `scoreboard-recording` 的現行 Scenario，也會讓該檔與英文版共兩個 E2E 失敗。讓出位置只動水平方向，不影響懸浮框。

**E2E 以不支援全螢幕的情境驗收**：重疊只發生在專注模式仍為直向時，iPhone Safari 不支援全螢幕，正是這種情況。測試在進頁前覆寫 `document.fullscreenEnabled`，五個瀏覽器都走只切版面的路徑，也不會因 Context 12 的視窗變化而量不到橫幅。全螢幕的進出仍由既有測試「專注模式：進入後隱藏 navbar 與設定列、退出後恢復」涵蓋。

**Alternatives**

- 隱藏提示，並重新設計懸浮框的窄螢幕預設位置：懸浮框右上角的收合與關閉鈕會碰到退出鈕，超出本 change。不選；若仍希望隱藏，見 Open Questions 1。
- 隱藏提示但保留等高空白：沒有內容的空白更難理解。不選。

### D7：註解與文件

註解中的對話框層級 `z-50` 一律改為 `z-[130]`，只改數字：

| 檔案 | 位置 |
|---|---|
| `components/scoreboard/ActionBar.tsx` | 根元素上方的註解 |
| `components/scoreboard/Scoreboard.tsx` | 退出鈕上方的註解 |
| `components/scoreboard/recording/RecordingPanel.tsx` | `DEFAULT_PLACEMENT` 上方的註解 |
| `components/sync/LocalFallbackBanner.tsx` | 檔頭註解 |
| `components/sync/LocalFallbackBanner.test.tsx` | 層級斷言上方的註解 |
| `tests/e2e/recording/scoreboard-recording.spec.ts`、`i18n-scoreboard-recording.spec.ts` | `z-index` 斷言上方的註解 |

`CLAUDE.md` 改兩處：

1. 「shadcn/ui」一節的 `components/ui/` 條目後新增一點：
   「`dialog`、`alert-dialog`、`select` 改過基底 class：層級 `z-[130]`（高於導覽列 110 與換發提示 120）、高度上限加框內捲動、關閉鈕點擊範圍 44px；重跑 `shadcn add` 會覆寫，由 `components/ui/dialog.layout.test.tsx` 守住。對話框以 state 開啟而沒有 Trigger 時，關閉後的焦點用 `lib/dialogFocus.ts` 的 `returnFocusOnClose` 還原」
2. 「目錄約定」`lib/` 條目的 `navActive.ts`（navbar 連結 active 判定）之後加上「、`dialogFocus.ts`（對話框關閉後還原焦點）」

## 授權修改的既有測試

- `components/sync/LocalFallbackBanner.test.tsx`、`tests/e2e/recording/{scoreboard-recording,i18n-scoreboard-recording}.spec.ts`：只改 D7 所列註解，斷言不動
- `tests/e2e/specs/scoreboard.spec.ts`、`tests/e2e/i18n/dialog-close.spec.ts`：只在既有 describe 內最後新增一個 test，既有 test 不動
- `tests/e2e/i18n/matchmaker-play.spec.ts`：只改 `findOverflowingControls` 的量測方式。D3 的偽元素讓關閉鈕的 `scrollWidth` 變成 30（16＋右側外擴 14），被誤判為文字溢出；量測時先移除關閉鈕的偽元素，其他按鈕的判定不變，斷言不動

其他既有測試都必須不改即綠；轉紅時停下回報。

## 新增翻譯用語

無。本 change 不改任何文案。

## Risks / Trade-offs

- [層級寫在多份規格與註解，漏改會不一致] → 主規則集中在 `site-navbar`，三份 MODIFIED 改用引用或同一數字；tasks 6.4 以 `git grep` 確認沒有殘留；單元測試直接讀導覽列與換發提示的層級來比較。
- [提高下拉選單層級影響計分板設定列] → 展開位置由 `position="popper"` 決定，與層級無關；兩個既有 E2E 守住。
- [比賽結束對話框與錄影懸浮框同時出現] → 懸浮框仍為 30、對話框由 50 升到 130，先後不變；既有錄影 E2E 有比賽結束後在對話框停止錄影的流程。
- [共用元件的改動影響全站對話框] → 內容放得下時外觀不變；合併前 gate 跑全部瀏覽器，preview 另以矮視窗目視各對話框。
- [螢幕鍵盤開啟時對話框仍可能被遮住一部分] → 框內可捲動，比現況好；沒有在真機驗證，回報時註明。
- [以滑鼠刪除後標題可能出現焦點外框] → 瀏覽器的 `:focus-visible` 判定所致，與測驗頁既有作法一致，接受。
- [三份 MODIFIED 各有一個「Requirement 過長」WARNING] → 主 spec 原文就超過 500 字元，照規定要完整複製；本 change 只改層級敘述，封存後 WARNING 總數不增加。

## Migration Plan

純前端改動，隨一般部署上線；回復時 revert 合併 commit 即可，沒有資料要處理。

## Open Questions

1. 專注模式要不要乾脆不顯示「建議橫向使用」？這樣畫面更乾淨，但要先重新設計錄影懸浮框在窄螢幕的預設位置。本 change 採不隱藏，不影響實作；待使用者決定是否另開 change。

## 審查處置

### 第 1 輪（2026-12-23；SUGGESTION 1，採納）

- **矮視窗送出空白表單時錯誤訊息在捲動範圍外**：成立，由本 change 的框內捲動引出，也與「對話框每個操作都能用」的目標相符。驗證失敗後把焦點移到錯誤訊息（`tabIndex={-1}`），瀏覽器會一併捲入畫面，鍵盤與報讀器使用者也直接到達錯誤。沒有採用只捲動不移焦點：焦點留在畫面外的送出鈕，下一次 Tab 會再捲走。
