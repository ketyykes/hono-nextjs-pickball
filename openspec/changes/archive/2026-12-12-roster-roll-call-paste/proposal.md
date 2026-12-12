# Proposal: roster-roll-call-paste

## Why

台灣球聚的報名多半在 LINE 群組以「接龍」進行。主持人到場後要對照接龍逐一在參賽者頁按「設為暫停」「恢復出場」、再一位一位新增沒見過的人，二、三十人的球聚要按幾十下，而且容易漏。名單已有 CSV 匯入與寫入前預覽（`data-transfer`），但沒有從純文字點名的途徑。這是使用者 2026-12-10 選入本批的 P6（`session-ops-runbook-p1-p7.md`），排在 P5 `session-rest-baseline` 之後：點名會一次讓很多人恢復出場或新增，休息次數的起算值必須與 P5 的規則一致。

## What Changes

- **參賽者頁新增「貼上接龍點名」**（header 的按鈕列，位於「新增參賽者」與「重置名單」之間），開啟對話框：貼上文字 → 預覽 → 確認才寫入；取消或關閉對話框時名單完全不變。本機與雲端模式、空名單皆可用；資料等待中或雲端載入中時參賽者頁本來就只顯示同步提示，入口不出現。
- **接龍解析器（純函式）** `parseRollCall(text)`：
  - 有任何一行帶編號時為「編號模式」，只有編號行是名字來源；完全沒有編號時為「逐行模式」，每個非空行都是候選。
  - 編號接受半形與全形數字搭配 `.`、`．`、`。`、`、`、`)`、`）`、括號包住的 `(1)`／`（１）`、數字後接空白、圈號 `①`～`⑳`、keycap `1️⃣` 與 `🔟`；`1:` 不支援（與時間 `19:00` 無法區分）。
  - 姓名後的 `+N`／`＋N` 記為「未具名的同行者」，括號附註、`@` 提及、表情符號一律剝除；含漢字的姓名若第一個空白前的片段至少兩個字，只取該片段（`王小明 晚到` → `王小明`）。
  - 「不是名字」以**結構規則**判定（含數字、冒號、句讀、以 `#` 開頭、沒有文字字元、超過 20 個字），**不比對任何中文關鍵字**，因此不需要新增寫死漢字允許清單項目。
  - 空號（編號後沒有名字）略過並計數；同一份文字內重複的名字只計一次並列出；姓名超過 500 個（沿用 `MAX_PLAYERS_PER_IMPORT`）時拒絕。
- **比對既有名單** `previewRollCall(roster, parsed)`：
  - 正規化與既有規則一致：`trim` 後**完全相同**才算同一人（`data-transfer` 附加匯入「名稱前後的空白不計，大小寫、全形半形或中間的空白不同都視為不同人」）。
  - 分為「到場」「未列在接龍上的出場中參賽者」「名單上沒有的新名字」「需要確認」四類。名單上同名多人、或只是寫法相近（NFKC、大小寫、空白不同）的情況**不自動判定**，列入「需要確認」且出場狀態不變；寫法相近的新名字預設不勾選。
- **寫入內容** `rollCallChanges(roster, preview, options)`：到場且原為暫停者恢復出場、（開關開啟時）未列在接龍上的出場中參賽者設為暫停、勾選的新名字以預設值新增（性別「其他」、強度 3.00、顏色自動配）。
  - **與 P5 的關係**：一次點名視為同時發生。恢復出場者的 `restCount` 取 P5 `restCountOnJoin`，但「其他出場中參賽者」以**點名前後都出場的人**計算；新名字在所有狀態變更之後經 `addPlayer` 新增（P5 規則）。結果不依接龍中的名字順序。
  - 正在本輪出賽的人被設為暫停時沿用既有「暫停出場」規則（本輪不受影響、下一輪不入候選池），不新增規則。
- **寫入方式**：頁面依序呼叫名單 store 既有的 `updatePlayer`、`addPlayer`。
  - 本機模式在同一次點擊內完成，React 合併為一次 render 與一次 LocalStorage 寫入。
  - 雲端模式**不新增端點**：沿用既有每筆一個佇列的 `PUT /api/matchmaker/players/:id`（新名字以 `version: 0` 建立），失敗以既有同步狀態呈現（重試中、衝突後重新載入、已拒絕）。點名是宣告式的，重貼同一段文字只會補上尚未生效的變更，不會重複新增。
- **文案**：`players.rollCall` 底下新增 30 個 key（zh-TW／en 同 key）；`players` 已登記在 `CLIENT_NAMESPACES.matchmaker`，不需變更。
- **術語表**：合併時追加「接龍＝sign-up list」「點名＝roll call」「空號＝empty slot」「未具名的同行者＝unnamed plus-one」。
- 沒有 **BREAKING** 變更；無資料遷移、無後端與核心套件變更、無新相依。

## Capabilities

### New Capabilities

（無）

### Modified Capabilities

- `player-roster`：ADDED 六條——「接龍文字的解析」「接龍姓名與名單的比對」「點名寫入的變更與休息次數基準」「參賽者頁的接龍點名入口與預覽」「雲端模式的接龍點名」「接龍點名依語系呈現」。歸屬理由見 design D1（點名改的是出場狀態與名單成員，入口在參賽者頁；不屬於 `data-transfer` 的檔案匯入匯出）。
- `data-transfer`、`user-data-sync`、`round-lifecycle`、`match-allocation` 不改。

## Impact

- **前端產品程式**（皆在 `nextjs-pickball/`）：
  - 新增 `lib/matchmaker/roll-call.ts`（解析、比對、變更三個純函式與常數）、`components/matchmaker/RollCallDialog.tsx`。
  - 修改 `app/[locale]/matchmaker/players/page.tsx`（掛入口、把變更交給名單 store）、`messages/zh-TW.json`、`messages/en.json`。
- **前端測試**：新增 5 檔、35 個 it（design「預估」）。
  - `lib/matchmaker/roll-call.test.ts`（解析案例表）
  - `lib/matchmaker/roll-call.preview.test.ts`（比對與變更）
  - `components/matchmaker/RollCallDialog.test.tsx`
  - `components/matchmaker/RollCallDialog.en.test.tsx`
  - `app/[locale]/matchmaker/players/page.roll-call.test.tsx`
- **既有測試檔不改**（design「既有測試檔變動清單」）。
- **E2E**：新增 3 檔，`--list` 共 +7。
  - `tests/e2e/specs/roll-call.spec.ts`：1 test × 5 個瀏覽器 project。
  - `tests/e2e/user-data/roll-call-sync.spec.ts`：1 test。
  - `tests/e2e/i18n/roll-call.spec.ts`：1 test。
- **不改**：後端（`hono-pickball/**`）、核心套件（`packages/pickball-core/**`）、`lib/matchmaker/roster.ts`、兩個名單 store、`i18n/**`（含 `client-namespaces.ts`、寫死漢字允許清單）、`playwright.config.ts`、lockfile 與任何 `package.json`。
- **前置條件**：P0 `windows-test-compat` 與 P5 `session-rest-baseline` 已合併並封存（本 change 匯入 P5 新增的 `@pickball/core/matchmaker/rest-baseline`）。
- **部署**：只動前端，無部署順序要求。
