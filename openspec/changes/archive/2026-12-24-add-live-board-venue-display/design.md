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
- 進出全螢幕都有轉場，因此以 `closed`／`entering`／`entered` 記錄這一次走到哪裡：轉場完成時若已關閉就立即離開；尚未進入前收到的離開通知屬於上一次，略過。
- 使用者以瀏覽器方式離開全螢幕（按 Esc）時，一併離開大螢幕模式；離開大螢幕模式或看板失效時，也離開全螢幕。
- 顯示期間持有 `holdScreenWakeLock()`。不提供開關，畫面與文案都不宣稱螢幕不會關。

不使用 `hooks/useFullscreen`：它只有切換，這裡需要「進入一次、跟著關閉」。

### D3：版面

`lib/live-board/display-layout.ts` 的 `displayLayout(courtCount)` 回傳欄數與字級：

字級一律為 `max(16px, min(<高>, <寬>))`：

| 場地數 | 橫放欄數 | 橫放字級 | 直放欄數 | 直放字級 |
|---|---|---|---|---|
| 0～1 | 1 | 6vh, 3.6vw | 1 | 4.5vh, 6vw |
| 2 | 2 | 5vh, 2.8vw | 2 | 4vh, 3vw |
| 3～4 | 2 | 3.6vh, 2.4vw | 2 | 2.6vh, 3vw |
| 5～6 | 3 | 3.2vh, 1.9vw | 2 | 2vh, 3vw |
| 7 以上 | 4 | 3vh, 1.7vw | 2 | 1.5vh, 3vw |

場地卡的尺寸都以 `em` 計算。橫放時左邊是場地、右邊是休息名單、優先上場與 QR code；直放時改為上下排，名單與 QR code 並排在下方，QR code 才不會落在畫面外。內容真的放不下時整個畫面可以捲動，不裁掉名字。場地內的名字太長時換行，最多兩行。場地內的名字有色塊，休息與優先上場的名單只用文字：初版也用色塊，12 位休息的人就把 QR code 擠出 1280×720。

下一輪只列 `play`（優先上場）的層。人多場地少時常常沒有整層都排得進的人（12 人 1 面雙打的前 6 輪有 4 輪如此），這時改列第一個 `partial` 層，標題為「下一輪可能上場」。其餘層站遠了用不到，手機上仍看得到完整預估。

不顯示「你是哪一位」的個人標示，那是裝置持有人的資訊。

### D4：QR code

內容以 `liveBoardUrl` 組成（`origin + pathname + 分享碼`），不含查詢字串：社群 App 開啟連結時加上的 `fbclid` 是個人點擊的追蹤碼。沿用 `LiveShareQr`，把寫死的翻譯改成 `label` 參數，另加 `className` 調整大小。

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
| `nextUpPartial` | 下一輪可能上場 | May play next round |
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
- [Risk] 名字超過兩行仍會截斷 → Mitigation：掃 QR code 後手機上看得到全名。
- [Risk] QR code 太小掃不到 → Mitigation：E2E 檢查邊長至少 120px；實際掃描距離請使用者確認。

### 審查處置

獨立審查（opus）1 critical、4 warning、9 suggestion。

- 修正：全螢幕轉場未完成就離開會留在全螢幕，以及上一次的離開通知關掉新開的對話框（critical）；沒有優先上場的人時改列可能上場的人；QR code 不帶查詢字串；補 `match-stage` 的 delta；直放版面與字級；鎖住背景捲動；方法不回傳 Promise 時不出錯；長名字改為換行；E2E 先確認內容存在，再檢查截斷、留白、直放與 767／768 門檻；補按 Esc 與釋放常亮的斷言；直放時 QR code 留在畫面內；proposal 的敘述與來源；`CLAUDE.md` 多餘空格；註解改為「直放的手機」。
- 維持：橫放的手機寬度超過 768px 也看得到按鈕，功能可用、內容多時可捲動。
