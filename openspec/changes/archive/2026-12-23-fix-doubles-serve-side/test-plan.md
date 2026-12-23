# Test Plan: fix-doubles-serve-side

> 路徑除另註明外皆在 `nextjs-pickball/` 下。`u`＝我方贏球、`t`＝對方贏球，依序為 `playRallies` 的輸入。
> 共 13 個新 it，全部是真紅燈；另有 2 個既有 it 因 props 改變而轉紅。
> 沒有新增 E2E：判定是純函式，畫面只換文字，單元測試已涵蓋；既有 E2E 由合併前 gate 確認不受影響。

## scoreboard

### Requirement: 發球得分制雙打的發球位置

檔案：`lib/scoreboard/rules.test.ts`（前 7 列）、`components/scoreboard/TeamPanel.test.tsx`（後 2 列）

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 換發後第一發球員從右場先發，與該隊分數奇偶無關 | 換發後由右場先發 | `u u u t u u` → 3：0、我方、#1；`resolveServeSide` 為 `right` | golden path；現行為左場 | unit |
| 同一輪每得一分左右交替 | 同一輪得分後左右交替 | 上述再加 `u` → 4 分 `left`；再加 `u` → 5 分 `right` | golden path；兩者與奇偶結果都相反 | unit |
| 第一發球員失球後，第二發球員從另一側發球 | 第二發球員從另一側接手 | 對方先發，`u t` → 0 分、#2、`left`；`u u t` → 1 分、#2、`right` | 第二發球員相反的規則 | unit |
| 開局 0-0-2 從右場發，第一輪依分數奇偶交替 | 開局第一輪依分數奇偶 | 空歷史、`u`、`u u` → `right`、`left`、`right`；三者皆 #2 | 防止把開局的 #2 當成一般第二發球員 | unit |
| 單打與落地得分制雙打沿用分數奇偶 | 單打與落地得分制沿用分數奇偶 | 單打 `u u u t u` → 3 分 `left`；雙打落地 `t u` → 1 分 `left`；皆等於 `getServeSide(分數)` | 守住使用者裁決 | unit |
| 得分歷史與狀態不符時退回分數奇偶且不拋錯 | 得分歷史對不上時退回分數奇偶 | 7：5、對方、#2、空歷史 → `left`；7：4 → `right` | edge case | unit |
| 十球以內的所有局面都與四人站位追蹤器一致 | 所有短局面與實際站位一致 | 走訪局面數為 4,094、不符清單為空；各隊開局右側球員在右側 ⇔ 該隊分數為偶數 | 獨立寫法的對照 | unit |
| 換發後的第一發球員顯示右場 | 計分板發球指示採用新判定 | `u u u t u u` 的我方面板含「Server #1 · 右場」 | 接線 | unit |
| 第二發球員接手後顯示另一側 | 計分板發球指示採用新判定 | 對方先發、`u t` 的我方面板含「Server #2 · 左場」 | 接線 | unit |

站位追蹤器寫在 `rules.test.ts` 內，不可呼叫 `getServeSide`、`applyRallyResult` 或讀取分數；不符時把 `history` 收進陣列，最後一次斷言為空，失敗訊息才看得出是哪個局面：

```ts
interface CourtTracker {
	right: Record<Team, string>;
	left: Record<Team, string>;
	servingTeam: Team;
	server: string;
	isSecondServer: boolean;
}

function startTracker(firstServer: Team): CourtTracker {
	const right = { us: "us-A", them: "them-A" };
	return {
		right,
		left: { us: "us-B", them: "them-B" },
		servingTeam: firstServer,
		server: right[firstServer],
		isSecondServer: true, // 開局的先發球員視為第二發球員（5.B.2）
	};
}

function trackRally(court: CourtTracker, winner: Team): CourtTracker {
	const { servingTeam, right, left } = court;
	// 發球方得分：兩位隊友互換左右，同一人續發
	if (winner === servingTeam) {
		return {
			...court,
			right: { ...right, [servingTeam]: left[servingTeam] },
			left: { ...left, [servingTeam]: right[servingTeam] },
		};
	}
	// 第一發球員失球：隊友在原地接著發
	if (!court.isSecondServer) {
		const partner = court.server === right[servingTeam] ? left[servingTeam] : right[servingTeam];
		return { ...court, server: partner, isSecondServer: true };
	}
	// 換發：由對方站在右側的球員先發
	return { ...court, servingTeam: winner, server: right[winner], isSecondServer: false };
}
```

### Requirement: 計分規則 — Traditional Side-Out

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 發球方分數偶數時從右場發（既有，不改） | 發球位置推導 | `getServeSide(0/2/10)` → `right` | regression guard，加入前即綠 | unit |
| 發球方分數奇數時從左場發（既有，不改） | 發球位置推導 | `getServeSide(1/3/9)` → `left` | regression guard，加入前即綠 | unit |

其餘 Scenario 文字不變，由 delta 所列的既有測試覆蓋。

`components/scoreboard/ServeIndicator.en.test.tsx` 的兩個既有 it「英文語系的發球指示顯示發球員編號與英文場邊」「中文語系的發球指示與變更前逐字相同」只換 props（design D3），斷言不變，對應主 spec「計分板英文語系呈現」。

## scoreboard-recording

### Requirement: 比分字幕檔

檔案：`lib/scoreboard/recording/captions.test.ts`

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 雙打字幕的發球位置依得分歷史判定 | 同名 | `u u u t u u` → 「我方 3 : 0 對方\n我方發球 #1 · 右場」 | 現行為左場 | unit |
| 雙打字幕顯示比分、發球方、發球員編號與發球位置（既有，只改註解） | 同名 | 空歷史的 7：5 → 「對方發球 #2 · 左場」 | regression guard，加入前即綠 | unit |

其餘 Scenario 文字不變，由 delta 所列的既有測試覆蓋。

## pickleball-guide-page

### Requirement: 球場示意圖的左右發球區

檔案：`components/guide/CourtDiagram.test.tsx`（新檔）。取 `svg text` 中文字等於標籤者，以 `y` 是否大於 340（球網）分上下半場，以 `x` 與 200（中線）比較左右。

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 下半場的右發球區在中線右側、左發球區在左側 | 下半場的右發球區在中線右側 | y > 340 的「右發球區」恰一個且 x > 200；「左發球區」恰一個且 x < 200 | golden path | unit |
| 上半場面向球網時左右相反，同名發球區互為對角 | 上半場的左右與下半場相反 | y < 340 的「右發球區」恰一個且 x < 200；「左發球區」恰一個且 x > 200 | 防止只改半邊 | unit |

### Requirement: 指南的規則敘述與 2026 USA Pickleball 規則書一致

檔案：`messages/guide-rules.test.ts`

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| fouls.p1 發球與回發球落地後，從第四拍起才可以截擊 | 雙彈跳後可截擊的時機正確 | 中文含「接球方回發球、發球方打第三拍」「從第四拍開始才可以選擇截擊」，不含「從第三拍開始」；英文含 delta 所列片段（英文加入前即成立） | 勘誤 | unit |
| starter.tip 室內球孔洞較大、室外球孔洞較小（既有，不改） | 器材與品牌敘述正確 | 中文含「室外球孔洞較小且較多」，英文含 `outdoor balls have smaller, more numerous holes` | regression guard，加入前即綠；情境文字補齊到與既有斷言一致 | unit |
| 中文首頁的文字與無障礙名稱與變更前逐字相同（`app/[locale]/page.zh-text.test.tsx`，只更新快照） | 主 spec「中文首頁逐字不變」 | 差異只有 design D5 的句子，強調片段與無障礙名稱不變 | regression guard：GREEN 後轉紅屬預期，核對後以 `-u` 更新 | unit |

其餘 Scenario 文字不變，由 delta 所列的既有測試覆蓋。

---

## Checklist

- [x] Every requirement has at least one matching test
- [x] Every Scenario (####) has at least one matching test
- [x] Every row has a Tier value (unit | integration | e2e)
- [x] Test names use imperative form（依本 repo 慣例以繁體中文描述行為）
