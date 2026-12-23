# Design: add-home-screen-icon

## Context

- 站上只有 `/icon.svg`（透明底）。分享預覽圖已有以 Playwright 產圖、commit 產物的作法。

## Goals

- 主畫面上一眼認得出來。

## Non-Goals

見 proposal「不做」。

## Decisions

### D1：深藍底加既有的球

與分享預覽圖同一組顏色（`#0f172a`）。圖示不留圓角，由系統裁切；球四周留白，裁成圓形也不會切到。

### D2：不宣告網頁 App

`appleWebApp.capable` 明確設為 `false`。Next.js 在省略時預設為 `true`，會輸出 `mobile-web-app-capable`，讓 iOS 26 以前的 iPhone 也改以網頁 App 開啟，訪客看不到原本的名單。

### D3：英文名稱用 Pickleball

主畫面圖示下方約能顯示十多個英文字母，「Pickleball Guide」會被截斷。

## 文案

| key | zh-TW | en |
|---|---|---|
| `site.homeScreenName` | 匹克球指南 | Pickleball |

沒有新術語。

## Risks

- [Risk] 各手機選用圖示的規則不同 → Mitigation：保留 `/icon.svg`；iPhone 與 Android 各請使用者實機確認一次。
