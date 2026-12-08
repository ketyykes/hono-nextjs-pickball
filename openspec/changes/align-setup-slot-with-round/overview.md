# Overview: align-setup-slot-with-round

## Scope

主持人點進某場計分板但一球未打，回對戰頁改了本輪的目標分數或計分方式，再進同一場時改為採用新的設定。已開打的場次不受影響。依賴 `add-round-scoring-mode`，須在它合併封存後才開始。

**Size**: small — 2 個 capability 各 1 條新增；修改 3 條（match-stage 2 條、round-lifecycle 1 條），各只改一句；只動前端 3 個產品檔，tasks 約 20 項。
**Frontend involved**: yes — 沒有新畫面或新文案，只有進入計分板後看到的設定值不同；雲端對齊失敗時顯示既有的錯誤提示。
**DB schema touched**: no
**Data migration**: no
**Cross-component flow**: no — 雲端入口多一段「讀回分槽、帶版本寫入」，仍是前端對既有 API 的同步呼叫。

---

## What Changes

- 新增純函式 `alignSetupSlot`：槽仍為 `setup` 且目標分數或計分方式與本輪不同時，以本輪的值重建初始狀態，保留先發球方、球員顯示資訊、場地編號。
- 本機：`ensureMatchSlot` 已有條目時先對齊再回傳。
- 雲端：建立分槽回 409 時，讀回分槽、需要就帶版本寫入對齊後的內容，完成後才導向；失敗時不導向並提示。

Before / after 對照：

```
情境: 進第一場計分板(未打球) -> 返回 -> 本輪改為 15 分、落地得分 -> 再進第一場

=== Before ===
對戰頁:   本輪 15 分 / 落地得分
計分板:   本輪 11 分制 (發球得分)        <- 與對戰頁不一致

=== After ===
對戰頁:   本輪 15 分 / 落地得分
計分板:   本輪落地 15 分制               <- 進入時對齊
          先發球方維持先前選的那一方

已開打的場次 (打過至少一球): Before / After 都原樣保留
```

---

## Architecture

進入計分板時的流程（左為本機，右為雲端）。

```
           CourtCard 按下「進入計分板 / 繼續計分」
                         │
          buildMatchSlotSeed(round, match, players)
                         │
        ┌────────────────┴─────────────────┐
     本機模式                           雲端模式
        │                                  │
 ensureMatchSlot(seed)          ensureRemoteMatchSlot(userId, seed)
        │                                  │
   已有條目?                      ① PUT slot (version 0)
   ├─ 否: 寫入 seed               ├─ ok ──────────────► ready
   └─ 是: alignSetupSlot          ├─ 401 ─────────────► unauthorized
        ├─ null: 原樣保留         ├─ 其他失敗 ─────────► failed
        └─ 對齊: 寫回             └─ 409: ② GET slot
        │                              ├─ 不存在 ──────► ready
        ▼                              ├─ alignSetupSlot = null ► ready
   Link 導向                           └─ 需對齊: ③ PUT (讀回的 version)
                                            ├─ ok / 409 ► ready
                                            └─ 失敗 ────► failed
                                           │
                              ready 才導向；否則顯示既有錯誤提示

 alignSetupSlot(existing, seed)
   status != "setup"                      -> null
   targetScore、scoringMode 皆相同        -> null
   否則: 兩項換成本輪的值後 RESET 重建    -> 對齊後的槽
```

---

## Task Tree

各組的依賴關係（A 本機對齊 → B 雲端入口 → C E2E）。

```
1. 對齊與查證 (leader)
2. 本機: alignSetupSlot 與 ensureMatchSlot (A)
├── 2.1 RED  對齊 / 保留 / 不重寫 / 回傳 null
└── 2.2 GREEN
3. 雲端: ensureRemoteMatchSlot (B)        depends on 2
├── 3.1 RED  骨架 + 六個流程情境
└── 3.2 GREEN
4. 雲端: CourtCard 改用新流程 (B)          depends on 3
5. E2E 撰寫 (C)                            depends on 4
6. 驗收                                    depends on 5
```

---

## Cross-Cutting Impact

| File / module | Change kind | Risk |
|---------------|-------------|------|
| `nextjs-pickball/lib/matchmaker/scoreboard-binding.ts` | modify（新增 `alignSetupSlot`、`ensureMatchSlot` 改用） | medium |
| `nextjs-pickball/lib/matchmaker/remote-slot-entry.ts` | add | medium |
| `nextjs-pickball/components/matchmaker/CourtCard.tsx` | modify（雲端入口） | medium |
| `nextjs-pickball/lib/matchmaker/scoreboard-binding.test.ts`、`components/matchmaker/CourtCard.test.tsx` | modify（新增 it、補替身） | low |
| `nextjs-pickball/lib/matchmaker/remote-slot-entry.test.ts` | add | low |
| `nextjs-pickball/tests/e2e/specs/scoreboard-binding.spec.ts`、`tests/e2e/user-data/round-sync.spec.ts` | modify（各新增 1 個 test） | low |
| `hono-pickball/**`、`packages/pickball-core/**`、`messages/*.json` | 不改 | — |
