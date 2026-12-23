# Delta：player-roster

## ADDED Requirements

### Requirement: 參賽者對話框在矮視窗可完整操作

新增、編輯與刪除參賽者的對話框 MUST 完整位於視窗內：高度上限為視窗可視高度減 2rem，內容超過時在框內捲動，使送出、取消與關閉都捲得到、點得到。此上限與捲動 SHALL 由共用的 `DialogContent` 與 `AlertDialogContent` 提供；已自訂高度上限的對話框（貼上接龍、分享看板）MUST 維持自己的上限與固定標題。

右上角關閉鈕的可點擊範圍 MUST 至少 44×44px，圖示的大小與位置 SHALL NOT 改變。送出後驗證失敗時，焦點 MUST 移到表單最上方的錯誤訊息，使它捲入可視範圍；表單欄位、驗證規則與送出流程不變。

#### Scenario: 高度上限與框內捲動

- **WHEN** 渲染開啟中的 `DialogContent` 與 `AlertDialogContent`
- **THEN** 兩者都帶 `max-h-[calc(100dvh-2rem)]` 與 `overflow-y-auto`
- **驗收**：`nextjs-pickball/components/ui/dialog.layout.test.tsx`，it 名稱「對話框與確認框都有視窗高度上限並可在框內捲動」

#### Scenario: 已自訂高度的對話框不受影響

- **WHEN** 以 `className="flex max-h-[90dvh] flex-col"` 渲染 `DialogContent`
- **THEN** 內容帶 `max-h-[90dvh]` 與 `flex`，不帶 `max-h-[calc(100dvh-2rem)]` 與 `grid`
- **驗收**：`nextjs-pickball/components/ui/dialog.layout.test.tsx`，it 名稱「自訂高度上限的對話框維持自己的設定」

#### Scenario: 關閉鈕的點擊範圍

- **WHEN** 渲染開啟中的 `DialogContent`
- **THEN** 右上角關閉鈕以偽元素向四邊各外擴 14px（`after:absolute after:-inset-3.5`），加上 16px 圖示共 44px；圖示仍為 `size-4`、位置仍為 `top-4 right-4`
- **驗收**：`nextjs-pickball/components/ui/dialog.layout.test.tsx`，it 名稱「對話框關閉鈕的點擊範圍至少 44px」

#### Scenario: 驗證失敗時看得到錯誤訊息

- **WHEN** 新增參賽者表單空白送出兩次
- **THEN** 每次送出後焦點都在 `role="alert"` 的錯誤訊息，`onSubmit` 沒有被呼叫
- **驗收**：`nextjs-pickball/components/matchmaker/PlayerForm.test.tsx`，it 名稱「送出後驗證失敗時焦點移到錯誤訊息，再次送出亦同」

#### Scenario: E2E 手機橫放時新增參賽者

- **GIVEN** viewport 分別為 667×375 與 844×390，名單為空
- **WHEN** 開啟新增參賽者對話框，先空白送出，再填姓名、選性別「女」、選強度後點送出
- **THEN** 對話框的 bounding box 完整位於視窗內；空白送出後錯誤訊息完整在可視範圍內；性別選項點得到；送出後該參賽者出現在名單，焦點在頁首的「新增參賽者」
- **驗收**：`nextjs-pickball/tests/e2e/specs/dialog-small-viewport.spec.ts`，test 名稱「手機橫放時可捲動新增參賽者對話框並送出」（E2E 驗收，合併前 gate）

#### Scenario: E2E 點關閉圖示旁邊也能關閉

- **GIVEN** viewport 375×553，新增參賽者對話框已開啟
- **WHEN** 點關閉圖示中心向左、向下各 16px 的位置（圖示範圍外、點擊範圍內）
- **THEN** 對話框關閉，焦點回到頁首的「新增參賽者」
- **驗收**：`nextjs-pickball/tests/e2e/specs/dialog-small-viewport.spec.ts`，test 名稱「直向小螢幕的對話框疊在導覽列之上且關閉鈕容易點中」（E2E 驗收，合併前 gate）

### Requirement: 參賽者對話框關閉後還原焦點

新增、編輯與刪除參賽者的對話框關閉後（送出、取消、關閉鈕或 Esc），鍵盤焦點 MUST 回到開啟它的按鈕；該按鈕已不在畫面上時（確認刪除該列，或由空名單入口新增成功）MUST 移到名單標題，SHALL NOT 落到 `body`。

開啟者 MUST 取自點擊事件的按鈕，SHALL NOT 依賴開啟當下的 `document.activeElement`：部分瀏覽器以指標點擊時不讓按鈕取得焦點。還原焦點 SHALL NOT 捲動頁面。名單標題以 `tabIndex={-1}` 接收焦點，不進入 Tab 順序。

#### Scenario: 還原規則

- **WHEN** 對話框關閉時，開啟的按鈕仍在文件中；另測按鈕已移除；另測按鈕與替代元素都不存在
- **THEN** 依序為焦點在該按鈕、焦點在替代元素、不丟出錯誤；三者都取消事件的預設行為，且取得焦點時不捲動
- **驗收**：`nextjs-pickball/lib/dialogFocus.test.ts`，it 名稱「開啟的按鈕還在時焦點回到它且不捲動頁面」「開啟的按鈕已移除時焦點移到替代元素」「沒有可還原的元素時只取消預設行為」

#### Scenario: 取消新增

- **GIVEN** 名單有參賽者
- **WHEN** 由頁首開啟新增對話框後按 Esc
- **THEN** 焦點在頁首的「新增參賽者」
- **驗收**：`nextjs-pickball/app/[locale]/matchmaker/players/page.focus.test.tsx`，it 名稱「取消新增參賽者後焦點回到頁首的新增按鈕」

#### Scenario: 由空名單入口新增

- **GIVEN** 名單為空
- **WHEN** 由「新增第一位參賽者」開啟後取消；再次開啟並新增成功
- **THEN** 取消後焦點在該入口；新增成功後該入口消失，焦點在名單標題
- **驗收**：`nextjs-pickball/app/[locale]/matchmaker/players/page.focus.test.tsx`，it 名稱「由空名單入口取消時焦點回到入口，新增成功後移到名單標題」

#### Scenario: 編輯後

- **GIVEN** 名單有兩位參賽者
- **WHEN** 開啟第二位的編輯對話框並儲存
- **THEN** 焦點在第二位那一列的「編輯」
- **驗收**：`nextjs-pickball/app/[locale]/matchmaker/players/page.focus.test.tsx`，it 名稱「編輯參賽者後焦點回到該列的編輯按鈕」

#### Scenario: 刪除後

- **GIVEN** 名單只有一位參賽者
- **WHEN** 開啟刪除確認後取消；再次開啟並確認刪除
- **THEN** 取消後焦點在該列的「刪除」；確認後名單為空，焦點在名單標題
- **驗收**：`nextjs-pickball/app/[locale]/matchmaker/players/page.focus.test.tsx`，it 名稱「取消刪除後焦點回到刪除按鈕，確認刪除後移到名單標題」

#### Scenario: 點擊未讓按鈕取得焦點

- **GIVEN** 開啟對話框的點擊沒有讓按鈕取得焦點（開啟當下焦點在 `body`）
- **WHEN** 關閉對話框
- **THEN** 焦點仍回到該按鈕
- **驗收**：`nextjs-pickball/app/[locale]/matchmaker/players/page.focus.test.tsx`，it 名稱「點擊未讓按鈕取得焦點時仍能還原」

#### Scenario: E2E 刪除名單最後一位

- **GIVEN** viewport 375×667，名單有 12 位參賽者
- **WHEN** 捲到底刪除最後一位並確認
- **THEN** 焦點在名單標題，頁面仍停在下方（`scrollY` 大於 0）
- **驗收**：`nextjs-pickball/tests/e2e/specs/dialog-small-viewport.spec.ts`，test 名稱「刪除名單最後一位後焦點在名單標題且頁面不跳到頂端」（E2E 驗收，合併前 gate）
