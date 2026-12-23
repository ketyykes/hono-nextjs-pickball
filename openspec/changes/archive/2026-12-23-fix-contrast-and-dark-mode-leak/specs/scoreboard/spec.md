# Specification: scoreboard

## ADDED Requirements

### Requirement: 發球方面板的標示與可讀性

兩隊面板的分數 SHALL 使用相同的深色文字（`text-foreground`），SHALL NOT 以分數顏色表示發球權。發球方面板 SHALL 以淺萊姆底色加 4px 深萊姆外框標示，外框與面板內外的對比 MUST ≥ 3:1；外框 MUST 以不佔版面的方式繪製，發球權轉移時 SHALL NOT 改變任何元素的位置或尺寸，「面板內容須保留邊界安全餘量」照舊成立。發球方面板 SHALL 帶 `data-serving` 屬性，非發球方 SHALL NOT 帶。面板上的分數、名稱行與發球指示文字對面板底色的對比 MUST ≥ 4.5:1，SHALL NOT 以透明度淡化。發球權另有發球指示文字說明，SHALL NOT 只靠顏色。

#### Scenario: 兩隊分數都是深色字

- **GIVEN** 比賽進行中、我方發球
- **WHEN** 渲染兩隊面板
- **THEN** 兩邊分數的文字色相同，對各自面板底色的對比皆 ≥ 4.5:1
- **驗收**：`nextjs-pickball/components/scoreboard/TeamPanel.contrast.test.tsx`，it 名稱「發球方與非發球方的分數都是深色字」

#### Scenario: 以底色與外框標示發球方

- **GIVEN** 比賽進行中、我方發球
- **WHEN** 渲染兩隊面板並比較最外層元素
- **THEN** 只有我方帶 `data-serving`、淺萊姆底色與 4px 內側外框，外框對白色與對面板底色皆 ≥ 3:1；除此之外兩者的 class 完全相同
- **驗收**：`nextjs-pickball/components/scoreboard/TeamPanel.contrast.test.tsx`，it 名稱「發球方面板以底色與不佔版面的外框標示」

#### Scenario: 名稱行與發球指示的文字清楚

- **WHEN** 渲染發球方面板
- **THEN** 名稱行（含「11 分制」）與發球指示的文字對面板底色 ≥ 4.5:1，且名稱行內沒有任何透明度樣式
- **驗收**：`nextjs-pickball/components/scoreboard/TeamPanel.contrast.test.tsx`，it 名稱「名稱行與發球指示的文字對面板底色至少 4.5:1」

#### Scenario: 發球權轉移後標示跟著移動

- **GIVEN** 落地得分制、我方先發
- **WHEN** 對方贏得這一球；之後重新整理頁面
- **THEN** 帶 `data-serving` 的面板恰為一個，且為對方面板
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard.spec.ts`，test 名稱「落地得分制下接發方贏球直接得分並取得發球權」與「重新整理後保留落地得分制」（E2E 驗收，合併前 gate）

### Requirement: 計分板的中文用語

中文介面的撤銷按鈕可見文字 SHALL 為「撤銷」、accessible name 維持「撤銷上一分」；發球指示的發球員編號 SHALL 寫作「發球員 #N」。動作列每個按鈕的 accessible name SHALL 以其可見文字開頭（WCAG 2.5.3），使語音控制說出畫面上的字即可操作；錄影按鈕（可見「錄影」、accessible name「開啟錄影」）包含可見文字即可。英文介面的文字 SHALL NOT 改變。

#### Scenario: 撤銷按鈕的可見文字與名稱一致

- **WHEN** 分別以中文與英文渲染動作列
- **THEN** 撤銷按鈕的可見文字為「撤銷」與「Undo」，accessible name 為「撤銷上一分」與「Undo last point」；撤銷與重置按鈕的 accessible name 都以可見文字開頭
- **驗收**：`nextjs-pickball/components/scoreboard/ActionBar.en.test.tsx`，it 名稱「撤銷與重置按鈕的名稱以可見文字開頭」

#### Scenario: 中文發球指示

- **GIVEN** 雙打、發球得分制、發球員 #2
- **WHEN** 以中文渲染發球指示
- **THEN** 文字以「發球員 #2 · 」開頭，不含「Server」
- **驗收**：`nextjs-pickball/components/scoreboard/ServeIndicator.en.test.tsx`，it 名稱「中文語系的發球指示與變更前逐字相同」

## MODIFIED Requirements

### Requirement: Undo 機制

系統 SHALL 提供 Undo 以撤銷上一分，且 MUST 以「重建初始 state 後 replay `history.slice(0,-1)`」實作，SHALL NOT 使用反向運算 —— 因為 side-out 與 serverNumber 的轉移不可逆推。

`history` 為空時 Undo 按鈕 MUST 停用。實作位於 `nextjs-pickball/lib/scoreboard/reducer.ts` 與 `nextjs-pickball/components/scoreboard/ActionBar.tsx`。

#### Scenario: Undo 上一分

- **WHEN** 使用者按下撤銷按鈕且 history.length > 0
- **THEN** 以 `createInitialState({mode, firstServer})` 重建初始 state，replay `history.slice(0,-1)` 還原上一步
- **驗收**：`nextjs-pickball/lib/scoreboard/reducer.test.ts`，it 名稱「UNDO 後 state 等於少做一次 RALLY_WON 的結果」

#### Scenario: Undo 後回到開賽狀態

- **WHEN** 使用者按下撤銷按鈕且 history.length === 1（只打過一球）
- **THEN** 分數回到 0-0，status 回到 `"setup"`，Undo 按鈕停用
- **驗收**：`nextjs-pickball/lib/scoreboard/reducer.test.ts`，it 名稱「UNDO 退到開賽時 status 回到 setup」

#### Scenario: 空 history 不能 Undo

- **WHEN** history.length === 0
- **THEN** state 不變；Undo 按鈕以原生 `disabled` 屬性停用（`ActionBar.tsx` 的 `disabled={!canUndo}`，非 `aria-disabled`）
- **驗收**：`nextjs-pickball/lib/scoreboard/reducer.test.ts`，it 名稱「空 history 時 UNDO 不變 state」

### Requirement: 計分板英文語系呈現

`/en/scoreboard` 的計分板介面 SHALL 以 `messages/en.json` 的 `scoreboard` namespace 呈現可見文字與 accessible name：兩隊面板、發球指示、設定列、動作列、重置與比賽結束對話框、Side Out 與換發球員提示、綁定失效說明、轉向提示。中文語系 MUST 與加入英文版之前逐字相同，唯「計分板的中文用語」列出的兩處例外。`components/scoreboard/` 下 SHALL NOT 有寫死的漢字；`lib/scoreboard/` 只允許 `storage.ts`、`match-slots.ts`（開發者 log）與 `missing-player.ts`（儲存佔位值）三個逐檔永久項目。

#### Scenario: 英文面板與發球指示

- **GIVEN** 測試語系為 `en`，雙打、我方發球、我方 3 分、發球員 #2
- **WHEN** 渲染我方面板與發球指示
- **THEN** 名稱行含「Us」與「Play to 11」；按鈕文字為「Won rally +」、accessible name 以「Rally to Us」開頭；發球指示為「Server #2 · Left court」；面板文字與 accessible name 不含中日韓字元
- **驗收**：`nextjs-pickball/components/scoreboard/TeamPanel.en.test.tsx`，it 名稱「英文語系的隊伍面板顯示英文標籤、目標分數與贏球按鈕」；`nextjs-pickball/components/scoreboard/ServeIndicator.en.test.tsx`，it 名稱「英文語系的發球指示顯示發球員編號與英文場邊」

#### Scenario: 英文設定列

- **GIVEN** 測試語系為 `en`
- **WHEN** 分別渲染獨立模式與綁定模式（場地 2、目標 15 分）的設定列
- **THEN** 獨立模式的控制項 accessible name 為「Match format」「Serving first」「Scoring」「Target score」「Enter focus mode」，選項含「Doubles」「Singles」；綁定模式顯示「Court 2」「Round: play to 15」與「Back to matches」；皆不含中日韓字元
- **驗收**：`nextjs-pickball/components/scoreboard/ScoreboardSetup.en.test.tsx`，it 名稱「英文語系的設定列控制項與綁定模式標示為英文」；計分方式下拉另見同檔 it 名稱「英文計分方式下拉的名稱為 Scoring」

#### Scenario: 英文 Side Out 與換發球員提示

- **GIVEN** 測試語系為 `en`，計分板進行中
- **WHEN** 狀態依序變為「發球權換到對方、分數不變」與「同隊發球員 #1 換 #2、分數不變」
- **THEN** 依序顯示「Side Out · Their serve」與「Switch to server #2」
- **驗收**：`nextjs-pickball/components/scoreboard/Scoreboard.en.test.tsx`，it 名稱「英文語系的 Side Out 與換發球員提示為英文」

#### Scenario: 英文動作列與對話框

- **GIVEN** 測試語系為 `en`
- **WHEN** 按下重置開啟確認框；另渲染我方獲勝的比賽結束對話框（獨立與綁定模式）
- **THEN** 動作列 accessible name 為「Undo last point」「Reset match」「Open recording」；確認框為「Reset the match?」與「Cancel」「Reset」；結束對話框標題為「We win」，按鈕為「Play again」或「Back to matches」與「Close」；皆不含中日韓字元
- **驗收**：`nextjs-pickball/components/scoreboard/ActionBar.en.test.tsx`，it 名稱「英文語系的動作列與重置確認對話框為英文」；`nextjs-pickball/components/scoreboard/GameOverDialog.en.test.tsx`，it 名稱「英文語系的比賽結束對話框顯示英文勝方與動作」

#### Scenario: 英文綁定失效說明與轉向提示

- **GIVEN** 測試語系為 `en`
- **WHEN** 渲染綁定失效說明與直向的轉向提示
- **THEN** 失效說明的標題、說明與兩個出口（「Back to matches」「Use standalone scoreboard」）為英文；轉向提示為 `scoreboard.orientationHint.message` 的英文值、關閉鈕 accessible name 為「Dismiss hint」；皆不含中日韓字元
- **驗收**：`nextjs-pickball/components/scoreboard/MatchBindingNotice.en.test.tsx`，it 名稱「英文語系的綁定失效說明與兩個出口為英文」；`nextjs-pickball/components/scoreboard/OrientationHint.en.test.tsx`，it 名稱「英文語系的轉向提示與關閉按鈕為英文」

#### Scenario: 中文語系維持原文

- **GIVEN** 測試語系為預設的 `zh-TW`
- **WHEN** 渲染面板、發球指示、設定列、動作列、Side Out 與換發球員提示、比賽結束對話框、綁定失效說明與轉向提示
- **THEN** 文字與 accessible name 與加入英文版之前逐字相同（例：「贏這球 +」「我方贏這一球，當前 0 分」「本輪 15 分制」「確定要重置比賽？」「Side Out · 換對方發球」「對方獲勝」「改用獨立計分板」「關閉提示」）；例外為撤銷按鈕的可見文字「撤銷」與發球指示「發球員 #2 · 左場」
- **驗收**：各 `*.en.test.tsx` 內 it 名稱以「中文語系」開頭的 regression guard（見 test-plan），以及既有 `nextjs-pickball/tests/e2e/specs/scoreboard.spec.ts`、`scoreboard-binding.spec.ts`

#### Scenario: 英文計分板頁不含中日韓字元

- **GIVEN** 前後端 dev server 皆已啟動
- **WHEN** 開啟 `/en/scoreboard`，打出一分、按重置開啟確認框
- **THEN** `body` 內 `header` 以外的可見文字與所有按鈕的 accessible name 不含中日韓字元（計分板頁沒有 `main` landmark；navbar 所在的 `header` 先排除），「Won rally +」可見
- **驗收**：`nextjs-pickball/tests/e2e/i18n/scoreboard.spec.ts`，test 名稱「英文計分板的面板、設定列與對話框為英文且不含中日韓字元」（E2E 驗收，合併前 gate）

#### Scenario: 計分板的允許項目只剩逐檔永久項目

- **WHEN** 讀取寫死漢字的允許清單
- **THEN** 沒有 `removeIn` 為 `i18n-scoreboard` 的項目；涵蓋 `nextjs-pickball/components/scoreboard/` 的項目為零；涵蓋 `nextjs-pickball/lib/scoreboard/` 的項目恰為 `storage.ts`、`match-slots.ts`、`missing-player.ts` 三個逐檔項目且 `removeIn` 皆為 `null`
- **驗收**：`nextjs-pickball/i18n/hardcoded-han-scoreboard.test.ts`，it 名稱「計分板的允許項目只剩 3 個逐檔永久項目且沒有待 i18n-scoreboard 移除的項目」

### Requirement: 落地得分制的發球指示與提示

落地得分制下發球指示 SHALL 只顯示發球位置（`scoreboard.serve.sideOnly`），雙打亦 SHALL NOT 顯示發球員編號；發球得分制雙打 MUST 維持顯示發球員編號。「視覺回饋 Toast」的規則不變：落地得分制每一球都會改變分數，因此 SHALL NOT 顯示換發或換發球員提示，發球權的移轉由發球指示與發球方面板的底色、外框表達。

#### Scenario: 落地得分制雙打不顯示發球員編號

- **GIVEN** 雙打、落地得分制、我方發球、我方 2 分
- **WHEN** 渲染我方面板
- **THEN** 發球指示為「右場」，不含「發球員 #」
- **驗收**：`nextjs-pickball/components/scoreboard/TeamPanel.test.tsx`，it 名稱「落地得分制雙打的發球指示不顯示發球員編號」

#### Scenario: 發球得分制雙打仍顯示發球員編號

- **GIVEN** 雙打、發球得分制、我方發球、發球員 #2、我方 0 分
- **WHEN** 渲染我方面板
- **THEN** 發球指示為「發球員 #2 · 右場」
- **驗收**：`nextjs-pickball/components/scoreboard/TeamPanel.test.tsx`，it 名稱「發球得分制雙打的發球指示仍顯示發球員編號」

#### Scenario: 落地得分制換發時不顯示提示

- **GIVEN** 落地得分制、我方發球
- **WHEN** 對方贏得這一球
- **THEN** 不出現「Side Out」或「換發球員」提示
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard.spec.ts`，test 名稱「落地得分制下接發方贏球直接得分並取得發球權」（E2E 驗收，合併前 gate）

### Requirement: 發球得分制雙打的發球位置

雙打且為發球得分制時，發球位置 SHALL 依 2026 USA Pickleball 規則書 5.B 判定，以發球方**本次取得發球權後的得分數**為準：第一發球員偶數分在右場、奇數分在左場；第二發球員相反。開局第一輪只有先發球員一人發球，SHALL 依該隊分數判定，偶數右場、奇數左場。

此判定 SHALL 由核心 `resolveServeSide(state)` 提供（`packages/pickball-core/src/scoreboard/rules.ts`），得分數由 `history` 重播得出，SHALL NOT 為此新增儲存欄位。單打與落地得分制 SHALL 沿用 `getServeSide`。重播結果與狀態的比分、發球方或發球員編號不符時，SHALL 退回分數奇偶且不拋錯。計分板發球指示與錄影字幕 SHALL 使用此函式。

#### Scenario: 換發後由右場先發

- **GIVEN** 我方先發，我方連贏 3 球、對方贏 1 球、我方再贏 2 球，我方以 3 分拿回發球權
- **WHEN** 判定發球位置
- **THEN** 發球員為 #1，位置為右場
- **驗收**：`nextjs-pickball/lib/scoreboard/rules.test.ts`，it 名稱「換發後第一發球員從右場先發，與該隊分數奇偶無關」

#### Scenario: 同一輪得分後左右交替

- **GIVEN** 承上，我方 3 分、第一發球員在右場
- **WHEN** 我方再贏 1 球，接著再贏 1 球
- **THEN** 4 分時為左場，5 分時為右場
- **驗收**：`nextjs-pickball/lib/scoreboard/rules.test.ts`，it 名稱「同一輪每得一分左右交替」

#### Scenario: 第二發球員從另一側接手

- **GIVEN** 對方先發且第一球即失去發球權
- **WHEN** 我方第一發球員分別在得 0 分與得 1 分後失球
- **THEN** 我方第二發球員接手時，0 分者在左場、1 分者在右場
- **驗收**：`nextjs-pickball/lib/scoreboard/rules.test.ts`，it 名稱「第一發球員失球後，第二發球員從另一側發球」

#### Scenario: 開局第一輪依分數奇偶

- **GIVEN** 雙打以 0-0-2 開局
- **WHEN** 先發方尚未得分，以及連得 1 分、2 分
- **THEN** 位置依序為右場、左場、右場
- **驗收**：`nextjs-pickball/lib/scoreboard/rules.test.ts`，it 名稱「開局 0-0-2 從右場發，第一輪依分數奇偶交替」

#### Scenario: 單打與落地得分制沿用分數奇偶

- **GIVEN** 單打發球得分制，以及雙打落地得分制，發球方換發後皆為奇數分
- **WHEN** 判定發球位置
- **THEN** 兩者皆為左場，與 `getServeSide` 相同
- **驗收**：`nextjs-pickball/lib/scoreboard/rules.test.ts`，it 名稱「單打與落地得分制雙打沿用分數奇偶」

#### Scenario: 得分歷史對不上時退回分數奇偶

- **GIVEN** 雙打發球得分制、我方 7 分、對方 5 分、對方發球、發球員 #2、`history` 為空
- **WHEN** 判定發球位置
- **THEN** 回傳左場（5 為奇數），不拋錯；對方為 4 分時回傳右場
- **驗收**：`nextjs-pickball/lib/scoreboard/rules.test.ts`，it 名稱「得分歷史與狀態不符時退回分數奇偶且不拋錯」

#### Scenario: 所有短局面與實際站位一致

- **GIVEN** 只依規則書搬動四位球員的站位追蹤器，不使用分數計算位置
- **WHEN** 窮舉 10 球以內、兩種先發方的所有局面
- **THEN** 每個局面的發球位置都與追蹤器中發球員所站的一側相同；各隊開局在右側的球員，於該隊偶數分時都在右側（5.B.3）
- **驗收**：`nextjs-pickball/lib/scoreboard/rules.test.ts`，it 名稱「十球以內的所有局面都與四人站位追蹤器一致」

#### Scenario: 計分板發球指示採用新判定

- **GIVEN** 雙打發球得分制：（一）我方以 3 分拿回發球權；（二）我方 0 分、第二發球員接手
- **WHEN** 渲染我方面板
- **THEN** 發球指示依序為「發球員 #1 · 右場」與「發球員 #2 · 左場」
- **驗收**：`nextjs-pickball/components/scoreboard/TeamPanel.test.tsx`，it 名稱「換發後的第一發球員顯示右場」與「第二發球員接手後顯示另一側」
