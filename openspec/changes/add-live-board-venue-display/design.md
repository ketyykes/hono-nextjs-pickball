# Design: add-live-board-venue-display

## Context

- `LiveBoardView` 在有內容（`ready`、`retrying`）時共用同一段畫面，讀取失敗保留上次內容；連結失效時改為另一個畫面。
- 場地最多 8 面（`MAX_COURT_COUNT`）。
- `/live` 只載入 `liveBoard` 翻譯；`components/ui/dialog.tsx` 需要 `ui` 翻譯。
- `holdScreenWakeLock` 失敗時靜默，不回報是否成功。

## Goals

- 橫放的電視與平板上，8 面雙打場地不用捲動就看得完。
- 站在場邊讀得到名字；沒拿到連結的人掃得到。

## Non-Goals

見 proposal「不做」。

## Decisions

### D1：用 Radix Dialog 蓋滿畫面

`LiveBoardDisplay` 直接使用 `radix-ui` 的 `Dialog`（不經 `components/ui/dialog.tsx`，避免多載入一個翻譯範圍），內容 `fixed inset-0`。焦點移入、Esc 關閉、背景不可操作都由它處理。

**Alternatives considered**：另開一個網址（例如 `/live/display`）——分享碼在 fragment，換頁要再傳一次，且多一個公開頁。

### D2：全螢幕與常亮

- 按下按鈕時直接呼叫 `document.documentElement.requestFullscreen()`；不支援或被拒絕就只換版面，不提示。
- 使用者以瀏覽器方式離開全螢幕（按 Esc）時，一併離開大螢幕模式；離開大螢幕模式或看板失效時，也離開全螢幕。
- 顯示期間持有 `holdScreenWakeLock()`。不提供開關，畫面與文案都不宣稱螢幕不會關。

不使用 `hooks/useFullscreen`：它只有切換，這裡需要「進入一次、跟著關閉」。

### D3：版面

`lib/live-board/display-layout.ts` 的 `displayLayout(courtCount)` 回傳欄數與字級：

| 場地數 | 欄數 | 字級 |
|---|---|---|
| 0～1 | 1 | `max(16px, min(6vh, 3.6vw))` |
| 2 | 2 | `max(16px, min(5vh, 2.8vw))` |
| 3～4 | 2 | `max(16px, min(3.6vh, 2.4vw))` |
| 5～6 | 3 | `max(16px, min(3.2vh, 1.9vw))` |
| 7 以上 | 4 | `max(16px, min(3vh, 1.7vw))` |

場地卡的尺寸都以 `em` 計算。橫放時左邊是場地、右邊是休息名單、優先上場與 QR code；直放時改為上下排、場地兩欄。內容真的放不下時整個畫面可以捲動，不裁掉名字。單一名字太長時以刪節號收尾。場地內的名字有色塊，休息與優先上場的名單只用文字：初版也用色塊，12 位休息的人就把 QR code 擠出 1280×720。

下一輪只列 `play`（優先上場）那一層：其他層人數多，站遠了也用不到，手機上仍看得到完整預估。

不顯示「你是哪一位」的個人標示，那是裝置持有人的資訊。

### D4：QR code

內容為目前頁面的網址（`origin + pathname + hash`）。沿用 `LiveShareQr`，把寫死的翻譯改成 `label` 參數，另加 `className` 調整大小。

### D5：公開範圍

看板的公開欄位沒有增加，任何有連結的人本來就能轉傳。差別是放上公開螢幕後，現場任何人都拿得到。因此：預設不顯示、按鈕旁寫明、主揪建立分享前的說明也補一句。

## 文案

`liveBoard.display` 新增：

| key | zh-TW | en |
|---|---|---|
| `open` | 大螢幕模式 | Big-screen mode |
| `openNote` | 適合放在場邊的電視或平板。畫面會顯示 QR code，現場的人掃描就能看到這個看板。 | For a TV or tablet beside the courts. It shows a QR code, so anyone there can scan it and see this board. |
| `close` | 離開大螢幕模式 | Exit big-screen mode |
| `nextUp` | 下一輪優先上場 | Up next |
| `qrLabel` | 這個看板的 QR code | QR code for this live board |
| `qrNote` | 掃描後用手機看 | Scan to view on your phone |

`matchStage.liveShare.privacyBody` 修改（只在「已完成場次的比分，但看不到強度分數。」之後加一句）：

| 語系 | 新增的句子 |
|---|---|
| zh-TW | 看板的大螢幕模式會顯示 QR code，現場的人掃描就能拿到連結。 |
| en | Big-screen mode shows a QR code, so anyone at the venue can scan it to get the link. |

**新增翻譯用語**（合併時追加到 `docs/i18n-runbook-l1-l9.md`「術語表」）：

| 中文 | English | 備註 |
|---|---|---|
| 大螢幕模式 | big-screen mode | 即時看板放在場邊電視或平板的版面 |

## 既有測試

不修改既有斷言。

## Risks

- [Risk] 電視內建瀏覽器差異大 → Mitigation：不支援全螢幕、常亮時照常顯示；請使用者以實機確認。
- [Risk] 名字過長被截斷 → Mitigation：掃 QR code 後手機上看得到全名。
- [Risk] QR code 太小掃不到 → Mitigation：E2E 檢查邊長至少 120px；實際掃描距離請使用者確認。
