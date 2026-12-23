# doubles-rotation Specification

## Purpose

讓人數固定的一群人不必輸入名字，照著事先排好的表輪流換搭檔打雙打，也能印出來帶到球場。表是固定資料，與依名單、強度與休息次數即時分配的 `match-allocation` 無關。

## Requirements

### Requirement: 雙打輪轉表的品質

系統 SHALL 提供 5 至 16 人的雙打輪轉表，每個人數至少一種場地數，以號碼代表球員。每一輪每面場地 SHALL 恰有四個不同的號碼，同一號碼一輪 SHALL NOT 出現兩次。從第 1 輪打到任何一輪結束時，任兩人的上場數 SHALL 最多差 1；打完整張表時 SHALL 相同。同一張表的任兩人 SHALL NOT 當超過一次搭檔，當對手 SHALL NOT 超過三次；同樣四個人 SHALL NOT 再次同場。除 8 人 1 面場地外，SHALL NOT 有人連續休息；8 人 1 面場地最多連續休息兩輪。

#### Scenario: 收錄的人數與每輪的人

- **WHEN** 讀取全部輪轉表
- **THEN** 依序為 5、6、7、8 人 1 面，8、9、10、11、12 人 2 面，12、13、14、15、16 人 3 面，16 人 4 面（同人數相鄰），輪數與 design 的表相同；每一輪的場地數正確、號碼介於 1 與人數之間且不重複
- **驗收**：`nextjs-pickball/data/rotation/tables.test.ts`，it 名稱「收錄 5 至 16 人的表，每一輪人數正確且沒有人重複上場」

#### Scenario: 隨時停止都公平

- **WHEN** 逐輪累計每個人的上場數
- **THEN** 每一輪結束時最多與最少相差不超過 1，最後一輪結束時相同
- **驗收**：`nextjs-pickball/data/rotation/tables.test.ts`，it 名稱「不論打到第幾輪，上場數最多差 1，打完整張表則相同」

#### Scenario: 搭檔與對手

- **WHEN** 統計每張表任兩人當搭檔與對手的次數
- **THEN** 當搭檔最多 1 次、當對手最多 3 次
- **驗收**：`nextjs-pickball/data/rotation/tables.test.ts`，it 名稱「搭檔不重複，同一對手最多三次」

#### Scenario: 四人組不重複

- **WHEN** 列出每張表每一場的四個人
- **THEN** 沒有任何四人組出現兩次
- **驗收**：`nextjs-pickball/data/rotation/tables.test.ts`，it 名稱「同樣四個人不會再次同場」

#### Scenario: 連續休息

- **WHEN** 檢查相鄰兩輪與相鄰三輪都休息的人
- **THEN** 8 人 1 面場地沒有人連續休息三輪；其他表沒有人連續休息兩輪
- **驗收**：`nextjs-pickball/data/rotation/tables.test.ts`，it 名稱「沒有人連續休息，8 人 1 面場地最多連續兩輪」

### Requirement: 雙打輪轉表頁

`/rotation` 與 `/en/rotation` SHALL 依人數由少到多列出全部輪轉表，每個人數有標題與錨點 `p<人數>`，頁首 SHALL 有前往各人數的連結。每張表預設收合，標題 SHALL 寫出場地數、輪數與每人上場數；展開後 SHALL 列出每一輪各場地的對戰與休息者，並寫出同一對手最多遇到幾次；有人整張表都不會同場、或會連續休息的表 SHALL 說明。頁首 SHALL 說明一場的讀法、整輪打完再換下一輪，以及打完整張表後如何繼續。頁尾 SHALL 有前往 `/matchmaker` 的下一步。頁面 SHALL 可被搜尋引擎索引並列入網站地圖。對戰頁沒有可出場參賽者的空白狀態 SHALL 提供前往本頁的連結。

#### Scenario: 人數與表的清單

- **GIVEN** 語系為 `zh-TW` 或 `en`
- **WHEN** 渲染輪轉表頁
- **THEN** 恰有一個 `main` 與一個 `h1`；12 個 `h2` 依序為 5 至 16 人，頁首連結依序指向 `#p5` 至 `#p16` 且都有對應的段落；15 張表預設收合，標題為該語系的場地數、輪數與上場數；下一步指向 `/matchmaker`
- **驗收**：`nextjs-pickball/app/[locale]/rotation/page.test.tsx`，it 名稱「依人數列出全部輪轉表並可由頁首前往」

#### Scenario: 一張表的內容

- **WHEN** 查看 5 人 1 面與 8 人 1 面、16 人 4 面的表
- **THEN** 每一輪依序寫出各場地「場地 1：1、2 對 3、4」與「休息：5」；沒有人休息時不寫；15 張表的說明與預期逐字相同，只有 8 人 1 面寫出連續休息，只有 11、14、15 人與 16 人 3 面寫出沒同場的組數
- **驗收**：`nextjs-pickball/app/[locale]/rotation/page.test.tsx`，it 名稱「每一輪寫出各場地的對戰與休息者」

#### Scenario: 英文版

- **WHEN** 以 `en` 渲染輪轉表頁
- **THEN** 文字與無障礙名稱不含中日韓字元
- **驗收**：`nextjs-pickball/app/[locale]/rotation/page.test.tsx`，it 名稱「英文輪轉表不含中日韓字元」

#### Scenario: 標題與主要網址

- **WHEN** 產生兩個語系的 metadata
- **THEN** 標題與描述為該語系的文字，主要網址分別為正式站的 `/rotation` 與 `/en/rotation`，沒有 `robots` 限制
- **驗收**：`nextjs-pickball/app/[locale]/rotation/page.test.tsx`，it 名稱「輪轉表的標題、描述與主要網址依語系產生且開放索引」

#### Scenario: 對戰頁的入口

- **WHEN** 渲染沒有可出場參賽者與有可出場參賽者的空白球場
- **THEN** 前者恰有一個指向 `/rotation` 的連結，後者沒有
- **驗收**：`nextjs-pickball/components/matchmaker/EmptyStage.rotation.test.tsx`，it 名稱「沒有可出場參賽者時提供輪轉表連結」

### Requirement: 雙打輪轉表的列印

頁面 SHALL 提供列印按鈕，行為與規則速查表相同。列印時 SHALL 只印出已展開的表與其人數標題，隱藏全站導覽列、頁首連結、按鈕與頁尾，並在表前列出可手寫名字的號碼格線；格線 SHALL NOT 出現在螢幕上。每一輪 SHALL NOT 跨頁切斷；展開多張表時各自 SHALL 從新的一頁開始。沒有展開任何表時 SHALL 印出先展開再列印的提示。

#### Scenario: 列印規則

- **WHEN** 讀取 `app/globals.css`
- **THEN** 手寫格線平時不顯示、列印時顯示；列印時隱藏導覽列、沒有展開任何表的人數與收合的表；每一輪不跨頁，後一張展開的表換頁
- **驗收**：`nextjs-pickball/app/globals.rotation-print.test.ts`，it 名稱「輪轉表列印時只留下展開的表並顯示手寫格線」

#### Scenario: 展開一張表後列印

- **GIVEN** 前後端 dev server 皆已啟動，瀏覽器為 Chromium
- **WHEN** 在兩個語系由頁首前往 13 人、展開 3 面場地的表，以 A4 與 Letter、邊界 1cm 輸出成 PDF
- **THEN** 展開前的列印版有提示；展開後只看得到 13 人的標題、手寫格線與該表，導覽列、頁首連結、提示、按鈕與頁尾都不印出，四份 PDF 都是 1 頁
- **驗收**：`nextjs-pickball/tests/e2e/i18n/rotation.spec.ts`，test 名稱「只印出展開的輪轉表，13 人的表印成一頁」（E2E 驗收，合併前 gate）

#### Scenario: 展開兩張表

- **GIVEN** 前後端 dev server 皆已啟動，瀏覽器為 Chromium
- **WHEN** 在兩個語系展開 8 人的兩張表後輸出成 A4 PDF
- **THEN** PDF 為 2 頁
- **驗收**：`nextjs-pickball/tests/e2e/i18n/rotation.spec.ts`，test 名稱「展開兩張表時各印一頁」（E2E 驗收，合併前 gate）

#### Scenario: 手機寬度

- **GIVEN** 視窗為 320 × 640
- **WHEN** 從對戰頁的入口進入兩語系的輪轉表並展開全部的表
- **THEN** 頁面沒有水平捲動，手寫格線不可見
- **驗收**：`nextjs-pickball/tests/e2e/i18n/rotation.spec.ts`，test 名稱「從對戰頁進入輪轉表，手機寬度展開後不溢出」（E2E 驗收，合併前 gate）

### Requirement: 輪轉表頁尾按鈕不使頁面出錯

`/rotation` 與 `/en/rotation` 頁尾前往其他頁面的按鈕 SHALL 由 client 元件渲染，SHALL NOT 使頁面在 React 接管時落到錯誤頁。

#### Scenario: 連續開啟輪轉表頁

- **GIVEN** 前後端 dev server 皆已啟動
- **WHEN** 在兩個語系各以新的分頁開啟輪轉表頁 5 次，等 React 接管頁尾按鈕後按下它
- **THEN** 每次按下前仍顯示輪轉表的標題；沒有未捕捉的例外，console 也沒有 `Slot failed`；按鈕前往 `/matchmaker` 對應語系的頁面
- **驗收**：`nextjs-pickball/tests/e2e/i18n/rotation.spec.ts`，test 名稱「連續開啟輪轉表頁都正常顯示，頁尾按鈕前往對戰分配」（E2E 驗收，合併前 gate）

### Requirement: 雙打輪轉表前往賽程表的入口

`/rotation` 與 `/en/rotation` 的頁尾 SHALL 說明固定搭檔、想分出名次時的去處，並提供前往 `/tournament` 的站內連結。

#### Scenario: 頁尾的賽程表連結

- **WHEN** 以 `zh-TW` 與 `en` 渲染輪轉表頁
- **THEN** 恰有一個指向 `/tournament` 的連結，文字為該語系的 `rotation.tournamentLink`，位於列印時隱藏的區塊內
- **驗收**：`nextjs-pickball/app/[locale]/rotation/page.tournament-link.test.tsx`，it 名稱「輪轉表頁尾提供前往比賽賽程表的連結」
