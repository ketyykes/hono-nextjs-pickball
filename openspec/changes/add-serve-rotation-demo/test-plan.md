# Test Plan: add-serve-rotation-demo

> 路徑除另註明外皆在 `nextjs-pickball/` 下。`u`＝A 隊（us）贏球、`t`＝B 隊（them）贏球，依序為 `playRallies` 的輸入。
> 共 13 個新 it，全部是真紅燈；E2E 2 個 test 由合併前 gate 驗收。

## pickleball-guide-page

### Requirement: 雙打發球輪轉互動

檔案：`lib/guide/serve-rotation.test.ts`

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 開局由 A1 站右側發球給 B1，報 0-0-2 | 開局站位 | 空歷史 → `positions` 為 us `{right:"A1",left:"A2"}`、them `{right:"B1",left:"B2"}`；`serve` 為 `{team:"us",side:"right",server:"A1",receiver:"B1"}`；`scoreCall` 為 `0-0-2`；`describeLastRally` 為 `{kind:"start"}` | golden path | unit |
| 發球方得分後同隊互換左右，同一人續發 | 發球方得分 | `u` → `1-0-2`；us 右 A2、左 A1；`serve` 為 A1、left、接 B2；them 不變 | 最常見的一種變化 | unit |
| 換邊發球與換第二發球員時四個人的站位不變 | 同名 | `u t` → `0-1-1`、B1、right、接 A2；`u t u` → `0-1-2`、B2、left、接 A1；兩者的 `positions` 都等於 `u` 之後的 | 新手最容易誤會的地方 | unit |
| 十球以內的所有局面都與四人站位追蹤器一致 | 同名 | 走訪數為 2,047，不符清單為空（見下方） | 獨立寫法的對照 | unit |
| 每一球的說明對應實際發生的變化 | 每一球都說明原因 | `u` → `{kind:"point",team:"A",server:"A1"}`；`u t` → `{kind:"sideOut",from:"A",to:"B",server:"B1"}`；`u t u` → `{kind:"secondServer",team:"B",server:"B2",side:"left"}`；`u t u u` → `{kind:"sideOut",from:"B",to:"A",server:"A2"}` | 說明錯會教錯 | unit |
| 這局結束後沒有發球員，只報兩隊分數 | 一局結束 | 11 個 `u` → `serve` 為 `null`、`scoreCall` 為 `11-0`、說明為 `{kind:"finished",team:"A"}` | edge case | unit |

追蹤器用 `tests/helpers/court-tracker.ts`，走訪寫法：

```ts
const PLAYER_NAMES: Record<string, string> = { "us-A": "A1", "us-B": "A2", "them-A": "B1", "them-B": "B2" };

function visit(state: ScoreboardState, court: CourtTracker, depth: number) {
	visited += 1;
	const side = court.server === court.right[court.servingTeam] ? "right" : "left";
	const receivingTeam = court.servingTeam === "us" ? "them" : "us";
	const expected = {
		positions: {
			us: { right: PLAYER_NAMES[court.right.us], left: PLAYER_NAMES[court.left.us] },
			them: { right: PLAYER_NAMES[court.right.them], left: PLAYER_NAMES[court.left.them] },
		},
		serve: {
			team: court.servingTeam,
			side,
			server: PLAYER_NAMES[court.server],
			receiver: PLAYER_NAMES[court[side][receivingTeam]],
		},
	};
	const { positions, serve } = getRotationView(state);
	if (!isDeepStrictEqual({ positions, serve }, expected)) mismatches.push(state.history.map((event) => event.winner).join(" "));
	if (depth === 0) return;
	for (const winner of ["us", "them"] as const) {
		visit(scoreboardReducer(state, { type: "RALLY_WON", winner }), trackRally(court, winner), depth - 1);
	}
}
// isDeepStrictEqual 取自 node:util；起點為 visit(createInitialState(), startTracker("us"), 10)
```

檔案：`components/guide/ServeRotationDemo.test.tsx`。以 `getByRole("button", { name })` 找按鈕，名稱取自翻譯檔；狀態取 `getByRole("status").textContent`；球員取 `[data-player]`。

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 初始畫面就是 0-0-2 的完整站位 | 開局站位 | 狀態含 `0-0-2` 與 `start`、不含 `intro`，`intro` 另在畫面上；圖的名稱為「球場站位：A 隊右側 A1、左側 A2；B 隊右側 B1、左側 B2。 A1 發球給 B1。」（寫死）；`data-player="A1"` 的 `transform` 為 `translate(230px, 236px)` 且含「發球」，B1 為 `translate(90px, 64px)` 且含「接球」；`[data-part="target"]` 的 `x`、`y` 為 20、10；「上一步」「重來」的 `aria-disabled` 為 `true`，兩個贏球按鈕為 `false` | golden path | integration |
| 按下哪隊贏球後更新報分、說明與站位 | 換邊發球與換第二發球員；報讀器 | 依序按 A、B、A：狀態依序含 `1-0-2`＋「A1 和 A2 互換左右」、`0-1-1`＋「B1 先發」、`0-1-2`＋「第二發球員 B2 從左側發」；第一次按後 A1 在 `translate(90px, 236px)`；第三次後圖的名稱以「B2 發球給 A1。」結尾；`role="status"` 全程是同一個元素 | 接線 | integration |
| 上一步回到前一個局面，重來回到開局 | 上一步與重來 | 按 A、B、A 後按「上一步」→ 狀態與第二次按後的字串完全相同；按「重來」→ 與初始字串相同，且兩個按鈕回到 `aria-disabled="true"` | 復原 | integration |
| 這局結束後不能再計分，仍可回上一步 | 一局結束 | 按 A 11 次 → 狀態含「終場比分」「11-0」，沒有「發球」「接球」標示與 `[data-part="target"]`；聚焦「B 隊贏這球」後按下，狀態不變、焦點仍在該按鈕、`disabled` 為 `false`；按「上一步」→ `10-0-2` | edge case | integration |
| 英文語系的畫面文字與無障礙名稱為英文 | 英文語系 | `setTestLocale("en")`；A、B、A 與結束後各檢查一次 `container.textContent` 與圖的名稱不命中 `CJK_PATTERN`；初始圖名稱為 `Court positions: Team A has A1 on the right and A2 on the left; Team B has B1 on the right and B2 on the left. A1 serves to B1.` | 雙語 | integration |
| 移動過場在減少動態時關閉，列印時整塊隱藏 | 減少動態與列印 | 四個 `[data-player]` 的 class 都含 `transition-transform` 與 `motion-reduce:transition-none`；`role="group"` 的 `data-print` 為 `hide` | 樣式只能查標記 | integration |

檔案：`components/guide/ServeSection.rotation.test.tsx`

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 輪轉互動位於雙打輪轉說明之後、單打說明之前 | 位置 | 渲染 `ServeSection`；名稱為 `home.rotation.title` 的 `group` 恰一個；以 `compareDocumentPosition` 確認在含「雙打發球輪轉」的 `strong` 之後、含「單打」的 `strong` 之前 | 接線 | integration |

檔案：`tests/e2e/specs/serve-rotation.spec.ts`（E2E 驗收，不宣稱紅燈）

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 在指南以鍵盤選哪隊贏球後更新報分 | 瀏覽器中以鍵盤操作 | 開啟 `/`，`#serve` 捲入畫面並等它的 `opacity` 為 1（代表已可互動）；聚焦「A 隊贏這球」按 Enter → 狀態含 `1-0-2`；聚焦「B 隊贏這球」按空白鍵 → `0-1-1`（以 `locator.press` 直接聚焦；macOS 的 WebKit 預設不以 Tab 停在按鈕上）；console、page error 為 0（先過 `isBrowserNoise`） | 真實瀏覽器的焦點與按鍵 | e2e |
| 手機寬度下互動區不溢出且按鈕不跳動 | 手機寬度 | 以 320 × 568 開 `/en`、以 375 × 667 開 `/` 各做一次（英文說明最長，窄螢幕最容易超過預留的四行）：`scrollWidth <= clientWidth`；四個按鈕高度 ≥ 44；依序按 A、B、A，每次按後 A 隊贏球的按鈕相對互動區頂端的位移 ≤ 1px | 版面只有瀏覽器量得到 | e2e |

### Requirement: 首頁的英文語系呈現

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 中文首頁的文字與無障礙名稱與變更前逐字相同（`app/[locale]/page.zh-text.test.tsx`，只更新快照） | 中文首頁逐字不變 | 差異只有互動區文字與一筆球場圖名稱；`emphasis` 不變 | regression guard：接上元件後轉紅屬預期，核對後以 `-u` 更新 | integration |
| 英文語系的首頁文字與無障礙名稱不含中日韓字元（`app/[locale]/page.en.test.tsx`，不改） | 英文首頁不含中日韓字元 | 不改即綠 | regression guard | integration |

其餘 Scenario 文字不變，由 delta 所列的既有測試覆蓋。

---

## Checklist

- [x] Every requirement has at least one matching test
- [x] Every Scenario (####) has at least one matching test
- [x] Every row has a Tier value (unit | integration | e2e)
- [x] Test names use imperative form（依本 repo 慣例以繁體中文描述行為）
