# 雙語系後續修補 F1～F4 執行手冊（runbook）

> **2026-12-07 F1～F4 完成後，使用者裁決 V1～V5**：V1 選 A（修程式）、V2 開 change、V5 開 change，V3、V4 暫不處理。
> 本檔因此續用於 V5 → V2 → V1 三個 change，全部完成後再歸檔到 `docs/`。

> **已歸檔（2026-12-07）**：F1～F4、V5、V2、V1 全部合併封存，V3、V4 依使用者裁決暫不處理；本檔自 repo root 移至 `docs/`，僅供歷史查閱。

> 給接手的 coordinator agent。來源是 `docs/i18n-runbook-l1-l9.md` 原「後續候選」一節（2026-12-06 盤點 36 項）。
> 該節相關內容已搬到本檔並自原處刪除；原處只留已處理完的歷史項與指向本檔的說明。
>
> 本檔沿用 `docs/i18n-runbook-l1-l9.md` 的流程與教訓，以下各節**直接引用、不重抄**：
> 「verify 規則」「模型規定」「執行模式」（含雙鎖）「每開一個新 change 的標準流程」「Leader prompt 模板」「教訓」。
> 凡本檔各段落與「狀態快照」牴觸者，一律以「狀態快照」為準。
>
> **每完成一個 change（合併、刪分支、或中斷）就把狀態寫回本檔並 commit**；跨 session 唯一的狀態來源就是本檔。
> 全部完成後依「歸檔不刪除」慣例搬到 `docs/` 並於頁首標註。

## 狀態快照（最後更新 2026-12-07，**F1～F4、V5、V2、V1 全部完成，本檔已歸檔**）

| 項目 | 值 |
|---|---|
| 開工 | **已開工**：使用者 2026-12-06 以 /goal「照這裡開 openspec change」明示開工，依序 F1 → F2 → F3 → F4 |
| 已完成 | F1 `e2e-timing-stability`（2026-12-06 合併封存）、F2 `ui-small-fixes`（2026-12-07 合併封存）、F3 `post-i18n-cleanup`（2026-12-07 合併封存）、F4 `spec-hygiene`（2026-12-07 合併封存）、V5 `target-score-lock-reason`（2026-12-07 合併封存）、V2 `guide-rule-errata`（2026-12-07 合併封存）、V1 `route-view-transition`（2026-12-07 合併封存） |
| 進行中 | 無；V3、V4 依裁決暫不處理 |
| `main` | 撰寫時比 `origin/main` 多 613 個 commit（雙語系 L1～L9 未 push）；push 由使用者決定，與本批是否開工無關 |
| 裁決 | 2026-12-07：V1 修程式（選項 A）、V2 開 change、V5 開 change；V3、V4 暫不處理 |
| 可直接開的 change | F1～F4（建議順序 F1 → F2 → F3 → F4，一次只開一個） |
| push | 本批全程不 push，停在 push 前交給使用者 |
| E2E 時機 | 沿用 2026-12-05 指示：**E2E 只在合併前跑一次全瀏覽器 gate**，實作期間不跑 |

## 沿用的使用者硬規則

1. `/opsx:verify` 的 critical、warning、suggestion **全部處理**才封存；重跑**最多四輪**，跑不乾淨就留紀錄（細則見舊 runbook「verify 規則」）。
2. 不 push；不對遠端 CF 資源做任何操作（deploy、d1 create、`--remote`、secret put），只允許 `--local` 與 `--dry-run`。
3. 密碼、secret 不得寫進會被 commit 的檔案或 commit 訊息；commit 訊息不加任何 footer。
4. 每次 Agent 呼叫都明確帶 `model`；不得使用 fable、haiku 做實作。
5. 不用 git worktree；apply 在主 repo 切 `change/<id>` 分支。
6. 重負載指令一律雙鎖（`/tmp/lock-fast.sh` → `heavy.py` → `/tmp/heavy-lock.sh release`），load < 20 才跑。
7. 清 process 只 kill 路徑含本 repo 的 PID，禁止 `pkill -f`。
8. 不直接編輯 `openspec/specs/` 主 spec。
9. **對照 `main` 時不要在主資料夾 `git checkout main`**：用 APFS 複本（`cp -cR <repo> /tmp/pickball-main`、刪 `.next`／`.open-next` 後在複本內切 main），用完刪除。
10. 改到既有測試檔時，逐檔列入該 change `design.md` 並寫理由。

## 整批完成判準

1. F1～F4 各自合併、封存並刪分支；每個 change 的 verify 各輪數字記在「各棒紀錄」。
2. 合併前 gate 全綠，**包含 F1 修掉的三個計時問題在整組執行下不再出現**（i18n project 至少整組跑兩次皆全過）。
3. `main` 品質基線只增不減（起點見下）；`DO_NOT_TRACK=1 openspec validate --all --strict` 0 ERROR，WARNING 不多於 164；
   F4 之後 `backend-database`、`player-roster` 以 root `CLAUDE.md` 的 python 計數法回報「無重複」。
4. 中文頁面除 F2 明列的變動（新增頁面標題、`/tour` 320 寬版面）外，可見文字逐字不變（比對方法同舊 runbook S1：兩份 APFS 複本各起 dev server 逐行比對）。
5. V1～V4 的裁決結果寫回本檔；未裁決者不做。

起點基線（2026-12-06 R2 合併後，`main@77162282`）：前端 254 檔／1535 測試、後端 29／240、核心 13／36；E2E 1019 tests；
tsc 三段 exit 0；lint 0／3；validate `--specs --strict` 0 ERROR／164 WARNING。

---

## 可以直接開的 change

### F1 `e2e-timing-stability`（建議最先做）

**為什麼先做**：README「部署前手動檢查清單」要求 push 前跑完整 E2E，這三項會讓使用者在推送前看到假失敗。三項都只改測試，不動產品。

| 項目 | 現況 | 建議修法 |
|---|---|---|
| `nextjs-pickball/tests/e2e/i18n/metadata.spec.ts:56` | 一個 test 內 10 次導覽。單獨跑 4～5 秒，整個 i18n project 一起跑時 28～32 秒，撞 Playwright 預設 30 秒上限（`main` 同樣失敗；L9 起由 3.4 秒升到 19.5 秒） | 比照 `seo.spec.ts:42` 加 `test.setTimeout(120_000)`。可順便查 dev server 為何在長序列後變慢，但不是必要 |
| `nextjs-pickball/tests/e2e/specs/tour.spec.ts:31`「首頁有 CTA 並能導向 /tour」 | 緊接 `site-not-found.spec.ts` 時，dev 模式首次站內導覽到 `/tour` 要冷編譯（約 2.5 秒，含頁面載入 3.8～6.2 秒），貼近 `toHaveURL` 5 秒預設逾時；WebKit 系 shard 3 偶發失敗（L1、L3 gate 遇過） | `toHaveURL` 帶較長 `timeout`，或先 `waitForURL` 再斷言 |
| `nextjs-pickball/tests/e2e/user-data/history-sync.spec.ts:54` `seedCloudPlayers` | 第一個 `request.get("/api/session")` 偶爾在 dev server 收到 `ECONNRESET`，每次落在不同測試；預熱後未重現（L9 gate） | helper 遇 `ECONNRESET` 重試一次（只重試這個錯誤碼），或查 Next dev server 的 keep-alive 行為 |

- **TDD 例外**：三項都是測試基礎設施，沒有產品行為可紅燈；tasks 標「regression guard／E2E 驗收（合併前 gate）」，不得偽造紅燈。
- **delta spec**：openspec 至少要一個 delta 時，放在 `dev-workflow`（ADDED 一條「多頁導覽的 E2E 測試須自訂逾時上限」之類），propose 時確認既有 Requirement 有無可 MODIFIED 的。
- **驗收**：gate 全綠；另外 i18n project 整組連跑兩次、webkit shard 3 連跑兩次皆全過，數字記入各棒紀錄。

### F2 `ui-small-fixes`（使用者看得到）

| 項目 | 現況 | 方向 |
|---|---|---|
| 對話框關閉鈕 | `nextjs-pickball/components/ui/dialog.tsx:76` 的 `<span className="sr-only">Close</span>` 寫死英文，中文介面的螢幕報讀也念 Close（L4 發現；L4 英文測試已排除 `data-slot="dialog-close"`） | 改用 next-intl 取文案（中文「關閉」，英文 Close）；注意 namespace 要登記在 `CLIENT_NAMESPACES`；L4 測試的排除條件可移除（改既有測試，列入 design） |
| `/tour` 在 320 寬溢出 | 計數列與「跳過」按鈕（`components/tour/TourSkipButton.tsx`）重疊、Hero CTA 超出視窗底部；中英文、i18n 之前皆同（L7 verify 實測） | 先截圖定位重疊元件再改版面；E2E 補 320 寬中英各一條斷言無重疊、CTA 在視窗內 |
| matchmaker 各頁沒有自己的頁面標題 | `app/[locale]/matchmaker/` 下 `layout.tsx` 與 `page`、`players`、`history`、`stats`、`data` 都沒有 `metadata`／`generateMetadata`，全部沿用首頁標題 | 各頁加 `generateMetadata`，標題格式比照既有頁（`<頁名> \| 匹克球指南`）；`tests/e2e/i18n/metadata.spec.ts` 的 `PAGE_CASES` 補這五頁（改既有測試，列入 design） |

- **新增中文文案**：五個頁面標題與「關閉」屬新增的使用者可見中文，propose 時在 design 列出完整中英對照；英文依術語表（`docs/i18n-runbook-l1-l9.md`「術語表」：Players 頁已定名 the Players page 等），表內沒有的列入「新增翻譯用語」。
- **靜態產出**：加 `generateMetadata` 後 build 路由表 matchmaker 五頁兩語系仍須為 ●。
- **delta spec**：頁面標題可能歸 `i18n` 或各頁所屬 capability，320 寬歸 `tour-experience`，關閉鈕歸 `i18n`；propose 時確認。

### F3 `post-i18n-cleanup`（不改行為）

| 項目 | 位置 | 內容 |
|---|---|---|
| `"use client"` | `nextjs-pickball/components/scoreboard/ServeIndicator.tsx` | 用了 hook 卻未標 `"use client"`；目前只被 client 元件匯入，無實際影響（L4 Final 建議） |
| 無人使用的 labels | `packages/pickball-core/src/matchmaker/labels.ts` | `SWAP_PLAYER_LABEL`、`SWAP_PLAYER_NO_CANDIDATE_LABEL`、`ROUND_TIMER_OFF_LABEL` 已無使用者；JSDoc 仍寫元件為使用者（L5 Final W1）。刪除前全 repo 再盤點一次 |
| `reason` 欄位 | `nextjs-pickball/lib/matchmaker/scoreboard-binding.ts` | **F3 移出，改列 V5**。原描述：`reason` 欄位與 `TARGET_SCORE_LOCKED_REASON` 自 L5 起 UI 不再顯示；需先拆分 `round-lifecycle`「開始計分後鎖定本輪目標分數」Requirement 再刪（L4 只把佔位常數移到 `lib/scoreboard/missing-player.ts`） |
| 過時註解 | `nextjs-pickball/tests/e2e/specs/matchmaker-data-transfer.spec.ts` 第 5～6 行 | 註解內容已過時（L6 只授權改 import） |
| 已封存的 change id | `nextjs-pickball/i18n/hardcoded-han-allowlist.ts` 的 `I18nChangeId`、`i18n/hardcodedHan.test.ts:28` 的 `VALID_REMOVE_IN` | **F3 已完成**：`I18nChangeId` 刪除、`removeIn` 收窄為 `null`；允許清單維持「只減不增」 |
| 過期檢查漏洞 | `nextjs-pickball/i18n/hardcodedHan.test.ts` | **F3 結案（不處理）**：L9 的 `hardcoded-han-final.test.ts`（禁止 `/` 結尾項目＋完整清單比對）已在套件層級堵住，propose 實測加入 `nextjs-pickball/` 時整套會紅。原描述：過期檢查擋不下允許清單加入 `nextjs-pickball/` 這類上層目錄項目（L3 只補了核心套件段）；這項是**行為邏輯**，走真紅燈 TDD |
| 英文頁 console 檢查 | `nextjs-pickball/tests/e2e/i18n/{guide,tour}.spec.ts` | 目前只看 `MISSING_MESSAGE`；改為斷言 console 無任何 error，並以白名單排除已知雜訊（L7 verify 第 4 輪 S2；L7 教訓 18 就是這種檢查才抓得到） |
| 後端測試斷言 | `hono-pickball` 的「回合不存在」「整批守衛／主鍵衝突」測試 | 補斷言 `code` 不存在（L3 Final 可選建議） |
| `toSample` 錯誤訊息 | `nextjs-pickball/i18n/core-error-messages.test.ts` | 錯誤訊息補上樣本索引，失敗時才知道是哪一筆（L3 Final 可選建議） |
| 過時文件描述 | `nextjs-pickball/CLAUDE.md` 對戰分配一節 | 「兩個 page 都是 client component」實為三個（對戰頁、參賽者頁、統計頁）；`9c4c2df5` 留下的舊描述（F2 verify 第 4 輪範圍外附記） |

- 多數項目改既有測試檔，逐檔列入 design；`hardcodedHan` 過期檢查與後端斷言若會先紅，照真紅燈走，否則標 regression guard。
- `reason` 欄位牽涉 `round-lifecycle` 主 spec 的 MODIFIED，若 propose 時發現拆分範圍過大，可從 F3 移出另列。

### F4 `spec-hygiene`（只改 spec）

| 項目 | 內容 |
|---|---|
| `site-navbar` 括註 | 主 spec 的括註未隨語系切換鈕更新（L9 verify 第 1 輪 S1 延後）。改為「（header 內層容器中緊接在 `<nav>` 之後的元素，即帳號入口；其後的語系切換鈕不在此列）」 |
| 重複 Scenario 標題 | `backend-database`「user_id 必須參照既有使用者」、`player-roster`「刪除參賽者」各有一組重複；以 MODIFIED 改其中一個 Scenario 標題使其可區分 |
| `i18n` metadata 頁面列舉 | 主 spec「各頁 metadata 依語系產生」本文括號只列 `login`、`scoreboard`、`tour`、`quiz`、`health`，Scenario「英文各頁的文件標題」列 5 頁；F2 以 ADDED 補對戰分配五頁後，該列舉已非完整清單。改為「例如」或補列五頁（F2 Open Questions） |

- 沒有程式碼變更；tasks 只有 spec 與驗證，TDD 不適用（design 寫明）。
- 封存後跑 python 計數法確認兩份主 spec「無重複」，strict WARNING 不增加（MODIFIED 的 Requirement 內文不得超過 500 字）。

---

## 需要使用者決定的（未裁決不做）

### V1 換頁過場動畫從未觸發

**裁決（2026-12-07）：選項 A，修程式讓動畫運作。**

L1 8.10 以 CDP 實測，正式站三個操作皆 0 次。推測 `app/site-document.tsx` 的 `<ViewTransition>` 只對應 `enter`／`exit` 並設 `default="none"`，
換頁屬 `update` 被關閉。主 spec 有三個方向性過場 Scenario 與實際不符。

- 選項 A：修程式讓動畫真的運作（要先以 Context7 查 React 19 `ViewTransition` 現行 API，並補可量測的 E2E）。
- 選項 B：改 spec 與現況一致（刪或改那三個 Scenario），程式不動。

### V2 中文內容勘誤（需授權改中文，中英同步）

**裁決（2026-12-07）：開 change，三項中英同步修改。**

依據 2026 USA Pickleball Official Rulebook，比照 R1 開一個 change：

| 項目 | 內容 |
|---|---|
| 測驗 court-04 網高量測位置 | 中英都寫「柱子兩側 36 英吋」；規則書 3.B.6 是在**邊線外緣**量（網柱在邊線外），與指南 `guide.court.p3` 的 at the sidelines 不一致 |
| `guide.scoring.tip` 說明不完整 | 未提拉力計分只報兩個數字（14.A.3）、雙打每次換邊前只有一位發球員（14.A.5）（R1 verify 第 1 輪 S6；建議定稿見 R1 封存 design「Verify 處置紀錄」） |
| `guide.fouls.p2` 主詞不一致 | 以「發球方」為主詞說失去發球權，與 `scoring.p1` 改用「發球員」不一致（非規則錯誤；R1 verify 第 2 輪，建議定稿同上） |

### V3 英文風格取捨（S1 審查延後項，R2 verify S2）

**裁決（2026-12-07）：暫不處理。**

- `Player Roster` 與同層頁面標題大小寫不一（術語表已定案，要改需連術語表一起改）。
- `scoreboard.feedback.serverSwitch` 的「server #N」小寫（主 spec 與 `Scoreboard.en.test.tsx` 釘住，要改需動 spec）。
- 錄影字幕 `servingDoubles` 的「Our serve #2」易被讀成「第二次發球」。
- Oxford comma 全站用法不一。
- `localStorageUnavailable` 推測句接 so，語意略跳。
- **英文分隔點 U+00B7 在 Noto Sans TC 下為全形寬**：英文畫面與匯出圖（`matchmakerExport.scene.title`、`scene.status`、`rosterCsv.rowError`）間距偏大，畫布標題多約 46px（已量測未超出 800）。屬全站字型層級，可考慮英文頁改用拉丁字型優先的字型堆疊（L6 verify 第 1 輪 S1）。

### V4 查無定論，需可靠來源才改

**裁決（2026-12-07）：暫不處理。**

- 「未唱報即發球屬犯規」（`guide.scoring.calloutRule`、`guide.fouls.serveFaults`）：2026 規則書 6.C.1 只明文「邊報邊發」犯規，完全未報是否犯規查無條文（R1 查證）。
- 「JOOLA 在台灣沒有正式代理」可能過時（momo 有公司貨標示但未載代理商，R1 查證）。

### V5 `reason` 欄位另開 change（F3 移出）

**裁決（2026-12-07）：開 change `target-score-lock-reason`。**

F3 propose 實測範圍過大而移出，建議另開 `target-score-lock-reason`（細節見封存 `2026-12-07-post-i18n-cleanup` design Open Questions 1）：
刪 `TargetScoreLockResult.reason` 與 `TARGET_SCORE_LOCKED_REASON`（`scoreboard-binding.test.ts` 8 處斷言、`RoundControls.tsx:104`）；
`round-lifecycle`「開始計分後鎖定本輪目標分數」（1,602 字）MODIFIED 並拆成至少 4 條各 ≤ 500 字；`match-stage`「目標分數選擇器」MODIFIED；
允許清單刪 `scoreboard-binding.ts` 一項，連動 `i18n`「對戰頁與參賽者頁不在寫死漢字的允許清單內」MODIFIED、`hardcoded-han-final.test.ts` 的 `FINAL_PATHS`、`hardcoded-han-matchmaker.test.ts`。
屬 spec 結構調整加允許清單收窄，產品行為不變；**要不要開、何時開由使用者決定**。開的話一併改 `labels.ts` 中 `ROUND_TIMER_LOCKED_REASON` 提及 reason 的 JSDoc。

---

## 不建議現在做的

| 項目 | 不做的理由 |
|---|---|
| **框架升級後改用 `proxy.ts`**：Next 升到 16.4.5 以上、wrangler 4.148 以上、OpenNext 1.20.19 以上，再把 `middleware.ts` 改名 `proxy.ts`（S0 發現；目前每次 dev／build 都有棄用警告） | 等於一次框架升級，需全面重驗 preview、build、E2E 與 CF Workers Builds，規模遠大於修補 |
| **OpenNext 靜態資源快取為唯讀**：日後若加 revalidate／ISR 頁面，需改用 R2 | 要建遠端資源，違反「不對遠端 CF 資源操作」；目前也沒有 ISR 頁面 |
| sitemap、robots、Open Graph 圖片與 `metadataBase` | 新功能，不屬修補 |
| 第三種語系（架構已可容納，只需新增 `messages/<locale>.json` 與資料模組） | 新功能 |
| 依瀏覽器語言自動導向 | 新功能；雙語系 D2 已定案不做，要開需使用者重新裁決 |
| **L1 殘留的 404 邊角**：`/foo.txt/health`、`/foo.txt/scoreboard` 這類「非法語系值＋ƒ 子路由」在 build 下 SSR 仍是 `__next_error__` 外殼（`main` 上原為完整 404，屬小迴歸）；`/en/foo.html` 這類帶副檔名的 `/en` 路徑不經 middleware，404 以中文渲染 | 要刻意構造網址才碰得到，效益低；改 middleware matcher 風險高於收益 |
| `ExportActions` 存 descriptor、render 時翻譯；三個資料區段元件在 setState 當下翻譯，作法不一 | 行為正確（換語系為整頁導向），只是風格不一 |
| **F3 殘留註解措辭**（F3 design Open Questions 6、7）：`hardcoded-han-allowlist.ts` 第 2 行 `path` JSDoc「以 / 結尾為目錄前綴」與第 10 行「各 change 翻譯完成後刪除對應項目」；`packages/pickball-core/src/matchmaker/labels.ts` 檔頭「單一來源」敘述、`TEAM_LABELS`／`FORMAT_LABEL`／`DOUBLES_COMPOSITION_LABEL` JSDoc 仍寫「顯示文案」 | 只是註解歷史描述，不影響行為；下次有 change 動到這兩檔時順手改 |
| **`navbar-account-entry.spec.ts:42` 註解理由不完整**（F4 design Open Questions 2）：註解說 `:last-child` 在帳號入口不存在時會取到 `<nav>`，L9 加語系切換鈕後 `:last-child` 其實是切換鈕；選擇器 `nav ~ *` 本身正確 | 只是測試註解；下次動到該檔時順手改 |
| **既有 spec 品質**：22 份主 spec 在 `validate --strict` 下共 164 則 warning（超長 Requirement、Purpose 佔位） | 量大且多為格式；新 capability 的 Purpose 佔位無法經 delta 修正。重複標題已拆進 F4 |

---

## 各棒紀錄

### F1 e2e-timing-stability（2026-12-06 完成）

- 改動：三個既有測試檔共 +4／−2——`metadata.spec.ts` 加 `test.setTimeout(120_000)`、`tour.spec.ts:38` 的 `toHaveURL` 帶 `timeout: 15_000`、`helpers/user-data.ts` 的 `GET /api/session` 帶 Playwright 內建 `maxRetries: 1`（只重試 `ECONNRESET`；runbook 原寫 `history-sync.spec.ts:54`，實際發請求的是 6 個 user-data spec 共用的 `expectedUserHeaders()`）。delta：`dev-workflow` ADDED「E2E 測試的等待上限須涵蓋實際負載」。
- TDD：無真紅燈（tests/** 例外層），標 regression guard／E2E 驗收。
- verify 兩輪：0／0／2 → 0／0／0（兩條皆文件措辭）。
- gate（HEAD `f7f11ec3`）全綠；i18n 連跑兩次 82／82，`metadata.spec.ts:56` 42.4 秒、7.8 秒（首跑超過原 30 秒上限）；webkit 3/3 連跑兩次 58／58，`tour.spec.ts:31` 3.5、13.3 秒；user-data 無 `ECONNRESET`。i18n 首段 webServer 啟動逾時兩次，重新預熱後通過（教訓 14／17）。
- 封存後 strict 0 ERROR／164 WARNING；`dev-workflow` 無重複標題。合併後 tsc exit 0；單元前端 254／1535、核心 13／36 全綠，後端首跑 `expected-user-guard.test.ts` 一條 5 秒逾時（load 24，他專案佔用），單檔 6／6、雙鎖重跑整套 29／240 全綠。

### F2 ui-small-fixes（2026-12-07 完成）

- 改動：`components/ui/dialog.tsx` 兩處關閉鈕改取 `ui.dialog.close`（`ui` 登記於 matchmaker、scoreboard 兩範圍）；對戰分配五頁加 `generateMetadata`（新增 `players/layout.tsx`、`stats/layout.tsx`），標題 `<頁名> | 匹克球指南`／`<Page Name> | Pickleball Guide`；`/tour` 窄版 45 個 `max-[375px]:` token（`TourSkipButton` 與六個 stage，375 以上不變）；`metadata.spec.ts` 上限 120→240 秒。delta：`i18n` ADDED ×2＋MODIFIED「client 元件只收到所需的 namespace」、`tour-experience` ADDED 320px、`dev-workflow` MODIFIED。既有測試檔改 11 個、新增 3 個，皆列於 design。
- TDD：`metadata.test.ts` 五頁 it 真紅燈（`generate is not a function`）；`dialog` 單元測試真紅燈；E2E 屬驗收。
- **使用者裁決**：首頁 Hero CTA「進入完整體驗 →」在 320×568 位於首屏之下（中文差 18px、英文差 210px）但未裁切、可捲動抵達——2026-12-07 使用者決定**不修**，結案。英文 375 寬計數列與跳過鈕 1px 行框重疊不處理。
- verify 四輪：0／0／3 → 0／0／1 → 0／0／2 → 0／0／1，全部修正（皆測試寫法或文件描述），處置見封存 design「Verify 處置紀錄」。
- gate：第一次整組 mobile-chrome 1 failed（404 頁標題，伴隨 `ChunkLoadError`）、mobile-safari 第 2 片 37 failed（對戰分配四子頁內容未出現），其餘全過；重跑 mobile-chrome 該檔 2／2、mobile-safari 第 2 片 50 passed／1 failed（`player-roster.spec.ts`「實力分級表連結」新分頁首頁 30 秒內未渲染，load 27～45）；該 test 同負載輪流對照 `main` 與 HEAD 各 6／6（2.9～4.9s 對 3.0～8.6s），判定負載與 dev server 狀態造成，非迴歸。i18n 連跑兩次 85／85，`metadata.spec.ts` 29.8 秒、14.3 秒（補跑第一次因 Google 字型下載失敗卡住 34 分鐘，中止後重跑）；首頁 CTA 所在第 3 片 webkit、mobile-safari 各連跑兩次 58／58。preview 十頁標題正確、L9 檢查 check_exit=0。中文可見文字 12 頁比對：差異只有五個頁面標題、測驗首題隨機、health 時間戳與延遲。
- 合併 `87d3fda0`；合併後 tsc exit 0；單元前端 255／1538、後端 29／240、核心 13／36 全綠；封存後 strict 0 ERROR／164 WARNING，`i18n`、`tour-experience`、`dev-workflow` 無重複標題；術語表追加「F2 追加」4 列。

### F3 post-i18n-cleanup（2026-12-07 完成）

- 改動：`ServeIndicator.tsx` 加 `"use client"`；`labels.ts` 刪 4 個零使用者常數（`TEAM_LABELS_BY_KEY`、`SWAP_PLAYER_LABEL`、`SWAP_PLAYER_NO_CANDIDATE_LABEL`、`ROUND_TIMER_OFF_LABEL`），保留者 JSDoc 改為「zh-TW 參考值」；允許清單刪 `I18nChangeId`、`removeIn` 收窄為 `null`（五個逐 change 守門測試改斷言 `null`）；`guide`／`tour` 英文 E2E 改斷言 console error 與 pageerror 全空（無白名單）；後端 `matchmaker-score.test.ts` 補 6 處不帶 `code` 斷言；`toSample` 訊息帶索引；`matchmaker-data-transfer.spec.ts` 過時註解改寫；`nextjs-pickball/CLAUDE.md:144` 改為三個 client page。delta：`i18n` ADDED「英文首頁與互動體驗頁在瀏覽器中沒有 console 錯誤」＋MODIFIED ×2。既有測試檔改 11 個，皆列於 design。
- 移出／結案：`reason` 欄位改列 V5；過期檢查漏洞已由 L9 最終清單測試堵住，結案。
- TDD：無真紅燈，regression guard 為 2.1、3.1、3.3、4.1，E2E 屬驗收。
- verify 四輪：0／1／2 → 0／1／2 → 0／0／1 → 0／0／0，處置見封存 design「Verify 處置紀錄」。
- gate（HEAD `ed24983b`）：i18n 85、chromium 176、firefox 163＋13 skipped、mobile-chrome 173＋3 skipped、user-data 50、recording 12、webkit 54／51／58、mobile-safari 54／51／58，第 3 片 webkit、mobile-safari 各再跑一次 58／58；guide/tour console 檢查每次 13／0。i18n 第 2 次 84／1 failed（`routing.spec.ts:165` 404 頁第 3 次直接開啟時 `global-not-found` chunk 載入失敗，同時段 dev log 有 Google 字型逾時，與 F2 mobile-chrome 失敗同型）；網路恢復後第 3 次 85／85，以第 1、3 次為連跑兩次全過。metadata 17.4、8.3、4.0 秒。preview 不需跑（路由表與 F2 相同）。中文可見文字 12 頁比對：只有測驗首題隨機、health 時間戳與延遲（F3 擷取首次也因字型逾時卡住，補擷取）。
- 合併 `93dfb070`；合併後 tsc exit 0；單元前端 255／1538、後端 29／240、核心 13／36 全綠；封存後 strict 0 ERROR／164 WARNING，`i18n` 無重複標題；術語表不追加。

### F4 spec-hygiene（2026-12-07 完成）

- 改動：只改 spec。`site-navbar`「navbar 帳號入口於各寬度可見且預留固定寬度」MODIFIED 括註改為「緊接在 `<nav>` 之後的元素，即帳號入口；其後的語系切換鈕不在此列」；`i18n`「各頁 metadata 依語系產生」MODIFIED 括號加「例如」（補列五頁會超過 500 字）；`player-roster` Scenario「刪除參賽者」（純函式）改名「刪除參賽者後其餘參賽者順序不變」、`backend-database`「user_id 必須參照既有使用者」改名「matchmaker_players 的 user_id 必須參照既有使用者」。
- **openspec 1.17 沒有 Scenario 改名語法**：MODIFIED 少了任何舊 Scenario 名稱就被 validate／archive 拒絕，改用 RENAMED（暫名）→ REMOVED → ADDED（原名）三步；代價是該 Requirement 封存後移到主 spec 檔尾。`backend-database` 該 Requirement 本文 826 字，ADDED 會讓 change 層級 `--strict` 多 1 個 WARNING（exit 1）——coordinator 裁決接受（design D4 記錄在案），封存後主 spec 仍 0 ERROR／164 WARNING，淨增 0。
- TDD 不適用（無程式碼）。E2E：`git diff ed24983b HEAD -- nextjs-pickball hono-pickball packages` 0 bytes，產品與測試程式碼樹與 F3 gate 已驗證者相同，取代全瀏覽器 gate（design D7）；preview 不跑。
- apply 審查：Stage 1（sonnet）PASS、Final（opus）PASS，皆無必修。verify 三輪：0／0／3 → 0／0／1 → 0／0／0。
- 合併 `796513fd`；合併後 tsc exit 0；封存後 strict 0 ERROR／164 WARNING，`site-navbar`、`player-roster`、`i18n`、`backend-database` 皆無重複標題（整批完成判準 3 達成）。

### V5 target-score-lock-reason（2026-12-07 完成）

- 改動：`scoreboard-binding.ts` 刪 `TargetScoreLockResult.reason` 與 `TARGET_SCORE_LOCKED_REASON`，`isTargetScoreLocked` 改回傳 `{ locked }`（保留物件形狀，主 spec 與呼叫端皆讀 `.locked`）；允許清單刪 `scoreboard-binding.ts`（28→27 項），`FINAL_PATHS`、`hardcoded-han-matchmaker.test.ts` 同步；`labels.ts`、`RoundControls.tsx`、`useRoundStore.ts` 只改註解（後兩者為 coordinator 依 Open Questions 5 擴大）。delta：`round-lifecycle`「開始計分後鎖定本輪目標分數」（1,611 字）拆成原名＋4 條、`match-stage`「目標分數選擇器」（1,498 字）拆成原名＋3 條、`i18n` 例外檔三改二，皆用三步寫法；封存後主 spec WARNING 164→162。既有測試檔改 4 個。
- TDD：2.1（9 failed：多了 `reason`）、2.2（允許清單守門 2 failed）真紅燈各自 commit；GREEN 同一 commit 刪常數與清單項目。
- verify 四輪：0／1／2 → 0／0／1 → 0／0／1 → 0／0／0。
- gate：第一次 i18n 85、chromium 176 後，其餘 project 全在 globalSetup 登入逾時；重跑 mobile-chrome 自 `api-health` 起 40 failed，查出 5～7 小時前殘留 22 個 workerd／next-server（含 `/tmp/pickball-main` 複本）——kill 後全部重跑全過（firefox 163＋13、mobile-chrome 173＋3、user-data 50、recording 12、webkit 54／51／58、mobile-safari 54／51／58，第 3 片各再 58）。i18n 第 2 次 67／18 failed（對戰分配子頁未渲染，長序列後 dev server 劣化），重新預熱後第 3 次 85／85。指定三條鎖定相關 E2E 五個 project 皆過。中文可見文字只差測驗首題與 health。
- 合併 `6175e24f`；合併後 tsc exit 0；單元前端 255／1539、後端 29／240、核心 13／36；封存後 strict 0 ERROR／162 WARNING，三份主 spec 無重複。

### V2 guide-rule-errata（2026-12-07 完成）

- 改動（中英同步，依 2026 USA Pickleball Official Rulebook，https://usapickleball.org/docs/rules/USAP-Official-Rulebook.pdf）：測驗 court-04 解說改為「兩側邊線處 36 英吋」（3.B.6；與 `guide.court.p3` 同用語，使用者未要求寫「外緣」，coordinator 裁決不寫）；`guide.scoring.tip` 補「此制度下報分只報兩個數字（發球方分數—接球方分數），雙打每次換邊前只有一位發球員，發球方輸掉回合即換邊發球」（14.A.3、14.A.5）；`guide.fouls.p2` 主詞改「發球員」並比照 `scoring.p1` 分述單打／雙打。runbook 原稱 R1 封存 design 有建議定稿，實際不存在，措辭為本 change 依條文撰寫。delta：`quiz`、`pickleball-guide-page` 各 MODIFIED 一條（499／498 字）。既有測試檔改 3 個（含中文首頁快照）。
- TDD：3 個新 it 真紅燈（3 failed／18 passed）；apply 後 coordinator 依審查建議收斂 `scoring.tip` 措辭（限定拉力計分語境、英文改分號），另走一次 RED（1 failed）→ GREEN。
- verify 四輪：0／2／1 → 0／0／1 → 0／1／0 → 0／0／0。
- gate：i18n 84／1（`locale-switcher` 從 404 頁切換，`global-not-found` ChunkLoadError）、第 2 次 85／85；其餘全過（webkit 第 2、3 片因腳本錯誤另跑 51、58）。中文可見文字差異只有兩行勘誤、測驗首題、health。
- **i18n 對照（使用者指示）**：同條件連跑兩次——F3 合併前 main `bce9ba37` 85／85、84／1 failed（404 頁同一 ChunkLoadError）；V2 HEAD 85／85、85／85。**404 頁 `global-not-found` chunk 偶發載入失敗在本批之前就存在**，F2、F3、V2 遇到的都是它，非迴歸。V5 的 18 failed（對戰分配子頁未渲染）未做對照，判定依據為長序列末段 dev server 劣化。
- 合併 `245e344c`；合併後 tsc exit 0；單元前端 255／1542、後端 29／240、核心 13／36；封存後 strict 0 ERROR／162 WARNING，兩份主 spec 無重複。

### V1 route-view-transition（2026-12-07 完成）

- 根因：`app/site-document.tsx` 外殼 `<ViewTransition>` 只對應 enter／exit 且 `default="none"`；外殼跨導覽不重新掛載，換頁屬 update，因此過場從未啟動（main 上六個操作 `startViewTransition` 皆 0 次）。修正只在該檔加 `update` 對應；`globals.css`、`TourSkipButton.tsx` 只改註解。delta：`tour-experience` MODIFIED「首頁 CTA 串接並觸發方向性過場」拆出 ADDED「換頁過場依 transition type 播放方向性動畫」「換頁過場尊重 prefers-reduced-motion」，`site-navbar` MODIFIED「全域導航列」。
- 裁決：dev server 有 4～15% 漏播（Next 內部 deferred commit 吃掉 transition types，`next start` 36／36）——不在產品程式繞道，E2E 每條最多 3 次並記 `vt-attempts`，方向錯立即失敗，preview 必跑且須第 1 次即過；apply 期間不跑 E2E（不開例外）。
- TDD：新 E2E 探針＋6＋1 條 spec。apply 未實跑；coordinator 於 gate 前在只還原 `site-document.tsx` 的複本實跑 chromium＋i18n 6 failed／1 passed（皆「3 次嘗試皆未量到預期的過場」，通過者為 regression guard「瀏覽器上一頁不播放過場」），HEAD 7 passed。
- verify 三輪：0／0／3 → 0／0／3 → 0／0／0。
- gate：i18n 86、chromium 182、mobile-chrome 179＋3、user-data 50、recording 12、webkit 56／53／60、mobile-safari 56／53／60、第 3 片重跑各 60、i18n 第 2 次 86；firefox 168＋13／1 failed（`quiz.spec.ts:49` console 100 筆 Noto Sans TC 字型下載中斷，load 17～22）——firefox `quiz.spec.ts` `--repeat-each=5` HEAD 20／20、main 20／20，判負載偶發。`vt-attempts`：chromium／firefox／mobile-chrome／i18n 全為 1，webkit 2 條、mobile-safari 1 條需第 2 次（dev 漏播只見於 WebKit 系）。中文可見文字無差異（main 首次 dump 404 頁逾時，預熱後重抓）。
- preview（:8790）：7 passed，6 條 `vt-attempts` 皆 1。
- 合併 `0f8b19f8`；合併後 tsc exit 0；單元前端 255／1542、後端 29／240、核心 13／36；封存後 strict 0 ERROR／161 WARNING（文字輸出「24 items：1 passed／23 failed」是 `--strict` 把 WARNING 視為不通過，23 項失敗全為 WARNING、無 ERROR；非 strict 0 項失敗；V1 前 main `74f09d80` 同為 23 failed、162 WARNING）；`tour-experience` 12／35、`site-navbar` 10／60，無重複標題。

## 教訓

沿用 `docs/i18n-runbook-l1-l9.md`「教訓」1～18，特別是：14／15／17（清 `.next` 後要預熱、gate 偵測 webServer 逾時自動重來）、
16（溢出掃描限定產品範圍）、13（preview 在最終 HEAD 重跑）。另加：

19. **對照 `main` 用 APFS 複本，不在主資料夾切分支**（2026-12-06 雙語系 S1）：複本內 pnpm 的相對 symlink 可直接用；用完刪除。
20. **Stop hook 報 `.next/dev/types/routes.d.ts` 型別錯誤**：多半是 webServer 逾時留下的過期檔，`rm -rf nextjs-pickball/.next` 後重跑 tsc。
21. **關 dev server 要用 cwd 判斷，不用指令字串**（F2）：`next-server (v16.2.9)` 的指令列不含路徑，`ps -o command= | grep <repo>` 會漏掉，下一個 dev server 撞 port 只回 500；改用 `lsof -a -p <pid> -d cwd -Fn` 比對 repo 路徑。
22. **dev server 卡在 Google 字型時單一 test 會跑到幾十分鐘**（F2）：log 大量 `Error while requesting resource`／`next/font: warning` 時直接中止、確認網路後清 `.next` 重跑，不要等。
23. **openspec 改 Scenario 標題要用三步**（F4）：MODIFIED 以 Scenario 名稱比對、會拒絕「少了舊名」；改名須 RENAMED 暫名 → REMOVED → ADDED 原名，Requirement 會移到檔尾，ADDED 也會量 500 字上限。
24. **gate 前先清光本專案所有殘留 server**（V5）：只看 :3005／:8787 不夠——比對 main 的 `/tmp/pickball-main` 複本與中斷的 run 會留下孤兒 workerd（不佔 port 但仍在 dev registry 註冊同名 Worker），症狀是 globalSetup 登入逾時或 `api-health` 起整片失敗。以 `ps` 找 `workerd|wrangler|next-server`，依 `lsof -a -p <pid> -d cwd` 路徑含 `nextjs-pickball` 或 `pickball-main` 者全數 kill。
25. **gate 腳本的 shell 函式要用 `local` 變數**（V2）：清程序函式用了全域 `for p in …`，覆寫外層 `for p in webkit mobile-safari` 迴圈變數，後續 shard 以 PID 當 project 名執行；log 名稱出現數字（如 `5100-2`）就是這個症狀。
26. **「i18n 連跑兩次」遇偶發失敗時，對照 main 再下結論**（V2，使用者指示）：用 APFS 複本在同條件（清 `.next`、預熱、連跑兩次不重啟）跑 main 與 HEAD；main 也失敗才判定非迴歸。
27. **E2E 測過場要能區分「沒播」與「播錯方向」**（V1）：dev server 有框架層漏播，只對「完全沒呼叫 `startViewTransition`」重試，方向錯誤立即失敗；正式模式（preview）要求第 1 次即過，才能把 dev 偶發與產品錯誤分開。
