## ADDED Requirements

### Requirement: 登入後回到原本的對戰分配頁

由對戰分配區段的五個頁面（`/matchmaker`、`/matchmaker/players`、`/matchmaker/history`、`/matchmaker/data`、`/matchmaker/stats`）進入登入頁時，登入成功後 SHALL 回到該頁。來源頁以登入頁網址的 `from` 參數帶上，值為不含語系前綴的路徑，由 `nextjs-pickball/lib/auth/login-return.ts` 統一產生與解析。

`from` MUST 與上列五個路徑之一完全相同才採用；其他值（含站外網址、`//` 開頭、帶查詢字串或語系前綴）MUST 視為沒有帶，登入後回首頁。由其他頁面進入時網址 MUST NOT 帶 `from`。Google 登入失敗或取消而回到登入頁時，SHALL 保留 `from`，再試一次仍會回到原頁。

#### Scenario: 產生與解析來源頁

- **WHEN** 以五個對戰分配頁與其他路徑產生登入頁網址，並解析各種 `from`
- **THEN** 只有五個對戰分配頁帶 `from` 且能還原；站外網址、`//` 開頭、帶語系前綴、不存在的子頁與沒有帶 `from` 時皆為 `/`
- **驗收**：`nextjs-pickball/lib/auth/login-return.test.ts`，it 名稱「對戰分配頁的登入網址可還原成原頁」、「不在清單內的來源一律回首頁」

#### Scenario: 測試帳號登入後回到原頁

- **GIVEN** 登入頁網址帶 `from=/matchmaker/players`
- **WHEN** 以正確帳密登入
- **THEN** 導向 `/matchmaker/players`
- **驗收**：`nextjs-pickball/components/auth/LoginForm.return.test.tsx`，it 名稱「帳密登入後回到來源頁」

#### Scenario: Google 登入帶上來源頁

- **GIVEN** 登入頁網址帶 `from=/matchmaker/players`
- **WHEN** 分別在中文與英文語系點擊 Google 按鈕
- **THEN** 成功的導回網址為該語系的參賽者頁，失敗的導回網址為該語系的登入頁且保留 `from`
- **驗收**：`nextjs-pickball/components/auth/LoginForm.return.test.tsx`，it 名稱「Google 登入的導回網址依語系帶上來源頁」

#### Scenario: 訪客登入後看到匯入名單的提示

- **GIVEN** 訪客在參賽者頁有本機名單，雲端沒有資料
- **WHEN** 由導覽列的登入入口登入
- **THEN** 回到參賽者頁，並看到匯入本機資料的提示
- **驗收**：`nextjs-pickball/tests/e2e/user-data/login-return.spec.ts`，test 名稱「訪客由參賽者頁登入後回到原頁並看到匯入提示」（E2E 驗收，合併前 gate）

## MODIFIED Requirements

### Requirement: 本機測試帳號登入頁

`/login` SHALL 由 `nextjs-pickball/app/[locale]/login/page.tsx` 提供，匯出依語系的 `generateMetadata`（`title` 取翻譯檔 `login.metaTitle`，中文為「登入 | 匹克球指南」），回傳的 `robots.index` 為 `false`（登入頁兩個語系皆不進搜尋索引），
不列入 `SiteNavbar` 的 `NAV_LINKS`。頁面內容由 `nextjs-pickball/components/auth/LoginForm.tsx` 依 `useSession` 呈現：

- `loading`：不顯示表單（避免閃現）。
- `authEnabled === false`：顯示「此環境未開放登入」，SHALL NOT 顯示任何輸入欄位或 Google 按鈕。
- 已登入：顯示「已登入：<name>」、回首頁的連結與「登出」按鈕，不顯示表單與 Google 按鈕。點擊「登出」後呼叫 `signOut()`，再呼叫 store 的 `refresh()`，停留在 `/login`
  （navbar 的帳號入口於所有寬度皆提供登出，見 `site-navbar`「navbar 帳號入口於各寬度可見且預留固定寬度」；本頁的「登出」按鈕保留為第二個入口）。
- 啟用且未登入：可用的登入方式取自快照的 `signInMethods`；快照不含 `signInMethods` 時（G1 之前的後端）視為 `{ google: false, emailPassword: true }`。
  - `signInMethods.google` 為 `true` 時顯示 `type="button"`、名稱為「使用 Google 登入」的按鈕，位於測試帳號表單之前；為 `false` 時 SHALL NOT 顯示。
    點擊後按鈕 MUST 為 disabled 並呼叫 `startGoogleSignIn`，導回網址帶目前語系（見「前端 Google 登入的請求契約」）：結果為 `{ ok: true }` 時按鈕維持 disabled（頁面即將導向 Google）；
    結果為 `{ ok: false }` 時以 `role="alert"` 顯示「Google 登入失敗，請稍後再試」並恢復按鈕。
  - `signInMethods.emailPassword` 為 `true` 時顯示「電子郵件」「密碼」兩個欄位與「登入」按鈕；為 `false` 時 SHALL NOT 顯示任何輸入欄位。送出期間按鈕 MUST 為 disabled。
    - 成功 → 呼叫 store 的 `refresh()` 後以 `@/i18n/navigation` 之 `useRouter()` 的 `router.replace()` 導向目前語系的登入後頁面：由對戰分配區段的頁面進入時為該頁，其餘為首頁（中文 `/`、英文 `/en`），見「登入後回到原本的對戰分配頁」；
    - `invalid-credentials` → 顯示「帳號或密碼錯誤」，保留 email、清空密碼；
    - `unavailable` → 顯示「此環境未開放登入」；
    - `failed` → 顯示「登入失敗，請稍後再試」。
  - 兩者皆為 `false` 時顯示「此環境未開放登入」。

錯誤訊息 MUST 以 `role="alert"` 呈現。UI 文案 SHALL NOT 含 emoji。
上列中文文案 MUST 取自翻譯檔（`login` namespace；「登入」「登出」「已登入：<name>」與 navbar 帳號入口共用 `account` namespace），原始碼 SHALL NOT 寫死，中文值與變更前逐字相同；`app/[locale]/login/page.tsx` 以巢狀 `NextIntlClientProvider` 傳 `CLIENT_NAMESPACES.login`。英文版見「英文語系的登入頁」。

#### Scenario: 登入頁不進搜尋索引

- **WHEN** 以 `params` 為 `{ locale: "zh-TW" }` 呼叫 `nextjs-pickball/app/[locale]/login/page.tsx` 匯出的 `generateMetadata`
- **THEN** 回傳值的 `robots` 含 `index: false`，`title` 為非空字串
- **驗收**：`nextjs-pickball/app/[locale]/login/page.test.ts`，it 名稱「/login 匯出 metadata 且 robots.index 為 false」

#### Scenario: 載入中不顯示表單也不顯示未開放訊息

- **GIVEN** `useSession` 回傳 `{ status: "loading" }`
- **WHEN** 渲染 `LoginForm`
- **THEN** 不存在密碼欄位，也不存在「此環境未開放登入」文字
- **驗收**：`nextjs-pickball/components/auth/LoginForm.test.tsx`，it 名稱「載入中不顯示表單也不顯示未開放訊息」

#### Scenario: 未啟用時不顯示表單

- **GIVEN** `useSession` 回傳 `{ status: "ready", authEnabled: false, user: null }`
- **WHEN** 渲染 `LoginForm`
- **THEN** 可見文字「此環境未開放登入」，不存在任何 textbox 或密碼欄位
- **驗收**：`nextjs-pickball/components/auth/LoginForm.test.tsx`，it 名稱「未啟用時顯示此環境未開放登入且不顯示表單」

#### Scenario: 已登入時不顯示表單

- **GIVEN** `useSession` 回傳已登入、`name` 為「測試員」
- **WHEN** 渲染 `LoginForm`
- **THEN** 可見文字「已登入：測試員」與指向 `/` 的連結，不存在密碼欄位
- **驗收**：`nextjs-pickball/components/auth/LoginForm.test.tsx`，it 名稱「已登入時顯示已登入訊息且不顯示表單」

#### Scenario: 已登入時可於登入頁登出

- **GIVEN** `useSession` 回傳已登入，`signOut` 回傳 `true`
- **WHEN** 渲染 `LoginForm` 並點擊「登出」按鈕
- **THEN** `signOut` 被呼叫一次，之後 store 的 `refresh` 被呼叫一次；`router.replace` 未被呼叫
- **驗收**：`nextjs-pickball/components/auth/LoginForm.test.tsx`，it 名稱「已登入時於登入頁點擊登出後呼叫 signOut 並重新取得 session」

#### Scenario: 登入成功後導向首頁

- **GIVEN** 啟用且未登入，`signInWithEmail` 回 `{ ok: true }`
- **WHEN** 填入電子郵件與密碼並按「登入」
- **THEN** `signInWithEmail` 以填入的值被呼叫一次、store 的 `refresh` 被呼叫、`router.replace` 以 `"/"` 被呼叫
- **驗收**：`nextjs-pickball/components/auth/LoginForm.test.tsx`，it 名稱「送出正確帳密後重新取得 session 並導向首頁」

#### Scenario: 帳密錯誤時顯示錯誤並清空密碼

- **GIVEN** `signInWithEmail` 回 `{ ok: false, reason: "invalid-credentials" }`
- **WHEN** 送出表單
- **THEN** `role="alert"` 的元素文字為「帳號或密碼錯誤」，電子郵件欄位保留原值、密碼欄位為空，`router.replace` 未被呼叫
- **驗收**：`nextjs-pickball/components/auth/LoginForm.test.tsx`，it 名稱「帳密錯誤時顯示帳號或密碼錯誤並清空密碼」

#### Scenario: 其他失敗顯示對應訊息

- **GIVEN** `signInWithEmail` 分別回 `unavailable` 與 `failed`
- **WHEN** 送出表單
- **THEN** 分別顯示「此環境未開放登入」與「登入失敗，請稍後再試」
- **驗收**：`nextjs-pickball/components/auth/LoginForm.test.tsx`，it 名稱「unavailable 與 failed 分別顯示對應訊息」

#### Scenario: 送出期間按鈕為 disabled

- **GIVEN** `signInWithEmail` 回傳一個尚未 resolve 的 promise
- **WHEN** 送出表單
- **THEN** 「登入」按鈕為 disabled；promise resolve 後恢復
- **驗收**：`nextjs-pickball/components/auth/LoginForm.test.tsx`，it 名稱「送出期間登入按鈕為 disabled」

#### Scenario: 以測試帳號經由登入頁登入

- **GIVEN** 前後端 dev server 皆已啟動，`.dev.vars` 齊備，測試帳號已 seed，瀏覽器為訪客，viewport 寬度 >= 640px
- **WHEN** 開啟 `/login`，填入測試帳號並按「登入」
- **THEN** 導向 `/`，navbar 出現名稱為「登出」的按鈕
- **驗收**：`nextjs-pickball/tests/e2e/specs/auth-session.spec.ts`，test 名稱「以測試帳號登入後 navbar 顯示登出」

#### Scenario: 錯誤密碼在登入頁顯示錯誤

- **GIVEN** 同上
- **WHEN** 以錯誤密碼登入
- **THEN** 停留在 `/login`，顯示「帳號或密碼錯誤」
- **驗收**：`nextjs-pickball/tests/e2e/specs/auth-session.spec.ts`，test 名稱「帳號或密碼錯誤時登入頁顯示錯誤訊息」

#### Scenario: 重整後仍維持登入

- **GIVEN** 以 `globalSetup` 產生的 `storageState` 開啟頁面（已登入），viewport 寬度 >= 640px
- **WHEN** 開啟 `/` 後重新整理
- **THEN** 重整前後 navbar 皆顯示「登出」按鈕
- **驗收**：`nextjs-pickball/tests/e2e/specs/auth-session.spec.ts`，test 名稱「重整後仍維持登入」

#### Scenario: 登出後回到訪客

- **GIVEN** 以登入頁登入（獨立的新 session，不使用共用 `storageState`），viewport 寬度 >= 640px
- **WHEN** 按 navbar 的「登出」
- **THEN** navbar 改為顯示「登入」連結；重新整理後仍為「登入」
- **驗收**：`nextjs-pickball/tests/e2e/specs/auth-session.spec.ts`，test 名稱「登出後 navbar 回到登入入口」

#### Scenario: 窄螢幕下經由登入頁登入與登出

- **GIVEN** 前後端 dev server 皆已啟動，`.dev.vars` 齊備，瀏覽器為訪客（獨立的新 session），viewport 寬度 390px
- **WHEN** 開啟 `/login` 以測試帳號登入；再開啟 `/login` 按「登出」
- **THEN** 登入後導向 `/` 且 header 內顯示名稱為「登出」的按鈕、不顯示「登入」連結；回到 `/login` 時 `main` 內顯示「已登入：<name>」與「登出」按鈕；按 `main` 內的「登出」後顯示「電子郵件」欄位，重新整理後仍為登入表單
- 斷言 MUST 以 `main` 或 `header` 限定範圍：登入頁已登入時 header 與 `main` 各有一個「登出」按鈕，未限定範圍會同時比對到兩個
- **驗收**：`nextjs-pickball/tests/e2e/specs/auth-session.spec.ts`，test 名稱「窄螢幕下可經由登入頁登入與登出」

#### Scenario: 只啟用 Google 時只顯示 Google 按鈕

- **GIVEN** `useSession` 回傳 `{ status: "ready", authEnabled: true, user: null, signInMethods: { google: true, emailPassword: false } }`
- **WHEN** 渲染 `LoginForm`
- **THEN** 存在名稱為「使用 Google 登入」的按鈕；不存在任何 textbox、密碼欄位與「登入」按鈕；不存在「此環境未開放登入」文字
- **驗收**：`nextjs-pickball/components/auth/LoginForm.test.tsx`，it 名稱「只啟用 Google 時顯示使用 Google 登入按鈕且不顯示測試帳號表單」

#### Scenario: Google 與測試帳號皆啟用時兩者皆顯示

- **GIVEN** `useSession` 回傳啟用且未登入，`signInMethods` 為 `{ google: true, emailPassword: true }`
- **WHEN** 渲染 `LoginForm`
- **THEN** 「使用 Google 登入」按鈕、「電子郵件」「密碼」欄位與「登入」按鈕皆存在，且 Google 按鈕在文件順序上位於「電子郵件」欄位之前
- **驗收**：`nextjs-pickball/components/auth/LoginForm.test.tsx`，it 名稱「Google 與測試帳號皆啟用時兩種登入方式皆顯示且 Google 在前」

#### Scenario: 快照不含 signInMethods 時只顯示測試帳號表單

- **GIVEN** `useSession` 回傳 `{ status: "ready", authEnabled: true, user: null }`（不含 `signInMethods`）
- **WHEN** 渲染 `LoginForm`
- **THEN** 「電子郵件」「密碼」欄位存在，不存在「使用 Google 登入」按鈕
- **驗收**：`nextjs-pickball/components/auth/LoginForm.test.tsx`，it 名稱「快照不含 signInMethods 時只顯示測試帳號表單」

#### Scenario: 點擊 Google 按鈕後呼叫 startGoogleSignIn 並維持 disabled

- **GIVEN** 只啟用 Google，`startGoogleSignIn` 回傳 `{ ok: true }`
- **WHEN** 點擊「使用 Google 登入」
- **THEN** `startGoogleSignIn` 被呼叫一次；按鈕為 disabled，且結果回傳後仍為 disabled；不存在 `role="alert"`；`router.replace` 未被呼叫
- **驗收**：`nextjs-pickball/components/auth/LoginForm.test.tsx`，it 名稱「點擊使用 Google 登入後呼叫 startGoogleSignIn 且按鈕維持 disabled」

#### Scenario: Google 登入請求失敗時顯示錯誤並恢復按鈕

- **GIVEN** 只啟用 Google，`startGoogleSignIn` 回傳 `{ ok: false }`
- **WHEN** 點擊「使用 Google 登入」
- **THEN** `role="alert"` 的元素文字為「Google 登入失敗，請稍後再試」，按鈕恢復為可點擊
- **驗收**：`nextjs-pickball/components/auth/LoginForm.test.tsx`，it 名稱「Google 登入請求失敗時顯示錯誤訊息並恢復按鈕」

#### Scenario: 登入頁的登入方式與後端回報一致

- **GIVEN** 前後端 dev server 皆已啟動，`.dev.vars` 齊備，瀏覽器為訪客，viewport 寬度 >= 640px
- **WHEN** 以 `page.request` 取得 `/api/session`，再開啟 `/login`
- **THEN** `/api/session` 的 `signInMethods.google` 與 `signInMethods.emailPassword` 皆為布林；「使用 Google 登入」按鈕的數量在 `google` 為 `true` 時為 1、否則為 0；`emailPassword` 為 `true` 時「電子郵件」欄位可見
- 驗收執行（tasks C5）時 `.dev.vars` MUST 未設定 Google 變數，因此實際走的是「不顯示 Google 按鈕、測試帳號表單照常顯示」的分支，結果記入 tasks
- **驗收**：`nextjs-pickball/tests/e2e/specs/auth-session.spec.ts`，test 名稱「登入頁的登入方式與後端回報一致」

### Requirement: 前端 Google 登入的請求契約

`nextjs-pickball/lib/auth/session-client.ts` SHALL 提供 `startGoogleSignIn(navigate?, redirects?)`，`navigate` 預設為 `(url) => window.location.assign(url)`（參數只為讓單元測試替換導向）；`redirects` 為 `{ callbackURL: string; errorCallbackURL: string }`，預設為 `{ callbackURL: "/", errorCallbackURL: "/login" }`。本模組為非 React 模組，SHALL NOT 讀取語系；語系由呼叫端決定：

- 以 `POST /api/auth/sign-in/social`、`Content-Type: application/json`、body `{ provider: "google", callbackURL, errorCallbackURL }`（取自 `redirects`，未傳時為 `"/"`、`"/login"`）送出（same-origin，瀏覽器自動帶 `Origin`）；
- 回應為 200 且 JSON 的 `url` 為可解析、協定為 `https:` 的網址時，以該網址呼叫 `navigate` 一次並回傳 `{ ok: true }`；
- 其他情況（非 200、JSON 解析失敗、缺 `url`、`url` 不是 `https:`、`fetch` 拋出例外）MUST 回傳 `{ ok: false }` 且 SHALL NOT 呼叫 `navigate`、SHALL NOT throw。

`nextjs-pickball/components/auth/LoginForm.tsx` 呼叫時 MUST 以 `useLocale()` 取得目前語系，並以 `@/i18n/navigation` 的 `getPathname` 算出登入後頁面與登入頁在該語系的網址作為 `redirects`（不是由對戰分配區段進入時，中文為 `/`、`/login`，英文為 `/en`、`/en/login`；由對戰分配區段進入時見「登入後回到原本的對戰分配頁」），SHALL NOT 自行拼接語系前綴。

Google 授權完成後由 better-auth 的 callback 設定 session cookie 並導向 `callbackURL`；授權失敗或使用者取消時導向 `errorCallbackURL`，不顯示失敗原因。後端不需變更：兩者皆為同源相對路徑。
頁面導回後 session store 於該次載入第一次被訂閱時重新取得 session，不需另行 `refresh()`。

#### Scenario: startGoogleSignIn 送出 social sign-in 並導向回傳的網址

- **GIVEN** `fetch` 回 200 與 `{ "url": "https://accounts.google.com/o/oauth2/v2/auth?client_id=x", "redirect": true }`
- **WHEN** 以假的 `navigate` 呼叫 `startGoogleSignIn(navigate)`
- **THEN** `fetch` 被呼叫一次，URL 為 `/api/auth/sign-in/social`、method 為 `POST`、`Content-Type` 為 `application/json`、body 解析後等於 `{ provider: "google", callbackURL: "/", errorCallbackURL: "/login" }`；`navigate` 以回傳的 `url` 被呼叫一次；回傳 `{ ok: true }`
- **驗收**：`nextjs-pickball/lib/auth/session-client.test.ts`，it 名稱「startGoogleSignIn 以 JSON POST 至 /api/auth/sign-in/social 並導向回傳的網址」

#### Scenario: startGoogleSignIn 失敗時不導向且不拋錯

- **WHEN** 後端分別回 500、回 200 但 body 不是 JSON、回 200 但缺 `url`、回 200 但 `url` 為 `"javascript:alert(1)"`、回 200 但 `url` 為 `"http://accounts.google.com/"`，以及 `fetch` 拋出例外
- **THEN** 六種情況皆回傳 `{ ok: false }`，`navigate` 未被呼叫，且不 throw
- **驗收**：`nextjs-pickball/lib/auth/session-client.test.ts`，it 名稱「startGoogleSignIn 於非 200、缺少網址、非 https 或網路錯誤時回傳失敗且不導向」

#### Scenario: startGoogleSignIn 以指定的導回網址送出

- **GIVEN** `fetch` 回 200 與 `{ "url": "https://accounts.google.com/o/oauth2/v2/auth?client_id=x", "redirect": true }`
- **WHEN** 以假的 `navigate` 與 `{ callbackURL: "/en", errorCallbackURL: "/en/login" }` 呼叫 `startGoogleSignIn`
- **THEN** body 解析後等於 `{ provider: "google", callbackURL: "/en", errorCallbackURL: "/en/login" }`；`navigate` 以回傳的 `url` 被呼叫一次；回傳 `{ ok: true }`
- **驗收**：`nextjs-pickball/lib/auth/session-client.redirects.test.ts`，it 名稱「startGoogleSignIn 以指定的 callbackURL 與 errorCallbackURL 送出」

#### Scenario: 登入頁依目前語系帶入導回網址

- **GIVEN** 快照為啟用、未登入、`signInMethods.google` 為 `true`
- **WHEN** 分別在中文與英文語系渲染 `LoginForm` 並點擊 Google 按鈕
- **THEN** 中文語系呼叫 `startGoogleSignIn` 時第二個參數為 `{ callbackURL: "/", errorCallbackURL: "/login" }`；英文語系為 `{ callbackURL: "/en", errorCallbackURL: "/en/login" }`
- **驗收**：`nextjs-pickball/components/auth/LoginForm.locale.test.tsx`，it 名稱「中文語系下 Google 登入的導回網址為 / 與 /login」與「英文語系下 Google 登入的導回網址帶 /en 前綴」

### Requirement: 上次登入提示的儲存與清除

`nextjs-pickball/lib/auth/session-hint.ts` SHALL 匯出 `SIGNED_IN_HINT_STORAGE_KEY`（值為 `auth:signed-in-hint:v1`，沿用專案 `<領域>:<名稱>:v<版本>` 的 localStorage 命名慣例）、
`readSignedInHint(): boolean`、`writeSignedInHint(): void`、`clearSignedInHint(): void`，是上次登入提示在 localStorage 的**唯一讀寫點**（瀏覽器 I/O 放 `lib/` 的既有慣例）。

- 提示 MUST 只存固定字串 `"1"`；SHALL NOT 存 user id、email、name 或任何其他使用者資訊。讀取時只有值**恰為** `"1"` 才為 true，其他值（含舊格式或被竄改）一律為 false。
- 三個函式 SHALL NOT throw：localStorage 不存在（SSR）、不可用或 `getItem`／`setItem`／`removeItem` 拋例外時，讀取回 false、寫入與清除靜默略過。
- 寫入與清除時機：
  - session store 每次**採用**一份**非 `null`** 的 `fetchSession()` 結果時（即 200 且形狀正確）：`authEnabled === true` 且 `user !== null` → `writeSignedInHint()`；其餘（未登入、auth 停用）→ `clearSignedInHint()`。
    被丟棄的過時回應（已有更新的請求，或使用者已選擇本機備援）SHALL NOT 寫入或清除提示。
  - 採用到 `null`（請求失敗）、帶提示等待逾時、呼叫 `chooseLocalFallback()` 三種情況 SHALL NOT 寫入或清除提示：登入狀態只是這次無法確認，下一次重新整理仍應先等待 session，而不是直接顯示本機資料
    （逐一由「全頁共用的 session store 與 useSession」的無法確認、逾時與本機備援 Scenario 斷言提示仍在）。
  - `startGoogleSignIn()` 取得合法的授權網址後、導向 Google 之前 MUST `writeSignedInHint()`；失敗時 SHALL NOT 寫入。登入後是整頁載入，沒有提示時會在 session 回應前先顯示訪客時期的本機資料。取消或失敗而回到本站時，由 session store 確認未登入後清除。
  - `signOut()`（`lib/auth/session-client.ts`）在登出請求回 2xx 時 MUST 立即 `clearSignedInHint()`，不等之後的 `refresh()`——使用者在 refresh 完成前重新整理也不會進入等待中；登出失敗時 SHALL NOT 清除（使用者仍為登入狀態）。
- 提示的生命週期跟隨 session，不屬於使用者資料：`data-transfer`「清除本機資料與其確認流程」SHALL NOT 清除它，JSON 備份與本機資料匯入雲端皆不讀取它。

已知取捨：登出以外的方式結束 session（cookie 過期、在其他裝置撤銷），或導向 Google 後中途放棄時，提示會殘留，該瀏覽器下一次重新整理會先短暫顯示等待中，session 回應後回到本機畫面並清除提示。
請求失敗不清除提示：後端或網路長時間異常時，帶提示的瀏覽器每次重新整理都會先等待、再顯示無法確認畫面（可選擇先用這台裝置的資料），直到 session 能夠確認為止。

#### Scenario: 提示只以固定值寫入並可清除

- **GIVEN** localStorage 為空
- **WHEN** 依序呼叫 `readSignedInHint()`、`writeSignedInHint()`、`readSignedInHint()`、`clearSignedInHint()`、`readSignedInHint()`
- **THEN** 依序為 false、（寫入後 `localStorage.getItem("auth:signed-in-hint:v1")` 恰為 `"1"`，且 localStorage 只多出這一個 key）、true、（key 已移除）、false；`SIGNED_IN_HINT_STORAGE_KEY` 為 `auth:signed-in-hint:v1`
- **驗收**：`nextjs-pickball/lib/auth/session-hint.test.ts`，it 名稱「寫入後讀取為 true 且只存固定值，清除後讀取為 false」

#### Scenario: 非固定值或 localStorage 不可用時不拋錯

- **WHEN** 該 key 的值分別為 `"true"`、`"0"`、`"u1"` 時讀取；以及 `getItem`、`setItem`、`removeItem` 皆被替換為拋出例外時呼叫三個函式
- **THEN** 讀取皆為 false；三個函式皆不拋錯
- **驗收**：`nextjs-pickball/lib/auth/session-hint.test.ts`，it 名稱「值不是固定值或 localStorage 不可用時讀取為 false 且讀寫清除皆不拋錯」

#### Scenario: session 確認結果決定寫入或清除提示

- **GIVEN** `fetchSession` 依序回傳已登入使用者、`{ authEnabled: true, user: null }`、已登入使用者、`{ authEnabled: false, user: null }`
- **WHEN** 訂閱後等待 ready，之後每次 `refresh()` 完成時檢查提示
- **THEN** 依序為有提示、無提示、有提示、無提示
- **驗收**：`nextjs-pickball/lib/auth/session-store.test.ts`，it 名稱「session 確認為已登入時寫入提示，確認為未登入或 auth 停用時清除提示」

#### Scenario: 過時的 session 回應不改變提示

- **GIVEN** 兩個進行中的請求 A（較舊）與 B（較新）
- **WHEN** B 先回應已登入使用者，A 之後才回應 `{ authEnabled: true, user: null }`
- **THEN** 提示維持存在（A 被丟棄），快照的 `user` 為 B 的使用者
- **驗收**：`nextjs-pickball/lib/auth/session-store.test.ts`，it 名稱「被丟棄的過時 session 回應不改變提示」

#### Scenario: 導向 Google 前寫入提示

- **GIVEN** localStorage 沒有上次登入提示
- **WHEN** `startGoogleSignIn()` 的請求分別回 500 與合法的授權網址
- **THEN** 回 500 時沒有提示；取得授權網址時，`navigate` 被呼叫的當下提示已存在
- **驗收**：`nextjs-pickball/lib/auth/session-client.redirects.test.ts`，it 名稱「startGoogleSignIn 導向前寫入上次登入提示，失敗時不寫入」

#### Scenario: 登出成功時立即清除提示

- **GIVEN** localStorage 有上次登入提示
- **WHEN** `signOut()` 的請求分別回 200 與 500
- **THEN** 回 200 時提示被清除；回 500 時提示仍在
- **驗收**：`nextjs-pickball/lib/auth/session-client.test.ts`，it 名稱「signOut 成功時清除上次登入提示，失敗時保留」
