# Overview: add-score-call-challenge-link

## Scope

報分練習的分享連結讓朋友做同一組題目並比較題數。

**Size**: small — 一個網址格式、出題改用種子、兩個元件
**Frontend involved**: yes
**DB schema touched**: no
**Data migration**: no
**Cross-component flow**: no

---

## What Changes

- 計分題由種子決定
- 分享連結帶上種子與題數，開啟後比較成績

---

## Architecture

```
#c=<種子>-<題數> -> parseChallenge -> ScoreCallDrill（種子出題）-> ScoreCallResult（比較、再分享）
```
