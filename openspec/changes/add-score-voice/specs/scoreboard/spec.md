## ADDED Requirements

### Requirement: 語音報分

計分板 SHALL 提供語音報分的開關，每次載入 MUST 預設關閉。開啟時 SHALL 先念目前的比分，之後每一球（含撤銷）SHALL 念下一球的報分；開賽前改變單雙打或計分方式時，SHALL 念更新後的報分。報分依序為發球方、接球方的分數，發球得分制雙打再加第幾位發球員。比賽結束時 SHALL 念出勝方與比分。語音 SHALL 使用畫面的語系。關閉、離開、場次失效、資料未就緒或念到一半就進入下一球時，MUST 停止還沒念完的內容。瀏覽器不支援時 SHALL NOT 顯示開關。

#### Scenario: 雙打的報分

- **WHEN** 發球得分制雙打由開局起，依序由我方、我方、對方、對方、我方贏球
- **THEN** 開局為 0、0、2，第二球後為 2、0、2，之後依序為 0、2、1；1、2、1；1、2、2
- **驗收**：`nextjs-pickball/lib/scoreboard/score-call.test.ts`，it 名稱「發球得分制雙打依序為發球方、接球方與第幾位發球員」

#### Scenario: 兩個數字的報分

- **WHEN** 單打與落地得分制各打兩球
- **THEN** 只有發球方與接球方的分數
- **驗收**：`nextjs-pickball/lib/scoreboard/score-call.test.ts`，it 名稱「單打與落地得分制只有兩個數字」

#### Scenario: 開啟後每一球都念

- **WHEN** 先得一分，再開啟語音報分，之後對方贏一球，再以相同狀態重新渲染
- **THEN** 開啟前沒有聲音；開啟時念 1、0、2，下一球念 0、1、1；重新渲染不重念
- **驗收**：`nextjs-pickball/components/scoreboard/Scoreboard.voice.test.tsx`，it 名稱「預設不出聲，開啟後先念目前的比分，之後每一球都念」

#### Scenario: 文字相同的下一球

- **WHEN** 單打 0 比 0 時換發
- **THEN** 再念一次 0、0
- **驗收**：`nextjs-pickball/components/scoreboard/Scoreboard.voice.test.tsx`，it 名稱「單打換發而兩邊同分時也要再念一次」

#### Scenario: 比賽結束與離開

- **WHEN** 我方以 11 比 0 獲勝，念到一半時離開頁面
- **THEN** 念出我方獲勝與比分；離開時停止
- **驗收**：`nextjs-pickball/components/scoreboard/Scoreboard.voice.test.tsx`，it 名稱「比賽結束時念出勝方，關閉或離開時停止」

#### Scenario: 關閉

- **WHEN** 念到一半時關閉，之後再得一分
- **THEN** 立即停止，之後沒有聲音
- **驗收**：`nextjs-pickball/components/scoreboard/Scoreboard.voice.test.tsx`，it 名稱「關閉後不再出聲」

#### Scenario: 撤銷

- **WHEN** 開啟後得一分再撤銷
- **THEN** 依序念 0、0、2；1、0、2；0、0、2
- **驗收**：`nextjs-pickball/components/scoreboard/Scoreboard.voice.test.tsx`，it 名稱「撤銷後念回上一次的報分」

#### Scenario: 被下一球打斷

- **WHEN** 還沒念完時又得一分
- **THEN** 停掉舊的，稍後念出新的報分一次
- **驗收**：`nextjs-pickball/components/scoreboard/Scoreboard.voice.test.tsx`，it 名稱「念到一半就進入下一球時，停掉舊的再念新的」

#### Scenario: 連續打斷

- **WHEN** 停掉舊的、還沒念新的時又過一球；之後再次打斷並在等待時關閉
- **THEN** 只念最新的一次；關閉後不再補念
- **驗收**：`nextjs-pickball/components/scoreboard/Scoreboard.voice.test.tsx`，it 名稱「等待重念時又過一球只念最新的，關閉後不再補念」

#### Scenario: 場次失效或資料未就緒

- **WHEN** 念到一半時綁定的場次失效，或雲端資料重新載入
- **THEN** 立即停止，不念新的報分
- **驗收**：`nextjs-pickball/components/scoreboard/Scoreboard.voice.test.tsx`，it 名稱「場次失效或資料未就緒時停止出聲」

#### Scenario: 英文語音

- **WHEN** 以 `en` 開啟並打完比賽
- **THEN** 以 `en-US` 念出英文的報分與結果
- **驗收**：`nextjs-pickball/components/scoreboard/Scoreboard.voice.test.tsx`，it 名稱「英文語系以英文念」

#### Scenario: 不支援語音

- **WHEN** 瀏覽器沒有 `speechSynthesis`
- **THEN** 沒有語音報分的按鈕
- **驗收**：`nextjs-pickball/components/scoreboard/Scoreboard.voice.test.tsx`，it 名稱「瀏覽器不支援語音時不顯示按鈕」

#### Scenario: 在瀏覽器中報分

- **WHEN** 在兩語系的計分板開啟語音報分並得一分
- **THEN** 交給瀏覽器的文字依序為 0、0、2 與 1、0、2，語言為該語系
- **驗收**：`nextjs-pickball/tests/e2e/i18n/scoreboard-voice.spec.ts`，test 名稱「開啟後每一球都念出比分」（E2E 驗收，合併前 gate）

### Requirement: 語音報分按鈕的位置

語音報分的按鈕 SHALL 位於第一個隊伍面板左側，一般與專注模式都看得到，寬高至少 44px，SHALL NOT 佔用版面高度，也 SHALL NOT 蓋到分數、文字或其他按鈕。按鈕 SHALL 有可見文字，並以 `aria-pressed` 表示開關。

#### Scenario: 不蓋到其他內容

- **WHEN** 以 320×568、390×664、667×375、844×390、768×1024、1280×720 開啟兩語系的獨立計分板，以及綁定場次、比分兩位數且每隊兩位球員的計分板，並進入專注模式
- **THEN** 按鈕完整在畫面內，寬高至少 44px，沒有與其他文字或按鈕重疊
- **驗收**：`nextjs-pickball/tests/e2e/i18n/scoreboard-voice.spec.ts`，test 名稱「按鈕夠大，一般與專注模式都不蓋到面板的內容」（E2E 驗收，合併前 gate）
