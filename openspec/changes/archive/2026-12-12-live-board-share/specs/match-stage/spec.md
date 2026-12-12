# Specification: match-stage

## ADDED Requirements

### Requirement: 對戰頁的分享即時看板入口

對戰頁 SHALL 在匯出區之後掛載 `nextjs-pickball/components/matchmaker/LiveShareSection.tsx`：只在儲存模式為 `remote` 時顯示「分享即時看板」按鈕（列印時隱藏、手機斷點觸控高度 ≥ 44px）；訪客、auth 停用與儲存模式未定時 MUST 不渲染任何元素，訪客 DOM 不變。頁面載入時 SHALL NOT 發出分享相關請求，開啟對話框時才查詢。未分享時先顯示公開範圍說明，按「建立分享連結」才建立；之後顯示連結、複製鈕、QR code、到期與剩餘時間、重新產生與停止分享，停止分享 MUST 再確認。

#### Scenario: 非雲端模式不顯示分享入口

- **WHEN** 分別以訪客（auth 啟用、未登入）、auth 停用、session 載入中帶上次登入提示（儲存模式未定）渲染分享元件
- **THEN** 三者皆不渲染任何元素（`container` 為空），且沒有任何 `fetch`
- **驗收**：`nextjs-pickball/components/matchmaker/LiveShareSection.test.tsx`，it 名稱「訪客、auth 停用與儲存模式未定時不顯示分享即時看板入口」

#### Scenario: 建立分享前顯示公開範圍說明

- **GIVEN** 已登入（儲存模式 `remote`），`fetch` 替身依序回 `{ share: null }` 與建立回應
- **WHEN** 渲染後確認尚未有任何 `fetch`；按「分享即時看板」；按「建立分享連結」
- **THEN** 開啟對話框時才查詢 1 次並顯示 `matchStage.liveShare.privacyTitle` 與 `privacyBody`；建立後顯示以分享碼組成的連結、複製鈕、QR code 圖形、`expiresAt` 文案（含到期時間與剩餘時間）、重新產生與停止分享按鈕
- **驗收**：`nextjs-pickball/components/matchmaker/LiveShareSection.test.tsx`，it 名稱「建立分享前顯示公開範圍說明，確認後才建立並顯示連結、QR code 與到期時間」

#### Scenario: 重新開啟對話框時的連結重顯

- **GIVEN** 已登入使用者 U 已建立分享，sessionStorage 有 U 的暫存
- **WHEN** 關閉對話框後重新開啟，查詢回相同的 `createdAt`；再以查詢回不同 `createdAt` 的情況開啟
- **THEN** 前者重顯同一連結；後者不顯示連結，改顯示 `matchStage.liveShare.hiddenLink`（含到期時間）與重新產生、停止分享按鈕
- **驗收**：`nextjs-pickball/components/matchmaker/LiveShareSection.test.tsx`，it 名稱「重新開啟時同一帳號且同一分享才重顯連結，否則提示重新產生」

#### Scenario: 停止分享需再確認

- **GIVEN** 對話框顯示有效的分享
- **WHEN** 按「停止分享」後在確認框按取消；再按「停止分享」並確認
- **THEN** 取消時沒有 `DELETE` 請求、分享仍顯示；確認後送出 1 次 `DELETE /api/matchmaker/live-share`，對話框回到未分享狀態並顯示公開範圍說明，sessionStorage 暫存已清除
- **驗收**：`nextjs-pickball/components/matchmaker/LiveShareSection.test.tsx`，it 名稱「停止分享需再確認，確認後呼叫撤銷並回到未分享狀態」

#### Scenario: E2E 訪客的對戰頁不顯示分享入口

- **GIVEN** 前後端 dev server 皆已啟動，訪客，名單預置 4 位
- **WHEN** 開啟 `/matchmaker` 並產生本輪
- **THEN** 頁面沒有 `zh-TW.json` 的 `matchStage.liveShare.trigger` 按鈕，且沒有發出任何 `/api/matchmaker/live-share` 請求
- **驗收**：`nextjs-pickball/tests/e2e/specs/live-board.spec.ts`，test 名稱「訪客的對戰頁不顯示分享即時看板入口」（E2E 驗收，合併前 gate）

### Requirement: 分享即時看板依語系呈現

分享入口與對話框的文案 SHALL 取自 `matchStage.liveShare`（zh-TW 與 en 同 key），元件 SHALL NOT 寫死語系文字；到期時間以 `Intl.DateTimeFormat` 依目前語系格式化。公開範圍說明 MUST 寫明：拿到連結的人可看到姓名、色塊、本輪對戰、休息名單、下一輪預估與已完成比分，看不到強度分數；連結 12 小時後失效、可隨時停止分享。

#### Scenario: 英文介面的分享對話框

- **GIVEN** 測試語系為 `en`，已登入
- **WHEN** 開啟分享對話框、建立分享，再按停止分享開啟確認框
- **THEN** 按鈕、公開範圍說明、連結標籤、複製鈕、到期文案、重新產生、停止分享與確認框文字皆為 `en.json` 的 `matchStage.liveShare` 對應值，畫面不含中日韓字元
- **驗收**：`nextjs-pickball/components/matchmaker/LiveShareSection.en.test.tsx`，it 名稱「英文介面的分享即時看板對話框顯示英文文案」
