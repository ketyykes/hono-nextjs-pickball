# Design: clarify-matchmaker-midway-changes

## Context

說明的內容必須是現在就成立的行為：

| 說法 | 依據 |
|---|---|
| 有人先走或想休息，下一輪不排他 | `match-allocation`「候選排序與出場名單決策」：暫停出場者完全排除於候選池 |
| 有人晚到，下一輪就排進來 | 同上：每一輪都由當時可出場的名單產生 |
| 輪流休息 | 同上：休息次數多的優先出場 |

## Goals

- 主揪第一次看到就知道不怕人數變動。

## Non-Goals

見 proposal「不做」。

## Decisions

### D1：只說做得到的

不寫「絕對公平」或「任何情況都能重排」。已開打的場次不會因名單改變而更動，所以寫「下一輪」。

## 文案

| key | zh-TW | en |
|---|---|---|
| `tools.matchmaker.text` | 輸入球友名單，依程度排搭檔與對手。有人晚到或先走，下一輪接著排。 | Balanced partners and opponents for every court, even when players arrive late or leave early. |
| `matchStage.metaDescription` | 安排匹克球球聚的場地與對戰：依程度自動分配單打或雙打、輪流休息，有人晚到或先走也能接著排。能記錄比分，登入後還能分享即時看板給球友。 | Arrange courts and matches for your pickleball session. Get balanced singles or doubles and fair rests, even when players come and go. Record scores, and share a live board after signing in. |
| `matchStage.emptyStage.readyDescription` | 按下「建立第一輪」即可依目前設定產生本輪對戰。之後有人晚到、先走或想休息，到參賽者名單調整，下一輪就會照新的名單排。 | Press "Create first round" to generate matches with the current settings. If someone arrives late, leaves, or needs a break, update the Players page and the next round follows the new list. |

## 新增翻譯用語（合併時追加到 `docs/i18n-runbook-l1-l9.md`「術語表」）

| 中文 | English |
|---|---|

（無）

## Risks

- [Risk] 搜尋結果只顯示描述的前半段 → 先寫場地與對戰，再寫人數變動。
