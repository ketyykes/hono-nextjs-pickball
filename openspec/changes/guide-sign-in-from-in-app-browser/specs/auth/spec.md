## ADDED Requirements

### Requirement: 在 App 內建瀏覽器開啟登入頁的提示

`nextjs-pickball/lib/in-app-browser.ts` 的 `detectInAppBrowser(userAgent)` SHALL 辨識 LINE（`line`）與其他內嵌瀏覽器（`other`：Facebook、Messenger、Instagram、Android WebView），其餘回傳 `null`。登入頁在提供 Google 登入且辨識為內嵌瀏覽器時，SHALL 在 Google 按鈕上方說明無法或可能無法使用、讓輔助技術讀到按鈕時一併讀出說明，並提供改用瀏覽器的方法，同時告知改用瀏覽器後看不到在此建立的名單與紀錄。LINE SHALL 另外提供連到同語系登入頁、帶 `openExternalBrowser=1` 的連結，並附上連結沒有作用時的手動方法。Google 按鈕 MUST 保留且可用：辨識錯誤時不得擋住登入；由上一頁快取返回登入頁時 MUST 恢復可用。沒有 Google 登入、已登入或一般瀏覽器時 MUST NOT 顯示提示。

#### Scenario: 辨識內嵌瀏覽器

- **WHEN** 分別傳入 LINE（iOS，以及同時帶 WebView 標記的 Android）、Messenger、Facebook（iOS 與 Android）、Instagram、Android WebView 的 User-Agent，以及 iPhone Safari、Android Chrome、桌面 Chrome 與空字串
- **THEN** LINE 兩者皆為 `line`，其他 App 與 WebView 為 `other`，後四者為 `null`
- **驗收**：`nextjs-pickball/lib/in-app-browser.test.ts`，it 名稱「辨識 LINE 與其他內嵌瀏覽器，一般瀏覽器不誤判」

#### Scenario: 在 LINE 內開啟

- **WHEN** 分別以中文與英文、LINE 的 User-Agent 渲染登入表單
- **THEN** 顯示 LINE 的說明、手動方法與資料說明；連結指向該語系的 `/login?openExternalBrowser=1`；說明在 Google 按鈕之前且為按鈕的描述，按鈕仍可按；英文不含中日韓字元
- **驗收**：`nextjs-pickball/components/auth/LoginForm.in-app.test.tsx`，it 名稱「在 LINE 內提示改用瀏覽器，並提供開啟連結」

#### Scenario: 在其他 App 內開啟

- **WHEN** 以 Instagram 的 User-Agent 渲染登入表單
- **THEN** 顯示其他 App 的說明與資料說明，沒有開啟連結；Google 按鈕仍可按
- **驗收**：`nextjs-pickball/components/auth/LoginForm.in-app.test.tsx`，it 名稱「在其他 App 內只顯示說明，不提供開啟連結」

#### Scenario: 從 Google 返回

- **GIVEN** 已按下 Google 按鈕並離開頁面
- **WHEN** 由上一頁快取還原登入頁
- **THEN** Google 按鈕恢復可用
- **驗收**：`nextjs-pickball/components/auth/LoginForm.in-app.test.tsx`，it 名稱「由上一頁快取返回時，Google 按鈕恢復可用」

#### Scenario: 不需要提示

- **WHEN** 分別以一般瀏覽器、LINE 內但沒有 Google 登入、LINE 內但已登入渲染登入表單
- **THEN** 都沒有提示與開啟連結
- **驗收**：`nextjs-pickball/components/auth/LoginForm.in-app.test.tsx`，it 名稱「一般瀏覽器、沒有 Google 登入或已登入時不提示」

#### Scenario: 手機版面

- **GIVEN** 寬 320、LINE 的 User-Agent，`/api/session` 回未登入且提供 Google 登入
- **WHEN** 開啟 `/login` 與 `/en/login`，再點擊開啟連結
- **THEN** 連結高度至少 44px 且沒有水平捲動；點擊後以整頁導覽到達帶 `openExternalBrowser=1` 的同一頁
- **驗收**：`nextjs-pickball/tests/e2e/i18n/login-in-app.spec.ts`，test 名稱「LINE 內的登入頁提示改用瀏覽器且不溢出」（E2E 驗收，合併前 gate）
