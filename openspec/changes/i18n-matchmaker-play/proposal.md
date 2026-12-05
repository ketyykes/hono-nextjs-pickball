# Proposal: i18n-matchmaker-play

## Why

雙語系第五棒（runbook L5）。L1～L3 已完成語系路由、全站外框與核心錯誤碼，`/en/matchmaker` 與 `/en/matchmaker/players`
能開，但對戰頁與參賽者頁的介面文字仍是寫死的中文，`useRoundStore`、`useRemoteRoundStore` 自組的失敗訊息也仍是中文。
本棒把這兩頁的介面翻成英文，並建立實力分級的英文資料模組，讓參賽者表單的「快速帶入」名稱在兩個語系都與實力分級表一致。
L7（首頁）會沿用這個模組。

## What Changes

- 對戰頁與參賽者頁的元件改以 `useTranslations` 取字。涵蓋 `MatchStage`、`CourtCard`、`RoundControls`、`RoundTimerBanner`、`RestingPanel`、
  `ScoreEntry`、`MatchmakerTabs`、`EmptyStage`、`EmptyMatches`、`EmptyRoster`、`PlayerForm`、`PlayerList`、`PlayerCard`、
  `PlayerTile`、`ResetRosterDialog`，以及 `app/[locale]/matchmaker/{page,players/page}.tsx`。中文文案逐字不變。
- 新增五個 namespace：`matchmakerNav`、`matchmakerLabels`、`matchStage`、`roundStore`、`players`。全部登記進
  `CLIENT_NAMESPACES.matchmaker`，並保留既有的 `sync`、`errors`。
- `CourtCard`、`RoundControls`、`RoundTimerBanner` 不再匯入 `@pickball/core/matchmaker/labels` 的中文標籤（如 `FORMAT_LABEL`、`TEAM_LABELS`、
  `DRAW_LABEL`），改依列舉值向翻譯檔取字。`labels.ts` 本身不改，仍是 zh-TW 參考值與永久允許檔。
- `useRoundStore`、`useRemoteRoundStore` 自組的四種失敗訊息改為 key 範式：失敗結果帶 `messageKey`（`roundStore` namespace），
  不再帶中文 `message`，由對戰頁翻譯。核心錯誤仍走 L3 的 `describeError`，不重做。
- `lib/matchmaker/section-nav.ts` 改回傳 `labelKey`，不再回傳中文 `label`。
- 新增 `data/guide/skillLevels.en.ts`（`skillLevelsEn`）與結構一致性測試。英文快速帶入名稱以新測試與它綁住。
- `hardcodedHan` 允許清單的變動：
  - 刪除四個 `removeIn: "i18n-matchmaker-play"` 的項目。
  - `components/matchmaker/` 與 `lib/matchmaker/` 兩個目錄項目收窄為 L6 範圍的逐檔項目。
  - `lib/matchmaker/{round-storage,storage}.ts` 只剩開發者用的 `console.warn`，改為逐檔永久項目。
  - `lib/matchmaker/scoreboard-binding.ts` 的鎖定原因是 spec 規定的 zh-TW 回傳值，也改為逐檔永久項目。
- 新增英文 E2E `tests/e2e/i18n/matchmaker-play.spec.ts`（i18n project）：英文介面、mobile 視窗不溢出、HTML 帶出新 namespace。
  另修正既有 `routing.spec.ts` 以中文查元素的一條 test。
- 區段導覽加 `data-section-nav="matchmaker"`，列印隱藏改用此屬性（`app/globals.css`，避免英文頁列印時導覽不隱藏），既有 `visual-export.spec.ts` 改以該屬性定位並先確認存在（第 1 輪 verify 授權）。
- 英文窄螢幕版面：計時 radiogroup、區段導覽加 `flex-wrap`，`ScoreEntry` 送出按鈕 `shrink-0`、比分欄 `min-w-0`（英文窄螢幕與中文 337px 以下會換行）。
- `app/[locale]/matchmaker/layout.tsx` 的註解補上 `errors` 與新 namespace。
- 無 **BREAKING**。中文語系的畫面、網址、資料格式、LocalStorage 與 API 都不變（但書：區段導覽加 `flex-wrap` 後，中文在 337px 以下也會把「統計」換到第二列，中文分頁合計 290px、320 寬可用 288px；低於 match-stage 主 spec 支援下限 390px，版面正常且文字不變，接受）。

## Capabilities

### New Capabilities

（無）

### Modified Capabilities

- `i18n`：「client 元件只收到所需的 namespace」以 L4 封存後的原文為底，在 Scenario「登記的範圍」追加 matchmaker 的五個 namespace，並改寫 matchmaker 範圍的測試名稱（MODIFIED；本文沿用 L4 改好的結構，不改）。新增三條（ADDED）：「實力分級的英文資料模組與中文版結構一致」、「對戰分配區段的邏輯模組只回傳翻譯 key」、「對戰頁與參賽者頁不在寫死漢字的允許清單內」。
- `round-lifecycle`：「回合操作的失敗訊息依語系呈現」改為 hooks 自組失敗以 `roundStore` key 呈現（MODIFIED）。
- `match-stage`：新增對戰頁、區段導覽、場地卡、本輪設定、計時與休息名單的英文呈現，以及 mobile 不溢出（ADDED）。另有三條 MODIFIED（以主 spec 原文最小修改）：「計時器顯示與時間到提示」（文案改取翻譯檔）、「目標分數選擇器」（鎖定原因改取翻譯 key）、「對戰頁路由與 matchmaker 區段動線」（常數更名 `MATCHMAKER_SECTION_LABEL_KEYS`）。
- `player-roster`：新增參賽者頁、表單、快速帶入與分級表提示的英文呈現（ADDED）。

runbook 也列了 `match-allocation`、`match-rating`，本棒不改這兩份 spec。理由是它們只規範配對與評分引擎，畫面顯示的歸屬已寫在別處：
- 雙打組成標示的顯示屬 `match-stage`「雙打場地的 2x2 色塊呈現」。
- 觸頂、觸底標示屬 `match-stage`「強度分數觸頂與觸底標示」。`match-rating` 原文寫明「顯示本身不屬本 capability」。

兩者的英文呈現都寫在 `match-stage` 的 ADDED。詳見 design「Decision: delta 只落在四個 capability」。

## Impact

- **前端程式碼**（`nextjs-pickball/`）：
  - 上列 15 個元件與 2 個頁面。
  - `hooks/useRoundStore.ts`、`hooks/useRemoteRoundStore.ts`，新增 `lib/matchmaker/round-store-failure.ts`。
  - `lib/matchmaker/section-nav.ts`。
  - `i18n/client-namespaces.ts`、`i18n/hardcoded-han-allowlist.ts`、`messages/{zh-TW,en}.json`。
  - `data/guide/skillLevels.en.ts`、`app/[locale]/matchmaker/layout.tsx`（只改註解）。
  - `app/globals.css`（列印隱藏區段導覽改以 `data-section-nav` 選取）、`i18n/describe-error.ts`（只改註解）。
  - `nextjs-pickball/CLAUDE.md`（多語系段補對戰分配範圍的 namespace 與慣例）。
- **測試**：新增英文單元測試、key 守門、`skillLevels.en.test.ts`、E2E 一支。既有測試檔變動逐檔列在 design「既有測試檔變動清單」。
- **不影響**：`@pickball/core`（`labels.ts` 不改）、`hono-pickball`、D1 schema、LocalStorage key 與格式、`/api/*`。
- **跨棒**：
  - 合併順序依 Wave 3 裁定為 L4 → L5 → L6 → L7 → L8 → L9。
  - L4（先合併：i18n MODIFIED 的本文結構、`scoreboard-binding.ts` 的佔位常數；目標分數鎖定原因由本棒改為顯示自己的翻譯 key）。
  - L6（`matchmakerLabels` 共用、允許清單收窄後的逐檔項目、`CLIENT_NAMESPACES.matchmaker` 再擴充）。
  - L7（以 `getGuideData(locale).skillLevels` 取用 `skillLevelsEn`；本棒不建 `getSkillLevels`）。
  - L7、L8（之後同樣在「client 元件只收到所需的 namespace」的 Scenario「登記的範圍」追加範圍）。
  - 協調細節見 design「跨棒協調」。
