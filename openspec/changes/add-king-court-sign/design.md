# Design: add-king-court-sign

## Context

- 升降場玩法頁的步驟較長，貼在場邊要短到走過去就看得懂。

## Goals

- 印出來的一張紙就能帶大家打升降場。

## Non-Goals

見 proposal「不做」。

## Decisions

### D1：步驟精簡為五條

留下現場需要的：開始與結束、贏的往哪、輸的往哪、拆開搭檔、有人等時怎麼換。說法與玩法頁一致；排場地順序與第一輪怎麼分，由主揪在開打前決定，不印。

### D2：以時間代替分數

各場要同時結束才能一起換場地，所以選升降場時隱藏「一局幾分」，改選 10、12、15 分鐘，預設 12，落在玩法頁建議的 10 到 12 分鐘內。

### D3：QR code 指向玩法頁

兩張 QR code 都由伺服器產生後傳入，瀏覽器不必下載產生程式。

## 文案

| key | zh-TW | en |
|---|---|---|
| `courtSign.kingCourt` | 升降場（King of the Court） | King of the Court |
| `courtSign.minutes` | 一輪幾分鐘 | Minutes per round |
| `courtSign.minutesOption` | {count} 分鐘 | {count} minutes |
| `courtSign.kingTitle` | 升降場（King of the Court） | King of the Court |
| `courtSign.stepKingTime` | 每面場 4 個人，一起開始。{minutes} 分鐘到就停，分數高的贏；同分再打一球，贏這球的算贏。 | Four players per court, all starting together. Stop at {minutes} minutes. The higher score wins. If it's tied, the next rally decides. |
| `courtSign.stepKingUp` | 贏的往上一面場；已經在最高的場，就留下來。 | Winners move up one court. On the top court, stay. |
| `courtSign.stepKingDown` | 輸的往下一面場；已經在最低的場，就留下來。 | Losers move down one court. On the bottom court, stay. |
| `courtSign.stepKingSplit` | 每面場重新分邊，上一輪的搭檔拆開。 | On every court, last round's partners split up. |
| `courtSign.stepKingWait` | 有人在等時，最低的場輸的兩個人下場排隊，換下兩個人上場。 | If people are waiting, the losing pair on the bottom court joins the line and the next two go on. |
| `courtSign.kingScan` | 第一次玩？掃這裡看怎麼打 | First time? Scan to see how it works |
| `courtSign.kingQrLabel` | 升降場玩法頁的 QR code | QR code for the King of the Court page |

## 新增翻譯用語（合併時追加到 `docs/i18n-runbook-l1-l9.md`「術語表」）

| 中文 | English |
|---|---|

（無）

## Risks

- [Risk] 步驟較長，可能印到第二頁 → E2E 確認 A4 與 Letter、中英文加上最長的補充都是一頁。
