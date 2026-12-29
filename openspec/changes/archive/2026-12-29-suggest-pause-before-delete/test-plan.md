# Test Plan: suggest-pause-before-delete

> 皆為斷言失敗的真紅燈，分兩次 commit。

| Capability | Test name | Scenario | Assertion | Why first | Tier |
|---|-----------|----------|-----------|-----------|------|
| player-roster | 刪除確認提醒未打完的場次，並可改為暫停而不刪除 | 改為暫停 | 描述、呼叫 | 主要行為 | component |
| round-lifecycle | 回合、比分與換人的每條失敗路徑都帶對應的錯誤碼且訊息不變 | 名單缺少該場球員 | 訊息 | 錯誤的建議 | unit |
| round-lifecycle | 球員已從名單刪除的場次略過，不擋住其他場次 | 球員已從名單刪除的場次略過 | 待送出清單 | 其他場地的比分帶不回來 | unit |

## 既有測試涵蓋（regression guard）

- `nextjs-pickball/components/matchmaker/PlayerRoster.zh.test.tsx`、`app/[locale]/matchmaker/players/page.focus.test.tsx`、`tests/e2e/specs/dialog-small-viewport.spec.ts`：原本的刪除流程與焦點
- `hono-pickball/test/matchmaker-score-error-code.test.ts`：錯誤碼不變
