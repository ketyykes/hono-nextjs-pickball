# Overview: add-score-voice

## Scope

計分板把比分念出來。

**Size**: small — 一支純函式、一個 hook 與一顆按鈕
**Frontend involved**: yes
**DB schema touched**: no
**Data migration**: no
**Cross-component flow**: no

---

## What Changes

- 新增「語音報分」

---

## Architecture

```
ScoreboardState -> scoreCallNumbers -> useScoreVoice -> window.speechSynthesis
```
