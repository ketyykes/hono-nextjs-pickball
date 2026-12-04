<!--
This file is a mandatory schema output; the apply phase reads it to dispatch
subagents and assign models.
-->

# Execution Plan: i18n-routing-foundation

## Mode

`subagent-driven`

本 change 分五組實作，依序各派一個全新 Implementer，逐 task commit（`test:`（RED）、`feat:`（GREEN）、`chore:`／`docs:`）：

| 組 | tasks | 內容 |
|---|---|---|
| A | §2 | 安裝 next-intl、`routing.ts`、五個純函式模組、翻譯檔與一致性測試、emojiFree 新 it |
| B | §3 | `navigation.ts`、全域測試替身 |
| C | §4 | `i18n` project、routing E2E（先紅）、路由搬移、文件外殼、`global-not-found`、build 預檢 |
| D | §5 | ESLint 規則、18 檔匯入替換、PlayerForm、Scoreboard、Google 登入導回網址 |
| E | §6 | 404 與 `/health` 試點翻譯、寫死漢字守門與允許清單 |

每組完成後跑 Stage 1 → Stage 2；五組都完成後，再由 Final Code Review 一次看完整個 diff。§1、§7、§8 由 leader 自己執行（8.7、8.10、8.11 由 coordinator）。
**不用 git worktree**：在主 repo 的 `change/i18n-routing-foundation` 分支上依序進行，**不可並行**（共用同一個工作樹）。順序為 A → B → C → D → E。
新模組的 RED 是型別錯誤；同一組內 RED → GREEN MUST 連續完成，組結束時 `tsc` 必須 exit 0（Stop hook 會擋主 worktree）。C 組的 E2E RED 不是型別錯誤（spec 只用 Playwright API）。
**C 組有一道停止關卡**：4.4（`global-not-found` 的 SSR 內容）或 4.5（build 路由表）不符時，Implementer 停止回報 `BLOCKED`，leader 不得自行改走 catch-all，轉交 coordinator 裁決（design 對應 Decision 的 Fallback）。

## Per-task contract

subagent 不繼承主對話 context。派工時 MUST **逐字貼進 prompt**：

1. **tasks.md 該組完整文字**，連同檔頭全部說明（TDD 規則、雙鎖、`.next` 清除、Stop hook、標註、範圍、授權改動）。
2. **test-plan.md 對應列**（五欄一字不改）＋檔頭全部說明（新模組 RED、E2E RED、授權改動的既有測試、regression guard）＋相關指令驗收：
   - A：`html-lang`、`seo`、`locale-path`、`pick-messages`、`icu-arguments`、`messages.test.ts` 六列、`emoji-free-ui` 列、C8
   - B：`navigation.test.tsx` 兩列、`dev-workflow`「單元測試的翻譯替身」「導覽 API 的測試替身」全部列、C3、C9
   - C：`tests/e2e/i18n/routing.spec.ts` 的 15 列（i18n、site-not-found、api-connectivity 各節）、「頁面維持靜態產出」列、C4、C6、C7、C11、C14、C15
   - D：「站內導覽保留目前語系」「從 DOM 取得的站內網址…」「寫死站內路徑的原生連結…」各列、`auth` 全部列、`dev-workflow`「站內導覽 API…」列、C2、C12
   - E：`site-not-found` 全部列、`api-connectivity` 全部列、`hardcodedHan` 兩個 Requirement 全部列、C13
3. **相關 spec 片段**（`specs/<capability>/spec.md`，含全部 Scenario）：
   - A：`i18n` 的「`<html lang>` 依語系」「翻譯檔的命名與型別」「中英翻譯一致」「client 元件只收到所需的 namespace」「從 DOM 取得的站內網址…」「英文版上線前不進搜尋索引」；`emoji-free-ui` 全文
   - B：`dev-workflow` 全文、`i18n`「站內導覽保留目前語系」
   - C：`i18n` 全文、`site-not-found` 全文、`api-connectivity` 全文、`dev-workflow`「英文 E2E 以 i18n project 執行」、`pickleball-guide-page` 全文、`user-data-sync` 全文、`tour-experience` 全文
   - D：`i18n`「站內導覽保留目前語系」「從 DOM 取得的站內網址…」「寫死站內路徑的原生連結改用 Link」、`dev-workflow` 全文、`auth` 全文、`tour-experience`「首頁 CTA 串接並觸發方向性過場」
   - E：`site-not-found` 全文、`api-connectivity` 全文、`i18n`「原始碼寫死漢字的守門」「寫死漢字的允許清單只減不增」「翻譯檔的命名與型別」
4. **相關 design 片段**：
   - 全組：Context、「目錄配置」、「既有測試檔變動清單」、Risks 全文
   - A：「翻譯檔的 namespace 與 key 命名規則」「L1 的試點範圍與文案」（文案表）「每個路由只傳該頁需要的 namespace」「翻譯檔一致性測試與 ICU 參數抽取」「`/en` 的 noindex」「路由機制採 `middleware.ts`」（`routing` 設定）
   - B：「單元測試替身」「寫死路徑的觸點」（`Scoreboard` 只傳一個參數的理由）、tasks 1.3 的 Context7 查證結論
   - C：「路由機制採 `middleware.ts`」「未知網址的 404 改由 `global-not-found` 渲染」（含 apply 期驗證關卡與 Fallback）「每個路由只傳該頁需要的 namespace」「`/en` 的 noindex」「靜態產出與 `setRequestLocale`」「`.next` 清除規則」「Playwright `i18n` project」、tasks 1.3／1.4 的查證結論
   - D：「寫死路徑的觸點」（含 18 檔清單）「ESLint `no-restricted-imports`」「View Transition 改手動驗收」
   - E：「L1 的試點範圍與文案」「預設語系的靜態 `metadata` 改讀翻譯檔…」「`hardcodedHan` 守門與允許清單」（含初始清單）
5. **既有介面與範本**（全文貼上）：
   - A：`nextjs-pickball/app/emojiFree.test.ts`、`nextjs-pickball/tsconfig.json`、`nextjs-pickball/package.json`
   - B：`nextjs-pickball/tests/setup.ts`、`nextjs-pickball/vitest.config.ts`、A 組的 `i18n/routing.ts`、`messages/*.json`；既有 5 個 `vi.mock("next/navigation")` 測試中的 `components/scoreboard/Scoreboard.test.tsx` 與 `components/layout/SiteNavbar.test.tsx` 前 40 行
   - C：`nextjs-pickball/{next.config.ts,playwright.config.ts}`、`app/layout.tsx`、`app/not-found.tsx`、`app/health/page.tsx`、`app/matchmaker/layout.tsx`、`tests/e2e/specs/site-not-found.spec.ts`、`tests/e2e/specs/api-health.spec.ts`、A 組的 `html-lang.ts`、`seo.ts`、`pick-messages.ts`、`client-namespaces.ts`
   - D：`nextjs-pickball/eslint.config.mjs`、`components/scoreboard/Scoreboard.tsx`、`hooks/useLeaveConfirm.ts`、`components/matchmaker/PlayerForm.tsx`、`lib/auth/session-client.ts`、`components/auth/LoginForm.tsx`、`components/auth/LoginForm.test.tsx`、`lib/auth/session-client.test.ts`、`tests/e2e/recording/scoreboard-recording.spec.ts`、A 組的 `locale-path.ts`、B 組的 `tests/i18n-mock.ts`
   - E：`app/[locale]/not-found.tsx`、`not-found.test.tsx`、`health/page.tsx`、`health/page.test.ts`、`app/global-not-found.tsx`、`app/emojiFree.test.ts`、`messages/*.json`
6. **「不給你」清單**：其他組的 task、與本組無關的 capability spec、過去 change 的 artifact、overview.md、`i18n-runbook-l1-l9.md`（leader 依需要摘錄）。缺 context 回報 `NEEDS_CONTEXT`。
7. **工作位置**：主 repo `/Users/m2_24gb/Desktop/project/nextjs-pickball`，分支 `change/i18n-routing-foundation`（environment.md）。
   禁止 `git worktree add`、切換分支、`git merge`、`git push`。

### 派工單必帶（逐條原樣貼進每一張派工單）

a. **指令裡禁止 `cd`，一律用絕對路徑**（`pnpm --dir <workspace 絕對路徑>`、`git -C <repo>`）。單檔 vitest：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <path>`（**`--run` 前不可加 `--`**；**不要用 `pnpm --dir <root> --filter ./<ws>`**，cwd 不在 root 時會 "No projects matched" 且 exit 0）。
b. Implementer 交件前 MUST 自跑 mutation 並列出「幾次／改什麼／是否轉紅」。各組必做變異：
   - A：`htmlLangOf("zh-TW")` 改回 `zh-TW`；`robotsForLocale("en")` 改為 `follow: true`；`splitLocalePrefix` 改為 `startsWith("/en")`（`/english` 應轉紅）；`pickMessages` 改為回傳整包；`icuArgumentNames` 把 `#` 當參數、忽略單引號跳脫、不遞迴子訊息；`en.json` 某值加入全形冒號；兩檔刪掉同一個 key 的其中一邊；key 改為 snake_case；登記表加入不存在的 namespace。對照組：調整純函式內部變數命名，須維持綠。
   - B：替身的預設語系改為 `en`；`afterEach` 不還原語系；`getPathname` 對預設語系也加前綴；`Link` 替身不轉傳 `transitionTypes`。對照組：替身內部改用具名函式，須維持綠。
   - C：`localeDetection` 改為 `true`（瀏覽器語言 test 應轉紅）；matcher 拿掉 `api`（API test 應轉紅）；`localePrefix` 改為 `always`；`site-document` 的 `lang` 寫死 `zh-Hant`；layout 不帶 `robots`；`global-not-found` 語系寫死 `zh-TW`；拿掉某個 page 的 `setRequestLocale` 後 build（路由表應出現 ƒ，若仍為 ●，誠實記錄）。E2E 變異只跑 `--project=i18n` 單條，雙鎖。對照組：調整 `site-document` 的 class 順序，須維持綠。
   - D：ESLint 規則拿掉 `next/link`；`Scoreboard` 同語系改為帶 `{ locale }`（既有 `Scoreboard.test.tsx` 應轉紅）；`Scoreboard` 改回直接 `router.push(url)`（i18n-leave 應轉紅）；`PlayerForm` 改回原生 `<a>`；`startGoogleSignIn` 忽略第二參數；`LoginForm` 語系寫死 `zh-TW`。對照組：調整匯入順序，須維持綠。
   - E：`not-found` 的 `backHome` 與 `goMatchmaker` key 對調；`health` 的 ICU 參數名改錯；允許清單加回 `not-found.tsx`（應轉紅：已翻譯檔不得在清單）或加入不存在的路徑（過期檢查應轉紅）；掃描器不看 JSX 屬性；掃描器把註解列入。對照組：允許清單 `reason` 改寫措辭，須維持綠。
c. mutation harness 三重落地檢查：`src.count(old) == 1`、替換後 `new != old`、`git -C /Users/m2_24gb/Desktop/project/nextjs-pickball --no-pager diff --stat -- <file>` 有輸出；每次變異後還原並確認 `git status` 乾淨。單檔 vitest 輸出須含 `Test Files`。
d. Stage 2 Reviewer MUST 獨立再做 mutation，不採信 Implementer 自述。
e. 紅燈宣稱一律用 `git show <RED commit>^:<path>` 機械複驗（新模組在 RED 前不存在；修改既有檔時 RED 前後內容相同）；查核不過改標 regression guard。
f. **重負載雙鎖**：E2E、eslint 全套、全套 vitest、build 一律先 `/tmp/lock-fast.sh nextjspickball "<說明>"`（每秒輪詢 mkdir 鎖 `/tmp/heavy-compute.lock`）→ 取鎖後 `uptime` 確認 load < 20 → `python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- <指令>` → `/tmp/heavy-lock.sh release nextjspickball`；
   不得在 heavy.py 內再包 heavy.py；單檔 vitest 免鎖。
g. 單檔 E2E：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec playwright test --workers=1 --project=<p> <spec 路徑> [-g <test 名稱>]`（雙鎖）。
   跑 E2E 前後用 `lsof -i :3005 -i :8787` ＋ `ps aux | grep -E "next-server|wrangler|workerd|playwright" | grep -v grep` 清殘留，**只 kill 路徑含 `Desktop/project/nextjs-pickball` 的 PID，禁止 `pkill -f`**。**E2E 失敗不得自行判定為雜訊**，證據上報。擷取摘要時加 `NO_COLOR=1`。
h. **`.next` 清除**：搬移或新增路由檔後、每次 build／preview 前，先停 dev server 再 `rm -rf /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/.next`。dev server panic（`AppPageLoaderTree no longer exists`）或 E2E 大量「waiting for navigation」逾時，先懷疑漏清。
i. 編輯器診斷不可信，以 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit` 的 exit code 為準。測試一律顯式匯入 `describe`／`it`／`expect`／`vi`（`beforeEach`／`afterEach` 亦同）。**E2E SHALL NOT 使用 `waitForTimeout`**。
j. **禁止任何遠端 CF 操作**（deploy、d1 create、`--remote`、secret put）；只允許 `--local`、`--dry-run`。**測試帳密禁止寫進任何會被 commit 的檔案或 commit 訊息**。
k. **只允許新增 `next-intl@^4.16.3`**（A 組 2.1），其餘相依 SHALL NOT 新增或升級；SHALL NOT 改動 `hono-pickball/**`、`packages/pickball-core/**`、`openspec/specs/**`、`openspec/schemas/**`、`docs/**`、`i18n-runbook-l1-l9.md`、`lib/navActive.ts`、`lib/matchmaker/section-nav.ts`、`hooks/useLeaveConfirm.ts`、`components/ui/**`。需要時回報 `BLOCKED`。
l. **既有 it／test 的名稱與斷言一律不得修改**；既有測試檔只允許 design「既有測試檔變動清單」的 7 項。介面文字不得含 emoji；文案以 design 文案表逐字為準，`zh-TW` 與搬移前逐字相同。
m. next-intl 的 hook 只能在 React 元件內使用；`lib/**` 的非 React 模組不得匯入 next-intl（改由呼叫端傳參數）。`tests/i18n-mock.ts` 不得匯入 `"next-intl"`。
n. Commit：Conventional Commits、繁體中文；**commit 訊息不得加任何 attribution／footer 行**（不加 Claude-Session、Generated、Co-Authored-By）。註解只寫「為什麼」，不寫 change 名稱、task 編號或審查流程。
o. **本批（雙語系）硬規則與術語表**：runbook「Leader prompt 模板」的「本批（雙語系）硬規則」九條與「術語表」整段，由 leader 逐字貼進每一張派工單（Implementer 與兩階段 Reviewer 皆同）；表內沒有的新術語回報 leader 補表，不得自行定譯名。
p. 派出 subagent 之後不可結束回合；脈絡將盡就在派下一組**之前**乾淨停止，狀態寫進 design.md `## Open Questions` 並 commit 後回報。

## Roles

**任何角色 SHALL NOT 使用 `fable`；不使用 `haiku`。** 每次呼叫 Agent tool MUST 明確帶 `model`。

### Implementer

- **default_model**: `sonnet`
- **rationale**：純函式、設定檔與匯入替換都有明確範本（S0 已實證整體做法）；sonnet 足以勝任。C 組的路由搬移與 `global-not-found` 牽涉框架行為，出現下列情況即升級。
- **upgrade_to_sonnet_when**：（已是 sonnet）
- **upgrade_to_opus_when**:
  - 同一組被同一 reviewer 連續退回 3 次（與 Escalation 一致）
  - B 組的全域替身造成 vitest 卡住、循環 import，或既有測試轉紅且原因不明
  - C 組 4.3 之後 dev server panic、`/en` 系列不通，或 build 路由表出現非預期的 ƒ，清 `.next` 後仍無法解決
  - E2E 在 GREEN 後仍紅且原因不明
- **self-review checklist**（自查準則，不逐項勾選；實際結果見 tasks.md 各 task 紀錄）：
  - [ ] 每個 RED 的紅燈輸出已貼出；regression guard 已誠實標註
  - [ ] `zh-TW` 文案與搬移前逐字相同；英文文案與 design 表逐字相同
  - [ ] `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main...HEAD --stat` 只含本組 tasks 列出的檔案與本 change artifact
  - [ ] `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit` exit 0；改動檔 ESLint 0 errors

### Spec Reviewer（Stage 1）

- **default_model**: `sonnet`
- **rationale**：對照 Scenario 與測試名稱、檢查是否越界，需要中等判斷力。
- **required first action**：覆述收到的 spec／test-plan 片段標題；對不上回報 `NEEDS_CONTEXT`。
- **review checklist**（審查準則，不逐項勾選；實際結論見 tasks.md 各組審查紀錄）：
  - [ ] 每個 Scenario 都有對應測試，it／test 名稱與 spec 驗收錨點逐字一致
  - [ ] RED 對應正確 Scenario 且為真紅（依 e 機械複驗）；regression guard 有標註
  - [ ] 沒有做 spec 沒要求的事：翻譯 navbar 或其他頁面、語系切換鈕、hreflang、sitemap、`proxy.ts`、新增 lodash 等相依、改 `navActive`／`useLeaveConfirm`
  - [ ] 「不改」清單中的檔案未改動；既有測試檔變動 ⊆ 授權的 7 項
  - [ ] 英文譯文與術語表一致（例如 Pickleball Guide、Page Not Found、Matchmaker）；`en` 與 `zh-TW` 的 key 集合與 ICU 參數名稱一致；`zh-TW` 值與搬移前的字面量逐字相同（以 `git show main:<原檔>` 比對）
- **SHALL NOT**：評論命名與結構。

### Code-Quality Reviewer（Stage 2）

- **default_model**: `opus`
- **rationale**：路由與渲染路徑（中間件、static／dynamic、SSR 外殼）、測試替身的模組載入順序、mutation 守門強度，需要最強判斷力。
- **required first action**：同 Stage 1。
- **review checklist**（審查準則，不逐項勾選；實際結論見 tasks.md 各組審查紀錄）：
  - [ ] 獨立 mutation（b～d），含對照組
  - [ ] 語系設定只有 `i18n/routing.ts` 一個來源；文案、namespace、`robots` 判定各只有一個來源
  - [ ] server／client 邊界正確：只在 server 用的 namespace 沒有進入 client provider；`lib/**` 未匯入 next-intl
  - [ ] C 組：`setRequestLocale` 每個 server page／layout 都有；request config 不讀 cookie／header；`site-document` 與 `global-not-found` 沒有重複外殼
  - [ ] 掃描器與一致性測試的失敗訊息足以定位（列出檔案:行號或 key 路徑）
- **SHALL NOT**：重新爭論規格。風格分歧時既有 codebase 風格勝出。

### Final Code Reviewer

- **default_model**: `opus`
- **rationale**：五組分別由不同 Implementer 完成，需要一次看完整個 diff，檢查 L2～L9 會照抄的慣例是否一致。
- **when**：§1～§7 全部勾完後一次。
- **review checklist**（審查準則，不逐項勾選；實際結論見 tasks.md 8.8 紀錄）：
  - [ ] namespace／key 命名、`metaTitle` 慣例、`CLIENT_NAMESPACES` 用法在各檔一致，可直接作為 L2 範本
  - [ ] 沒有跨組重複的語系判定或路徑處理（例如元件自行去 `/en` 前綴而不用 `splitLocalePrefix`）
  - [ ] `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main...HEAD --stat` ⊆ proposal Impact；主 spec、schemas、`docs/` 無改動；lockfile 只有 next-intl
  - [ ] C1～C16 的結果與 test-plan 一致；前端測試數與檔數＝基線＋36／＋13（apply 期追加 `ReloadOnPathnameChange.test.tsx`；以 test-plan C3 為準）
- **SHALL NOT**：重審單一 task 細節。

## Escalation

- 同一組被同一 reviewer **連續退回 3 次** → Implementer 升 `opus` 重派。
- Spec Reviewer 判斷前後不一致 → 升級給人類，結論補進 design.md Open Questions。
- Code-Quality 與 Implementer 風格分歧 → 既有 codebase 風格勝出。
- 任一階段 BLOCKED 超過 30 分鐘 → 升級給人類。
- **本 change 專屬**：
  - 4.4／4.5／8.6 任一項顯示 `global-not-found` 未被處理、SSR 為錯誤外殼、語系錯誤或頁面退化為 ƒ → 停止並回報 coordinator（附 curl 輸出、build log），**不得自行改走 catch-all 或放寬斷言**
  - 全域替身無法讓既有測試零修改（需要改既有測試檔才能綠）→ 停止回報，屬範圍變更
  - 既有 E2E 出現新失敗 → 證據上報 coordinator 裁定，不得自行改既有 spec
  - 發現必須改 navbar 文案、`components/ui/**`、核心套件、後端或新增 next-intl 以外的相依才能達成 → 停止並升級

## 合併前流程（coordinator）

1. 全瀏覽器 gate：清 `.next` 後自備腳本依序跑八個 project（`NO_COLOR=1`），結果寫進 tasks 8.7。
2. Final Code Review（opus）。
3. `/opsx:verify`：critical／warning／suggestion 全部處理完（逐項查證、修正並 commit）才進下一步。
4. View Transition 手動驗收（tasks 8.10）。
5. `git merge --no-ff change/i18n-routing-foundation`（在 `main`）→ 清 `.next` → archive。**不 push**（D3）。

## Model selection principle

用能勝任該角色的最弱模型；Implementer 下限 `sonnet`、審查 `sonnet`／`opus`，**任何情況不得使用 `fable`、不使用 `haiku`**。每次 Agent 呼叫明確帶 `model`。
