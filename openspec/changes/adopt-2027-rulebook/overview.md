# Overview: adopt-2027-rulebook

## Scope

站上的規則說法統一採用 USA Pickleball 2027 年版規則書。

**Size**: small — 文案與一條爭議
**Frontend involved**: yes — 翻譯檔與爭議清單
**DB schema touched**: no
**Data migration**: no
**Cross-component flow**: no

---

## What Changes

- 沒有報分就發球：由「犯規」改為「回發球前喊停就重打，否則照算」
- 速查表版次改為 2027 年版；爭議頁新增一條

---

## Architecture

```
messages/{zh-TW,en}.json -> guide / cheatsheet / rulings pages
data/rulings.ts          -> /rulings (12 items)
```
