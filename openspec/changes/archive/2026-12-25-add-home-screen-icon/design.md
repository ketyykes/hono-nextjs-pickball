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

`appleWebApp.capable` 明確設為 `false`。Next.js 在省略時預設為 `true`，會輸出 `mobile-web-app-capable`：Android Chrome 會改以獨立視窗開啟；iPhone 是否採用這個沒有前綴的標籤沒有查到依據，保守起見關閉。Next.js 另會輸出 `apple-mobile-web-app-status-bar-style`，值為預設外觀，且只在網頁 App 中有效，沒有副作用。

### D3：兩個名稱欄位

iPhone 取 `apple-mobile-web-app-title`；Android Chrome 沒有 manifest 時取 `application-name`，再沒有才用頁面標題，所以兩個都宣告同一個名稱。

### D4：英文名稱用 Pickleball

主畫面圖示下方約能顯示十多個英文字母，「Pickleball Guide」會被截斷。

## 文案

| key | zh-TW | en |
|---|---|---|
| `site.homeScreenName` | 匹克球指南 | Pickleball |

沒有新術語。

## Risks

- [Risk] 各手機選用圖示的規則不同，Android 可能選到透明底的 `/icon.svg` → Mitigation：iPhone 與 Android 各請使用者實機確認一次。
- [Risk] iOS 26 起照預設加到主畫面的訪客，第一次打開名單是空的 → Mitigation：既有情況，本 change 不主動推薦加到主畫面；另案在名單為空時說明。

### 審查處置（2026-12-24）

critical 0、warning 3、suggestion 5，全部處理：補上 Android 用的名稱；更正 iOS 26 的說明並列為已知限制；補回既有的圖示斷言；E2E 不限定 `head`；其餘為文件更正。
