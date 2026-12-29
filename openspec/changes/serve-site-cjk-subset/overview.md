# Overview: serve-site-cjk-subset

## Scope

讓中文版每一頁只下載一個 333 KB 的中文字型檔。

**Size**: medium — 一支腳本、兩個字型檔與一條匯入
**Frontend involved**: yes
**DB schema touched**: no
**Data migration**: no
**Cross-component flow**: no

---

## What Changes

- 本站用字的字型與產生腳本

---

## Architecture

```
messages/zh-TW.json + data/ -> scripts/site-font-chars.ts -> scripts/build-site-fonts.mjs（手動執行）
                                                        -> app/site-fonts/*.woff2 + site-fonts.css
app/fonts.ts：套件的 @font-face -> site-fonts.css（後宣告，優先）
```
