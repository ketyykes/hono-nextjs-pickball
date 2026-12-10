# Specification: backend-database

## ADDED Requirements

### Requirement: 看板分享資料表由 migration 建立

`hono-pickball/src/db/schema.ts` SHALL 以 drizzle `sqliteTable` 定義 `matchmaker_live_shares`（遵循 `user-data-sync`「使用者資料表的命名與欄位慣例」）：`user_id text` 為主鍵，以 foreign key 參照 `user.id` 並 `on delete cascade`；`token_hash text not null` 且 unique；`version integer not null`（每次建立加 1）；`created_at`、`expires_at`、`updated_at` 皆為 `timestamp_ms` 且 not null。SQL migration SHALL 由 `pnpm --filter ./hono-pickball db:generate --name matchmaker_live_shares` 產生、不得手改，再執行一次 MUST 不產生新檔。`USER_DATA_TABLES` MUST 含此表。

#### Scenario: 看板分享資料表可寫入並讀回

- **GIVEN** 測試用 D1 已套用全部 migration，且已有一位使用者
- **WHEN** 以 SQL 對 `matchmaker_live_shares` 插入一列後讀回
- **THEN** 讀回的各欄位與寫入值相同
- **驗收**：`hono-pickball/test/live-share-schema.test.ts`，it 名稱「matchmaker_live_shares 可由 migration 建立並寫入讀回」

#### Scenario: 看板分享資料表每位使用者只有一列

- **GIVEN** 使用者 A 已有一列
- **WHEN** 再為 A 插入一列（不同 `token_hash`），以及為使用者 B 插入一列
- **THEN** A 的第二次插入失敗（PRIMARY KEY／UNIQUE constraint）；B 的插入成功
- **驗收**：`hono-pickball/test/live-share-schema.test.ts`，it 名稱「matchmaker_live_shares 每位使用者只能有一列」

#### Scenario: 看板分享資料表的雜湊不可重複

- **GIVEN** 使用者 A 的列 `token_hash` 為 H
- **WHEN** 以 `token_hash` 為 H 為使用者 B 插入一列
- **THEN** 插入失敗（UNIQUE constraint）
- **驗收**：`hono-pickball/test/live-share-schema.test.ts`，it 名稱「matchmaker_live_shares 的 token_hash 不可重複」

#### Scenario: 刪除使用者時連帶刪除其看板分享

- **GIVEN** 某使用者在 `matchmaker_live_shares` 有一列
- **WHEN** 刪除該使用者
- **THEN** `matchmaker_live_shares` 中該 `user_id` 的筆數為 0
- **驗收**：`hono-pickball/test/live-share-schema.test.ts`，it 名稱「刪除使用者時其 matchmaker_live_shares 一併刪除」

#### Scenario: 看板分享資料表列入 USER_DATA_TABLES

- **GIVEN** 測試用 D1 已套用全部 migration
- **WHEN** 執行使用者資料表的雙向比對與欄位慣例檢查
- **THEN** `USER_DATA_TABLES` 含 `matchmaker_live_shares` 且恰為 auth 以外的所有資料表；該表符合 `user_id`、`version`、`updated_at` 的慣例
- **驗收**：`hono-pickball/test/user-data-tables.test.ts`，it 名稱「USER_DATA_TABLES 恰為 auth 以外的所有資料表」與「每張使用者資料表皆有 user_id、version 與 updated_at 且 user_id 參照 user 並 cascade」
