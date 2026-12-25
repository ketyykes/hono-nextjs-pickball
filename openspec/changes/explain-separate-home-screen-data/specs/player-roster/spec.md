## ADDED Requirements

### Requirement: 由主畫面開啟而名單為空時的說明

在 iPhone 與 iPad 上由主畫面以網頁 App 開啟時，資料與瀏覽器分開保存。參賽者頁在確認為訪客、名單為空且屬於這種情況時，SHALL 在空白狀態上方說明資料分開保存、之前在瀏覽器建的名單要匯出備份再匯入，並提供前往資料頁匯入備份的連結；`/api/session` 回報可登入時，SHALL 在其後另提供前往登入頁的連結。連結高度 MUST 至少 44px。

是否由主畫面開啟 SHALL 以 `navigator.standalone` 或 `(display-mode: standalone)` 任一成立判定，MUST NOT 只看後者（本站沒有 manifest，WebKit 的 `display-mode` 會固定為 `browser`）；閒置資料提示 SHALL 使用同一份判定。

以一般瀏覽器開啟、macOS、Android（主畫面與瀏覽器共用資料）、名單不為空、登入狀態尚未確認、雲端模式與本機備援 MUST NOT 顯示。

#### Scenario: 判定資料是否與瀏覽器分開

- **WHEN** 分別以 iPhone、iPad、macOS 的 Safari、Android 的 Chrome 與 Windows 的 Edge，由主畫面與由瀏覽器開啟時判定
- **THEN** 只有 iPhone 與 iPad 由主畫面開啟時為分開保存
- **驗收**：`nextjs-pickball/lib/idle-storage-deletion.test.ts`，it 名稱「iPhone 與 iPad 由主畫面開啟時資料分開保存」

#### Scenario: 名單為空時看到說明

- **GIVEN** iPhone 由主畫面開啟，`navigator.standalone` 為 true、`display-mode` 為 `browser`；訪客的本機名單為空
- **WHEN** 分別以 `zh-TW` 與 `en` 渲染參賽者頁
- **THEN** 顯示該語系的說明，並依序有前往 `/matchmaker/data` 與 `/login?from=/matchmaker/players` 的連結；沒有開放登入時只有前者
- **驗收**：`nextjs-pickball/app/[locale]/matchmaker/players/page.home-screen-notice.test.tsx`，it 名稱「由主畫面開啟且名單為空時說明原名單在瀏覽器裡」

#### Scenario: 沒有 manifest 的主畫面 App 不顯示閒置資料提示

- **WHEN** iPhone 由主畫面開啟（只有 `navigator.standalone` 為 true），名單有一位參賽者
- **THEN** 不顯示「超過 7 天可能被清掉」的提示
- **驗收**：`nextjs-pickball/app/[locale]/matchmaker/players/page.idle-notice.test.tsx`，it 名稱「名單為空、等待資料、已登入、本機備援、主畫面 App 或其他瀏覽器時不顯示」

#### Scenario: 不需要說明的情況

- **WHEN** 名單不為空、以瀏覽器開啟、Android、登入狀態讀取中、資料等待中、處於本機備援或已登入
- **THEN** 不顯示說明
- **驗收**：`nextjs-pickball/app/[locale]/matchmaker/players/page.home-screen-notice.test.tsx`，it 名稱「名單不為空、以瀏覽器開啟、Android、登入狀態未確認、本機備援或已登入時不顯示」

#### Scenario: 窄螢幕的說明

- **WHEN** 以 iPhone 的 User-Agent、320 寬、主畫面模式開啟 `/matchmaker/players` 與 `/en/matchmaker/players`
- **THEN** 說明與兩個連結可見、沒有水平捲動，連結高度至少 44px，點擊匯入連結到達該語系的資料頁
- **驗收**：`nextjs-pickball/tests/e2e/i18n/home-screen-roster-notice.spec.ts`，test 名稱「由主畫面開啟的說明不溢出，匯入連結可到達資料頁」（E2E 驗收，合併前 gate）
