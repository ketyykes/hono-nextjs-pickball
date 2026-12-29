## ADDED Requirements

### Requirement: 目錄列跟著目前的段落捲動

目前段落 SHALL 為開頭已越過視窗高度 40% 處的最後一段，MUST 與段落的長度無關；都還沒越過時（首屏）SHALL NOT 標示任何一段，目錄列 SHALL 回到開頭。目前段落改變時，目錄列 SHALL 把該段落的連結捲到目錄列中間（受頭尾限制時盡量靠近），SHALL NOT 捲動頁面。使用者要求減少動態時 SHALL 直接到位，不做平滑捲動。目前段落的連結 SHALL 帶有 `aria-current="location"`，其餘連結 SHALL NOT 帶有。

#### Scenario: 判定的位置

- **WHEN** 段落不依順序越過判定線，再依序退回
- **THEN** 目前段落為已越過的段落中順序最後的一段；全部退回後為 `null`
- **驗收**：`nextjs-pickball/hooks/useScrollSpy.test.ts`，it 名稱「回傳開頭已越過判定線的最後一段，都還沒越過時為 null」

#### Scenario: 目前段落改變

- **WHEN** 目前段落由無變為在目錄列右側畫面外的一段，再以相同段落重新渲染
- **THEN** 目錄列平滑捲動一次，使該連結置中；重新渲染不再捲動
- **驗收**：`nextjs-pickball/components/guide/TocBar.test.tsx`，it 名稱「目前段落改變時，把它的連結捲到目錄列中間」

#### Scenario: 回到首屏

- **WHEN** 目前段落由有變為無
- **THEN** 目錄列捲回開頭
- **驗收**：`nextjs-pickball/components/guide/TocBar.test.tsx`，it 名稱「回到首屏時捲回開頭」

#### Scenario: 減少動態

- **WHEN** 使用者要求減少動態，目前段落改變
- **THEN** 以 `instant` 捲動到相同位置
- **驗收**：`nextjs-pickball/components/guide/TocBar.test.tsx`，it 名稱「使用者要求減少動態時直接到位」

#### Scenario: 讀屏得知目前段落

- **WHEN** 目前段落為廚房
- **THEN** 只有廚房的連結帶有 `aria-current="location"`
- **驗收**：`nextjs-pickball/components/guide/TocBar.test.tsx`，it 名稱「TOC link 在對應 section 進入視窗時高亮」

#### Scenario: 讀過每一段

- **WHEN** 以 375 與 1280 寬開啟首頁，由第一段讀到最後一段再往回讀，然後跳到頁尾、再跳回頂端
- **THEN** 每一段都被標示為目前段落，連結完整落在畫面內，頁面的捲動位置不變；頁尾標示最後一段，頂端不標示且目錄列回到開頭
- **驗收**：`nextjs-pickball/tests/e2e/specs/guide-skills.spec.ts`，test 名稱「<寬度> 寬時讀到每一段，目錄列都標出該段並把連結帶到畫面內」（E2E 驗收，合併前 gate）

## MODIFIED Requirements

### Requirement: 互動行為由三支 hooks 提供且各有 smoke test

系統 SHALL 提供三支 scroll / observer React hooks：`useScrollShadow`、`useScrollSpy`、`useScrolledPast`，分別位於 `nextjs-pickball/hooks/`。每支 hook SHALL 有對應 `*.test.ts` 檔，包含至少一個 happy-path scenario。`useScrolledPast` SHALL 接受 `threshold: number | (() => number)`：為 `number` 時以該值為固定門檻，為 function 時於每次 scroll 事件呼叫以取得當前門檻（供動態讀取 `window.innerHeight - navHeight` 等情境）。

本 capability 只擁有上述三支；`nextjs-pickball/hooks/` 下其餘 hook 歸屬其他 capability（`useQuiz` → quiz；`useRosterStore`、`useRemoteRosterStore` → player-roster；`useRoundStore`、`useRemoteRoundStore`、`useRoundTimer` → round-lifecycle；`useRemoteHistory` → match-history；`useScoreboardStore`、`useRemoteScoreboardStore`、`useRemoteMatchSlotStore`、`useFullscreen`、`useOrientation`、`useFocusMode` → scoreboard；`useEnterAnimationProgress`、`useReducedMotion` → tour-experience；`useSession` → auth；`useRecordingSession`、`useLeaveConfirm`、`useDraggablePosition` → scoreboard-recording）。

此歸屬清單為 `nextjs-pickball/hooks/` 跨 capability 分工的**單一來源**。其他 capability 於該目錄新增 hook 時，其 change SHALL 一併更新此清單 —— 否則本 capability 的規格會單邊失真。此規則已失效兩次：`4c5b724` 新增 `useFocusMode` 時只更新了 `scoreboard` 規格；change `add-player-roster`（實作 commit `d00fea6`、歸檔 commit `0974918`）新增 `useRosterStore` 時只更新了 `player-roster` 規格，且該 change 的 proposal 還明文宣告「對 `pickleball-guide-page` 無影響」—— 新增 hook 前 SHALL 直接核對本清單，SHALL NOT 以「本 capability 與 pickleball-guide-page 無關」推論無影響。

此清單與 `nextjs-pickball/hooks/` 的實際檔案 SHALL 由自動化守衛測試雙向驗證：目錄下每支 hook 都要出現在清單段落內，且清單段落提及的每個 hook 名稱都要有對應檔案。比對範圍 SHALL 限定為本 Requirement 起始至「此歸屬清單為」之前的兩段（本 capability 自己的三支，加其餘 capability 的歸屬），SHALL NOT 涵蓋其後的先例敘述 —— 先例句本身就會提到 hook 名稱，納入比對會讓「清單漏列、但先例句提過」的 hook 靜默通過（開發時實測確認過此漏洞）。散文規則已證實擋不住漏更新（上述兩次先例），守衛測試把它變成會轉紅的失敗。

#### Scenario: useScrollShadow 在 scrollY 超過 threshold 時回傳 true
- **GIVEN** 測試環境呼叫 `useScrollShadow(100)`
- **WHEN** `window.scrollY` 設為 150 並 dispatch `scroll` 事件
- **THEN** hook 回傳值為 `true`
- **驗收**：`nextjs-pickball/hooks/useScrollShadow.test.ts`，it 名稱「應在 scrollY 超過 threshold 時回傳 true」

#### Scenario: useScrollSpy 回傳目前可視 section 的 id
- **GIVEN** 測試 mock 了 IntersectionObserver 並呼叫 `useScrollSpy(['court', 'serve'])`
- **WHEN** 模擬 `serve` section 的開頭越過判定線（callback 觸發 entry.isIntersecting=true）
- **THEN** hook 回傳值為 `'serve'`
- **驗收**：`nextjs-pickball/hooks/useScrollSpy.test.ts`，it 名稱「應回傳目前可視 section 的 id」

#### Scenario: useScrolledPast 在 scrollY 超過固定 threshold 時回傳 true
- **GIVEN** 測試環境呼叫 `useScrolledPast(500)`
- **WHEN** `window.scrollY` 設為 600 並 dispatch `scroll` 事件
- **THEN** hook 回傳值為 `true`
- **驗收**：`nextjs-pickball/hooks/useScrolledPast.test.ts`，it 名稱「應在 scrollY 超過固定 threshold 時回傳 true」

#### Scenario: useScrolledPast 以 function threshold 動態判定
- **GIVEN** 測試環境呼叫 `useScrolledPast(() => window.innerHeight - 56)`，並將 `window.innerHeight` 設為 800（門檻 = 744）
- **WHEN** `window.scrollY` 設為 800 並 dispatch `scroll` 事件
- **THEN** hook 回傳值為 `true`
- **驗收**：`nextjs-pickball/hooks/useScrolledPast.test.ts`，it 名稱「應以 function threshold 動態判定是否已捲過門檻」

#### Scenario: hooks 目錄的每支 hook 都在歸屬清單內
- **GIVEN** `nextjs-pickball/hooks/` 下所有非測試檔的 hook
- **WHEN** 於清單段落（Requirement 起始至「此歸屬清單為」之前）內搜尋每支 hook 的名稱
- **THEN** 無任何一支缺漏（改單邊即靜默失效的跨檔耦合，需有測試守住）
- **驗收**：`nextjs-pickball/hooks/hooksInventory.test.ts`，it 名稱「hooks 目錄下每支 hook 都能在規格的歸屬清單中找到」

#### Scenario: 歸屬清單提及的 hook 都有對應檔案
- **GIVEN** 清單段落內提及的所有以 `use` 開頭的 hook 名稱
- **WHEN** 逐一檢查 `nextjs-pickball/hooks/` 是否存在同名 `.ts` 或 `.tsx` 檔
- **THEN** 無任何一個名稱指向不存在的檔案（hook 被移除或改名時清單須同步）
- **驗收**：`nextjs-pickball/hooks/hooksInventory.test.ts`，it 名稱「歸屬清單提及的每個 hook 名稱都有對應檔案」

### Requirement: 沿用 hooks 控制 sticky shadow / 主動 TOC link / scroll fade-in

`HomePage`、`TocBar` 與 section 元件 SHALL 透過 `useScrollShadow`、`useScrollSpy`、`useScrolledPast` 三支 hooks 提供等同於原型的互動體驗。TocBar SHALL 以 `useScrolledPast(() => window.innerHeight - navHeight)` 判定是否已捲離 Hero，並以此切換兩種視覺狀態：Hero 範圍內為透明底 + 極輕 backdrop-blur + 白色/半透明白文字；捲離 Hero 後為白底 + `shadow-sm` + 深色文字。`useScrollShadow` 保留供「單純 scrollY 超過固定門檻即加陰影」情境使用，TocBar 不直接依賴此 hook。

section 的捲入淡入不再由 hook 提供，改由 motion `whileInView` 負責，見「section 捲入視窗時以 motion whileInView 淡入」Requirement。

#### Scenario: TocBar 在 Hero 範圍內顯示為透明底 + 極輕 backdrop-blur
- **GIVEN** 使用者位於首頁且 `window.scrollY` 未超過 `window.innerHeight - navHeight`
- **WHEN** 渲染 TocBar
- **THEN** TocBar 根元素 className 含 `bg-slate-900/30` 與 `backdrop-blur-sm`，不含任何 `shadow-*`
- **驗收**：`nextjs-pickball/components/guide/TocBar.test.tsx`，it 名稱「TocBar 在 Hero 範圍內為透明底且不帶 shadow」

#### Scenario: TocBar 在捲離 Hero 後切換為白底 + shadow-sm
- **GIVEN** 使用者位於首頁
- **WHEN** `window.scrollY > window.innerHeight - navHeight` 並 dispatch `scroll` 事件
- **THEN** TocBar 根元素 className 含 `bg-background/90`、`shadow-sm` 與 `backdrop-blur-md`
- **驗收**：`nextjs-pickball/components/guide/TocBar.test.tsx`，it 名稱「TocBar 在捲離 Hero 後為白底加 shadow-sm」

#### Scenario: TOC link 在對應 section 進入視窗時高亮
- **GIVEN** 使用者捲動到 `#kitchen` section
- **WHEN** `useScrollSpy` 判定 `#kitchen` 為目前段落（見「目錄列跟著目前的段落捲動」）
- **THEN** TocBar 中 `href="#kitchen"` 的連結具有 active style（由 `useScrollSpy` 回傳值控制）
- **驗收**：`nextjs-pickball/components/guide/TocBar.test.tsx`，it 名稱「TOC link 在對應 section 進入視窗時高亮」

#### Scenario: TOC 項目與 section 錨點一一對應
- **GIVEN** `nextjs-pickball/data/guide/tocItems.ts` 定義 10 個 TOC 項目
- **WHEN** 比對每個 item 的 `id` 與 `nextjs-pickball/components/guide/` 下 section 元件實際渲染的 `id` 屬性
- **THEN** 每個 TOC id 都能找到對應的 section id（改單邊即靜默失效的跨檔耦合，需有測試守住）
- **驗收**：`nextjs-pickball/data/guide/tocItems.test.ts`，it 名稱「每個 TOC item 的 id 都能在 guide section 元件中找到對應 id 屬性」
