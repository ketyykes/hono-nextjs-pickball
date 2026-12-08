# Proposal: add-rally-scoring-mode

## Why

計分板目前只支援 Traditional（side-out）計分：只有發球方能得分。使用者的球友實際打的是落地得分制（Rally Scoring）——每一球都算分、贏球方取得發球權——現在只能自己心算，計分板派不上用場。

本 change 在**獨立計分板**新增「落地得分制」。原始需求裡的另一半（發球方高亮、左右場提示、雙打一發／二發與 side-out 的自動判斷）在現行計分板已經存在，不重做。對戰分配機的「每輪可選計分方式」由後續 change `add-round-scoring-mode` 處理，該 change 依賴本 change。

## What Changes

- 賽前設定新增「計分方式」：發球得分（side-out，預設）／落地得分（rally）。與比賽形式、先發球方、目標分數一樣，只在 `setup` 階段可改，`playing`／`finished` 鎖定；重置與 Undo 後保留。
- 落地得分制的計分規則：
  - 不論哪一方發球，贏得該球的一方 +1 分，並取得（或保有）發球權。
  - 雙打沒有一發／二發，也沒有 0-0-2 起手。
  - 目標分數沿用既有的 11／15／21，仍為贏 2 分、不設上限。
  - 致勝分不要求在發球時取得（不採 freeze）。
  - 發球位置沿用「發球方分數偶數右場、奇數左場」。
- 落地得分制下的畫面：
  - 發球指示只顯示左／右場，不顯示發球員編號（雙打亦同）。
  - 不顯示換發提示：既有規則是「得分時不跳提示」，落地得分制每一球都有人得分，換發由分數變色與發球指示移到另一隊表達。
  - 隊伍面板名稱行的「15 分制」改為「落地 15 分制」，專注模式下也看得出計分方式；發球得分制的文字不變。
- 錄影字幕：落地得分制的雙打字幕不帶發球員編號。
- 既有資料相容：計分方式欄位帶預設值（發球得分），欄位加入前寫入 localStorage 與雲端的計分板狀態讀回後照舊視為發球得分制，不會被判為損壞而清除；不需要資料庫 migration。
- 綁定對戰場次（從對戰分配機進入）的計分板在本 change **維持發球得分制**、不提供切換入口。
- 不新增「失誤／換發」按鈕：現行操作是按贏球那一方的「贏這球+」，系統已自動判斷得分、換發球員或 side-out。

## Capabilities

### New Capabilities

（無）

### Modified Capabilities

- `scoreboard`：既有「計分規則 — Traditional Side-Out」限定在發球得分制下適用；新增落地得分制的計分規則、計分方式的設定與鎖定、設定控制項、發球指示與提示、可見性、欄位向後相容、英文呈現與版面等 Requirement。
- `scoreboard-recording`：「比分字幕檔」的第二行在落地得分制雙打時不含發球員編號。

`pickball-core`、`i18n`、`user-data-sync` 的 Requirement 不變（新欄位帶預設值、文案依既有 i18n 規則新增）。

## Impact

- 核心套件 `packages/pickball-core/src/scoreboard/`：`types.ts`（狀態 schema、`MatchSettings`、Action）、`rules.ts`（`applyRallyResult` 依計分方式分流）、`reducer.ts`（`createInitialState`、`settingsOf`、`SET_SCORING_MODE`）。
- 前端 `nextjs-pickball/`：`components/scoreboard/`（`ScoreboardSetup.tsx`、`TeamPanel.tsx`、`Scoreboard.tsx` 的接線）、`lib/scoreboard/recording/captions.ts`、`messages/zh-TW.json` 與 `en.json`；單元測試與 E2E（清單見 design「既有測試檔變動清單」）。
- 後端 `hono-pickball/`：產品程式碼不改（`PUT /api/scoreboard/current` 以核心的 `ScoreboardStateSchema` 驗證並把整份狀態存成 JSON）；只在 `test/scoreboard-current.test.ts` 新增測試。
- 部署順序：zod 預設會丟掉不認識的欄位，若前端先上線而後端仍是舊版，雲端存回的狀態會失去計分方式、重新整理後退回發球得分制。既有規定「先 hono-pickball 後 nextjs-pickball」必須照做。
- 英文用語：「rally scoring」「side-out scoring」須在 design 的「新增翻譯用語」列出，合併時追加到術語表。
- 對戰分配機、歷史紀錄、積分：本 change 不受影響。

## 使用者裁決（2026-12-08）

1. 對戰分配機也要能選落地得分制 → 另開 `add-round-scoring-mode`，本 change 只做獨立計分板。
2. 致勝分不限定在發球時取得（不採 freeze）。
3. 雙打發球位置沿用「發球方分數偶數右場、奇數左場」。
4. 目標分數沿用 11／15／21。
5. 落地得分制不顯示換發提示（依 coordinator 建議）。
