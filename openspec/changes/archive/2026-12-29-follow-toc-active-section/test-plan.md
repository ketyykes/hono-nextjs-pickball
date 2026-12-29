# Test Plan: follow-toc-active-section

> 路徑皆在 `nextjs-pickball/` 下。五個單元測試為斷言失敗的真紅燈；E2E 在實作後執行。

| Capability | Test name | Scenario | Assertion | Why first | Tier |
|---|-----------|----------|-----------|-----------|------|
| pickleball-guide-page | 回傳開頭已越過判定線的最後一段，都還沒越過時為 null | 判定的位置 | 目前段落 | 其他行為的前提 | unit |
| pickleball-guide-page | 目前段落改變時，把它的連結捲到目錄列中間 | 目前段落改變 | 捲動參數、次數 | 主要行為 | component |
| pickleball-guide-page | 回到首屏時捲回開頭 | 回到首屏 | 捲動參數 | 邊界 | component |
| pickleball-guide-page | 使用者要求減少動態時直接到位 | 減少動態 | 捲動參數 | 無障礙 | component |
| pickleball-guide-page | TOC link 在對應 section 進入視窗時高亮 | 讀屏得知目前段落 | 屬性 | 無障礙 | component |
| pickleball-guide-page | 兩種寬度的「讀到每一段，目錄列都標出該段並把連結帶到畫面內」 | 讀過每一段 | 位置 | 真實版面 | e2e |

## Coverage gaps

- 真機的慣性捲動手感：須由人確認
