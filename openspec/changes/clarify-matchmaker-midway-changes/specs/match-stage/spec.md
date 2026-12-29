## ADDED Requirements

### Requirement: 說明中途人數變動的處理

工具總覽的對戰分配說明、對戰分配頁的描述，以及尚未產生回合時的說明，SHALL 寫明有人晚到或先走時，下一輪會跟著調整。尚未產生回合時的說明 SHALL 引導主揪把先走的人設為暫停，SHALL NOT 引導刪除。說法 MUST 與 `match-allocation` 的候選規則一致，SHALL NOT 宣稱會更動已開打的場次。

#### Scenario: 對戰分配頁的描述

- **WHEN** 分別以 `zh-TW` 與 `en` 產生 `/matchmaker` 的 metadata
- **THEN** 中文描述與定稿文字相同，含「有人晚到或先走，下一輪接著排」；英文為翻譯檔的對應文字
- **驗收**：`nextjs-pickball/app/[locale]/metadata.test.ts`，it 名稱「對戰分配五頁的 generateMetadata 依語系回傳頁面描述」

#### Scenario: 預覽圖與說明同步

- **WHEN** 比對對戰分配預覽圖產生時的文字與翻譯檔
- **THEN** 相同
- **驗收**：`nextjs-pickball/i18n/share-images.test.ts`，it 名稱「圖上的文字與目前的翻譯檔相同」
