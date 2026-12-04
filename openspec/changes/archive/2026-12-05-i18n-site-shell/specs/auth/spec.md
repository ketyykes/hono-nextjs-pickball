# Specification: auth

## ADDED Requirements

### Requirement: 英文語系的登入頁

`/en/login` SHALL 與 `/login` 使用同一個頁面檔與 `LoginForm`，行為（登入方式的顯示規則、送出、錯誤分類、Google 導回網址）完全相同，只有文案依語系：`<title>`「Sign In | Pickleball Guide」；未開放「Sign-in is not available in this environment」；帳密錯誤「Incorrect email or password」；其他失敗「Sign-in failed. Please try again later.」；Google 失敗「Google sign-in failed. Please try again later.」；按鈕「Sign in with Google」「Sign in」「Sign out」；欄位「Email」「Password」；已登入「Signed in as <name>」與連結「Back to home」（`/en`）。`main` 內可見文字 SHALL NOT 含中日韓字元。

#### Scenario: 英文語系的登入表單

- **GIVEN** 測試語系設為 `en`；`useSession` 回傳啟用且未登入，`signInMethods` 為 `{ google: true, emailPassword: true }`
- **WHEN** 渲染 `LoginForm`
- **THEN** 存在名稱為「Sign in with Google」與「Sign in」的按鈕、label 為「Email」「Password」的欄位；`container.textContent` 不含中日韓字元
- **驗收**：`nextjs-pickball/components/auth/LoginForm.en.test.tsx`，it 名稱「英文語系的登入表單欄位與按鈕為英文」

#### Scenario: 英文語系的錯誤與狀態訊息

- **GIVEN** 測試語系設為 `en`
- **WHEN** 依序以 `signInWithEmail` 回 `invalid-credentials`、`unavailable`、`failed` 送出表單；`startGoogleSignIn` 回 `{ ok: false }` 時點擊 Google 按鈕；`useSession` 回 `authEnabled: false`；`useSession` 回已登入（`name` 為「Tester」）
- **THEN** `role="alert"` 依序為「Incorrect email or password」「Sign-in is not available in this environment」「Sign-in failed. Please try again later.」「Google sign-in failed. Please try again later.」；未啟用時顯示「Sign-in is not available in this environment」；已登入時顯示「Signed in as Tester」、名稱為「Back to home」的連結與「Sign out」按鈕
- **驗收**：`nextjs-pickball/components/auth/LoginForm.en.test.tsx`，it 名稱「英文語系的錯誤訊息為英文」與「英文語系的未開放與已登入狀態為英文」

#### Scenario: 英文登入頁端到端

- **GIVEN** 前後端 dev server 皆已啟動；以 `page.route` 讓 `/api/session` 回啟用且未登入、`signInMethods` 為 `{ google: true, emailPassword: true }`
- **WHEN** 開啟 `/en/login`
- **THEN** `<html lang="en">`、`<title>` 為「Sign In | Pickleball Guide」；`main` 內可見「Sign in with Google」按鈕與「Email」欄位；`main` 的 `innerText` 不含中日韓字元
- **驗收**：`nextjs-pickball/tests/e2e/i18n/login.spec.ts`，test 名稱「英文登入頁的標題、表單與按鈕為英文且不含中日韓字元」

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
    - 成功 → 呼叫 store 的 `refresh()` 後以 `@/i18n/navigation` 之 `useRouter()` 的 `router.replace("/")` 導向目前語系的首頁（中文 `/`、英文 `/en`）；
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
