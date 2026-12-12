# 球聚現場與快速改善 P1～P7 執行手冊（runbook）

> 給接手的 coordinator agent。來源是 2026-12-10 的點子盤點（20 項），使用者選定其中 7 項：
> 「小而快」四項（原編號 #20、#10、#15、#19）與「現場最有感」三項（#1、#2、#4）。
>
> 本檔沿用 `docs/i18n-runbook-l1-l9.md` 的流程與教訓，以下各節**直接引用、不重抄**：
> 「verify 規則」「模型規定」「執行模式」「每開一個新 change 的標準流程」「Leader prompt 模板」「教訓」1～18；
> 教訓 19～27 見 `docs/followup-runbook-f1-f4.md`，28～32 見 `docs/scoring-mode-runbook-c1-c3.md`。
> 凡本檔各段落與「狀態快照」牴觸者，一律以「狀態快照」為準。
>
> **每完成一個 change（合併、封存、刪分支，或中斷）就把狀態寫回本檔並 commit**；跨 session 唯一的狀態來源就是本檔。
> 全部完成後依「歸檔不刪除」慣例搬到 `docs/` 並於頁首標註。

## 狀態快照（最後更新 2026-12-12）

| 項目 | 值 |
|---|---|
| 開工 | **已開工**：使用者 2026-12-10 以 /goal 明示「幫我按照這份runbook 一路做到完」，依序 P1 → P7，一次只開一個 |
| 已完成 | P1 `spec-purpose-backfill`（2026-12-10，`3ce367f0`；依使用者裁決直接編輯 Purpose 段落，未開 change）；**P0 `windows-test-compat`**（2026-12-10，合併 `d0f1d88e`、封存 `13189b6e`）；**P2 `scoreboard-wake-lock`**（2026-12-12，合併 `9241c624`，封存 commit 見下方 P2 各棒紀錄；tasks 6.10 真機驗收待使用者）；**P3 `quiz-review-links`**（2026-12-12，合併 `a8c7019c`、封存 `40878912`）；**P4 `preflight-script`**（2026-12-12，合併 `76c619f8`）；P5 `session-rest-baseline`、P6 `roster-roll-call-paste`、**P7 `live-board-share`**（2026-12-12，合併 `d2619027`，新相依 `uqr@0.1.3`） |
| 進行中 | **P1～P7 全部完成並封存**；P7 `live-board-share`（合併 `d2619027`、封存 `2026-12-12-live-board-share`）。待使用者：P2 tasks 6.10 真機驗收、刪遠端分支 `change/scoreboard-wake-lock`、決定 push（全程未 push）、依 README 套用遠端 migration `0005` |
| 裁決 | **D1～D6 已全數裁決（2026-12-10）：使用者原話「都照你建議」**，六項皆採 coordinator 建議欄，定案內容見「使用者裁決（D1～D6）」。P1～P7 已無裁決阻擋 |
| `main` | 比 `origin/main`（`8cbb4228`）多的 commit 全程未 push（GitHub 的 `main` 是本機 `main` 的祖先，push 會是 fast-forward）；2026-12-12 起在 Linux 雲端容器上繼續，origin 已設為 `ketyykes/hono-nextjs-pickball` |
| push | 沿用前批：全程不 push，停在 push 前交給使用者 |
| E2E 時機 | 沿用 2026-12-05 指示：E2E 只在合併前跑一次全瀏覽器 gate，實作期間不跑 |
| Windows 上的 gate | **coordinator 2026-12-10 裁定（使用者可改判）**：這台機器上的全瀏覽器 gate 以「除 WebKit 已知失敗 10 個之外全綠」為準；跑法（`--workers=2`、404 頁測試排最後）見「環境紀錄」與 root `CLAUDE.md`「Windows 開發機」的 E2E 一點 |

## 使用者裁決（D1～D6）

**2026-12-10 使用者裁決：「都照你建議」。** 下表「coordinator 建議」欄即為定案內容，各 change propose 時照此寫入 proposal／design，不再重問。
實作中若發現某項建議做不到或有新的事實與之牴觸，停下來回報，不自行改判。

| 代號 | 影響 | 問題 | coordinator 建議（＝定案） |
|---|---|---|---|
| D1 | P5 | **休息次數怎麼歸零、晚到者從哪裡起算**。① 「開新球聚」是否只歸零 `restCount`（保留評分與 `gamesPlayed`）？② 恢復出場／球聚中途新增的人，`restCount` 起算值取在場者的最大值、中位數還是最小值？③ 同休息次數時「評分高者優先」的 tie-break 要不要一起檢討？ | ① 只歸零 `restCount`，並清掉目前回合（歷史不動）；② 取在場者**最小值**（不插隊也不被餓死；最大值等於讓晚到者插到最前面）；③ 本批不動，另列後續候選 |
| D2 | P7 | **唯讀看板公開哪些資料**。看板不需登入即可看，會露出參賽者姓名（第三方個資）。① 顯示姓名＋色塊，還是可選擇遮蔽？② 連結有效期（建議 12 小時自動失效＋可手動撤銷）？③ 是否顯示比分與評分？④ 訪客（未登入、資料只在 LocalStorage）是否支援？ | ① 顯示姓名與色塊，不顯示評分；② 12 小時＋手動撤銷；③ 顯示已完成場次比分；④ 不支援，只限雲端模式 |
| D3 | P7 | 更新方式：輪詢（建議 10 秒，頁面不可見時暫停）或 Durable Objects 推播 | 本批只做輪詢；Durable Objects 列後續候選（會動到 `wrangler.jsonc` 與 CF 方案） |
| D4 | P3 | 是否一併做「只重考錯題」 | 做；與連回指南同屬結果頁，拆開反而要改兩次同一元件 |
| D5 | P4 | preflight 腳本是否包含 E2E（第 6 步）與 preview（第 7 步）。E2E 全瀏覽器在本機約數十分鐘 | 預設跑 1～5 步；`--full` 才加 E2E 與 preview |
| D6 | 全批 | **本機環境已從 macOS 換成 Windows**（Git Bash＋PowerShell）。前批硬規則中的雙鎖（`/tmp/lock-fast.sh`、`heavy.py`）、APFS 複本對照 `main`（`cp -cR`）、`lsof`／`ps aux` 診斷都是 macOS 專用。另外「不用 git worktree、apply 在主 repo 切 `change/<id>` 分支」與 schema `tdd-subagent-worktree` 的 worktree 隔離相反，是否沿用？ | 雙鎖與 APFS 複本在 Windows 作廢：重負載指令改為「一次只跑一個、前景執行」；對照 `main` 改用 `git worktree add` 到 repo 外的暫存目錄（僅供對照、不在其中實作）。「不用 worktree 實作、切 `change/<id>` 分支」照舊沿用 |

## 沿用的使用者硬規則

見 `docs/followup-runbook-f1-f4.md`「沿用的使用者硬規則」1～10。本批的適用狀況：

- 照舊適用：1（verify 全部處理、最多四輪；critical 依 C 批裁決可再多兩輪，仍不解就記錄並停下交回使用者）、2（不 push、不碰遠端 CF）、3（secret 不入庫、commit 不加 footer）、4（每次 Agent 帶 `model`，不用 fable／haiku 實作）、5（不用 worktree 實作）、7（只 kill 路徑含本 repo 的 PID）、8（不改主 spec）、10（改既有測試檔逐檔列入 design）。
- **依 D6 作廢並改寫**：6（雙鎖）改為「重負載指令（E2E、build、preview、全套單元測試）一次只跑一個、前景執行」；9（APFS 複本）改為「對照 `main` 用 `git worktree add <repo 外的暫存目錄> main`，只供對照、不在其中實作，用完 `git worktree remove`」。診斷殘留 process 改用 Windows 可用的指令（如 `netstat -ano`、`Get-Process`），仍只 kill 路徑含本 repo 的 PID。
- P7 新增一條：**不得為了驗證看板而在遠端建立任何資源**；D1 migration 只跑 `--local`，遠端套用寫進 README「正式站上線步驟」由使用者執行。

## 整批完成判準

1. P1～P7 依「各 change 清單」的順序各自合併（`--no-ff`）、封存並刪分支；每個 change 的 verify 各輪數字記在「各棒紀錄」。
2. 每個 change 合併前 gate 全綠（偶發失敗依教訓 26 對照 `main` 後才可判定非迴歸）。在這台 Windows 機器上，「全綠」指除 WebKit 已知失敗 10 個（P0 gate 查明為 Playwright 的 Windows 版 WebKit crash，見「各棒紀錄」P0）之外全綠；負載造成的逾時須以較少 workers 重跑到通過才算。
3. `main` 品質基線只增不減：單元測試檔數／測試數 ≥ 起點加上各 change 宣告的增量；tsc 三段 exit 0；lint 0 errors、warning 不多於起點；`DO_NOT_TRACK=1 openspec validate --all --strict` 0 ERROR、WARNING 不多於起點；封存後動到的主 spec 以 root `CLAUDE.md` 的 python 計數法回報「無重複」。
4. 交付物（各自以 E2E 或指定方式驗收）：
   - P1：11 份主 spec 的 Purpose 不再是「TBD」。
   - P2：未開錄影時，計分進行中螢幕不會自動鎖定；瀏覽器不支援時畫面無錯誤。
   - P3：測驗結果頁每一題錯題可連到指南對應段落；可只重考錯題。
   - P4：`pnpm preflight` 一個指令跑完檢查並在第一個失敗處停下。
   - P5：連續多次球聚後，新加入與晚到的人不會連續多輪無法上場；可開新球聚。
   - P6：貼上接龍文字可一次完成點名。
   - P7：未登入的手機開啟分享連結可看到本輪對戰，主持人產生新一輪後看板在一個輪詢週期內更新；撤銷後連結失效。
5. 不變條件：未觸及的頁面中英文可見文字逐字不變；P1～P6 無新相依（`git diff <起點> -- pnpm-lock.yaml '**/package.json'` 只有 P4 的兩行 script：`preflight` 與 `test:scripts`；2026-12-10 coordinator 依 P4 propose 結果由一行更正為兩行）。P7 若需新相依（例如 QR code 產生）須在 design 列出並說明為何不自繪。

起點基線（2026-12-10 於 `main@3ce367f0` 實測，Windows、LF 取出後）：tsc 三段 exit 0；lint 0 errors／3 warnings；
核心 13 檔／36 測試全過；**前端 259 檔／1620 測試，1 個失敗**；**後端 29 檔／244 測試，3～6 個逾時失敗（每次數量不同）**；
E2E `--list` 1144 tests in 53 files；`validate --all --strict` 0 ERROR／150 WARNING（P1 之前為 161）。
兩類失敗都是這台 Windows 機器特有、與產品程式無關，由 P0 處理；**P0 合併後的數字才是後續各棒的比較基準**，屆時回填。
**P0 合併後的基準（2026-12-10，`main@13189b6e`；後續各棒以此比較）**：tsc 三段 exit 0；lint 0 errors／3 warnings；
前端 259 檔／1620 測試全過；後端 29 檔／244 測試全過（偶發 `bad port` 的那次不計，見 root `CLAUDE.md`）；核心 13 檔／36 測試全過；
E2E `--list` 1144 tests in 53 files；`validate --specs --strict` 0 ERROR／150 WARNING；`dev-workflow` 34 條 Requirement／86 個 Scenario。
E2E 在這台機器上的基準（passed／skipped／failed）：chromium 198／0／0、firefox 185／13／0、webkit 180／13／5、mobile-chrome 195／3／0、
mobile-safari 180／13／5、user-data 53／0／0、recording 12／0／0、i18n 89／0／0，合計 1144。webkit 與 mobile-safari 的 5 個失敗是同一組已知失敗。

## 各 change 清單

**執行順序：P1（已完成）→ P0 → P2 → P3 → P4 → P5 → P6 → P7。** 原順序為建議值：先做不受裁決阻擋的小項，累積 Windows 環境下的 gate 經驗，再做三個大項。一次只開一個。

| 代號 | change id（暫定） | 原編號 | 規模 | 相關裁決（皆已定案） | 主要影響面 |
|---|---|---|---|---|---|
| P1 | `spec-purpose-backfill` | #20 | S | —（**已完成**） | 只改 spec |
| P0 | `windows-test-compat` | —（2026-12-10 開工後新增） | S | — | 測試與測試設定、`dev-workflow` |
| P2 | `scoreboard-wake-lock` | #10 | S | — | 前端、`scoreboard` |
| P3 | `quiz-review-links` | #15 | S | D4 | 前端、`quiz` |
| P4 | `preflight-script` | #19 | S | D5、D6 | root 工具、`dev-workflow` |
| P5 | `session-rest-baseline` | #1 | M | D1 | 核心、前端、後端 |
| P6 | `roster-roll-call-paste` | #2 | S～M | — | 前端（可能含核心） |
| P7 | `live-board-share` | #4 | L | D2、D3 | 後端（D1 migration、公開路由）、前端新頁 |

### P0 `windows-test-compat`（2026-12-10 開工後新增，排在 P2 之前）

- **為什麼插隊**：量起點基線時發現 `main` 在這台 Windows 機器上本來就紅，不先修就無法判斷後續各棒有無迴歸。
  使用者 2026-12-10 已被告知此項為 runbook 外新增（未表示反對；若使用者否決，改為每次對照 `main` 的失敗清單）。
- **現況**：
  1. 前端 `nextjs-pickball/components/guide/client-data-imports.test.ts`：以 `node:path` 的 `join`／`relative` 組出路徑後與寫死的正斜線字串比對，Windows 得到 `components\guide\TocBar.tsx` 而失敗。
  2. 後端 `hono-pickball/test/{expected-user-guard,local-import,matchmaker-slots}.test.ts`：逐路由驗證的 it 在本機（i5-8300H 四核）超過 vitest 預設 5 秒逾時，每次失敗數量不同（3～6 個）。
  3. 換行符號：全域 `core.autocrlf=true` 會把 1917 個檔案取出成 CRLF，使讀原始碼的守門測試失敗（如 `TeamPanel.contract.test.ts`）。目前只以本機 repo 設定繞過，repo 內沒有 `.gitattributes`，新的 Windows clone 會再踩到。
- **做法**：只改測試、測試設定與 repo 設定檔，不動產品程式。① 測試內的路徑正規化為正斜線，並盤點其他以路徑字串比對的測試；② 實測後端各測試在本機的耗時，於後端 vitest 設定層調整逾時上限；③ 新增 `.gitattributes` 固定以 LF 取出。
- **TDD**：三項都是測試基礎設施。失敗的測試早已存在（環境造成的紅燈），不屬於「先寫失敗測試」；tasks 誠實標註，不得偽造紅燈。
- **delta spec**：`dev-workflow` ADDED（單元測試須可在 Windows 執行之類）。
- **gate**：本棒的全瀏覽器 gate 同時是 Windows 上的 E2E 基線；E2E 若有 Windows 特有失敗，先記錄並回報，是否併入本棒由 coordinator 判斷。

### P1 `spec-purpose-backfill`（只改 spec）

- **現況**：`api-connectivity`、`data-transfer`、`dev-workflow`、`i18n`、`match-stage`、`pickball-core`、`player-stats`、`scoreboard-recording`、`site-not-found`、`user-data-sync`、`visual-export` 共 11 份主 spec 的 `## Purpose` 仍是「TBD - created by archiving change …. Update Purpose after archive.」。
- **做法**：開一個只含 spec 的 change。propose 時先確認 openspec delta 能否表達 Purpose 的修改（delta 以 Requirement 為單位）；若不能，寫明替代做法交使用者裁決，**不得直接編輯主 spec**。
- **TDD**：無程式碼，不適用（design 寫明）。
- **驗收**：`grep -c "^TBD" openspec/specs/*/spec.md` 全為 0；strict WARNING 不增加；每份 Purpose 的內容由該 capability 的現行 Requirement 歸納，不加入 spec 沒寫的承諾。

### P2 `scoreboard-wake-lock`

- **現況**：螢幕常亮只在錄影時申請（`nextjs-pickball/hooks/useRecordingSession.ts`；規格在 `scoreboard-recording`「螢幕常亮」）。一般計分時手機會自動鎖屏。計分狀態為 `setup`／`playing`／`finished`（`packages/pickball-core/src/scoreboard/types.ts:5`）。
- **做法**：`status === "playing"` 且頁面可見時申請 `navigator.wakeLock.request("screen")`，回到可見時重新申請，離開 `playing` 或卸載時釋放；不支援或被拒時靜默降級。
- **注意**：與錄影的 wake lock 並存時不可互相釋放掉對方的鎖（兩者各自持有 sentinel）；design 要寫明兩者的關係，以及是否抽共用 hook（抽的話會改到 `useRecordingSession.ts` 與其測試，逐檔列入 design）。
- **delta spec**：`scoreboard` ADDED 一條；若抽共用 hook 而改動錄影行為的描述，`scoreboard-recording` 補 MODIFIED。
- **TDD**：真紅燈（hook 的申請、重新申請、釋放、降級）。E2E 只能驗「不拋錯」，真機行為依 `dev-workflow`「錄影 E2E」同一原則不以 Playwright 驗，改列手動驗收（iPhone Safari、Android Chrome 各一次，結果記入各棒紀錄）。

### P3 `quiz-review-links`（D4）

- **現況**：結果頁只有一個回首頁連結（`nextjs-pickball/components/quiz/ResultScreen.tsx:47`）。題目 id 有主題前綴（`court-`、`serve-`、`score-`、`foul-` 等，`nextjs-pickball/data/quiz/questions.ts`）；指南錨點為 `court`、`serve`、`scoring`、`fouls`、`kitchen` 等（`nextjs-pickball/data/guide/tocItems.ts`）。
- **做法**：題目資料加上對應的指南錨點（propose 時確認用新欄位還是由 id 前綴推導；中英題庫須一致，`questions.en.test.ts` 已有逐題比對）。結果頁列出錯題，每題附「看規則」連結到 `/#<錨點>`（經 `@/i18n/navigation`）。依 D4 一併做「只重考錯題」。
- **文案**：新增文案照 root `CLAUDE.md`「新增使用者可見文案」五點；英文用語查術語表，沒有的列入 design「新增翻譯用語」。
- **delta spec**：`quiz`。
- **TDD**：真紅燈（錯題清單、連結目標、重考只含錯題）。另加一條資料守門測試：每題的錨點都存在於 `tocItems`。
- **apply／合併（2026-12-12，Linux 雲端容器）**：巢狀 leader 無 Agent 工具（BLOCKED），改由 coordinator 兼 leader 直接派 Implementer（sonnet）、Stage 1（sonnet）、Stage 2／Final（opus），皆 effort high；A～E 五組各 Stage 1 PASS、Stage 2 APPROVED，Final APPROVED。真紅燈 5 處（含 1 個 regression guard 標註）。verify 第 1 輪 0／1／3（WARNING 為結果頁多一層 `<div>`，改 Fragment），第 2 輪 0／0／0。
- **gate**：chromium 201、firefox 186／13 skipped、webkit 187／13、mobile-chrome 197／3、mobile-safari 184／13、user-data、recording、i18n、404 段皆綠；既有測試 9 個因負載失敗（字型下載中止的 console error、逾時），重啟 dev server 後 `--workers=1` 全過（未以同負載對照 `main`）；新 3 個 E2E 全過，`elementFromPoint` 斷言成立。與 `main` 的 22 頁文字只差測驗隨機題與 tour 計數器。preview 四路徑 200。
- **合併與封存**：`--no-ff` 合併 `a8c7019c`；封存 `40878912`（`+ 5, ~ 1`）；`validate --specs --strict` 0 ERROR／150 WARNING，`quiz` 17／60、無重複；術語表追加四列。單元測試：前端 266 檔／1648、後端 29／244、核心 13／36；`--list` 1170／56；lint 0 errors／2 warnings（`main` 為 3，重構消掉 `useQuiz.ts` 一個）。
- 未做／後續：E2E 輔助函式（`setupConsoleMonitor`、`findQuestion` 等）在四支 quiz spec 重複，可日後抽 `tests/e2e/helpers/quiz.ts`；「只重考錯題」按下後焦點掉回 body（與「再試一次」一致，另案）。分支 `change/quiz-review-links` 保留在本機，尚未 push。

### P4 `preflight-script`（D5、D6）

- **現況**：README「部署前手動檢查清單」八步全靠手打；root scripts 只有 `dev`／`build`／`lint`／`typecheck`／`test` 系列。
- **做法**：root 新增 `pnpm preflight`，以 Node 腳本實作（不用 shell，Windows 與 macOS 皆可跑）：依序執行、第一個失敗即停、列出每步耗時與總結。依 D5，預設只跑第 1～5 步，`--full` 才含 E2E 與 preview（preview 自動 curl `/` 與 `/en` 並確認內容屬於本專案，見教訓 31）。
- **不做**：不加 git hook、不加 CI（「不使用 CI」是既定決策）。
- **delta spec**：`dev-workflow`「部署前品質門檻」MODIFIED 或 ADDED 一條；README 清單補一行說明腳本與手動步驟的對應，**手動清單保留**（腳本是輔助，不是取代）。
- **TDD**：腳本的步驟編排（順序、fail-fast、摘要）抽成可測的純函式走真紅燈；實際 spawn 的部分標為手動驗收。
- **apply／合併（2026-12-12，Linux 雲端容器）**：巢狀 leader 無 Agent 工具，coordinator 兼 leader 直派 Implementer（sonnet）／Stage 1（sonnet）／Stage 2、Final（opus），effort high。真紅燈 3 組＋Stage 2 後修正的 2 項；Stage 1 PASS、Stage 2 CHANGES_REQUESTED（2 必須修：SIGTERM／SIGHUP 收尾、第二次 Ctrl+C 孤兒程序，皆修正）、Final 程式 APPROVED。與 design 的差異集中記於 design「apply 偏離紀錄」。**偏離**：Stage 1／2 不逐組、改 A～E 實作完成後一次審查。
- **gate**：`node scripts/preflight.mjs --full`：第 1～5 步通過，第 6 步 E2E 1123 passed／42 skipped／5 failed（皆既有測試，負載或 404 後遺症），單 worker 重跑全過；第 7 步因 fail-fast 未執行，改以 `runPreviewStep` 單獨驗證（`/`、`/en` 皆 200 且標題相符、無殘留程序）。
- **合併與封存**：`--no-ff` 合併 `76c619f8`；封存 `+ 5`；`validate --specs --strict` 0 ERROR／150 WARNING，`dev-workflow` 39／109、無重複。無新增翻譯用語。
- 後續候選：「以 130 結束」經 `pnpm preflight` 包裝時外層為 0（pnpm 行為）；POSIX 上 Ctrl+Z／Ctrl+\ 對步驟子程序無作用；`runSteps` 對 `now`／回呼拋錯不捕捉。分支 `change/preflight-script` 保留在本機，尚未 push。

### P5 `session-rest-baseline`（D1）

- **現況**：候選排序為 `restCount` 遞減 → `rating` 遞減（`packages/pickball-core/src/matchmaker/candidates.ts:18`）。`restCount` 只在新增參賽者時設為 0（`nextjs-pickball/lib/matchmaker/roster.ts:99`），之後只在「產生新一輪」時對上一輪休息者 +1，暫停者不累加（`round-lifecycle`「休息次數於產生新一輪時結算」），沒有任何歸零途徑（重置名單會連評分一起清掉）。
- **問題**：長期使用同一份名單時，舊成員的 `restCount` 遠高於新成員與晚到者，後者要等到追平才輪得到，違反產品對「出場機會會輪轉」的承諾。
- **做法**（D1 已定案：只歸零 `restCount` 並清掉目前回合；起算值取在場者最小值；tie-break 不動）：
  1. 「開新球聚」操作：歸零所有人的 `restCount`、清掉目前回合；評分、`gamesPlayed`、歷史不動。需二次確認。
  2. 恢復出場與球聚中途新增時，`restCount` 以在場者的基準值起算（D1 決定取哪個統計量）。
  3. 雲端模式同步：後端的名單寫入與版本下限（`hono-pickball/src/matchmaker/version-floor.ts`）要涵蓋新操作；本機與雲端行為一致。
- **propose 前先做**：寫一支模擬（可放在 change 目錄，不進產品碼）重現現況的餓死情形並量化（例如 12 人、2 場雙打，3 人帶 `restCount=30`，新加入者要等幾輪），數字寫進 proposal 的 Why。
- **delta spec**：`round-lifecycle`、`player-roster`；`match-allocation` 的嚴格優先序**不改**（本 change 只改 `restCount` 的值怎麼來，不改排序規則）。若 propose 時發現必須動到排序，停下來回報。
- **TDD**：真紅燈。純邏輯放 `@pickball/core`；既有的 `nextjs-pickball/lib/matchmaker/*.test.ts` 留在原位（見 root `CLAUDE.md` 結構說明）。
- **注意**：E2E 種子若逐字比對儲存內容，行為改變會讓既有測試失敗（教訓 30），design 先列出受影響的 fixture。部署順序仍為先後端、後前端。

### P6 `roster-roll-call-paste`

- **現況**：名單已有 CSV 匯入與寫入前預覽（`nextjs-pickball/components/matchmaker/RosterCsvImportSection.tsx`、`nextjs-pickball/lib/matchmaker/roster-csv.ts`）；沒有從純文字點名的途徑。
- **做法**：
  1. 解析器（純函式）：吃 LINE 接龍文字，容忍編號格式（`1.`、`1、`、`１．`、`(1)`）、行首標題與空行、姓名後的備註（如「+1」「晚到」）。回傳姓名清單與無法辨識的行。
  2. 比對既有名單：完全相符者設為出場，名單內未出現者設為暫停，新名字列入「待新增」供勾選（評分用快速帶入的預設值）。同名、近似名（全半形、前後空白）如何處理在 design 明訂。
  3. 預覽後才寫入；取消則不動任何資料。雲端模式走既有的批次寫入端點，受其筆數上限約束。
- **依賴**：建議排在 P5 之後——P5 會定義「恢復出場時 `restCount` 的起算值」，點名會大量觸發恢復出場，兩者行為要一致。
- **文案**：同 P3。
- **delta spec**：`player-roster`（或 `data-transfer`，propose 時依既有 CSV 匯入的歸屬決定）。
- **TDD**：真紅燈，解析器的案例表先寫滿（至少涵蓋上述各種編號與備註格式）。

### P7 `live-board-share`（D2、D3；規模 L，propose 時評估是否拆成後端與前端兩個 change）

- **現況**：所有使用者資料端點都要求 session 與帳號標頭（`hono-pickball/src/auth/require-session.ts`、`require-expected-user.ts`）；沒有任何公開讀取的途徑。前端 `/api/*` 經 service binding 轉發。
- **做法**：
  1. 後端：D1 新表存分享 token（雜湊後儲存、所屬使用者、到期時間、撤銷時間）；需登入的建立／撤銷／查詢端點；一條**不需登入**的唯讀端點，以 token 取回目前回合的對戰、休息名單與下一輪順位（只輸出 D2 允許的欄位，另訂專用的輸出 schema，不可直接回傳內部資料列）。
  2. 前端：對戰頁加「分享看板」入口（產生連結與 QR code、撤銷）；新頁 `/[locale]/live/[token]` 唯讀顯示，輪詢更新（D3）。新頁要 `noindex`。
  3. 防濫用：token 長度與亂數來源、無效 token 一律同一種回應、公開端點的 body 與頻率限制（頻率限制若需 CF 側設定，寫進 README 由使用者設定）。
- **propose 前先做**：以 `/opsx:explore` 釐清 D2 的資料範圍與「下一輪順位」的定義（P5 的結果會影響它），結論寫回本檔。
- **依賴**：P5 封存之後（順位計算依賴 P5 的 `restCount` 語意）。
- **delta spec**：新 capability（暫名 `live-board`）＋ `backend-database`（新表）＋ `auth`（公開路由的例外）＋ `dev-workflow`／README（migration 與遠端步驟）。
- **TDD**：真紅燈。後端測試交 `hono-test-writer`；公開端點至少涵蓋：有效、過期、已撤銷、不存在、他人資料不外洩、輸出不含未允許的欄位。
- **上線**：需要遠端 D1 migration，屬使用者手動步驟；合併前把步驟與驗收寫進 README「正式站上線步驟」。部署順序先後端、後前端。

## 每個 change 的流程

照 `docs/i18n-runbook-l1-l9.md`「每開一個新 change 的標準流程」1～10，差異：

- 每個 change 以 `/opsx:propose`（或 `/opsx:ff`）產生 artifact 並 commit 進 `main` 後，才切 `change/<id>` 分支 apply。P5、P7 propose 前先 `/opsx:explore`。
- Leader prompt 用該檔模板，「本批硬規則」一節改為：新文案照 root `CLAUDE.md`「新增使用者可見文案」五點；其餘以該 change 的 `execution-plan.md`「派工單必帶」為準。
- preview：P2、P3、P5、P6、P7 動到頁面，在最終 HEAD 跑一次（受影響路徑兩語系 200）；P1、P4 不動產品頁面，可略過並寫明理由。
- 流程中提到雙鎖與 APFS 複本的步驟，一律改照「沿用的使用者硬規則」中依 D6 改寫的做法。

## 各棒紀錄

（每棒完成後依 C 批格式記錄：分支起點、leader commit 數、coordinator 獨立驗證數字、verify 各輪、gate、preview、合併與封存的 commit。）

### P1 `spec-purpose-backfill`（2026-12-10 完成）

- propose 前查證：openspec 的 delta 以 Requirement 為單位，無法修改 Purpose（`docs/followup-runbook-f1-f4.md`「不建議現在做」表亦有記載）。
  依本檔 P1「若不能，寫明替代做法交使用者裁決」停下詢問，**使用者 2026-12-10 選擇「破例直接改 Purpose」**：只改 11 份主 spec 的 `## Purpose` 段落，Requirement 一字不動，不開 change。
- 內容由各 capability 的現行 Requirement 歸納，並逐條以 grep 對照內文；三處初稿超出 spec 所述，已改回（`player-stats` 的輸入來源、`scoreboard-recording` 刪去「影片不上傳」、`site-not-found` 的導回連結）。
- commit `3ce367f0`（11 檔各 1 行）。`grep -c "^TBD" openspec/specs/*/spec.md` 全為 0；`validate --all --strict` 0 ERROR，WARNING 161 → 150。

### P2 `scoreboard-wake-lock`（2026-12-12 完成，真機驗收待使用者）

- 2026-12-10 由 opus agent（effort high）propose，coordinator 審過 delta spec 與 tasks 後 commit `0ba72c75`。`validate --strict` 通過；delta 只動 `scoreboard`，ADDED 4 條 Requirement／15 個 Scenario。
- 與本檔 P2 原寫法的兩處差異（coordinator 採納）：
  1. **不新增 hook，改為 `lib/scoreboard/screen-wake-lock.ts` 的 `holdScreenWakeLock()` 加 `Scoreboard.tsx` 內一個 effect**。原因：`hooks/hooksInventory.test.ts` 讀主 spec `pickleball-guide-page` 的 hooks 清單，在 `hooks/` 新增檔案會讓它從第一個 GREEN 紅到封存，或逼 apply 階段直接改主 spec（違反硬規則 8）。`useRecordingSession.ts` 與其測試零修改。
  2. **提示畫面取代計分畫面時（場次失效、雲端資料載入中）也不持有常亮**，與 `Scoreboard.tsx` 既有兩處早退對應。
- 預估：前端＋2 檔／＋11 it；E2E ＋1 檔／＋3 test（`--list` 1144→1159）；既有測試檔零修改；無新相依、無新文案。
- 真機驗收（iPhone Safari、Android Chrome）列為使用者手動驗收，不擋合併（tasks 6.10）。
- **apply**：分支起點 `b7be1356`（`main`），分支至 verify 收斂共 22 個 commit（含記錄 commit），產品範圍 6 檔（新增 4、修改 2：`screen-wake-lock.ts`、`Scoreboard.tsx`、兩個單元測試檔、一個 E2E spec、`nextjs-pickball/CLAUDE.md` 一行）；`hooks/`、翻譯檔、主 spec、後端、核心、lockfile 零修改。實作與審查由 sonnet Implementer／Stage 1、opus Stage 2／Final 完成（細節在封存的 tasks.md）。
- **獨立驗證**（最新 HEAD `da93ba1f`，coordinator 實跑）：tsc 三段 exit 0；lint 0 errors／3 warnings；前端 261 檔／1631 測試（起點 259／1620 ＋2／＋11）；後端 29／244、核心 13／36 與起點相同；build exit 0、路由表不變；`--list` 1159／54；`validate --specs --strict` 0 ERROR／150 WARNING。
- **verify**：兩輪 0／0／3 → 0／0／0，已收斂。第 1 輪三條 SUGGESTION 皆處置（S1 記入 Risks 與下方後續候選、S2 修 E2E 探針的噪音過濾、S3 修文件措辭）；第 2 輪另補第 1 輪沒做的獨立驗證。
- **gate**（Linux 容器，要求真正全綠、無已知失敗例外）：1159 個測試，chromium 199、firefox 186／13 skipped、webkit 184／13 skipped、mobile-chrome 196／3 skipped、mobile-safari 186／13 skipped、user-data 53、recording 12、i18n 80＋8、五瀏覽器 404 頁 10 全過；另有 3 個偶發失敗（webkit 2、i18n 1，皆不在本 change 檔案），各 `--repeat-each=5` 重跑全過。對照 `main`：22 個頁面的可見文字只有測驗首題（隨機）與 `/en/tour` 的捲動計數器數字不同。**未以同負載對照 `main` 重跑那 3 個偶發失敗**（如實註記）。
- **preview**：最終 HEAD 上 `/scoreboard`、`/en/scoreboard` 皆 200。
- **合併與封存**：`--no-ff` 合併 `9241c624`；封存 `scoreboard-wake-lock` → `archive/2026-12-12-scoreboard-wake-lock`（`+ 4`）；封存後 `scoreboard` 主 spec Requirement 33／Scenario 186、無重複；`validate --specs --strict` 0 ERROR／150 WARNING；分支 `change/scoreboard-wake-lock` 保留到使用者確認 push 之後再刪（刪除屬不可逆動作，先不做）。
- **待使用者**：tasks 6.10 的真機驗收（iPhone Safari、Android Chrome 各一次，四項；結果與機型、系統、瀏覽器版本請記回本段）。

### P0 `windows-test-compat`（2026-12-10 完成）

- 2026-12-10 由 opus agent（effort high）propose，coordinator 審過 delta spec 後 commit `83dc8e67`。delta 只動 `dev-workflow`，ADDED 4 條 Requirement／9 個 Scenario。
- 範圍：修改 `nextjs-pickball/components/guide/client-data-imports.test.ts`（路徑正規化）、`hono-pickball/vitest.config.ts`（`testTimeout: 30_000`）、root `CLAUDE.md`、`hono-pickball/CLAUDE.md`；新增 root `.gitattributes`。產品程式零修改。
- 盤點結論：其餘 17 個匯入 `node:path` 的測試檔都不需要改。`core.autocrlf=true` 來自 Git for Windows 的系統層設定（`C:/Program Files/Git/etc/gitconfig`），不是使用者的 global。
- TDD 標註：§2、§3 為「環境性紅燈的修正（非 TDD）」，§4 為「不適用 TDD」。後端全套在驗收段連跑兩次。
- **apply**：分支起點 `ff6ef06b`，分支 38 個 commit（leader opus、Implementer／Stage 1 sonnet、Stage 2／Final opus，皆 effort high），最終 HEAD `519fc537`。
- **範圍三次擴大**（皆 coordinator 裁定，已告知使用者可改判）：
  1. 核心套件 `vitest.config.ts` 也設 `testTimeout: 30_000`（模組邊界測試在外部負載下 9.6 秒逾時）。
  2. E2E 的 seed 與兩個 helper 改以 `process.execPath`＋JS 進入點啟動子程序（原本 `execFileSync("pnpm")` 在 Windows 上 `ENOENT`，globalSetup 0 個測試就失敗）；為此以 MODIFIED delta 修改主 spec「E2E 登入夾具」一句，接受 change 層級 `--strict` 多一則本文過長的 WARNING。
  3. root `CLAUDE.md`「Windows 開發機」新增 E2E 一點（gate 的發現，只加文件）。
- **最終改動**：18 檔（Impact 10 檔＋openspec 8 檔）。產品程式零修改；產品目錄下唯一變動是單元測試 `client-data-imports.test.ts`。delta：ADDED 7 條／15 個 Scenario＋MODIFIED 1 條。
- **單元測試與靜態檢查**（HEAD 上，單元測試數字在外部負載 100% 下取得）：tsc 三段 exit 0；lint 0 errors／3 warnings（68 秒）；前端 259／1620 全過（411 秒）；後端連跑三次為 29／244 全過、28／242＋1 個 `bad port` 啟動錯誤、29／244 全過；核心 13／36 全過。
- **verify**：第 1 輪 0／2／4、第 2 輪 0／0／3、第 3 輪 0／0／1，全數處理。第 3 輪的 1 項為單行措辭，修正後以 diff 確認，未跑第 4 輪。
- **gate（即 Windows 上的 E2E 基線）**：1144 個測試全部執行，沒有跳過。
  - 預設 4 workers：chromium 196 全過、user-data 53 全過；firefox 87 passed／96 failed、mobile-chrome 4 failed、recording 2 failed、webkit 與 mobile-safari 各 5 failed。
  - 負載類：firefox 以 `--workers=2` 重跑整段 183 passed／0 failed（12 分，比 4 workers 的 24.7 分快）；recording `--workers=2` 12 全過；mobile-chrome 4 個以 `--workers=1` 重跑全過。
  - **WebKit 已知失敗 10 個**：`match-stage.spec.ts:168`、`route-view-transition.spec.ts:38`／`:49`／`:79`、`tour.spec.ts:78`，在 webkit 與 mobile-safari 各一次；`--workers=1` 仍失敗（mobile-safari 的 `tour.spec.ts:78` 偶爾通過）。coordinator 以獨立腳本查證：Playwright 1.60.0 的 Windows 版 WebKit 在 client 端換頁後約一秒內 renderer crash，chromium 不會。不是產品錯誤，未在 P0 修。
  - i18n 81＋8 全過；五個瀏覽器的「全站 404 頁」10 個全過（404 相關測試排最後、`--workers=1`）。
  - 與 `main` 的對照：產品程式與 E2E spec 與 `main` 逐位元組相同（`git diff main --stat` 於相關目錄只有上述單元測試一檔），所以未另開 worktree 重跑 `main`。
  - 完整數字在封存的 `openspec/changes/archive/2026-12-10-windows-test-compat/tasks.md` 5.8。
- **preview**：未跑（產品與建置設定零變動）。
- **合併與封存**：`--no-ff` 合併 `d0f1d88e`；封存 `13189b6e`（`+ 7, ~ 1`）；封存後 `validate --specs --strict` 0 ERROR／150 WARNING，`dev-workflow` 34／86、無重複；分支已刪。

### P3 `quiz-review-links`（2026-12-12 完成）

- 2026-12-10 由 opus agent（effort high）propose，coordinator 審過回報後 commit。delta 只動 `quiz`：ADDED 5 條、MODIFIED 1 條（「測驗 UI 呈現」，原文寫「兩個行動按鈕」，有錯題時變三個）。
- 資料表示法：中英題庫新增必填欄位 `guideAnchor`，25 題逐題寫值（不從 id 前綴推導：7 題的前綴不是最貼切的段落，`equip` 一個前綴要分到三個段落）。守門測試確認錨點存在於兩語系的 `tocItems`。
- 重考規則：題目維持原作答順序、選項重新洗牌；分母為該輪題數；仍有錯題可再重考直到全對；「再試一次」維持重新抽 10 題。全對時結果頁與現況完全相同。
- coordinator 採納的兩項設計判斷（使用者未指定，若要改請告知）：① **「看規則」另開分頁**——測驗狀態只在記憶體，同分頁離開再回來會重新抽題，錯題回顧與重考都會消失；② `foul-04`→`serve`、`foul-03`→`fouls`、`equip-03`→`specs` 三題指南未直接寫到該規則，取最接近的段落。
- 預估：前端＋5 檔／＋17 it；E2E ＋2 檔／＋3 test（`--list` ＋11）；既有測試只改 `hooks/useQuiz.bank.test.ts`（測試題庫補必填欄位）。新增文案 5 個 key，新增翻譯用語 4 組（合併時追加到術語表）。
- 未決風險：錨點標題是否被 navbar＋目錄列遮住只能估算，以 E2E 驗收；gate 若失敗停下回報。

### P4 `preflight-script`（2026-12-12 完成）

- 2026-12-10 由 opus agent（effort high）propose，coordinator 抽查 delta spec 後 commit。delta 只動 `dev-workflow`，ADDED 5 條 Requirement／23 個 Scenario，無 MODIFIED。
- 設計：root `scripts/preflight.mjs`（進入點）、`preflight-process.mjs`（spawn、fetch、依 PID 收掉 process tree）、`preflight-lib.mjs`（純邏輯）；選項只有 `--full` 與 `--help`；結束碼 0／1／2／130。純邏輯以 Node 內建 `node:test` 測試（3 檔 19 個 it），新增 root script `test:scripts`，不串進 `pnpm test`、不新增相依。有一個 it 會讀 README 與腳本步驟逐字比對。
- coordinator 裁定：`package.json` 多兩行 script（已更正「整批完成判準」第 5 點）；其餘 Open Questions 列入「後續候選」。
- tasks 7.4 的 `pnpm preflight --full` 由 coordinator 於合併前執行一次，兼作該棒的全瀏覽器 gate。

### P5 `session-rest-baseline`（2026-12-12 完成）

- 2026-12-10 由 opus agent（effort high）explore＋propose，coordinator 審過回報後 commit。delta：`player-roster`（ADDED 1、MODIFIED 1「出場狀態切換」）、`round-lifecycle`（ADDED 5）、`match-stage`（ADDED 2）、`user-data-sync`（ADDED 1）；共 10 條 Requirement／38 個 Scenario。`match-allocation` 與 `candidates.ts`／`allocation.ts`／`round.ts` 零修改。
- **模擬結果**（`openspec/changes/session-rest-baseline/simulation/simulate.mjs`，直接載入核心的 `createRound`／`submitScore`；12 人、雙打 2 場）：
  - 現況：9 位老手 `restCount=30`、3 位新人為 0 時，新人要到**第 36 輪**才第一次上場。
  - 開新球聚後：新人第 1～3 輪即上場，前 12 輪上場數 8～9（老手 7～9）。
  - 只套用起算基準、不開新球聚，且老手次數不一（20～40）時：新人仍要等 4～8 輪——所以兩個機制都需要。
  - 第 8 輪後恢復出場：現況等 6～7 輪，新規則 1～4 輪。
- **定案規則**：
  - 起算值：`restBaseline` 為「排除本人與暫停者後，其餘人 `restCount` 的最小值」。新增參賽者取基準（無基準為 0）；恢復出場取 `max(本人, 基準)`，**只升不降**（模擬情境③：直接取最小值會讓短暫暫停的人被降回 0、多休 4 輪）；暫停時不變。不判定「球聚中途」，任何時刻同一規則。
  - 開新球聚清除：目前回合（連帶計時與重複迴避依據）、所有計分板分槽、所有參賽者（含暫停）的 `restCount`。保留：`rating`、`gamesPlayed`、`isActive`、歷史、獨立計分板、設定區目前顯示的本輪設定（只在當前頁面有效）。
  - 匯入路徑：CSV 匯入的新參賽者**套用**基準（CSV 沒有 `restCount` 欄位，等同一次新增多人）；JSON 還原、`POST /api/import`、`/api/import/append` 保留原值。
  - 雲端：新端點 `POST /api/matchmaker/new-session`（無 body、單一 batch：提高版本下限 → 刪分槽 → 刪回合 → 全部參賽者 `restCount=0` 且 `version+1`）。不需要 D1 migration。全部參賽者都遞增版本，是為了讓上一輪晚到的休息結算 PUT 一律 409，不會把歸零值蓋回去。
  - 純函式放新模組 `packages/pickball-core/src/matchmaker/rest-baseline.ts`。
- coordinator 對 Open Questions 的裁定：Q2（CSV 套用基準）採納；雲端開新球聚會讓另一台裝置正在編輯的參賽者收到 409 重新載入，接受；設定沿用只在當前頁面有效，列為已知限制；Q1、Q3 列入「後續候選」。
- 預估：核心＋2 檔／＋7 it、後端＋1 檔／＋4 it、前端＋9 檔／＋18 it；E2E ＋3 檔（`--list` ＋17）。既有測試只改 `packages/pickball-core/test/module-boundary.test.ts`（模組數 26→27）與 `hono-pickball/test/expected-user-guard.test.ts`（守衛樣本 16→17）。新增文案 6 個 key；新增翻譯用語：球聚＝session、開新球聚＝Start new session、休息次數＝rest count。
- 部署順序：先後端、再前端；順序弄反時雲端開新球聚得到 404、畫面顯示同步被拒，資料不變。
- **apply 結果**（merge 後封存為 `2026-12-12-session-rest-baseline`）：核心 15 檔／43 it、前端 275 檔／1667 it、後端 30 檔／250 it；`--list` 1187／59；lint 0 errors／2 warnings。A～G 七組合併為一次 Stage 1（PASS）與一次 Stage 2（CHANGES_REQUESTED，1 項必須修已以真紅燈修正：雲端開新球聚送達前產生本輪須以歸零名單選人；同時 `flush` 對未知命令改為窮盡檢查）、Final APPROVED；verify 第 1 輪 0 CRITICAL。偏離（審查合併、`notReady()` 守衛、20 分鐘取代 12 分鐘、5.1 紅燈為卡住型）記於 design「apply 偏離紀錄」。
- **gate**：全瀏覽器 E2E 首次實跑，3 個新增 E2E 檔全過；5 個既有測試在負載下失敗，重跑皆通過（未以同負載對照 `main`）。與 `main` 比對 22 頁文字，僅 `/matchmaker` 多開新球聚區塊。preview 四個路徑 200。
- 已知限制（接受）：待送期間 `recompute`／`resetIncompleteMatches` 預測仍用舊休息次數（僅畫面）；確認後焦點落到 body；等待回應期間新增者可能帶舊基準。

### P6 `roster-roll-call-paste`（2026-12-12 完成）

- 2026-12-10 由 opus agent（effort high）propose，coordinator 審過回報後 commit。delta 只動 `player-roster`，ADDED 6 條 Requirement／38 個 Scenario。前置條件：P0 與 P5 已合併封存。
- 解析器 `parseRollCall`（`nextjs-pickball/lib/matchmaker/roll-call.ts`，只在前端）：**只用結構規則、不比對任何中文關鍵字**（避免繞過寫死漢字守門）。有任一編號行就只取編號行，否則逐行取；支援半形／全形數字加標點、括號編號、圈號、keycap；`12/14`、`19:00` 不算編號。`+N` 記為未具名同行者數，不建立參賽者。上限 500 個名字。自擬樣本 S1～S11 為 RED 測試來源。
- 比對：沿用既有規則（trim 後全等）；名單內同名多人列「需要確認」、狀態不變；寫法相近的新名字預設不勾選。恢復出場者的起算值以「點名前後皆出場者」為基準，結果與名單順序無關；重貼同一段文字不產生任何變更。
- 入口在參賽者頁 header（資料頁沒有名單 store）；對話框先貼文字、再預覽（到場／未到附「設為暫停」開關／新名字逐一勾選／需要確認／同行者與空號／未採用的行）、確認才寫入。
- 雲端：**不新增端點**，依序走既有逐筆 PUT；非原子，但失敗可見且重貼收斂。
- coordinator 裁定（已寫入該 change 的 design Open Questions）：Q1 接受非原子；Q2 新名字預設性別「其他」、強度 3.00、顏色自動配；Q3 維持截斷規則（`歐陽 娜娜` 會截成 `歐陽`，預覽可見）；Q4 不記住開關狀態。
- 預估：前端＋5 檔／＋35 it；E2E ＋3 檔（`--list` ＋7）；既有測試檔零修改；新增文案 30 個 key；新增翻譯用語：接龍＝sign-up list、點名＝roll call、空號＝empty slot、未具名的同行者＝unnamed plus-one。
- **apply 結果**（merge 後封存為 `2026-12-12-roster-roll-call-paste`）：前端 281 檔／1706 it（＋6 檔／＋39 it）；`--list` 1194／62；lint 0 errors／2 warnings；核心、後端無改動。A～E 五組合併為一次 Stage 1（PASS）與一次 Stage 2（CHANGES_REQUESTED，2 項必須修皆以真紅燈修正：M1 相近的新名字預設不勾選、M2 重複的 similar 項），Final 與 verify 要求的 delta 本文矛盾已修並補 2 個 Scenario（delta 共 40 個）。
- **gate**：全瀏覽器 E2E 首次實跑，3 個新增 E2E 檔全過；2 個既有測試在負載或 404 頁首次編譯時失敗，重跑皆通過（未以同負載對照 `main`）。與 `main` 比對 22 頁文字，`/matchmaker/players` 只多一個按鈕。preview 四個路徑 200。
- 已知限制（接受，列入後續候選）：一行「數字＋空白」開頭的說明會使整份清單進入編號模式；寬鬆鍵不處理尾綴符號、引號、不可見字元與國旗；`+N` 位數無上限、頓號非分隔符、圈號只支援 ①～⑳；雲端重貼不是絕對不會重複新增；對話框焦點、關閉動畫與錯誤訊息關聯。細節見封存目錄 design「apply 偏離紀錄」。


### P7 `live-board-share`（2026-12-12 完成）

- 2026-12-10 由 opus agent（effort high）explore＋propose，coordinator 審過 design 的 D2～D5、D8、D9 後 commit。一個 change、不拆前後端。delta：新 capability `live-board`（10 條 Requirement／44 個 Scenario，含 Purpose）、`match-stage`（ADDED 2）、`user-data-sync`（ADDED 1）、`backend-database`（ADDED 1）、`i18n`（ADDED 1、MODIFIED 2）、`dev-workflow`（ADDED 1）。前置條件：P0 與 P5 已合併封存。
- **與本 runbook 原寫法不同之處**：看板網址不是 `/[locale]/live/[token]`，改為 **`/live#<分享碼>`**（分享碼放 fragment：不送到伺服器、不進 Referer 與 Worker log；頁面可維持靜態產出，不必動 middleware）。公開 API 為 `POST /api/live-board`、分享碼放 body。
- 資料模型：新表 `matchmaker_live_shares`（`user_id` 為主鍵、每位使用者至多一列；只存分享碼的 SHA-256 雜湊；建立即取代舊連結、撤銷為硬刪除；12 小時到期）。列入 `USER_DATA_TABLES`。需要 D1 migration（預期 `0005`），本機只跑 `--local`；**遠端 migration 由使用者依 README 執行**。
- 端點：主持人 `GET／POST／DELETE /api/matchmaker/live-share`（既有三道守衛；守衛樣本 17→20）；公開 `POST /api/live-board` 不建立 auth、不讀 cookie，auth 停用時同樣回統一回應。無效、格式錯、過期、已撤銷、被取代、body 過大一律回逐位元組相同的 `404 {"error":"LIVE_BOARD_UNAVAILABLE"}`；回應帶 `Cache-Control: no-store`、`X-Robots-Tag: noindex`、`Referrer-Policy: no-referrer`。
- 輸出白名單（核心 `projectLiveBoard` 逐欄位組出，strict zod schema）：到期時間、參賽者姓名與兩個色值（以看板內序號參照）、本輪場次（場地、狀態、隊伍、比分、勝方）、休息名單、下一輪預估。**不輸出**：任何形式的強度分數、`restCount` 數值、參賽者 id、性別、`gamesPlayed`、時間戳、主持人帳號資訊。以遞迴掃描鍵名與 rating 數值的測試守住（核心、後端、E2E 各一層）；看板另寫唯讀元件，不重用帶強度顯示的既有元件。
- 下一輪預估：與 `createRound` 相同的 `restCount` 遞減排序，同一層內依名單順序（不依強度，避免洩漏強度排名），每層標「優先上場／可能上場／可能繼續休息」；後端計算。
- 輪詢：10 秒、頁面不可見時暫停、失敗退避 20／40／60 秒、連結失效即停止。**負載估算**（Workers Free）：40 人看 3 小時約 43,200 次請求，約佔全帳號每日 100,000 次的 **43%**；D1 讀取約 121 萬列（每日 500 萬的 24%）。一天兩場大型球聚可能碰到 Free 方案上限。
- coordinator 裁定（已寫入該 change 的 design Open Questions）：QR code 採新相依 `uqr@0.1.3`（MIT、零相依、gzip 約 7.8 KB、無 install script）；本 change 不加 rate limit；輪詢維持 10 秒；`POST /reset` 不撤銷分享；看板頁沿用全站 navbar。
- 預估：核心＋2 檔／＋9 it、後端＋4 檔／＋19 it、前端＋13 檔／＋19 it；E2E ＋2 檔（`--list` ＋15）。既有測試改三檔：`packages/pickball-core/test/module-boundary.test.ts`、`hono-pickball/test/expected-user-guard.test.ts`、`nextjs-pickball/app/[locale]/layout.metadata.test.ts`。兩份 `wrangler.jsonc`、`middleware.ts`、`playwright.config.ts` 都不改。
- **apply 結果**（merge 後封存為 `2026-12-12-live-board-share`）：核心 17 檔／53 it（＋2／＋10）、後端 34 檔／271 it（＋4／＋21）、前端 295 檔／1743 it（＋14／＋37，含 Stage 2 與 Final 修正追加）；`--list` 1209／64（＋15／＋2）；lint 0 errors／2 warnings；`validate --specs --strict` 0 ERROR／150 WARNING（與基線相同）；archive `+ 16, ~ 2`；`live-board` 主 spec 10 條 Requirement，六個受影響主 spec 皆無重複。migration `0005_matchmaker_live_shares`（只在本機 `--local` 套用）；build 路由表 `/[locale]/live` 為 ●。
- **review**：Stage 1 無 MUST-FIX（2 SHOULD：剩餘時間 `expired` 以修 delta 處理、CLAUDE.md 範圍放行）；Stage 2 有 1 MUST-FIX 與 5 SHOULD，皆以真紅燈或 regression guard 處理：看板「更新於」伺服器時區（M1）、休息名單與隊內順序可反推強度排名（S1，改依名單順序；**場地序為已接受的剩餘風險**）、建立在途關閉對話框分享碼遺失（S2）、過期後仍顯示連結（S5）、損壞資料列整個看板 500（S3，補測試、不改行為）、輪詢器競態補 guard（S4）；Final 審查 0 MUST-FIX、4 SHOULD（401 未 `refresh()`、不足 1 分鐘到期視窗、換帳號殘留、追加測試登記）皆已修；verify 第 1 輪 0 CRITICAL、6 WARNING 全為文件回填，已處理。
- **gate**：全瀏覽器 E2E 首次實跑，2 個新增看板 E2E 檔全過；firefox 1 個既有測試（`player-roster.spec.ts:111`）在負載下失敗，`--workers=1` 重跑通過（未以同負載對照 `main`）。與 `main` 比對 22 頁文字，僅預期的無關差異。preview：兩語系 `/`、`/matchmaker`、`/live` 皆 200；公開端點經 Next 轉發後 404 且帶 `no-store`、`no-referrer`、`noindex`。
- **偏離**：B、C、D 組 RED＋GREEN 同一次派工（Stop hook 擋 tsc 失敗）；A 組多一個修正假分享碼長度的 `test:` commit；E 組在 GREEN commit 內修了自己 RED 測試的計時算術；剩餘時間 Scenario 的 `expired` 是 RED 後規格修正，非紅燈；`a369bada` 未逐 task 拆 commit。
- **已知限制／後續候選**：場地序可反推強度大致高低（已接受）；公開端點一列損壞即整個看板 500；`NextUpSection` 名額為 0 時文案略不精確；`user-data-sync`「預期帳號守衛」主 spec 本文仍寫「13 條」（可另開整理 change）；公開端點 rate limit 與 Durable Objects 推播仍為後續候選。
- **使用者待辦**：依 README「正式站上線步驟」第 2 步對遠端 D1 套用 `0005`（先後端、再前端），再跑第 5 步 `POST /api/live-board` curl 驗收；push 與遠端分支清理由使用者決定。
- 合併後須由使用者手動執行：遠端 migration → push → 確認先部署 hono-pickball 再部署 nextjs-pickball → README 的 `curl POST /api/live-board` 驗收（應回 404 `LIVE_BOARD_UNAVAILABLE`；回 500 表示遠端 migration 未套用）。

### 環境紀錄（2026-12-12，Linux 雲端容器）

- 容器內沒有 `main` 分支，以 runbook 紀錄的 `b7be1356` 在本機建立；origin 設為 GitHub repo，GitHub 的 `main`（`8cbb4228`）是它的祖先。
- 需自備：`pnpm install --frozen-lockfile`、`playwright install chromium firefox webkit`（容器擋 `playwright.download.prss.microsoft.com`，需在環境允許 `cdn.playwright.dev`）、`npm i -g @fission-ai/openspec@2.3.0`、`hono-pickball/.dev.vars`（隨機 secret 與測試帳號密碼）、`db:migrate:local` 與 `db:seed:local`。wrangler／Next 的遙測主機被擋（無害，設 `WRANGLER_SEND_METRICS=false` 可減少雜訊）。
- gate 跑法沿用下方 Windows 的順序與 `--workers=2`，4 核 15 GB 的容器上全程約 50 分鐘（chromium 6.7、firefox 8.4、webkit 8.6、mobile-chrome 6.3、mobile-safari 9.6、user-data 3.8、recording 0.8、i18n 2.2＋0.4、404 0.6 分鐘），沒有出現 Windows 的 WebKit 全面失敗與 firefox 逾時。

### 環境紀錄（2026-12-10）

- 本機首次設定：建立 `hono-pickball/.dev.vars`（gitignore 內，`BETTER_AUTH_SECRET` 與測試帳號密碼為隨機產生）、`pnpm --filter ./hono-pickball db:migrate:local`（0000～0004）、`db:seed:local`、`playwright install chromium firefox webkit`。
- E2E 第一次嘗試（chromium）在 `config.webServer` 等待 120 秒逾時：當時另一個專案 `video-studio` 的 Remotion 算圖佔滿 CPU（數十個 process、100%），後端 `/api/health` 回應要 5～45 秒。非本 repo 的 process 依硬規則 7 不處理；重負載工作暫緩到負載下降。Windows 上的 E2E 基線尚未取得。
- **Windows 上跑 gate 的作法**（P0 實測可行，後續各棒照做；要點已寫進 root `CLAUDE.md`）：
  1. 手動先起兩個 dev server（背景）：`pnpm dev:api`，再清 `nextjs-pickball/.next` 後 `pnpm dev:web`。首頁若回 500（Google Fonts 錯誤，四次乾淨啟動遇到兩次），停掉、清 `.next` 再起。
  2. 預熱中英各 10 個正常路由與 `/api/health`，確認 `next dev` 閒置 CPU 約 0% 才開跑。**不要請求不存在的網址。**
  3. 每段指令：`PLAYWRIGHT_HTML_OPEN=never pnpm --filter ./nextjs-pickball exec playwright test --reporter=line --project=<p> --workers=2 …`，一次一個。
     五個瀏覽器 project 加 `--grep-invert "全站 404 頁"`；`i18n` 加 `--grep-invert "404 頁|關閉 JavaScript 時切換鈕仍指向|/en/no-such-page"`；`user-data`、`recording` 不必排除。
  4. 最後才跑 404 相關：`--project=i18n --workers=1 --grep "<同上樣式>"`（8 個），再跑五個瀏覽器的 `--workers=1 --grep "全站 404 頁"`（10 個）。
  5. 跑完收掉自己啟動的 dev server（依 PID 以 `taskkill //PID <啟動器> //T //F`）；下一輪前一定重啟並清 `.next`。
  6. 預估時間：chromium、webkit、mobile-chrome 各約 11 分，firefox 12 分，mobile-safari 約 11～16 分，user-data 4.5 分，recording 1 分，i18n 3 分，404 兩段共 2 分；全程約 1 小時多。
- **`next dev` 在回應不存在的網址後失控**（`main` 上既有，未修）：編譯 `app/global-not-found.tsx` 後持續佔用一半以上的 CPU、記憶體每分鐘約增 0.3 GB，直接 `pnpm test:e2e` 會因此中途大量逾時。強制結束後的 `.next` 快取可能壞掉（巢狀路由回 404）。
- globalSetup 的 seed 偶發 `fetch failed`（約 20 次 1 次），重跑即可。

## 後續候選（不在本批範圍）

- **計分板螢幕常亮：申請在途時快速「隱藏→可見」可能暫時不持有**（P2 verify 第 1 輪 S1）：`holdScreenWakeLock` 防重入，原申請若因頁面曾隱藏而被拒，要等下一次 `visibilitychange` 才補申請。與 `hooks/useRecordingSession.ts` 同一寫法、非新退步；若修，兩處一起評估讓重試語意一致（P2 design D2 與 Risks）。
- **錄影改呼叫 `holdScreenWakeLock` 並加失敗回呼**：等錄影本身有其他改動時再評估（P2 design D2）。
- 點子盤點其餘 13 項（語音播報、比分更正、規劃試算器、搭檔偏好、評分走勢與拍檔分析、戰報圖、藍牙翻頁器計分、賽後得分走勢、錄影精華標記、唱報練習器、帳號刪除與隱私權頁、後端公開網址收斂、演算法與評分模型健檢）。
- 公開看板端點的 rate limit（Workers Rate Limiting binding，需改後端 `wrangler.jsonc` 兩段與 README；P7 design D9）；以及看板改用 Durable Objects／WebSocket 推播（D3）。
- `user-data-sync`「使用者資料請求的預期帳號守衛」主 spec 本文仍寫「13 條」「五條以外每一條」，P5、P7 都以 ADDED 補充；可另開文件整理 change 統一更新（P7 design Open Question 4）。
- **休息結算晚一輪**（P5 模擬發現，P5 design Open Question Q1）：第 N 輪選人時看不到第 N−1 輪的休息（`restCount` 在產生下一輪時才 +1），同一組人會連休兩輪；這是 P5 新規則下仍剩 3～4 輪等待的主因。修正要改 `createRound` 的結算時機，屬 `round-lifecycle` 既有 Requirement 的行為變更，建議另開 change。
- 休息名單顯示的「休息 N 次」在恢復出場或新加入者身上會是基準值而非實際休息次數，是否改稱呼（P5 design Q3）。
- 開新球聚後設定區的本輪設定只在當前頁面沿用，重新整理即回預設；要持久化需新增儲存 key（P5 已知限制）。
- P4 propose 發現、不在 P4 範圍內處理的三項（P4 design Open Questions）：① README 清單第 2 步 `pnpm -r exec tsc --noEmit` 不含 `hono-pickball/test` 與核心 `test/` 的型別，preflight 照 README 執行、未自行加步驟；② README 第 7 步 curl 範例重複寫了 `-o /dev/null`；③ README 常用指令表 `pnpm test:e2e` 寫「5 個 browser project＋user-data」，實際共 8 個 project。另：root `pnpm test` 不串接 `test:scripts`（工具腳本測試要另外跑），是否要串由使用者決定。
- Node 版本與專案要求不符（教訓 35）：是否要讓 pnpm 也跑在 22.22.2，由使用者決定。
- 同休息次數時「評分高者優先」的 tie-break 是否對新手不利（D1 第 ③ 點）。
- 看板以 Durable Objects 推播取代輪詢（D3）。
- 已開著的計分板頁不會隨本輪設定自動更新（C 批遺留）。
- **`next dev` 在回應不存在的網址後失控**（P0 gate 發現）：影響 `pnpm test:e2e` 的直接執行與 P4 的 `preflight --full`。候選作法：升級 Next、評估拿掉 `experimental.globalNotFound`、或向上游回報；是否只發生在 Windows 尚未驗證。
- **Windows 上 WebKit 的 10 個已知失敗**（P0 gate 發現）：是否在 spec 檔對 Windows＋WebKit 加條件式 skip（會改變測試涵蓋範圍），或等 Playwright 更新後再測，由使用者決定。
- 是否在 `playwright.config.ts` 依核心數調低本機 workers（目前只以 CLI 旗標 `--workers=2` 處理，並記在 `CLAUDE.md`）。
- 乾淨啟動偶發 `next/font/google` 錯誤使全站回 500（樣本少，未寫進 `CLAUDE.md`）。
- `hono-pickball/scripts/` 不在任何 tsconfig 的檢查範圍（P0 §4b 發現）。

## 教訓

沿用前三份手冊的教訓 1～32。本批新增的從 33 起編號。

33. **Windows 上先確認換行符號**（2026-12-10）：全域 `core.autocrlf=true` 會把檔案取出成 CRLF，讀原始碼的守門測試（剝註解的 regex 等）會失敗。本機已設 `git config core.autocrlf false`、`core.eol lf` 並重新取出（`git ls-files --eol` 應全為 `i/lf w/lf`）。不得改回。P0 會以 `.gitattributes` 固定。
34. **Windows 上 pnpm 指令一律在 repo 內執行**（2026-12-10，P2 propose 發現）：在 repo 外的 cwd 執行 `pnpm --dir …`，corepack 會換成 pnpm 12.9.1 並以 `ERR_PNPM_BAD_PM_VERSION` 失敗。每個指令以 `cd C:/Users/user/Desktop/project/hono-nextjs-pickball && …` 開頭。
35. **pnpm 實際跑在 Node v24.15.0**（2026-12-10）：專案要求 22.22.2，pnpm 印 `Unsupported engine` 警告（`node -v` 在 Git Bash 顯示 22.22.2，兩者不同）。目前未見實際問題，只記錄；若出現無法解釋的行為差異，先懷疑這裡。
36. **這台機器比原本的 Mac 慢很多**（i5-8300H 四核）：前端全套單元測試約 4～5 分鐘，後端 workerd 測試有逾時風險。重負載指令一次只跑一個；subagent 在跑時 coordinator 不同時跑全套測試，否則逾時數量會增加而誤判。
37. **重負載指令前先看 CPU**（2026-12-10）：這台機器會同時跑別的專案（實測 `video-studio` 的 Remotion 算圖）。CPU 滿載時 Playwright 的 webServer 會等到逾時、單檔 vitest 也要 1 分鐘。跑重負載前以 PowerShell 確認：`(Get-CimInstance Win32_Processor | Measure-Object LoadPercentage -Average).Average` 與非本 repo 的重負載 process 數；負載高就等，不殺別人的 process。
38. **Windows 上不經 shell 的子程序不要以 `pnpm` 為執行檔**（2026-12-10，P0）：`execFileSync("pnpm")` 只找 `.exe`；外層可能碰巧被 Volta 的 `pnpm.exe` 接住，內層仍 `ENOENT`。一律 `process.execPath`＋JS 進入點。
39. **E2E 失敗先分類再下結論**（2026-12-10，P0）：同一段失敗先以較少 workers 重跑（負載）、再以 `--workers=1` 單跑（可重現與否），仍失敗才往瀏覽器或平台查。firefox 的 96 個失敗全是負載；WebKit 的 5 個是 renderer crash，用獨立的 Playwright 腳本監聽 `page.on("crash")` 才看得出來，測試報告只顯示 `toHaveURL` 逾時。
40. **gate 期間不要讓 dev server 碰到不存在的網址**（2026-12-10，P0）：一碰就失控，後面的測試會連帶逾時而誤判。404 相關測試排最後；跑完就重啟 dev server。每段結束時記錄 `next dev` 的 CPU，可回頭判斷該段是否受影響。
41. **產品程式與 E2E spec 與 `main` 逐位元組相同時，可用 diff 取代重跑 `main`**（2026-12-10，P0）：教訓 26 的對照目的是排除迴歸；`git diff main --stat` 在產品與 spec 目錄為空即已證明。有產品改動的 change 不適用。
