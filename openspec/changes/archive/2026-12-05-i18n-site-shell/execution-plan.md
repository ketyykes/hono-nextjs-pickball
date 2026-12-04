<!--
This file is a mandatory schema output; the apply phase reads it to dispatch
subagents and assign models.
-->

# Execution Plan: i18n-site-shell

## Mode

`subagent-driven`

本 change 分五組實作，依序各派一個全新 Implementer，逐 task commit（`test:`（RED）、`feat:`（GREEN）、`refactor:`、`docs:`）：

| 組 | tasks | 內容 |
|---|---|---|
| A | §2 | `next-intl/server` 全域替身、`onError`、`i18n/page-metadata.ts` |
| B | §3 | 六個頁面的 `generateMetadata`、3 個既有 metadata 測試、metadata E2E（只寫） |
| C | §4 | navbar 與帳號入口、合併重複匯入、navbar E2E（只寫） |
| D | §5 | 登入頁、登入頁巢狀 provider、login E2E（只寫） |
| E | §6 | `syncStatusMessageKey`、`tests/zh-text/sync-status.ts`、10 個既有測試改 import、matchmaker／scoreboard 巢狀 provider、sync 與 namespaces E2E（只寫） |
| F | §9 | OpenNext 預產頁快取（L1 迴歸修正，coordinator 2026-12-05 裁定追加）：`open-next.config.ts`、`open-next.config.test.ts`、`nextjs-pickball/CLAUDE.md` 的 OpenNext 段 |

每組完成後跑 Stage 1 → Stage 2；五組都完成後，再由 Final Code Review 一次看完整個 diff。§1、§7、§8 由 leader 自己執行（8.9、8.10 由 coordinator）。
**不用 git worktree**：在主 repo 的 `change/i18n-site-shell` 分支上依序進行，**不可並行**（五組都會改 `messages/*.json`、`i18n/client-namespaces.ts` 或允許清單，且共用同一個工作樹）。順序為 A → B → C → D → E（F 於 8.7 之後追加，同樣在主 repo 分支上進行）。
新模組或新匯出的 RED 是型別錯誤；同一組內 RED → GREEN MUST 連續完成，組結束時 `tsc` 必須 exit 0（Stop hook 會擋主 worktree）。
**E2E 只寫不跑**：各組的 E2E task 只以 `tsc` 與 `playwright test --list` 驗收；Implementer、Reviewer、leader 在 §8.9 之前皆 SHALL NOT 執行 `playwright test`。

## Per-task contract

subagent 不繼承主對話 context。派工時 MUST **逐字貼進 prompt**：

1. **tasks.md 該組完整文字**，連同檔頭全部說明（TDD 規則、E2E 只寫不跑、雙鎖、`.next` 清除、Stop hook、允許清單、標註、範圍、授權改動）。
2. **test-plan.md 對應列**（五欄一字不改）＋檔頭全部說明＋相關指令驗收：
   - A：`dev-workflow`「server 端翻譯 API 的測試替身」「翻譯替身遇缺少的翻譯即失敗」全部列；`i18n`「各頁 metadata 依語系產生」中 `page-metadata.test.ts` 兩列；C3
   - B：`i18n`「各頁 metadata 依語系產生」全部列；`auth`「本機測試帳號登入頁」第一列；`api-connectivity` 全部列；`site-not-found`「全站未匹配路由顯示中文 404 頁」前兩列；`quiz`、`scoreboard` 全部列；C11
   - C：`site-navbar` 全部列；`i18n`「client 元件只收到所需的 namespace」第二列；C11
   - D：`auth` 全部列；`i18n`「client 元件只收到所需的 namespace」第二列（`login` 範圍）；C11
   - E：`i18n`「非 React 模組以翻譯 key 回傳使用者文案」「client 元件只收到所需的 namespace」全部列；`user-data-sync` 全部列；`dev-workflow`「既有測試的中文比對來源」全部列；C9、C11、C12
3. **相關 spec 片段**（`specs/<capability>/spec.md`，含全部 Scenario）：
   - A：`dev-workflow` 全文；`i18n`「各頁 metadata 依語系產生」
   - B：`i18n`「各頁 metadata 依語系產生」；`auth`「本機測試帳號登入頁」；`api-connectivity` 全文；`site-not-found` 全文；`quiz` 全文；`scoreboard` 全文
   - C：`site-navbar` 全文；`i18n`「client 元件只收到所需的 namespace」
   - D：`auth` 全文；`i18n`「client 元件只收到所需的 namespace」
   - E：`user-data-sync` 全文；`i18n`「非 React 模組以翻譯 key 回傳使用者文案」「client 元件只收到所需的 namespace」；`dev-workflow`「既有測試的中文比對來源」
4. **相關 design 片段**：
   - 全組：Context（含盤點表）、「namespace 與 key」（文案表）、「TDD 的紅燈來源」、「E2E 與執行時機」、「既有測試檔變動清單」、Risks 全文、tasks 1.3 的查證結論
   - A：「server 端翻譯替身與 `onError`」「各頁 metadata 經 `i18n/page-metadata.ts` 依語系產生」
   - B：「各頁 metadata 經 `i18n/page-metadata.ts` 依語系產生」
   - C：「navbar 英文連結的窄螢幕字級」「合併重複匯入」「client namespace 範圍與巢狀 provider」
   - D：「client namespace 範圍與巢狀 provider」
   - E：「非 React 模組回傳翻譯 key（＋參數），由元件層翻譯——可照抄的範式」「既有測試以 `tests/zh-text/<模組檔名>.ts` 取得中文比對值」「client namespace 範圍與巢狀 provider」
5. **既有介面與範本**（全文貼上）：
   - A：`nextjs-pickball/tests/setup.ts`、`tests/i18n-mock.ts`、`tests/i18n-mock.test.tsx`、`messages/*.json`、`global.d.ts`
   - B：`app/[locale]/{login,scoreboard,tour,quiz,health}/page.tsx`、`app/[locale]/not-found.tsx`、三個既有 metadata 測試、`app/[locale]/layout.tsx`（`generateMetadata` 範例）、`i18n/hardcoded-han-allowlist.ts`、`tests/cjk.ts`、A 組的 `i18n/page-metadata.ts`
   - C：`components/layout/{SiteNavbar,AccountEntry,navItemStyles}.tsx`、`SiteNavbar.test.tsx`、`AccountEntry` 既有測試、`components/matchmaker/MatchmakerTabs.tsx`、`i18n/client-namespaces.ts`、`tests/e2e/specs/navbar-account-entry.spec.ts`、`tests/e2e/specs/navbar-rwd.spec.ts`
   - D：`components/auth/LoginForm.tsx`、`LoginForm.test.tsx`、`LoginForm.locale.test.tsx`、`app/[locale]/login/page.tsx`、`app/site-document.tsx`（巢狀 provider 範例）、`i18n/pick-messages.ts`
   - E：`lib/sync/sync-status.ts`、`sync-status.test.ts`、`components/sync/*`、`app/[locale]/matchmaker/layout.tsx`、`app/[locale]/scoreboard/page.tsx`、10 個既有測試檔的 import 區段、`tests/e2e/specs/data-pending.spec.ts`
6. **「不給你」清單**：其他組的 task、與本組無關的 capability spec、過去 change 的 artifact、overview.md、`i18n-runbook-l1-l9.md`（leader 依需要摘錄）、`openspec/changes/core-error-codes/`。缺 context 回報 `NEEDS_CONTEXT`。
7. **工作位置**：主 repo `/Users/m2_24gb/Desktop/project/nextjs-pickball`，分支 `change/i18n-site-shell`（environment.md）。
   禁止 `git worktree add`、切換分支、`git merge`、`git push`。

### 派工單必帶（逐條原樣貼進每一張派工單）

a. **指令裡禁止 `cd`，一律用絕對路徑**（`pnpm --dir <workspace 絕對路徑>`、`git -C <repo>`）。單檔 vitest：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <path>`（**`--run` 前不可加 `--`**；**不要用 `pnpm --dir <root> --filter ./<ws>`**）。
b. Implementer 交件前 MUST 自跑 mutation 並列出「幾次／改什麼／是否轉紅」。各組必做變異：
   - A：server 替身忽略傳入的 `locale`（一律用測試語系）；`getLocale` 寫死 `zh-TW`；拿掉 `onError`；`pageMetadata` 在沒有 description 時輸出 `description: undefined`；`extra` 不併入。對照組：替身內部改用具名函式，須維持綠。
   - B：`scoreboard` 的 `generateMetadata` 多回傳 `robots: undefined`；`login` 拿掉 `robots`；`tour` 改用 `quiz` namespace；`en.json` 的某個 `metaTitle` 混入中文；not-found 語系寫死 `zh-TW`。對照組：調整 import 順序，須維持綠。
   - C：英文 class 對中文也套用；`links.tour` 與 `links.quiz` 的 key 對調；`signedInAs` 不傳 `name`（應因 `onError` 轉紅）；允許清單加回 `components/layout/`（過期檢查應轉紅）。對照組：`NAV_LINKS` 改為具名常數陣列順序不變，須維持綠。
   - D：`invalidCredentials` 與 `failed` 的 key 對調；`LoginForm` 的送出鈕改用 `login` namespace 不存在的 key；`CLIENT_NAMESPACES.login` 拿掉 `account`（`messages.test.ts` 不會紅，屬 E2E 才抓得到——誠實記錄）。對照組：調整 JSX 內的 class 順序，須維持綠。
   - E：`STATUS_KEYS` 把 `load-failed` 對到 `loading`；`sync-status.ts` 改以值匯入 `zh-TW.json`（guard 應轉紅）；`tests/zh-text/sync-status.ts` 的 `LOCAL_FALLBACK_NOTICE` 改讀 `en.json`（既有測試應轉紅）；`zh-TW.json` 的 `sync.loadFailed` 改一個字（既有測試應轉紅）；`LocalFallbackBanner` 改用 `sync` namespace。對照組：`STATUS_KEYS` 改寫為 `switch`，須維持綠。
c. mutation harness 三重落地檢查：`src.count(old) == 1`、替換後 `new != old`、`git -C /Users/m2_24gb/Desktop/project/nextjs-pickball --no-pager diff --stat -- <file>` 有輸出；每次變異後還原並確認 `git status` 乾淨。單檔 vitest 輸出須含 `Test Files`。
d. Stage 2 Reviewer MUST 獨立再做 mutation，不採信 Implementer 自述。
e. 紅燈宣稱一律用 `git show <RED commit>^:<path>` 機械複驗（新模組在 RED 前不存在；修改既有檔時產品檔在 RED 前後內容相同）；查核不過改標 regression guard。
f. **重負載雙鎖**：eslint 全套、全套 vitest、build、preview 一律先 `/tmp/lock-fast.sh nextjspickball "<說明>"` → 取鎖後 `uptime` 確認 load < 20 → `python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- <指令>` → `/tmp/heavy-lock.sh release nextjspickball`；不得在 heavy.py 內再包 heavy.py；單檔 vitest 與 `playwright test --list` 免鎖。
g. **E2E 只寫不跑**：只允許 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec playwright test --list [--project=i18n]`；**SHALL NOT 執行 `playwright test`**（含單檔、`-g`、任何 project），也不得為了驗證而啟動 dev server。E2E SHALL NOT 使用 `waitForTimeout`；中日韓判定一律匯入 `tests/cjk.ts`。
h. 編輯器診斷不可信，以 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit` 的 exit code 為準。測試一律顯式匯入 `describe`／`it`／`expect`／`vi`（`beforeEach`／`afterEach` 亦同）。
i. **禁止任何遠端 CF 操作**（deploy、d1 create、`--remote`、secret put）；只允許 `--local`、`--dry-run`。**測試帳密禁止寫進任何會被 commit 的檔案或 commit 訊息**。
j. **不新增、不升級任何相依**；SHALL NOT 改動 `hono-pickball/**`、`packages/pickball-core/**`、`openspec/specs/**`、`openspec/schemas/**`、`docs/**`、`i18n-runbook-l1-l9.md`、`components/ui/**`、`lib/navActive.ts`、`lib/matchmaker/section-nav.ts`、`middleware.ts`、`i18n/routing.ts`、`i18n/request.ts`、`app/site-document.tsx`、`openspec/changes/core-error-codes/**`。需要時回報 `BLOCKED`。
k. **既有 it／test 的名稱與斷言一律不得修改**；既有測試檔只允許 design「既有測試檔變動清單」的 16 項（coordinator 2026-12-05 核可；第 16 項 apply 期追加）。介面文字不得含 emoji；文案以 design 文案表逐字為準，`zh-TW` 與搬移前逐字相同（以 `git show main:<原檔>` 比對）。
l. next-intl 的 hook 只能在 React 元件內使用；`lib/**`、`hooks/**` 的非 React 模組 SHALL NOT 匯入 `next-intl`（含型別）、SHALL NOT 以值匯入翻譯檔（只允許 `import type`）。`tests/i18n-mock.ts` 不得匯入 `"next-intl"`。產品程式碼 SHALL NOT 匯入 `tests/zh-text/**`。
m. 巢狀 `NextIntlClientProvider` 的 `messages` 整包取代上層：範圍陣列 MUST 逐項列出該範圍內 client 元件用到的所有 namespace（不建立 `SHELL` 常數、不展開其他範圍；`matchmaker` 定為 `["sync"]`，L3 之後只追加 `"errors"`）；只在 server 使用的 namespace（各頁 `metaTitle`／`metaDescription` 所在的 `scoreboard`、`tour`、`quiz`）SHALL NOT 列入。
n. Commit：Conventional Commits、繁體中文；**commit 訊息不得加任何 attribution／footer 行**（不加 Claude-Session、Generated、Co-Authored-By）。註解只寫「為什麼」，不寫 change 名稱、task 編號或審查流程。
o. **本批（雙語系）硬規則與術語表**：runbook「Leader prompt 模板」的「本批（雙語系）硬規則」與「術語表」整段（含本 change design 列出、經 coordinator 補入的新詞彙），由 leader 逐字貼進每一張派工單（Implementer 與兩階段 Reviewer 皆同）；表內沒有的新術語回報 leader 補表，不得自行定譯名。
p. 派出 subagent 之後不可結束回合；脈絡將盡就在派下一組**之前**乾淨停止，狀態寫進 design.md `## Open Questions` 並 commit 後回報。

## Roles

**任何角色 SHALL NOT 使用 `fable`；不使用 `haiku`。** 每次呼叫 Agent tool MUST 明確帶 `model`。

### Implementer

- **default_model**: `sonnet`
- **rationale**：每組都有明確範本（L1 的替身、`site-document.tsx` 的 provider、既有元件測試的 mock 寫法）與逐字文案表；sonnet 足以勝任。schema 建議的 `haiku` 不用：本專案規定 Implementer 下限為 `sonnet`。
- **upgrade_to_sonnet_when**：（已是 sonnet）
- **upgrade_to_opus_when**:
  - 同一組被同一 reviewer 連續退回 3 次（與 Escalation 一致）
  - A 組的 `next-intl/server` 替身造成 vitest 卡住、循環 import，或加上 `onError` 後既有測試轉紅且原因不明
  - B 組 not-found 的 `generateMetadata` 在 1.3 ③ 的兩種寫法下都無法取得正確語系
  - E 組全套 vitest 在改 import 後出現與文案無關的失敗
- **self-review checklist**（自查準則，不逐項勾選；實際結果見 tasks.md 各 task 紀錄）：
  - [ ] 每個 RED 的紅燈輸出已貼出；regression guard 已誠實標註
  - [ ] `zh-TW` 文案與搬移前逐字相同；英文文案與 design 表逐字相同
  - [ ] `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main...HEAD --stat` 只含本組 tasks 列出的檔案與本 change artifact
  - [ ] `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit` exit 0；改動檔 ESLint 0 errors；未執行 `playwright test`

### Spec Reviewer（Stage 1）

- **default_model**: `sonnet`
- **rationale**：對照 Scenario 與測試名稱、檢查是否越界與文案逐字一致，需要中等判斷力。
- **required first action**：覆述收到的 spec／test-plan 片段標題；對不上回報 `NEEDS_CONTEXT`。
- **review checklist**（審查準則，不逐項勾選；實際結論見 tasks.md 各組審查紀錄）：
  - [ ] 每個 Scenario 都有對應測試，it／test 名稱與 spec 驗收錨點逐字一致
  - [ ] RED 對應正確 Scenario 且為真紅（依 e 機械複驗）；regression guard 有標註；E2E 未被執行（只有 `--list` 輸出）
  - [ ] 沒有做 spec 沒要求的事：語系切換鈕、hreflang、移除 `/en` noindex、翻譯頁面主內容（首頁、quiz 本文、matchmaker、tour、scoreboard 元件）、`errors` namespace、建立 `MessageDescriptor`
  - [ ] 「不改」清單中的檔案未改動；既有測試檔變動 ⊆ 授權的 16 項，10 個只改 import 的檔案 diff 只有 import 行
  - [ ] 英文譯文與術語表一致；`en` 與 `zh-TW` 的 key 集合與 ICU 參數名稱一致；`zh-TW` 值與搬移前字面值逐字相同（以 `git show main:<原檔>` 比對）
- **SHALL NOT**：評論命名與結構。

### Code-Quality Reviewer（Stage 2）

- **default_model**: `opus`
- **rationale**：server／client 邊界（巢狀 provider 範圍、metadata 淺層合併）、測試替身的模組載入順序與 `onError` 行為、mutation 守門強度，需要最強判斷力。
- **required first action**：同 Stage 1。
- **review checklist**（審查準則，不逐項勾選；實際結論見 tasks.md 各組審查紀錄）：
  - [ ] 獨立 mutation（b～d），含對照組
  - [ ] 文案、namespace、`robots` 判定各只有一個來源；`pageMetadata` 不輸出值為 `undefined` 的欄位
  - [ ] server／client 邊界正確：只在 server 使用的 namespace 沒有進入任何 client 範圍；巢狀 provider 範圍完整；`lib/**` 未匯入 next-intl、未以值匯入翻譯檔
  - [ ] `tests/zh-text/sync-status.ts` 的值全部來自 `zh-TW.json`，沒有字面值
  - [ ] E2E 寫法：`page.route` 攔截完整（GET 與其他 method）、沒有 `waitForTimeout`、選擇器不依賴中文
- **SHALL NOT**：重新爭論規格。風格分歧時既有 codebase 風格勝出。

### Final Code Reviewer

- **default_model**: `opus`
- **rationale**：五組由不同 Implementer 完成，且本 change 定下的「key＋參數」與「`tests/zh-text/`」兩個範式會被 L3～L8 照抄，需要一次看完整個 diff 確認一致。
- **when**：§1～§7 全部勾完後一次。
- **review checklist**（審查準則，不逐項勾選；實際結論見 tasks.md 8.7 紀錄）：
  - [ ] namespace／key 命名、`metaTitle` 慣例、`CLIENT_NAMESPACES` 用法在各檔一致；`sync-status.ts` 與 `tests/zh-text/sync-status.ts` 可直接作為範本
  - [ ] 沒有跨組重複的語系判定或翻譯取用（例如元件自行依語系挑字串而不用 `useTranslations`）
  - [ ] `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main...HEAD --stat` ⊆ proposal Impact；主 spec、schemas、`docs/`、lockfile 無改動
  - [ ] C1～C15 的結果與 test-plan 一致；前端測試數與檔數＝基線＋18／＋9（§9 之後為＋19／＋10）
- **SHALL NOT**：重審單一 task 細節。

## Escalation

- 同一組被同一 reviewer **連續退回 3 次** → Implementer 升 `opus` 重派。
- Spec Reviewer 判斷前後不一致 → 升級給人類，結論補進 design.md Open Questions。
- Code-Quality 與 Implementer 風格分歧 → 既有 codebase 風格勝出。
- 任一階段 BLOCKED 超過 30 分鐘 → 升級給人類。
- **本 change 專屬**：
  - 需要修改 design「既有測試檔變動清單」以外的既有測試檔才能綠 → 停止回報 coordinator，屬範圍變更
  - 加上 `onError` 後暴露既有程式碼的缺 key → 停止回報 leader，由 leader 判斷補翻譯或改程式碼，不得移除 `onError`
  - 8.9 gate 的英文 navbar 窄螢幕測試失敗 → 依 design 對應 Decision 的 ①② 處置；② 需 coordinator 裁決，不得自行改詞彙
  - 既有 E2E 出現新失敗 → 證據上報 coordinator 裁定，不得自行改既有 spec
  - 與 L3 合併衝突 → 停止回報 coordinator，不得自行刪除對方的 key 或允許清單項目

## 合併前流程（coordinator）

1. Final Code Review（opus，tasks 8.7）。
2. `/opsx:verify`（tasks 8.8）：critical／warning／suggestion 全部處理完（逐項查證、修正並 commit）才進下一步。
3. 全瀏覽器 gate（tasks 8.9）：清 `.next` 後依序跑八個 project（`NO_COLOR=1`），本 change 的 E2E 在此首次執行；結果寫進 tasks 8.9。
4. `git merge --no-ff change/i18n-site-shell`（在 `main`）→ 清 `.next` → archive。**不 push**。

## Model selection principle

用能勝任該角色的最弱模型；Implementer 下限 `sonnet`、審查 `sonnet`／`opus`，**任何情況不得使用 `fable`、不使用 `haiku`**。每次 Agent 呼叫明確帶 `model`。
