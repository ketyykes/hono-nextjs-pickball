# Specification: scoreboard

## MODIFIED Requirements

### Requirement: `/scoreboard` 之 metadata

系統 SHALL 為 `nextjs-pickball/app/[locale]/scoreboard/page.tsx` 提供獨立 metadata：title 為「計分板 | 匹克球指南」、description 為「支援單打與雙打的匹克球 Traditional 計分器」。

`/scoreboard` 為公開內容頁，SHALL 對搜尋引擎開放索引，SHALL NOT 設定 `robots.index: false` —— noindex 只適用於 `/health` 這類內部診斷路由（見 `api-connectivity` capability）。

#### Scenario: `/scoreboard` 匯出 metadata 且開放索引

- **WHEN** 檢查 `nextjs-pickball/app/[locale]/scoreboard/page.tsx` 的模組匯出
- **THEN** 存在 `export const metadata`，title 與 description 如上；未設定 `robots.index: false`

### Requirement: 對戰場次綁定與失效處理

系統 SHALL 支援以 URL search parameter `?match=<matchId>` 開啟綁定特定對戰場次的計分板；未帶該參數時 `/scoreboard` MUST 維持既有的獨立計分板行為，SHALL NOT 因本功能而改變任何既有互動。

`matchId` MUST 由頁面（server component）自 `searchParams` 讀出後以 prop 傳入計分板元件，SHALL NOT 於 client 端以 `useSearchParams()` 取得 —— prop 注入使綁定值可在單元測試直接餵入而不需 mock `next/navigation`，也不必為靜態預渲染補 Suspense 邊界（見 design Decision 3）。

**綁定的建立**：計分板 SHALL NOT 自行讀取回合資料（`matchmaker:round:v1`）來推導目標分數或場次是否存在。該場次的初始狀態（`mode`、`targetScore`、`matchId`）MUST 由對戰頁在導向前寫入分槽（seed，見 `match-stage` capability）。因此對計分板而言：

> **該 `matchId` 在 `scoreboard:matches:v1` 有條目 ⟺ 綁定有效。**

此等價關係 MUST 由「重排本輪或重置名單時清除對應計分板進度」維持（見 `round-lifecycle` capability）。採此不變式而非反查回合資料，是為了不讓 `scoreboard` capability 反向相依於 matchmaker 的回合模型——該相依會使回合 schema 的任何調整都波及獨立計分板（見 design Decision 2）。

**失效處理**（`prd.md` §11「由計分板返回時該場次已被刪除或該輪已重設」）：以 `?match=<matchId>` 開啟但該 `matchId` 無對應條目時，系統 MUST 顯示繁體中文說明，指出可能原因（該輪已重設或該場次已被刪除）並提供兩個出口：「回到對戰頁」與「改用獨立計分板」。訊息 SHALL NOT 顯示技術錯誤碼、SHALL NOT 顯示空白畫面，也 SHALL NOT 靜默退回獨立計分板——靜默退回會讓使用者以為自己仍在計那一場，最後把分數計在無人接收的獨立槽裡。

失效狀態下系統 SHALL NOT 建立該 `matchId` 的新條目，亦 SHALL NOT 寫入 `scoreboard:current:v1`；使用者選擇「改用獨立計分板」後 MUST 導向不帶參數的 `/scoreboard`，此後才恢復獨立槽的讀寫。

**返回動線**：綁定模式的設定列 MUST 提供「返回對戰」入口導回對戰頁，並 MUST 顯示該場的場地標示（形如「場地 3」），使多場地並行時使用者能確認自己正在計哪一場。專注模式不渲染設定列（見「專注模式」Requirement），此時返回入口與場地標示一併隱藏為**預期行為**——目標分數仍由隊伍面板名稱行呈現（見「目標分數可見性」Requirement），退出專注模式即可返回。

綁定模式 SHALL NOT 改變 Undo、全螢幕、專注模式與計分規則的任何行為。

實作位於 `nextjs-pickball/app/[locale]/scoreboard/page.tsx`（讀 `searchParams`）、`nextjs-pickball/components/scoreboard/Scoreboard.tsx`、`nextjs-pickball/components/scoreboard/MatchBindingNotice.tsx` 與 `nextjs-pickball/hooks/useScoreboardStore.ts`。

#### Scenario: 綁定模式讀寫對應場次的槽

- **GIVEN** `scoreboard:matches:v1` 內存在 `m1` 的條目（15 分制、進行中）
- **WHEN** 以 `matchId = "m1"` 呼叫 `useScoreboardStore` 並在 mount 後計一分
- **THEN** hydrate 後的 state 為 `m1` 的既有進度、`matchId` 為 `"m1"`、綁定狀態為 `bound`，且計分後只有 `m1` 的條目被更新，`scoreboard:current:v1` 不被寫入
- **驗收**：`nextjs-pickball/hooks/useScoreboardStore.test.tsx`，it 名稱「帶 matchId 時 hydrate 自對應槽且只寫回該槽」

#### Scenario: 未帶 matchId 時維持獨立計分板

- **GIVEN** `scoreboard:current:v1` 有合法的既有進度
- **WHEN** 不帶 `matchId` 呼叫 `useScoreboardStore`
- **THEN** hydrate 後的 state 為該進度、`matchId` 為 `null`、綁定狀態為 `standalone`，`scoreboard:matches:v1` 不被讀取也不被寫入
- **驗收**：`nextjs-pickball/hooks/useScoreboardStore.test.tsx`，it 名稱「未帶 matchId 時沿用獨立槽且不觸碰分槽 key」

#### Scenario: 場次已失效時回報 missing 且不寫入任何槽

- **GIVEN** `scoreboard:matches:v1` 內不存在 `gone` 這個 matchId
- **WHEN** 以 `matchId = "gone"` 呼叫 `useScoreboardStore`
- **THEN** 綁定狀態為 `missing`，`scoreboard:matches:v1` 不新增條目，`scoreboard:current:v1` 亦不被寫入
- **驗收**：`nextjs-pickball/hooks/useScoreboardStore.test.tsx`，it 名稱「matchId 無對應槽時回報 missing 且不建立新條目」

#### Scenario: 失效時顯示繁體中文說明與兩個出口

- **WHEN** 使用者開啟 `/scoreboard?match=gone`（該場次已被刪除或該輪已重設）
- **THEN** 畫面顯示繁體中文說明，內容指出可能原因並提供「回到對戰頁」與「改用獨立計分板」兩個按鈕，畫面中不出現任何技術錯誤碼或堆疊訊息
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard-binding.spec.ts`，test 名稱「場次失效時顯示繁中說明與兩個出口且不顯示技術錯誤碼」

#### Scenario: 選擇改用獨立計分板

- **GIVEN** 正處於場次失效的畫面
- **WHEN** 使用者按下「改用獨立計分板」
- **THEN** 導向不帶參數的 `/scoreboard`，計分板恢復可操作並讀寫 `scoreboard:current:v1`
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard-binding.spec.ts`，test 名稱「失效畫面可切換為獨立計分板並恢復計分」

#### Scenario: 綁定模式顯示場地標示與返回入口

- **GIVEN** 以 `/scoreboard?match=<場地 3 的 matchId>` 開啟
- **WHEN** 檢視設定列
- **THEN** 顯示「場地 3」標示與「返回對戰」按鈕；按下後回到對戰頁
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard-binding.spec.ts`，test 名稱「綁定模式顯示場地標示且返回對戰可回到對戰頁」

#### Scenario: 綁定模式下多 viewport 仍零捲動

- **GIVEN** viewport 為 390x844（手機直向）、844x390（手機橫向）、768x1024（平板直向）或 1024x600（桌機臨界）之一
- **WHEN** 開啟 `/scoreboard?match=<有效 matchId>`
- **THEN** `document.scrollingElement.scrollHeight <= clientHeight + 1`，且兩顆「贏這球+」與「撤銷上一分」「重置比賽」按鈕的 boundingBox 完整落在 viewport 內
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard-binding.spec.ts`，test 名稱「綁定模式多 viewport 零捲動：整頁不可垂直捲動且核心按鈕完整可見」
