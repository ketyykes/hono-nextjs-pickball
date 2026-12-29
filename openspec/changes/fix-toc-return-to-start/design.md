# Design: fix-toc-return-to-start

## Context

- 平滑捲動進行中再呼叫一次 `scrollTo`，瀏覽器會放棄先前的目標。

## Goals

- 不論捲動進行到哪裡，回到首屏時目錄列都在開頭。

## Non-Goals

- 不改變判定目前段落的方式。

## Decisions

### D1：不判斷，一律捲回

`scrollTo` 到目前所在的位置沒有作用，不需要先判斷。首次載入時會多呼叫一次，目錄列本來就在開頭，看不出差別。

## 文案

沒有新增或修改。

## 新增翻譯用語（合併時追加到 `docs/i18n-runbook-l1-l9.md`「術語表」）

| 中文 | English |
|---|---|

（無）

## Risks

- 無
