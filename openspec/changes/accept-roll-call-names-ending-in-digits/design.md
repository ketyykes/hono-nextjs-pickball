# Design: accept-roll-call-names-ending-in-digits

## Context

- `looksLikeName` 只要名字含任何數字就不採用；解析刻意不比對中文關鍵字，只靠結構判斷。
- 未採用的行會列在預覽的「未採用的行」，但名單上那位仍列為未到，且「未到者設為暫停」預設勾選。

## Goals

- 名字最後帶數字的人能被認出。

## Non-Goals

見 proposal「不做」。

## Decisions

### D1：只接受緊接在字母或漢字之後、位於最後的一或兩位數字

判斷「含數字」之前，先去掉符合 `([\p{L}\p{M}])[0-9０-９]{1,2}$` 的數字（不用 lookbehind：Safari 16.4 之前不支援，會讓整個模組載入失敗）；剩下的若仍有數字就照舊不採用。採用的姓名保留原本的數字。

| 寫法 | 結果 |
|---|---|
| `Amy2`、`小明02`、`小明２`、`Amy Chen2` | 採用 |
| `7號`、`小明2號`、`費用200`、`時間7-9`、`0912345678` | 不採用 |
| `Amy 3.5`、`Amy 2` | 不採用（空一格的數字可能是強度或備註） |
| `小明2（晚到）`、`小明2 晚到` | 採用，得到「小明2」（先剝除附註與截斷，再判定） |
| `Amy2 晚到`、`Amy2 late` | 不採用：英文名不在空白處截斷，數字落在中間；附註請用括號 |
| `王小明 3.5` | 維持現狀：漢字姓名在第一個空白截斷，得到「王小明」 |

**代價**：「場地3」「費用50」「球館B1」「小明x2」這類寫法若剛好寫成名單的一行，會被當成新名字；沒有編號的逐行模式比較容易遇到。沒有數字的說明（「面場地」）本來就會如此，而且新名字在確認前都會列出、可取消勾選。相較之下，漏認會把到場的人設為暫停。

**Alternatives considered**：不論位置都接受數字——時間與費用會變成名字；只在名單已有完全相同的名字時接受——解析要依賴名單，而且新朋友仍加不進來。

逐行模式（沒有編號）用同一條規則。

## 文案

| key | zh-TW | en |
|---|---|---|
| `players.rollCall.reasonNotName` | 不像姓名（含冒號或標點、數字沒有緊接在名字最後、數字超過兩位，或超過 {max} 個字） | Doesn't look like a name (has a colon or punctuation, has digits other than one or two directly after the name, or is over {max} characters) |
| `signupPost.hostHint` | 會排在第 1 位。只填名字，不要加標點；要加數字請緊接在最後（例如小明2），貼回點名時才認得。 | Takes spot 1. Use the name only, no punctuation. If you need a number, put it right at the end with no space (like Amy2) so roll call can recognize it. |
| `signupPost.nextStep` 的後半 | 名字後面直接寫標點，或數字超過兩位的人不會自動加入，確認前請看一下「未採用的行」。 | Names followed directly by punctuation or by more than two digits are not added, so check “Lines not used” before you confirm. |

## 既有測試

不修改既有斷言：現有樣本中含數字的行都不是「緊接在最後的一或兩位數字」。

## Risks

- [Risk] 說明文字被當成名字 → Mitigation：見 D1 的代價。

### 審查處置

獨立審查（opus）0 critical、4 warning、4 suggestion，全部處理：

- `nextStep` 中文「兩位以上」改為「超過兩位」；`reasonNotName` 與 `hostHint` 寫明要緊接在名字後面。
- 「接龍文字的解析」原本要求依舊規則表判定，補 MODIFIED；新規則寫明先剝除附註與截斷再判定。
- 測試補上 `Amy 2`（regression guard）、`小明2（晚到）`、`小明2 晚到`、`@Bob2` 與以組合符號結尾的名字。
- 註解、proposal 與「代價」不再宣稱費用與時間一定不會變成名字；`Amy2 晚到` 記為已知限制。
