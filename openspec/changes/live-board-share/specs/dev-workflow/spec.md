# Specification: dev-workflow

## ADDED Requirements

### Requirement: 看板分享的遠端 migration 與公開端點驗收記載於 README

root `README.md`「正式站上線步驟」第 2 步的驗收 SHALL 更新為列出到含 `matchmaker_live_shares` 的那一個 migration（propose 時預期為 `0005`），並 SHALL 新增部署後的公開看板端點驗收：以 `curl` 對正式站 `POST /api/live-board` 送出格式正確但不存在的分享碼，MUST 回 404、body 為 `{"error":"LIVE_BOARD_UNAVAILABLE"}` 且帶 `cache-control: no-store`；回 500 代表遠端 migration 未套用。遠端 migration 只由使用者手動執行，coding agent SHALL NOT 執行；本 change SHALL NOT 新增任何 CF 側設定（無 rate limit binding、無 WAF 規則）。

#### Scenario: README 記載看板分享的遠端步驟

- **WHEN** 檢查 root `README.md` 的「正式站上線步驟」
- **THEN** 第 2 步的驗收列出到含 `matchmaker_live_shares` 的 migration 編號；另有一步含 `POST`、`/api/live-board`、`LIVE_BOARD_UNAVAILABLE`、`no-store` 與「回 500 代表遠端 migration 未套用」的說明；`git diff main -- hono-pickball/wrangler.jsonc` 為空
- **驗收**：tasks.md 指令驗收 C9 紀錄
