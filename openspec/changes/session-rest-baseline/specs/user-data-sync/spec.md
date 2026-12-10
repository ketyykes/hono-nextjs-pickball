# Specification: user-data-sync

## ADDED Requirements

### Requirement: 開新球聚端點納入預期帳號守衛與版本下限

`POST /api/matchmaker/new-session` 是使用者資料路由，MUST 受 `requireExpectedUser` 保護；`hono-pickball/test/expected-user-guard.test.ts` 的樣本表 MUST 補此端點，列舉出的使用者資料路由由 16 條變為 17 條。此端點刪除回合與分槽，屬「刪除後重建的使用者資料版本不得重複」的刪除路徑：版本下限 MUST 在同一個 batch、刪除之前提高。開新球聚之後，以舊版本寫入回合、分槽或參賽者 MUST 回 409；以版本 0 重建的回合，版本 MUST 大於開新球聚前。

#### Scenario: 守衛樣本表含開新球聚端點

- **WHEN** 以 `app.routes` 列舉使用者資料路由並與樣本表比對
- **THEN** 列舉結果含 `POST /api/matchmaker/new-session`，與樣本表的鍵完全一致，共 17 條
- **驗收**：`hono-pickball/test/expected-user-guard.test.ts`，it 名稱「列舉出的使用者資料路由恰與守衛樣本表一致」

#### Scenario: 開新球聚端點在預期帳號不符時回 401 且資料不變

- **GIVEN** A 已登入，A、B 各有名單、回合與分槽
- **WHEN** 以 A 的 session、`X-Expected-User-Id` 為 B 呼叫 `POST /api/matchmaker/new-session`
- **THEN** 回 `401 { "error": "ACCOUNT_MISMATCH" }`；A、B 的資料皆不變
- **驗收**：`hono-pickball/test/expected-user-guard.test.ts`，it 名稱「每條使用者資料路由在預期帳號與 session 不符時皆回 401 ACCOUNT_MISMATCH 且資料不變」

#### Scenario: 開新球聚後持舊版本的寫入回 409

- **GIVEN** 使用者有回合 R1（version v）、分槽 S（version s）、參賽者 P（version p）
- **WHEN** 呼叫 `POST /api/matchmaker/new-session`，再以 version v PUT 回合、以 version s PUT 分槽 S、以 version p PUT 參賽者 P，最後以 version 0 PUT 新回合 R2
- **THEN** 三個舊版本寫入皆回 `409`；R2 的 version 大於 v
- **驗收**：`hono-pickball/test/matchmaker-new-session.test.ts`，it 名稱「開新球聚後持舊版本的回合、分槽與參賽者寫入皆回 409，重建的回合版本大於開新球聚前」
