# Design: add-roll-call-to-empty-stage

## Context

讀檔時 `pre-develop` 為 `18d8c19f`，主資料夾在 `change/add-next-step-and-live-share-entry`（`7c38f951`）；下列檔案在兩者之間沒有差異。行號以當時為準，apply 1.2 重新核對。路徑除另註明外皆在 `nextjs-pickball/` 下。

研究的 factCheck 逐條查證，全部仍成立：

| # | 項目 | 查證結果 |
|---|---|---|
| 1 | 空白狀態 | `components/matchmaker/EmptyStage.tsx`：`hasActivePlayers` 為 false 時只有連到 `/matchmaker/players` 的按鈕；props 只有 `hasActivePlayers`、`onGenerate`；唯一使用處是 `app/[locale]/matchmaker/page.tsx:356` |
| 2 | 點名對話框 | `RollCallDialog` 的 props 只有 `players`、`onApply`；觸發按鈕寫死 `variant="outline"`（:304）；確認時先呼叫 `onApply` 再關閉，沒有變更時確認鈕停用 |
| 3 | 套用邏輯 | `players/page.tsx:60-66` 的 `handleRollCallApply` 只有兩個迴圈 |
| 4 | 名單 store | 對戰頁的 `useRosterStore()` 已回傳 `addPlayer`，目前沒有取用 |
| 5 | 翻譯範圍 | `players`、`ui`、`matchmakerData` 都在 `CLIENT_NAMESPACES.matchmaker`，不必登記 |
| 6 | 點名後立刻產生 | `handleGenerate` → `createRound` 使用 render 當下的名單，同一個 handler 內新增後立刻產生會讀到舊名單，所以不自動產生 |
| 7 | 雲端的先後順序 | 名單每人一個佇列送 `PUT /api/matchmaker/players/:id`，回合另有佇列送 `PUT /api/matchmaker/round`；`hono-pickball/src/matchmaker/round-repository.ts` 的 `putRound` 不查名單，回合先到也會寫入 |
| 8 | 第一輪沒有休息結算 | 核心 `computeRestSettlements` 在沒有上一輪時回傳 `[]`，建立第一輪不會再對名單送 `PUT` |

其他查證：

| # | 項目 | 查證結果 |
|---|---|---|
| 9 | 對話框關閉後的焦點 | 讀 `@radix-ui/react-focus-scope` 1.1.9 與 `react-dialog` 1.1.16 原始碼：卸載時以 `setTimeout(0)` 派發關閉事件，`DialogContentModal` 先 `preventDefault()` 再 `triggerRef.current?.focus()`。觸發按鈕同時被移除時 ref 為 `null`，不會有人設定焦點，也不會搶走之後設定的焦點；焦點鎖定的監聽在卸載清理時已移除 |
| 10 | 同一次提交 | 點名的 `addPlayer`／`updatePlayer`（本機為 `dispatch`，雲端為 `setPlayers`）與 `setOpen(false)` 在同一個事件處理內，React 合併為一次提交：對話框直接移除，沒有關閉動畫 |
| 11 | 匯入限制 | 主 spec `data-transfer`「登入後匯入本機資料到雲端」：雲端已有資料時直接匯入回 409，只剩以 JSON 備份附加一途 |
| 12 | 匯入提示 | `LocalImportNotice` 只負責判斷本機有沒有可匯入資料，雲端條件由頁面決定；可直接重用 |
| 13 | 頁面位置 | `~/pickball-e2e-resume/pw166` 的 1280×720 截圖：匯出區、本輪設定、「產生本輪對戰」已佔滿第一個畫面，空白狀態在其下方 |
| 14 | 觸控高度 | `Button` 預設 `h-9`（36px）；主 spec 要求手機主要按鈕不小於 44px，空白狀態目前未達、也沒有測試涵蓋 |
| 15 | 既有測試 | 引用空白狀態者只有標題、「加入參賽者」「建立第一輪」與 `en.json` 的值；`messages/en-acceptance.test.ts:58` 要求英文說明含 `on the Players page` |
| 16 | 前面五個 change | delta 沒有與本 change 同名的 Requirement，也沒有修改「空白球場狀態」與「對戰頁與區段導覽依語系呈現」 |

## Goals

- 沒有名單的主揪不離開 `/matchmaker` 就能貼上接龍並建立第一輪。
- 兩頁的點名結果完全相同，邏輯只有一份。
- 鍵盤與螢幕報讀使用者確認後停在下一步，不會回到文件開頭。
- 登入者在這裡建立名單前，看得到「這台裝置有資料可匯入」。

## Non-Goals

- 不自動產生回合、不預填範例名單。
- 不改解析、比對、預設值、分配演算法、名單與回合 store、後端。
- 不在有可出場者、或「本輪沒有場次」（`EmptyMatches`）的畫面加入口；那時使用者需要的是參賽者頁的完整名單。
- 不處理按下「建立第一輪」之後的焦點（既有行為）。

## Decisions

### Decision D1：共用函式 `applyRollCallChanges`

**Choice**：加在 `lib/matchmaker/roll-call.ts` 檔尾：

```ts
/** 名單 store 中點名會用到的兩個操作。 */
export interface RollCallTarget {
	readonly updatePlayer: (id: string, patch: UpdatePlayerPatch) => void;
	readonly addPlayer: (input: AddPlayerInput) => void;
}

/**
 * 把點名的變更套用到名單。先套用全部狀態變更再新增：新名字的休息次數取新增當下出場中者的最小值，
 * 要等恢復出場與暫停都落定後算，才與預覽時的基準一致。
 * 呼叫端須在同一個事件處理內呼叫：本機只寫入一次，雲端每筆各走一個佇列。
 */
export function applyRollCallChanges({ updates, additions }: RollCallChanges, target: RollCallTarget): void {
	for (const { id, patch } of updates) target.updatePlayer(id, patch);
	for (const input of additions) target.addPlayer(input);
}
```

兩頁都改為：

```ts
function handleRollCallApply(changes: RollCallChanges) {
	applyRollCallChanges(changes, { updatePlayer, addPlayer });
}
```

參賽者頁原本的三行註解移到共用函式，頁面不再保留。

**Rationale**：順序是規則的一部分（新人的休息次數靠它），寫兩份會漂移。`roll-call.ts` 已匯入 `UpdatePlayerPatch`、`AddPlayerInput`，不增加相依。

**Alternatives considered**：
- 放進 `useRosterStore`（例如 `applyRollCall`）：要同時改本機、雲端與等待中三種實作與其測試，沒有好處。
- 對戰頁複製兩個迴圈：順序規則會有兩份。

### Decision D2：`RollCallDialog` 只多一個 `triggerVariant`

**Choice**：

```ts
interface RollCallDialogProps {
	players: Player[];
	onApply: (changes: RollCallChanges) => void;
	/** 觸發按鈕的樣式；空白球場以它為主要動作時用 default。 */
	triggerVariant?: "default" | "outline";
}
```

解構時預設 `"outline"`，觸發按鈕改為 `<Button variant={triggerVariant}>`。其他內容不動；參賽者頁不傳，外觀不變。

**Alternatives considered**：
- 改由外部傳入 `open` 與觸發元素：狀態要搬到兩個頁面，改動較大。
- 傳入 `triggerClassName`：呼叫端要自己組樣式，也不需要那麼大的彈性；44px 由外層容器處理（D3）。

### Decision D3：`EmptyStage` 的入口、焦點與觸控高度

**Choice**：`components/matchmaker/EmptyStage.tsx` 完整內容（檔頭註解改寫為下方版本）：

```tsx
// components/matchmaker/EmptyStage.tsx
"use client";

import { useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import type { Player } from "@pickball/core/matchmaker/types";
import { Link } from "@/i18n/navigation";
import { RollCallDialog } from "@/components/matchmaker/RollCallDialog";
import { Button } from "@/components/ui/button";
import type { RollCallChanges } from "@/lib/matchmaker/roll-call";

export interface EmptyStageProps {
	players: Player[];
	hasActivePlayers: boolean;
	onRollCallApply: (changes: RollCallChanges) => void;
	onGenerate: () => void;
}

// 空白球場狀態（spec Requirement「空白球場狀態」）：尚無目前回合時 MUST 顯示，
// SHALL NOT 顯示任何假名單、假比分或假場次——本元件不 import PlayerTile／
// ScoreEntry／CourtCard，結構上就不可能帶出假資料。
//
// 入口依名單狀態分流：有可出場參賽者時給「建立第一輪」（onGenerate 由父層注入，等同呼叫
// 「產生本輪對戰」）；名單為空或全員暫停出場時，主要動作是貼上接龍，不換頁就能有可出場的人，
// 另保留導向 /matchmaker/players 的「加入參賽者」。SHALL NOT 只給一顆按不動的「建立第一輪」。
export function EmptyStage({ players, hasActivePlayers, onRollCallApply, onGenerate }: EmptyStageProps) {
	const t = useTranslations("matchStage.emptyStage");
	const createButtonRef = useRef<HTMLButtonElement>(null);
	const focusCreateRef = useRef(false);

	// 確認點名後，對話框與它的觸發按鈕一起移除，Radix 沒有元素可以還原焦點，
	// 所以由這裡移到下一步。沒有確認過點名的名單變動不處理；點名因雲端重新載入而沒套用時
	// 旗標會留到名單載入後，那時使用者可能已移到別的控制項，所以焦點還在別處就不搶。
	useEffect(() => {
		if (!hasActivePlayers || !focusCreateRef.current) return;
		focusCreateRef.current = false;
		const focused = document.activeElement;
		if (focused !== null && focused !== document.body) return;
		createButtonRef.current?.focus();
	}, [hasActivePlayers]);

	function handleRollCallApply(changes: RollCallChanges) {
		focusCreateRef.current = true;
		onRollCallApply(changes);
	}

	return (
		<div
			data-testid="empty-stage"
			className="flex flex-col items-center gap-4 rounded-lg border border-dashed border-border px-6 py-16 text-center"
		>
			<div className="space-y-1">
				<p className="text-lg font-semibold">{hasActivePlayers ? t("readyTitle") : t("noPlayersTitle")}</p>
				<p className="text-sm text-muted-foreground">
					{hasActivePlayers ? t("readyDescription") : t("noPlayersDescription")}
				</p>
			</div>
			<div className="flex flex-wrap justify-center gap-2 max-md:[&>*]:min-h-11">
				{hasActivePlayers ? (
					<Button ref={createButtonRef} type="button" onClick={onGenerate}>
						{t("createFirstRound")}
					</Button>
				) : (
					<>
						<RollCallDialog players={players} onApply={handleRollCallApply} triggerVariant="default" />
						<Button asChild variant="outline">
							<Link href="/matchmaker/players">{t("addPlayers")}</Link>
						</Button>
					</>
				)}
			</div>
		</div>
	);
}
```

撰寫時以 `eslint --stdin` 檢查同一份邏輯（外層標記簡化），0 問題。群組依 tasks 分兩步加入：3.2 先做入口，4.2 才加 `createButtonRef`、`focusCreateRef`、effect 與 `handleRollCallApply`（3.2 時 `onApply` 直接用 `onRollCallApply`）。

**Rationale**：
- 名單為空與全員暫停共用同一組入口與文案：兩者的下一步相同（貼上今天的名單），`RollCallDialog` 本來就會依名單分辨恢復與新增。
- `RollCallDialog` 的根不輸出 DOM，對話框內容又經 portal 掛在 `body`，所以容器的 `[&>*]` 只選到兩個入口（或「建立第一輪」），不影響對話框內的按鈕。
- 只在焦點落在 `body`（或 `null`）時移動：確認當下，原本有焦點的「確認點名」與觸發按鈕都在同一次提交移除（Context 10），effect 執行時 `document.activeElement` 必為 `body`，所以不影響正常流程；已經把焦點移到其他控制項的人則不受干擾。
- focus 用 effect 而不是在 `onRollCallApply` 之後直接呼叫：「建立第一輪」要等下一次提交才存在。依 Context 9，Radix 隨後的關閉流程不會覆蓋它。

**Alternatives considered**：
- `onCloseAutoFocus` 指定焦點：對話框與空白狀態同時切換，回呼拿不到新按鈕，還要把 prop 穿過 `RollCallDialog`。
- `autoFocus`：名單因雲端載入而出現時也會搶焦點。
- 分成兩種文案（空名單／全員暫停）：多兩個 key 與一個分支，資訊沒有增加。

**已知邊界**：雲端 store 剛好在重新載入（衝突後）時，`addPlayer`、`updatePlayer` 會直接返回，名單不變，畫面留在原狀；參賽者頁目前也是如此。此時旗標仍為 true，對話框關閉後焦點回到仍在畫面上的「貼上接龍點名」。之後名單載入出可出場者時：焦點還在兩個入口上，會隨入口移除而落到 `body`，由 effect 移到「建立第一輪」；使用者已移到本輪設定等其他控制項時不移動，旗標照樣清除。規格與測試都涵蓋後者。

### Decision D4：對戰頁的接線與匯入提示

**Choice**：`app/[locale]/matchmaker/page.tsx`：

1. 匯入 `LocalImportNotice`、`applyRollCallChanges` 與型別 `RollCallChanges`；`useRosterStore()` 的解構加上 `addPlayer`。
2. 在 `handleGenerate` 之前加入 D1 的 `handleRollCallApply`。
3. 舞台區 `round === null` 的分支改為：

```tsx
<div className="flex flex-col gap-4">
	{/* 貼上接龍會讓雲端名單不再是空的，之後就不能直接匯入訪客時期的資料，所以先提示 */}
	{rosterSyncStatus === "synced" && players.length === 0 && <LocalImportNotice />}
	<EmptyStage
		players={players}
		hasActivePlayers={hasActivePlayers}
		onRollCallApply={handleRollCallApply}
		onGenerate={() => handleGenerate(settings)}
	/>
</div>
```

`LocalImportNotice.tsx` 檔頭註解的「參賽者頁的非阻斷提示」改為「參賽者頁與對戰頁空白狀態的非阻斷提示」，程式碼不動。

**Rationale**：
- 條件與參賽者頁相同（`synced` 且名單為空），用 `rosterSyncStatus` 而不是合併後的狀態：回合還在送出時不該影響名單的判斷。
- 放在 `round === null` 分支內：雲端已有回合時匯入同樣會被拒絕，提示沒有意義；而且這一區已有 `data-print="hide"`。
- 提示的位置固定在第一個子節點，出現或消失都不會讓 `EmptyStage` 重新掛載，焦點旗標不會遺失。
- 研究只要求「文案不可誘使有本機資料的人重建名單」。文案無法得知本機有沒有資料，寫成通用警語又會打擾所有人；既有提示剛好只在需要時出現。

**Alternatives considered**：
- 有本機資料時不提供貼接龍：使用者可能就是想要新名單，不該擋。
- 只改文案：見上。

### Decision D5：文案

實作時只改一個 key（審查後另補匯入提示一句，見 D8），其餘沿用（標題、「加入參賽者」「建立第一輪」不變，既有測試不必改）。`matchStage.emptyStage.noPlayersDescription`：

| 語系 | 原文 | 新文案 |
|---|---|---|
| zh-TW | 請先前往參賽者名單新增或恢復出場，才能開始安排對戰。 | `貼上 LINE 群組的接龍文字，就能一次加入參賽者或恢復出場；也可以前往參賽者名單逐一新增或恢復出場。` |
| en | Add players or bring sitting-out players back on the Players page before arranging matches. | `Paste the sign-up list from your group chat to add players or bring sitting-out players back all at once, or do it one by one on the Players page.` |

入口文字取 `players.rollCall.trigger`：「貼上接龍點名」／`Roll call from sign-up list`。英文含 `on the Players page`，符合 `en-acceptance.test.ts`。

**新增翻譯用語**：無。「接龍＝sign-up list」「點名＝roll call」「恢復出場＝Bring back」都已在術語表。

`i18n/client-namespaces.ts:17-18` 的註解改三處用語：「參賽者頁用 players」→「參賽者頁與對戰頁的接龍點名用 players」、「資料頁與參賽者頁的匯入提示用 matchmakerData」→「資料頁、參賽者頁與對戰頁的匯入提示用 matchmakerData」、「參賽者頁的對話框關閉鈕用 ui」→「對話框關閉鈕用 ui」。陣列不動。

### Decision D6：雲端先後順序以測試守住，不改佇列

**Choice**：不讓回合等名單送完。以整合測試固定「名單 `PUT` 都還沒回應時先送出回合」的情境，驗證回合內的參賽者 id 都屬於送出的名單，全部送達後重新載入仍一致；另以 E2E 對真實後端驗證。

**Rationale**：id 由前端在新增當下產生，畫面、名單 `PUT` 與回合用的是同一個值；後端不核對（Context 7），失敗的 `PUT` 會自動重試。實作入口後這項測試即綠，標為 regression guard。

**Alternatives considered**：
- 名單同步完成前停用「建立第一輪」：網路慢時使用者要等，而既有「產生本輪對戰」也沒有這個限制。

### Decision D7：文件改動

`CLAUDE.md`「本機資料匯入雲端」的「入口」一項（提案當時第 40 行）只改一句，同一行其餘文字不動：

- 原文：「參賽者頁在名單 `synced` 且為空、本機有可匯入資料時顯示 `LocalImportNotice`（連到該錨點）」
- 改為：「參賽者頁，以及對戰頁沒有回合時的空白狀態，在名單 `synced` 且為空、本機有可匯入資料時顯示 `LocalImportNotice`（連到該錨點）」

後面的「兩者只在雲端模式渲染，訪客 DOM 不變」仍成立，不改。

### Decision D8：審查處置

2026-12-23 獨立審查：warning 1、suggestion 1，全部採納。

- W1：「不是點名造成的名單變動不移動焦點」把焦點放在輸入框，拿掉旗標判斷也不會轉紅 → 補一個焦點在 `body` 的測試（regression guard）。
- S4：匯入提示沒有說明先後順序會影響結果 → `matchmakerData.notice.message` 兩語系各補一句「請先匯入，再新增參賽者或貼上接龍」，參賽者頁同樣適用。沒有測試寫死原文。

### 授權修改的既有測試

無。下列既有測試都必須不改即綠，任何既有測試轉紅時停下回報：

- `app/[locale]/matchmaker/players/page.roll-call.test.tsx`、`components/matchmaker/RollCallDialog*.test.tsx`（守住 D1、D2 的重構）
- `app/[locale]/matchmaker/page.test.tsx`、`page.errors.test.tsx`、`page.new-session.test.tsx`
- `messages/en-acceptance.test.ts`、`i18n/*.test.ts`
- E2E：`match-stage.spec.ts`、`data-pending.spec.ts`、`new-session*.spec.ts`、`roll-call*.spec.ts`、`local-import.spec.ts`、`i18n/matchmaker-play.spec.ts`

## Risks / Trade-offs

- [空白狀態在本輪設定之後，要捲動才看得到，新入口可能沒被發現] → Mitigation：本 change 不改位置，如實記錄並交由使用者決定（Open Questions 1）。
- [離開頁面時名單 `PUT` 還沒送完，會遺失] → Mitigation：既有行為，參賽者頁相同；留在同一頁反而比「點名後立刻換頁」安全。
- [登入者忽略提示仍貼上接龍，之後不能直接匯入] → Mitigation：提示就在入口上方；之後仍可用 JSON 備份附加。
- [320px 寬的英文按鈕較長] → Mitigation：容器 `flex-wrap`，E2E 檢查 320 寬沒有水平捲動。
- [確認後對話框沒有關閉動畫] → Mitigation：觸發它的區塊已切換，屬預期。
- [`add-round-text-share` 同改 `page.tsx`（匯出區）] → Mitigation：本 change 只動解構、一個 handler 與 `round === null` 分支；後合併者在開工前重讀該檔。

## Migration Plan

純前端，沒有資料變更；回滾即還原合併 commit。

## Open Questions

1. （使用者決定，不阻擋實作）要不要在沒有可出場者時，把空白狀態移到本輪設定之前？研究的理由是「第一眼看到」，目前位置做不到。移動會改變版面順序，也要處理確認後區塊移位，因此不在本 change 內。
