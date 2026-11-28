# Design: add-skills-and-levels-guide

## Context

- 首頁 `/`（`nextjs-pickball/app/page.tsx`）是純組合檔：Hero → TocBar → Part 01（5 段）→ Part 02（5 段）→ Conclusion。每段用共用 `Section`（錨點 id、tag、h3、motion 淡入），list-driven 內容放 `data/guide/*.ts`。
- `tocItems.test.ts` 已守住「TOC id ↔ section 元件 `id="..."` 屬性」的跨檔耦合，新增錨點會自動被檢查。
- `app/emojiFree.test.ts` 以 AST 掃描 `app`、`components`、`data`、`lib`、`hooks` 的介面文字，攔截 emoji 與 ✓、✕、★；勾、叉要用 `lucide-react`（`emoji-free-ui` 規範）。
- 對戰分配機的強度分數（1.00～8.00）是零和的 Elo 分數，`match-rating` 明定「上層 UI SHALL NOT 將此分數標示為對外通用的技術等級」。`PlayerForm.tsx` 的 `RATING_PRESETS` 目前為「新手 1.00／中階 3.00／高階 5.00」，表單以 `mode: "add" | "edit"` 區分新增／編輯，位於 Dialog 內。
- 內容來源是使用者提供的文字與一張分級表圖片；分級表由圖片擷取成文字（不放圖、不註明出處）。

## Goals

- 首頁新增 Part 03，三段內容在手機與桌機都好讀
- 強度快速帶入的級別名稱與分級表一致，並在新增球員時提供分級表入口
- 守住既有規範：emoji-free、資料與元件分層、TOC 錨點耦合

## Non-Goals

- 不把術語加入 `/quiz`；不新增 navbar 項目或新路由
- 不改強度分數的數值、範圍、評分公式，也不讓分級表與強度分數互相換算
- 不新增共用元件、不改 `Section`／`ComparisonTable`／`TipCard` 的介面

## Decisions

### Decision: Part 03 放在 Part 02 之後，段落順序為術語 → 好習慣 → 分級

**Choice**：`PartDivider num="03" title="技術與實力進階"`，接在 `StarterSection` 後、`Conclusion` 前；三段依序為 `#shots`、`#habits`、`#levels`。

**Rationale**：閱讀動線為「懂規則 → 買裝備 → 練技術」；分級說明會用到 dink、drive、drop，術語必須先讀。Part 01、02 的編號不動。

**Alternatives considered**：
- 插在 Part 01 與 02 之間：Part 02 要改編號成 03，既有內容變動較大，收益不明顯。
- 另開 `/skills` 頁：navbar 多一項、入口分散；內容量不足以撐起獨立頁。

### Decision: 實力分級用單一份 grid 列表，不用 `ComparisonTable`

**Choice**：`SkillLevelsSection` 以 `<ol>` 呈現 10 級，每個 `<li>` 用 CSS grid：`sm` 以上為「級別｜分類名稱｜說明」三欄，看起來像表格；窄螢幕時級別與分類名稱並排在第一行，說明換到第二行並占滿寬度。同一份 markup，只靠 grid 欄位的響應式切換。

**Rationale**：說明文字長，375px 寬時三欄表格的說明欄只剩約 110px，每行三、四個字，難以閱讀；`ComparisonTable` 的容器是 `overflow-hidden`，硬塞會截斷。單一 markup 不需維護兩份版面。

**Alternatives considered**：
- `ComparisonTable`：桌機最像原圖，但窄螢幕不可讀，違反「375px 不需水平捲動」。
- 桌機表格＋手機卡片兩份 markup：要維護兩份、測試要分寬度，過度設計。

### Decision: 該做／不該做用兩欄列表，記號用 lucide `Check`／`X`

**Choice**：`PlayHabitsSection` 以兩個區塊（各有 `h4`「該做」「不該做」和一個 `<ul>`）呈現，`md` 以上並排、以下堆疊；每項前放 `Check`（`text-emerald-600`）或 `X`（`text-orange-500`，沿用 `TipCard` warn 的警示色），`aria-hidden`。結尾標語用既有 `HighlightBox`。

**Rationale**：兩組條目不是一對一對應（例如「該做 1」對應的是「不該做 2」），不適合用 `MythRow` 的一對一版面。圖示來源依 `emoji-free-ui`：通用記號用 lucide。

**Alternatives considered**：
- 沿用 ✅ ❌：違反 `emoji-free-ui`，`emojiFree.test.ts` 會擋下。
- `MythRow` 成對呈現：條目無一對一關係，硬配會扭曲內容。

### Decision: 擊球術語用卡片 grid

**Choice**：`ShotTermsSection` 以 `sm:grid-cols-2` 的卡片 grid 呈現，每張卡顯示英文名（`font-outfit` 粗體）、中文名、說明。

**Rationale**：10 則短內容，兩欄卡片比長列表好掃讀；英文名放大方便對照球友口語。

**Alternatives considered**：
- `<dl>` 單欄列表：資訊密度低、頁面更長。

### Decision: 快速帶入改名，名稱一致性以測試綁住

**Choice**：`RATING_PRESETS` 改為「新手 1.00／初中階 3.00／半職業 5.00」，數值不變。在 `PlayerForm.test.tsx` 加一則測試：讀 `skillLevels`，斷言每顆按鈕的級別名稱等於同分數那一級的分類名稱。

**Rationale**：兩邊名稱若漂移，主持人點連結對照時會困惑；用測試綁住，比在註解提醒可靠。

**Alternatives considered**：
- `RATING_PRESETS` 直接由 `skillLevels` 推導：matchmaker 元件反向依賴 `data/guide`，而且「挑哪三級當快速帶入」本身仍需寫死，省不了多少；測試綁住即可。
- 維持舊名：名稱衝突會直接被使用者看到。

### Decision: 分級表提示只在新增模式顯示，以新分頁開啟

**Choice**：`mode === "add"` 時，在快速帶入按鈕下方顯示 `<p className="text-xs text-muted-foreground">`，「實力分級表」為 `<a href="/#levels" target="_blank" rel="noopener noreferrer">`，連結內附 `<span className="sr-only">（另開分頁）</span>`。

**Rationale**：
- 新分頁：表單在 Dialog 內，原分頁跳轉會丟失輸入。用原生 `<a>`，不用 `next/link`——另開分頁不走 client-side navigation，`next/link` 沒有好處。
- 只在新增模式：既有球員的分數已由比賽校正，不該引導重填。
- 文案「估個起點，之後會依比賽勝負自動調整」：把分級表定位成估計初始值的參考，不宣稱分數等同級別，符合 `match-rating`。

**Alternatives considered**：
- 原分頁跳轉：會遺失表單。
- 編輯模式也顯示：會鼓勵覆蓋系統校正過的分數。

### Decision: 資料型別

**Choice**：

```ts
// shotTerms.ts
export interface ShotTerm { english: string; chinese: string; description: string }
export const shotTerms: readonly ShotTerm[]

// playHabits.ts
export interface PlayHabits { dos: readonly string[]; donts: readonly string[] }
export const playHabits: PlayHabits

// skillLevels.ts
export interface SkillLevel { level: string; name: string; description: string }
export const skillLevels: readonly SkillLevel[]
```

`level` 用字串（`"1.0"`…`"5.5+"`），因為「5.5+」不是數字；PlayerForm 的對應測試以 `score.toFixed(1)` 比對。

**Alternatives considered**：
- `level: number` 加 `plus: boolean`：只為一筆特例增加欄位，過度設計。

## 內容稿（實作以此為準）

一律照使用者原文（分級表為圖片逐字擷取），唯一改動是把「Kitchen」改為「廚房（Kitchen）」（Volley）或「廚房」（其餘），與既有指南用詞一致。實作 SHALL NOT 另行潤飾字句或標點。

### 擊球術語（`shotTerms`）

| english | chinese | description |
|---|---|---|
| Volley | 截擊 | 在球落地前直接擊球，但不得在廚房（Kitchen）內進行。 |
| Dink | 短吊球/丁克 | 一種輕柔的擊球，將球以弧線擊到對方的廚房，難以進攻。 |
| Drop Shot | 放短球/長丁克 | 從場地後方擊出一個軟球，落在對方廚房內，迫使對方上前。 |
| Lob | 高吊球 | 將球高高擊起，落在對方場地後方，通常用於防守或改變節奏。 |
| Smash | 扣殺 | 強力的空中擊球，通常在對方回球較高時使用。 |
| Drive | 平擊球 | 快速、平直的擊球，通常從場地後方發出，帶有進攻性。 |
| Third Shot Drop | 第三拍放短 | 發球方在比賽開始的第三拍（發球、回發球後）擊出一個落在對方廚房的軟球，用於轉守為攻。 |
| Groundstroke | 地面擊球 | 球落地後再擊球，通常是正手或反手擊球。 |
| Topspin | 上旋 | 擊球時使球向前旋轉，增加下壓效果。 |
| Backspin | 下旋 | 擊球時使球向後旋轉，減緩球速或改變彈跳方向。 |

### 該做與不該做（`playHabits`）

**dos**：
1. 及早向前移至廚房線，除了剛發球後
2. 使用輕柔的丁克球控制比賽
3. 使用手臂而非手腕揮拍
4. 將球拍舉胸前並隨時準備擊球
5. 專注於穩定性控制，而非單憑力量
6. 瞄準對手的弱側
7. 隨時半蹲保持低重心姿態
8. 發球與接發球要深
9. 腳步先到位，再採正確姿勢擊球並注意拍面
10. 注意截擊相關規範

**donts**：
1. 不要輕易把球打高給對方
2. 不要在底線停留太久，發球後稍等再進
3. 不要只依賴力量打球
4. 不要把球失誤起高後卻不後退防守
5. 不要擠壓搭檔的活動空間
6. 不要在身體太遠端擊球
7. 不要把球打向對手的強項
8. 不要讓身體保持直立與高重心
9. 不要忽略腳步與站位的重要性
10. 不要讓擊球點在身體後方

**標語**（元件內文字，非資料）：聰明打球。正確打球。掌握比賽。好習慣贏得分數。好態度贏得尊重。

### 實力分級（`skillLevels`）

| level | name | description |
|---|---|---|
| 1.0 | 新手 | 完全新手，無規則與擊球概念，需要從握拍、發球、基本規則開始教起。 |
| 1.5 | 新手 | 初步了解規則，能嘗試發球與揮拍，但擊球成功率不高，移動與站位混亂。 |
| 2.0 | 初學者 | 能穩定完成發球與回擊，但球速慢、控制差，不會刻意製造角度與落點。 |
| 2.5 | 入門級 | 可進行雙打來回、有初步擊球與走位概念，能參與基礎對打；開始理解簡單戰術（例如：上網）。 |
| 3.0 | 初中階 | 擁有穩定正手與反手，能控制球落點與球速，懂得 dink、小吊球的基本應用，能進行節奏變換。 |
| 3.5 | 中階 | 能進行快節奏對打與攻防轉換；開始有 drop shot 與攻擊挑球的穩定應用；雙打站位與分工漸趨成熟。 |
| 4.0 | 進階 | 可主導 dink、drive、drop 節奏，熟悉雙打站位策略與壓迫打法；可在中高強度比賽中穩定輸出表現。 |
| 4.5 | 菁英 | 可快速轉換攻防節奏，懂得預判與誘敵；球速快、命中率高；善用「站位壓迫」、「快手反應」與「擊球設局」。 |
| 5.0 | 半職業 | 技術與心理皆趨近職業級，打法穩定、戰術多變、極少失誤；在高等級比賽中可保持競爭力，具備全面控場與搭檔默契能力。 |
| 5.5+ | 職業選手 | 國際級或巡迴職業選手，具備極高的擊球速度、反應與預判能力；完全掌控比賽節奏與局勢；參與 APP/PPA/MLP 等巡迴賽事。 |

**DUPR 說明**（元件內文字；**非使用者原文**，是為「實力分級參考（自評用）」標題決定所補的說明，使用者可改寫）：本表為依技術特徵自評的參考。DUPR 是依實際比賽結果計算的動態評分（2.000～8.000），兩者是不同的系統。

### 段落標題

| id | Section tag | Section title |
|---|---|---|
| `shots` | 擊球術語 | 先聽懂球友在說什麼：十個常見擊球術語 |
| `habits` | 該做與不該做 | 好習慣比大力更能贏球 |
| `levels` | 實力分級 | 實力分級參考（自評用） |

TOC 標籤：擊球術語、好習慣、實力分級。

## Risks / Trade-offs

- [Risk] 主 repo 上 RED（測試 import 尚不存在的 `data/guide/*.ts`）會讓 tsc 失敗，Stop hook 會擋主 worktree → Mitigation：同一個 subagent 任務內完成 RED commit → GREEN，不在 RED 狀態停下 session。
- [Risk] 「半職業 5.00」對一般球團偏高，主持人可能誤以為 5 分是極少數人才有 → Mitigation：使用者已選擇對齊分級表；分數仍可手填，且提示說明之後會依勝負調整。
- [Risk] `/#levels` 錨點落點被 fixed 的 navbar＋TocBar 遮住標題 → Mitigation：沿用 `Section` 既有的 `scroll-mt`，與其他 TOC 錨點行為一致；E2E 只斷言標題可見，不在本 change 調整 scroll offset。
- [Risk] 分級內容由圖片人工擷取，可能有錯字 → Mitigation：內容稿已逐級對照圖片，`skillLevels.test.ts` 鎖住級別與名稱；說明文字以 review 把關。
- [Trade-off] `docs/prd.md` 4.1.3 仍寫「中階／高階」→ 它是已歸檔的歷史紀錄，不修改，`player-roster` 主 spec 已註明以 spec 為準。

## Migration Plan

無資料 migration：只改按鈕標籤與新增靜態內容，已儲存的 `rating` 值不變。依一般流程部署（先 hono-pickball 後 nextjs-pickball；本 change 不動後端，後端部署為無變更）。回滾即 revert 合併 commit。

## Open Questions

（無）
