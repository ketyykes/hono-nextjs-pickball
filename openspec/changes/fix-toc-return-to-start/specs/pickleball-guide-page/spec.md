## MODIFIED Requirements

### Requirement: 目錄列跟著目前的段落捲動

目前段落 SHALL 為開頭已越過視窗高度 40% 處的最後一段，MUST 與段落的長度無關；都還沒越過時（首屏）SHALL NOT 標示任何一段，目錄列 SHALL 直接回到開頭，不做平滑捲動。目前段落改變時，目錄列 SHALL 把該段落的連結捲到目錄列中間（受頭尾限制時盡量靠近），SHALL NOT 捲動頁面。使用者要求減少動態時 SHALL 直接到位，不做平滑捲動。目前段落的連結 SHALL 帶有 `aria-current="location"`，其餘連結 SHALL NOT 帶有。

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

#### Scenario: 捲動途中回到首屏

- **WHEN** 目錄列的平滑捲動剛開始、位置仍為 0 時，目前段落變為無
- **THEN** 仍直接回到開頭，取消先前的捲動
- **驗收**：`nextjs-pickball/components/guide/TocBar.test.tsx`，it 名稱「平滑捲動還沒離開開頭就回到首屏時，也要取消捲動」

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
