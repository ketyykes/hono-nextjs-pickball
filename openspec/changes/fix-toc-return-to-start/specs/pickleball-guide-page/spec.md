## ADDED Requirements

### Requirement: 目錄列標出目前段落並保持在畫面內

目前段落 SHALL 為開頭已越過視窗高度 40% 處的最後一段，MUST 與段落的長度無關；都還沒越過時（首屏）SHALL NOT 標示任何一段，目錄列 SHALL 回到開頭。目前段落改變時，目錄列 SHALL 把該段落的連結帶到目錄列中間（受頭尾限制時盡量靠近），SHALL NOT 捲動頁面。目錄列 SHALL 直接到位，SHALL NOT 使用平滑捲動，快速滑過多段時也 MUST 停在正確的位置。目前段落的連結 SHALL 帶有 `aria-current="location"`，其餘連結 SHALL NOT 帶有。

#### Scenario: 判定的位置

- **WHEN** 段落不依順序越過判定線，再依序退回
- **THEN** 目前段落為已越過的段落中順序最後的一段；全部退回後為 `null`
- **驗收**：`nextjs-pickball/hooks/useScrollSpy.test.ts`，it 名稱「回傳開頭已越過判定線的最後一段，都還沒越過時為 null」

#### Scenario: 目前段落改變

- **WHEN** 目前段落由無變為在目錄列右側畫面外的一段，再以相同段落重新渲染
- **THEN** 目錄列直接到位一次，使該連結置中；重新渲染不再捲動
- **驗收**：`nextjs-pickball/components/guide/TocBar.test.tsx`，it 名稱「目前段落改變時，把它的連結帶到目錄列中間」

#### Scenario: 回到首屏

- **WHEN** 目前段落由有變為無
- **THEN** 目錄列直接回到開頭
- **驗收**：`nextjs-pickball/components/guide/TocBar.test.tsx`，it 名稱「回到首屏時目錄列回到開頭」

#### Scenario: 讀屏得知目前段落

- **WHEN** 目前段落為廚房
- **THEN** 只有廚房的連結帶有 `aria-current="location"`
- **驗收**：`nextjs-pickball/components/guide/TocBar.test.tsx`，it 名稱「TOC link 在對應 section 進入視窗時高亮」

#### Scenario: 讀過每一段

- **WHEN** 以 375 與 1280 寬開啟首頁，由第一段讀到最後一段再往回讀，然後跳到頁尾、再跳回頂端
- **THEN** 每一段都被標示為目前段落，連結完整落在畫面內，頁面的捲動位置不變；頁尾標示最後一段，頂端不標示且目錄列回到開頭
- **驗收**：`nextjs-pickball/tests/e2e/specs/guide-skills.spec.ts`，test 名稱「<寬度> 寬時讀到每一段，目錄列都標出該段並把連結帶到畫面內」（E2E 驗收，合併前 gate）

## MODIFIED Requirements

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
- **WHEN** `useScrollSpy` 判定 `#kitchen` 為目前段落（見「目錄列標出目前段落並保持在畫面內」）
- **THEN** TocBar 中 `href="#kitchen"` 的連結具有 active style（由 `useScrollSpy` 回傳值控制）
- **驗收**：`nextjs-pickball/components/guide/TocBar.test.tsx`，it 名稱「TOC link 在對應 section 進入視窗時高亮」

#### Scenario: TOC 項目與 section 錨點一一對應
- **GIVEN** `nextjs-pickball/data/guide/tocItems.ts` 定義 10 個 TOC 項目
- **WHEN** 比對每個 item 的 `id` 與 `nextjs-pickball/components/guide/` 下 section 元件實際渲染的 `id` 屬性
- **THEN** 每個 TOC id 都能找到對應的 section id（改單邊即靜默失效的跨檔耦合，需有測試守住）
- **驗收**：`nextjs-pickball/data/guide/tocItems.test.ts`，it 名稱「每個 TOC item 的 id 都能在 guide section 元件中找到對應 id 屬性」

## REMOVED Requirements

### Requirement: 目錄列跟著目前的段落捲動

**Reason**: 平滑捲動被打斷時，各瀏覽器會停在錯誤的位置，改為一律直接到位。

**Migration**: 由「目錄列標出目前段落並保持在畫面內」取代；判定目前段落的方式不變。
