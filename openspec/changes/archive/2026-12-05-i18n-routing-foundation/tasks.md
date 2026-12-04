# Tasks: i18n-routing-foundation

> **TDD 三步**（root `CLAUDE.md`）：RED（先寫失敗測試，以單檔指令在 shell 實際看到紅燈並貼出輸出）→ GREEN（最小實作至綠）→ REFACTOR（無壞味道註記 skipped）。
> 單檔 vitest（免鎖）：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <path>`
> （**`--run` 前不可加 `--`**；**不要用 `pnpm --dir <root> --filter ./<ws>`**，cwd 不在 root 時會 "No projects matched" 且 exit 0）。
> 單檔 E2E（雙鎖）：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec playwright test --workers=1 --project=<p> <spec 路徑> [-g <test 名稱>]`。
>
> **重負載雙鎖**（E2E、eslint 全套、全套 vitest、build）：先 `/tmp/lock-fast.sh nextjspickball "<說明>"` →
> `python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- <指令>` → `/tmp/heavy-lock.sh release nextjspickball`；取鎖後 `uptime` 確認 load < 20；不得在 heavy.py 內再包 heavy.py；單檔 vitest 免鎖。
>
> **`.next` 清除**（design「`.next` 清除規則」）：搬移或新增路由檔後、跨 L1 前後分支切換後、每次 build／全瀏覽器 gate／preview 前，先停掉本 repo 的 dev server（`lsof -i :3005 -i :8787`，只 kill 路徑含 `Desktop/project/nextjs-pickball` 的 PID，禁止 `pkill -f`），再 `rm -rf /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/.next`。E2E 大量「waiting for navigation」逾時時，先懷疑漏清。
>
> **紅燈要是真的**：加入即綠者 MUST 誠實標註 regression guard，**SHALL NOT 用「改斷言看紅再改回」偽造紅燈**。
> 紅燈宣稱一律以 `git show <RED commit>^:<path>` 機械複驗（新模組在 RED 前不存在；修改既有檔時產品檔在 RED 前後內容相同）。
> 新模組的 RED 是型別錯誤，主 repo 的 Stop hook 會擋：**RED 與對應 GREEN MUST 在同一個 subagent 任務內連續完成**，組結束時 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit` MUST exit 0。
>
> **標註**：`TDD`；`E2E 驗收`（語系路由、SSR HTML、導覽前綴，以 Playwright 先紅後綠）；`regression guard`；`設定層`（設定檔、入口檔、文件；TDD 例外層，以 E2E 或指令驗收）；`驗收（指令）`（test-plan C1～C16）。
>
> **範圍**：見 proposal Impact。**只新增 `next-intl@^4.16.3`**、不升級其他相依、無 migration、禁止任何遠端 CF 操作、**不 push**。文案以 design「L1 的試點範圍與文案」為準，`zh-TW` 值與搬移前逐字相同。
>
> **授權改動的既有測試**：只有 design「既有測試檔變動清單」的 7 項（5 檔 `git mv` 純搬移、`app/emojiFree.test.ts` 只新增一個 it、`tests/setup.ts`）。**既有 it／test 的名稱與斷言一律不得修改**。**授權改動的主 spec**：無。

## 1. 對齊與基線（leader，不寫產品程式碼）

- [x] 1.1 確認分支 `change/i18n-routing-foundation`、工作樹除本 change artifact 外乾淨；`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball install` 後 lockfile 零變動；
  雙鎖下跑 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball test`（三組檔數／測試數）、三段 typecheck（C1）、lint（errors／warnings）、`playwright test --list`（各 project 數量）；
  清 `.next` 後雙鎖 build，記錄路由表與 C14 的 HTML gzip 基線（`find .next/server/app -name '*.html'` 找出 `/`、`/matchmaker` 的實際檔名，以 `gzip -9 -c <檔> | wc -c` 量）；與 runbook「`main` 品質基線」比對，回填 environment.md Verification 並 commit（`chore:`）
- [x] 1.2 對齊 main：以 python difflib 逐條比對 delta spec 的每個 MODIFIED Requirement 與目前主 spec，除本 change 刻意修改處（路徑插入 `[locale]/`、本 change 新增的句子與 Scenario）外應無差異；若主 spec 已被其他 change 改動，以主 spec 為底重新套用；
  `DO_NOT_TRACK=1 openspec validate i18n-routing-foundation --strict` 通過後 commit（`docs(openspec):`）；差異記入 design.md Open Questions
- [x] 1.3 Context7 查證 next-intl 4.16.3（`resolve-library-id` → `query-docs`）並把結論記入 design.md Open Questions：
  ① `AppConfig` 的 `Locale`／`Messages` 宣告寫法與檔案位置；② `createNavigation` 的 `Link`／`getPathname` 對 `"/#levels"`、`"/#court"`、`"/"` 在 `en` 的輸出；③ `router.push(href, { locale })` 的參數形狀；
  ④ `getLocale()`／`setRequestLocale` 在 `global-not-found` 的用法與限制；⑤ `NextIntlClientProvider` 巢狀時 `messages` 是否整包取代；⑥ `createTranslator`／`createFormatter` 在非 React 環境的簽名（測試替身用）；
  查無結果或與 design 不符時，以 `node_modules` 內的型別與原始碼為準並記錄；與 design 衝突者回報 coordinator，不自行改 design 的 Decision
- [x] 1.4 查證 OpenNext 1.19.11 與 Next 16.2.9 對 `global-not-found` 的處理：在 `node_modules/@opennextjs/cloudflare`、`node_modules/@opennextjs/aws` 與 `node_modules/next/dist` 以 `grep -rn "global-not-found\|globalNotFound"` 搜尋並摘要；
  確認 `/tmp/lock-fast.sh` 存在（不存在則依 runbook「執行模式」重建）；結論記入 design.md Open Questions 並 commit（`docs(openspec):`）

## 2. 純函式與翻譯檔
Depends on: §1

- [x] 2.1 設定層：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball add next-intl@^4.16.3`；確認 `package.json` 只新增這一個 `dependencies` 項、lockfile 沒有升級 `next`／`@opennextjs/cloudflare`／`wrangler`／`react`（C8）；全套 tsc exit 0；commit（`chore:`）
- [x] 2.2 RED（TDD）：新增 `nextjs-pickball/i18n/html-lang.test.ts`，it「zh-TW 對應 html lang zh-Hant，en 對應 en」；單檔紅燈並貼出；commit（`test:`）
- [x] 2.3 GREEN（TDD）：新增 `i18n/routing.ts`（設定層：`defineRouting`，設定見 design）與 `i18n/html-lang.ts`（`htmlLangOf(locale)`，`Locale` 型別由 `routing.locales` 推導）；單檔綠、tsc exit 0；commit（`feat:`）
- [x] 2.4 RED（TDD）：新增 `i18n/seo.test.ts`，it「英文語系在上線前回傳 noindex 與 nofollow」「預設語系不設定 robots」；單檔紅燈；commit（`test:`）
- [x] 2.5 GREEN（TDD）：新增 `i18n/seo.ts`（`robotsForLocale`）；單檔綠、tsc exit 0；commit（`feat:`）
- [x] 2.6 RED（TDD）：新增 `i18n/locale-path.test.ts`，it「帶 /en 前綴的站內路徑拆出 en 語系與去前綴路徑」「不帶前綴的路徑視為預設語系且路徑不變」；單檔紅燈；commit（`test:`）
- [x] 2.7 GREEN（TDD）：新增 `i18n/locale-path.ts`（`splitLocalePrefix`）；單檔綠、tsc exit 0；commit（`feat:`）
- [x] 2.8 RED（TDD）：新增 `i18n/pick-messages.test.ts`，it「只保留指定的 namespace，未列出的不會出現在結果」「未指定任何 namespace 時回傳空物件」；單檔紅燈；commit（`test:`）
- [x] 2.9 GREEN（TDD）：新增 `i18n/pick-messages.ts`；單檔綠、tsc exit 0；commit（`feat:`）
- [x] 2.10 RED（TDD）：新增 `i18n/icu-arguments.test.ts`，it「取出簡單參數名稱」「plural 子訊息內的參數也會取出且 # 不視為參數」「單引號跳脫的大括號不視為參數」；單檔紅燈；commit（`test:`）
- [x] 2.11 GREEN（TDD）：新增 `i18n/icu-arguments.ts`（`icuArgumentNames`，遞迴下降，不引入 ICU 解析套件）；單檔綠、tsc exit 0；commit（`feat:`）
- [x] 2.12 RED（TDD）：新增 `nextjs-pickball/messages/messages.test.ts`（六個 it，名稱逐字照 test-plan「翻譯檔的命名與型別」「中英翻譯一致」「client 元件只收到所需的 namespace」）與 `nextjs-pickball/tests/cjk.ts`（共用 pattern，非測試檔）；單檔紅燈（翻譯檔與登記表不存在）；commit（`test:`）
- [x] 2.13 GREEN（TDD）：新增 `messages/zh-TW.json`、`messages/en.json`（`site`、`notFound`、`health` 三個 namespace，文案逐字照 design 表）與 `i18n/client-namespaces.ts`（`CLIENT_NAMESPACES = { shell: [] }`）；單檔綠、tsc exit 0；commit（`feat:`）
- [x] 2.14 regression guard：`app/emojiFree.test.ts` **只新增** it「messages 的中英文案不含 emoji 或 emoji 類符號」（沿用同檔 `hasEmoji`；斷言掃描檔數 > 0）；加入即綠，誠實標註；`git diff` 確認既有行 0 變動；commit（`test:`）

  - **A 組審查紀錄**：Stage 1（sonnet）APPROVED（RED 以 `git cat-file -e <RED>^:<模組>` 複驗皆真紅；zh-TW 14 值與 `main` 字面量逐字相同；C8 判定 lockfile 中 eslint 相關套件的 peer 快照鍵重算與 `deprecated` 註記變動屬 pnpm metadata、解析版本不變，不構成違規）。
    Stage 2（opus）第一輪 CHANGES_REQUESTED（必修：`tests/cjk.ts` 註解稱跳脫寫法但實為字面字元）；另補 select／selectordinal／offset／`''` 斷言與空 namespace 檢查（皆 regression guard，於既有 it 內補斷言，不增 it）、`Locale` 改由 `routing.ts` 匯出（c20bb19、89bcfb5、6bcbbeb、8910ce3）。複審 APPROVED；剩餘存活變異（跳脫區段內 `''`、樣式區段略過等）屬實作正確的 ICU 邊緣細節，不影響 L1。

## 3. 路由設定、導覽模組與測試替身
Depends on: §2

- [x] 3.1 RED（TDD）：新增 `nextjs-pickball/i18n/navigation.test.tsx`（檔頭 `vi.unmock("next-intl")`、`vi.unmock("@/i18n/navigation")`），it「Link 在英文語系帶 /en 前綴並原樣轉傳 transitionTypes」「useRouter().push 在英文語系帶 /en 前綴並原樣轉傳 transitionTypes」；
  新增 `nextjs-pickball/tests/i18n-mock.test.tsx`，it「未指定語系時 useTranslations 以 zh-TW 文案渲染」「setTestLocale 切換為 en 後以英文文案渲染」「下一個測試自動還原為 zh-TW」「替身下的 getPathname 依語系計算網址」；兩檔單檔紅燈（模組不存在）；commit（`test:`）
- [x] 3.2 GREEN（TDD）：新增 `i18n/navigation.ts`（`createNavigation(routing)`）、`tests/i18n-mock.ts`（**不得匯入 `"next-intl"`**）；`tests/setup.ts` 加兩個全域 `vi.mock` 與 `afterEach` 還原（寫法見 design「單元測試替身」）；
  若 `importOriginal("@/i18n/navigation")` 循環或失敗，改用 design 的備案寫法並記入 Open Questions；兩檔單檔綠；**雙鎖下全套前端 vitest 綠且既有測試檔 0 變動**（vitest 無輸出卡住時先查循環 import）；tsc exit 0；commit（`feat:`）

  - **B 組審查紀錄**：Stage 1（sonnet）APPROVED（三項偏離：`vitest.config.ts` 的 `server.deps.inline` 由 leader 裁定接受並補列 proposal Impact〔347a657〕；改採替身備案與 `navigation.test.tsx` 的 mock 寫法皆可接受）。Stage 2（opus）APPROVED：獨立 mutation 7 次（預設語系、afterEach 還原、getPathname 前綴、push 多傳參數皆轉紅；`Link` 替身丟 `transitionTypes` 在 D 組改匯入後由既有 `AccountEntry.test.tsx` 抓到）；以暫存方式把 18 個元件改匯入 `@/i18n/navigation` 後全套 146 檔／1281 測試零修改全綠（已還原）。

## 4. 路由搬移與文件外殼
Depends on: §3

- [x] 4.1 設定層：`nextjs-pickball/playwright.config.ts` 在 `projects` 末尾新增 `i18n` project（`name: "i18n"`、`testDir: "./tests/e2e/i18n"`、`use: { ...devices["Desktop Chrome"] }`，無 `storageState`），既有七個 project 與 `webServer` 逐字不動；`playwright test --list` 確認其餘 project 數量＝基線（C6、C7）；commit（`test:`）
- [x] 4.2 RED（E2E 驗收）：新增 `nextjs-pickball/tests/e2e/i18n/routing.spec.ts`，15 個 test 名稱逐字照 test-plan（SSR 檢查用 `request.get()`、轉址用 `maxRedirects: 0`、瀏覽器語言情境 `test.use({ locale: "en-US" })`；中日韓 pattern 匯入 `tests/cjk.ts`；**SHALL NOT 用 `waitForTimeout`**）；
  雙鎖下跑 `--project=i18n`，貼出每條結果：預期 5 條綠（regression guard：瀏覽器語言、cookie、API 與靜態檔、中文 health、中文 404 SSR）、10 條紅且紅燈原因為「`/en` 系列回 404 或內容不符」（「頁面 HTML 不含其他路由的翻譯文案」此時紅，因 `main` 的 `/en` 回的是含「找不到這個頁面」的 404 HTML）；不符預期者上報；commit（`test:`）
- [x] 4.3 GREEN（設定層＋E2E 驗收）：
  - `next.config.ts` 以 `createNextIntlPlugin("./i18n/request.ts")` 包裝並開 `experimental.globalNotFound: true`（既有設定逐字保留）；新增 `i18n/request.ts`（不讀 cookie／header）、`middleware.ts`（matcher 見 design）、`global.d.ts`
  - `git mv` 全部頁面、layout 與 5 個同層測試到 `app/[locale]/`（清單見 design 目錄配置；`app/api/`、`globals.css`、`emojiFree.test.ts`、`globals.print.test.ts` 不動）；新增 `app/fonts.ts`、`app/site-document.tsx`、`app/global-not-found.tsx`（依 design 對應 Decision 完整實作：`getLocale`、`setRequestLocale`、`<SiteDocument>`＋`NotFound`、`generateMetadata` 以 `getTranslations` 取 `notFound.metaTitle`；`NotFound` 內容此時仍為中文字面量，6.2 才翻譯）
  - `app/[locale]/layout.tsx`：`generateStaticParams`、`hasLocale`→`notFound()`、`setRequestLocale`、`generateMetadata`（`site.metaTitle`／`metaDescription`、`icons`、`robots: robotsForLocale(locale)`）、`<SiteDocument>`
  - design「靜態產出與 `setRequestLocale`」列出的每個 server page／layout 加 `params` 與 `setRequestLocale`
  - 清 `.next` 後雙鎖跑 `--project=i18n`：預期新增轉綠「英文首頁…」「/zh-TW 前綴…」「英文首頁的標題與描述…」「英文版頁面帶 noindex…」「頁面 HTML 不含其他路由的翻譯文案」，其餘 regression guard 維持綠；仍紅者（navbar、分級表、英文 404 兩條、英文 health）原因須為「導覽無前綴」或「內容仍為中文」；
    雙鎖下全套前端 vitest 綠、`--project=chromium tests/e2e/specs/site-not-found.spec.ts` 綠；tsc exit 0；commit（`feat:`）
- [x] 4.4 驗收（指令）`global-not-found` 關卡（design 對應 Decision）：dev server 下以 curl 取 `/no-such-page`、`/matchmaker/xyz`、`/en/no-such-page`、`/en/matchmaker/xyz`，貼出狀態碼與 `lang`、`<title>`、`<h1>`、`__next_error__` 的 grep 結果。通過條件：四者皆 404、`lang` 依語系（`zh-Hant`／`en`）、`<title>` 依語系（中文「找不到頁面 | 匹克球指南」、英文「Page Not Found | Pickleball Guide」）、SSR HTML 含 `<h1>`（英文 `h1` 文字在 6.2 前仍為中文，屬預期）、不含 `__next_error__`；
  結果（dev server，已含 `localeCookie: false`）：四者皆通過關卡，沒有 `BLOCKED`。
  | URL | 狀態碼 | `lang` | `<title>` | `<h1>` | `__next_error__` |
  |---|---|---|---|---|---|
  | `/no-such-page` | 404 | `zh-Hant` | 找不到頁面 \| 匹克球指南 | 找不到這個頁面 | 0 |
  | `/matchmaker/xyz` | 404 | `zh-Hant` | 找不到頁面 \| 匹克球指南 | 找不到這個頁面 | 0 |
  | `/en/no-such-page` | 404 | `en` | Page Not Found \| Pickleball Guide | 找不到這個頁面（6.2 前仍為中文，屬預期） | 0 |
  | `/en/matchmaker/xyz` | 404 | `en` | Page Not Found \| Pickleball Guide | 找不到這個頁面（同上） | 0 |
  附帶觀察：`/` 與 `/en` 的 HTML 各含一次「找不到這個頁面」，位置在 RSC payload（`[locale]` layout 的 not-found boundary 元素被序列化），見 4.3 之後回報。
  **任一項不符即停止並回報 `BLOCKED`（附輸出），SHALL NOT 自行改走 catch-all**
- [x] 4.5 驗收（指令）C4 預檢：清 `.next` 後雙鎖 build，貼出路由表；每個頁面兩個語系皆 ●、ƒ 只有 design 列出者；建置後 `git status --porcelain` 為空；不符即停止回報
  結果：`rm -rf .next` 後 `pnpm --dir <repo>/nextjs-pickball build`（即 `next build`，只建前端）exit 0，建置後 `git status --porcelain` 為空。
  路由表：`ƒ /_not-found`（global-not-found 以此名稱列出）、`● /[locale]` 與 `/[locale]/{login,matchmaker,matchmaker/data,matchmaker/history,matchmaker/players,matchmaker/stats,quiz,tour}` 皆 ●（預產 `/zh-TW…` 與 `/en…`）、`ƒ /[locale]/health`、`ƒ /[locale]/scoreboard`、`ƒ /api/[[...route]]`、`ƒ Proxy (Middleware)`。ƒ 只有 design 列出者。

  - **C 組審查紀錄**：Stage 1（sonnet）APPROVED（15 個 test 名稱與 test-plan 逐字一致；`--list` 各 project 數量符合 C6／C7；5 個同層測試 100% rename；不改清單 0 變動；`localeCookie: false`、test 7 範圍修正、ReloadOnPathnameChange 皆接受）。Stage 2（opus）APPROVED：獨立 mutation 8 項，7 項轉紅（`localeDetection`、matcher 拿掉 `api`、`localePrefix: "always"`、`lang` 寫死、robots 不分語系、global-not-found 語系寫死、ReloadOnPathnameChange 比較反轉）；拿掉 setRequestLocale（tour 頁、`[locale]/layout.tsx` 各試一次）build 仍全為 ●，原因是 layout 與 page 共用 next-intl 的 request cache 而互相遮蔽，C4 守不住單檔漏寫，改以 Stage 2 逐檔比對（design 已更正）。非阻擋建議留待後續：ReloadOnPathnameChange 改用 `next/navigation` 原始 `usePathname`（有語言切換鈕的 change 再處理）、未搬移檔案內指向 `app/layout.tsx` 的註解、頁面 `params` 型別標 `Locale` 屬未驗證斷言（layout 已先擋）。

## 5. 導覽替換與保留語系的觸點
Depends on: §4

- [x] 5.1 RED（設定層，C12）：以 `printf 'import Link from "next/link";\nexport const x = Link;\n' | pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec eslint --stdin --stdin-filename components/Probe.tsx` 探測，貼出 0 個 `no-restricted-imports` error 的輸出；以 `eslint --print-config components/layout/SiteNavbar.tsx` 確認既有設定是否已有 `no-restricted-imports`；紀錄寫在本 task 後方（無 commit）
  - 紀錄：`next/link` probe 的 eslint 輸出為空、exit 0（0 個 `no-restricted-imports` error，RED 成立）；`notFound` probe 同為 0 error。`eslint --print-config components/layout/SiteNavbar.tsx` 以 grep 搜尋 `no-restricted-imports` 無命中，既有設定沒有此規則，不需合併 `paths`。
- [x] 5.2 GREEN（設定層＋E2E 驗收）：`eslint.config.mjs` 加入 design 的 `no-restricted-imports` 區塊（既有規則存在時合併 `paths`）；design「寫死路徑的觸點」表列的 18 個檔改為匯入 `@/i18n/navigation`（只改匯入，呼叫方式不變）；
  probe 回報 1 error 且訊息含 `@/i18n/navigation`、`notFound` probe 0 error；雙鎖全套 lint 0 errors；雙鎖全套前端 vitest 綠且既有測試檔 0 變動；雙鎖 `--project=i18n -g "navbar"` 轉綠；tsc exit 0；commit（`feat:`）
  - 紀錄（未達標項目，待 leader 裁示）：probe 回報 1 error 且訊息含 `@/i18n/navigation`、`notFound` probe 0 error；全套 lint 0 errors、3 warnings；全套前端 vitest 147 檔 1285 測試全綠；tsc exit 0；產品原始碼 grep 僅剩 `app/[locale]/layout.tsx` 的 `notFound`（不在限制內）。
  **「`--project=i18n -g navbar` 轉綠」未達成**：該測試以英文名稱「Scoreboard」「Matchmaker」找 navbar 連結，但 navbar 文案（`SiteNavbar.tsx` 的 `NAV_LINKS` 為中文字面量）尚未翻譯，逾時卡在 `getByRole("link", { name: "Scoreboard" })`；失敗頁面快照顯示 navbar 各連結 `href` 已為 `/en`、`/en/tour`、`/en/scoreboard`、`/en/quiz`、`/en/matchmaker`（前綴已正確），紅燈原因由「無前綴」轉為「文案仍為中文」。要轉綠需翻譯 navbar 文案，超出本組授權。
  **leader 裁決**：spec Scenario 只要求「點 navbar 的計分板連結」，未要求英文文案；navbar 翻譯屬後續 change（L1 Non-Goal），以英文名稱定位是 4.2 寫測試時的錯誤。leader 把該 test 的兩個 locator 改為以 `href` 定位（`a[href="/en/scoreboard"]`、`a[href^="/en/matchmaker"]`），test 名稱與斷言（`toHaveURL`、`lang`、`aria-current`、`href`）不變；替換前 `href` 無前綴時 locator 找不到，紅燈原因仍為「導覽無前綴」。雙鎖 `--project=i18n` 實跑：navbar 轉綠，整檔 12 綠／3 紅（英文 404 兩條、英文 health，屬 §6）。
- [x] 5.3 RED（E2E 驗收）：雙鎖重跑 4.2 的「英文語系的實力分級表連結帶 /en 前綴」，貼出紅燈（`href` 為 `/#levels`）；紀錄寫在本 task 後方（無 commit，RED 測試已於 4.2 commit）
  - 紀錄：雙鎖 `--project=i18n -g 實力分級表` 紅燈，`toHaveAttribute` 預期 `/^\/en\/?#levels$/`、收到 `"/#levels"`（原因為連結不帶語系前綴，符合預期）。無 commit，RED 測試已於 4.2 commit。
- [x] 5.4 GREEN（E2E 驗收）：`components/matchmaker/PlayerForm.tsx` 的原生 `<a href="/#levels">` 改為 `@/i18n/navigation` 的 `Link`（保留 `target`、`rel`、文字與 `sr-only`）；既有 `PlayerForm.test.tsx` 綠（中文 `href` 仍為 `/#levels`）；該 E2E 轉綠；tsc exit 0；commit（`feat:`）
- [x] 5.5 RED（E2E 驗收）：新增 `nextjs-pickball/tests/e2e/recording/i18n-leave.spec.ts`，test「英文語系下錄影中確認離開後導向帶 /en 前綴的頁面」（沿用同目錄既有 spec 的開錄影寫法）；雙鎖 `--project=recording` 該檔紅燈，原因須為網址成為 `/en/en/matchmaker` 或 404；commit（`test:`）
  - 紀錄：雙鎖 `--project=recording` 該檔紅燈，網址收到 `http://localhost:3005/en/en/matchmaker`（頁面為 404）。注意 test-plan 寫的 `toHaveURL(/\/en\/matchmaker$/)` 因正規式未錨定開頭，`/en/en/matchmaker` 也會符合；首次以該正規式實跑時 URL 斷言誤通過、僅靠「看不到找不到這個頁面」那行轉紅，故改為 `url.pathname === "/en/matchmaker"` 精確比對（斷言意圖不變、只是更嚴格）。
- [x] 5.6 GREEN（E2E 驗收）：`components/scoreboard/Scoreboard.tsx` 的 `onNavigate` 依 design 改用 `splitLocalePrefix`（同語系只傳一個參數）；該 E2E 綠、既有 `scoreboard-recording.spec.ts` 與 `Scoreboard.test.tsx` 綠；tsc exit 0；commit（`feat:`）
  - 紀錄：雙鎖 `--project=recording` 全部 9 條綠（含 i18n-leave 與既有 8 條）；`Scoreboard.test.tsx` 綠；tsc exit 0。
- [x] 5.7 RED（TDD）：新增 `nextjs-pickball/lib/auth/session-client.redirects.test.ts`，it「startGoogleSignIn 以指定的 callbackURL 與 errorCallbackURL 送出」；單檔紅燈（body 仍為 `/`）並以 `git show` 確認 RED 前後 `session-client.ts` 相同；commit（`test:`）
  - 紀錄：單檔紅燈，body 收到 `callbackURL: "/"`、`errorCallbackURL: "/login"`（預期 `/en`、`/en/login`）；此時 tsc 另有 TS2554（第二參數不存在），為新增參數前的預期型別錯誤，5.8 修正。
- [x] 5.8 GREEN（TDD）：`lib/auth/session-client.ts` 的 `startGoogleSignIn(navigate?, redirects?)`，預設值維持 `/`、`/login`；單檔綠、既有 `session-client.test.ts` 綠；tsc exit 0；commit（`feat:`）
  - 紀錄：兩個測試檔共 12 條綠（含既有 `session-client.test.ts`）；tsc exit 0。
- [x] 5.9 RED（TDD）：新增 `nextjs-pickball/components/auth/LoginForm.locale.test.tsx`，it「中文語系下 Google 登入的導回網址為 / 與 /login」「英文語系下 Google 登入的導回網址帶 /en 前綴」；單檔紅燈；commit（`test:`）
  - 紀錄：單檔紅燈 2 條，兩條皆為 `startGoogleSignIn` 第二個參數收到 `undefined`（現行呼叫不帶參數）。
- [x] 5.10 GREEN（TDD）：`components/auth/LoginForm.tsx` 以 `useLocale()`＋`getPathname` 算出導回網址傳入；單檔綠、既有 `LoginForm.test.tsx` 綠；tsc exit 0；commit（`feat:`）
  - 紀錄：`LoginForm.locale.test.tsx` 2 條與既有 `LoginForm.test.tsx` 合計 18 條綠；tsc exit 0。

  - **D 組審查紀錄**：Stage 1（sonnet）APPROVED（18 檔與 design 逐檔一致、只改匯入；三個 RED 機械複驗為真紅；三項偏離皆接受：navbar locator 改 href〔3849b13，leader 裁決〕、i18n-leave 改 pathname 精確比對、client component 匯入 `useLocale`）。Stage 2（opus）APPROVED：獨立 mutation 9 次（ESLint 拿掉 next/link、Scoreboard 同語系帶 `{ locale }`、改回 `router.push(url)`、PlayerForm 改回 `<a>`、startGoogleSignIn 忽略第二參數、LoginForm 語系寫死、errorCallbackURL 語系寫死／手拼前綴皆轉紅；對照組維持綠）。存活分支：Scoreboard 跨語系分支（`target.locale !== locale`，L9 語系切換鈕時補測試）、跨源 `window.location.assign`（`main` 既有缺口）。觀察項（記入 design Open Questions）：dev 下從首頁 soft navigation 到 404 偶發 `Slot failed to slot onto its children`（1/3）。非阻擋：ESLint 訊息提到的 `permanentRedirect` 未由 `i18n/navigation.ts` 匯出；i18n-leave 仍以中文錄影 UI 文案定位，翻譯 scoreboard 的 change 須一併改。

## 6. 試點翻譯與寫死漢字守門
Depends on: §5

- [x] 6.1 RED（TDD）：新增 `nextjs-pickball/app/[locale]/not-found.en.test.tsx`，it「英文語系的 404 頁顯示英文標題、說明與兩個導回連結」；單檔紅燈（仍為中文）；commit（`test:`）
- [x] 6.2 GREEN（TDD）：`app/[locale]/not-found.tsx` 改用 `useTranslations("notFound")`，`metadata.title` 改取 `zh-TW.json` 的 `notFound.metaTitle`（`app/global-not-found.tsx` 已於 4.3 完成，本 task 不改它）；
  單檔綠、搬移後的 `not-found.test.tsx` 綠（內容 0 變動）；雙鎖 `--project=i18n -g "404"` 兩條英文 404 轉綠、`--project=chromium tests/e2e/specs/site-not-found.spec.ts` 綠；tsc exit 0；commit（`feat:`）
- [x] 6.3 RED（E2E 驗收）：雙鎖重跑 4.2 的「英文 health 頁主內容為英文且不含中日韓字元」，貼出紅燈（卡片標題仍為中文）；紀錄寫在本 task 後方（無 commit）
  - 紅燈紀錄（2026-12-05，`--project=i18n tests/e2e/i18n/routing.spec.ts -g health`，已清 `.next`）：「英文 health 頁主內容為英文且不含中日韓字元」失敗，`toContainText("API connection status")` 實得「API 連線狀態okservice：hono-pickball…」，原因是卡片標題與欄位標籤仍為中文，行為不存在；「中文 health 頁的標題與欄位標籤維持原文」為綠（regression guard）。
- [x] 6.4 GREEN（E2E 驗收）：`app/[locale]/health/page.tsx` 改用 `getTranslations({ locale, namespace: "health" })`（ICU 參數名稱照 design），`metadata.title` 改取 `zh-TW.json` 的 `health.metaTitle`；搬移後的 `health/page.test.ts` 綠（內容 0 變動）；該 E2E 與「中文 health 頁…」皆綠；tsc exit 0；commit（`feat:`）
- [x] 6.5 RED（TDD）：新增 `nextjs-pickball/i18n/hardcodedHan.test.ts`（五個 it，名稱逐字照 test-plan；掃描範圍與 AST 規則見 design）；單檔紅燈（允許清單模組不存在）；commit（`test:`）
- [x] 6.6 GREEN（TDD）：新增 `i18n/hardcoded-han-allowlist.ts`，項目依 design 初始清單（以掃描結果為準，差異記入 design Open Questions）；不得涵蓋 C13 列出的檔案；單檔綠；tsc exit 0；commit（`feat:`）

  - **E 組審查紀錄**：Stage 1（sonnet）APPROVED（6 個單檔 vitest 綠；譯文與文案表、術語表一致；zh-TW 與 `main` 字面量逐字相同；允許清單 25 項與 design 初始清單一致；四項偏離皆接受：`reason` 用英文、靜態 metadata 取自 `zh-TW.json`、404 同步 `useTranslations`／health `getTranslations`、`WORKSPACE_NAME` 前置斷言）。Stage 2（opus）APPROVED：獨立 mutation 7 次（key 對調、允許清單加回已翻譯檔／不存在路徑、掃描器不看 JSX 屬性／列入註解皆轉紅；對照組維持綠）；雙鎖 `--project=i18n` routing 15 綠、chromium site-not-found＋api-health 4 綠（亦補足 6.2／6.4 的 E2E 綠燈紀錄）。leader 依 Stage 2 建議補強（regression guard，加入即綠）：health 兩條 E2E 加「不含 `health.` key 路徑」斷言（原本只有 `service` 參數名改錯會被中文那條抓到，`timestamp` 等改錯兩條皆綠；補強後雙鎖實測 `timestamp` 改名使兩條皆轉紅，已還原）；hardcodedHan 前兩個 it 補前導註解與樣板字串中段／尾段／無插值 fixture（逐一拿掉 `getStart`、TemplateMiddle、TemplateTail、NoSubstitution 判斷皆轉紅，已還原）；修正掃描器註解誤寫的字面漢字；test-plan 對應列同步。留待後續：`tests/i18n-mock.ts` 加 `onError` 讓單元測試遇缺參數即紅（L2 評估）、`WORKSPACE_ROOT` 改用 `import.meta.dirname`、靜態 metadata 取 `zh-TW.json` 為過渡寫法不得照抄到 client component。

## 7. 文件
Depends on: §6

- [x] 7.1 設定層（文件）：`nextjs-pickball/CLAUDE.md`：路由改為 `app/[locale]/`；新增 `i18n/`、`messages/` 目錄約定；`site-document.tsx`／`global-not-found.tsx` 的分工；測試替身（`setTestLocale`、`tests/i18n-mock.ts` 不得匯入 `"next-intl"`）；第八個 Playwright project `i18n`；ESLint `no-restricted-imports`；`.next` 清除規則；
  寫死漢字允許清單只減不增；`CLIENT_NAMESPACES` 的用法；commit（`docs:`）

## 8. 指令驗收與合併前流程
Depends on: §7

- [x] 8.1 驗收（指令）C1：三段 typecheck 皆 exit 0
  - 結果（HEAD `e9d9471`）：`-r exec tsc --noEmit`、hono `typecheck`、core `typecheck` 皆 exit 0。
- [x] 8.2 驗收（指令）C2、C12：lint（雙鎖）0 errors、warning 不多於基線；probe 與 grep 結果
  - 結果：雙鎖 `pnpm lint` exit 0，0 errors／3 warnings（`_correctIndex`、兩處 `_arg`，同基線）。probe：`next/link` → 1 個 `no-restricted-imports` error，訊息「請改用 @/i18n/navigation 的 Link：它會依目前語系補上網址前綴。」；`notFound` probe exit 0、無輸出；C12 grep（bash）無命中。
- [x] 8.3 驗收（指令）C3：全套 test（雙鎖）三組皆綠；前端檔數＝基線＋13、測試數＝基線＋36（含 apply 期追加的 `ReloadOnPathnameChange.test.tsx`）；後端與核心＝基線
  - 結果：雙鎖 `pnpm test` exit 0。前端 151 檔／1294 測試（基線 138／1258，＋13／＋36：C3 原列＋12／＋32，另加 C 組追加的 `ReloadOnPathnameChange.test.tsx` 1 檔 4 測試，見 design「404 頁 soft navigation 迴歸」）；後端 28／238、核心 10／31＝基線。
- [x] 8.4 驗收（指令）C4、C14：清 `.next` 後 build（雙鎖）exit 0、路由表符合、`git status --porcelain` 為空；HTML gzip 與 1.1 基線比較
  - 結果：清 `.next` 後雙鎖 `pnpm build` exit 0（三個 workspace）。路由表：`ƒ /_not-found`（global-not-found）、`● /[locale]` 與 `/[locale]/{login,matchmaker,matchmaker/data,matchmaker/history,matchmaker/players,matchmaker/stats,quiz,tour}`（預產 `/zh-TW…`、`/en…`）、`ƒ /[locale]/health`、`ƒ /[locale]/scoreboard`、`ƒ /api/[[...route]]`、`ƒ Proxy (Middleware)`；建置後 `git status --porcelain` 為空。
    C14（`gzip -9 -c | wc -c`）：`zh-TW.html` 21,430 B（基線 20,749，＋681 < 812）、`en.html` 21,528 B；`zh-TW/matchmaker.html` 4,250 B（基線 3,592，＋658 < 775）、`en/matchmaker.html` 4,236 B。
- [x] 8.5 驗收（指令）C6、C7、C8、C9、C10、C13、C15：`--list` 隔離、config diff、相依 diff、`git diff main --stat` 與既有測試檔變動（`-M`）、validate、允許清單閱讀、字型與外殼檔案閱讀
  - 結果：C6 `--list` 938 tests in 31 files：五個瀏覽器 project 各 173、user-data 49、recording 9、i18n 15（皆來自 `tests/e2e/i18n/`）。C7 config diff 只新增 `i18n` project（無 `storageState`）。C8 `package.json` 只新增 `next-intl ^4.16.3`；lockfile 新增項為 next-intl 遞移相依，`next`／`react`／`wrangler`／`@opennextjs/cloudflare` 無刪除列（版本不變）。
    C9：90 檔，`hono-pickball`／`packages/pickball-core`／`openspec/specs`／`openspec/schemas`／`docs` 無改動；`-M` 下既有測試檔只有 5 個 R100、`emojiFree.test.ts` 純新增 27 行、`tests/setup.ts`；其餘皆新檔；全部檔案落在 proposal Impact（含 18 檔清單）內。C10 `openspec validate --strict` 通過。C13 由 E 組兩階段審查逐項確認。C15：`fonts.ts` 三字型各自 `variable`；`site-document.tsx` 以 `htmlLangOf(locale)` 設 `lang`、`className` 含三個 `variable`；`[locale]/layout.tsx` 與 `global-not-found.tsx` 皆經 `SiteDocument` 輸出。
- [x] 8.6 驗收（指令）C11：清 `.next` 後 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball --filter ./nextjs-pickball preview`（雙鎖，後端另起 :8787）以 curl 跑 C11 矩陣並貼出結果；不符即停止回報（特別是 404 的 SSR 內容）
  - 結果：清 `.next` 後雙鎖 `opennextjs-cloudflare build` exit 0；後端 `pnpm --dir hono-pickball dev` 於 :8787，`opennextjs-cloudflare preview --port 8790`（避開後端埠；service binding 顯示 connected）。curl 矩陣：
    `/`、`/matchmaker`、`/quiz`、`/scoreboard?match=m1` → 200、`lang="zh-Hant"`、無 noindex；`/en`、`/en/matchmaker`、`/en/scoreboard`、`/en/tour`、`/en/health` → 200、`lang="en"`、含 noindex；`/zh-TW` → 307 `/`、`/zh-TW/matchmaker` → 307 `/matchmaker`；
    `/no-such-page` → 404、`zh-Hant`、`<title>找不到頁面 | 匹克球指南</title>`、h1「找不到這個頁面」；`/en/no-such-page`、`/en/matchmaker/xyz` → 404、`en`、`<title>Page Not Found | Pickleball Guide</title>`、h1「Page not found」；三者皆無 `__next_error__`；
    `/api/health` → 200（Hono JSON，`service: hono-pickball`）；`/icon.svg` → 200；`/` 帶 `Accept-Language: en-US` → 200 中文不轉址；全部回應 `Set-Cookie` 0 個。結束後只 kill 本 repo 的 wrangler／workerd PID，埠已釋放。
    觀察（符合 design，非缺陷）：`/en/health`、`/en/tour`、`/en/scoreboard` 的 `<title>` 仍為中文（頁面靜態 metadata 取自 `zh-TW.json` 或尚未翻譯，屬後續 change）；404 頁 soft navigation 的 Slot 偶發錯誤未在本項以瀏覽器重現，留待 coordinator 裁決（design Open Questions）。
- [x] 8.7 驗收（指令）C5，全瀏覽器 gate（coordinator）：清 `.next` 後自備腳本依序跑八個 project（`NO_COLOR=1`）；結果寫在本 task 後方。失敗不得自行判定為雜訊，須雙鎖單獨重跑並附 load average
  - 結果（coordinator，2026-12-05，雙鎖）：首輪於 `d0e83fb`：chromium 173、firefox 160＋13 skipped、mobile-chrome 170＋3 skipped、user-data 49、recording 9、webkit 三份 53／50／57（skipped 5／8／0）、mobile-safari 三份 53／50／56＋1 failed、i18n 16＋1 failed。
    失敗兩條處置見 design「合併前 gate 失敗處置」：F1 i18n soft navigation 404（改寫 test 與 spec，`3ca121b`）；F2 mobile-safari `tour.spec.ts:31` 隔離 `--repeat-each=5` 5/5 通過，判定偶發。
    F1 後依 runbook「verify 規則」3 在 `3ca121b` 重跑失敗 project＋chromium：chromium 173 passed；i18n 首次因清 `.next` 後冷編譯超過 webServer 120 秒逾時（未執行任何 test），單獨重跑 17 passed。之後只有文件 commit。
- [x] 8.8 Final Code Review（opus，依 execution-plan）：結論與處置寫在本 task 後方；必修項處理並 commit 後才勾選（產品程式碼有改動時重跑 8.3 與受影響的 E2E）
  - 結論：Final Code Reviewer（opus）CHANGES REQUESTED，必修 3 項皆為文件，已處理（產品程式碼未改，不需重跑 8.3 與 E2E）：
    ① test-plan C3 與 8.3 敘述改為＋13／＋36，並在 site-not-found 段補 `ReloadOnPathnameChange.test.tsx` 四個 it 的列；② `nextjs-pickball/CLAUDE.md` 的 `/login` 段改寫為 `startGoogleSignIn(navigate?, redirects?)` 與「導回網址由呼叫端依語系計算」，實力分級表連結補英文 `/en#levels`；③ 多語系段補 `global-not-found` 掛 `ReloadOnPathnameChange` 的理由（不可移除）、巢狀 provider `messages` 整包取代須列全 namespace。
    一併處理的非必修：delta spec hardcodedHan Scenario 同步為 8 行 fixture；dev-workflow spec 註明 L1 採替身備案；design「靜態產出與 setRequestLocale」Rationale／Alternatives 加註實測結論、修正 B 組紀錄誤引 Risks；CLAUDE.md 的 setRequestLocale 措辭改為「可能看不出來」並補 `metaTitle`／`metaDescription` 命名、靜態 metadata 取 `zh-TW.json` 不得照抄、`lib/**` 不得匯入 next-intl、替身不補 `/en` 前綴的已知落差。
    留給後續（請 coordinator 寫入 runbook）：L9 加語系切換鈕時 `ReloadOnPathnameChange` 改用 `next/navigation` 原始 `usePathname`（行內 lint 例外）並補「從 404 切換語系」E2E、Scoreboard 跨語系分支補測試；「server component 內不要用 `Button asChild` 包 `@/i18n/navigation` 的 `Link`」已定為永久規則（`nextjs-pickball/CLAUDE.md` 多語系段「導覽」下一條，verify 第 2 輪 S4）；第一個用 `useFormatter` 的棒在 `i18n/request.ts` 設 `timeZone`；`SiteNavbar`／`MatchmakerTabs` 的重複匯入於 L2 合併。
- [x] 8.9 `/opsx:verify`：critical／warning／suggestion 全部逐項查證並處理（修正 commit 記在本 task 後方），直到報告全清才勾選
  - 收斂：四輪 0／2／6 → 0／2／4 → 0／0／3 → 0／0／3，每一條皆已修正或寫明不改理由（design「Verify 處置紀錄」）；無未解 critical。
  - 第 1 輪（0／2／6）：W1、W2、S1～S5 修正，S6 不改；逐條處置與 commit 見 design.md「Verify 處置紀錄」。產品程式碼有改動，合併前須在最新 HEAD 重跑全瀏覽器 gate（8.7），並重跑 verify。
  - 第 2 輪（0／2／4）：W1、W2、S1～S4 全部修正（S3 新增 E2E，i18n project 變 17 條；其餘為文件），本輪未改產品程式碼；逐條處置與 commit 見 design.md「Verify 處置紀錄」第 2 輪。合併前全瀏覽器 gate 須涵蓋新 E2E，並重跑 verify。
  - 第 3 輪（0／0／3）：三條文件建議由 coordinator 修正（`2c04f5c`）。
  - 合併前 gate 失敗處置 F1（`501e681`、`5703864`、`a0aee71`、`5631c1f`、`3ca121b`）、F2（偶發，未修改）：見 design.md「合併前 gate 失敗處置」。
  - 第 4 輪（0／0／3，最後一輪）：三條文件建議由 coordinator 修正；見 design.md「Verify 處置紀錄」第 4 輪。
- [x] 8.10 驗收（手動）C16，View Transition（coordinator 或使用者）：清 `.next` 後在桌面 Chrome 依 design「View Transition 改手動驗收」做六個操作，參考站與本分支各一次，逐項結果寫在本 task 後方；與參考站不一致者上報，不得視為通過
  - 結果（coordinator，2026-12-05）：沒有人眼，改用 DevTools Animations 面板的同一資料來源——CDP `Animation` domain（`Animation.animationStarted`，播放速度 0.1，1280×800，`prefers-reduced-motion: no-preference`，等 `history.state.__NA` 後點擊；腳本 `/tmp/l1-vt/vt-check.cjs`）。
    陽性對照：在參考站手動呼叫 `document.startViewTransition` 立即量到 `-ua-view-transition-*` 動畫，方法有效。
    參考站（正式站，部署 `main`）：操作 1～3 **皆無 view transition 動畫**、`document.activeViewTransition` 始終為 null（Chrome 158 headless／headed、Chromium 148 三種設定相同）。
    本分支 `pnpm dev`（清 `.next`）：操作 1～6 皆無 view transition 動畫；導覽後網址 `/tour`、`/#court`、`/`、`/en/tour`、`/en#court`、`/en`，英文版保留語系前綴。
    判定：**與參考站一致，L1 無退化**。方向性過場在 `main` 上本來就不會觸發（推測：layout 的 `<ViewTransition>` 只對應 enter／exit 並設 `default="none"`，換頁屬 update 而被關閉），屬既有問題，已列入 runbook「後續候選」，不在 L1 修。
- [x] 8.11 合併（coordinator）：在 `main` 執行 `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball merge --no-ff change/i18n-routing-foundation`，合併後 `rm -rf /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/.next`，再由 coordinator 執行 archive；**不 push**（D3：整批完成前不 push）
  - 結果：2026-12-05 合併為 `cecb1d8`；合併後 `pnpm install --frozen-lockfile`、tsc exit 0、`pnpm test` 前端 151／1294、後端 28／238、核心 10／31 全綠。
