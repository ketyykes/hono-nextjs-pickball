# Design: explain-separate-home-screen-data

## Context

- `lib/idle-storage-deletion.ts` 已能分辨使用 WebKit 的裝置與是否由主畫面開啟，參賽者頁已有同樣位置的閒置資料提示；兩者條件互斥（名單有無、是否由主畫面開啟）。

## Goals

- 讓人知道名單沒有不見，並知道怎麼搬過來。

## Non-Goals

見 proposal「不做」。

## Decisions

### D1：判定放在同一個模組

「會刪除閒置資料」與「主畫面資料分開」都取決於是不是 WebKit，規則相同、只差是否由主畫面開啟，所以共用同一份判定。

### D2：文案用「如果之前建過名單」

網頁 App 無法知道瀏覽器裡有沒有名單，第一次來的人也會看到，不能說成一定有。

### D3：匯入在前，登入在後

與閒置資料提示一致：登入連結等 session 回應才出現，放後面不會推動已顯示的連結。

## 文案

| key | zh-TW | en |
|---|---|---|
| `players.homeScreen.message` | 從主畫面開啟時，資料和瀏覽器分開保存。如果之前建過名單，它還在原本的瀏覽器裡，可以在那裡匯出備份，再到這裡匯入。 | When opened from the Home Screen, this site keeps its data separate from your browser. If you made a roster before, it is still in that browser. Export a backup there, then import it here. |
| `players.homeScreen.restore` | 匯入備份 | Import a backup |
| `players.homeScreen.signIn` | 登入看雲端名單 | Sign in for your cloud roster |

沒有新術語。

## Risks

- [Risk] 由主畫面開啟時的下載與選檔行為無法自動驗證 → Mitigation：列入 iPhone 實機確認。
- [Risk] 網頁 App 內以 Google 登入的來回未驗證 → Mitigation：導覽列本來就有同一個登入入口，風險沒有增加；一併列入實機確認。
