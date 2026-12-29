# Overview: add-page-share-images

## Scope

每個公開頁與每種球友類型各有自己的分享預覽圖。

**Size**: medium — 一份清單、腳本擴充與 60 張圖
**Frontend involved**: yes
**DB schema touched**: no
**Data migration**: no
**Cross-component flow**: yes

---

## What Changes

- 各頁的 `og:image`、`twitter:image`

---

## Architecture

```
messages + i18n/share-images.ts -> scripts/build-share-images.mjs（手動執行）-> public/share/*.jpg
                                                                          -> share-images.generated.json -> 單元測試
i18n/share-images.ts -> pageMetadata -> openGraphFor -> 各頁的 og:image
```
