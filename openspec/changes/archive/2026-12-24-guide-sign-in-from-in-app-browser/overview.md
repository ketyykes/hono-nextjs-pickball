# Overview: guide-sign-in-from-in-app-browser

## Scope

在 App 內建瀏覽器開啟登入頁時，引導使用者改用手機的瀏覽器。

**Size**: small — 一個判斷函式與一段提示
**Frontend involved**: yes
**DB schema touched**: no
**Data migration**: no
**Cross-component flow**: no

---

## What Changes

- 登入頁新增提示與開啟連結

---

## Architecture

```
navigator.userAgent -> detectInAppBrowser -> LoginForm -> InAppBrowserNotice
```
