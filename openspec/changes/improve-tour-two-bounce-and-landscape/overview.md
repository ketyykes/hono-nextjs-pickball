# Overview: improve-tour-two-bounce-and-landscape

## Scope

互動體驗的兩跳規則段落改成看得懂的側視球場，並可按一下看犯規的樣子。手機橫放時，六段的標題、圖與按鈕都不再被裁掉。直向手機的英文標題不再壓到左側進度條。

**Size**: medium — 只影響 1 個 capability，但改到六個 stage
**Frontend involved**: yes — 一段重做，其他五段只調整橫放版面，其中三段另調整標題內距
**DB schema touched**: no
**Data migration**: no
**Cross-component flow**: no — 同步的純函式與本地狀態

---

## What Changes

- 球、軌跡、落地標記都由同一個純函式計算
- 圖中以 1～4 編號，圖外列出四拍與一行說明
- 按鈕切換「正確打法」與「直接截擊回發球」
- 新的 `short:` 版面：高度 480px 以下且寬度 480px 以上
- 直向手機的英文標題改為兩行，不再壓到左側進度條

```
shot  who         ball before the shot   volley allowed?
----  ----------  ---------------------  ---------------
1     server      (serve)                -
2     receiver    must bounce            no
3     server      must bounce            no
4     receiver    may be in the air      yes
```

---

## UI Mockups

```
=== State 1: before ===
┌──────────────────────────────────────────────┐
│       The Two-Bounce Rule matters most       │
│                                              │
│        . - .          . - .                  │
│      .       .      .       .      o         │  ← no net, no
│    .           . .           . .             │    players, no text
│  ──────────────────────────────────────────  │
└──────────────────────────────────────────────┘

=== State 2: after, end of the animation ===
┌──────────────────────────────────────────────┐
│       The Two-Bounce Rule matters most       │
│                                              │
│  (1)(3)      . - ' ' - .         (4)    (2)  │
│    o  . '        |        ' .  *  o          │  * ball, in the air
│   /|\            |               /|\         │  | net
│  ──────( )───────┴────────────────────( )──  │  ( ) bounce marks
│  Server Bounce                Bounce Receiver│
│                                              │
│  1 Serve  2 Return  3 Third shot             │
│  4 Volley allowed                            │
│  The serve and the return must each bounce   │
│  before being hit. ...                       │
│       [What if you volley the return?]       │
└──────────────────────────────────────────────┘
              │ press               ▲ press again
              ▼                     │
=== State 3: early volley ===
┌──────────────────────────────────────────────┐
│       The Two-Bounce Rule matters most       │
│                                              │
│  (1)      [FAULT]                       (2)  │
│             o * . - ' ' - .              o   │  * ball stopped
│            /|\   |          ' .         /|\  │    before it bounces
│  ────────────────┴────────────────────( )──  │
│  Server                       Bounce Receiver│
│                                              │
│  The serving side volleyed the return        │
│  before it bounced: a fault ...              │
│        [Back to the legal rally]             │
└──────────────────────────────────────────────┘

=== State 4: phone landscape, before ===
┌──────────────────────────────────────────────┐
│ navbar  (title is hidden behind it)          │
├──────────────────────────────────────────────┤
│              ┌──────────────┐                │
│              │   diagram    │                │
│              └──────────────┘        [Skip]  │
└──────────────────────────────────────────────┘
   result line is below the fold, cannot scroll

=== State 5: phone landscape, after ===
┌──────────────────────────────────────────────┐
│ navbar                                       │
├──────────────────────────────────────────────┤
│   Title in               ┌────────────────┐  │
│   two lines              │    diagram     │  │
│                          │                │  │
│   caption / result       └────────────────┘  │
│   [button]                           [Skip]  │
└──────────────────────────────────────────────┘
```

---

## Architecture

```
useEnterAnimationProgress (duration, ease now optional per stage)
        │ progress 0..1
        ▼
useStageProgress ──► TwoBounceStage
                      │  source = early volley ? fixed point
                      │                        : progress or 1
                      ▼
                  twoBounceScene.ts   pure functions
                      ballPosition ──► ball + trail dots
                      markOpacity  ──► shots 1-4, bounces
                      serverX, receiverX

app/globals.css  @custom-variant short
        └──► class tokens in all six stages + TourSkipButton
```
