# 計分方式（落地得分制）C1～C3 執行手冊（runbook）

> 給接手的 coordinator agent。本檔沿用 `docs/i18n-runbook-l1-l9.md` 的流程與教訓，以下各節**直接引用、不重抄**：
> 「verify 規則」「模型規定」「執行模式」（含雙鎖）「每開一個新 change 的標準流程」「Leader prompt 模板」「教訓」；
> 硬規則與教訓 19～27 見 `docs/followup-runbook-f1-f4.md`「沿用的使用者硬規則」「教訓」。
> 凡本檔各段落與「狀態快照」牴觸者，一律以「狀態快照」為準。
>
> **每完成一個 change（合併、封存、刪分支，或中斷）就把狀態寫回本檔並 commit**；跨 session 唯一的狀態來源就是本檔。
> 全部完成後依「歸檔不刪除」慣例搬到 `docs/` 並於頁首標註。

## 狀態快照（最後更新 2026-12-08）

| 項目 | 值 |
|---|---|
| 開工 | **已開工**：使用者 2026-12-08 以 /goal 明示「照以下順序 add-rally-scoring-mode → add-round-scoring-mode → align-setup-slot-with-round，每個都要等前一個合併封存後才能 apply」 |
| 已完成 | 無 |
| 進行中 | C1 `add-rally-scoring-mode`：準備開分支 |
| push | 全程不 push，停在 push 前交給使用者 |
| E2E 時機 | 沿用 2026-12-05 指示：E2E 只在合併前跑一次全瀏覽器 gate，實作期間不跑 |

## 使用者裁決與指示

- 2026-12-08（explore／ff）：落地得分制的致勝分**不限定**在發球時取得（不採 freeze）；雙打發球場邊照提案（偶數右場、奇數左場）；目標分數沿用 11／15／21；對戰分配機也要能選每輪計分方式（C2）；落地得分制不顯示換發提示。
- 2026-12-08：既有缺口（進過計分板但未開打的槽不跟著本輪設定變）另開 C3 修正。
- 2026-12-08 /goal 原話：「做完這邊 記得要/opsx:verify 如果看到 critical suggestion warning 都幫我處理,不用一直無限循環尋求完美 但是critical 可以多處理兩次 做不到就幫我記錄下來」。
  - coordinator 解讀（推導，非原話）：沿用「verify 規則」最多四輪；第四輪後仍有 **critical** 時，對該 critical **再多處理兩輪**（第五、六輪），仍不解就寫進 design「Verify 處置紀錄」與本檔，**不合併**並停下來回報使用者；warning／suggestion 四輪後未解者留紀錄照常合併。

## 沿用的使用者硬規則

見 `docs/followup-runbook-f1-f4.md`「沿用的使用者硬規則」1～10，全數適用（不 push、不碰遠端 CF、commit 不加 footer、每次 Agent 帶 `model` 且不用 fable／haiku 實作、不用 worktree、雙鎖、只 kill 本 repo PID、不改主 spec、對照 main 用 APFS 複本、改到既有測試檔要逐檔列入 design）。

## 整批完成判準

1. C1、C2、C3 依序各自合併（`--no-ff`）、封存並刪分支；每個 change 的 verify 各輪數字記在「各棒紀錄」。
2. 每個 change 合併前 gate 全綠（偶發失敗依教訓 26 對照 main 後才可判定非迴歸）。
3. `main` 品質基線只增不減（起點見下）：單元測試檔數／測試數 ≥ 起點加上各 change 宣告的增量；tsc 三段 exit 0；lint 0 errors、warning 不多於 3；`DO_NOT_TRACK=1 openspec validate --all --strict` 0 ERROR、WARNING 不多於 161；封存後動到的主 spec 以 root `CLAUDE.md` 的 python 計數法回報「無重複」。
4. 交付物：獨立計分板可選落地得分制（C1 E2E）；對戰頁可選每輪計分方式且綁定計分板依之計分（C2 E2E）；進過未開打的計分板後改本輪設定再進入會採用新設定（C3 E2E，本機與登入各一）。
5. 不變條件：發球得分制的計分行為與畫面不變（既有 scoreboard 單元與 E2E 全過）；無新相依（`git diff <起點> -- pnpm-lock.yaml '**/package.json'` 為空）。

起點基線（2026-12-07 V1 合併後，`main@0f8b19f8`，來源 `docs/followup-runbook-f1-f4.md` V1 紀錄；C1 的 1.1 會在 `2d891585` 實測回填）：
前端 255 檔／1542 測試、後端 29／240、核心 13／36；E2E `--list` 1058 tests in 53 files（2026-12-08 實測）；tsc 三段 exit 0；lint 0／3；strict 0 ERROR／161 WARNING。

## 各 change 清單（嚴格序列）

| 代號 | change id | 依賴 | 規模（各自 environment.md） |
|---|---|---|---|
| C1 | `add-rally-scoring-mode` | — | 前端＋2 檔／＋22 it、後端＋2 it；`--list` 1058→1090 |
| C2 | `add-round-scoring-mode` | C1 封存 | 前端＋23 it、後端＋2 it、19 個既有測試／fixture 檔各補一行；`--list` →1111 |
| C3 | `align-setup-slot-with-round` | C2 封存 | 前端＋1 檔／＋12 it；`--list` →1117 |

- 每個 change 的 artifact 已於 2026-12-08 propose 完成並 commit 進 `main`；apply 前由 leader 在 tasks §1 對齊實際的 `main`（前一個 change 合併後的介面）。
- C2、C3 的 MODIFIED Requirement 以 propose 時的主 spec 複製；前一個 change 封存後若主 spec 同一條已被改動，leader 在 §1 比對並重新產生該區塊（C3 tasks 1.2 已寫明）。
- 部署順序提醒（不在本批執行）：C1、C2 都要求先部署 `hono-pickball` 再部署前端。

## 每個 change 的流程

照 `docs/i18n-runbook-l1-l9.md`「每開一個新 change 的標準流程」1～10，差異：

- Leader prompt 用該檔「Leader prompt 模板」，但「本批（雙語系）硬規則」一節改為：新文案照 root `CLAUDE.md`「新增使用者可見文案」五點；
  其餘派工單必帶條目以該 change 的 `execution-plan.md`「派工單必帶」為準（已逐條寫好）。
- 標準流程第 4 步 build 後的路由表與 preview curl 矩陣：C1、C2 動到計分板／對戰頁，preview 在最終 HEAD 跑一次（首頁、`/scoreboard`、`/matchmaker` 兩語系 200）；C3 只改前端互動邏輯，路由表不變時可略過 preview，並寫明理由。
- verify：依上方「使用者裁決與指示」的 critical 多兩輪規則。

## 各棒紀錄

（尚無）

## 後續候選（不在本批範圍）

- 已開著的計分板頁不會隨本輪設定自動更新；不經對戰頁入口（瀏覽器下一頁、直接輸入網址）不會對齊（C3 proposal「已知限制」）。

## 教訓

沿用 `docs/i18n-runbook-l1-l9.md`「教訓」1～18 與 `docs/followup-runbook-f1-f4.md`「教訓」19～27。另加：

28. **`/tmp/heavy-lock.sh` 重開機後消失**（2026-12-08）：開工前 `ls /tmp/lock-fast.sh /tmp/heavy-lock.sh`，缺了就依記憶重建（mkdir 鎖 `/tmp/heavy-compute.lock`，owner／note／since 三檔，`acquire`／`release`／`status`，超過 2 小時視為過期）。
