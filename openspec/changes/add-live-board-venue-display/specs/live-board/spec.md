## ADDED Requirements

### Requirement: 看板的大螢幕模式

看板頁有內容（含讀取失敗而保留上次內容）且視窗寬至少 768px 時，SHALL 提供進入大螢幕模式的按鈕，並在旁說明畫面會顯示 QR code；SHALL 只在使用者按下後進入。大螢幕模式蓋滿整個視窗，顯示回合序號、各場地的對戰與狀態、已完成場次的比分、本輪休息、下一輪優先上場的人與目前看板網址的 QR code；SHALL NOT 顯示強度分數、進行中的比分或「你是哪一位」的個人標示。尚未產生本輪時 SHALL 顯示該說明與 QR code。更新頻率、公開欄位與連結效期不變。

#### Scenario: 大螢幕模式的內容

- **GIVEN** 看板有一場已完成、一場進行中（含一位已離開名單的人）、兩位休息的人與三層下一輪預估，裝置上已選過自己的名字
- **WHEN** 按下「大螢幕模式」
- **THEN** 對話框以回合序號為名稱，依序列出各場地的兩隊；已完成的場地有比分與勝方，進行中的沒有比分；列出休息的人與優先上場的人，不列其他層；沒有個人標示；QR code 的內容為目前網址，包含分享碼
- **驗收**：`nextjs-pickball/components/live-board/LiveBoardDisplay.test.tsx`，it 名稱「大螢幕模式列出各場地、休息與優先上場的人，並附目前網址的 QR code」

#### Scenario: 尚未產生本輪與英文

- **WHEN** 以 `en` 在尚未產生本輪與有內容的看板進入大螢幕模式
- **THEN** 前者顯示尚未產生本輪與 QR code、沒有場地；兩者的文字與無障礙名稱都不含中日韓字元
- **驗收**：`nextjs-pickball/components/live-board/LiveBoardDisplay.test.tsx`，it 名稱「尚未產生本輪時仍有 QR code，英文版不含中日韓字元」

### Requirement: 大螢幕模式的進入與離開

進入時瀏覽器支援者 SHALL 切換為全螢幕，顯示期間 SHALL 嘗試讓螢幕不休眠；兩者失敗時 SHALL 照常顯示且不提示錯誤。按離開按鈕、按 Esc 或以瀏覽器方式離開全螢幕，SHALL 回到一般看板並離開全螢幕。讀取失敗時 SHALL 保留內容並提示；連結失效時 SHALL 離開大螢幕模式並顯示既有的失效畫面。

#### Scenario: 全螢幕與常亮

- **WHEN** 分別在支援全螢幕、全螢幕被拒絕、不支援全螢幕的瀏覽器進入大螢幕模式，再離開
- **THEN** 三者都顯示內容並申請螢幕常亮，沒有錯誤訊息；按離開按鈕後對話框關閉、常亮釋放，支援者離開全螢幕；支援者以瀏覽器方式離開全螢幕時對話框也關閉
- **驗收**：`nextjs-pickball/components/live-board/LiveBoardDisplay.test.tsx`，it 名稱「進入時切換全螢幕並保持常亮，任一方式離開都一併結束，不支援時只換版面」

#### Scenario: 讀取失敗與連結失效

- **GIVEN** 正在大螢幕模式
- **WHEN** 看板改為讀取失敗而保留上次內容，再改為連結失效
- **THEN** 前者維持大螢幕模式並顯示重試提示；後者關閉大螢幕模式、離開全螢幕並顯示失效說明
- **驗收**：`nextjs-pickball/components/live-board/LiveBoardDisplay.test.tsx`，it 名稱「讀取失敗時保留內容並提示，連結失效時離開大螢幕模式」

#### Scenario: E2E 進入與離開

- **GIVEN** 前後端 dev server 皆已啟動，公開看板端點的回應由測試提供
- **WHEN** 進入大螢幕模式，按 Esc；再次進入後讓端點回應連結失效
- **THEN** 進入時為全螢幕；按 Esc 後回到一般看板且不是全螢幕；連結失效後顯示失效畫面且不是全螢幕
- **驗收**：`nextjs-pickball/tests/e2e/i18n/live-board-display.spec.ts`，test 名稱「大螢幕模式可用 Esc 離開，看板失效時自動結束」（E2E 驗收，合併前 gate）

### Requirement: 大螢幕模式的版面

欄數與字級 SHALL 依場地數決定。橫放且至少 1024×768 或 1280×720 的視窗，8 面雙打場地與 12 位休息的人 SHALL 不必捲動即可看完；內容更多或直放時 MAY 捲動，SHALL NOT 裁掉場地或名單。

#### Scenario: 依場地數決定版面

- **WHEN** 以 0 至 8 面場地取得版面
- **THEN** 欄數依序為 1、1、2、2、2、3、3、4、4；字級隨場地增加而不變大，且都有 16px 的下限
- **驗收**：`nextjs-pickball/lib/live-board/display-layout.test.ts`，it 名稱「依場地數決定大螢幕的欄數與字級」

#### Scenario: E2E 電視與平板的版面

- **GIVEN** 前後端 dev server 皆已啟動，公開看板端點的回應由測試提供，分別為 1、4、8 面雙打場地與 12 位休息的人
- **WHEN** 在 1920×1080、1280×720、1024×768 進入兩個語系的大螢幕模式
- **THEN** 畫面不需捲動，每個場地、名單與 QR code 都完整在視窗內且互不重疊；名字的字級至少 16px，QR code 邊長至少 120px；375 寬時沒有進入的按鈕
- **驗收**：`nextjs-pickball/tests/e2e/i18n/live-board-display.spec.ts`，test 名稱「大螢幕模式在電視與平板不必捲動就看得完」（E2E 驗收，合併前 gate）
