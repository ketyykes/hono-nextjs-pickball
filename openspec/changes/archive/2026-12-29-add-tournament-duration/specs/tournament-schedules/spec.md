## ADDED Requirements

### Requirement: 比賽時間估算

比賽賽程表頁 SHALL 在賽程表之前提供時間估算：選擇賽制、隊數（該賽制有賽程表的隊數）、場地數（1 到 6）與每場分鐘數後，立即顯示總場數與大約時間。時間 MUST 以同一輪全部打完才換下一輪計算：每一輪依場地數分批，無條件進位，加總後乘上每場時間。頁面 SHALL 寫明這個算法與沒有計入的部分。結果 SHALL 以 `role="status"` 告知，列印時 SHALL NOT 出現。

#### Scenario: 循環賽

- **WHEN** 估算 6 隊用 2 面與 3 面場、每場 20 分鐘，以及 5 隊用 1 面場、每場 15 分鐘
- **THEN** 依序為 15 場 200 分鐘、100 分鐘，以及 10 場 150 分鐘
- **驗收**：`nextjs-pickball/lib/tournament/duration.test.ts`，it 名稱「同一輪分批用完場地才換下一輪，加總後乘上每場時間」

#### Scenario: 單淘汰

- **WHEN** 估算 8 隊用 2 面與 6 面場、每場 20 分鐘，以及 5 隊用 1 面場、每場 30 分鐘
- **THEN** 依序為 7 場 80 分鐘、60 分鐘，以及 4 場 120 分鐘
- **驗收**：`nextjs-pickball/lib/tournament/duration.test.ts`，it 名稱「單淘汰依實際開打的場次計算，場地多於場次時不會更快」

#### Scenario: 畫面上的結果

- **WHEN** 開啟後（每場預設 25 分鐘）改變場地數、每場時間與隊數，每場時間最長選到 75 分鐘
- **THEN** 結果依序更新，以小時與分鐘表示，剛好整點時不顯示 0 分鐘
- **驗收**：`nextjs-pickball/components/tournament/DurationEstimator.test.tsx`，it 名稱「選賽制、隊數、場地與每場時間，算出總時數」

#### Scenario: 換賽制

- **WHEN** 單淘汰選 16 隊後換成循環賽，再選 3 隊後換回單淘汰
- **THEN** 隊數依序變為 8 與 4，結果少於一小時時只顯示分鐘
- **驗收**：`nextjs-pickball/components/tournament/DurationEstimator.test.tsx`，it 名稱「換賽制時隊數留在該賽制的範圍內」

#### Scenario: 英文版的估算

- **WHEN** 以 `en` 渲染並改變隊數
- **THEN** 結果為英文，單位的單複數正確，不含中日韓字元
- **驗收**：`nextjs-pickball/components/tournament/DurationEstimator.test.tsx`，it 名稱「英文語系沒有中文」

#### Scenario: 在頁面上的位置

- **WHEN** 分別以 `zh-TW` 與 `en` 渲染賽程表頁
- **THEN** 估算區有四個選單，排在賽程表之前，位於 `data-print="hide"` 的元素內
- **驗收**：`nextjs-pickball/app/[locale]/tournament/page.test.tsx`，it 名稱「頁首可以估算要打多久，列印時不顯示」

#### Scenario: 在手機與電腦上使用

- **WHEN** 以 320 與 1280 寬開啟兩語系的賽程表頁，選單淘汰與 8 隊
- **THEN** 顯示 7 場、1 小時 40 分鐘，選單文字沒有被截斷，沒有水平捲動
- **驗收**：`nextjs-pickball/tests/e2e/i18n/tournament.spec.ts`，test 名稱「估算要打多久，兩種寬度都不溢出」（E2E 驗收，合併前 gate）
