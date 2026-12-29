# Proposal: clarify-matchmaker-midway-changes

## Why

2026-12-29 查看同類排場 App 的使用者評論（[Dink!](https://apps.apple.com/us/app/dink-pickleball-round-robins/id6444626743)、[Pickleball Pro](https://play.google.com/store/apps/details?id=com.andrewrotert.pickleballpro)、[Round Robin Assistant](https://play.google.com/store/apps/details?id=se.perkodar.roundrobin&hl=en_US)），抱怨集中在三件事：有人晚到、早退或受傷時無法重排；關掉後進度不見；人數不整除時有人一直輪空。評論數量不多，只當方向參考。

本站的對戰分配本來就處理這三件事，但工具總覽、搜尋結果的描述與建立第一輪前的畫面都沒有提到，主揪不試就不知道。

## What Changes

- 工具總覽的說明、對戰分配頁的描述，以及建立第一輪前的說明，寫明有人晚到、先走或想休息時可以接著排。
- 重新產生對戰分配的分享預覽圖。

沒有 **BREAKING** 變更，不新增相依，不改任何行為。

不做：與其他 App 比較；改變分配的規則。

## Capabilities

### New Capabilities

（無）

### Modified Capabilities

- `match-stage`：ADDED「說明中途人數變動的處理」

## Impact

以下路徑皆在 `nextjs-pickball/` 下。

- **修改**：`messages/{zh-TW,en}.json`（3 個 key）、`i18n/share-images.generated.json`、`public/share/matchmaker-{zh-TW,en}.jpg`
- **測試**：更新 `app/[locale]/metadata.test.ts`
- **不動**：所有程式碼、後端、核心套件
