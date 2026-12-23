## MODIFIED Requirements

### Requirement: 分享即時看板依語系呈現

分享入口與對話框的文案 SHALL 取自 `matchStage.liveShare`（zh-TW 與 en 同 key），元件 SHALL NOT 寫死語系文字；到期時間以 `Intl.DateTimeFormat` 依目前語系格式化。公開範圍說明 MUST 寫明：拿到連結的人可看到姓名、色塊、本輪對戰、休息名單、下一輪預估與已完成比分，看不到強度分數；看板的大螢幕模式會顯示 QR code，現場的人掃描就能拿到連結；連結 12 小時後失效、可隨時停止分享。

#### Scenario: 英文介面的分享對話框

- **GIVEN** 測試語系為 `en`，已登入
- **WHEN** 開啟分享對話框、建立分享，再按停止分享開啟確認框
- **THEN** 按鈕、公開範圍說明、連結標籤、複製鈕、到期文案、重新產生、停止分享與確認框文字皆為 `en.json` 的 `matchStage.liveShare` 對應值，畫面不含中日韓字元
- **驗收**：`nextjs-pickball/components/matchmaker/LiveShareSection.en.test.tsx`，it 名稱「英文介面的分享即時看板對話框顯示英文文案」

#### Scenario: 公開範圍說明寫明大螢幕模式

- **WHEN** 分別以 zh-TW 與 en 開啟尚未分享的分享對話框
- **THEN** 公開範圍說明寫明大螢幕模式會顯示 QR code
- **驗收**：`nextjs-pickball/components/matchmaker/LiveShareSection.en.test.tsx`，it 名稱「公開範圍說明寫明大螢幕模式會顯示 QR code」
