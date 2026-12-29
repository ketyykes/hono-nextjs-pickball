# Overview: add-court-sign-maker

## Scope

選幾個選項就能列印的臨打排隊告示。

**Size**: small — 一個頁面、一個元件、一段列印樣式與兩個入口
**Frontend involved**: yes
**DB schema touched**: no
**Data migration**: no
**Cross-component flow**: no

---

## What Changes

- 新增 `/court-sign`
- 開團文產生器與工具總覽的入口

---

## Architecture

```
/court-sign page (server) -> PageQrCode -> CourtSign (client) -> PrintButton
/signup-post -> /court-sign <- /tools          紙上的 QR code -> /open-play
```
