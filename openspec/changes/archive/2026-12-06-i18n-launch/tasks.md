# Tasks: i18n-launch

> **TDD 三步**（root `CLAUDE.md`）：RED（先寫失敗測試，以單檔指令在 shell 實際看到紅燈並貼出輸出）→ GREEN（最小實作至綠）→ REFACTOR（無壞味道註記 skipped）。
> 單檔測試（免鎖；**`--run` 前不可加 `--`**；**不要用 `pnpm --dir <root> --filter ./<ws>`**，cwd 不在 root 時會 "No projects matched" 且 exit 0）：
> `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <路徑>`
>
> **實作期間不執行 E2E**（使用者 2026-12-05 指示）：E2E spec 照寫照 commit，leader 與所有 subagent 都不跑 `playwright test`，只做 tsc 與
> `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec playwright test --list <spec 路徑>` 載入檢查。
> 以 E2E 驗收的 task 標「E2E 驗收（合併前 gate）」，不標 RED／GREEN，**不得宣稱看過紅燈**；執行由 coordinator 在合併前全瀏覽器 gate 一次跑（§11）。
>
> **重負載雙鎖**（全套 eslint、全套 vitest、build）：`/tmp/lock-fast.sh nextjspickball "<說明>"` → 取鎖後 `uptime` 確認 load < 20 →
> `python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- <指令>` → `/tmp/heavy-lock.sh release nextjspickball`；不得在 heavy.py 內再包 heavy.py；單檔測試免鎖。
>
> **`.next` 清除**：每次 build 前先停本 repo 的 dev server（`lsof -i :3005 -i :8787`，只 kill 路徑含 `Desktop/project/nextjs-pickball` 的 PID，禁止 `pkill -f`），再 `rm -rf /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/.next`。
>
> **紅燈要是真的**：加入即綠者 MUST 誠實標註 regression guard，**SHALL NOT 用「改斷言看紅再改回」偽造紅燈**。紅燈宣稱一律以 `git show <RED commit>^:<path>` 機械複驗。
> RED 若因匯入尚不存在的模組而成為型別錯誤，主 repo 的 Stop hook 會擋：**RED 與對應 GREEN MUST 在同一個 subagent 任務內連續完成**，組結束時三段型別檢查（C1）MUST exit 0。
>
> **標註**：`TDD`；`regression guard`；`E2E 驗收（合併前 gate）`；`設定層`（文件；TDD 例外層，以指令驗收）；`驗收（指令）`。
>
> **範圍**：見 proposal Impact。**不新增或升級任何相依**、不新增翻譯 key、無 migration、禁止任何遠端 CF 操作、**不 push**。
>
> **授權改動的既有測試**：只有 design「既有測試檔變動清單」的 7 項（第 7 項為 coordinator 核可的 Q6），且只改清單寫明的那幾處；**既有 it／test 的名稱一律不得修改**。
> **授權改動的主 spec**：無（delta 在 archive 時同步）。
>
> **coordinator 已裁決（2026-12-05，design Open Questions）**：Q2 不加 HTML `<link rel="alternate">`；Q3 照提案（§1.2 ③ 補 MODIFIED 只改括註，審查追加 `api-connectivity`）；Q4 不清 `I18nChangeId`／`VALID_REMOVE_IN`；Q5 以 `hardcoded-han-final.test.ts` 完整清單比對；Q6 核可第 7 項；Q7 術語表留在 runbook，root `CLAUDE.md` 指向 `docs/i18n-runbook-l1-l9.md`。

## 1. 對齊與查證（leader，不寫產品程式碼）

- [x] 1.1 驗收（指令）：確認分支為 `change/i18n-launch`、工作樹除本 change artifact 外乾淨；`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball install` 後 lockfile 零變動；
  雙鎖跑 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball test`（記錄三組檔數／測試數）、三段型別檢查、`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball lint`（errors／warnings）、`playwright test --list`（各 project 條數）；
  清 `.next` 後雙鎖 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball build`，記錄前端路由表；回填 environment.md Verification 並 commit（`chore:`）
- [x] 1.2 驗收（指令）：**對齊 `main`**。先以 `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball log main --oneline` 確認 L4～L8 五棒（`i18n-scoreboard`、`i18n-matchmaker-play`、`i18n-matchmaker-data`、`i18n-guide-tour`、`i18n-quiz`）都已合併且封存（`openspec/changes/archive/` 下有五個目錄）；任一棒缺，停下回報 coordinator，不得開工。接著依序：
  ① **主 spec 重貼**：讀當時的 `openspec/specs/{i18n,site-navbar,dev-workflow}/spec.md`，本 change 每條 MODIFIED 以**當時主 spec 原文為底**重寫（只保留本棒的增修）；以 python 逐段比對確認除本棒增修外與主 spec 逐字相同（腳本只寫在 `/tmp`），並量每條 Requirement 本文（第一個 Scenario 之前）字數 ≤ 500；REMOVED「英文版上線前不進搜尋索引」確認名稱仍存在；
  ② **允許清單**：讀 `nextjs-pickball/i18n/hardcoded-han-allowlist.ts`；若仍有 `removeIn` 非 `null` 的項目或以 `/` 結尾的項目，停下回報；把當時全部 `path` 加上 `nextjs-pickball/i18n/locale-names.ts` 排序後寫進 design Decision 11 作為 `FINAL_PATHS`；
  ③ **其他 capability 的過時括註**（Open Questions Q3，已裁決照提案）：讀 `openspec/specs/{quiz,scoreboard,tour-experience}/spec.md` 的「之 metadata」三條與 `openspec/specs/api-connectivity/spec.md`「`/health` 為內部診斷路由」；在本 change 新增 `specs/{quiz,scoreboard,tour-experience,api-connectivity}/spec.md` 的 MODIFIED，以當時原文為底只改「英文版上線前…noindex」括註，同樣腳本比對（Scenario 一條都不得少）與量字數；本文超過 500 字者（propose 時 `tour-experience` 506、`api-connectivity` 710）在不改語意下精簡，精簡內容逐條記入 design Open Questions Q3；
  ④ **metadata 頁面清單**：`grep -rl "generateMetadata" /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/app/\[locale\]` 寫定 `layout.metadata.test.ts` 的頁面清單（排除 layout 本身），記入 design Decision 9；
  ⑤ **E2E 路由與種資料**：列出 `app/[locale]/**/page.tsx` 對應的全部路由，與 design Decision 13 的 13 條比對，增減寫回 Decision 13 與 test-plan；讀 `lib/matchmaker/storage-keys.ts` 與 L5／L6 封存後的 `data-testid`，寫定 no-cjk 與資料保留 E2E 的種資料 key 與等待條件；
  ⑥ **離開確認文案**：讀 L4 封存後 `messages/en.json` 的錄影離開確認對話框名稱與兩個按鈕的 key，寫進 test-plan「錄影中按語系切換鈕先確認…」列；
  ⑦ **既有測試盤點重跑**：以 design「既有測試檔變動清單」的三類搜尋（中文／數量、完整比對、noindex）重跑一次，另 grep 既有 E2E 中以 `document.body.innerText`、`page.locator("body")`、`banner`／`header` 斷言中日韓字元者（**必查 L7 的 `tests/e2e/i18n/{guide,tour}.spec.ts`**：Wave 3 裁定③後應已先移除 `header`、`[role="banner"]` 等元素；若仍斷言整個 body 而未排除 `header`，切換鈕的「繁體中文」會讓它們轉紅）與以 Tab 走訪的 E2E（目標前可聚焦元素數 +1 後仍低於上限）；結果與清單比對；有新增受影響的既有測試檔，停下回報 coordinator（L2、L3 曾因漏列而 BLOCKED）；
  ⑧ **重疊檔案**：依 design「與 L4～L8 重疊的檔案」表逐列核對，行號漂移只更新表格；
  ⑨ 重算 design「navbar 空間實測」（選做：L4～L8 若改了 navbar 文案或 `AccountEntry`，以一次性腳本在 `/tmp` 重量 320～1280 的剩餘空間；結果寫回 design）。
  `DO_NOT_TRACK=1 openspec validate i18n-launch --strict` exit 0 後 commit（`docs(openspec):`），對齊結果記入 design.md Open Questions 新增一點
- [x] 1.3 驗收（指令）：**Context7 查證**（`resolve-library-id` → `query-docs`），結論記入 design.md Open Questions 第 1 點：
  ① next-intl 4.16.3：`Link` 帶 `locale` 時 `localePrefix: "as-needed"` 下預設語系的 `href` 是否帶 `/zh-TW` 前綴；`useRouter().push(href, { locale })` 的參數語意；中間件 `alternateLinks` 預設值與 `Link` 標頭格式；`usePathname` 是否去掉語系前綴；
  ② Next.js 16：metadata 淺層合併對 `openGraph` 的行為；`openGraph.locale`／`alternateLocale` 的輸出 tag；
  ③ 以 `printf '<元件原始碼>' | pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec eslint --stdin --stdin-filename components/layout/Probe.tsx` 重跑兩個探針：`<a href="/en/quiz">` 應報 `@next/next/no-html-link-for-pages`、`<a href={href}>` 應 0 error。
  任一項與 design 不同時停下回報 coordinator，不得自行改設計

## 2. 目標網址純函式（i18n）

Depends on: §1

- [x] 2.1 RED（TDD）：新增 `nextjs-pickball/i18n/locale-switch.test.ts`，三條 it「中文網址切換到英文時加上 /en 前綴並保留查詢字串與錨點」「英文網址切換到中文時去掉 /en 前綴並保留查詢字串與錨點」「切換目標為另一個語系」（斷言照 test-plan）；單檔執行貼出紅燈（模組不存在）
  - 紀錄：單檔執行 `Test Files  1 failed (1)`、`Tests  no tests`，原因為 `@/i18n/locale-switch` 無法解析（模組不存在）；真紅燈。
- [x] 2.2 GREEN（TDD）：新增 `nextjs-pickball/i18n/locale-switch.ts`：`switchTargetLocale`、`localeSwitchHref`（經 `splitLocalePrefix`，只依賴 `i18n/routing.ts` 與 `i18n/locale-path.ts`，不匯入 next-intl 與 React）；2.1 綠；commit（`test:` 2.1、`feat:` 2.2 各一）
  - 紀錄：單檔 `Test Files  1 passed (1)`、`Tests  3 passed (3)`。
- [x] 2.3 REFACTOR：檢視前綴組合的分支是否可讀；無壞味道註記 skipped
  - 紀錄：REFACTOR skipped（分支僅三段、已有註解，無壞味道）。

## 3. 允許清單最終狀態（i18n）

Depends on: §1

- [x] 3.1 RED（TDD）：新增 `nextjs-pickball/i18n/hardcoded-han-final.test.ts`，it「允許清單只剩永久項目且與最終清單完全相同」：`FINAL_PATHS` 為 §1.2 ② 寫定的排序陣列（含 `nextjs-pickball/i18n/locale-names.ts`），斷言每項 `removeIn === null`、`path` 不以 `/` 結尾、排序後 `path` 陣列 `toEqual(FINAL_PATHS)`；單檔執行貼出紅燈（清單尚無 `locale-names.ts`）
  - 紀錄：單檔執行 `Test Files  1 failed (1)`、`Tests  1 failed (1)`；差異為預期陣列多出 `nextjs-pickball/i18n/locale-names.ts`（清單尚無該項）；真紅燈。
- [x] 3.2 GREEN（TDD）：新增 `nextjs-pickball/i18n/locale-names.ts`（`LOCALE_NATIVE_NAMES: Record<Locale, string>`，`zh-TW` 為「繁體中文」、`en` 為「English」，註解寫明依術語表不翻譯）；`hardcoded-han-allowlist.ts` 加入 `{ path: "nextjs-pickball/i18n/locale-names.ts", removeIn: null, reason: <design Decision 11 原文> }`；
  先只建檔、不加項目，單檔跑既有 `i18n/hardcodedHan.test.ts` 確認轉紅且列出的檔案只有 `locale-names.ts`（核對用，貼出輸出，不另計 TDD 循環），再加項目；3.1、`hardcodedHan.test.ts`、`hardcoded-han-core.test.ts` 與 L4～L8 的 `hardcoded-han-*.test.ts` 皆綠（零修改）；commit（`test:` 3.1、`feat:` 3.2 各一）；REFACTOR skipped（無壞味道）
  - 紀錄：只建 `locale-names.ts`、未加項目時，`hardcodedHan.test.ts` 轉紅（`Tests  1 failed | 4 passed (5)`），列出的只有 `nextjs-pickball/i18n/locale-names.ts:6`；加項目後 3.1、`hardcodedHan`、`hardcoded-han-core`、L4～L8 的 `hardcoded-han-*.test.ts` 皆綠，零修改。
- [x] 3.3 驗收（指令）：確認 `I18nChangeId` 與 `hardcodedHan.test.ts` 的 `VALID_REMOVE_IN` 未被改動（Open Questions Q4 已裁決不清），於本 task 註明
  - 紀錄：`git diff main -- nextjs-pickball/i18n/hardcodedHan.test.ts` 無輸出；`I18nChangeId` 聯集仍為 8 個 id（allowlist 檔只新增一個項目，未動型別）。

> **A 組（§2、§3）審查紀錄**：commit `70b130dd`（test 2.1）、`0c1286d2`（feat 2.2）、`c9e98334`（test 3.1）、`8476bfb6`（feat 3.2／3.3）、`ff495c0d`（test：最終清單比對兩邊皆 `.sort()`，讓對照組「換順序」維持綠；RED 時 `FINAL_PATHS` 已排序，語意等價）。Stage 1（sonnet）APPROVED：it 名稱逐字一致、兩個 RED 以 `git show <commit>^:<path>` 複驗為真紅、既有測試檔零修改。Stage 2（opus）APPROVED：獨立 mutation 19＋9 項，指定變異全紅、兩個對照組維持綠；存活 5 項（`find` fallback、`prefix` 寫死、首頁判斷等價寫法、以 `currentPath` 取代 `href` 的兩項）判定為等價或在兩語系設定下不可達，不補測試；上層目錄項目（`nextjs-pickball/`、`nextjs-pickball/i18n/`）只有新守門測試抓得到，漏洞已堵。

## 4. 切換鈕元件與 navbar 版面（site-navbar）

Depends on: §2、§3

- [x] 4.1 RED（TDD）：新增 `nextjs-pickball/components/layout/LocaleSwitcher.test.tsx`，五條 it「中文語系的切換鈕指向英文版同一路徑且以英文書寫語言名稱」「英文語系的切換鈕指向中文版同一路徑且以繁體中文書寫語言名稱」「操作切換鈕時以目前網址的查詢字串與錨點更新目標網址」「切換鈕是原生連結且不攔截點擊」「切換鈕共用導航項目的版面 class 且不帶 aria-current」（替身：`next/navigation` 的 `usePathname`、`useRouter`；語系以 `setTestLocale`）；單檔執行貼出紅燈（元件不存在）
  - 紀錄：紅燈：單檔執行 `Test Files 1 failed`、`Failed to resolve import "./LocaleSwitcher"`（元件不存在，commit 442aad63）；GREEN 後 5 條皆綠
- [x] 4.2 GREEN（TDD）：新增 `nextjs-pickball/components/layout/LocaleSwitcher.tsx`（`"use client"`，props `{ solid: boolean }`；`useLocale`、`@/i18n/navigation` 的 `usePathname`、`switchTargetLocale`、`localeSwitchHref`、`LOCALE_NATIVE_NAMES`、`htmlLangOf`；`Languages` 圖示 `size-4 aria-hidden`；名稱 `sr-only lg:not-sr-only`；`onPointerDown`／`onFocus`／`onKeyDown`／`onMouseEnter` 以 `window.location` 更新 `href`；不攔截點擊、不用 `useSearchParams`、不加 `aria-label`）；4.1 綠；commit（`test:` 4.1、`feat:` 4.2 各一）
  - 紀錄：GREEN（ae51371b）：LocaleSwitcher.test.tsx 5 passed；ESLint 0 error，無 eslint-disable
- [x] 4.3 RED（TDD）：新增 `nextjs-pickball/components/layout/SiteNavbar.locale-switcher.test.tsx`，三條 it「語系切換鈕位於帳號入口之後且在導航連結區塊之外」「窄螢幕下導航連結之間不留間距」「logo 文字在中文語系自 md、英文語系自 lg 起顯示」；並依 design「既有測試檔變動清單」第 1 項只改 `SiteNavbar.test.tsx` it「窄螢幕下導航連結內距與容器間距依斷點遞減」的 token 期望與第 190 行註解舉例；兩檔單檔執行貼出紅燈（四條 it 皆紅）
  - 紀錄：紅燈（f79242de）：`Test Files 2 failed`、`Tests 4 failed`——語系切換鈕位置（無 data-locale-switcher）、nav `gap-0`、品牌名 `md:inline`、SiteNavbar.test.tsx 的 `px-1` 四條皆紅；SiteNavbar.tsx／navItemStyles.ts 於該 commit 未動
- [x] 4.4 GREEN（TDD）：`navItemStyles.ts` 的 `NAV_ITEM_BASE` 改為 `px-1 … max-[375px]:px-0.5 sm:px-3`；`SiteNavbar.tsx`：`<nav>` 改 `gap-0 sm:gap-1`、品牌名中文 `hidden md:inline`／英文 `hidden lg:inline`、在 `<AccountEntry />` 之後渲染 `<LocaleSwitcher solid={solid} />`；
  同一 commit 依清單第 2 項只改 `SiteNavbar.en.test.tsx` it「英文語系的 navbar 顯示英文品牌與五個英文連結」的最後一個斷言（複製 header、移除 `[data-locale-switcher]` 後比對）——配合改動，非 RED；
  4.3、`SiteNavbar.test.tsx`、`SiteNavbar.en.test.tsx`、`AccountEntry.test.tsx`、`AccountEntry.en.test.tsx` 全綠；改動檔 ESLint 0 error；commit（`test:` 4.3、`feat:` 4.4 各一）
  - 紀錄：GREEN（a9acc52c）：LocaleSwitcher、SiteNavbar.locale-switcher、SiteNavbar、SiteNavbar.en、AccountEntry、AccountEntry.en、hardcodedHan 共 7 檔 39 passed；SiteNavbar.en.test.tsx 為配合改動（非 RED）；mutation 10 項皆轉紅、對照組（Languages 換 Globe）維持綠
- [x] 4.5 REFACTOR：檢視 `LocaleSwitcher` 四個事件處理是否可合併為單一 handler、品牌名的語系 class 是否與 `EN_NARROW_LINK_CLASS` 寫法一致；無壞味道註記 skipped
  - 紀錄：REFACTOR：skipped——四個事件處理已共用單一 `refreshHref`；品牌名 class 以 `ZH_BRAND_CLASS`／`EN_BRAND_CLASS` 常數、`locale === "en"` 切換，與 `EN_NARROW_LINK_CLASS` 寫法一致，無壞味道
  - Stage 2 退回：補兩條 regression guard（英文語系操作更新、換頁不沿用舊目標網址），現行實作即綠，非 TDD；mutation（operated 存 window 路徑、拿掉 pathname 比對）各自轉紅
  - refactor：拿掉 LocaleSwitcher 多餘的 `useLocale() as Locale` 轉型與 Locale 型別匯入；navItemStyles.ts 註解列入 LocaleSwitcher

> **B 組（§4）審查紀錄**：commit `442aad63`（test 4.1）、`ae51371b`（feat 4.2）、`f79242de`（test 4.3）、`a9acc52c`（feat 4.4）、`0a8145f0`（chore）、`5c3de6e0`（test：第 190 行註解舉例改為新 token）、`a0d74204`（test：兩條 regression guard）、`f2199315`（docs：test-plan 補列）、`3305f9f8`（refactor：拿掉多餘 `as Locale`、navItemStyles 註解列入 LocaleSwitcher）、`4f7b1c33`（chore）。Stage 1（sonnet）第一輪 CHANGES_REQUESTED：`SiteNavbar.test.tsx` 第 190 行註解舉例新舊混用（`max-[375px]:px-1.5`）→ 改為「px-1 與 max-[375px]:px-1」後 APPROVED；兩個 RED 以 `git show <commit>^:<path>` 複驗為真紅、既有測試檔只動授權處。Stage 2（opus）第一輪 CHANGES_REQUESTED：獨立 mutation 37 項，存活的「拿掉 `operated.pathname === pathname`」（換頁後指向上一頁的另一語系版本）與「operated 改存 window 路徑」（英文版操作更新失效）無測試守住 → 補兩條 regression guard 後兩者皆被殺，APPROVED；其餘存活（`onMouseEnter`、`gap-1.5`、圖示 `aria-hidden` 等價、`solid` 寫死）判定不補。事件時序：React 19 離散事件的 SyncLane 更新在 microtask 提交（非事件派送內同步），真實使用者操作時 pointerdown／keydown 與 click 分屬不同 task，`useLeaveConfirm` 讀得到新 `href`；只有程式化同步連發會讀到舊值，等同已接受的「只派送 click」退化——design Decision 4 結論成立，措辭較精確的版本記於此。

## 5. 離開 404 頁的跨語系重新載入（i18n、dev-workflow）

Depends on: §1

- [x] 5.1 RED（TDD）：新增 `nextjs-pickball/components/layout/ReloadOnPathnameChange.locale.test.tsx`，兩條 it「去掉語系前綴後相同但實際網址不同的 pathname 改變也會整頁重新載入」「實際網址未改變時不重新載入」（`vi.unmock("next-intl")`、`vi.unmock("@/i18n/navigation")`、`NextIntlClientProvider locale="en"`，寫法照 `i18n/navigation.test.tsx`）；單檔執行貼出第一條紅燈；第二條改前即綠，標 regression guard
  - 紀錄：真紅燈 commit 01534055：第一條 `expected "vi.fn()" to be called 1 times, but got 0 times`（Tests 1 failed | 1 passed）；第二條「實際網址未改變時不重新載入」改前即綠，標 regression guard
- [x] 5.2 GREEN（TDD）：`ReloadOnPathnameChange.tsx` 改為從 `next/navigation` 匯入 `usePathname`，上一行 `// eslint-disable-next-line no-restricted-imports -- <design Decision 6 的理由>`；5.1 兩條綠、既有 `ReloadOnPathnameChange.test.tsx` 綠（零修改）；該檔 ESLint 0 error；commit（`test:` 5.1、`fix:` 5.2 各一）；REFACTOR skipped（單行改動）
  - 紀錄：commit c20ee618；`ReloadOnPathnameChange.test.tsx` 零修改仍綠、5.1 兩條綠、ESLint 0 error；變異（改回 @/i18n/navigation）5.1 第一條轉紅；對照組 useRef→useState 維持綠；REFACTOR skipped（單行改動）

## 6. 搜尋索引與語系宣告（i18n）

Depends on: §1

- [x] 6.1 RED（TDD）：依清單第 5 項改寫 `nextjs-pickball/i18n/seo.test.ts`：刪兩條 `robotsForLocale` it，新增 it「中文語系的 Open Graph 語系為 zh_TW 並宣告英文替代語系」「英文語系的 Open Graph 語系為 en_US 並宣告中文替代語系」；新增 `nextjs-pickball/app/[locale]/layout.metadata.test.ts`，it「全站預設 metadata 兩個語系皆不設定 robots 並依語系輸出 Open Graph 語系」（`vi.mock("../site-document")` 隔離字型與 CSS）；兩檔單檔執行貼出紅燈
  - 紀錄：RED 真紅燈：`seo.test.ts` 兩條皆 `TypeError: openGraphFor is not a function`；`layout.metadata.test.ts` 失敗於 `zh-TW: expected true to be false`（`robots` 鍵仍存在）。以 `git show 8b4df7f9^:<path>` 複驗：兩個新測試檔／舊版 `seo.ts` 與 `layout.tsx` 在 RED 前後內容相同，新檔 RED 前不存在。commit `8b4df7f9`
- [x] 6.2 GREEN（TDD）：`i18n/seo.ts` 刪除 `robotsForLocale`／`LocaleRobots`，新增 `openGraphFor`；`app/[locale]/layout.tsx` 的 `generateMetadata` 改回傳 `openGraph: openGraphFor(locale)`、不再有 `robots`；`i18n/page-metadata.ts` 的淺層合併註解改為「`openGraph` 只能由 layout 提供」；依清單第 6 項只改 `app/[locale]/metadata.test.ts` 第 97～98 行註解；
  6.1 綠、`metadata.test.ts`、`page-metadata.test.ts`、`login/page.test.ts`、`health/page.test.ts` 綠；`grep -rn robotsForLocale nextjs-pickball` 無命中；commit（`test:` 6.1、`feat:` 6.2 各一）
  - 紀錄：GREEN 完成；單檔 `seo.test.ts`、`layout.metadata.test.ts`、`metadata.test.ts`、`page-metadata.test.ts`、`login/page.test.ts`、`health/page.test.ts` 皆綠；`robotsForLocale` 無命中；`metadata.test.ts` 只改第 97～98 行註解。commit `02456292`
- [x] 6.3 regression guard：在 `layout.metadata.test.ts` 新增 it「各頁 generateMetadata 不回傳 openGraph」（頁面清單照 §1.2 ④）；加入即綠，誠實標註；commit（`test:`）
  - 紀錄：regression guard（加入即綠，非 TDD 紅燈）：目前沒有頁面回傳 `openGraph`。commit `e91c67e4`
- [x] 6.4 regression guard：新增 `nextjs-pickball/i18n/hreflang.test.ts`（`// @vitest-environment node`），it「中間件回應帶兩個語系與 x-default 的 hreflang Link 標頭」；加入即綠，誠實標註；若 node 與 happy-dom 環境皆無法載入中間件，停下回報（design Risks 備案）；commit（`test:`）
  - 紀錄：regression guard（加入即綠，非 TDD 紅燈）：`// @vitest-environment node` 可直接載入 `middleware.ts`，無需備案。commit `376b6b21`
- [x] 6.5 REFACTOR：檢視 `openGraphFor` 的對照表寫法；無壞味道註記 skipped
  - 紀錄：skipped：`openGraphFor` 以 `OPEN_GRAPH_LOCALES` 對照表加過濾推導替代語系，無壞味道

> **D 組（§6）審查紀錄**：commit `8b4df7f9`（test 6.1）、`02456292`（feat 6.2）、`e91c67e4`（test 6.3，regression guard）、`376b6b21`（test 6.4，regression guard）、`296773c8`（chore）。Stage 1（sonnet）APPROVED：it 名稱逐字一致、6.1 RED 以 `git show 8b4df7f9^:<path>` 複驗為真紅、既有測試檔只動清單第 5、6 項（`metadata.test.ts` 只改第 98 行註解）、無 `alternates`／`metadataBase`、`robotsForLocale` 無殘留。Stage 2（opus）APPROVED：還原 RED 前實作重跑確認 `Test Files 2 failed`、`Tests 3 failed`；獨立 mutation 20 項（6 頁逐一加 `openGraph: {}`、`alternateLinks: false`、layout `title`／`description`／`icons`／`robots` 各項）全紅，對照組（鍵順序對調）綠，無存活；hreflang 斷言比對含 `<url>` 的完整片段，x-default 指錯網址抓得到；layout `generateMetadata` 未讀 cookie／header，SSG 不受影響。

## 7. 離開保護的跨語系分支（i18n）

Depends on: §1

- [x] 7.1 regression guard：新增 `nextjs-pickball/components/scoreboard/Scoreboard.locale-switch.test.tsx`，it「錄影離開確認後前往另一語系的連結以該語系導覽」（替身沿用 `Scoreboard.test.tsx`：`next/navigation` 的 `useRouter`、`@/hooks/useScoreboardStore`、`@/hooks/useRecordingSession` 保護狀態；對話框與按鈕文案依 L4 封存後的寫法）；加入即綠，誠實標註；`Scoreboard.tsx` 與 `Scoreboard.test.tsx` 零修改；commit（`test:`）
  - 紀錄：regression guard（跨語系分支 L1 已實作，加入即綠）；commit 27dc9166；變異（Scoreboard 跨語系分支不帶 locale）轉紅後已還原，Scoreboard.tsx 零改動

> **C 組（§5、§7）審查紀錄**：commit `01534055`（test 5.1）、`c20ee618`（fix 5.2）、`27dc9166`（test 7.1，regression guard）、`8970d802`（chore）。Stage 1（sonnet）APPROVED：it 名稱逐字一致、5.1 RED 以 `git show 01534055^:<path>` 複驗為真紅、既有測試檔與 `Scoreboard.tsx` 零修改、C3 唯一命中 `ReloadOnPathnameChange.tsx`；7.1 沿用 `Scoreboard.test.tsx` 既有的「場次失效」替身（不渲染錄影面板）＋保護快照，GIVEN「錄影有未存檔的成果」仍成立，判定為沿用而非偏離；`MISSING_MESSAGE: recording.stopReason.undefined` 為替身快照缺 `stopReason`，非產品 bug。Stage 2（opus）APPROVED：獨立 mutation 11 項，指定兩項皆紅、對照組（`useRef`→`useState`）綠；存活的「移除 `useEffect` 依賴陣列」為等價變異、「同語系分支也帶 locale」由既有 `Scoreboard.test.tsx` 抓到；以 `--report-unused-disable-directives-severity error` 確認 disable 註解有效；Next 16.2.9 client 端 `usePathname` 取自瀏覽器網址（rewrite 只影響 server），首次渲染不會誤觸 reload。E2E gate 注意：8.2 從 404 頁切換時確認沒有 reload 迴圈；8.6 錄影確認離開後的跨 `[locale]` soft navigation 以落地網址與 `<html lang>` 為準（design Risks）。

## 8. E2E（只寫、只 `--list`，不執行）

Depends on: §4、§5、§6、§7

- [x] 8.1 E2E 驗收（合併前 gate）：新增 `nextjs-pickball/tests/e2e/specs/navbar-locale-switcher.spec.ts`（五個瀏覽器 project）：test「語系切換鈕在各寬度完整落在視口內且導航列不溢出」（8 個寬度；`/api/session` 以 `page.route` 回啟用且未登入；等字型載入後量測）、test「中文頁的語系切換鈕前往英文版同一路徑並保留查詢字串與錨點」；同一 commit 依清單第 7 項只改 `nextjs-pickball/tests/e2e/specs/navbar-account-entry.spec.ts` 第 259～260 行註解（以 §1.2 時行號為準）
  - 紀錄：E2E 驗收（合併前 gate），未執行、不宣稱紅燈：`--list` 五個瀏覽器各 2 條（共 10）；commit 7d9bb70c（同 commit 只改 `navbar-account-entry.spec.ts` 第 259～260 行註解，`--list` 仍每瀏覽器 2 條）。寬度矩陣在頁內量切換鈕右緣與容器內容框、`scrollWidth`；語言名稱取自 `LOCALE_NATIVE_NAMES`。
- [x] 8.2 E2E 驗收（合併前 gate）：新增 `nextjs-pickball/tests/e2e/i18n/locale-switcher.spec.ts`：test「英文頁的語系切換鈕前往中文版同一路徑並保留查詢字串與錨點」「關閉 JavaScript 時切換鈕仍指向另一語系的同一路徑」（`test.use({ javaScriptEnabled: false })` 放獨立 describe）「以鍵盤操作切換鈕也保留查詢字串與錨點」（逐次按 Tab，不用 `locator.focus()`）「從 404 頁切換語系後顯示另一語系的 404 頁」「切換語系後本機資料仍在」（`page.evaluate` 種一次，不用 `addInitScript`）「英文 navbar 含語系切換鈕在各寬度皆單行且完整落在視口內」
  - 紀錄：E2E 驗收（合併前 gate），未執行、不宣稱紅燈：`--list` `[i18n]` 6 條；commit cef23461。404 test 在兩個 404 頁各落地後設 `window.__noReloadMarker`、等 `networkidle` 後斷言標記仍在，並以 `page.on('load')` 計數（落地依序為 1、2、3 次），失敗訊息寫明疑似重載迴圈的網址；鍵盤 test 以 `tabUntilFocused`（上限 40）；本機資料 test 以 `page.evaluate` 只種一次。
- [x] 8.3 E2E 驗收（合併前 gate）：新增 `nextjs-pickball/tests/e2e/i18n/seo.spec.ts`：test「兩個語系的公開頁皆不帶 noindex，登入與健康檢查頁仍帶」（先確認 200 再查 meta）「頁面依語系輸出 og:locale 與替代語系」「回應帶兩個語系與 x-default 的 hreflang Link 標頭」；依清單第 4 項在 `tests/e2e/i18n/routing.spec.ts` 刪除 test「英文版頁面帶 noindex，中文版公開頁不帶」整條、改正第 127 行（以 §1.2 時行號為準）過時註解
  - 紀錄：E2E 驗收（合併前 gate），未執行、不宣稱紅燈：`seo.spec.ts` `[i18n]` 3 條；`routing.spec.ts` 由 17 條減為 16 條（刪 noindex test、改第 127 行註解）；commit 5f9ab52e。hreflang 以 hreflang→pathname 對照比對（不斷言標頭內順序）。
- [x] 8.4 E2E 驗收（合併前 gate）：新增 `nextjs-pickball/tests/e2e/i18n/no-cjk.spec.ts`：每個路由一條 test「英文版 <路由> 的可見文字與可及名稱不含中日韓字元」（路由清單照 §1.2 ⑤；訪客 session、ASCII 名稱種資料；只移除 `[data-locale-switcher]`、`script`、`style`、`noscript`（裁定③的例外，保留 header 逐路由覆蓋）後收集 `body` 的 `innerText`、可見元素的 `aria-label`／`title`／`placeholder`／`alt` 與 `document.title`；失敗訊息列路由與命中片段）
  - 紀錄：E2E 驗收（合併前 gate），未執行、不宣稱紅燈：`--list` `[i18n]` 13 條；commit 2eabec03。只移除 `[data-locale-switcher]`、`script`、`style`、`noscript`（與規格一致）；綁定場次路由為 `/en/scoreboard?match=e2e-nocjk-match-1`。
- [x] 8.5 E2E 驗收（合併前 gate）：依清單第 3 項只改 `nextjs-pickball/tests/e2e/i18n/navbar.spec.ts` test「英文語系的 navbar 與帳號入口為英文且不含中日韓字元」的 `banner.innerText()` 斷言（排除切換鈕）
  - 紀錄：E2E 驗收（合併前 gate），未執行、不宣稱紅燈：`navbar.spec.ts` 仍 2 條；commit efdb34c4，只改該 test 兩處 `banner.innerText()`（暫時隱藏切換鈕後取 innerText、取完還原）。
- [x] 8.6 E2E 驗收（合併前 gate）：新增 `nextjs-pickball/tests/e2e/recording/i18n-locale-switch.spec.ts`：test「錄影中按語系切換鈕先確認，確認離開後前往另一語系」（從 `/en/scoreboard?x=1` 開始，確認離開後斷言 `/scoreboard?x=1`；啟動錄影的步驟沿用 L4 封存後的 `i18n-leave.spec.ts`；文案以 `import en from "@/messages/en.json"` 取得，key 照 §1.2 ⑥）
  - 紀錄：E2E 驗收（合併前 gate），未執行、不宣稱紅燈：`--list` `[recording]` 1 條；commit 6444b678。確認離開後以落地網址（`/scoreboard`、`?x=1`）、`<html lang>` 為 `zh-Hant` 與兩語系 404 標題皆不出現為準；按留下後另斷言計時仍在走。
- [x] 8.7 E2E 驗收（合併前 gate）：新增 `nextjs-pickball/tests/e2e/user-data/locale-switch.spec.ts`：test「登入後切換語系雲端資料仍在」（`storageState`、`clearTestAccountUserData`、以 API 種雲端名單，做法照 `roster-sync.spec.ts`）
  - 紀錄：E2E 驗收（合併前 gate），未執行、不宣稱紅燈：`--list` `[user-data]` 1 條；commit f51c7be2。以 API 種英文名稱的雲端名單，切換前後比對 `GET /api/matchmaker/players` 全文。
- [x] 8.8 驗收（指令）：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit` exit 0；對 8.1～8.7 的每個 spec 跑 `playwright test --list <路徑>`，記錄各 project 條數（navbar-locale-switcher 在五個瀏覽器各 2 條；locale-switcher 6 條、seo 3 條、no-cjk 等於路由數，皆只在 `[i18n]`；recording 1 條；user-data 1 條）；`grep -n "waitForTimeout" <新檔>` 無命中；commit（每個 spec 一個 `test(e2e):`）
  - 紀錄：驗收（指令）結果：`pnpm -r exec tsc --noEmit` exit 0；`--list` navbar-locale-switcher 五個瀏覽器各 2 條、locale-switcher 6、seo 3、no-cjk 13（皆只在 `[i18n]`）、recording 1、user-data 1；改過的三檔 `--list`：routing 16（原 17）、navbar 2、navbar-account-entry 每瀏覽器 2；新檔 `grep waitForTimeout` 無命中；改過與新增的檔 eslint 0 errors。

> **E 組（§8）審查紀錄**（E2E 驗收（合併前 gate），未執行、未看過紅綠燈）：commit `7d9bb70c`（8.1）、`cef23461`（8.2）、`5f9ab52e`（8.3）、`2eabec03`（8.4）、`efdb34c4`（8.5）、`6444b678`（8.6）、`f51c7be2`（8.7）、`1b8c92cb`（chore）、`c64f3165`（test：no-cjk 依規格一併移除 `style`）、`1dae60cd`（chore）、`2ed135f2`（test：錄影 spec 改在對話框關閉後讀計時並先正面確認中文計分板）、`5145a85f`（test：刪註解中的批次用語）。Stage 1（sonnet）第一輪 CHANGES_REQUESTED：no-cjk 未移除 `style`（spec、test-plan、Decision 13 皆列四類）→ leader 裁定依 spec 逐字，修正後其餘全符合：14 條名稱 python 逐字比對命中、no-cjk 13 條路由與 Decision 13 相同、`--list` 各 project 條數相符、既有檔只動清單第 3、4、7 項授權處；hreflang 以三鍵物件 `toEqual` 比對（spec 未要求標頭內順序）、本機資料以切換前讀值為「逐字相同」基準，判定符合。Stage 2（opus）第一輪 CHANGES_REQUESTED：`i18n-locale-switch.spec.ts` 在離開確認框開著時以 role region 讀錄影計時，Radix modal 的 `hideOthers` 會讓它永遠解析不到（確定性假紅）→ 改在對話框關閉後讀基準再 poll；採納兩項建議（落地後先以 `zh.scoreboard.focus.enter` 按鈕正面確認中文計分板，再查兩語系 404 標題皆不出現；刪 no-cjk 註解中的批次用語）；複審 APPROVED。Stage 2 讀碼確認：確認離開走的是 soft navigation（`[locale]` 只差參數值，不算換 root layout）；8.2 防迴圈以 window 標記＋`load` 計數（1、2、3）＋`networkidle` 判定，迴圈時三者皆轉紅。**gate 注意事項**（Stage 2，不擋）：① 點切換鈕前沒有等 hydration 訊號，高負載 dev 下若網址少了 `?x=1#…` 先懷疑時序；② webkit／mobile-safari 的 8.1 第 2 條未替換 `/api/session`，帳號入口寬度變動可能讓最後的切換鈕位移，建議納入 `--repeat-each` 競態清單；③ `seo.spec.ts` 第 1 條連續 14 次 `goto`，dev 冷啟動逾時屬時間預算問題；④ 404 test 若 dev server 推送整頁 reload，load 次數會多 1，失敗時先看 dev server log；⑤ no-cjk 每個收集項只回報第一個命中片段，`querySelectorAll` 也會移除 `<head>` 的 `style`（產品無行內 `<style>`），若命中原本被 CSS 隱藏的元素先查這點。

## 9. 文件（設定層，leader）

Depends on: §2～§8

- [x] 9.1 設定層：`README.md`「部署前手動檢查清單」：第 7 步註解改為「workerd runtime 整合驗證：`/`、`/en` 皆 200」，code block 後補一行 curl 確認方式（preview 埠以 `opennextjs-cloudflare preview` 實際輸出為準）；第 8 步在部署順序後補「push 後確認 `nextjs-pickball` 的 deploy log 有 `Populating Workers static assets...`，且正式站 `/`、`/en` 皆 200」；步數仍為 8
  - 紀錄：README 第 7 步註解改為「workerd runtime 整合驗證：`/`、`/en` 皆 200」，code block 後補 curl 確認（preview 沒有固定埠：`opennextjs-cloudflare preview` 轉給 wrangler dev，未指定埠，網址以輸出為準，文中以 `<preview 網址>` 表示）；第 8 步補 `Populating Workers static assets...` 與正式站 `/`、`/en` 200；仍為 8 步；commit `75ad360c`。
- [x] 9.2 設定層：root `CLAUDE.md`：結構圖 `nextjs-pickball/` 下補 `messages/`、`i18n/`、`middleware.ts` 三行；新增「新增使用者可見文案」一節：① 文案進 `messages/zh-TW.json` 與 `en.json` 的同一個 key；② 元件以 next-intl 取用；③ 單元測試以翻譯替身（`setTestLocale`）、E2E 以匯入 `messages/*.json` 取文案；④ 不得新增 `hardcoded-han-allowlist.ts` 項目；⑤ 英文依術語表，位置寫 `docs/i18n-runbook-l1-l9.md` 的「術語表」節（Q7 裁決：S1 歸檔後的路徑；本棒合併時該檔仍在 repo root，不得因此改寫成 root 路徑）
  - 紀錄：root `CLAUDE.md` 結構圖補 `messages/`、`i18n/`、`middleware.ts`；新增「新增使用者可見文案」五點，術語表位置寫 `docs/i18n-runbook-l1-l9.md`（Q7，刻意為歸檔後路徑）；未動 runbook；commit `75ad360c`。
- [x] 9.3 設定層：`nextjs-pickball/CLAUDE.md`「多語系（i18n）」段：刪 `/en` noindex 的描述與「`robots: undefined` 會蓋掉 layout 給 `/en` 的 noindex」，改為「`openGraph`（`og:locale`）只能由 layout 提供，頁面回傳會整個蓋掉」；補語系切換鈕（位置、原生連結整頁載入、名稱來源）、允許清單最終狀態、`ReloadOnPathnameChange` 的導覽 API 例外；「目錄約定」與「測試架構」補新模組與新測試檔；以 L4～L8 寫入後的內容為底，只改本棒相關句
  - 紀錄：`nextjs-pickball/CLAUDE.md` 刪 `/en` noindex 與 `robots: undefined` 描述，改 `openGraph` 規則；補語系切換鈕、允許清單最終狀態、`ReloadOnPathnameChange` 例外、目錄約定與測試架構（8 個新測試檔）；另依 runbook 提醒在 server→client props 規則補「陣列元素帶穩定 key」一句（已讀 `comparison-table-keys.test.tsx`，確實檢查傳給 ComparisonTable 的 rows 元素皆有 key）；Stage 2 審查後再修正：README 第 8 步理由與 curl 寫法、切換鈕選原生 `<a>` 的理由、`ReloadOnPathnameChange` 理由、開發者訊息條與允許清單最終狀態一致、`FINAL_PATHS` 收窄與兩條測試用途補述；Stage 1 審查後修正兩處措辭：key 規則與測試範圍拆開寫（測試只檢查 ComparisonTable rows 的元素儲存格有 key），切換鈕的 header 排除補三個只移除 `[data-locale-switcher]` 的例外檔；commit `75ad360c`。
- [x] 9.4 驗收（指令）：C7、C8（見 §10）通過；commit（`docs:`）
  - 紀錄：C7 `grep -n '皆 200\|Populating Workers static assets' README.md` 命中第 69、79 行，編號步驟 1～8；C8 `grep -n '新增使用者可見文案\|docs/i18n-runbook-l1-l9.md' CLAUDE.md` 命中第 58、66 行，結構圖第 10～12 行含三路徑；`grep -c '上線前\|noindex' nextjs-pickball/CLAUDE.md` 為 0；切換鈕、`hardcoded-han-final`、`openGraph`、`eslint-disable-next-line no-restricted-imports` 皆已記載。

> **F 組（§9）審查紀錄**（設定層，以 C7、C8 驗收）：commit `75ad360c`（docs）、`6ef1fa79`（chore）、`6c70dd1b`（docs：Stage 1 措辭修正）、`6bc332f3`（chore）、`f87fe35d`（docs：Stage 2 事實更正）、`01775974`（chore）。Stage 1（sonnet）第一輪 CHANGES_REQUESTED：comparison-table-keys 那句把「穩定、不用 index」說成由測試守住（測試只檢查元素儲存格帶 key）→ 規則與守門範圍拆開寫；切換鈕條目的「英文 E2E 須先排除 header」漏寫 `no-cjk`／`navbar.spec.ts`／`SiteNavbar.en.test.tsx` 只移除切換鈕的例外 → 補上；其餘 C7、C8 子項全符合、只改本棒相關句、不改清單未動；wrangler 埠註記以 wrangler 4.99.0 原始碼查證屬實（`DEFAULT_LOCAL_PORT = 8787`，被占用時往後探測）。Stage 2（opus）第一輪 CHANGES_REQUESTED，五項事實錯誤：① README 第 8 步理由寫反（實為 `/` 改寫到 `/zh-TW`、`/en` 不改寫；靜態資產沒填入時所有預產頁皆 404，與前端 CLAUDE.md 既有描述矛盾）；② curl 多網址只有第一個 `-o` 生效、第二頁 HTML 會印到終端機（本機 curl 8.7.1 實測）→ 每網址各一個 `-o /dev/null` 並印 `%{url_effective}`；③ 切換鈕採原生 `<a>` 的理由（只有帶 `locale` prop 的 `Link` 強制加前綴；`useLeaveConfirm` 攔所有 `a[href]`，問題在確認後 `splitLocalePrefix` 認不得 `/zh-TW`）；④ `ReloadOnPathnameChange` 理由誤寫成切換鈕依賴它（切換鈕整頁載入不經此元件）；⑤ 既有「開發者訊息」條仍叫人新增逐檔永久項目，與最終狀態矛盾 → 改為新訊息用英文、不得新增項目；另採納兩項建議（收窄時同步刪 `FINAL_PATHS`、兩個新測試檔的用途補述）。複審 APPROVED。**交 coordinator**：delta spec `specs/dev-workflow/spec.md`「部署前檢查清單涵蓋英文版」本文的理由句與 design Decision 16 Rationale 有同一個錯誤（「`/en` 由中間件改寫…中文首頁照常而英文版整組 404」；「中間件沒生效時」其實是 `/` 404、`/en` 200），封存時會逐字進主 spec，見 design Open Questions 第 12 點。

## 10. 指令驗收（leader）

Depends on: §2～§9

- [x] 10.1 驗收（指令）：C1 三段型別檢查 exit 0；C2 雙鎖 `lint` 0 errors、warnings ≤ 1.1 基線；C3 `grep -rnE "from \"next/navigation\"" nextjs-pickball/{app,components,hooks,lib}` 的非測試檔中匯入 `usePathname`／`useRouter`／`redirect` 者只有 `components/layout/ReloadOnPathnameChange.tsx`，且上一行為帶理由的 `eslint-disable-next-line no-restricted-imports`；C12 `eslint --stdin` 探針（`import Link from "next/link";` 1 error、`import { notFound } from "next/navigation";` 0 error）
  - 紀錄（2026-12-06，leader）：C1 三段型別檢查（`-r exec tsc --noEmit`、`hono-pickball typecheck`、`pickball-core typecheck`）皆 exit 0，最終 HEAD `8bba7ffd` 再跑 `-r exec tsc` 仍 exit 0；C2 雙鎖 lint 0 errors、3 warnings（＝1.1 基線，`_arg`／`_correctIndex` 未使用），於 `855e0bbe` 與最終 HEAD `8bba7ffd` 各跑一次結果相同；C3 非測試檔中從 `next/navigation` 匯入者只有 `components/layout/ReloadOnPathnameChange.tsx`（`usePathname`，上一行為帶理由的 `eslint-disable-next-line no-restricted-imports`）與 `app/[locale]/layout.tsx`（`notFound`，允許）；C12 `eslint --stdin` 探針：`import Link from "next/link";` 1 個 `no-restricted-imports` error、`import { notFound } from "next/navigation";` exit 0。
- [x] 10.2 驗收（指令）：C9 雙鎖 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball test` 三個 workspace 全綠，前端檔數＝1.1 基線＋8；C10 清 `.next` 後雙鎖 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball build`，前端路由表與 1.1 相同；C11 `git diff main --stat -- pnpm-lock.yaml '**/package.json'` 無輸出
  - 紀錄：C9 雙鎖 `pnpm test`（於 `838fee7e`，其後只有文件與 `LocaleSwitcher.tsx` 兩行註解變動，該檔單元測試 7 passed）：前端 253 檔／1530 tests（＝基線 245＋8）、後端 29 檔／240 tests、核心 13 檔／36 tests，全綠；C10 清 `.next` 後雙鎖 `pnpm build` exit 0，前端路由表與 1.1 逐列相同（`ƒ /_not-found`、`● /[locale]`、`ƒ /[locale]/health`、`● /[locale]/login`、`● /[locale]/matchmaker` 與四個子頁、`● /[locale]/quiz`、`ƒ /[locale]/scoreboard`、`● /[locale]/tour`、`ƒ /api/[[...route]]`、`ƒ Proxy (Middleware)`），後端 dry-run 成功；C11 `git diff main --stat -- pnpm-lock.yaml '**/package.json'` 無輸出。
- [x] 10.3 驗收（指令）：C4 `playwright test --list` 各 project 條數符合 test-plan；C5 `git diff main -- nextjs-pickball/playwright.config.ts` 無輸出；C6 `git diff main --stat -- '*.test.ts' '*.test.tsx' 'nextjs-pickball/tests/**'` 的既有檔恰為清單 7 檔（各檔 diff 只在授權處）；`git diff main -- openspec/specs openspec/schemas docs i18n-runbook-l1-l9.md nextjs-pickball/messages` 無輸出
  - 紀錄：C4 `playwright test --list` 1019 tests／50 files（基線 986／44）：chromium、firefox、webkit、mobile-chrome、mobile-safari 各 175（各＋2，`navbar-locale-switcher`）、recording 12（＋1）、user-data 50（＋1）、i18n 82（＋21＝新三檔 22 條－刪除 1 條）；`tests/e2e/i18n/` 的 82 條全在 `[i18n]`、`[i18n]` 無其他目錄；C5 `playwright.config.ts` 無差異；C6 `--diff-filter=M` 的既有測試檔恰為清單 7 檔（`metadata.test.ts`、`SiteNavbar.en.test.tsx`、`SiteNavbar.test.tsx`、`seo.test.ts`、`tests/e2e/i18n/navbar.spec.ts`、`routing.spec.ts`、`navbar-account-entry.spec.ts`），各檔只在授權處（兩階段審查與 Final Code Review 逐檔確認）；`openspec/specs`、`openspec/schemas`、`docs`、`i18n-runbook-l1-l9.md`、`nextjs-pickball/messages` 無差異。
- [x] 10.4 驗收（指令）：C7 `grep` README 第 7、8 步；C8 `grep` 兩份 CLAUDE.md（root 含「新增使用者可見文案」與 `docs/i18n-runbook-l1-l9.md`；`nextjs-pickball/CLAUDE.md` 對 `/en` 無「上線前」「noindex」）；C13 讀允許清單：沒有項目涵蓋 `app/[locale]/layout.tsx`、`not-found.tsx`、`health/page.tsx`、`components/layout/LocaleSwitcher.tsx`，清單與 `FINAL_PATHS` 一致；C14 `DO_NOT_TRACK=1 openspec validate i18n-launch --strict` 通過；本檔勾選數與 `git log main..HEAD` 對得上；commit 本檔（`chore:`）
  - 紀錄：C7 README 第 69 行（第 7 步「`/`、`/en` 皆 200」）、第 72 行 curl、第 79 行（第 8 步 `Populating Workers static assets...` 與正式站 `/`、`/en` 皆 200），步驟仍為 8；C8 root `CLAUDE.md` 第 58 行「新增使用者可見文案」、第 66 行 `docs/i18n-runbook-l1-l9.md`、結構圖第 10～12 行三路徑；`nextjs-pickball/CLAUDE.md` 的「上線前」「noindex」0 命中，含切換鈕、`hardcoded-han-final`、`openGraph` 規則與 `ReloadOnPathnameChange` 例外；C13 允許清單 28 項，`app/[locale]/layout.tsx`、`not-found.tsx`、`health/page.tsx`、`components/layout/LocaleSwitcher.tsx` 皆未被涵蓋，與 design Decision 11 的 `FINAL_PATHS` 及 `hardcoded-han-final.test.ts` 的常數以 `LC_ALL=C sort` 逐行比對完全相同；C14 `DO_NOT_TRACK=1 openspec validate i18n-launch --strict` 通過；勾選數與 `git log main..HEAD` 對得上（§1～§10 全勾，§11 留給 coordinator）。
- [x] 10.5 驗收（指令）：Final Code Review（opus）結論記於本 task 後方；採納的修正走 Implementer → Stage 1 → Stage 2
  - 紀錄：Final Code Review（opus）第一輪 CHANGES_REQUESTED：checklist 六項（文件與實作一致、無跨組重複、diff ⊆ Impact 且禁改清單零改動、前端測試檔 245→253、既有測試檔恰 7 檔且只在授權處、收尾無殘留）除下列 W1 外全過。**W1（warning）**：`nextjs-pickball/CLAUDE.md`「`i18n` project…英文介面的 E2E 只放這裡」與 dev-workflow MODIFIED 及實作（`recording/`、`user-data/`、`specs/` 例外）衝突 → 補例外。採納 suggestion：S1 `LocaleSwitcher.tsx` 註解更正為與 CLAUDE.md 同一說法（只改註解兩行）、S2 CLAUDE.md 補「新增頁面一併加入 `layout.metadata.test.ts` 的 `PAGE_GENERATORS`」、S4「只移除」改「只排除」。修正 commit `1b4adb89`（docs）、`8bba7ffd`（refactor），經 Stage 1（sonnet）與 Stage 2（opus）皆 APPROVED。未採納、交 coordinator：S3 主 spec `site-navbar`「帳號入口：session 回應前後導航連結位置不變」的「`<nav>` 之後的元素」在切換鈕加入後有兩個（可在 verify 補 MODIFIED 改為「第一個」，不影響行為）；S5 `proposal.md` Capabilities 段仍寫四個 capability「暫不放 delta」（§1.2 ③ 已補）。見 design Open Questions 第 12 點。

- [x] 10.6 verify 第 1 輪處置（CRITICAL 0／WARNING 3／SUGGESTION 8，處置方式由 coordinator 裁定；逐項見 design.md「Verify 處置紀錄」第 1 輪）
  - 紀錄：commit `ffb1fbc9`（W1、W3、S2、S7、11.3 清單）、`3dd256c6`（W2）、`55c528b2`（S5、S6）、`dab201dd`（S8）、`158f620f`（S3、S4）、`3eb71cc4`（補回 11.5 的 `→`）、`96a3e09e`（處置紀錄＋Final 建議 2、3）；S1 延後，最終文字交 coordinator 寫入 runbook 後續候選。審查：Stage 1（sonnet）退回一次後 APPROVED、Stage 2（opus）APPROVED、Final（opus）APPROVED（不擋建議 1、4 交 coordinator）。驗收：`pnpm -r exec tsc --noEmit` exit 0；`app/[locale]/metadata.test.ts` 單檔 3 passed；`playwright test --list` 1019 tests／50 files（與 10.3 相同，只 `--list` 未執行）；雙鎖前端全套 253 檔／1530 tests 全綠、exit 0；`DO_NOT_TRACK=1 openspec validate i18n-launch --strict` valid

## 11. 合併前 gate（coordinator）

Depends on: §10

順序固定（runbook「verify 規則」4）：獨立驗證 → verify 收斂 → 最新 HEAD 全瀏覽器 gate 與 repeat-each → 最終 HEAD preview curl 矩陣 → 合併封存。gate 或 preview 期間改過程式碼，就在新 HEAD 重跑失敗的 project＋chromium 全套與 11.4 的矩陣；改變 spec 所述行為時才重跑 verify。

- [x] 11.1 驗收（指令）：coordinator 獨立驗證（runbook「標準流程」4，不含 E2E）後跑 `/opsx:verify`，critical／warning／suggestion 全部處理（最多四輪，未解項目寫入 design.md `## Verify 處置紀錄`）；各輪數字記於本 task 後方
  - 紀錄：第 1 輪 0/3/8（S1 延後至 runbook 後續候選，其餘修正，見 10.6）→ 第 2 輪 0/0/1（S-1 dev-workflow 用語，coordinator 直接修正）；全部處置，收斂。處置明細見 design.md `## Verify 處置紀錄`
- [x] 11.2 E2E 驗收（合併前 gate）：verify 收斂後的最新 HEAD，雙鎖依 runbook「標準流程」5a 跑全瀏覽器 gate（chromium、firefox、mobile-chrome、user-data、recording、i18n 各一次；webkit、mobile-safari 各分 3 份，每份 ≤ 64 條）；所有 navbar 相關 spec（`navbar-rwd`、`navbar-account-entry`、`navbar-active`、`navbar-locale-switcher`）在五個瀏覽器全過；結果記於本 task 後方
  - 紀錄：HEAD `4fc03137`，雙鎖、預熱後依序：i18n 82 passed；chromium 175 passed；firefox 162 passed／13 skipped；mobile-chrome 172 passed／3 skipped；recording 12 passed；webkit 三份 54＋50＋58 passed（skipped 5＋8）；mobile-safari 三份 54＋50＋58 passed（skipped 5＋8）；navbar 相關 spec 五個瀏覽器全過。user-data 首跑 48 passed／2 failed，兩條皆在 `seedCloudPlayers` 第一個 `request.get("/api/session")` 收到 `read ECONNRESET`（未進入斷言）；未預熱重跑一次另一條同位置 ECONNRESET、一次 webServer 逾時。本分支未改 `/api` 轉發路徑（`app/api`、`middleware.ts`、`next.config`、`playwright.config` 皆無差異），預熱後同條件對照：main（APFS 複本 `8dd5d1ce`）49 passed ×2、本分支 50 passed ×2，皆無 ECONNRESET，判定為環境性連線重設、非本棒迴歸
- [x] 11.3 E2E 驗收（合併前 gate）：webkit 與 mobile-safari 各以 `--repeat-each=30` 跑歷史競態測試：`tests/e2e/specs/quiz.spec.ts` 點 navbar「測驗」、`tests/e2e/specs/scoreboard.spec.ts` 點 navbar「計分板」與 `tests/e2e/specs/navbar-locale-switcher.spec.ts`「中文頁的語系切換鈕前往英文版同一路徑並保留查詢字串與錨點」（行號以當時為準，以 `-g` 指定 test 名稱）；同條件在 `main` 對照；失敗率不得高於 `main`
  - 紀錄：webkit、mobile-safari 各 `--repeat-each=30`（三條，每次預熱）：本分支各 90 passed／0 failed；main（APFS 複本 `8dd5d1ce`，前兩條）各 60 passed／0 failed；失敗率不高於 main
- [x] 11.4 驗收（指令）：**最終 HEAD 的 preview（workerd）curl 矩陣**：後端 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/hono-pickball dev`（:8787）、前端 `opennextjs-cloudflare build && opennextjs-cloudflare preview --port 8790`；對 `http://localhost:8790` 逐一 `curl -sI`／`curl -s`：
  ① `/`、`/tour`、`/quiz`、`/scoreboard`、`/matchmaker`、`/matchmaker/players`、`/matchmaker/history`、`/matchmaker/stats`、`/matchmaker/data`、`/login`、`/health` 與各自的 `/en` 版本（`/en`、`/en/tour`…）全部 200，`<html lang>` 中文 `zh-Hant`、英文 `en`；
  ② `/en` 開頭的公開頁 HTML **不含** `<meta name="robots" content="noindex`；`/login`、`/en/login`、`/health`、`/en/health` 仍含；
  ③ 每個 200 的頁面回應有 `link:` 標頭含 `hreflang="zh-TW"`、`hreflang="en"`、`hreflang="x-default"`；HTML 含 `og:locale`（中文 `zh_TW`、英文 `en_US`）；
  ④ `/no-such-page`、`/en/no-such-page`、`/foo.txt` 為 404 且為完整 404 頁（含 h1）；`/zh-TW` 307 到 `/`；
  ⑤ `/api/health` 200；所有回應無 `Set-Cookie`；
  ⑥ **伺服器輸出的切換鈕 `href`（無 JS 情境）**：含 `data-locale-switcher` 的 `<a>`，`/` 為 `href="/en"`、`/en` 為 `href="/"`、`/matchmaker/players` 為 `href="/en/matchmaker/players"`、`/en/quiz?x=1` 為 `href="/quiz"`、`/no-such-page` 為 `href="/en/no-such-page"`、`/en/no-such-page` 為 `href="/no-such-page"`；任何回應都沒有以 `/zh-TW` 開頭的切換鈕 `href`。
  結果記於本 task 後方
  - 紀錄：HEAD `4fc03137` OpenNext preview（:8790）＋後端 :8787：① 22 頁全 200、`lang` 中文 zh-Hant／英文 en；② `/en` 公開頁無 noindex，`/login`、`/en/login`、`/health`、`/en/health` 含；③ 全部 `link` 標頭含 zh-TW／en／x-default，`og:locale` 中文 zh_TW、英文 en_US；④ `/no-such-page`、`/en/no-such-page`、`/foo.txt` 404 且含 h1，`/zh-TW` 307 → `/`；⑤ `/api/health` 200，所有回應無 `Set-Cookie`；⑥ 切換鈕 `href` 六項皆符，無 `/zh-TW` 開頭（檢查腳本 FAILS 為空）
- [x] 11.5 驗收（指令）：`git merge --no-ff change/i18n-launch`（在 `main`）→ 合併後複驗 `pnpm -r exec tsc --noEmit` 與 `pnpm test` → archive → `DO_NOT_TRACK=1 openspec validate --all` 全過；`--strict` 無 ERROR 且 WARNING 數不多於封存前（`main@8dd5d1ce` 為 168 則）；python 逐標題計數確認本棒觸及的 7 個 capability（`i18n`、`site-navbar`、`dev-workflow`、`quiz`、`scoreboard`、`tour-experience`、`api-connectivity`）零重複標題（`backend-database`、`player-roster` 各一組既有重複不在本棒範圍，見 runbook 整批完成判準 6）；**不 push**（D3）
  - 紀錄：merge `f8da42de`；合併後 `pnpm -r exec tsc --noEmit` exit 0、`pnpm test` 核心 13 檔／36、前端 253 檔／1530、後端 29 檔／240 全綠；archive 後 `openspec validate --all` 24/24 通過；`--strict` 0 ERROR、165 WARNING（≤ 168）；7 個 capability 零重複標題；未 push
