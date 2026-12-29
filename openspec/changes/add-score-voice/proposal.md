# Proposal: add-score-voice

## Why

匹克球每一球開打前都要報分，雙打還是三個數字，發球權一換順序就反過來，新手最常忘的就是這個。2026-12-29 搜尋時，[PickleMate](https://apps.apple.com/us/app/picklemate/id6760269168)、[Pickleball Pro Scorekeeper](https://apps.apple.com/app/id6745531293)、[Pickleball Score Tracker](https://apps.apple.com/us/app/id6449199491) 等至少 5 款 App 都以「每球後念出比分」為主打，部分要付費（依開發者自己的說明，未驗證；沒有使用人數）。瀏覽器內建的語音就能做到，本站的計分板還沒有。

## What Changes

- 計分板加上「語音報分」開關，預設關閉。開啟後先念目前的比分，之後每一球都念下一球該怎麼報；比賽結束時念出勝方與比分。
- 工具總覽的說明與計分板的分享預覽圖提到這項功能。

沒有 **BREAKING** 變更，不新增相依，不改後端與計分規則。

不做：用說話來記分（各瀏覽器支援不一，且要麥克風權限）；選擇聲音或語速；念出球員姓名；記住開關狀態。

## Capabilities

### New Capabilities

（無）

### Modified Capabilities

- `scoreboard`：ADDED「語音報分」、「語音報分按鈕的位置」
- `pickleball-guide-page`：MODIFIED「互動行為由三支 hooks 提供且各有 smoke test」（只在歸屬清單加上 `useScoreVoice`；守門測試讀主規格，所以本 change 內一併同步主規格的清單）

## Impact

以下路徑皆在 `nextjs-pickball/` 下。

- **新增**：`lib/scoreboard/score-call.ts`、`hooks/useScoreVoice.ts`
- **修改**：`components/scoreboard/Scoreboard.tsx`、`messages/{zh-TW,en}.json`（`scoreboard.voice`、`tools.scoreboard.text`）、`i18n/share-images.generated.json`、`public/share/scoreboard-{zh-TW,en}.jpg`、`CLAUDE.md`
- **測試**：新增 `lib/scoreboard/score-call.test.ts`、`components/scoreboard/Scoreboard.voice.test.tsx`、`tests/e2e/i18n/scoreboard-voice.spec.ts`
- **不動**：計分規則、設定列與操作列、錄影、後端、核心套件
