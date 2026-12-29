# Design: add-score-voice

## Context

- 計分板鎖定在一個畫面高，不能捲動；設定列與操作列在 320～390 寬都沒有多餘的空間，換行會壓縮分數面板。
- 瀏覽器的 `speechSynthesis` 由系統發聲，不需要網路權限或相依套件；部分 App 內建瀏覽器沒有。

## Goals

- 不用看螢幕、不用記順序，就知道下一球怎麼報。

## Non-Goals

見 proposal「不做」。

## Decisions

### D1：念的是「下一球怎麼報」

依序為發球方、接球方，發球得分制雙打再加第幾位發球員，與報分練習、指南的教法相同。單打與落地得分制只有兩個數字。撤銷後念回正確的比分。

### D2：以歷史長度當作每一球的依據

單打換發而兩邊同分時，文字和上一球完全相同，只看文字會漏念。

### D3：每次載入都預設關閉

球場上突然出聲會嚇到人；iOS 又限制第一次出聲必須來自點擊，若記住「開啟」，重新整理後會變成開著卻沒有聲音。開啟時先念一次目前的比分，也讓使用者馬上確認音量。

### D4：按鈕放在第一個面板左側

以 `absolute` 疊在分數旁的空白處，不佔高度，不影響既有的零捲動規格。直式在畫面 1/4 高（第一個面板的中央），橫式在 1/2 高，都避開面板最上方的隊伍與球員姓名；一般與專注模式相同。按鈕有文字「語音報分」，圖示與底色表示開關，另有 `aria-pressed`。

### D5：只在還沒念完時取消

連續按得很快時要停掉舊的比分。沒在念時不呼叫 `cancel`，因為有些瀏覽器在取消後立刻發聲會漏掉那一句；真的打斷舊的那一句時，隔 0.1 秒再念新的，等待中又過一球就重新等。第一次開啟一定是立刻發聲，符合 iOS 的限制。

### D6：不支援時不顯示按鈕

伺服器端一律視為不支援，載入後才判斷，不會有不一致的警告。

### 審查處置（2026-12-29）

critical 2、warning 4、suggestion 6，全部處理：

- critical：橫式時按鈕蓋到球員姓名 → 依 D4 移到中央；E2E 沒有離開專注模式就改視窗大小 → 每個尺寸結束時離開。
- warning：打斷舊的報分時可能漏念 → D5；補上撤銷、被打斷、場次失效的測試；重疊檢查改以元素比對，加上較長的姓名與 844×390；tasks 於驗收時勾選。
- suggestion：分隔線、內距、錄影視窗、設定改變時會重念、說法更正、英文改寫，都已處理。
- 第二輪（critical 0、warning 1、suggestion 2，全部處理）：註明哪些測試加入即綠；等待中又過一球也保留間隔，並測試等待中關閉。

## 文案

| key | zh-TW | en |
|---|---|---|
| `scoreboard.voice.toggle` | 語音報分 | Call score |
| `scoreboard.voice.finished` | {winner, select, us {我方} other {對方}}獲勝，{winnerScore} 比 {loserScore} | {winner, select, us {We win} other {They win}}, {winnerScore} to {loserScore} |
| `tools.scoreboard.text` | 用手機計分，能念出比分，也能錄影並把比分顯示在影片上。 | Keep score on your phone. It can call the score aloud and record the match with the score in the video. |

## 新增翻譯用語（合併時追加到 `docs/i18n-runbook-l1-l9.md`「術語表」）

| 中文 | English |
|---|---|
| 語音報分（計分板） | call score（按鈕）／call the score aloud（說明） |

## Risks

- [Risk] 手機沒有對應語言的聲音時不會出聲；電腦版 Chrome 的部分聲音需要網路 → 開啟時先念一次，使用者會立刻發現，不另外顯示錯誤。
- [Risk] 直式專注模式展開錄影視窗時會蓋住這顆按鈕 → 錄影視窗可以收合或拖開，與其他按鈕相同。
- [Risk] 錄影時麥克風會收到報分的聲音；iPhone 錄影中的播放音量可能變小 → 不處理，列入真機確認。
