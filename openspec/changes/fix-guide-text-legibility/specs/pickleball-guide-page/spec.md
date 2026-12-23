## ADDED Requirements

### Requirement: 首頁球場示意圖的文字可讀

首頁球場示意圖的文字 SHALL 為不透明的白色，對所在底色（場地、廚房區、圖框）的對比 MUST ≥ 4.5:1。視窗寬 375px 時，圖中文字 SHALL 不小於 11px，且 SHALL 完整落在 `<svg>` 的外框內。

#### Scenario: 圖中文字的顏色與大小

- **WHEN** 渲染 `CourtDiagram`
- **THEN** 每個 `<text>` 的填色為白色、字級至少 17 單位；白色對場地底色、疊上廚房區顏色後的底色與圖框底色的對比皆 ≥ 4.5:1；圖說為白色
- **驗收**：`nextjs-pickball/components/guide/CourtDiagram.test.tsx`，it 名稱「圖中文字為白色且對各底色至少 4.5:1」

#### Scenario: 手機寬度的圖中文字

- **WHEN** 以 375px 寬的視窗開啟 `/` 與 `/en`
- **THEN** 圖中每個文字的實際字級至少 11px，且左右上下都在 `<svg>` 外框內、彼此不重疊
- **驗收**：`nextjs-pickball/tests/e2e/specs/appearance.spec.ts`，test 名稱「手機寬度的首頁球場圖文字夠大且沒有被裁切」（E2E 驗收，合併前 gate）

### Requirement: 深色提示卡內的粗體與內文同色

首頁深色底的 `HighlightBox` 內，粗體 SHALL 使用卡片內文的顏色，不套用段落在淺色底上的粗體顏色。列印時 SHALL 跟著卡片改為深色字。

#### Scenario: 計分段落提示卡的粗體

- **WHEN** 開啟 `/`，讀取計分段落提示卡內粗體的顏色，再切換到列印媒體讀取一次
- **THEN** 兩次都與所在段落的文字同色
- **驗收**：`nextjs-pickball/tests/e2e/specs/appearance.spec.ts`，test 名稱「深色提示卡內的粗體與內文同色」（E2E 驗收，合併前 gate）
