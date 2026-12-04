# Tasks: i18n-site-shell

> **TDD 三步**（root `CLAUDE.md`）：RED（先寫失敗測試，以單檔指令在 shell 實際看到紅燈並貼出輸出）→ GREEN（最小實作至綠）→ REFACTOR（無壞味道註記 skipped）。
> 單檔 vitest（免鎖）：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <path>`
> （**`--run` 前不可加 `--`**；**不要用 `pnpm --dir <root> --filter ./<ws>`**，cwd 不在 root 時會 "No projects matched" 且 exit 0）。
>
> **E2E 驗收（合併前 gate）**：本 change 的 E2E（`tests/e2e/i18n/{metadata,navbar,login,sync,namespaces}.spec.ts`）在實作期間**只寫不跑**：
> 每組只以 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit` 與
> `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec playwright test --list --project=i18n` 確認可被收集、名稱逐字正確。
> **實作期間 SHALL NOT 執行 `playwright test`（含單檔、單條、任何 project）**；實際執行在 8.9 由 coordinator 統一跑。E2E 因此沒有實作前的紅燈證據，標註「E2E 驗收（合併前 gate）」，不偽造紅燈。
>
> **重負載雙鎖**（eslint 全套、全套 vitest、build、preview）：先 `/tmp/lock-fast.sh nextjspickball "<說明>"` →
> `python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- <指令>` → `/tmp/heavy-lock.sh release nextjspickball`；取鎖後 `uptime` 確認 load < 20；不得在 heavy.py 內再包 heavy.py；單檔 vitest 與 `playwright test --list` 免鎖。
>
> **`.next` 清除**：每次 build／preview／全瀏覽器 gate 前，先停掉本 repo 的 dev server（`lsof -i :3005 -i :8787`，只 kill 路徑含 `Desktop/project/nextjs-pickball` 的 PID，禁止 `pkill -f`），再 `rm -rf /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/.next`。
>
> **紅燈要是真的**：加入即綠者 MUST 誠實標註 regression guard，**SHALL NOT 用「改斷言看紅再改回」偽造紅燈**。
> 紅燈宣稱一律以 `git show <RED commit>^:<path>` 機械複驗（新模組在 RED 前不存在；修改既有檔時產品檔在 RED 前後內容相同）。
> 新模組或新匯出的 RED 是型別錯誤，主 repo 的 Stop hook 會擋：**RED 與對應 GREEN MUST 在同一個 subagent 任務內連續完成**，組結束時 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit` MUST exit 0。
>
> **允許清單**：每組在 RED commit 刪除該組負責的 `removeIn: "i18n-site-shell"` 項目（`hardcodedHan` 轉紅），GREEN 搬完字串後轉綠。刪項目與搬字串 MUST 在同一組完成（只搬不刪會讓「允許清單的每一項都還涵蓋含漢字的原始碼」轉紅）。`app/[locale]/quiz/page.tsx` 的項目（`removeIn: "i18n-quiz"`）SHALL NOT 刪除。
>
> **標註**：`TDD`；`E2E 驗收（合併前 gate）`；`regression guard`；`設定層`（設定、入口檔、文件；TDD 例外層，以指令驗收）；`驗收（指令）`（test-plan C1～C15）。
>
> **範圍**：見 proposal Impact。**不新增、不升級任何相依**、無 migration、禁止任何遠端 CF 操作、**不 push**。文案以 design「namespace 與 key」表逐字為準，`zh-TW` 值與搬移前逐字相同。
>
> **授權改動的既有測試**：只有 design「既有測試檔變動清單」的 16 項（coordinator 2026-12-05 核可；第 16 項 `LoginForm.locale.test.tsx` 為 apply 期追加，只改一行按鈕查詢）。**既有 it／test 的名稱與斷言一律不得修改**（3 個 metadata 測試只改「取得 metadata 的方式」並改為 `async`；10 個只改 import 來源）。**授權改動的主 spec**：無。

## 1. 對齊與基線（leader，不寫產品程式碼）

- [x] 1.1 確認分支 `change/i18n-site-shell`、工作樹除本 change artifact 外乾淨；`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball install` 後 lockfile 零變動；
  雙鎖下跑 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball test`（三組檔數／測試數）、三段 typecheck（C1）、lint（errors／warnings）、`playwright test --list`（各 project 數量）；
  清 `.next` 後雙鎖 build，記錄路由表與 C14 的 HTML gzip 基線（`/`、`/en`、`/matchmaker`、`/en/matchmaker` 的預產 HTML，`gzip -9 -c <檔> | wc -c`）；與 runbook「`main` 品質基線」（L1 合併後：前端 151／1294、後端 28／238、核心 10／31、lint 0／3、`--list` 940）比對，回填 environment.md Verification 並 commit（`chore:`）
- [x] 1.2 對齊 main：以 python difflib 逐條比對 delta spec 的每個 MODIFIED Requirement（`i18n` 1、`auth` 1、`user-data-sync` 3、`api-connectivity` 1、`site-not-found` 2、`quiz` 1、`scoreboard` 1）與目前主 spec，除本 change 刻意修改處外應無差異；
  coordinator 已裁定 L2 先於 L3 合併，預期主 spec 與 propose 時（`9b992d7`）相同；若仍被其他 change 改動，以主 spec 為底重新套用；`DO_NOT_TRACK=1 openspec validate i18n-site-shell --strict` 通過後 commit（`docs(openspec):`）；差異記入 design.md Open Questions
- [x] 1.3 查證並把結論記入 design.md Open Questions（Context7 `resolve-library-id` → `query-docs`；查無結果以 `node_modules` 內的型別與原始碼為準）：
  ① `createTranslator` 的 `onError` 丟出的錯誤是否傳到呼叫端（`node_modules/use-intl` 原始碼）；② `t.has` 是否觸發 `onError`；
  ③ Next 16.2.9 對 `app/[locale]/not-found.tsx` 的 `generateMetadata` 是否傳入 `params`（`node_modules/next/dist/lib/metadata/resolve-metadata.js`）；
  ④ `next-intl/server` 在 vitest（happy-dom）下以 `importOriginal` 載入是否成功；
  ⑤ `getTranslations({ locale, namespace })` 的 `namespace` 為 `PageNamespace` 聯集時，`t("metaTitle")` 與 `t.has("metaDescription")` 能否通過 `tsc`（不能則依 design「各頁 metadata 經 `i18n/page-metadata.ts` 依語系產生」的型別風險備案）；
  與 design 衝突者回報 coordinator，不自行改 design 的 Decision；commit（`docs(openspec):`）
- [x] 1.4 確認 `/tmp/lock-fast.sh` 存在；確認 `main` 上 L3（`core-error-codes`）尚未合併（coordinator 裁定 L2 先合併，L3 之後只在 `CLIENT_NAMESPACES.matchmaker` 追加 `"errors"`）；若發現 L3 已先合併，停止並回報 coordinator（不自行合併兩邊的 `client-namespaces.ts`、允許清單或主 spec）；結論記入 design.md Open Questions

## 2. 測試基礎建設
Depends on: §1

- [x] 2.1 RED（TDD）：新增 `nextjs-pickball/tests/i18n-server-mock.test.ts`，it「server 替身的 getTranslations 依指定語系回傳翻譯」「server 替身的 getLocale 回傳目前的測試語系」「替身的翻譯函式在缺少 key 或 ICU 參數時丟出錯誤」（顯式匯入 `describe`／`it`／`expect`）；單檔紅燈並貼出（前兩條因 `next-intl/server` 未被替換而失敗、第三條因 L1 替身缺 key 不丟錯而失敗）；commit（`test:`）
- [x] 2.2 GREEN（TDD）：`tests/i18n-mock.ts` 新增 `createNextIntlServerMock`、`createNextIntlMock` 的 `useTranslations` 加 `onError`（**不得匯入 `"next-intl"`**）；`tests/setup.ts` 新增 `vi.mock("next-intl/server", …)`（寫法見 design「server 端翻譯替身與 `onError`」；1.3 ①④ 不符時用 design 的備案並記錄）；
  單檔綠；**雙鎖下全套前端 vitest 綠，且 `tests/setup.ts`、`tests/i18n-mock.ts` 以外的既有測試檔 0 變動**（若因 `onError` 出現既有缺 key，回報 leader，不改測試）；tsc exit 0；commit（`feat:`）
- [x] 2.3 RED（TDD）：新增 `nextjs-pickball/i18n/page-metadata.test.ts`，it「依語系回傳 namespace 的 metaTitle 與 metaDescription」「namespace 沒有 metaDescription 時不輸出 description，額外欄位原樣併入」；單檔紅燈（模組不存在）；commit（`test:`）
- [x] 2.4 GREEN（TDD）：新增 `i18n/page-metadata.ts`（`pageMetadata`，`PageNamespace` 聯集見 design；1.3 ⑤ 不符時用 design 的型別備案）；`messages/zh-TW.json`、`en.json` 新增 `login.metaTitle`、`scoreboard.metaTitle`／`metaDescription`、`tour.metaTitle`／`metaDescription`、`quiz.metaTitle`／`metaDescription`（聯集內的 namespace 必須存在才能通過 `tsc`；值逐字照 design 表；頁面的字面值 §3 才移除）；單檔綠、`messages/messages.test.ts` 綠、tsc exit 0；commit（`feat:`）

  > **A 組紀錄（leader）**：commits `410145d`（2.1 RED）、`f45f22e`（2.2）、`d25a733`（2.3 RED）、`5102e7e`（2.4）。2.1 單檔 3 failed（前兩條 `next-intl/server` 未替換丟 "not supported in Client Components"、第三條 L1 替身缺 key 不丟錯）；2.3 import 無法解析；Stage 1 以 `git archive 410145d` 解壓實跑複驗 3 failed，`git show d25a733^:…/page-metadata.ts` 不存在。全套前端（雙鎖）152 檔／1297。全部真紅，無 regression guard。
  > 偏離 design：`pageMetadata` 的 `locale` 參數型別為 `Locale`（非 `string`）——`global.d.ts` 把 `AppConfig.Locale` 定為 `"zh-TW" | "en"`，`string` 傳給 `getTranslations({ locale })` 會 TS2769（Stage 2 暫改實測確認）；各頁 `params` 本就是 `Locale`，行為不變。
  > 審查：Stage 1（sonnet）APPROVED（建議 2 條：上述型別收窄、替身 `getMessages` 接受 `{ locale }` 與真實 API 一致）。Stage 2（opus）APPROVED，獨立 mutation 必做 6 項全轉紅、對照組 2 項維持綠；建議 3 條未改：① **已知缺口**：自選變異「替身 `getMessages` 忽略 locale」「拿掉 `...actualServer`」存活（無 it 守住；產品只有 `app/site-document.tsx` 呼叫 `getMessages()` 且無單元測試渲染，C3 測試數固定故不加 it）；② 替身內三處 `as TestLocale` 可改以參數型別收斂（風格）；③ `page-metadata.ts` 註解只提 robots，實際 `description: undefined` 也會把 layout 的 description 蓋成 null（純註解，留待 Final Review 一併處理）。

## 3. 各頁 metadata 依語系產生
Depends on: §2

- [x] 3.1 RED（TDD）：新增 `nextjs-pickball/app/[locale]/metadata.test.ts`，it「各頁 generateMetadata 在中文語系回傳原有的標題與描述」「各頁 generateMetadata 在英文語系回傳英文標題與描述」「公開內容頁的 generateMetadata 不設定 robots」（中文期望值寫死為變更前字面值；中日韓判定匯入 `tests/cjk.ts`）；
  既有 `app/[locale]/{not-found.test.tsx,health/page.test.ts,login/page.test.ts}` 依 design「既有測試檔變動清單」改為呼叫 `generateMetadata`（it 名稱與斷言不變）；
  `i18n/hardcoded-han-allowlist.ts` 刪除 `app/[locale]/login/page.tsx`、`app/[locale]/scoreboard/page.tsx`、`app/[locale]/tour/page.tsx` 三項；
  單檔紅燈並貼出（四個測試檔：`generateMetadata` 不存在；`hardcodedHan.test.ts`：三個頁面的漢字未在清單內）；commit（`test:`）
- [x] 3.2 GREEN（TDD）：`login`、`scoreboard`、`tour`、`quiz`、`health` 的 `page.tsx` 與 `not-found.tsx` 改為 `generateMetadata`（經 `pageMetadata`；`login`、`health` 帶 `robots: { index: false, follow: false }`；`scoreboard`、`tour`、`quiz` 不帶）；
  `not-found.tsx`、`health/page.tsx` 刪除 `import zhTW`；not-found 依 1.3 ③ 的結論取語系（`params` 或 `getLocale()`）；`quiz/page.tsx` 只動 metadata，頁面本文的中文不動；
  四個測試檔與 `hardcodedHan.test.ts`、`messages.test.ts` 單檔綠；tsc exit 0；commit（`feat:`）
- [x] 3.3 E2E 驗收（合併前 gate）：新增 `nextjs-pickball/tests/e2e/i18n/metadata.spec.ts`，test「英文各頁的標題為英文且不含中日韓字元，中文各頁維持原文」（英文期望值以 `import en from "@/messages/en.json"` 取得；中文期望值寫死；中日韓 pattern 匯入 `tests/cjk.ts`；**SHALL NOT 用 `waitForTimeout`**）；
  tsc exit 0；`playwright test --list --project=i18n` 出現該條；**不執行**；commit（`test:`）

  > **B 組紀錄（leader）**：commits `b154ebb`（3.1 RED）、`6447de1`（3.2）、`1fb8db7`（3.3，E2E 只寫不跑）。3.1 Stage 1 以 `git archive b154ebb` 實跑複驗：5 檔 8 failed（`metadata.test.ts` 3 條 `generate is not a function`、既有 not-found 1／health 2／login 1 條 `generateMetadata is not a function`、`hardcodedHan` 列出 login:8、scoreboard:7-8、tour:13-14），6 個產品檔在 RED 前後內容相同。「公開內容頁的 generateMetadata 不設定 robots」與同檔同因而紅，屬 guard 性質（已於測試檔註明）。not-found 採 `params`；允許清單只刪三項，`I18nChangeId` 聯集的 `"i18n-site-shell"` 暫留至 E 組後評估（C11）。`--list --project=i18n` 18 條。
  > 審查：Stage 1（sonnet）APPROVED，無發現。Stage 2（opus）APPROVED，獨立 mutation 必做 5 項＋自選 3 項全轉紅、對照組綠；建議未改（留 Final Review 一併評估）：① `metadata.test.ts` 的 robots it 以 `name` 字串陣列篩頁，改名時會默默少驗一頁——可在表中加 `noindex` 欄位或斷言篩選後筆數；② 頁面 `generateMetadata` 參數可改 `Pick<XxxPageProps, "params">` 與 layout 一致（design 範例為行內型別，不算違規）。

## 4. navbar 與帳號入口
Depends on: §3

- [x] 4.1 RED（TDD）：新增 `nextjs-pickball/components/layout/SiteNavbar.en.test.tsx`（it「英文語系的 navbar 顯示英文品牌與五個英文連結」「中文語系的導航連結不套用英文專用的窄螢幕字級」）與 `components/layout/AccountEntry.en.test.tsx`（it「英文語系的登入連結與登出按鈕可及名稱為英文且 title 含使用者名稱」）；mock 寫法沿用既有 `SiteNavbar.test.tsx`／`AccountEntry` 測試；
  `i18n/hardcoded-han-allowlist.ts` 刪除 `components/layout/`；單檔紅燈並貼出（英文兩條紅；「中文語系…」為 regression guard，加入即綠、誠實標註；`hardcodedHan` 紅）；commit（`test:`）
- [x] 4.2 GREEN（TDD）：`messages/*.json` 新增 `navbar`、`account`；`i18n/client-namespaces.ts` 的 `shell` 改為 `["navbar", "account"]`；`SiteNavbar` 的 `NAV_LINKS` 改存 `href`＋key、品牌與連結用 `useTranslations("navbar")`、英文時連結加 `max-sm:text-xs max-sm:tracking-tight`（`useLocale()` 判斷）；`AccountEntry` 用 `useTranslations("account")`（`signedInAs` 帶 `{ name }`）；
  新測試、既有 `SiteNavbar.test.tsx`、`AccountEntry` 既有測試、`hardcodedHan.test.ts`、`messages.test.ts` 單檔綠；tsc exit 0；commit（`feat:`）
- [x] 4.3 REFACTOR：`components/layout/SiteNavbar.tsx` 與 `components/matchmaker/MatchmakerTabs.tsx` 的兩行 `@/i18n/navigation` 匯入合併為一行（`MatchmakerTabs.tsx` 只動這一行）；兩檔既有測試單檔綠；commit（`refactor:`）
- [x] 4.4 E2E 驗收（合併前 gate）：新增 `nextjs-pickball/tests/e2e/i18n/navbar.spec.ts`，test「英文語系的 navbar 與帳號入口為英文且不含中日韓字元」「英文語系的 navbar 在 320px、375px、390px 皆單行且完整落在視口內」（`/api/session` 以 `page.route` 回固定快照，寫法參考既有 `tests/e2e/specs/navbar-account-entry.spec.ts`；量測前等 `document.fonts.ready`；斷言用 `toBeInViewport({ ratio: 1 })`）；
  tsc exit 0；`--list --project=i18n` 出現兩條；**不執行**；commit（`test:`）

  > **C 組紀錄（leader）**：commits `13add33`（4.1 RED）、`cd9b5ad`（4.2）、`b2f8f41`（4.3 refactor）、`c7887bd`（4.4，E2E 只寫不跑）。4.1 Stage 1 以 `git archive 13add33` 實跑複驗：英文 navbar 與 AccountEntry 兩條紅（實際為中文）、`hardcodedHan` 列 AccountEntry.tsx:50,66,67 與 SiteNavbar.tsx:19-23,63；「中文語系的導航連結不套用英文專用的窄螢幕字級」為 regression guard（加入即綠，已註明）。`shell` 此時為 `["navbar","account"]`。`MatchmakerTabs.tsx` 沒有單元測試檔，4.3 只合併匯入綁定，由 tsc 與合併前 gate 的既有 matchmaker E2E 覆蓋。`--list --project=i18n` 20 條。
  > 審查：Stage 1（sonnet）APPROVED，無發現。Stage 2（opus）APPROVED，獨立 mutation 必做 4 項＋自選 3 項全轉紅、對照組綠（「英文 class 對中文也套用」只有新 guard 抓得到）；建議：① `SiteNavbar.tsx:84` 多一個 tab 縮排（純格式，留 Final Review 一併修）；② `NAV_LINKS` 的 key 聯集手寫（`t()` 已受型別檢查，可不改）；③ `navbar.spec.ts` 的 `test.setTimeout(90_000)` 在全部失敗時可能列不完 390px（照抄既有 spec，可不改）。

## 5. 登入頁
Depends on: §4

- [x] 5.1 RED（TDD）：新增 `nextjs-pickball/components/auth/LoginForm.en.test.tsx`，it「英文語系的登入表單欄位與按鈕為英文」「英文語系的錯誤訊息為英文」「英文語系的未開放與已登入狀態為英文」（mock 寫法沿用既有 `LoginForm.test.tsx`）；
  `i18n/hardcoded-han-allowlist.ts` 刪除 `components/auth/`；單檔紅燈並貼出；commit（`test:`）
- [x] 5.2 GREEN（TDD）：`messages/*.json` 的 `login` 補齊其餘 key；`LoginForm` 刪除四個錯誤訊息常數，全部文案改用 `useTranslations("login")` 與 `useTranslations("account")`；`i18n/client-namespaces.ts` 新增 `login: ["account", "login"]`；
  `app/[locale]/login/page.tsx` 以 `getMessages()`＋`pickMessages(messages, CLIENT_NAMESPACES.login)` 包巢狀 `NextIntlClientProvider`；
  新測試、既有 `LoginForm.test.tsx`、`LoginForm.locale.test.tsx`、`login/page.test.ts`、`hardcodedHan.test.ts`、`messages.test.ts` 單檔綠；tsc exit 0；commit（`feat:`）
- [x] 5.3 E2E 驗收（合併前 gate）：新增 `nextjs-pickball/tests/e2e/i18n/login.spec.ts`，test「英文登入頁的標題、表單與按鈕為英文且不含中日韓字元」（`/api/session` 以 `page.route` 回啟用、未登入、兩種登入方式皆開）；tsc exit 0；`--list --project=i18n` 出現該條；**不執行**；commit（`test:`）

  > **D 組紀錄（leader）**：commits `b3ddceb`（5.1 RED）、`d6f454b`（5.2）、`7225500`（5.3，E2E 只寫不跑）；中間 `9b8d98c`、`70ea68d` 為受阻紀錄與核可。5.2 第一次實作後，既有 `LoginForm.locale.test.tsx` 的英文 it 以中文按鈕名稱查詢而必紅 → leader 停止回報（Escalation）→ coordinator 核可為「既有測試檔變動清單」第 16 項，只改第 37 行為 `{ name: /Google/ }`；第二位 Implementer 接續 stash 完成 5.2。Stage 1 以 `git archive b3ddceb` 實跑複驗：三條英文 it 為 `TestingLibraryElementError`、`hardcodedHan` 紅，5 個產品檔在 RED 前後相同。`CLIENT_NAMESPACES.login` 為 `["account","login"]`。`--list --project=i18n` 21 條。
  > 審查：Stage 1（sonnet）APPROVED，無發現。Stage 2（opus）APPROVED，獨立 mutation 必做 2 項＋自選 2 項轉紅、對照組綠；**已知缺口（誠實記錄）**：「`CLIENT_NAMESPACES.login` 拿掉 `account`」「登入頁 provider 改傳 `shell`」單元測試與 tsc 都抓不到（替身不經 provider），唯一守門是合併前 gate 的 `login.spec.ts`；`signedInAs` 缺 `name` 時 tsc 抓不到，由替身 `onError` 擋下。

## 6. 同步提示與 key 範式
Depends on: §5

- [x] 6.1 RED（TDD）：新增 `nextjs-pickball/lib/sync/sync-status.keys.test.ts`，it「syncStatusMessageKey 對需要提示的狀態回傳 sync namespace 的 key，其餘回傳 null」「sync-status 只以型別匯入翻譯檔且不匯入 next-intl」；單檔紅燈並貼出（第一條：函式不存在；第二條為 regression guard，誠實標註）；commit（`test:`）
- [x] 6.2 GREEN（TDD）：`messages/*.json` 新增 `sync`（七個 key）與 `localFallback`（`notice`）；`lib/sync/sync-status.ts` 新增 `SyncMessageKey` 型別（`import type zhTW`）、`STATUS_KEYS` 與 `syncStatusMessageKey`（既有匯出本 task 暫不刪，6.4 才刪）；
  新測試、`messages.test.ts` 單檔綠；tsc exit 0；commit（`feat:`）
- [x] 6.3 RED（TDD）：新增 `nextjs-pickball/components/sync/SyncStatusNotice.en.test.tsx`（it「英文語系的同步提示與先用這台裝置的資料按鈕為英文」）與 `components/sync/LocalFallbackBanner.en.test.tsx`（it「英文語系的本機備援提示為英文」）；
  `i18n/hardcoded-han-allowlist.ts` 刪除 `lib/sync/`；單檔紅燈並貼出；commit（`test:`）
- [x] 6.4 GREEN（TDD）：
  - `SyncStatusNotice` 改用 `useTranslations("sync")`＋`syncStatusMessageKey`；`LocalFallbackBanner` 改用 `useTranslations("localFallback")`
  - `lib/sync/sync-status.ts` 刪除 `syncStatusMessage`、`MESSAGES`、`DATA_PENDING_MESSAGE`、`LOCAL_FALLBACK_ACTION_LABEL`、`LOCAL_FALLBACK_NOTICE`
  - 新增 `nextjs-pickball/tests/zh-text/sync-status.ts`（寫法見 design「既有測試以 `tests/zh-text/...` 取得中文比對值」）；design「既有測試檔變動清單」的 10 個檔案**只改這四個名稱的 import 來源**（前後皆綠，regression guard，不宣稱紅燈）
  - `i18n/client-namespaces.ts`：`shell` 加 `localFallback`，新增 `matchmaker: ["sync"]`、`scoreboard: ["sync"]`（**不建立 `SHELL` 常數、不展開 `shell`**；L3 之後只追加 `"errors"`）；既有的 `app/[locale]/matchmaker/layout.tsx` 與 `app/[locale]/scoreboard/page.tsx` 以 `getMessages()`＋`pickMessages` 包巢狀 `NextIntlClientProvider` 傳對應範圍（matchmaker 包住 `MatchmakerTabs` 與 `children`）
  - 新測試與 10 個既有測試檔、`hardcodedHan.test.ts`、`messages.test.ts` 單檔綠；**雙鎖下全套前端 vitest 綠**；tsc exit 0；10 個既有檔的 `git diff` 只有 import 行；commit（`feat:`）
- [x] 6.5 E2E 驗收（合併前 gate）：新增 `nextjs-pickball/tests/e2e/i18n/sync.spec.ts`（test「英文語系在 JavaScript 載入前的等待中提示為英文」「英文語系在 session 無法確認時的提示、按鈕與本機備援提示為英文」；停用 JS 用 `test.use({ javaScriptEnabled: false })`；session 失敗情境寫法參考既有 `tests/e2e/specs/data-pending.spec.ts`）與 `tests/e2e/i18n/namespaces.spec.ts`（test「首頁 HTML 不含登入頁與同步提示的翻譯文案，登入頁含登入文案」；用 `request.get()`）；
  tsc exit 0；`--list --project=i18n` 出現三條、`--list` 全部 project 確認既有 `data-pending.spec.ts`、`roster-sync.spec.ts` 仍可收集且條數＝基線；**不執行**；commit（`test:`）

  > **E 組紀錄（leader）**：commits `2697b60`（6.1 RED）、`402e1d8`（6.2）、`0d3e0da`（6.3 RED）、`63cf86a`（6.4）、`e955a1d`（6.5，E2E 只寫不跑）。6.1 紅：`syncStatusMessageKey is not a function`（`git show 2697b60^:…/sync-status.ts` 無此函式）；「sync-status 只以型別匯入翻譯檔且不匯入 next-intl」為 regression guard。6.3 Stage 1 以 `git archive 0d3e0da` 實跑：兩條英文 it 紅（實際為中文）、`hardcodedHan` 列 sync-status.ts:22,25,32,39-43（行號因 6.2 加 `import type` 多 1），元件在 RED 前後相同。10 個既有檔只改 import 來源（regression guard，前後皆綠）；`lib/sync/sync-status.test.ts` 的多行 import 拆成兩個 import，C9 字面指令會列出多行 import 的成員行，需人工判讀（兩階段審查皆判定屬 import 區段內變動）。全套前端（雙鎖）160 檔／1312。`removeIn: "i18n-site-shell"` 項目 0；`I18nChangeId` 聯集的 `"i18n-site-shell"` 保留（刪除需同步改既有測試 `hardcodedHan.test.ts` 的 `VALID_REMOVE_IN`，該檔不在核可清單；verify 第 2 輪 S3 更正理由）。`--list`：`[i18n]` 24、總計 947。
  > 審查：Stage 1（sonnet）APPROVED（建議：上述 C9 人工判讀；test-plan C12 第三條 grep 未排除測試檔，原文會命中 8 個既有測試檔〔兩個 E2E 檔不在 grep 的目錄內〕、非測試檔 0 命中；已於 Final Review 後修正 test-plan C12）。Stage 2（opus）APPROVED，獨立 mutation 必做 5 項轉紅、對照組綠；**已知缺口**：`CLIENT_NAMESPACES.matchmaker` 改空陣列單元測試不紅（只有 gate 的 sync.spec 抓得到）；自選 M9「多行值匯入翻譯檔」繞過 guard。建議 3 條（guard 改比對整個 import／export 敘述、`expected` 型別改 `SyncMessageKey`、搬移時遺失的兩段「為什麼」註解移回元件）留 Final Review 後一併修正。

## 7. 文件
Depends on: §6

- [x] 7.1 設定層（文件）：`nextjs-pickball/CLAUDE.md` 多語系段補上：非 React 模組回傳 key＋參數的範式（指向 `lib/sync/sync-status.ts`）、`i18n/page-metadata.ts` 與 `metaTitle` 慣例、`next-intl/server` 替身與 `onError`、`tests/zh-text/` 的用法、巢狀 provider 範圍 MUST 含 `sync` 的跨棒提醒；
  該檔其他提到被移除匯出（`syncStatusMessage`、`DATA_PENDING_MESSAGE`、`LOCAL_FALLBACK_ACTION_LABEL`、`LOCAL_FALLBACK_NOTICE`）之處——matchmaker 儲存三態段（等待中、session 無法確認、本機備援）與目錄約定的 `lib/`——改為 `sync.*`／`localFallback.notice` key 的說法；完成後 `grep -nE "syncStatusMessage\b|DATA_PENDING_MESSAGE|LOCAL_FALLBACK_(ACTION_LABEL|NOTICE)" nextjs-pickball/CLAUDE.md` 只剩說明 `tests/zh-text/` 的句子；commit（`docs:`）

## 8. 指令驗收與合併前流程
Depends on: §7

- [x] 8.1 驗收（指令）C1：三段 typecheck 皆 exit 0
  - 結果（HEAD `161bd5c`）：`pnpm -r exec tsc --noEmit`、`pnpm --filter ./hono-pickball typecheck`、`pnpm --filter ./packages/pickball-core typecheck` 三段皆 exit 0。
- [x] 8.2 驗收（指令）C2、C12：lint（雙鎖）0 errors、warning 不多於基線；三組 grep 結果
  - 結果：雙鎖 `pnpm lint` exit 0，0 errors、3 warnings（`useQuiz.ts`、`useRosterStore.ts`、`useScoreboardStore.ts` 的 unused vars，與基線相同）。C12 三條 grep（第三條已補 `| grep -v "\.test\."`）皆無命中；第三條不排除測試檔時命中 8 個既有測試檔，皆為 `tests/zh-text` 的匯入。
- [x] 8.3 驗收（指令）C3：全套 test（雙鎖）三組皆綠；前端檔數＝基線＋9、測試數＝基線＋18；後端與核心＝基線
  - 結果（Final Review 修正後於 `161bd5c` 重跑，雙鎖）：前端 160 檔／1312（基線 151／1294，＋9／＋18）、後端 28／238、核心 10／31，全綠。
- [x] 8.4 驗收（指令）C4、C14：清 `.next` 後 build（雙鎖）exit 0、路由表與 L1 相同、`git status --porcelain` 為空；HTML gzip 與 1.1 基線比較並記錄
  - 結果：清 `.next` 後雙鎖 `pnpm build` exit 0；路由表與 L1 相同（● `/[locale]`、login、matchmaker＋data／history／players／stats、quiz、tour；ƒ `/_not-found`、`/[locale]/health`、`/[locale]/scoreboard`、`/api/[[...route]]`、Proxy）；`git status --porcelain` 為空。
  - gzip -9（基線 → 現在）：`zh-TW.html` 21341 → 21674（＋333）、`en.html` 21440 → 21780（＋340）、`zh-TW/matchmaker.html` 4157 → 4612（＋455）、`en/matchmaker.html` 4147 → 4536（＋389）、`zh-TW/login.html` 3631 → 4128（＋497）、`en/login.html` 3571 → 3946（＋375），皆在數百 bytes 內。
- [x] 8.5 驗收（指令）C6、C7、C8、C9、C10、C11：`--list` 條數、實作期間未執行 E2E、相依 diff 為空、`git diff main...HEAD --stat` 與既有測試檔變動、validate、允許清單
  - 結果：C6 `--list` 總計 947（基線 940＋7）／36 檔，`--project=i18n` 24 條／6 檔。C7：實作期間未執行任何 `playwright test`。C8：相依 diff 0 行。C9：`git diff main...HEAD --stat` 58 檔，皆在 Impact 內（含本 change artifact）；禁區路徑 diff 0；既有測試檔 M 恰為清單 16 項；10 個只改 import 的檔中 8 個無輸出，`sync-status.test.ts` 與 `data-pending.spec.ts` 只列出多行 import 的成員行與 `} from` 行（人工判讀屬 import 區段）。C10：`openspec validate i18n-site-shell --strict` 有效。C11：`removeIn: "i18n-site-shell"` 項目 0、diff 新增行 0、quiz 項目在第 29 行、聯集內的 `"i18n-site-shell"` 保留。
- [x] 8.6 驗收（指令）C13：清 `.next` 後 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball --filter ./nextjs-pickball preview`（雙鎖、後端另起 :8787）以 curl 驗證各頁 `<title>` 與 HTML 內容；結果寫在本 task 後方
  - **coordinator 2026-12-05 裁定**：採方向 ②（OpenNext incrementalCache），併入本 change 為 §9；§9 完成後在最終 HEAD、repo 內以同一個 preview 重驗 C13，結果補在本 task 後方再勾選。
  - **重驗結果（§9 之後，HEAD `5a659b0`，repo 內，與 9.6 同一個 preview）**：C13 全部符合——五個中文頁與五個英文頁的 `<title>` 同下方原紀錄（逐字相同）；`/en` 含「Pickleball Guide」「Matchmaker」、不含「Loading cloud data…」、含 noindex；`/en/scoreboard`、`/en/matchmaker` 含「Loading data…」，中文 `/scoreboard`、`/matchmaker`（及 `/matchmaker/history`）含「正在載入資料…」；login、health 兩語系皆 noindex，中文 `/`、`/tour`、`/quiz`、`/scoreboard`、`/matchmaker` 無 noindex。
  - **原紀錄（裁定前）**：在 repo 內以字面指令跑 preview（:8788，後端 :8787，binding connected）時，所有 SSG 頁回 404，只有 `/scoreboard`、`/health` 回 200。`main` 匯出副本的結果相同，根因是 L1 `06fd522` 的 `dynamicParams = false` 與 OpenNext 未設 incrementalCache 的組合，非本 change 引入，詳見 design「合併前發現：OpenNext preview 下所有 SSG 頁回 404」。
  - 本 change 內容的驗證：在 `/tmp` 的 HEAD 匯出副本只套用「拿掉 `dynamicParams`」的探針修改後跑 preview（:8790，雙鎖），C13 全部符合：
    - 中文 `/login`「登入 \| 匹克球指南」、`/scoreboard`「計分板 \| 匹克球指南」、`/tour`「匹克球新手完全入門 · 互動體驗 \| 匹克球指南」、`/quiz`「規則隨堂測驗 \| 匹克球指南」、`/health`「API 連線狀態 \| 匹克球指南」，與 `main` 原始碼逐字相同。
    - 英文 `/en/login`「Sign In \| Pickleball Guide」、`/en/scoreboard`「Scoreboard \| Pickleball Guide」、`/en/tour`「Pickleball for Beginners · Interactive Tour \| Pickleball Guide」、`/en/quiz`「Rules Quiz \| Pickleball Guide」、`/en/health`「API Connection Status \| Pickleball Guide」。
    - `/en` 含「Pickleball Guide」「Matchmaker」，不含「Loading cloud data…」，且含 noindex。
    - `/en/scoreboard`、`/en/matchmaker` 含「Loading data…」，中文版同兩頁含「正在載入資料…」。
    - login、health 兩語系皆 noindex，中文公開頁無 noindex。
  - 結束後只停本次啟動的 wrangler／workerd，埠全部釋放，`/tmp` 副本已刪除。
- [x] 8.7 Final Code Review（opus，依 execution-plan）：結論與處置寫在本 task 後方；必修項處理並 commit 後才勾選（產品程式碼有改動時重跑 8.3）
  - 結論：Final Code Reviewer（opus）首輪 CHANGES REQUESTED，產品邏輯無缺陷。必修 2 項（delta spec 的 `tests/zh-text` 路徑規則前後矛盾；`sync-status.keys` 守門逐行比對可被多行匯入與 `export from` 繞過），連同裁定「合併前修」的 1、3、5（SiteNavbar 多一個 tab）、8、9、10（C12）與新發現 N1、N2，由修正 Implementer（sonnet）完成：`164e64e`（守門改以 TypeScript AST 檢查，變異 M1～M4 皆轉紅）、`975ee8c`（只動註解與縮排）、`161bd5c`（文件）。裁定不修：2（只有 2 處 `as TestLocale`，屬替身內部風格）、4（六頁參數型別已一致）、6（樣板字面型別已受 tsc 檢查；timeout 照抄既有 spec）、C9 指令（改為人工判讀）。
  - 複審：Stage 1（sonnet）APPROVED；Final 複審兼 Stage 2（opus）APPROVED，無剩餘必修。複審者改檔變異被權限分類器拒絕，改以 `/tmp` 邏輯模擬驗證 AST 守門。`require(...)` 與 `import x = require(...)` 由 ESLint `no-require-imports` 與 tsc TS1202 擋下；字串拼接的動態 import 三層都抓不到，屬刻意規避，留待之後抽共用 helper 時處理。修正動到產品檔，已依規定重跑 8.3。
- [x] 8.8 `/opsx:verify`：critical／warning／suggestion 全部逐項查證並處理（修正 commit 記在本 task 後方），直到報告全清才勾選
  - 收斂：兩輪 0／2／3 → 0／0／4，全部修正或寫明處置（design「Verify 處置紀錄」）；無未解 critical。
- [x] 8.9 驗收（指令）C5，全瀏覽器 gate（coordinator）：清 `.next` 後依序跑八個 project（`NO_COLOR=1`）；本 change 新增的 7 條 E2E 在此首次執行；結果寫在本 task 後方。失敗不得自行判定為雜訊，須雙鎖單獨重跑並附證據；英文 navbar 窄螢幕失敗時依 design「navbar 英文連結的窄螢幕字級」的 ①② 處置
  - 結果（coordinator，2026-12-05，雙鎖，HEAD `0106439`，之後只有文件 commit）：chromium 173、firefox 160＋13 skipped、mobile-chrome 170＋3 skipped、user-data 49、recording 9、i18n 24、webkit 三份 53／50／57（skipped 5／8／0）、mobile-safari 三份 53／50／57（skipped 5／8／0），全部 0 failed。
- [x] 8.10 合併（coordinator）：在 `main` 執行 `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball merge --no-ff change/i18n-site-shell` → 清 `.next` → archive；**不 push**
  - 結果：2026-12-05 合併為 `487d4fb`；合併後 install、tsc exit 0，`pnpm test` 前端 161／1313、後端 28／238、核心 10／31 全綠。

## 9. OpenNext 預產頁快取（L1 迴歸修正）
Depends on: 8.7（coordinator 2026-12-05 裁定併入本 change；8.6 依賴本節）

> 決策與查證見 design「OpenNext 預產頁改由靜態資源快取回應」。範圍只有 `nextjs-pickball/open-next.config.ts`、新檔 `nextjs-pickball/open-next.config.test.ts`、`nextjs-pickball/CLAUDE.md` 的 OpenNext 段；**SHALL NOT** 改 `app/[locale]/layout.tsx`（`dynamicParams = false` 保留）、`wrangler.jsonc`、相依，不建立任何遠端資源。

- [x] 9.1 查證（leader）：Context7 與 `@opennextjs/cloudflare` 1.19.11 原始碼確認匯入路徑、不需新 binding／遠端資源、快取在 preview／deploy 時填入、Workers Builds 設定不需變更、ƒ 路由不受影響；結果寫在 design 該 Decision
- [x] 9.2 `TDD` RED：新增 `nextjs-pickball/open-next.config.test.ts`，it「預產頁使用 Workers 靜態資源快取並啟用快取攔截」（斷言見 test-plan）；單檔指令實際看到紅燈並貼出輸出；commit `test:`
  - 結果：`00b7e33`。RED 前後 `open-next.config.ts` 相同（`git show 00b7e33^:` 與 `00b7e33:` 一致）。單檔紅燈為斷言失敗：`AssertionError: expected 'string' to be 'function'`（`typeof config.default.override?.incrementalCache`，未設定時為 `"dummy"`），Tests 1 failed。
- [x] 9.3 GREEN：`nextjs-pickball/open-next.config.ts` 改為 design 該 Decision 的設定，檔頭註解改寫（說明為何需要、唯讀不支援 revalidate、`dynamicParams = false` 依賴它）；單檔綠、`tsc` exit 0；commit `fix:`
  - 結果：`2f91874`。單檔 1 passed；`tsc` 首跑因 `config.middleware` 為聯集型別（只有 external 變體有 `override`）而 exit 1，測試檔加窄化 helper 後 exit 0，斷言不變（併入同一 commit）。Stage 2 建議後以 `5a659b0` 把設定檔縮排改為 2 空格（與同目錄設定檔一致，內容不變）。
- [x] 9.4 `設定層` 文件：`nextjs-pickball/CLAUDE.md`「Cloudflare Workers 部署（OpenNext）」段的 `open-next.config.ts` 說明改為現行設定與限制（唯讀、快取在 preview／deploy 時填入、`dynamicParams = false` 依賴它）；commit `docs:`
  - 結果：`58c7ab5`。
- [x] 9.5 Stage 1（sonnet）→ Stage 2（opus），結論記在本 task 後方
  - Stage 1（sonnet）APPROVED，無必修：it 名稱與錨點逐字一致、紅燈為真、範圍只有三檔、註解與 CLAUDE.md 陳述與 design 查證一致。
  - Stage 2（opus）APPROVED，無必修；逐一讀 `@opennextjs/aws` 4.0.2 原始碼確認：ƒ 路由不在 `routes`／`dynamicRoutes`、攔截在中間件 rewrite 之後且命中時合併中間件標頭、未知網址經 `handleFallbackFalse` 改寫為 `/404` 後讀不到快取而交回 Next server、RSC 與 segment prefetch 由快取回應、dummy tag cache 不會誤判過期。建議 ① 設定檔縮排與同目錄一致 → 採納（`5a659b0`）；② 測試 helper 可再精簡 → 不改（現寫法正確）；③ C15 加驗 `x-opennext-cache: HIT` → 採納，見 9.6。
- [x] 9.6 驗收（指令）C15：preview curl 矩陣（最終 HEAD、repo 內、雙鎖）；結果寫在本 task 後方，並據此重驗 8.6
  - 結果（產品程式碼的最終 HEAD `5a659b0`；之後只有 openspec 文件 commit）：先確認 :3005／:8787／:8790 無程序，清 `.next`、`.open-next` 後雙鎖 `opennextjs-cloudflare build` exit 0；`pnpm dev:api`（:8787）＋雙鎖 `opennextjs-cloudflare preview --port 8790`，log 有「Populating Workers static assets...」、`env.HONO_API (hono-pickball) … [connected]`。curl（不跟隨轉址）：

    | 路徑 | 狀態 | lang | x-opennext-cache | `<title>`／Location |
    |---|---|---|---|---|
    | `/` | 200 | zh-Hant | HIT | 匹克球新手完全入門：規則與球拍選購一次搞懂 |
    | `/en` | 200 | en | HIT | Pickleball for Beginners: Rules and Paddle Buying Guide |
    | `/login`／`/en/login` | 200／200 | zh-Hant／en | HIT | 登入 \| 匹克球指南／Sign In \| Pickleball Guide |
    | `/tour`／`/en/tour` | 200／200 | zh-Hant／en | HIT | 匹克球新手完全入門 · 互動體驗 \| 匹克球指南／Pickleball for Beginners · Interactive Tour \| Pickleball Guide |
    | `/quiz` | 200 | zh-Hant | HIT | 規則隨堂測驗 \| 匹克球指南 |
    | `/matchmaker`／`/en/matchmaker` | 200／200 | zh-Hant／en | HIT | 全站預設標題（該頁無自有 metadata） |
    | `/matchmaker/history`／`/en/matchmaker/stats` | 200／200 | zh-Hant／en | HIT | 同上 |
    | `/scoreboard?match=m1`／`/en/scoreboard` | 200／200 | zh-Hant／en | （無，ƒ） | 計分板 \| 匹克球指南／Scoreboard \| Pickleball Guide |
    | `/health`／`/en/health` | 200／200 | zh-Hant／en | （無，ƒ） | API 連線狀態 \| 匹克球指南／API Connection Status \| Pickleball Guide |
    | `/zh-TW`／`/zh-TW/matchmaker` | 307／307 | — | — | `/`／`/matchmaker` |
    | `/no-such-page`／`/foo.txt` | 404／404 | zh-Hant | — | 找不到頁面 \| 匹克球指南 |
    | `/en/no-such-page`／`/en/matchmaker/xyz` | 404／404 | en | — | Page Not Found \| Pickleball Guide |
    | `/api/health` | 200 | — | — | JSON `service: "hono-pickball"`（service binding） |
    | `/icon.svg` | 200 | — | — | `Content-Type: image/svg+xml` |

    四個 404 的 HTML 皆不含 `__next_error__`，為完整 404 頁；所有回應 `Set-Cookie` 0 個。另以 `RSC: 1` 請求 `/en/tour`、`/matchmaker/history`：200、`text/x-component`、`x-opennext-cache: HIT`。結束後只停本次啟動的 heavy.py／pnpm 程序群組，三個埠皆釋放、鎖已釋放
- [x] 9.7 驗收（指令）重跑 C1（tsc 三段）、C2（lint）、C3（全套 test，前端＝基線＋10／＋19）、C4（清 `.next` 後 build，路由表不變、工作樹乾淨）、C10（validate）；結果寫在本 task 後方
  - 結果（HEAD `5a659b0`）：C1 三段 tsc 皆 exit 0；C2 雙鎖 `pnpm lint` exit 0，0 errors／3 warnings（與基線相同）；C3 雙鎖 `pnpm test` 全綠：前端 161 檔／1313（基線 151／1294，＋10／＋19）、後端 28／238、核心 10／31；C4 清 `.next` 後雙鎖 `pnpm build` exit 0，路由表與 8.4 相同（● `/[locale]`、login、matchmaker＋data／history／players／stats、quiz、tour；ƒ `/_not-found`、`/[locale]/health`、`/[locale]/scoreboard`、`/api/[[...route]]`、Proxy），`git status --porcelain` 為空；C10 見本 commit 前的 `openspec validate --strict`
