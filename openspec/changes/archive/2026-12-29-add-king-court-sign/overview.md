# Overview: add-king-court-sign

## Scope

臨打告示多一種升降場的版本。

**Size**: small — 一個選項
**Frontend involved**: yes
**DB schema touched**: no
**Data migration**: no
**Cross-component flow**: no

---

## What Changes

- 「打完怎麼換人」由兩種變三種

---

## Architecture

```
/court-sign page（兩組網址與 QR code） -> CourtSign -> 依選項顯示告示
```
