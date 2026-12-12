# Specification: user-data-sync

## ADDED Requirements

### Requirement: 看板分享端點納入預期帳號守衛，公開看板端點不屬使用者資料路由

`GET`、`POST`、`DELETE /api/matchmaker/live-share` 是使用者資料路由，MUST 受 `requireExpectedUser` 保護；`hono-pickball/test/expected-user-guard.test.ts` 的樣本表 MUST 補這三條（測試帳號預先各有一列分享，使被放行的請求能改變或回傳資料），列舉出的使用者資料路由由 17 條變為 20 條。`POST /api/live-board` 不需登入、以分享碼而非 `c.var.user.id` 決定讀取對象，是「使用者資料 API 的路由、授權與停用閘門」與「使用者資料請求的預期帳號守衛」的唯一例外：MUST 列入該測試的非使用者資料路徑，且只能讀取、SHALL NOT 寫入任何資料表。

#### Scenario: 守衛樣本表含看板分享端點且不含公開看板端點

- **WHEN** 以 `app.routes` 列舉使用者資料路由並與樣本表比對
- **THEN** 列舉結果含 `GET`、`POST`、`DELETE /api/matchmaker/live-share`，不含 `POST /api/live-board`，與樣本表的鍵完全一致，共 20 條
- **驗收**：`hono-pickball/test/expected-user-guard.test.ts`，it 名稱「列舉出的使用者資料路由恰與守衛樣本表一致」

#### Scenario: 看板分享端點在預期帳號不符時回 401 且資料不變

- **GIVEN** A、B 皆已登入，各有名單、回合、分槽與一列分享
- **WHEN** 以 B 的 session、`X-Expected-User-Id` 為 A（及其他不符的值）呼叫三個分享端點
- **THEN** 皆回 `401 { "error": "ACCOUNT_MISMATCH" }`；`USER_DATA_TABLES`（含 `matchmaker_live_shares`）中 A、B 的列皆不變
- **驗收**：`hono-pickball/test/expected-user-guard.test.ts`，it 名稱「每條使用者資料路由在預期帳號與 session 不符時皆回 401 ACCOUNT_MISMATCH 且資料不變」
