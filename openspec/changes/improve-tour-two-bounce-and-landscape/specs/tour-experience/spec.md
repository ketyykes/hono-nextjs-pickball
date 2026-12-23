# Specification: tour-experience

## ADDED Requirements

### Requirement: 兩跳規則 stage 的內容

兩跳規則的 stage SHALL 以側視球場自動演出一個來回：球網、發球員與接發球員，球依序經過發球、落地、回發球、落地、第三拍，最後由接發球員在第四拍凌空截擊。四拍 SHALL 在圖中以 1～4 編號，圖外另有對應的文字；兩次落地的位置 SHALL 留下標記。圖下 SHALL 固定有一行說明，不必操作就看得到規則。球的位置與軌跡 SHALL 由同一個純函式計算，每次過網 SHALL 高於網頂。演出 SHALL 在 5 秒內結束；減少動態時 SHALL 直接顯示四拍與兩次落地都標好的畫面。規則以規則書 10.A 為準：發球與回發球都要先落地。規格 SHALL NOT 以座標、透明度等實作常數描述畫面。

#### Scenario: 發球與回發球都先落地才被擊出

- **WHEN** 以 0 到 1 的進度逐點求值球的位置
- **THEN** 球恰好觸地兩次：第一次在第 1 拍之後、第 2 拍之前，第二次在第 2 拍之後、第 3 拍之前
- **驗收**：`nextjs-pickball/components/tour/stages/twoBounceScene.test.ts`，it 名稱「發球與回發球都先落地，才被下一拍擊出」

#### Scenario: 第四拍是凌空截擊

- **WHEN** 求值第 3 拍擊出後到結束的球的位置
- **THEN** 球沒有觸地，最後停在接球方半場、廚房線之外、離地的位置
- **驗收**：`nextjs-pickball/components/tour/stages/twoBounceScene.test.ts`，it 名稱「第四拍在廚房外凌空截擊，之前沒有第三次落地」

#### Scenario: 每次過網都高於網頂

- **WHEN** 求值球經過球網水平位置的所有時刻
- **THEN** 恰有三次過網，球的下緣都高於網頂
- **驗收**：`nextjs-pickball/components/tour/stages/twoBounceScene.test.ts`，it 名稱「三次過網都高於網頂」

#### Scenario: 球不會瞬間跳動

- **WHEN** 以固定的小間隔求值整段進度
- **THEN** 相鄰兩點的距離都小於球的半徑，球也沒有低於地面
- **驗收**：`nextjs-pickball/components/tour/stages/twoBounceScene.test.ts`，it 名稱「球的移動連續且不會穿過地面」

#### Scenario: 軌跡與球的路線相同

- **WHEN** 讀取軌跡點
- **THEN** 每個軌跡點都等於球在該點出現時刻的位置
- **驗收**：`nextjs-pickball/components/tour/stages/twoBounceScene.test.ts`，it 名稱「軌跡點都在球實際經過的位置上」

#### Scenario: 終點畫面的標記完整

- **WHEN** 以進度 1 求值四拍編號、兩次落地標記與軌跡
- **THEN** 全部完全可見
- **驗收**：`nextjs-pickball/components/tour/stages/twoBounceScene.test.ts`，it 名稱「終點畫面看得到四拍編號、兩次落地與完整軌跡」

#### Scenario: 不必操作就看得到規則

- **WHEN** 以中文語系渲染兩跳規則的 stage
- **THEN** 圖外依序列出「1 發球」「2 回發球」「3 第三拍」「4 可以截擊」；可見的說明為「發球和回發球都要先落地才能打，從第四拍起可以直接截擊。」
- **驗收**：`nextjs-pickball/components/tour/stages/TwoBounceStage.test.tsx`，it 名稱「圖外依序列出四拍並顯示一行說明」

#### Scenario: 減少動態

- **GIVEN** 系統設定為減少動態
- **WHEN** 渲染兩跳規則的 stage
- **THEN** 四拍編號與兩個落地標記一開始就完全可見
- **驗收**：`nextjs-pickball/components/tour/stages/TwoBounceStage.test.tsx`，it 名稱「減少動態時直接顯示四拍編號與兩次落地」

#### Scenario: 英文語系

- **GIVEN** 語系為 `en`
- **WHEN** 渲染兩跳規則的 stage，並切換到犯規對照
- **THEN** 兩種畫面的文字都不含中日韓字元，四拍文字等於 `en.json` 的對應值
- **驗收**：`nextjs-pickball/components/tour/stages/TwoBounceStage.test.tsx`，it 名稱「英文語系的兩跳規則與犯規對照為英文」

#### Scenario: 演出時間

- **WHEN** stage 以自訂的秒數與等速啟動進場動畫
- **THEN** `useStageProgress` 把設定原樣交給 `useEnterAnimationProgress`，後者以該秒數與速度啟動動畫；沒有自訂的 stage 維持 1.5 秒
- **驗收**：`nextjs-pickball/components/tour/shared/ScrollTimelineProvider.test.tsx`，it 名稱「stage 可自訂進場動畫的秒數與速度」；`nextjs-pickball/components/tour/stages/TwoBounceStage.test.tsx`，it 名稱「演出等速且在 5 秒內結束」；`nextjs-pickball/hooks/useEnterAnimationProgress.test.ts`，it 名稱「以自訂的秒數與速度啟動動畫」

### Requirement: 直接截擊回發球的犯規對照

兩跳規則的 stage SHALL 提供一個按鈕「如果直接截擊回發球？」。按下後同一個畫面 SHALL 停在發球方於回發球落地前截擊的瞬間，標出「犯規」並把說明換成原因，按鈕文字變為「回到正確打法」；再按一次 SHALL 恢復原本的畫面。擊球位置 SHALL 在廚房之外，避免與廚房規則混淆。兩種說明 SHALL 占用相同的空間，切換時版面不位移。這個操作是選用的，SHALL NOT 使用拖曳或滑桿。

#### Scenario: 停在回發球落地之前

- **WHEN** 求值犯規對照停住的進度
- **THEN** 第一次落地已標出、第二次落地與第 3 拍尚未標出；球已過網、離地，位於發球方半場的廚房線之外，且在發球員打得到的位置
- **驗收**：`nextjs-pickball/components/tour/stages/twoBounceScene.test.ts`，it 名稱「犯規對照停在回發球落地之前，擊球點在廚房外」

#### Scenario: 犯規對照的畫面

- **GIVEN** 減少動態
- **WHEN** 按下「如果直接截擊回發球？」
- **THEN** 四拍編號只看得到前兩拍，落地只看得到第一次；球在擊球點、發球員在球旁
- **驗收**：`nextjs-pickball/components/tour/stages/TwoBounceStage.test.tsx`，it 名稱「犯規對照停在回發球落地之前，發球員移到球旁」

#### Scenario: 切換與恢復

- **WHEN** 按下「如果直接截擊回發球？」，再按「回到正確打法」
- **THEN** 第一次按下後圖中出現「犯規」，可見的說明變為「回發球還沒落地，發球方就直接截擊：發球方犯規。」；第二次按下後「犯規」消失、說明與按鈕文字恢復
- **驗收**：`nextjs-pickball/components/tour/stages/TwoBounceStage.test.tsx`，it 名稱「按下後顯示犯規與原因，再按一次恢復」

### Requirement: 互動體驗在手機橫放時不裁切

視窗高度不超過 480px 且寬度至少 480px 時，`/tour` 與 `/en/tour` 的六個 stage SHALL 改用矮視窗版面：縮小標題、圖與間距，需要時圖文左右並排。每個 stage 的標題 SHALL 完整在導覽列以下，文字與圖 SHALL 完整在 stage 可視範圍內，且 SHALL NOT 與「跳過」按鈕重疊；最後一個 stage 的按鈕 SHALL 完整可見。以上完整性在寬 640px、高 290px 以上的視窗 SHALL 成立；更小的橫放視窗不保證。停靠捲動、內容與順序不變。這些樣式 SHALL 集中以 `nextjs-pickball/app/globals.css` 自訂的 `short` 變體表達，SHALL NOT 影響其他視窗大小。

#### Scenario: 矮視窗樣式的生效範圍

- **WHEN** 以 Tailwind 編譯 `app/globals.css`，同時使用一個 `short:` 與一個 `max-md:` 的高度 class
- **THEN** `short:` 的規則限定在寬度至少 480px 且高度不超過 480px，並排在 `max-md:` 的規則之後，因此會蓋過它
- **驗收**：`nextjs-pickball/app/globals.short-viewport.test.ts`，it 名稱「矮視窗樣式只在橫放的矮視窗生效，並蓋過寬度斷點」

#### Scenario: 中文互動體驗橫放

- **GIVEN** 視窗依序為 667×375、844×390、640×360 與 802×293，瀏覽器 `reducedMotion: "reduce"`
- **WHEN** 開啟 `/tour`，逐一把六個 stage 捲進視窗
- **THEN** 檢查項目同「320px 寬時中文互動體驗不裁切且不與跳過按鈕重疊」，左右範圍改為該視窗寬度；兩跳規則 stage 的兩種說明都納入檢查
- **驗收**：`nextjs-pickball/tests/e2e/specs/tour.spec.ts`，test 名稱「手機橫放時互動體驗不裁切且不與跳過按鈕重疊」（E2E 驗收，合併前 gate）

#### Scenario: 英文互動體驗橫放

- **GIVEN** 視窗依序為 667×375、844×390、640×360 與 802×293，瀏覽器 `reducedMotion: "reduce"`
- **WHEN** 開啟 `/en/tour`，逐一把六個 stage 捲進視窗
- **THEN** 檢查項目同上一個 Scenario
- **驗收**：`nextjs-pickball/tests/e2e/i18n/tour.spec.ts`，test 名稱「手機橫放時英文互動體驗不裁切且不與跳過按鈕重疊」（E2E 驗收，合併前 gate）

### Requirement: 標題不與左側進度條重疊

`/tour` 與 `/en/tour` 在寬 360～430px 的直向手機視窗，每個 stage 的標題與兩跳規則的四拍文字 SHALL NOT 與左側進度條重疊。一行放不下時 SHALL 在進度條右側換行，SHALL NOT 為此縮小字級，也 SHALL NOT 移動或隱藏進度條。圖與進度條重疊不在此限。

#### Scenario: 英文標題在常見手機寬度避開進度條

- **GIVEN** 視窗高 667px、寬依序為 360、375、390、412、430px，瀏覽器 `reducedMotion: "reduce"`
- **WHEN** 開啟 `/en/tour`，等字型載入完成後逐一把六個 stage 捲到定位
- **THEN** 標題每一行文字與兩跳規則四拍文字的外框，都不與進度條的外框相交
- **驗收**：`nextjs-pickball/tests/e2e/i18n/tour.spec.ts`，test 名稱「375px 寬時英文互動體驗的 stage 內容與圖中文字不超出範圍」（在既有 test 末尾加上檢查；E2E 驗收，合併前 gate）

## MODIFIED Requirements

### Requirement: 互動體驗在 320px 寬不裁切、不與跳過按鈕重疊

`/tour` 與 `/en/tour` 在 320×568 的視窗 SHALL NOT 水平捲動；六個 stage 的文字元素（含標題、說明、按鈕、材質卡片與球場計數列）與圖（`<svg>` 及球場對比圖外框）SHALL 完整落在視窗左右緣內，stage 內容 SHALL NOT 超出 stage 可視高度，且 SHALL NOT 與右下角「跳過」按鈕重疊；最後一個 stage 的「回到完整指南」按鈕 SHALL 完整落在 `<main>` 可視範圍內。直放、寬度小於 480px 且可視高度不超過 660px 的手機（瀏覽器工具列占去高度時）SHALL 使用同一組版面，並在寬 375px、高 553px 以上符合相同的要求。這些樣式 SHALL 集中以 `nextjs-pickball/app/globals.css` 自訂的 `compact` 變體表達（左右內距除外）；橫放的矮視窗見「互動體驗在手機橫放時不裁切」，標題的左右內距見「標題不與左側進度條重疊」。左側進度條是 4px 寬的裝飾，與圖重疊不在此限。

#### Scenario: 320px 寬時中文互動體驗不裁切且不與跳過按鈕重疊

- **GIVEN** 視窗 320×568，瀏覽器 `reducedMotion: "reduce"`
- **WHEN** 開啟 `/tour`，等字型載入完成後逐一把六個 stage 捲進視窗
- **THEN** 各 stage 捲到上緣與 `<main>` 上緣對齊（差 ≤ 1px）後量測，不可見或寬高為 0 的元素不計；頁面與 `<main>` 皆不水平捲動；每個 stage 的 `scrollHeight` 不大於 `clientHeight`；stage 內每個含直接文字的非 SVG 元素與每個最外層 `<svg>` 的左右緣都在 0～320 之內、上下緣在 `<main>` 可視範圍內，且外框都不與「跳過」按鈕外框相交（容差 1px）；最後一個 stage 的「回到完整指南」按鈕完整落在 `<main>` 可視範圍內
- **驗收**：`nextjs-pickball/tests/e2e/specs/tour.spec.ts`，test 名稱「320px 寬時互動體驗不裁切且不與跳過按鈕重疊」（E2E 驗收，合併前 gate）

#### Scenario: 320px 寬時英文互動體驗不裁切且不與跳過按鈕重疊

- **GIVEN** 視窗 320×568，瀏覽器 `reducedMotion: "reduce"`
- **WHEN** 開啟 `/en/tour`，等字型載入完成後逐一把六個 stage 捲進視窗
- **THEN** 檢查項目同上一個 Scenario；按鈕以 `messages/en.json` 的 `tour.skip`、`tour.backToGuide` 定位
- **驗收**：`nextjs-pickball/tests/e2e/i18n/tour.spec.ts`，test 名稱「320px 寬時英文互動體驗不裁切且不與跳過按鈕重疊」（E2E 驗收，合併前 gate）

#### Scenario: 小螢幕樣式的生效範圍

- **WHEN** 以 Tailwind 編譯 `app/globals.css`，同時使用一個 `compact:` 與一個 `max-md:` 的 class
- **THEN** `compact:` 的規則限定在寬度小於 375px，或寬度小於 480px 且高度不超過 660px，並排在 `max-md:` 的規則之後
- **驗收**：`nextjs-pickball/app/globals.short-viewport.test.ts`，it 名稱「小螢幕樣式在窄螢幕與較矮的直放手機生效，並蓋過寬度斷點」

#### Scenario: 較矮的直放手機

- **GIVEN** 視窗依序為 375×553、430×660 與 375×661，瀏覽器 `reducedMotion: "reduce"`
- **WHEN** 開啟 `/tour` 與 `/en/tour`，逐一把六個 stage 捲進視窗
- **THEN** 檢查項目同「320px 寬時中文互動體驗不裁切且不與跳過按鈕重疊」，左右範圍改為該視窗寬度
- **驗收**：`nextjs-pickball/tests/e2e/specs/tour.spec.ts`，test 名稱「直放高度較矮時互動體驗不裁切且不與跳過按鈕重疊」；`nextjs-pickball/tests/e2e/i18n/tour.spec.ts`，test 名稱「直放高度較矮時英文互動體驗不裁切且不與跳過按鈕重疊」（E2E 驗收，合併前 gate）

#### Scenario: 375px 以上的版面不變

- **WHEN** 檢查調整窄螢幕或矮視窗版面的 change 對 `nextjs-pickball/components/tour/` 的 diff，內容重做的兩跳規則 stage 除外
- **THEN** 只有新增的 class token，且每個新增 token 都以 `max-[375px]:`、`compact:` 或 `short:` 開頭，例外只有讓標題避開左側進度條的 `min-[375px]:max-md:px-10` 與球場大小段落為「跳過」留空間的 `max-md:pb-14`；既有 token 除 `max-[375px]:` 改名為 `compact:` 外沒有刪除或改寫；既有 test「375px 寬時英文互動體驗的 stage 內容與圖中文字不超出範圍」照常通過
- **驗收**：tasks.md 指令驗收紀錄（token 比對）與合併前 gate

### Requirement: 互動體驗的英文語系呈現

`/en/tour` 的六個 stage SHALL 以英文呈現標題、區域名稱（`aria-label`）、SVG 圖中文字（場地名稱、圖例、廚房線、犯規印章等）、說明文字與按鈕，進度條的無障礙名稱與「跳過」按鈕亦同；文案取自 `tour` namespace，英文譯名依 runbook 術語表。台灣玩家人數屬在地內容，英文標題 SHALL 標示 Taiwan。`data-stage-id`、stage 順序、動畫與 reduced-motion 終點狀態不因語系而異。英文首頁 CTA SHALL 導向 `/en/tour`，跳過與返回按鈕 SHALL 回到 `/en`。中文 `/tour` SHALL 與變更前逐字相同，例外只有「結尾的測驗入口」、僅供報讀器的 `h1`（見 `site-page-structure`）與兩跳規則 stage 的文字。主 spec 其他 Requirement 寫明的中文文案（如首頁 CTA「進入完整體驗 →」、「回到完整指南」按鈕、「跳過 →」按鈕與「準備好開始了嗎？」標題）指 `zh-TW` 語系，英文依本 Requirement。

#### Scenario: 英文互動體驗不含中日韓字元

- **GIVEN** 測試語系為 `en`
- **WHEN** 渲染 `nextjs-pickball/app/[locale]/tour/page.tsx` 的頁面元件
- **THEN** 畫面文字（含 SVG 文字）與所有 `aria-label` 皆不含中日韓字元
- **驗收**：`nextjs-pickball/app/[locale]/tour/page.en.test.tsx`，it 名稱「英文語系的互動體驗頁文字與無障礙名稱不含中日韓字元」

#### Scenario: 英文 stage 的區域名稱

- **GIVEN** 測試語系為 `en`
- **WHEN** 渲染互動體驗頁
- **THEN** 六個 `data-stage-id` 依序為 `court-size`、`player-growth`、`two-bounce`、`kitchen-violation`、`materials-spectrum`、`closing`，其 `aria-label` 依序等於 `tour` namespace 對應的英文區域名稱，其中 `player-growth` 的名稱含 `Taiwan`
- **驗收**：`nextjs-pickball/app/[locale]/tour/page.en.test.tsx`，it 名稱「英文語系的六個 stage 區域名稱為英文」

#### Scenario: 中文互動體驗逐字不變

- **GIVEN** 測試語系為 `zh-TW`
- **WHEN** 渲染互動體驗頁，取出 `textContent`、所有 `aria-label` 與強調片段（標題、段落內 accent `span` 的文字）
- **THEN** 與快照完全相同；快照只隨「結尾的測驗入口」、`h1`「匹克球互動體驗」與「兩跳規則 stage 的內容」更新，差異限於最後一個 stage 多出的入口文字、第一個 stage 之前多出的 `h1` 文字與兩跳規則 stage 標題之後多出的文字，強調片段與無障礙名稱不變（既有 `tests/e2e/specs/tour.spec.ts` 的 `STAGE_ARIAS` 因此不需修改）
- **驗收**：`nextjs-pickball/app/[locale]/tour/page.zh-text.test.tsx`，it 名稱「中文互動體驗頁的文字與無障礙名稱與變更前逐字相同」（regression guard；快照只在這三項實作的同一 commit 以 `-u` 更新）

#### Scenario: 瀏覽器中的英文 stage

- **GIVEN** 前後端 dev server 皆已啟動，瀏覽器 `reducedMotion: "reduce"`
- **WHEN** 開啟 `/en/tour`，逐一把六個 stage 捲進視窗
- **THEN** 每個 stage 的 region 名稱與 `h2` 為英文；移除 navbar（`header`、`[role="banner"]`，屬 L2／L9 範圍）與 `script`、`style`、`noscript` 後的 `body` 文字不含中日韓字元；console 沒有 `MISSING_MESSAGE` 錯誤
- **驗收**：`nextjs-pickball/tests/e2e/i18n/tour.spec.ts`，test 名稱「英文互動體驗的六個 stage 區域名稱與標題為英文」與「英文互動體驗可見文字不含中日韓字元且沒有缺漏翻譯」（E2E 驗收，合併前 gate）

#### Scenario: 英文入口與返回保留語系

- **GIVEN** 前後端 dev server 皆已啟動
- **WHEN** 在 `/en` 點擊 Hero 的英文 CTA；在 `/en/tour` 點擊英文「跳過」按鈕；再進入 `/en/tour` 捲到底點擊英文返回按鈕
- **THEN** 網址依序為 `/en/tour`、`/en#court`（或等價的 `/en/#court`）、`/en`，`<html lang>` 維持 `en`
- **驗收**：`nextjs-pickball/tests/e2e/i18n/tour.spec.ts`，test 名稱「英文首頁 CTA 進入 /en/tour，跳過與返回按鈕回到英文首頁」（E2E 驗收，合併前 gate；過場動畫不在此驗收，見「首頁 CTA 串接並觸發方向性過場」）

#### Scenario: 關閉 JavaScript 時英文互動體驗仍為英文

- **GIVEN** 前後端 dev server 皆已啟動，瀏覽器停用 JavaScript
- **WHEN** 開啟 `/en/tour`
- **THEN** 伺服器輸出的六個 stage 區域名稱為英文，可見文字沒有 `tour.` 開頭的 key 路徑；HTML 不含英文 `guide.court.p1` 的開頭片段
- **驗收**：`nextjs-pickball/tests/e2e/i18n/tour.spec.ts`，test 名稱「關閉 JavaScript 時英文互動體驗的伺服器輸出為英文，且 HTML 不含指南散文」（E2E 驗收，合併前 gate）
