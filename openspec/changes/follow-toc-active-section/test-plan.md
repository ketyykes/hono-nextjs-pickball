# Test Plan: follow-toc-active-section

> 路徑皆在 `nextjs-pickball/` 下。三個單元測試為斷言失敗的真紅燈；E2E 在實作後執行。

| Capability | Test name | Scenario | Assertion | Why first | Tier |
|---|-----------|----------|-----------|-----------|------|
| pickleball-guide-page | 目前段落改變時，把它的連結捲到目錄列中間 | 目前段落改變 | 捲動參數、次數 | 主要行為 | component |
| pickleball-guide-page | 使用者要求減少動態時直接到位 | 減少動態 | 捲動參數 | 無障礙 | component |
| pickleball-guide-page | TOC link 在對應 section 進入視窗時高亮 | 讀屏得知目前段落 | 屬性 | 無障礙 | component |
| pickleball-guide-page | 手機上往下讀時，目錄列把目前段落的連結帶回畫面內 | 在手機上往下讀 | 位置 | 真實版面 | e2e |

## Coverage gaps

- 真機的慣性捲動手感：須由人確認
