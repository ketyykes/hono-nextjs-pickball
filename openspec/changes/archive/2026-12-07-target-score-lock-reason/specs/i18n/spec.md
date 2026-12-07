# Specification: i18n

## RENAMED Requirements

- FROM: `### Requirement: 對戰頁與參賽者頁不在寫死漢字的允許清單內`
- TO: `### Requirement: 對戰頁與參賽者頁不在寫死漢字的允許清單內（Scenario 改名前的暫名）`

## REMOVED Requirements

### Requirement: 對戰頁與參賽者頁不在寫死漢字的允許清單內（Scenario 改名前的暫名）

**Reason**: openspec 的 MODIFIED 不允許改 Scenario 名稱（validate 與 archive 皆視為省略既有 Scenario），故先改為暫名再移除，由 ADDED 以原 Requirement 名稱重新加入；暫名只存在於本 delta，封存後不會出現在主 spec。

**Migration**: 同名 Requirement 由本檔 ADDED 區段重新加入：本文的永久例外由三檔改為兩檔，並寫明 `lib/matchmaker/scoreboard-binding.ts` 不得再被涵蓋；Scenario「matchmaker 目錄項目已收窄且三個例外檔為永久項目」改名為「matchmaker 目錄項目已收窄且只剩兩個例外檔為永久項目」，THEN 與驗收的 it 名稱同步改寫；其餘兩個 Scenario 逐字不變。

## ADDED Requirements

### Requirement: 對戰頁與參賽者頁不在寫死漢字的允許清單內

change `i18n-matchmaker-play` 完成後，`HARDCODED_HAN_ALLOWLIST` SHALL NOT 有任何項目涵蓋本 change 翻譯的檔案（清單見下方 Scenario）。`components/matchmaker/` 與 `lib/matchmaker/` 兩個目錄項目 MUST 收窄為逐檔項目，只涵蓋其他 change 範圍內仍含漢字的檔案，各項的 `removeIn` 沿用原目錄項目的值。以下兩檔例外，MUST 列為 `removeIn: null` 的永久逐檔項目：`lib/matchmaker/round-storage.ts` 與 `lib/matchmaker/storage.ts` 只剩給開發者看的 `console.warn`。`lib/matchmaker/scoreboard-binding.ts` 原為第三個例外（鎖定原因的 zh-TW 參考值）；`isTargetScoreLocked` 不再回傳原因後該檔已無寫死的漢字，允許清單 SHALL NOT 有涵蓋它的項目。

#### Scenario: 本 change 翻譯的檔案不被允許清單涵蓋

- **WHEN** 讀取允許清單
- **THEN** 沒有任何項目涵蓋 `app/[locale]/matchmaker/page.tsx`、`app/[locale]/matchmaker/players/page.tsx`、`hooks/useRoundStore.ts`、`hooks/useRemoteRoundStore.ts`、`lib/matchmaker/section-nav.ts`，以及 `components/matchmaker/` 下的 `MatchStage`、`CourtCard`、`RoundControls`、`RoundTimerBanner`、`RestingPanel`、`ScoreEntry`、`MatchmakerTabs`、`EmptyStage`、`EmptyMatches`、`EmptyRoster`、`PlayerForm`、`PlayerList`、`PlayerCard`、`PlayerTile`、`ResetRosterDialog`（皆為 `.tsx`，路徑皆在 `nextjs-pickball/` 下）
- **驗收**：`nextjs-pickball/i18n/hardcoded-han-matchmaker.test.ts`，it 名稱「允許清單沒有涵蓋對戰頁與參賽者頁範圍的檔案」

#### Scenario: matchmaker 目錄項目已收窄且只剩兩個例外檔為永久項目

- **WHEN** 讀取允許清單
- **THEN** 沒有 `path` 為 `nextjs-pickball/components/matchmaker/` 或 `nextjs-pickball/lib/matchmaker/` 的目錄項目；`nextjs-pickball/lib/matchmaker/round-storage.ts` 與 `nextjs-pickball/lib/matchmaker/storage.ts` 各有一個 `removeIn` 為 `null` 的逐檔項目；沒有任何項目的 `path` 為 `nextjs-pickball/lib/matchmaker/scoreboard-binding.ts`
- **驗收**：`nextjs-pickball/i18n/hardcoded-han-matchmaker.test.ts`，it 名稱「matchmaker 目錄項目已收窄、round-storage 與 storage 為永久逐檔項目且 scoreboard-binding 不在清單內」

#### Scenario: 對戰頁與參賽者頁範圍掃描不到寫死的漢字

- **WHEN** 執行 `hardcodedHan` 守門
- **THEN** 上述檔案掃描不到字串、樣板字串、JSX 文字與 JSX 屬性中的漢字
- **驗收**：`nextjs-pickball/i18n/hardcodedHan.test.ts`，it 名稱「原始碼中寫死的漢字都在允許清單內」
