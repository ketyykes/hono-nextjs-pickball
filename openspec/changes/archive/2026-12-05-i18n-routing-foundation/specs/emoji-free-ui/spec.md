# Specification: emoji-free-ui

## ADDED Requirements

### Requirement: 翻譯檔文案不含 emoji

介面文字搬進翻譯檔（`nextjs-pickball/messages/*.json`）之後仍屬介面文字，SHALL 適用「介面文字不含 emoji，國旗除外」的同一套判定：每個字串值以同一個 pattern 檢查，成對的區域指示符號（國旗）不視為違規，落單者仍會被攔下。JSON 沒有註解，檔內每個字串值都在檢查範圍內；key 名稱不檢查。

本檢查 MUST 以 `nextjs-pickball/app/emojiFree.test.ts` 內新增的 it 實作（與既有掃描共用同一個 pattern 與國旗處理函式，SHALL NOT 另寫第二套 pattern）；該檔既有的 it 名稱與斷言 SHALL NOT 修改。檢查 MUST 走訪 `messages/` 下所有 `.json` 檔並斷言至少掃到一個檔（防止空轉）。

#### Scenario: 翻譯檔的字串值不含 emoji

- **WHEN** 走訪 `nextjs-pickball/messages/` 下每個 `.json` 檔的所有字串值，對每個值套用 emoji 判定
- **THEN** 命中清單（`檔案:key 路徑`）為空陣列，且掃描的檔案數大於 0
- **驗收**：`nextjs-pickball/app/emojiFree.test.ts`，it 名稱「messages 的中英文案不含 emoji 或 emoji 類符號」
