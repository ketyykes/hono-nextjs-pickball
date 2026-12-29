## ADDED Requirements

### Requirement: 目錄列跟著目前的段落捲動

目前段落改變時，目錄列 SHALL 把該段落的連結捲到目錄列中間（受頭尾限制時盡量靠近），SHALL NOT 捲動頁面。使用者要求減少動態時 SHALL 直接到位，不做平滑捲動。目前段落的連結 SHALL 帶有 `aria-current="location"`，其餘連結 SHALL NOT 帶有。

#### Scenario: 目前段落改變

- **WHEN** 目前段落由無變為在目錄列右側畫面外的一段，再以相同段落重新渲染
- **THEN** 目錄列平滑捲動一次，使該連結置中；重新渲染不再捲動
- **驗收**：`nextjs-pickball/components/guide/TocBar.test.tsx`，it 名稱「目前段落改變時，把它的連結捲到目錄列中間」

#### Scenario: 減少動態

- **WHEN** 使用者要求減少動態，目前段落改變
- **THEN** 以 `instant` 捲動到相同位置
- **驗收**：`nextjs-pickball/components/guide/TocBar.test.tsx`，it 名稱「使用者要求減少動態時直接到位」

#### Scenario: 讀屏得知目前段落

- **WHEN** 目前段落為廚房
- **THEN** 只有廚房的連結帶有 `aria-current="location"`
- **驗收**：`nextjs-pickball/components/guide/TocBar.test.tsx`，it 名稱「TOC link 在對應 section 進入視窗時高亮」

#### Scenario: 在手機上往下讀

- **WHEN** 以 375 寬開啟首頁，捲到最後一段，再捲回第一段
- **THEN** 兩次目前段落的連結都完整落在畫面內，頁面的捲動位置不變
- **驗收**：`nextjs-pickball/tests/e2e/specs/guide-skills.spec.ts`，test 名稱「手機上往下讀時，目錄列把目前段落的連結帶回畫面內」（E2E 驗收，合併前 gate）
