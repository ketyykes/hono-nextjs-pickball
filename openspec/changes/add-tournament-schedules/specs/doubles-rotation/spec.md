## ADDED Requirements

### Requirement: 雙打輪轉表前往賽程表的入口

`/rotation` 與 `/en/rotation` 的頁尾 SHALL 說明固定搭檔、想分出名次時的去處，並提供前往 `/tournament` 的站內連結。

#### Scenario: 頁尾的賽程表連結

- **WHEN** 以 `zh-TW` 與 `en` 渲染輪轉表頁
- **THEN** 恰有一個指向 `/tournament` 的連結，文字為該語系的 `rotation.tournamentLink`，位於列印時隱藏的區塊內
- **驗收**：`nextjs-pickball/app/[locale]/rotation/page.tournament-link.test.tsx`，it 名稱「輪轉表頁尾提供前往比賽賽程表的連結」
