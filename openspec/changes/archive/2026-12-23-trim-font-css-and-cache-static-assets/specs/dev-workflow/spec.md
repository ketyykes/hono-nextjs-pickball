# Specification: dev-workflow

## ADDED Requirements

### Requirement: 帶雜湊的建置檔以長效快取回應

`nextjs-pickball/public/_headers` SHALL 對 `/_next/static/*` 設定 `Cache-Control: public,max-age=31536000,immutable`，使回訪時不必逐檔重新驗證。長效快取 SHALL NOT 套用到其他路徑：`public/` 的檔案（如 `icon.svg`）檔名不帶雜湊，內容更新後網址不變；HTML 與 API 由 Worker 產生。

規則 SHALL 寫在 `_headers`，不寫在 `next.config.ts` 的 `headers`：Workers 靜態資源在 Worker 之前回應，後者不會套用。dev server 與 E2E 不經過 Workers 靜態資源，實際標頭 MUST 以 `preview` 確認。`nextjs-pickball/CLAUDE.md` 的部署節 SHALL 記載此規則與確認方式。

#### Scenario: 帶雜湊的建置檔設為一年不變

- **WHEN** 讀取 `nextjs-pickball/public/_headers`
- **THEN** `/_next/static/*` 的 `Cache-Control` 為 `public,max-age=31536000,immutable`
- **驗收**：`nextjs-pickball/static-asset-headers.test.ts`，it 名稱「帶雜湊的建置檔設為快取一年且不重新驗證」

#### Scenario: 長效快取不套用到其他路徑

- **WHEN** 列出 `nextjs-pickball/public/_headers` 中所有設定 `Cache-Control` 的規則（不論值為何）
- **THEN** 只有 `/_next/static/*` 一條，值為 `public,max-age=31536000,immutable`
- **驗收**：`nextjs-pickball/static-asset-headers.test.ts`，it 名稱「長效快取只套用到 /_next/static/ 的檔案」

#### Scenario: preview 下只有帶雜湊的檔案為長效快取

- **GIVEN** 已執行 `pnpm --filter ./nextjs-pickball preview`
- **WHEN** 以 `curl` 請求首頁引用的 CSS、JS、woff2，以及 `/icon.svg`、`/`、`/en` 與不存在的 `/_next/static/chunks/does-not-exist.js`
- **THEN** 前三類皆為 200 且 `Cache-Control` 為 `public,max-age=31536000,immutable`；其餘四個的 `Cache-Control` 都不含 `immutable`，且不存在的檔案不是 200；每一個請求都取得 HTTP 狀態行
- **驗收**：tasks.md 指令驗收 C2 紀錄

#### Scenario: CLAUDE.md 記載快取規則與確認方式

- **WHEN** 閱讀 `nextjs-pickball/CLAUDE.md` 的「Cloudflare Workers 部署（OpenNext）」
- **THEN** 有一條寫明 `public/_headers` 只對 `/_next/static/*` 設長效快取、不得擴及 `public/` 其他檔案，並附以 `curl` 在 `preview` 確認的方式
- **驗收**：tasks.md 指令驗收 C4 紀錄
