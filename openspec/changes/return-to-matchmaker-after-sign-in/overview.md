# Overview: return-to-matchmaker-after-sign-in

## Scope

由對戰分配頁登入後回到原頁。

**Size**: small — 一個純函式模組，三個元件各改一兩行
**Frontend involved**: yes
**DB schema touched**: no
**Data migration**: no
**Cross-component flow**: yes（登入入口 → 登入頁 → Google → 原頁）

---

## What Changes

- 登入頁網址的 `from` 參數

---

## Architecture

```
AccountEntry / IdleStorageNotice -> loginHref(path) -> /login?from=...
LoginForm -> loginReturnPath(search) -> router.replace / callbackURL
```
