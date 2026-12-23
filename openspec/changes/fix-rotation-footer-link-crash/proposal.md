# Proposal: fix-rotation-footer-link-crash

## Why

雙打輪轉表頁尾的按鈕在伺服器元件內以 `Button asChild` 包站內 `Link`。前端 `CLAUDE.md` 明文禁止這種寫法：頁面載入後的 hydration 偶爾會拋出 `Slot failed to slot onto its children`。404 頁以前就發生過。加了錯誤頁之後，這個錯誤會讓整頁變成「這個頁面出了點問題」。

- 用同一寫法做的賽程表頁，在開發伺服器首次開啟時實際落到錯誤頁（2026-12-23）。
- 輪轉表頁以正式建置載入 198 次（含 CPU 降速 6 倍 50 次、網速 20～200KB/s 48 次）沒有重現。所以這次是修掉已知會偶發的寫法，不是修正線上已證實的故障。輪轉表頁尚未推送上線。

## What Changes

- 頁尾按鈕抽成 client 元件，外觀、文字與連結不變。
- 新增守門測試：`app/` 下沒有 `"use client"` 的檔案不得使用 `asChild`。

沒有 **BREAKING** 變更，不改文案。

## Capabilities

### New Capabilities

無。

### Modified Capabilities

- `doubles-rotation`：ADDED「輪轉表頁尾按鈕不使頁面出錯」

## Impact

以下路徑皆在 `nextjs-pickball/` 下。

- **新增**：`components/layout/NextStepButton.tsx`、`app/server-as-child.test.ts`
- **修改**：`app/[locale]/rotation/page.tsx`、`tests/e2e/i18n/rotation.spec.ts`（加 1 個 test）、`CLAUDE.md`（一句）
- **不動**：翻譯檔、`globals.css`、後端、核心套件
