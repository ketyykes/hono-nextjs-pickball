<!--
This file is a mandatory schema output; the apply phase reads it to dispatch
subagents and assign models.
-->

# Execution Plan: i18n-launch

## Mode

`subagent-driven`

本 change 分六組實作，依序各派一個全新 Implementer，逐 task commit（`test:`（RED）、`feat:`／`fix:`（GREEN）、`refactor:`、`docs:`）：

| 組 | tasks | 內容 | 主要檔案 |
|---|---|---|---|
| A | §2、§3 | 目標網址純函式；允許清單最終狀態與 `locale-names.ts` | `i18n/locale-switch.ts`、`i18n/locale-names.ts`、`i18n/hardcoded-han-allowlist.ts` |
| B | §4 | 切換鈕元件與 navbar 版面（含既有測試變動清單第 1、2 項） | `components/layout/{LocaleSwitcher,SiteNavbar}.tsx`、`navItemStyles.ts` |
| C | §5、§7 | `ReloadOnPathnameChange` 改原始 `usePathname`；`Scoreboard` 跨語系分支的 regression guard | `components/layout/ReloadOnPathnameChange.tsx`、兩個新測試檔 |
| D | §6 | `og:locale`、移除 `/en` noindex、hreflang guard（含既有測試變動清單第 5、6 項） | `i18n/seo.ts`、`app/[locale]/layout.tsx`、`i18n/page-metadata.ts`（註解） |
| E | §8 | E2E 6 檔與既有 E2E 變動（清單第 3、4、7 項）——**只寫、只 `--list`，不執行** | `tests/e2e/**` |
| F | §9 | 文件（設定層） | `README.md`、root `CLAUDE.md`、`nextjs-pickball/CLAUDE.md` |

每組完成後跑 Stage 1 → Stage 2；六組都完成後由 Final Code Review 一次看完整個 diff。§1、§10 由 leader 自己執行；§11 由 coordinator 在合併前執行。
**前提**：L4～L8（`i18n-scoreboard`、`i18n-matchmaker-play`、`i18n-matchmaker-data`、`i18n-guide-tour`、`i18n-quiz`）全部合併封存；§1.2 對齊完成並 commit 後才派 A 組。
**不用 git worktree**：在主 repo 的 `change/i18n-launch` 分支上依序進行，**不可並行**（共用同一個工作樹）。順序 A → B → C → D → E → F（B 依賴 A 的 `locale-switch.ts` 與 `locale-names.ts`；E 依賴 B～D 的實作與 `data-locale-switcher`）。
新測試檔匯入尚不存在的模組時 RED 是型別錯誤；同一組內 RED → GREEN MUST 連續完成，組結束時三段型別檢查 MUST exit 0（Stop hook 會擋主 worktree）。
**實作期間不執行 E2E**：E 組只寫 spec、跑 tsc 與 `playwright test --list`，任何角色都不得執行 `playwright test`。

## Per-task contract

subagent 不繼承主對話 context。派工時 MUST **逐字貼進 prompt**：

1. **tasks.md 該組完整文字**（RED＋GREEN＋REFACTOR 成對），連同檔頭全部說明（TDD 規則、實作期間不執行 E2E、雙鎖、`.next` 清除、Stop hook、標註、範圍、授權改動）與 §1.2 對齊後寫定的數值（`FINAL_PATHS`、metadata 頁面清單、E2E 路由清單、離開確認的 `en.json` key）。
2. **test-plan.md 對應列**（五欄一字不改）＋檔頭全部說明：
   - A：`i18n`「語系切換鈕的目標網址」「允許清單的最終狀態」「寫死漢字的允許清單只減不增（MODIFIED）」三節
   - B：`site-navbar` 三節全部單元列（「navbar 語系切換鈕」前 6 列、「窄螢幕導航呈現（MODIFIED）」的兩條單元列與既有改期望值一列、「英文語系的 navbar 與帳號入口（MODIFIED）」單元列）
   - C：`i18n`「離開 404 頁的跨語系導覽整頁重新載入」整節、「語系切換以整頁載入前往另一語系並保留資料」最後一列
   - D：`i18n`「兩個語系的公開頁開放搜尋索引並宣告語系對應」的 5 條單元列
   - E：所有 `Tier = e2e` 且非「既有」的列，以及兩條既有 E2E 改動列（清單第 7 項只改註解，無對應列）
   - F：`dev-workflow`「部署前檢查清單涵蓋英文版」「多語系的開發慣例記載於 CLAUDE.md」
   - 全組：「指令驗收」表中與該組相關的列
3. **相關 spec 片段**（含全部 Scenario）：
   - A：`specs/i18n/spec.md`「語系切換鈕的目標網址」「允許清單的最終狀態」「寫死漢字的允許清單只減不增」
   - B：`specs/site-navbar/spec.md` 全文
   - C：`specs/i18n/spec.md`「離開 404 頁的跨語系導覽整頁重新載入」「語系切換以整頁載入前往另一語系並保留資料」；`specs/dev-workflow/spec.md`「站內導覽 API 一律經 @/i18n/navigation」
   - D：`specs/i18n/spec.md`「兩個語系的公開頁開放搜尋索引並宣告語系對應」與 REMOVED「英文版上線前不進搜尋索引」（含 Reason／Migration）
   - E：`specs/i18n/spec.md` 全文、`specs/site-navbar/spec.md`「navbar 語系切換鈕」「英文語系的 navbar 與帳號入口」、`specs/dev-workflow/spec.md`「英文 E2E 以 i18n project 執行」
   - F：`specs/dev-workflow/spec.md` 兩條 ADDED
4. **相關 design 片段**：
   - 全組：Context、Goals、Non-Goals、「既有測試檔變動清單」、Risks 全文
   - A：Decision 2、11、12
   - B：「navbar 空間實測」整節、Decision 1、3、4、7、15，Decision 17 表
   - C：Decision 5、6，Decision 17 表
   - D：Decision 8、9、10，Decision 17 表，Open Questions 1、2
   - E：Decision 3、4、5、13、14、15，「與 L4～L8 重疊的檔案」
   - F：Decision 16、Open Questions 7
5. **既有介面與範本**（全文貼上）：
   - A：`nextjs-pickball/i18n/{routing,locale-path,html-lang,hardcoded-han-allowlist}.ts`、`i18n/locale-path.test.ts`（測試寫法範本）、`i18n/hardcodedHan.test.ts`、`i18n/hardcoded-han-core.test.ts`
   - B：`components/layout/{SiteNavbar,AccountEntry}.tsx`、`navItemStyles.ts`、`SiteNavbar.test.tsx`、`SiteNavbar.en.test.tsx`、`AccountEntry.test.tsx`、`tests/i18n-mock.ts`、`tests/setup.ts`、`tests/cjk.ts`、A 組完成後的 `i18n/locale-switch.ts` 與 `locale-names.ts`
   - C：`components/layout/ReloadOnPathnameChange.tsx`、`ReloadOnPathnameChange.test.tsx`、`app/global-not-found.tsx`、`i18n/navigation.test.tsx`（解除替身的範本）、`components/scoreboard/Scoreboard.tsx` 第 60～100 行、`Scoreboard.test.tsx`（替身範本）、`hooks/useLeaveConfirm.ts`、`eslint.config.mjs`
   - D：`i18n/seo.ts`、`i18n/seo.test.ts`、`app/[locale]/layout.tsx`、`app/[locale]/metadata.test.ts`、`i18n/page-metadata.ts`、`middleware.ts`、`i18n/routing.ts`、§1.3 的 Context7 結論
   - E：`playwright.config.ts`、`tests/e2e/i18n/{routing,navbar,core-errors,sync}.spec.ts`（`sync.spec.ts` 為停用 JavaScript 的範本）、`tests/e2e/specs/match-stage.spec.ts` 的 `tabUntilFocused`（鍵盤走訪範本）、`tests/e2e/specs/{navbar-rwd,navbar-account-entry}.spec.ts`、`tests/e2e/recording/i18n-leave.spec.ts`、`tests/e2e/user-data/roster-sync.spec.ts` 前 80 行、`tests/e2e/helpers/{storage-state,user-data}.ts`、`lib/matchmaker/storage-keys.ts`、B～D 組完成後的 `LocaleSwitcher.tsx`
   - F：`README.md`「部署前手動檢查清單」整節、root `CLAUDE.md`、`nextjs-pickball/CLAUDE.md`「多語系（i18n）」「目錄約定」「測試架構」三節、runbook「術語表」的標題與位置
6. **「不給你」清單**：其他組的 task、與本組無關的 capability spec、過去 change 的 artifact、overview.md、`openspec/changes/` 下其他 change、`i18n-runbook-l1-l9.md` 全文（leader 依需要摘錄術語表與硬規則）。缺 context 回報 `NEEDS_CONTEXT`。
7. **工作位置**：主 repo `/Users/m2_24gb/Desktop/project/nextjs-pickball`，分支 `change/i18n-launch`（environment.md）。禁止 `git worktree add`、切換分支、`git merge`、`git push`。

### 派工單必帶（逐條原樣貼進每一張派工單）

a. **指令裡禁止 `cd`，一律用絕對路徑**（`pnpm --dir <workspace 絕對路徑>`、`git -C <repo>`）。單檔測試：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <路徑>`（**`--run` 前不可加 `--`**；**不要用 `pnpm --dir <root> --filter ./<ws>`**）。
b. Implementer 交件前 MUST 自跑 mutation 並列出「幾次／改什麼／是否轉紅」。各組必做變異：
   - A：`localeSwitchHref` 對首頁回 `/en/`；不保留 hash；`target` 為預設語系時仍加前綴；`switchTargetLocale` 回傳同一語系；`FINAL_PATHS` 少一項或多一項；允許清單把 `locale-names.ts` 改成目錄 `nextjs-pickball/i18n/`；某項 `removeIn` 改為 `"i18n-launch"`。對照組：`FINAL_PATHS` 換順序，須維持綠。
   - B：切換鈕放進 `<nav>`；放在帳號入口之前；拿掉 `data-locale-switcher`；`lang` 用目前語系；拿掉 `sr-only`；`onPointerDown` 不更新；點擊時 `preventDefault`；`NAV_ITEM_BASE` 改回 `px-1.5`；`<nav>` 改回 `gap-0.5`；英文品牌名改回 `sm:inline`。對照組：圖示換成另一個 lucide 圖示，須維持綠。
   - C：`ReloadOnPathnameChange` 改回 `@/i18n/navigation` 的 `usePathname`（5.1 應轉紅）；`Scoreboard` 跨語系分支改成不帶 `locale`（7.1 應轉紅，驗完還原；`Scoreboard.tsx` 不得留下任何改動）。對照組：`useRef` 改為 `useState` 保存初值，須維持綠。
   - D：`openGraphFor("zh-TW")` 回 `zh-TW` 而非 `zh_TW`；漏 `alternateLocale`；layout 保留 `robots: undefined`（`"robots" in m` 應轉紅）；某頁加 `openGraph: {}`；`routing` 加 `alternateLinks: false`（6.4 應轉紅，驗完還原）。對照組：`openGraph` 物件鍵順序對調，須維持綠。
   - E：E2E 不執行，不做 mutation；改以 `--list` 條數與 tsc 驗收，並由 Stage 1 逐條核對選擇器與 spec 一致。
   - F：設定層，以 C7、C8 指令驗收。
c. mutation harness 三重落地檢查：`src.count(old) == 1`、替換後 `new != old`、`git -C /Users/m2_24gb/Desktop/project/nextjs-pickball --no-pager diff --stat -- <file>` 有輸出；每次變異後還原並確認 `git status` 乾淨。單檔測試輸出須含 `Test Files`。
d. Stage 2 Reviewer MUST 獨立再做 mutation，逐分支機械盤點，不採信 Implementer 自述。
e. 紅燈宣稱一律用 `git show <RED commit>^:<path>` 機械複驗（新測試檔在 RED 前不存在；產品檔在 RED 前後內容相同；既有測試檔的修改須確認 RED commit 只動了清單授權的那幾行）；查核不過改標 regression guard。**嚴禁改斷言偽造紅燈**。
f. **重負載雙鎖**：全套 eslint、全套 vitest、build 一律先 `/tmp/lock-fast.sh nextjspickball "<說明>"` → 取鎖後 `uptime` 確認 load < 20 → `python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- <指令>` → `/tmp/heavy-lock.sh release nextjspickball`；不得在 heavy.py 內再包 heavy.py；單檔測試免鎖。
g. **實作期間不執行 E2E**：任何角色都不跑 `playwright test`；E2E spec 只做 tsc 與 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec playwright test --list <spec 路徑>`。清殘留 process 只 kill 路徑含 `Desktop/project/nextjs-pickball` 的 PID，**禁止 `pkill -f`**。E2E spec SHALL NOT 使用 `waitForTimeout`；資料保留測試 SHALL NOT 用 `addInitScript` 種資料（每次導覽都會重種，掩蓋遺失）。
h. **`.next` 清除**：每次 build 前先停 dev server 再 `rm -rf /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/.next`。
i. 編輯器診斷不可信，以 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit` 的 exit code 為準。測試一律顯式匯入 `describe`／`it`／`expect`／`vi`（`beforeEach`／`afterEach` 亦同）。
j. **禁止任何遠端 CF 操作**（deploy、d1 create、`--remote`、secret put）；只允許 `--local`、`--dry-run`。**測試帳密禁止寫進任何會被 commit 的檔案或 commit 訊息**。
k. **SHALL NOT 新增或升級任何相依**；SHALL NOT 改動 `openspec/specs/**`、`openspec/schemas/**`、`openspec/changes/` 下其他 change、`docs/**`、`i18n-runbook-l1-l9.md`、`messages/*.json`、`hooks/useLeaveConfirm.ts`、`lib/scoreboard/recording/navigation-guard.ts`、`components/scoreboard/Scoreboard.tsx`、`middleware.ts`、`i18n/routing.ts`、`playwright.config.ts`、`eslint.config.mjs`、`tests/i18n-mock.ts`、`tests/setup.ts`。需要時回報 `BLOCKED`。
l. **既有 it／test 的名稱一律不得修改**；既有測試檔只允許 design「既有測試檔變動清單」的 7 項（第 7 項為 coordinator 核可的 Q6），且只改清單寫明的那幾處。
m. 語言名稱「繁體中文」「English」只能出現在 `i18n/locale-names.ts`；`LocaleSwitcher.tsx` SHALL NOT 含任何漢字。切換鈕 SHALL NOT 使用 `useSearchParams`、next-intl 的 `Link`、`useRouter`；SHALL NOT 加 `aria-label`。
n. Commit：Conventional Commits、繁體中文；**commit 訊息不得加任何 attribution／footer 行**（不加 Claude-Session、Generated、Co-Authored-By）。註解只寫「為什麼」，用繁體中文（台灣用語），不寫 change 名稱、task 編號或審查流程。
o. **本批（雙語系）硬規則與術語表**：runbook「本批（雙語系）硬規則——原樣寫進每一張派工單」與「術語表」整段，由 leader 逐字貼進每一張派工單（Implementer 與兩階段 Reviewer 皆同）。本棒不新增翻譯 key；需要新文案即屬範圍變更，回報 `BLOCKED`。
p. 派出 subagent 之後不可結束回合；脈絡將盡就在派下一組**之前**乾淨停止，狀態寫進 design.md `## Open Questions` 並 commit 後回報。

## Roles

**任何角色 SHALL NOT 使用 `fable`；不使用 `haiku`。** 每次呼叫 Agent tool MUST 明確帶 `model`。

### Implementer

- **default_model**: `sonnet`
- **rationale**：每組都有現成範本（`locale-path.ts` 的純函式與測試、`AccountEntry` 的入口元件與 `NAV_ITEM_BASE`、`i18n/navigation.test.tsx` 的解除替身寫法、既有 E2E 的種資料與 session 替身），sonnet 足以勝任；haiku 不用（使用者指定）。
- **upgrade_to_sonnet_when**：（已是 sonnet）
- **upgrade_to_opus_when**:
  - 同一組被同一 reviewer 連續退回 3 次（與 Escalation 一致）
  - B 組 React 離散事件後 `href` 沒有在 `click` 前更新（單元測試或 E2E 設計上的疑慮），需要重新判斷 Decision 4
  - C 組解除替身後 next-intl 的 `usePathname` 在測試中行為與 design 描述不同、RED 不成立
  - D 組 `i18n/hreflang.test.ts` 在 node 與 happy-dom 環境都無法載入中間件（design Risks 的備案判斷）
  - 任一組 build 路由表出現非預期的 ƒ 或 hydration 警告
- **self-review checklist**（自查準則，不逐項勾選；實際結果見 tasks.md 各 task 紀錄）：
  - [ ] 每個 RED 的紅燈輸出已貼出；regression guard 已誠實標註
  - [ ] `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main...HEAD --stat` 只含本組 tasks 列出的檔案與本 change artifact
  - [ ] 三段型別檢查 exit 0；改動的前端檔 ESLint 0 errors
  - [ ] 既有測試檔只動了清單授權的行

### Spec Reviewer（Stage 1）

- **default_model**: `sonnet`
- **rationale**：對照 Scenario 與測試名稱、檢查是否越界、核對 E2E 選擇器與 spec 一致，需要中等判斷力。
- **required first action**：覆述收到的 spec／test-plan 片段標題；對不上回報 `NEEDS_CONTEXT`。
- **review checklist**（審查準則，不逐項勾選；實際結論見 tasks.md 各組審查紀錄）：
  - [ ] 每個 Scenario 都有對應測試，it／test 名稱與 spec 驗收錨點逐字一致
  - [ ] RED 對應正確 Scenario 且為真紅（依 e 機械複驗）；regression guard 有標註
  - [ ] 沒有做 spec 沒要求的事：新增翻譯 key、加 `aria-label`、改 `useLeaveConfirm`／`Scoreboard.tsx`／`middleware.ts`、加 `metadataBase` 或 `alternates`、清理 `I18nChangeId`（Q4 已裁決不清）、改 `playwright.config.ts`
  - [ ] 「不改」清單中的檔案未改動；既有測試檔變動 ⊆ 授權清單
  - [ ] 切換鈕可及名稱與術語表一致（「繁體中文」「English」）；`LocaleSwitcher.tsx` 無漢字
  - [ ] E 組：E2E 不含 `waitForTimeout`、資料保留測試不用 `addInitScript`、需登入者在 `user-data`、需假攝影機者在 `recording`、文案以 `messages/*.json` 匯入取得
- **SHALL NOT**：評論命名與結構。

### Code-Quality Reviewer（Stage 2）

- **default_model**: `opus`
- **rationale**：切換鈕的事件時序（離散事件同步提交、capture 攔截）、hydration 一致性與 webkit 版面競態、metadata 淺層合併、允許清單守門強度，需要最強判斷力。
- **required first action**：同 Stage 1。
- **review checklist**（審查準則，不逐項勾選；實際結論見 tasks.md 各組審查紀錄）：
  - [ ] 獨立 mutation（b～d），含對照組
  - [ ] 目標網址只有 `localeSwitchHref` 一個來源，拆前綴只有 `splitLocalePrefix` 一個實作
  - [ ] 切換鈕 SSR 與 hydration 的 `href` 與寬度一致（不在 mount 讀 `window.location`）
  - [ ] `openGraph` 只有 layout 一個出口；`robotsForLocale` 已無殘留引用
  - [ ] 行內 lint 例外只有一處且理由完整
  - [ ] E2E 失敗訊息足以定位（路由、寬度、命中片段）
- **SHALL NOT**：重新爭論規格。風格分歧時既有 codebase 風格勝出。

### Final Code Reviewer

- **default_model**: `opus`
- **rationale**：六組跨元件、metadata、E2E 與文件，需要一次看完整個 diff，確認文件描述與實作一致、整批收尾沒有遺漏。
- **when**：§2～§9 全部勾完、§10 指令驗收完成後一次。
- **review checklist**（審查準則，不逐項勾選；實際結論見 tasks.md 10.5 紀錄）：
  - [ ] 兩份 CLAUDE.md 與 README 的描述與實作一致（切換鈕位置、`openGraph` 規則、允許清單最終狀態、`ReloadOnPathnameChange` 例外）
  - [ ] 沒有跨組重複的網址計算或語言名稱
  - [ ] `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main...HEAD --stat` ⊆ proposal Impact；主 spec、schemas、`docs/`、lockfile、`messages/*.json` 無改動
  - [ ] 前端測試檔數＝基線＋8；既有測試檔只動清單內的 7 檔
- **SHALL NOT**：重審單一 task 細節。

## Escalation

- 同一組被同一 reviewer **連續退回 3 次** → Implementer 升 `opus` 重派。
- Spec Reviewer 判斷前後不一致 → 升級給人類，結論補進 design.md Open Questions。
- Code-Quality 與 Implementer 風格分歧 → 既有 codebase 風格勝出。
- 任一階段 BLOCKED 超過 30 分鐘 → 升級給人類。
- **本 change 專屬**：
  - §1.2 發現 L4～L8 任一棒尚未合併封存，或允許清單仍有 `removeIn` 非 `null` 的項目 → 停止並回報 coordinator，不得開工
  - §1.2 重跑既有測試盤點，發現 design「既有測試檔變動清單」以外的既有測試會被本棒破壞 → 停止回報，屬範圍變更
  - §1.3 Context7 查證結果與 design Open Questions 1 不同，或 `no-html-link-for-pages` 對變數 `href` 也報錯 → 停止並回報
  - 需要新增翻譯 key、改「不改」清單的檔案或新增相依才能達成 → 停止並升級
  - Open Questions Q2～Q7 已由 coordinator 裁決（2026-12-05，見 design）；執行中若發現裁決前提不成立（例如 L7 的 E2E 仍斷言整個 body），停止回報，不得自行改變裁決

## 合併前流程（coordinator）

1. 獨立驗證（runbook「標準流程」4；不含 E2E）。
2. Final Code Review（opus）。
3. `/opsx:verify`（tasks 11.1）：critical／warning／suggestion 全部處理（最多四輪，未解項目寫入 design.md `## Verify 處置紀錄`）。
4. 全瀏覽器 gate、webkit 系 repeat-each、最終 HEAD 的 preview curl 矩陣（tasks 11.2～11.4；整棒唯一一次 E2E）。
5. `git merge --no-ff change/i18n-launch`（在 `main`）→ archive。**不 push**（D3；push 由使用者在 S1 後決定）。

## Model selection principle

用能勝任該角色的最弱模型；Implementer 與 Spec Reviewer 為 `sonnet`、Code-Quality 與 Final 為 `opus`，**任何情況不得使用 `fable`、不使用 `haiku`**。每次 Agent 呼叫明確帶 `model`。
