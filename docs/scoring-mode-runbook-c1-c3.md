# 計分方式（落地得分制）C1～C3 執行手冊（runbook）

> **已歸檔（2026-12-08）**：C1、C2、C3 全部合併封存，全程未 push；本檔自 repo root 移至 `docs/`，僅供歷史查閱。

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
| 已完成 | C1 `add-rally-scoring-mode`（2026-12-08 合併 `904b05bb`、封存 `e0bc68e1`）；C2 `add-round-scoring-mode`（2026-12-08 合併 `1eca4877`、封存 `2d1200cd`）；C3 `align-setup-slot-with-round`（2026-12-08 合併 `6595320b`、封存 `6aa735d7`） |
| 進行中 | 無：整批完成，已歸檔至 `docs/` |
| push | 全程不 push，停在 push 前交給使用者 |
| E2E 時機 | 沿用 2026-12-05 指示：E2E 只在合併前跑一次全瀏覽器 gate，實作期間不跑 |

## 使用者裁決與指示

- 2026-12-08（explore／ff）：落地得分制的致勝分**不限定**在發球時取得（不採 freeze）；雙打發球場邊照提案（偶數右場、奇數左場）；目標分數沿用 11／15／21；對戰分配機也要能選每輪計分方式（C2）；落地得分制不顯示換發提示。
- 2026-12-08：既有缺口（進過計分板但未開打的槽不跟著本輪設定變）另開 C3 修正。
- 2026-12-08 /goal 原話：「做完這邊 記得要/opsx:verify 如果看到 critical suggestion warning 都幫我處理,不用一直無限循環尋求完美 但是critical 可以多處理兩次 做不到就幫我記錄下來」。
  - coordinator 解讀（推導，非原話）：沿用「verify 規則」最多四輪；第四輪後仍有 **critical** 時，對該 critical **再多處理兩輪**（第五、六輪），仍不解就寫進 design「Verify 處置紀錄」與本檔，**不合併**並停下來回報使用者；warning／suggestion 四輪後未解者留紀錄照常合併。
- 2026-12-08 使用者原話：「那就回傳給我吧 我來決定」（回應「修不好的 critical 會卡住後面兩個 change」的提醒）：critical 多處理兩輪仍不解時，記錄後**不合併、停下來交回使用者裁決**，不自行跳過或改走其他 change。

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

### C1 `add-rally-scoring-mode`（2026-12-08 完成）

- 分支起點 `main@98e124af`；opus leader 25 個 commit（到 `d51339ed`），tasks 1.1～9.5 全勾；Stage 1／2 與 Final 全 PASS（細節見封存 tasks 9.5）。
- coordinator 獨立驗證：tsc 三段 exit 0、lint 0／3、前端 257／1564、後端 29／242、核心 13／36（＋2 檔／＋22、＋2、不變）、build 路由表不變、無相依變動。
- verify：第 1 輪 critical 0／warning 2／suggestion 3 → 7 個修正 commit（含新 E2E「計分方式下拉展開時不被 navbar 遮擋」，`--list` 1095）；第 2 輪 0／0／1 → `88cb563d` 修正；收斂。
- gate（HEAD `88cb563d`）：i18n 88 ×2、chromium 189、firefox 176＋13s、mobile-chrome 186＋3s、user-data 50、recording 12；webkit、mobile-safari 各分 4 片 43＋5s／39＋8s／47／47 全過（分 3 片時第 3 片 visual-export 逾時，見教訓 29）。
- preview：opennext build 成功，7 條路徑 200；落地得分打兩球後重新整理保留、對方持發，console 0 錯誤。
- 合併 `904b05bb` → 複驗同上全過 → 封存（scoreboard ＋8／~4、scoreboard-recording ~1），strict 封存前後 0 ERROR／161 WARNING、兩主 spec 無重複 → 術語表「C1 追加」三項 → `e0bc68e1`、刪分支。
- C2 起點基線：前端 257／1564、後端 29／242、核心 13／36；`--list` 1095（C2 environment 寫的 →1111 是以 1090 為底，leader 在 §1 依實測重算）。

### C2 `add-round-scoring-mode`（2026-12-08 完成）

- 分支起點 `main@95150c85`；opus leader 32 個 commit（到 `bc508afb`），Final ⚠️ APPROVED WITH MINORS（無 Critical／Important）。
- coordinator 獨立驗證：tsc 三段 exit 0、lint 0／3、前端 257／1587→（verify 後）1589、後端 29／244、核心 13／36、build 路由表不變。
- verify：第 1 輪 0／1／4（W1 setScoringMode 不配碼缺 pickball-core delta → 補 MODIFIED；S1 補兩個 regression guard 等）→ 第 2 輪 0／2／2（三個 ADDED Scenario 與主 spec 重名 → 改名；主 spec「七個操作」→ round-lifecycle、user-data-sync 補 MODIFIED）→ 第 3 輪 0／0／1（MODIFIED 漏帶區塊尾 `---` → coordinator 補回）；收斂。修正輪在 /tmp 複本模擬封存確認 161 WARNING、無重複。
- gate（HEAD `fe6070b8`）：五個瀏覽器 project 共同失敗 `player-stats.spec.ts:543`（逐字比對回合儲存，種子缺 `scoringMode` 被正規化回寫）→ `c15700bc` 只補該 fixture，重跑 40／40；mobile-chrome `route-view-transition.spec.ts:79` 偶發，分支與 main 隔離各 30／30，判定環境性。其餘全過（webkit／mobile-safari 分 4 片）。
- preview（:8796）：7 條路徑 200；落地得分產生本輪 → 計分板「本輪落地 11 分制」→ 打兩球 → 回對戰頁計分方式鎖定並顯示原因；console 0 錯誤。
- 合併 `1eca4877` → 複驗全過 → 封存（＋10／~5，含 pickball-core、user-data-sync 各 ~1）→ strict 前後 0／161、五份主 spec 無重複 → 術語表「C2 追加」→ `2d1200cd`、刪分支。
- 交給使用者：`packages/pickball-core/CLAUDE.md:46` 的錯誤碼例外描述與新的 pickball-core 主 spec 不一致；2026-12-09 使用者決定修改，已補上 `setScoringMode` 這類設定類失敗。
- C3 起點基線：前端 257／1589、後端 29／244、核心 13／36；`--list` 1116。

### C3 `align-setup-slot-with-round`（2026-12-08 完成）

- 分支起點 `main@a2b514a0`；opus leader 實作（A／B／C 三組，Stage 1／2 全 APPROVED），Final APPROVED，Important 1 項（`nextjs-pickball/CLAUDE.md` 場地卡片雲端入口敘述過時）交 coordinator。
- coordinator 獨立驗證：tsc 三段 exit 0、lint 0／3、前端 258／1602、後端 29／244、核心 13／36、build 路由表與 main 相同。
- verify：第 1 輪 0／1／5（W1 即 Final 的 Important → coordinator `1dff094b` 更新 `nextjs-pickball/CLAUDE.md:119`；S1～S5 含補 1 個 regression guard）→ 第 2 輪 0／0／2（CLAUDE.md 入口敘述補 unauthorized 顯示錯誤與分槽已不存在仍導向、overview 規模 → `54a03f7c`）；收斂。
- gate（HEAD `b3ad6af2`，其後只改文件）：i18n 89 ×2、chromium 194、firefox 181＋13s、mobile-chrome 191＋3s、user-data 51、recording 12；webkit 1 失敗、mobile-safari 12 失敗，全為 page 建立／`beforeEach` 逾時，發生於負載 40～52（其他 session 的全碟 `bfs` 與 Spotlight）→ 負載 < 20 後隔離重跑五檔（webkit 10／10、mobile-safari 52／52）全綠，判定環境因素（見教訓 32）。5.1 兩個新 test 在六個 project 皆過。
- preview（:8796）：7 條路徑 200；產生本輪 → 進計分板「本輪 11 分制」→ 返回改 15 分、落地得分 → 再進同一場「本輪落地 15 分制」；console 0 錯誤。
- 合併 `6595320b` → 複驗全過（build 首次因 Google 字型下載暫時失敗，重跑成功）→ 封存（match-stage ＋1／~2、round-lifecycle ＋1／~1）→ strict 前後 0／161、兩主 spec 無重複 → 無新增翻譯用語 → `6aa735d7`、刪分支。
- 整批終點：前端 258／1602、後端 29／244、核心 13／36（起點 255／1542、29／240、13／36）；E2E `--list` 1122；自起點 `0f8b19f8` 起 `pnpm-lock.yaml` 與 `package.json` 無變動。

## 後續候選（不在本批範圍）

- 已開著的計分板頁不會隨本輪設定自動更新；不經對戰頁入口（瀏覽器下一頁、直接輸入網址）不會對齊（C3 proposal「已知限制」）。

## 教訓

沿用 `docs/i18n-runbook-l1-l9.md`「教訓」1～18 與 `docs/followup-runbook-f1-f4.md`「教訓」19～27。另加：

28. **`/tmp/heavy-lock.sh` 重開機後消失**（2026-12-08）：開工前 `ls /tmp/lock-fast.sh /tmp/heavy-lock.sh`，缺了就依記憶重建（mkdir 鎖 `/tmp/heavy-compute.lock`，owner／note／since 三檔，`acquire`／`release`／`status`，超過 2 小時視為過期）。
29. **WebKit 系 project 超過約 64 條要改分 4 片**（2026-12-08 C1）：C1 加測試後 webkit、mobile-safari 各 189 條，分 3 片時第 3 片 63 條的 `visual-export.spec.ts` 出現 `page.goto` 逾時，單獨跑該檔全過；改分 4 片全過。`/tmp/c-gate.sh` 之後的 webkit／mobile-safari 一律分 4 片；單片重跑用 `WARM=1 /tmp/c-one.sh <name> <run> --project=<p> --shard=<i>/4`。背景同時跑多片會把 load 推到 100 以上並被記憶體不足停掉，改前景逐片跑。
30. **E2E 種子缺新欄位時，逐字比對儲存內容的測試會失敗**（2026-12-08 C2）：`player-stats.spec.ts`「瀏覽統計頁不改動任何持久化資料」要求種子已是 schema 正規化形狀；schema 新增帶預設值的欄位後，hydrate 回寫會補上欄位。新增 schema 欄位的 change 要在 design 列出這類 fixture（`grep -rn "逐字相同" tests/e2e`）。
31. **preview 的埠可能被別的專案佔用**（2026-12-08 C2）：:8790 曾被 family-location 的 mock server 佔住，curl 照樣回 200 而誤判。啟動 preview 前先 `lsof -i :<port>`，並以頁面內容（如 `curl … | grep -c 計分方式`）確認打到的是本專案；改用 :8796。
32. **gate 期間被其他 process 推高負載時，大量逾時不代表迴歸**（2026-12-08 C3）：mobile-safari 第 1 片在負載 40～52 時 10 個 test 全在 page 建立或 `beforeEach` 逾時、耗時 41.9 分鐘（平常約 3 分鐘）；來源是其他 session 的全碟 `bfs` 與 Spotlight，不屬本 repo、依規則不 kill。等負載 < 20 後以 `/tmp/c-one.sh` 只重跑失敗檔即全綠。另：合併後複驗的 `pnpm build` 可能因 Google 字型下載暫時失敗（`Error while requesting resource`／`Module not found` 指向 `noto_sans_tc`），清 `.next` 重跑即可。
