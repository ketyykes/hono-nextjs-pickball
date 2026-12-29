# Proposal: add-tournament-duration

## Why

辦小比賽最先要決定租幾面場、租多久。2026-12-29 搜尋時，[Scoreholio](https://docs.scoreholio.com/tournament/tournament-calculator)、[Pickleball.com](https://pickleball.com/docs/en/72000615596-how-to-determine-total-number-of-players-possible-using-simulator) 與 [Bounce](https://www.bounce.game/pickleball-round-robin-generator) 都有估算時間的功能；本站的賽程表只寫場數與輪數，主辦要自己算。沒有流量數字，因此不預估效果。

## What Changes

- 比賽賽程表頁的頁首加上「要打多久？」：選賽制、隊數、場地數與每場分鐘數，立即算出總場數與大約時間。
- 工具總覽的說明與賽程表的分享預覽圖提到可以估算時間。

沒有 **BREAKING** 變更，不新增相依，不改後端。

不做：季軍賽、暖身、頒獎與休息時間的估算；自動建議賽制；三戰兩勝的換算（選較長的每場時間）；儲存選項。

## Capabilities

### New Capabilities

（無）

### Modified Capabilities

- `tournament-schedules`：ADDED「比賽時間估算」

## Impact

以下路徑皆在 `nextjs-pickball/` 下。

- **新增**：`lib/tournament/duration.ts`、`components/tournament/DurationEstimator.tsx`
- **修改**：`app/[locale]/tournament/page.tsx`、`i18n/client-namespaces.ts`、`messages/{zh-TW,en}.json`（`tournamentDuration`、`tools.schedules.text`）、`i18n/share-images.generated.json`、`public/share/tournament-{zh-TW,en}.jpg`、`CLAUDE.md`
- **測試**：新增 `lib/tournament/duration.test.ts`、`components/tournament/DurationEstimator.test.tsx`；更新 `app/[locale]/tournament/page.test.tsx`、`tests/e2e/i18n/tournament.spec.ts`
- **不動**：賽程的產生、列印、隊伍抽籤頁、後端
