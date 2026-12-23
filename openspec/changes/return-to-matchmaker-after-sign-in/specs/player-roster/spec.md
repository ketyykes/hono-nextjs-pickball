## MODIFIED Requirements

### Requirement: 訪客名單可能被瀏覽器清掉的提示

參賽者頁在本機模式且名單至少有一位參賽者時，若瀏覽器會刪除一段時間沒有操作的網站資料，SHALL 在名單上方顯示提示，說明資料只存在這個瀏覽器、超過 7 天沒有點按或輸入可能被清掉，並提供前往資料頁匯出備份的連結；`/api/session` 回報可登入時，SHALL 在其後另提供前往登入頁的連結，但在 App 內建的瀏覽器 MUST NOT 提供（改到手機瀏覽器登入後看不到這份名單）。連結高度 MUST 至少 44px；登入連結出現時 MUST NOT 移動備份連結。

會刪除的瀏覽器 SHALL 判定為：iPhone、iPad、iPod 上的任何瀏覽器（含以電腦版網站顯示的 iPad），以及 macOS 的 Safari。由主畫面以網頁 App 開啟時 MUST 視為不會刪除。雲端模式、本機備援、名單為空、資料等待中與其他瀏覽器 MUST NOT 顯示。

#### Scenario: 判定會刪除閒置資料的瀏覽器

- **WHEN** 分別以 iPhone 的 Safari、Chrome 與 LINE、iPad、以電腦版網站顯示的 iPad、macOS 的 Safari、Chrome 與 Firefox、Android 的 Chrome、Windows 的 Edge 判定，並以主畫面網頁 App 再判定一次
- **THEN** 前五者與 macOS 的 Safari 為會刪除，其餘為不會；由主畫面開啟時一律為不會
- **驗收**：`nextjs-pickball/lib/idle-storage-deletion.test.ts`，it 名稱「只有 iPhone、iPad 與 macOS 的 Safari 會刪除閒置資料」、「由主畫面開啟時不會刪除」

#### Scenario: 訪客看到提示

- **GIVEN** iPhone 的 Safari；訪客的本機名單有一位參賽者
- **WHEN** 分別以 `zh-TW` 與 `en` 渲染參賽者頁
- **THEN** 顯示該語系的說明，並依序有前往 `/matchmaker/data` 與 `/login?from=/matchmaker/players` 的連結（登入後回到本頁）；以電腦版網站顯示的 iPad 同樣顯示
- **驗收**：`nextjs-pickball/app/[locale]/matchmaker/players/page.idle-notice.test.tsx`，it 名稱「訪客在 iPhone 上看到資料可能被清掉的提示」、「以電腦版網站顯示的 iPad 也看到提示」

#### Scenario: 只提供匯出備份的情況

- **WHEN** 環境沒有開放登入、登入狀態仍在讀取，或以 LINE 內建的瀏覽器開啟
- **THEN** 顯示說明與匯出備份的連結，沒有前往 `/login` 的連結
- **驗收**：`nextjs-pickball/app/[locale]/matchmaker/players/page.idle-notice.test.tsx`，it 名稱「不能登入或登入後找不到名單的環境只提供匯出備份」

#### Scenario: 不需要提示的情況

- **WHEN** 名單為空、資料等待中、已登入、處於本機備援、由主畫面以網頁 App 開啟，或瀏覽器為 Android 的 Chrome
- **THEN** 不顯示提示
- **驗收**：`nextjs-pickball/app/[locale]/matchmaker/players/page.idle-notice.test.tsx`，it 名稱「名單為空、等待資料、已登入、本機備援、主畫面 App 或其他瀏覽器時不顯示」

#### Scenario: 窄螢幕的提示

- **WHEN** 以 iPhone 的 User-Agent、320 寬開啟有一位參賽者的 `/matchmaker/players` 與 `/en/matchmaker/players`
- **THEN** 提示與兩個連結可見、沒有水平捲動，兩個連結在同一列且高度至少 44px，點擊備份連結到達該語系的資料頁
- **驗收**：`nextjs-pickball/tests/e2e/i18n/idle-storage-notice.spec.ts`，test 名稱「窄螢幕的提示不溢出，備份連結可到達資料頁」（E2E 驗收，合併前 gate）
