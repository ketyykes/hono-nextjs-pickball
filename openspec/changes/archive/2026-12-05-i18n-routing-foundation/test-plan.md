# Test Plan: i18n-routing-foundation

> **RED-phase 承諾書**。只寫「先寫哪些測試、斷言什麼、為什麼先寫」，不寫實作邏輯。
>
> Tier：`unit`（前端 Vitest＋happy-dom）；`e2e`（Playwright。語系路由與英文介面只在第八個 project `i18n` 執行，Desktop Chrome；錄影情境在既有 `recording` project）。
>
> **it／test 名稱 MUST 與 delta spec 的「驗收」錨點逐字一致。**
>
> **新模組的 RED**：同一個新模組的所有 it 在同一個 RED commit 寫完，模組不存在時以「無法解析 import」紅燈（真紅；以 `git show <RED>^:<模組路徑>` 不存在佐證）。RED 是型別錯誤，主 repo 的 Stop hook 會擋：RED 與對應 GREEN MUST 在同一個 subagent 任務內連續完成。
>
> **E2E 的 RED**：在實作前執行，紅燈原因必須是「行為不存在」（例如 `/en` 回 404、`lang` 不符、網址沒有 `/en` 前綴），不得是語法或設定錯誤；貼出摘要。E2E 前 MUST 依 design「`.next` 清除規則」清快取。
>
> **授權改動的既有測試**：只有 design「既有測試檔變動清單」列出的 7 項（5 檔純搬移、`app/emojiFree.test.ts` 只新增一個 it、`tests/setup.ts` 加全域 mock）。其他既有測試檔 0 行變動。
>
> **regression guard（加入即綠，誠實標註，不偽造紅燈）**：
> - E2E「瀏覽器語言為英文時造訪 / 仍顯示中文且不轉址」「語系路由不寫入 cookie」「API 與靜態檔不經語系路由」「中文 health 頁的標題與欄位標籤維持原文」：在 `main` 的行為下就成立，守的是 GREEN 不得破壞。「中文未知路徑回 404，SSR HTML 帶 lang zh-Hant、中文 h1 與中文標題」同樣在 `main` 即成立（4.2 寫下時為綠，標 regression guard），守的是 4.3 搬移路由後不得退化成錯誤外殼
> - unit「i18n/navigation.test.tsx」兩條在 `i18n/navigation.ts` 建立前（tasks 3.1）是真紅（模組不存在）；但它們守的是 next-intl 的轉傳契約而非本專案邏輯，GREEN 只是 `createNavigation(routing)`
> - `app/emojiFree.test.ts` 新增的 it：翻譯檔建立時本來就沒有 emoji，加入即綠
> - 既有中文行為的全部單元測試與 E2E（五個瀏覽器 project 各 173 條、`user-data` 49、`recording` 8）：不改，作為回歸
>
> **既有守衛**：`hooks/hooksInventory.test.ts` 不受影響（本 change 不新增 `hooks/use*.ts`）。

## i18n

### Requirement: 網址分語系

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| `英文首頁回應 200 且 html lang 為 en，中文首頁維持 zh-Hant`（`tests/e2e/i18n/routing.spec.ts`） | 兩個語系的首頁 | `/` → 200、`lang="zh-Hant"`、可見首頁中文主標題；`/en` → 200、`lang="en"` | golden path；真紅（`main` 的 `/en` 為 404） | e2e |
| `/zh-TW 前綴的網址轉址到不帶前綴的中文網址`（同檔） | 帶預設語系前綴的網址轉址 | `request.get(…, { maxRedirects: 0 })`：`/zh-TW` → 3xx、`Location` 路徑 `/`；`/zh-TW/matchmaker?tab=x` → `Location` 路徑＋查詢 `/matchmaker?tab=x` | `as-needed` 的規範行為；真紅（`main` 為 404） | e2e |
| `瀏覽器語言為英文時造訪 / 仍顯示中文且不轉址`（同檔） | 不依瀏覽器語言自動導向 | `test.use({ locale: "en-US" })`：`page.goto("/")` 的回應 200、`page.url()` 路徑仍為 `/`、`lang="zh-Hant"` | D2；regression guard（`main` 即成立） | e2e |
| `語系路由不寫入 cookie`（同檔） | 語系路由不寫入 cookie | `/`、`/en`、`/en/matchmaker` 三個回應的 `headers()["set-cookie"]` 皆為 `undefined` | next-intl 預設會寫 `NEXT_LOCALE` cookie；regression guard（`main` 即成立） | e2e |

### Requirement: 語系路由排除 API、Next 內部路徑與靜態檔

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| `API 與靜態檔不經語系路由`（同檔） | API 與靜態檔不經語系路由 | `/api/health` → 200、JSON `service` 等於後端名稱、無轉址；`/icon.svg` → 200、`content-type` 含 `image/svg+xml` | matcher 寫錯會讓登入與 API 全壞；regression guard | e2e |

### Requirement: `<html lang>` 依語系

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| `zh-TW 對應 html lang zh-Hant，en 對應 en`（`i18n/html-lang.test.ts`） | 語系對照 html lang | `htmlLangOf("zh-TW") === "zh-Hant"`、`htmlLangOf("en") === "en"` | 主 spec 的 `zh-Hant` 錨點；真紅（模組不存在） | unit |

### Requirement: 全站預設 metadata 依語系產生

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| `英文首頁的標題與描述為英文，中文首頁維持原文`（`tests/e2e/i18n/routing.spec.ts`） | 首頁標題與描述依語系 | `/` 的 `title` 與 `meta[name=description]` 逐字等於兩句中文原文；`/en` 的兩者等於 `en.json` 的 `site.*` 且不含中日韓字元 | 試點翻譯之一；真紅 | e2e |

### Requirement: 頁面維持靜態產出

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 指令驗收 C4 | build 路由表的兩個語系皆為靜態 | 見「指令驗收」C4 | R2 的唯一機械檢查 | e2e |

### Requirement: 翻譯檔的命名與型別

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| `namespace 與各層 key 皆為 camelCase 且深度不超過 3 層`（`messages/messages.test.ts`） | key 命名與深度 | 遞迴走訪 `zh-TW.json`：每個 key 符合 `/^[a-z][a-zA-Z0-9]*$/`、最深 3 層；違反時列出 key 路徑 | 命名規則要從第一個 key 就鎖住；真紅（翻譯檔不存在） | unit |

### Requirement: 中英翻譯一致

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| `zh-TW 與 en 的 key 集合完全相同`（`messages/messages.test.ts`） | 中英 key 集合相同 | 攤平的 key 路徑集合相等；失敗訊息列出兩邊各自多出的 key | 整批完成判準 4；真紅（翻譯檔不存在） | unit |
| `每個 key 在兩個語系的 ICU 參數名稱相同`（同檔） | 中英 ICU 參數名稱相同 | 每個 key：`icuArgumentNames(zh)` 與 `icuArgumentNames(en)` 的集合相等 | 參數名不一致會在執行期少值；真紅 | unit |
| `en 翻譯不含中日韓字元`（同檔） | 英文翻譯不含中日韓字元 | `en.json` 每個值以 `tests/cjk.ts` 的 pattern 檢查皆不命中 | 完成判準 2 的原始碼側；真紅 | unit |
| `每個值都是非空字串且不含 TODO`（同檔） | 值非空且無佔位字串 | 兩檔每個葉節點 `typeof === "string"`、`trim() !== ""`、不含 `TODO` | runbook 硬規則；真紅 | unit |
| `取出簡單參數名稱`（`i18n/icu-arguments.test.ts`） | ICU 參數抽取 | `"service：{service}"` → `{service}`；無參數字串 → 空集合 | 一致性測試的基礎；真紅（模組不存在） | unit |
| `plural 子訊息內的參數也會取出且 # 不視為參數`（同檔） | ICU 參數抽取 | `"{count, plural, one {# player} other {# players on {court}}}"` → `{count, court}` | L4 起會出現 plural；regex 寫法會在此出錯 | unit |
| `單引號跳脫的大括號不視為參數`（同檔） | ICU 參數抽取 | `"'{literal}' {name}"` → `{name}` | ICU 跳脫規則的邊界 | unit |

### Requirement: client 元件只收到所需的 namespace

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| `只保留指定的 namespace，未列出的不會出現在結果`（`i18n/pick-messages.test.ts`） | pickMessages 只保留指定的 namespace | 輸入三個 namespace，挑 `["notFound"]` → `Object.keys` 恰為 `["notFound"]`，值 `toBe` 原物件 | 每頁 HTML 大小的根本保證；真紅（模組不存在） | unit |
| `未指定任何 namespace 時回傳空物件`（同檔） | pickMessages 只保留指定的 namespace | `pickMessages(messages, [])` → `{}` | L1 的 `shell` 為空陣列 | unit |
| `client namespace 登記表列出的 namespace 都存在於翻譯檔`（`messages/messages.test.ts`） | 登記表的 namespace 都存在 | 走訪 `CLIENT_NAMESPACES` 的每個值，每個 namespace 都是兩檔的頂層 key | 打錯字時 provider 會靜默少傳；真紅 | unit |
| `頁面 HTML 不含其他路由的翻譯文案`（`tests/e2e/i18n/routing.spec.ts`） | 頁面 HTML 不含其他路由的翻譯 | `request.get("/")`、`request.get("/en")` 的 body 不含「API 連線狀態」「API connection status」（`notFound` 文案不檢查：layout 的 not-found boundary 會內嵌於每頁 RSC payload，apply 期 C 組實測，見 design Open Questions） | S0 量到全量序列化；真紅（`main` 的 `/en` 不存在，回應的是 404 HTML 而非首頁；4.3 路由與 `pickMessages` 到位後轉綠）。注意：轉綠後它守的是「server 專用 namespace 不進 client」，不是 `/en` 存在與否 | e2e |

### Requirement: 站內導覽保留目前語系

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| `Link 在英文語系帶 /en 前綴並原樣轉傳 transitionTypes`（`i18n/navigation.test.tsx`） | Link 與 router 帶語系前綴並轉傳過場類型 | `vi.unmock` 兩個全域替身；`vi.mock("next/link")` 捕捉 props；在 `locale="en"` 的真實 provider 內渲染 → 捕捉到 `href === "/en/tour"`、`transitionTypes` 等於 `["nav-forward"]` | View Transition 的可自動化部分；真紅（`i18n/navigation.ts` 不存在） | unit |
| `useRouter().push 在英文語系帶 /en 前綴並原樣轉傳 transitionTypes`（同檔） | Link 與 router 帶語系前綴並轉傳過場類型 | `vi.mock("next/navigation")` 的 `useRouter` 回傳假 `push`；呼叫 next-intl 的 `push("/", { transitionTypes: ["nav-back"] })` → 假 `push` 收到 `"/en"` 與含 `transitionTypes: ["nav-back"]` 的物件 | 同上 | unit |
| `英文語系下 navbar 導覽維持 /en 前綴且 active 判定正確`（`tests/e2e/i18n/routing.spec.ts`） | 英文語系下 navbar 導覽 | `/en` 點 navbar 計分板連結（以 `href` 定位，navbar 文案在 L1 仍為中文）→ `toHaveURL(/\/en\/scoreboard$/)`、`lang="en"`；`/en/matchmaker/players` 的對戰分配連結 `aria-current="page"`、`href="/en/matchmaker"` | 18 個匯入替換的整合驗收；真紅（替換前 `next/link` 導向 `/scoreboard`） | e2e |

### Requirement: 從 DOM 取得的站內網址拆出語系再導覽

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| `帶 /en 前綴的站內路徑拆出 en 語系與去前綴路徑`（`i18n/locale-path.test.ts`） | 拆解帶語系前綴的站內路徑 | 三組輸入依序 `toEqual` spec 的三個物件 | 錄影離開確認的修正核心；真紅（模組不存在） | unit |
| `不帶前綴的路徑視為預設語系且路徑不變`（同檔） | 不帶前綴的路徑視為預設語系 | `/matchmaker`、`/english`、`/` → `zh-TW` 且 `href` 不變 | `/english` 是前綴相似的陷阱 | unit |
| `英文語系下錄影中確認離開後導向帶 /en 前綴的頁面`（`tests/e2e/recording/i18n-leave.spec.ts`） | 英文語系下錄影離開確認後保留語系 | `/en/scoreboard` 開錄影並開始 → 點 navbar 對戰分配 → 確認框按「仍要離開」→ 網址 pathname 恰為 `/en/matchmaker`（正規式未錨定開頭會讓 `/en/en/matchmaker` 誤通過）、對戰頁的 `data-testid="match-stage-region"` 可見（正面確認到達），且「Page not found」與「找不到這個頁面」皆 0 筆（排除中英 404） | 匯入替換後 next-intl 的 `push` 會重複加前綴；真紅（5.2 替換後、5.6 修正前得到 `/en/en/matchmaker`） | e2e |

### Requirement: 寫死站內路徑的原生連結改用 Link

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| `英文語系的實力分級表連結帶 /en 前綴`（`tests/e2e/i18n/routing.spec.ts`） | 英文語系的實力分級表連結 | `/en/matchmaker/players` 開新增參賽者表單 → 「實力分級表」連結 `href` 符合 `/^\/en\/?#levels$/`、`target="_blank"` | 盤點出的唯一原生 `<a>`；真紅（`main` 為 `/#levels`）；中文 `href` 由既有 `PlayerForm.test.tsx` 守住 | e2e |

### Requirement: 英文版上線前不進搜尋索引

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| `英文語系在上線前回傳 noindex 與 nofollow`（`i18n/seo.test.ts`） | robots 依語系 | `robotsForLocale("en")` `toEqual({ index: false, follow: false })` | D3 的保險；真紅（模組不存在） | unit |
| `預設語系不設定 robots`（同檔） | robots 依語系 | `robotsForLocale("zh-TW")` 為 `undefined` | `/tour` 等公開頁不得被 noindex | unit |
| `英文版頁面帶 noindex，中文版公開頁不帶`（`tests/e2e/i18n/routing.spec.ts`） | 英文頁帶 noindex，中文公開頁不帶 | 五個 `/en/*` 的 `meta[name=robots]` 的 `content` 含 `noindex`；五個中文頁 `meta[name=robots][content*=noindex]` 數量為 0 | metadata 合併規則只能在真實頁面驗證；真紅 | e2e |

### Requirement: 原始碼寫死漢字的守門

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| `註解中的漢字不列入`（`i18n/hardcodedHan.test.ts`） | 註解中的漢字不列入 | 片段只在三種註解（含字串前的前導區塊註解）含漢字 → 命中 `[]` | 掃描器的負向邊界；真紅（測試檔與掃描器同 commit，允許清單模組不存在） | unit |
| `字串、樣板字串、JSX 文字與 JSX 屬性中的漢字會被找出`（同檔） | 字串、樣板字串、JSX 文字與 JSX 屬性中的漢字會被找出 | 八行片段（含樣板字串只在中段、只在尾段、無插值三種）→ 命中 `[1, 2, 3, 4, 6, 7, 8]` | 掃描器的正向邊界 | unit |
| `原始碼中寫死的漢字都在允許清單內`（同檔） | 寫死的漢字都在允許清單內；本 change 已翻譯的檔案不在清單內 | 全範圍掃描，未被涵蓋的 `檔案:行號` 為 `[]`；掃描檔數 > 0 | 整批完成判準 3；真紅（6.5 時允許清單模組 `i18n/hardcoded-han-allowlist.ts` 不存在，無法解析 import；`not-found.tsx`、`health/page.tsx` 已於 6.2、6.4 翻譯，不是紅燈來源） | unit |

### Requirement: 寫死漢字的允許清單只減不增

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| `允許清單的每一項都還涵蓋含漢字的原始碼`（`i18n/hardcodedHan.test.ts`） | 允許清單沒有過期項目 | 每一項至少涵蓋一個命中檔案；過期項目列出 | 逼後續各棒翻完就刪項 | unit |
| `允許清單的路徑不重複且永久項目寫明理由`（同檔） | 路徑不重複且永久項目寫明理由 | `path` 無重複；`reason.trim() !== ""`；`removeIn` 屬於型別列出的值或 `null`（執行期也檢查） | 清單格式的機械守門 | unit |
| 指令驗收 C13 | 本 change 已翻譯的檔案不在清單內 | 見 C13 | 「只減不增」測試無法比對 `main`，由 coordinator 讀 diff | unit |

## site-not-found

### Requirement: 英文語系的 404 頁

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| `英文語系的 404 頁顯示英文標題、說明與兩個導回連結`（`app/[locale]/not-found.en.test.tsx`） | 英文語系的 404 元件以英文呈現 | `setTestLocale("en")` 後渲染 `NotFound`：`h1`「Page not found」；`main` 內段落不含中日韓字元；連結「Back to home」「Go to Matchmaker」皆 `data-slot="button"` | 試點翻譯的元件層；真紅（`not-found.tsx` 仍為中文字面量） | unit |
| `英文未知路徑回 404，SSR HTML 帶 lang en、英文 h1 與英文標題`（`tests/e2e/i18n/routing.spec.ts`） | 英文未知路徑的 SSR HTML 完整 | `request.get("/en/no-such-page")`、`("/en/matchmaker/xyz")`：status 404；body 含 `<html lang="en"`、`<title>Page Not Found \| Pickleball Guide</title>`、`>Page not found</h1>`；不含 `__next_error__`；body 的 `<main>` 區段內含 `href="/en/matchmaker"` 與 `href="/en"`（限定 main，navbar 也有同 href）；`page.goto` 同路徑後 `main` 的 `innerText` 不含中日韓字元 | S0 的 SSR 外殼退化；真紅（4.2 時 `/en/*` 不存在；4.3 後到 6.2 前 h1 仍為中文） | e2e |
| `英文 404 頁的導回連結帶 /en 前綴`（同檔） | 英文 404 頁的導回連結保留語系 | `/en/no-such-page` 點 `main` 的「Back to home」→ `toHaveURL(/\/en$/)`、`lang="en"` | 404 頁的 `Link` 替換；真紅 | e2e |

### Requirement: 全站未匹配路由顯示中文 404 頁

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| `404 頁匯出中文 metadata 標題`（`app/[locale]/not-found.test.tsx`，既有、內容不改） | 404 頁匯出中文 metadata 標題 | 不變 | regression guard（路徑搬移） | unit |
| `404 頁顯示中文標題、說明與回首頁、前往對戰分配兩個連結`（同檔，既有） | 404 頁顯示中文標題、說明與兩個導回連結 | 不變；改用 `useTranslations` 後在全域替身下仍綠 | regression guard；中文逐字不變的證據 | unit |
| `造訪不存在的路徑回應 404 並顯示中文說明與導回連結`（`tests/e2e/specs/site-not-found.spec.ts`，既有） | 造訪不存在的路徑回應 404 並顯示中文 404 頁 | 不變（`<title>` 由 `global-not-found` 的 `generateMetadata` 提供） | regression guard；S0 在此 spec 第 9 行踩到標題被 layout 蓋掉 | e2e |
| `中文未知路徑回 404，SSR HTML 帶 lang zh-Hant、中文 h1 與中文標題`（`tests/e2e/i18n/routing.spec.ts`） | 中文未知路徑的 SSR HTML 完整 | `request.get("/no-such-page")`、`("/matchmaker/xyz")`：404；含 `<html lang="zh-Hant"`、`<title>找不到頁面 \| 匹克球指南</title>`、`>找不到這個頁面</h1>`；不含 `__next_error__` | S0 的 SSR 外殼退化；regression guard（`main` 即成立，4.2 寫下時為綠），守 4.3 搬移後不得退化 | e2e |
| `不經語系路由的非法語系網址回 404，SSR HTML 為完整中文 404 頁`（`tests/e2e/i18n/routing.spec.ts`） | 不經語系路由的非法語系網址回應完整 404 | `request.get("/foo.txt")`：404；含 `<html lang="zh-Hant"`、`<title>找不到頁面 \| 匹克球指南</title>`、`>找不到這個頁面</h1>`；不含 `__next_error__` | E2E 驗收（合併前 gate）；實作期間不跑 E2E，未觀察紅燈；leader 以 curl 在 dev 與 build+start 實測修正前為 `__next_error__` | e2e |
| `404 頁點擊回首頁後導回首頁`（既有） | 從 404 頁點擊回首頁 | 不變 | regression guard | e2e |
| `直接開啟或站內導覽進入 404 頁時正常渲染且不出現 Slot 錯誤`（`tests/e2e/i18n/routing.spec.ts`，verify 第 2 輪 S3 追加，合併前 gate 失敗後改寫） | 直接開啟或站內導覽進入 404 頁 | 收集 `pageerror` 與 console error；`/nope`、`/en/nope` 各直接開啟三次，另分別自 `/`、`/en` 等 `window.history.state.__NA` 為 `true`（app router 已 commit）後以 `page.evaluate` 呼叫 `window.next.router.push` 導覽一次 → 每次網址 pathname 為該路徑、`main` 內 h1「找不到這個頁面」／「Page not found」可見；最後含 `Slot failed` 的訊息為 `[]` | E2E 驗收（合併前 gate）。Slot 錯誤發生在 404 文件載入後的 hydration，站內導覽在 Next 16.2.9 一律退回整頁載入，故以文件載入次數守門；修正前實測直接開啟 6/12、站內導覽 5/12 出錯（見 design「合併前 gate 失敗處置」），每語系四次、共八次載入，依修正前實測出錯率（約 46%）估算退化漏抓機率約 1%（Stage 2 指出此估算偏樂觀；實測偵測力以 mutation 為準：換回 `091e6aa^` 的 `not-found.tsx` 跑 `--repeat-each=5` 為 5/5 紅，見 design「合併前 gate 失敗處置」） | e2e |
| `初次渲染不重新載入頁面`、`pathname 未改變的重新渲染不重新載入頁面`、`pathname 改變後以整頁重新載入取得新網址的文件`、`不輸出任何 DOM`（`components/layout/ReloadOnPathnameChange.test.tsx`，apply 期追加） | 從 404 頁點擊回首頁（單元層補強） | mock `usePathname` 與 `window.location.reload`：初次渲染與 pathname 不變時不呼叫 `reload`；pathname 改變後呼叫一次；`container` 為空 | 繞過 Next 16.2.9 從 global-not-found soft navigation 停在 404 的迴歸；RED 與 GREEN 同 commit（見 design），無法機械複驗 | unit |
| `app、components、data、lib、hooks 的介面文字不含 emoji 或 emoji 類符號`（`app/emojiFree.test.ts`，既有） | 404 頁文案不含 emoji | 不變（掃描 `app/` 遞迴，涵蓋 `[locale]/` 與 `global-not-found.tsx`） | regression guard | unit |

## api-connectivity

### Requirement: 英文語系的 health 頁

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| `英文 health 頁主內容為英文且不含中日韓字元`（`tests/e2e/i18n/routing.spec.ts`） | 英文 health 頁主內容為英文 | `/en/health`：200、`lang="en"`、`[data-testid=health-status]` 的 `data-status="ok"`、卡片標題「API connection status」、`main` 的 `innerText` 不命中中日韓 pattern，也不含 `health.` 開頭的 key 路徑（ICU 參數名稱不符時的退回顯示） | 試點翻譯（async server page 的 `getTranslations` 路徑）；真紅 | e2e |
| `中文 health 頁的標題與欄位標籤維持原文`（同檔） | 中文 health 頁文字不變 | `/health`：卡片標題「API 連線狀態」；`main` 文字含 `service：`、不含 `health.` 開頭的 key 路徑 | 中文逐字不變；regression guard（`main` 即成立） | e2e |

### Requirement: `/health` 為內部診斷路由

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| `/health 匯出 metadata 且 robots.index 為 false`、`/health metadata 具備可辨識的 title`、`/health 維持 dynamic = force-dynamic（不得於 build 期預渲染）`（`app/[locale]/health/page.test.ts`，既有、內容不改） | 匯出 noindex metadata；不於 build 期預渲染 | 不變（`title` 改由 `zh-TW.json` 取值，仍為非空字串） | regression guard（路徑搬移） | unit |
| `tests/e2e/specs/api-health.spec.ts`（既有） | 端到端通路可用 | 不變 | regression guard | e2e |

## dev-workflow

### Requirement: 站內導覽 API 一律經 @/i18n/navigation

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 指令驗收 C12 | 直接匯入 next/link 會被 lint 擋下；產品原始碼沒有直接匯入 | 見 C12；RED 時（規則加入前）probe 回報 0 error | lint 規則是設定層，以指令驗收真紅轉綠 | unit |
| 指令驗收 C2 | 產品原始碼沒有直接匯入 | 全套 lint 0 error | 同上 | unit |

### Requirement: 單元測試的翻譯替身

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| `未指定語系時 useTranslations 以 zh-TW 文案渲染`（`tests/i18n-mock.test.tsx`） | 未指定語系時以 zh-TW 文案渲染 | 測試元件顯示 `zh-TW.json` 的 `notFound.title`；`useLocale()` 為 `zh-TW` | 既有測試零修改的前提；真紅（`tests/i18n-mock.ts` 不存在、setup 未 mock） | unit |
| `setTestLocale 切換為 en 後以英文文案渲染`（同檔） | setTestLocale 切換語系並於測試後還原 | 顯示 `en.json` 的 `notFound.title`；`useLocale()` 為 `en` | 英文單元測試的入口 | unit |
| `下一個測試自動還原為 zh-TW`（同檔，緊接上一條） | setTestLocale 切換語系並於測試後還原 | 未呼叫 `setTestLocale` → 回到中文 | 測試間語系洩漏會讓中文斷言隨機失敗 | unit |

### Requirement: 導覽 API 的測試替身

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| `替身下的 getPathname 依語系計算網址`（`tests/i18n-mock.test.tsx`） | 替身下的 getPathname 依語系計算網址 | `getPathname({ href: "/login", locale: "en" }) === "/en/login"`、`getPathname({ href: "/", locale: "zh-TW" }) === "/"` | `LoginForm.locale.test.tsx` 依賴它；真紅 | unit |
| 指令驗收 C3、C9 | 既有元件測試零修改 | 見 C3、C9 | 整批完成判準 1 | unit |

### Requirement: 英文 E2E 以 i18n project 執行

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 指令驗收 C6 | 英文 spec 只在 i18n project 執行 | 見 C6 | 隔離規則的機械檢查 | e2e |
| 指令驗收 C7 | 既有 project 設定不變 | 見 C7 | 設定層檢查 | e2e |

## emoji-free-ui

### Requirement: 翻譯檔文案不含 emoji

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| `messages 的中英文案不含 emoji 或 emoji 類符號`（`app/emojiFree.test.ts`，新增 it） | 翻譯檔的字串值不含 emoji | 走訪 `messages/*.json` 每個字串值以同檔 `hasEmoji` 判定，命中 `[]`；掃描檔數 > 0 | 介面文字搬進 JSON 後原守門會失去涵蓋；regression guard（加入即綠） | unit |

## auth

### Requirement: 前端 Google 登入的請求契約

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| `startGoogleSignIn 以指定的 callbackURL 與 errorCallbackURL 送出`（`lib/auth/session-client.redirects.test.ts`） | startGoogleSignIn 以指定的導回網址送出 | 假 `fetch` 回 200＋https `url`；以 `(navigate, { callbackURL: "/en", errorCallbackURL: "/en/login" })` 呼叫 → body 解析後 `toEqual({ provider: "google", callbackURL: "/en", errorCallbackURL: "/en/login" })`、`navigate` 呼叫一次、回傳 `{ ok: true }` | 英文使用者登入後被丟回中文首頁；真紅（現行忽略第二參數，body 仍是 `/`） | unit |
| `中文語系下 Google 登入的導回網址為 / 與 /login`（`components/auth/LoginForm.locale.test.tsx`） | 登入頁依目前語系帶入導回網址 | mock `useSession`（google 為真）與 `startGoogleSignIn`；點 Google 按鈕 → `startGoogleSignIn` 的第二個參數 `toEqual({ callbackURL: "/", errorCallbackURL: "/login" })` | 真紅（現行呼叫不帶參數） | unit |
| `英文語系下 Google 登入的導回網址帶 /en 前綴`（同檔） | 登入頁依目前語系帶入導回網址 | `setTestLocale("en")` → 第二個參數 `toEqual({ callbackURL: "/en", errorCallbackURL: "/en/login" })` | 真紅 | unit |
| 既有 `session-client.test.ts` 的兩條 `startGoogleSignIn` it、既有 `LoginForm.test.tsx` 全部 | startGoogleSignIn 送出 social sign-in 並導向回傳的網址；失敗時不導向且不拋錯 | 不變 | regression guard（預設值仍為 `/`、`/login`） | unit |

### Requirement: 本機測試帳號登入頁

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 該 Requirement 全部既有 Scenario 的驗收 it（含 `app/[locale]/login/page.test.ts`、`components/auth/LoginForm.test.tsx`、`tests/e2e/**` 的既有 test） | 全部既有 Scenario（內容未改，只更新路徑） | 不變 | regression guard（路徑搬移；`router.replace("/")` 改走 next-intl 後在替身下仍轉接到既有 mock） | unit |

## pickleball-guide-page

### Requirement: 字型保留三套並由 nextjs-pickball/app/fonts.ts 以 next/font/google 載入

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 指令驗收 C15（檔案閱讀） | nextjs-pickball/app/fonts.ts 使用 next/font/google 載入三家族 | `fonts.ts` 匯入三家族並各自指定 `variable`；`site-document.tsx` 的 `<html className>` 含三者 | 設定層（入口檔為 TDD 例外） | unit |
| `英文首頁回應 200 且 html lang 為 en，中文首頁維持 zh-Hant`、`英文首頁的標題與描述為英文，中文首頁維持原文`（同 i18n 列） | HTML lang 與 metadata title 已設定 | 見 i18n 對應列 | 與 i18n 共用 | e2e |

### Requirement: 拆檔結構符合 components / data / hooks 三層；HomePage 移除 starter 樣板內容；價位以 1~10 星級呈現，不揭露實際金額

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 三條 Requirement 全部既有 Scenario 的驗收 it（含 `data/guide/priceStars.test.ts` 掃描 `app/` 遞迴） | 全部既有 Scenario（只更新路徑） | 不變 | regression guard（路徑搬移） | unit |

## tour-experience

### Requirement: 首頁 CTA 串接並觸發方向性過場

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| `Link 在英文語系帶 /en 前綴並原樣轉傳 transitionTypes`、`useRouter().push 在英文語系帶 /en 前綴並原樣轉傳 transitionTypes`（同 i18n 列） | 英文語系下的入口同樣帶方向性過場 | 見 i18n 對應列 | 轉傳契約 | unit |
| 指令驗收 C16（View Transition 手動驗收） | 英文語系下的入口同樣帶方向性過場；既有三個 Scenario | 見 C16 | 動畫只能人眼確認（S0 探針在 `main` 同樣量到 0） | e2e |
| 既有 tour E2E（`tests/e2e/specs/` 內 CTA、ClosingStage、Skip 相關 test） | 首頁 CTA 點擊後導向 `/tour`；ClosingStage 返回按鈕導回 `/`；Skip 按鈕導向 `/#court` | 不變 | regression guard | e2e |

### Requirement: `/tour` 之 metadata

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 既有 Scenario 的驗收（E2E 與檔案列舉） | `/tour` head 中 title 與 description 設定正確；目前不提供 sitemap | 不變 | regression guard | e2e |

## user-data-sync、match-history、match-stage、player-stats、quiz、scoreboard、visual-export、data-transfer（只更新路徑的 MODIFIED）

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 各 Requirement 全部既有 Scenario 的驗收 it（含搬移後的 `app/[locale]/matchmaker/page.test.tsx`、`app/[locale]/matchmaker/stats/page.test.tsx`，以及 `tests/e2e/**` 既有 spec） | 全部既有 Scenario（Requirement 內文只改路徑；`user-data-sync` 另改 `LocalFallbackBanner` 掛載檔） | 不變 | regression guard（路徑搬移；整批完成判準 1） | unit |
| 同上的既有 E2E（五個瀏覽器 project、`user-data`） | 同上 | 不變 | 同上 | e2e |

---

## 指令驗收

| 編號 | 指令與期望 |
|------|-----------|
| C1 | 三段 typecheck：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit`、`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball --filter ./hono-pickball typecheck`、`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball --filter ./packages/pickball-core typecheck` 皆 exit 0 |
| C2 | `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball lint`（雙鎖）0 errors、warning 數不多於基線（3） |
| C3 | `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball test`（雙鎖）三組皆綠；前端檔數＝基線＋13（`i18n/` 7、`messages/` 1、`tests/i18n-mock.test.tsx` 1、`not-found.en` 1、`session-client.redirects` 1、`LoginForm.locale` 1、`components/layout/ReloadOnPathnameChange.test.tsx` 1〔apply 期追加，見 design「404 頁 soft navigation 迴歸」〕）、測試數＝基線＋36（html-lang 1、locale-path 2、seo 2、pick-messages 2、icu-arguments 3、messages 6、navigation 2、i18n-mock 4、hardcodedHan 5、not-found.en 1、session-client.redirects 1、LoginForm.locale 2、emojiFree 新增 1、ReloadOnPathnameChange 4）；後端與核心＝基線 |
| C4 | `rm -rf /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/.next` 後 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball build`（雙鎖）exit 0；前端路由表：`/[locale]`、`/[locale]/{login,matchmaker,matchmaker/data,matchmaker/history,matchmaker/players,matchmaker/stats,quiz,tour}` 為 ●，預產路徑含 `/zh-TW…` 與 `/en…`；ƒ 只有 `/[locale]/health`、`/[locale]/scoreboard`、`/_not-found`（若路由表以其他名稱列出 global-not-found 的項目，視為同一項並記錄實際名稱）、`/api/[[...route]]`、`Proxy (Middleware)`；建置後 `git status --porcelain` 為空 |
| C5 | 全瀏覽器 gate（coordinator，八個 project，`NO_COLOR=1`，先清 `.next`）：chromium、firefox、webkit、mobile-chrome、mobile-safari 各 173、user-data 49 皆 0 failed；recording 9 passed；i18n 17 passed（原 15 條；verify 第 1 輪 S1 新增 `/foo.txt` 非法語系 404、第 2 輪 S3 新增 404 Slot 錯誤守門（合併前 gate 後改寫為直接開啟或站內導覽）各一條） |
| C6 | `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec playwright test --list`：`[i18n]` 恰 17 條（原 15 條，verify 第 1 輪 S1、第 2 輪 S3 各新增一條）且都來自 `tests/e2e/i18n/`；`[recording]` 9 條；其餘六個 project 數量＝基線 |
| C7 | `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main...HEAD -- nextjs-pickball/playwright.config.ts` 只新增 `i18n` project（`name`、`testDir`、Desktop Chrome），不含 `storageState`，既有七個 project 與 `webServer` 逐字未變 |
| C8 | 相依：`git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main...HEAD -- '*package.json' pnpm-lock.yaml`：`package.json` 只有 `nextjs-pickball/package.json` 的 `dependencies` 新增 `"next-intl": "^4.16.3"`；lockfile 的新增套件皆為 next-intl 或其遞移相依；`next`、`@opennextjs/cloudflare`、`wrangler`、`react` 的解析版本不變 |
| C9 | `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main...HEAD --stat` ⊆ proposal Impact（三點 diff 以分岐點為基準，不把 `main` 之後的 runbook 改動算進本 change；verify 第 2 輪 S2）；`hono-pickball/**`、`packages/pickball-core/**`、`openspec/specs/**`、`openspec/schemas/**`、`docs/**` 無改動；`git diff main...HEAD -M --stat -- '*.test.ts' '*.test.tsx' 'nextjs-pickball/tests/**'` 只出現 design「既有測試檔變動清單」的 7 項：5 個 rename 為 `100%` 相似度（0 行變動）、`app/emojiFree.test.ts` 只有新增行、`tests/setup.ts`；其餘皆為新檔 |
| C10 | `DO_NOT_TRACK=1 openspec validate i18n-routing-foundation --strict` exit 0 |
| C11 | `preview`（workerd；先清 `.next`、雙鎖、後端另起 :8787）以 curl 驗證：`/`、`/matchmaker`、`/quiz`、`/scoreboard?match=m1` → 200、`lang="zh-Hant"`；`/en`、`/en/matchmaker`、`/en/scoreboard`、`/en/tour`、`/en/health` → 200、`lang="en"`；`/zh-TW`、`/zh-TW/matchmaker` → 307 至 `/`、`/matchmaker`；`/no-such-page`、`/en/no-such-page`、`/en/matchmaker/xyz` → 404，HTML 含對應語系的 `lang`、`<title>`、`<h1>`，不含 `__next_error__`；`/api/health` → 200 由 Hono 回應；`/icon.svg` → 200；`/` 帶 `Accept-Language: en-US` → 200 中文不轉址；所有回應無 `Set-Cookie`；`/en` 的 HTML 含 `noindex` |
| C12 | ESLint probe：`printf 'import Link from "next/link";\nexport const x = Link;\n' \| pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec eslint --stdin --stdin-filename components/Probe.tsx` → 1 個 `no-restricted-imports` error 且訊息含 `@/i18n/navigation`（規則加入前為 0 error，作為 RED）；`import { notFound } from "next/navigation"` → 0 error；`grep -rnE "from \"next/link\"\|import \{[^}]*\b(useRouter\|usePathname\|redirect)\b[^}]*\} from \"next/navigation\"" nextjs-pickball/{app,components,hooks,lib} --include=*.ts --include=*.tsx \| grep -v "\.test\."` 無命中 |
| C13 | 允許清單閱讀：`nextjs-pickball/i18n/hardcoded-han-allowlist.ts` 的項目與 design「`hardcodedHan` 守門與允許清單」初始清單一致（差異已記入 design Open Questions）；沒有任何項目涵蓋 `app/[locale]/layout.tsx`、`app/[locale]/not-found.tsx`、`app/[locale]/health/page.tsx`、`app/global-not-found.tsx`、`app/site-document.tsx`、`app/fonts.ts`、`i18n/**`、`middleware.ts` |
| C14 | HTML 大小：C4 之後以 `gzip -9 -c <檔> \| wc -c` 量 `.next/server/app/` 下 `/` 與 `/matchmaker` 兩個語系的預產 HTML（`find .next/server/app -name '*.html'` 找出實際檔名），與 §1.1 在 `main` 以同一方法量的基線比較並記錄；中文 `/` 與 `/matchmaker` 的增量各 MUST 小於 S0 全量序列化時的 +812 B、+775 B |
| C15 | 檔案閱讀：`app/fonts.ts` 匯入 `Noto_Sans_TC`、`Bebas_Neue`、`Outfit` 並各自指定 `variable`；`app/site-document.tsx` 的 `<html>` 以 `htmlLangOf(locale)` 設 `lang`、`className` 含三個 `variable`；`app/[locale]/layout.tsx` 與 `app/global-not-found.tsx` 都經由 `SiteDocument` 輸出文件 |
| C16 | View Transition 手動驗收（coordinator 或使用者，桌面 Chrome，DevTools Animations 10%）：design「View Transition 改手動驗收」的六個操作，在參考站（正式站或 `main` 的 `pnpm dev`）與本分支 `pnpm dev`（先清 `.next`）各做一次，逐項記錄是否出現 `::view-transition` 動畫與方向；本分支結果與參考站對應的中文操作一致 |

---

## Checklist

- [x] Every requirement has at least one matching test
- [x] Every Scenario (####) has at least one matching test（build 路由表、lint、`--list`、config diff、字型檔閱讀、View Transition 由 C4、C12、C6、C7、C15、C16 覆蓋）
- [x] Every row has a Tier value (unit | integration | e2e)
- [x] Test names use imperative form（本專案慣例：與 spec 驗收錨點逐字一致的中文 it／test 名稱）
