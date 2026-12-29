# Test Plan: cover-delete-midmatch-e2e

> 行為在 `suggest-pause-before-delete` 已實作，這條測試加入即綠，屬 regression guard，不是 TDD 的紅燈。修正前的失敗以瀏覽器在正式站（舊版）重現，見 proposal；另在專案複本把回填條件換回修正前的寫法，五個瀏覽器 project 都失敗在場地 2 沒有比分，確認測試抓得到。

| Capability | Test name | Scenario | Assertion | Why first | Tier |
|---|-----------|----------|-----------|-----------|------|
| round-lifecycle | 刪除場上球員後該場說明原因，其他場地的比分照常回填 | 刪除場上球員後在瀏覽器中操作 | 比分、訊息 | 沒有測試走過整個流程 | e2e |
