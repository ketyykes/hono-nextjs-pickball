# practice-drills Specification

## Purpose

練習菜單頁（`/drills`）：依一人、兩人、四人分成三份各 30 分鐘的練習，每個練習寫明站位、做法、過關標準與加難方式，以及首頁的入口。

## Requirements

### Requirement: 練習菜單頁的內容

`/drills` 與 `/en/drills` SHALL 依一人、兩人、四人分三組列出練習，每組的分鐘數 SHALL 合計 30 分鐘並顯示合計。每個練習 SHALL 有名稱、分鐘數、練習重點、站位、做法、過關標準與加難方式，並有固定的錨點。頁面 SHALL 寫明次數與球數是建議。頁面 SHALL 有依人數跳到各組的連結，SHALL 可被搜尋引擎索引並列入網站地圖。

#### Scenario: 三份菜單的內容

- **WHEN** 分別以 `zh-TW` 與 `en` 渲染頁面
- **THEN** 一人組依序為 `wall-rally` 10、`deep-serve` 10、`solo-drop` 10 分鐘，兩人組為 `straight-dink` 5、`soft-volley` 5、`third-drop` 10、`half-court` 10 分鐘，四人組為 `dink-game` 10、`first-three` 20 分鐘；每組顯示合計 30 分鐘；每個練習依序列出站位、做法、過關與加難四個欄位及該語系的內容；頁首三個連結依序指向三組；英文頁不含中日韓字元
- **驗收**：`nextjs-pickball/app/[locale]/drills/page.test.tsx`，it 名稱「依人數列出三份三十分鐘的練習菜單」

#### Scenario: 頁面的標題與主要網址

- **WHEN** 分別以 `zh-TW` 與 `en` 產生 metadata
- **THEN** 標題與描述為該語系的文案，主要網址為該語系的 `/drills`
- **驗收**：`nextjs-pickball/app/[locale]/drills/page.test.tsx`，it 名稱「頁面有自己的標題、描述與主要網址」

### Requirement: 練習菜單頁的入口

首頁「好習慣」段落 SHALL 提供一個前往 `/drills` 的連結，點擊範圍高度至少 44px，列印時 SHALL NOT 出現。

#### Scenario: 好習慣段落的入口

- **WHEN** 分別以 `zh-TW` 與 `en` 渲染好習慣段落
- **THEN** 恰有一個 `href` 為 `/drills` 的連結（單元測試替身不補語系前綴），名稱為該語系的 `drills.entryLink`，並位於 `data-print="hide"` 的元素內
- **驗收**：`nextjs-pickball/app/[locale]/drills/page.test.tsx`，it 名稱「首頁好習慣段落有前往練習菜單的連結，列印時不顯示」
