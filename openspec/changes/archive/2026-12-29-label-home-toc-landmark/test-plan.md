# Test Plan: label-home-toc-landmark

> 路徑皆在 `nextjs-pickball/` 下。斷言失敗的真紅燈。

| Capability | Test name | Scenario | Assertion | Why first | Tier |
|---|-----------|----------|-----------|-----------|------|
| pickleball-guide-page | 目錄列有自己的名稱，讀屏分得出它與網站導覽列 | 目錄列的名稱 | 名稱 | 唯一的行為 | component |
| pickleball-guide-page | 英文語系的目錄列出 13 個英文錨點連結且 href 不變 | 目錄列的名稱 | 名稱 | 語系 | component |

## 既有測試涵蓋（regression guard）

- 首頁快照的無障礙名稱只多出「目錄」；英文版由「英文語系的首頁文字與無障礙名稱不含中日韓字元」守住
