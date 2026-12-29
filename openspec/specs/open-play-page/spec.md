# open-play-page Specification

## Purpose

第一次去臨打頁（/open-play）：依到場前、排隊、上場與下場等階段，說明臨打常見的排隊、輪替、報分與禮儀習慣，供第一次參加的人查閱。

## Requirements

### Requirement: 第一次去臨打頁的內容

`/open-play` 與 `/en/open-play` SHALL 依出發前、到場後怎麼排隊、上場後、打完之後四個階段，各列出數項做法，每一項有名稱與說明，並有固定的網址錨點。頁面 MUST 寫明排隊、輪替與禮儀是常見習慣、以現場為準，而報分與界線判定照比賽規則；涉及規則的說明 MUST 與常見爭議頁一致。頁尾 SHALL 提供前往規則速查表、報分練習、常見爭議頁與賓果頁的連結。頁面 SHALL 由伺服器渲染並可被搜尋引擎索引，英文頁 SHALL NOT 出現中文。

#### Scenario: 四個階段

- **WHEN** 分別以 `zh-TW` 與 `en` 渲染頁面
- **THEN** 四個階段依序出現，頁首四個連結依序指向它們；每一項有該語系的名稱與說明，錨點不重複；英文頁不含中日韓字元
- **驗收**：`nextjs-pickball/app/[locale]/open-play/page.test.tsx`，it 名稱「依四個階段列出每一項做法」

#### Scenario: 頁尾的連結

- **WHEN** 分別以 `zh-TW` 與 `en` 渲染頁面
- **THEN** 頁尾依序有前往 `/cheatsheet`、`/quiz/score-call`、`/rulings`、`/bingo` 的連結，文字為各頁既有的入口文字
- **驗收**：`nextjs-pickball/app/[locale]/open-play/page.test.tsx`，it 名稱「頁尾連到速查表、報分練習、常見爭議與賓果」

#### Scenario: 頁面的標題與主要網址

- **WHEN** 分別以 `zh-TW` 與 `en` 產生 metadata
- **THEN** 標題與描述為該語系的文案，主要網址為該語系的 `/open-play`
- **驗收**：`nextjs-pickball/app/[locale]/open-play/page.test.tsx`，it 名稱「頁面有自己的標題、描述與主要網址」

#### Scenario: 由錨點開啟

- **WHEN** 以 320 與 1280 寬開啟 `/open-play#winners-stay` 與 `/en/open-play#winners-stay`
- **THEN** 該項的名稱出現在導覽列下方，沒有水平捲動，頁首與頁尾的連結高度至少 44px
- **驗收**：`nextjs-pickball/tests/e2e/i18n/open-play.spec.ts`，test 名稱「由錨點開啟，兩種寬度都不溢出」（E2E 驗收，合併前 gate）

### Requirement: 第一次去臨打頁的入口

首頁「該做與不該做」段落 SHALL 在練習菜單的連結之後提供一個前往 `/open-play` 的連結，點擊範圍高度至少 44px，列印時 SHALL NOT 出現。工具總覽頁 SHALL 列出本頁。

#### Scenario: 首頁段落的入口

- **WHEN** 分別以 `zh-TW` 與 `en` 渲染該段落
- **THEN** 恰有一個 `href` 為 `/open-play` 的連結，名稱為該語系的 `openPlay.entryLink`，並位於 `data-print="hide"` 的元素內
- **驗收**：`nextjs-pickball/app/[locale]/open-play/page.test.tsx`，it 名稱「首頁好習慣段落有前往這一頁的連結，列印時不顯示」

#### Scenario: 由首頁到達

- **WHEN** 開啟 `/` 與 `/en`，點擊該入口
- **THEN** 連結高度至少 44px，點擊後到達該語系的頁面
- **驗收**：`nextjs-pickball/tests/e2e/i18n/open-play.spec.ts`，test 名稱「首頁入口夠大且能到達」（E2E 驗收，合併前 gate）
