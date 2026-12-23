# Test Plan: add-score-call-challenge-link

> 路徑皆在 `nextjs-pickball/` 下。`challenge.test.ts` 為整檔載入失敗，其餘新 it 為斷言失敗，皆是真紅燈；E2E 在實作後執行。

| Capability | Test name | Scenario | Assertion | Why first | Tier |
|---|-----------|----------|-----------|-----------|------|
| score-call-drill | 計分題只由種子與題號決定 | 相同種子得到相同計分題 | 前三題 | 整個功能的前提 | unit |
| score-call-drill | 種子與題數寫成網址片段後可以讀回 | 讀寫挑戰連結 | 邊界值 | 連結格式上線後不能改 | unit |
| score-call-drill | 格式不符時當作沒有挑戰 | 讀寫挑戰連結 | `null` | 網址是外部輸入 | unit |
| score-call-drill | 依挑戰的題數顯示贏、平手或落後 | 接受挑戰並比較 | 三種結果、兩語系 | 主要情境 | unit |
| score-call-drill | 分享連結帶上這一輪的種子與自己的題數 | 分享自己的成績 | 連結 | 接力分享 | unit |
| score-call-drill | 再試一次離開挑戰，改開其他挑戰連結時換成新題目 | 再試一次與改開其他挑戰 | 網址、題目 | 狀態容易殘留 | unit |
| score-call-drill | 第一次使用的人先做練習題，再做與對方相同的計分題 | 第一次使用就接受挑戰 | 題目、練習題 | 收到連結的人多半是第一次來（審查後補，加入即綠） | unit |
| score-call-drill | 挑戰連結做同一組題目並比較題數 | 瀏覽器中的挑戰 | 題目、網址、寬度 | 網址變動只有瀏覽器準 | e2e |

## 既有測試涵蓋（regression guard）

- `session.test.ts`、`question.test.ts`、`storage.test.ts` 與每日挑戰的測試，零修改（後者守住移動亂數函式後題組不變）
- `ScoreCallDrill.test.tsx` 只換寫死的答案，斷言的行為不變

## Coverage gaps

- 各聊天軟體是否保留 `#` 之後的內容：須由人確認
