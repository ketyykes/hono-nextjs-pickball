# Design: guide-quiz-rules-corrections

## Context

- 現況（propose 時 `main@0667e797`，L8 `i18n-quiz` 合併 `fae43705`、封存 `730cda74` 之後）：指南與測驗題庫兩個語系都已上線在 `/`、`/en`、`/quiz`、`/en/quiz`（`/en` 仍 `noindex`、無切換鈕，L9 才開放）。
- L7、L8 翻譯時發現中文規則敘述有誤，但 i18n 批次規定「中文文案逐字不變」，所以中文照原樣保留；L8 verify 只把英文 `serve-05`、`score-01`、`two-bounce-03` 改成較正確的說法，兩語系因此不一致。
- 使用者 2026-12-06 追加 R1（runbook「使用者已定案」第 5 點）：**明確授權修改中文內容**，中英同步，排在 L8 之後、L9 之前。查證依據為 coordinator 派 opus 完成的查證報告（2026 USA Pickleball Official Rulebook 條號＋來源 URL）。查證報告放在 `/tmp`，不保證留存，所以本檔「查證依據」一節收錄 R1 範圍內每一項的完整依據與定稿，apply 只以本檔為準，不需重新上網查證。
- 內容的位置：
  - 測驗題庫：中文 `nextjs-pickball/data/quiz/questions.ts`（`QUESTION_BANK`）、英文 `data/quiz/questions.en.ts`（`QUESTION_BANK_EN`），以 `questions.en.test.ts` 綁住結構一致（id、題型、選項數、正解）。
  - 指南散文：`nextjs-pickball/messages/{zh-TW,en}.json` 的 `guide` namespace，由各段落元件以 `t.rich` 渲染（`<strong>` 標籤，兩語系標籤集合由 `messages/rich-tags.test.ts` 綁住）。
  - 品牌卡：`nextjs-pickball/data/guide/brands.ts`、`brands.en.ts` 的 `origin`（`BrandCard` 以 `<div>` 顯示，不在強調片段內）。
- 中文首頁有逐字快照守門：`app/[locale]/page.zh-text.test.tsx`（L7 新增，快照 `app/[locale]/__snapshots__/page.zh-text.test.tsx.snap`，記錄 `text`、`ariaLabels`、`emphasis`、`blocks`）。指南勘誤必然讓 `text` 與 `blocks` 改變；測驗題庫不在任何快照內。
- 主 spec 中沒有 Scenario 引用被勘誤的文字（propose 時以 grep 掃 `openspec/specs/**` 的中英關鍵字確認），但有三條 Requirement 寫明「中文內容不變」，與本 change 直接衝突，需 MODIFIED（見 Decision「delta spec」）。

## Goals

1. 指南九處、測驗七題的規則與事實敘述與 2026 USA Pickleball Official Rulebook（及器材、品牌的官方來源）一致，中英文同步。
2. 每一處修正都有單元測試守住：新說法的關鍵片段存在、舊錯誤說法不再出現。
3. 題目 `id`、題型、選項個數、`correctIndex`、`correct` 全部不變；翻譯檔 key 集合與 rich text 標籤不變。
4. 既有測試只動中文首頁快照，且差異可機械驗證只含勘誤文字。

## Non-Goals

- 不改「未唱報即發球屬犯規」（`guide.scoring.calloutRule`、`guide.fouls.serveFaults`）與 JOOLA「在台灣沒有正式代理」（`guide.twMarket.tip`）：查無定論，見「不在範圍」。
- 不改 `guide.serve.title`（「發球必須「由下往上」」／`Serve underhand, …`）與結論卡「下手發球打對角」：見「不在範圍」第 3 點（coordinator 2026-12-06 裁決）。`guide.serve.p1` 第一句則納入本 change（G5）。
- 不改查證報告標為正確的其他題目與段落（`serve-04`、`foul-01`、`equip-*`、兩跳規則三題、`guide.court`、`guide.fouls.p2` 等）。
- 不改互動體驗（`tour` namespace）、測驗介面文案（`quiz` namespace）、版面與互動。首頁指南的 `data/guide/kitchenMyths{,.en}.ts`（由 `components/guide/KitchenSection.tsx` 渲染）經查證與規則書一致，不改，理由見「查證依據」末段。
- 不改 runbook（術語表新增只列建議，由 coordinator 收錄）；不新增、不修改 E2E。

## 查證依據

主要來源：**2026 USA Pickleball Official Rulebook**（https://usapickleball.org/docs/rules/USAP-Official-Rulebook.pdf ，封面與頁尾皆標「2026 USA Pickleball Official Rulebook」）。2026 版重編章節：計分第 4 節、站位與發球順序第 5 節、報分第 6 節、發球第 7 節、界線判定第 8 節。括號內的 2025 條號轉引自次要來源 playpickleball.com，未以官方 2025 PDF 核對。規則書英文原文照錄如下，引號內為原文。

以下「現有原文」皆取自 `main@0667e797`；「定稿」為 apply 時**逐字**寫入的值（中文全形標點照錄；`<strong>` 標籤照錄）。未列出的欄位不改。

### Q1 測驗 `serve-05`：發球落在 Kitchen line

- **現有原文**
  - 中文選項 0：「失誤，換邊發球」
  - 中文解說：「發球時球落在非截擊區任何邊線上（包括 Kitchen line）皆視為落入 Kitchen，判發球失誤，換邊發球。」
  - 英文選項 0（L8 已改）：`Fault, loss of serve`
  - 英文解說（L8 已改）：`A serve that lands on any line of the Kitchen (Non-Volley Zone), including the Kitchen line, counts as landing in the Kitchen. It is a service fault, and the server loses the serve.`
- **錯在哪**：「壓線算落入 Kitchen、判發球失誤」正確；錯在「換邊發球」（side out）。發球失誤的結果是發球員失去發球權，不一定換邊：單打換邊；雙打第一發球員失誤改由隊友發；第二發球員（含每局開局的首發球員）失誤才換邊。英文正確但只講一半。
- **條號**
  - 3.A.4.c：「All lines that bound the non-volley zone are part of the zone.」
  - 7.E.2：「Fault – Serve Lands in Non-Volley Zone. When a served ball lands in the non-volley zone, it is a fault against the server.」
  - 8.C：「A served ball that does not land in the correct service court on the opponent's end of the court, including one that lands on the non-volley zone line, is "out."」
  - 5.A.3：「A side out occurs after the server loses a rally.」
  - 5.B：「Both players on a team will serve before a side out is declared, except at the start of each game when only the starting server will serve as a second server before a side out is declared.」
  - 5.B.5／5.B.6：第一發球員輸掉 rally 後「The serve then passes to the second server.」；第二發球員輸掉 rally「which results in a side out.」
- **定稿**
  - 中文選項 0：「失誤，失去發球權」
  - 中文解說：「發球落在非截擊區任何邊線上（包括 Kitchen line）都算落入 Kitchen，判發球失誤，發球員失去發球權：單打直接換邊發球；雙打若是第一發球員，改由隊友接著發，第二發球員失誤才換邊發球。」
  - 英文選項 0：不變（`Fault, loss of serve`）
  - 英文解說：`A serve that lands on any line of the Kitchen (Non-Volley Zone), including the Kitchen line, counts as landing in the Kitchen. It is a service fault, and the server loses the serve: in singles, that is a side out; in doubles, server 1's fault passes the serve to server 2, and only server 2's fault is a side out.`
  - 題目、其他選項、`correctIndex: 0`：不變

### Q2 測驗 `serve-01`：腰部以下與下手發球

- **現有原文**
  - 中文題目：「發球時，球拍擊球點必須在身體哪個部位以下？」
  - 中文解說：「匹克球規定發球必須為下手式（underhand），擊球點必須在腰部（肚臍）以下。」
  - 英文題目：`When serving, the paddle must contact the ball below which part of the body?`
  - 英文解說：`Pickleball serves must be underhand, and the ball must be contacted below the waist (navel level).`
- **錯在哪**
  1. 三項揮拍要求只適用凌空發球（volley serve），題目與解說寫成所有發球都要遵守；落地發球（drop serve）不受限制。
  2. 「肚臍」已不是規則定義：2026 規則書全文沒有 navel 一字；前規則委員會主席 Mark Peifer 指出最後一次把肚臍列為腰部參考點是 2020 年版（https://thepickler.com/pickleball-blog/qa-wheres-the-waist ）。
  3. 規則書沒有「underhand」一詞，規定的是三項動作要求。
  4. 規定的是擊球瞬間「球」的高度，不是揮拍的擊球點。
  5. 解說的三項限制用詞與指南 `guide.serve.p1`（G5）一致：球拍呈明顯的向上弧線、拍頭最高點不得高於手腕關節最高處（第 1 輪審查 S3；對齊後長度仍適合解說，不另做簡化）。
- **條號**（2026 7.C；2025 為 4.A.7.a～c）
  - 7.C：「Volley Serve. The service motion for a volley serve must comply with Rules 7.C.1 through 7.C.4.」
  - 7.C.1：「The server's paddle must be moving in a clear upward arc when the paddle contacts the ball.」
  - 7.C.2：「The highest point of the paddle head must clearly not be above the highest part of the server's wrist joint when the paddle contacts the ball.」
  - 7.C.3：「The ball must clearly be no higher than the server's waist when the paddle contacts the ball.」
  - 7.D（2025 為 4.A.8，4.A.8.c 明文排除凌空發球的限制）：落地發球只列放球要求（7.D.1 自然高度、7.D.2 不得推送或拋出、7.D.3 彈跳次數不限、7.D.4 落點不限），沒有 7.C 的三項限制。
- **定稿**
  - 中文題目：「以凌空發球（球未落地就擊球）發球時，擊球瞬間球不得高於身體哪個部位？」
  - 中文解說：「凌空發球擊球瞬間，球不得高於腰部，球拍也須呈明顯的向上弧線，拍頭最高點不得高於手腕關節最高處；落地發球（Drop Serve）不受這三項限制。」
  - 英文題目：`On a volley serve, the ball must be no higher than which part of the body when the paddle contacts it?`
  - 英文解說：`On a volley serve, the ball must be no higher than the server's waist at contact; the paddle must also be moving in a clear upward arc, and the highest point of the paddle head must not be above the highest part of the wrist joint. A drop serve is exempt from all three requirements.`
  - 選項（腰部／肩膀／胸部／手肘；Waist／Shoulders／Chest／Elbow）、`correctIndex: 0`：不變

### Q3 測驗 `serve-02`：發球時腳的位置

- **現有原文**
  - 中文題目：「發球時，發球員的雙腳都必須在底線後方，不得踩線。」（`correct: true`）
  - 中文解說：「發球時雙腳必須在底線後方，且不得踩踏或越過底線及中線延伸線，直到球被擊出為止。」
  - 英文題目：`When serving, both of the server's feet must be behind the baseline without touching it.`
  - 英文解說：`When serving, both feet must stay behind the baseline and must not touch or cross the baseline or the imaginary extension of the centerline until the ball is struck.`
- **錯在哪**
  1. 「直到球被擊出為止」不對：規則只看擊球瞬間，擊球前踩到線再提起不算犯規。
  2. 「不得踩踏中線延伸線」不對：延長線屬於發球站位區，踩在上面合法，踩到線外才犯規。
  3. 漏了邊線延長線與「至少一腳著地」。
  4. 題目「雙腳都必須在底線後方」不精確：一腳懸空在場內上方、未觸地並不犯規。
- **條號**（2026 7.A；2025 為 4.A.4.a～c）
  - 7.A：「When the serve is hit, the server must be in compliance with Rules 7.A.1, 7.A.2 and 7.A.3.」
  - 7.A.1：「At least one of the server's feet must be in contact with the correct serving area when the serve is hit.」
  - 7.A.2：「Neither of the server's feet is allowed to be in contact with the court when the serve is hit.」；第 2 節定義 Court：「The area inside the outer dimensions of the baselines and sidelines.」（底線本身屬場內）
  - 7.A.3：「Neither of the server's feet is allowed to be in contact with the playing surface outside the correct serving area when the serve is hit.」
  - 3.A.4.g：「The right and left serving areas are bounded by and include the imaginary extensions of their adjacent sideline and the centerline.」
- **定稿**（`correct: true` 不變）
  - 中文題目：「發球擊球瞬間，發球員的雙腳都不得踩到底線或場內。」
  - 中文解說：「擊球瞬間至少一腳須在底線後方著地，雙腳都不得觸及底線或場內，也不得踩到邊線與中線延長線以外（踩在延長線上不算犯規）。」
  - 英文題目：`At the moment the serve is hit, neither of the server's feet may touch the baseline or the court.`
  - 英文解說：`At the moment the serve is hit, at least one foot must be on the ground behind the baseline, neither foot may touch the baseline or the court, and neither foot may touch the ground outside the imaginary extensions of the sideline and centerline (touching an extension itself is legal).`
  - 刻意不用「serving area」：術語表的「發球區」已對應 service court，避免混淆；「延長線」譯 imaginary extension 列入術語表新增建議。

### Q4 測驗 `score-01`：接球方贏得 rally 的結果

- **現有原文**
  - 中文解說：「傳統計分制中，只有正在發球的一方才能得分；接球方贏得 rally 只會獲得發球權，不得分。」
  - 英文解說（L8 已改）：`In traditional (side-out) scoring, only the serving side can score. When the receiving side wins a rally, it does not score a point; at most, it earns the serve.`
- **錯在哪**：中文「只會獲得發球權」錯。單打接球方贏 rally 換邊、取得發球權；雙打對方是第一發球員時，發球權轉給對方隊友，接球方仍是接球方；對方是第二發球員（含開局 0-0-2）時才換邊。英文用「at most」不算錯但沒講清楚。
- **條號**（2026；2025 為 4.F、4.G、4.B）：4.A「A point is scored by serving the ball and winning the rally.」；5.A.3、5.B.5、5.B.6（原文見 Q1）
- 用「第二發球員輸球才換邊」而非「再輸才換邊」、英文不寫 `also`：開局 0-0-2 的首發球員是第二發球員，第一次輸球就換邊，「再輸」會漏掉這種情況（第 1 輪審查 S1）。
- **定稿**（題目、選項、`correctIndex: 0` 不變）
  - 中文解說：「傳統計分制中，只有發球方能得分。接球方贏得 rally 不得分：單打直接換邊發球；雙打若是第一發球員輸球，改由其隊友發球，第二發球員輸球才換邊發球。」
  - 英文解說：`In traditional (side-out) scoring, only the serving side can score. When the receiving side wins a rally, it scores nothing: in singles, it is a side out; in doubles, the serve passes from server 1 to server 2, and only when server 2 loses a rally is it a side out.`

### Q5 測驗 `score-03`：報分用語（僅中文）

- **現有原文**
  - 中文解說：「雙打報分格式為「我方分–對方分–發球員編號」，例如「5-3-2」代表我方 5 分、對方 3 分、目前是 2 號球員發球。」
  - 英文解說（不改）：`The doubles score is called as "serving side score – receiving side score – server number". For example, "5-3-2" means the serving side has 5, the receiving side has 3, and server 2 is serving.`
- **錯在哪**：「我方」不清楚指哪一隊；規則是發球隊分數在前。英文已用 serving side／receiving side，與 `guide.scoring` 一致。
- **條號**：6.B.2「For doubles play, the score must be called as three numbers: serving team's score, then receiving team's score, then the server number.」
- **定稿**（題目、`correct: true` 不變）
  - 中文解說：「雙打報分格式為「發球方分數–接球方分數–發球員編號」，例如「5-3-2」代表發球方 5 分、接球方 3 分、目前是 2 號球員發球。」
  - 英文：不變

### Q6 測驗 `score-04`：雙打報分的第三個數字

- **現有原文**
  - 中文解說：「第三個數字是發球員編號：每隊各有 1 號和 2 號發球員，1 號先發，該局失去發球權後換 2 號，再失去才換邊。」
  - 英文解說：`The third number is the server number. Each team has a server 1 and a server 2: server 1 serves first, server 2 serves after server 1 loses the serve, and when server 2 also loses it, it is a side out.`
- **錯在哪**
  1. 1 號、2 號不是固定綁在球員身上：每次換邊後重新決定，依該隊比分應站在右側的人是 1 號（常見誤解）。5.B.2 的判定依據是「correctly positioned on the right side according to the team's score」，不是當下實際站的位置，定稿因此寫「依比分應站在右側」（第 1 輪審查 S1）；「2 號輸球才換邊」同 Q4 的理由。
  2. 漏了開局只有一位發球員、報 0-0-2 的例外。
  3. 「該局失去發球權」用詞不準，應為「輸掉 rally」。
- **條號**（2026；2025 開局 0-0-2 在 4.J）
  - 6.B.2：「To start each game, the score will be called as "zero – zero – two."」
  - 5.B.2：「After each side out, service begins with the player correctly positioned on the right side according to the team's score. For the duration of that team's service rotation, this player is designated as the first server and their partner is the second server. The starting server for the team that starts each game is designated as a second server for the team's first service rotation of that game.」
  - 5.B、5.B.5、5.B.6（原文見 Q1）
- **定稿**（題目、選項、`correctIndex: 0` 不變）
  - 中文解說：「第三個數字是發球員編號：每次換邊後，依比分應站在右側的球員為 1 號先發，輸掉 rally 後換隊友（2 號）發，2 號輸球才換邊發球。每局開局時，首發方只有一位發球員（報 0-0-2），輸一球即換邊發球。」
  - 英文解說：`The third number is the server number. After each side out, the player who should be on the right according to the team's score serves first as server 1; when the team loses a rally, the partner serves as server 2, and when server 2 loses a rally, it is a side out. At the start of each game, the first serving team gets only one server, so the score is called 0-0-2.`

### Q7 測驗 `foul-04`：接球方隊友的站位

- **現有原文**
  - 中文題目（不改）：「雙打中，接球方的隊友（非接球員）在比賽開始前可以站在哪裡？」
  - 中文選項 0：「場內任何合法位置」
  - 中文解說：「接球方隊友（非接球員）可以站在場內任何合法位置；只有發球員本身的站位有嚴格規定（底線後方）。」
  - 英文選項 0：`Any legal position on the court`
  - 英文解說：`The receiver's partner may stand in any legal position on the court. Only the server's position is strictly regulated (behind the baseline).`
- **錯在哪**：把接球方隊友的站位限在「場內」太窄；除發球員與接發球員外，其他球員只要在自己那一側，場內場外都可以站。正解不必改。
- **條號**：5.B.4「Except while serving and receiving, there is no restriction on the position of the players, on or off the court, as long as they are on their respective end of the net while the ball is live」
- **定稿**（題目、其他選項、`correctIndex: 0` 不變）
  - 中文選項 0：「己方一側的任何位置（場內場外皆可）」
  - 中文解說：「除了發球員與接發球員，其他球員只要站在己方這一側，場內場外任何位置都可以；發球員的站位有嚴格規定（擊球瞬間須在底線後方）。」
  - 英文選項 0：`Anywhere on their side of the net, on or off the court`
  - 英文解說：`Except for the server and the receiver, players may stand anywhere on their side of the net, on or off the court. The server's position is strictly regulated (behind the baseline when the serve is hit).`

### Q8 測驗 `two-bounce-03`：核對 L8 已改的英文（不改）

- 英文解說（L8 verify 改）：`The Two-Bounce Rule means the first two shots of every rally (the serve and the return) must bounce before they are hit: …`；中文解說：「兩跳規則確保前兩拍必須是落地球：…」。
- 查證報告將兩跳規則相關題目列為「與 2026 規則書一致」，兩語系皆不改；以 regression guard 守住（Decision「測試設計」）。

### G1 指南 `guide.starter.tip`：室內球與室外球

- **現有原文**
  - 中文：「…確認球的類型符合場地（室內球孔洞較小，室外球孔洞較大以抗風）、避免純木質套組。」
  - 英文：`…make sure the balls suit your court (indoor balls have smaller holes; outdoor balls have larger holes to resist wind), and avoid all-wood sets.`
- **錯在哪**：中英文都把孔洞大小寫反，且與測驗 `equip-04`（「室外球的孔洞比室內球更小、數量更多」，`correct: true`）矛盾。
- **依據**
  - 2026 Rulebook Figure 3-2 圖說：「The ball with larger holes is customarily used for indoor play (pictured on the left). The ball with smaller holes is customarily used for outdoor play (pictured on the right).」；3.C.1：「All approved balls are acceptable for indoor or outdoor play.」
  - USA Pickleball Equipment Standards Manual：孔洞 26～40 個、球重 0.78～0.935 oz（約 22.1～26.5 g）。由次要來源轉載的 2021 版讀到（https://www.pickleball.ph/uploads/1/2/5/9/125919777/-_official_equipment_standards_manual.pdf ），未取得官方最新版全文。
  - 典型產品：Franklin X-26 室內球 26 孔（https://www.academy.com/p/franklin-x-26-usapa-indoor-pickleball-12-pack ）、X-40 室外球 40 孔（https://www.macys.com/shop/product/franklin-sports-x-40-performance-outdoor-pickleballs-3-pack?ID=7351051 ）；Franklin 官網擋自動抓取，孔數取自零售商頁面。「室內約 26 孔、室外約 40 孔」是典型值，不是規則規定。
  - Selkirk 官方文章（2026-10-08，https://www.selkirk.com/blogs/paddles-and-product-education/the-difference-between-indoor-and-outdoor-pickleballs ）：室內球孔較大、較輕、較軟、球速較慢；室外球孔較多、接近 40 孔上限，塑膠較厚較硬以應付風，但較易裂。
- **定稿**
  - 中文：「優先選擇 <strong>USAPA 認證</strong>球拍（未來可參加正式比賽）、球拍重量應在 <strong>7.3–8.4 oz</strong>、確認球的類型符合場地（室內球孔洞較大、較輕軟；室外球孔洞較小且較多、球體較硬以抗風）、避免純木質套組。」
  - 英文：`Choose <strong>USA Pickleball (USAPA) approved</strong> paddles (so you can play sanctioned events later), look for a paddle weight of <strong>7.3–8.4 oz</strong>, make sure the balls suit your court (indoor balls have larger holes and are lighter and softer; outdoor balls have smaller, more numerous holes and a harder shell to handle wind), and avoid all-wood sets.`

### G2 指南品牌卡 JOOLA 的 `origin`

- **現有原文**：`brands.ts`「🇩🇪 德國（原桌球品牌）」；`brands.en.ts` `🇩🇪 Germany (originally a table tennis brand)`；同頁 `guide.twMarket.tip` 稱「Selkirk、JOOLA 等美國品牌」／`Selkirk, JOOLA and other American brands`——同一頁前後矛盾。
- **查證**
  - 1952 年在德國創立的桌球品牌（https://joola.com/about-us/ 、https://joola.com/blogs/updates/joola-an-origin-story ）。
  - 2006 年進入北美，由 Richard Lee 創立的 Sport Squad, Inc. 擔任北美經銷與授權商，總部在美國馬里蘭州 Rockville；2019 年 Sport Squad 收購德國的 JOOLA Tischtennis GmbH，母公司為美國公司。
  - 2022 年推出 JOOLA Pickleball；WTOP 以「Rockville's JOOLA」報導（https://wtop.com/business-finance/2022/04/rockvilles-joola-signs-top-ranked-player-to-launch-pickleball-line ）。
- **判定**：兩種說法都不算錯，但「德國」只講了起源；匹克球事業由美國總部經營、母公司也是美國公司，「美國品牌」較符合現況。兩處統一為美國，`twMarket.tip` 維持不變。
- **定稿**
  - `brands.ts`：「🇺🇸 美國（源自德國桌球品牌）」
  - `brands.en.ts`：`🇺🇸 USA (originally a German table tennis brand)`
  - 既有 `app/emojiFree.test.ts`「品牌產地以國旗 emoji 加國家或地區名稱開頭」的 `^國旗 (美國|德國|奧地利|台灣)` 仍成立（不改檔）。

### G3 指南 `guide.scoring.p1`

- **現有原文**
  - 中文：「匹克球採用<strong>邊際計分制（Side-Out Scoring）</strong>：只有發球方能得分。接球方即使贏得該回合，也只是拿回發球權而已，不會得到任何分數。」
  - 英文：`Pickleball uses <strong>traditional (side-out) scoring</strong>: only the serving side can score. If the receiving side wins the rally, it only wins back the serve and scores nothing.`
- **錯在哪**：與 Q4 同樣的錯——接球方贏回合不一定拿回發球權（雙打第一發球員輸球只換隊友發）。定稿的主詞用「發球員」失去發球權，不寫「發球方失去發球權」：第 2 節 Side Out 定義為「The awarding of the serve to the opposing team after a singles player or doubles team loses its serve.」，「發球方（隊伍）失去發球權」就等於換邊，會與後半句「第一發球員輸球只換隊友發」矛盾（第 1 輪審查 C1）。
- **條號**：4.A、5.A.3、5.B.5、5.B.6（原文見 Q1、Q4）；第 2 節 Side Out 定義（原文如上）
- **定稿**
  - 中文：「匹克球採用<strong>邊際計分制（Side-Out Scoring）</strong>：只有發球方能得分。接球方即使贏得該回合也不得分，只會讓發球員失去發球權：單打的發球員或雙打的第二發球員輸球時，即換邊發球；雙打的第一發球員輸球時，則換隊友發球。」
  - 英文：`Pickleball uses <strong>traditional (side-out) scoring</strong>: only the serving side can score. If the receiving side wins the rally, it scores nothing and the server loses the serve: in singles, or when the second server loses a rally in doubles, it is a side out; when the first server loses a rally in doubles, the serve passes to their partner.`
  - 指南段落用規則專有詞 first server／second server（術語表「第一位發球員／第二發球員」），測驗題沿用 L8 的 server 1／server 2（術語表「發球員編號」），兩者並存，與既有譯法一致。

### G4 指南 `guide.scoring.tip`：拉力計分

- **現有原文**
  - 中文：「新增了<strong>拉力計分法（Rally Scoring）</strong>作為選擇性規則，每回合勝方皆可得分，但決勝分仍須由發球方取得。此制度目前僅限部分錦標賽使用。」
  - 英文：`<strong>Rally scoring</strong> has been added as an optional rule: the winner of every rally scores, but the game-winning point must still be won by the serving side. It is currently used only in some tournaments.`
- **錯在哪**
  1. 「決勝分仍須由發球方取得」（舊稱 freeze）在 2026 規則書已無此限制：14.A.2 只寫每回合勝方得分。多個次要來源指出 2026 年取消此條（例如 https://pickleballunion.com/usa-pickleball-2026-rule-changes/ ）；定稿只陳述 2026 規則現況，不寫取消年份。
  2. 「僅限部分錦標賽使用」不精確：14.A 是單打與雙打都可採用的暫行選項（Provisional）；錦標賽由主辦單位決定是否採用，但 15.C.2 以「except for」明列三類不得採用的賽事：雙敗淘汰制的雙打賽事、2026 USA Pickleball Golden Ticket 賽事、2026 USA Pickleball 全國錦標賽，所以也不能寫成「一般比賽都可以選用」（第 1 輪審查 W1）。定稿括註以「不得採用」並舉雙敗淘汰制的雙打與 USA Pickleball 全國錦標賽為例，不只寫全國性賽事（第 2 輪審查 W1）；Golden Ticket 為 2026 年度的特定賽事名稱，不列入例子以免過時。
- **條號**：14.A「(Provisional Rule) Rally Scoring Option. Rally scoring may be used for singles and doubles.」；14.A.2「A point is scored by the singles player or doubles team that wins each rally. (Modifies Rule 4.A)」；15.C.2「(Provisional Rule) Rally Scoring Match Formats. The Tournament Director has the option to use rally scoring except for double-elimination doubles events, all 2026 USA Pickleball Golden Ticket events, and the 2026 USA Pickleball National Championship events.」
- **定稿**
  - 中文：「新增了<strong>拉力計分法（Rally Scoring）</strong>作為選擇性規則，每回合勝方皆可得分，決勝分也不例外。此制度屬暫行規則，單打與雙打皆可採用；錦標賽由主辦單位決定是否採用（部分賽事不得採用，例如雙敗淘汰制的雙打與 USA Pickleball 全國錦標賽）。」
  - 英文：`<strong>Rally scoring</strong> has been added as an optional rule: the winner of every rally scores a point, including the game-winning point. It is a provisional rule for singles and doubles; tournament directors decide whether to use it, though some events (such as double-elimination doubles and the USA Pickleball National Championships) may not.`

### G5 指南 `guide.serve.p1`：下手方式與三項限制只適用凌空發球

- **現有原文**
  - 中文：「匹克球的發球必須以<strong>下手方式（underhand）</strong>進行，且只有一次發球機會——沒有「第二發」。標準凌空發球有三項限制：手臂揮動必須呈向上弧線、擊球點必須低於腰部、擊球瞬間球拍頭必須低於手腕最高處。」
  - 英文：`Every pickleball serve must be hit <strong>underhand</strong>, and you get only one attempt; there is no second serve. A standard volley serve has three requirements: the arm must swing in an upward arc, contact must be below the waist, and the paddle head must be below the highest part of the wrist at contact.`
- **錯在哪**
  1. 第一句把「下手方式」寫成所有發球的要求；2026 規則書沒有 underhand 一詞，7.C 的三項動作要求只適用凌空發球，落地發球（7.D）不受限。依 coordinator 2026-12-06 裁決納入範圍：把下手方式限定為凌空發球，並以「也就是同時符合三項限制」把口語的「下手」對應到 7.C 的三項要求。落地發球不受限的例外留給緊接其後的 `serve.tip` 說明，本段不重複。
  2. 7.C.1 已把「手臂」改為「球拍」呈向上弧線；7.C.3 規定的是「球不得高於腰部」而非擊球點低於腰部；7.C.2 是「拍頭最高點不得高於手腕關節最高處」。
  3. 「只有一次發球機會」適用所有發球，獨立成第一句，不再和下手方式綁在一起。原文「沒有「第二發」」與規則書第 2 節的 Second Serve (Doubles)（「A term used to describe the serving condition after the first server loses their serve.」，即雙打的第二發球員發球）撞名，改寫為「不像網球有第二發」／`there is no second attempt (unlike tennis)`（第 1 輪審查 S2）。
- **條號**：7.C、7.C.1、7.C.2、7.C.3（原文見 Q2）；7.D（落地發球不受 7.C 限制，由 `serve.tip` 說明）
- **定稿**（`<strong>` 包住的文字「下手方式（underhand）」／`underhand` 不變，中文首頁快照的 `emphasis` 因此不變）
  - 中文：「匹克球每次發球只有一次機會，不像網球有第二發。凌空發球（球未落地就擊球）必須以<strong>下手方式（underhand）</strong>進行，也就是同時符合三項限制：擊球時球拍須呈明顯的向上弧線、擊球瞬間球不得高於腰部、拍頭最高點不得高於手腕關節最高處。」
  - 英文：`You get only one serve attempt; there is no second attempt (unlike tennis). A volley serve (hitting the ball before it bounces) must be hit <strong>underhand</strong>, which means meeting three requirements at contact: the paddle must be moving in a clear upward arc, the ball must be no higher than the waist, and the highest point of the paddle head must not be above the highest part of the wrist joint.`

### G6 指南 `guide.serve.p2`：發球站位

- **現有原文**
  - 中文：「發球時至少一隻腳須在底線後方，雙腳不得觸碰底線或踏出邊線及中線的延長線外。發球必須打向<strong>斜對角的對方發球區</strong>，且不可落在廚房內或觸碰廚房線。」
  - 英文：`When serving, at least one foot must be behind the baseline, and neither foot may touch the baseline or step outside the imaginary extensions of the sideline and centerline. The serve must go to the <strong>diagonally opposite service court</strong> and may not land in the Kitchen or touch the Kitchen line.`
- **錯在哪**：大致正確，只少了「著地」與「擊球瞬間」這個判定時點（與 Q3 同一組條文）。
- **條號**：7.A、7.A.1、7.A.2、7.A.3、3.A.4.g（原文見 Q3）
- **定稿**
  - 中文：「發球擊球瞬間至少一隻腳須在底線後方著地，雙腳不得觸碰底線或場內，也不得踩到邊線及中線延長線以外。發球必須打向<strong>斜對角的對方發球區</strong>，且不可落在廚房內或觸碰廚房線。」
  - 英文：`At the moment the serve is hit, at least one foot must be on the ground behind the baseline, neither foot may touch the baseline or the court, and neither foot may touch the ground outside the imaginary extensions of the sideline and centerline. The serve must go to the <strong>diagonally opposite service court</strong> and may not land in the Kitchen or touch the Kitchen line.`

### G7 指南 `guide.serve.p3`：雙打發球輪轉（僅中文）

- **現有原文**
  - 中文：「<strong>雙打發球輪轉</strong>是許多新手最困惑的部分：每場比賽開始時，先發球的隊伍只有一人可以發球（視為第二發球員），比分從 0-0-2 開始唱報。此後每次拿回發球權，隊伍兩位球員都有機會依序發球。第一位從右側開始，得分後雙方互換左右位置。」
  - 英文（不改）：`… At the start of each game, only one player on the first serving team gets to serve … and partners swap left and right positions after each point they win.`
- **錯在哪**：「每場比賽」應為「每局」（0-0-2 是每局開局）；「雙方互換」會被讀成兩隊都換位，實際是得分的發球員與隊友互換。英文已寫 each game、partners swap，沒有問題。
- **條號**：5.B、5.B.2、6.B.2（原文見 Q1、Q6）；5.B.5「alternating between right and left serving areas after each point is won」
- **定稿**
  - 中文：「<strong>雙打發球輪轉</strong>是許多新手最困惑的部分：每局開始時，先發球的隊伍只有一人可以發球（視為第二發球員），比分從 0-0-2 開始唱報。此後每次拿回發球權，隊伍兩位球員都有機會依序發球。第一發球員從右側開始，得分後發球員與隊友互換左右位置。」
  - 英文：不變

### G8 指南 `guide.serve.tip`：落地發球

- **現有原文**
  - 中文：「<strong>落地發球（Drop Serve）</strong>現已成為永久合法選項。你只需將球自然釋放讓球落地彈跳一次後再擊球，上述三項揮拍限制全部免除，大幅降低初學者的發球門檻。」
  - 英文：`The <strong>drop serve</strong> is now a permanent legal option. Just drop the ball, let it bounce once, then hit it; none of the three swing requirements above apply, which makes serving much easier for beginners.`
- **錯在哪**：「彈跳一次」錯，彈跳次數不限。
- **條號**：7.D.3「Before the server hits the ball to make the serve, there is no restriction on how many times the ball can bounce.」
- **定稿**
  - 中文：「<strong>落地發球（Drop Serve）</strong>現已成為永久合法選項。你只需將球自然釋放讓球落地彈跳後再擊球（彈跳幾次都可以），上述三項限制全部免除，大幅降低初學者的發球門檻。」
  - 英文：`The <strong>drop serve</strong> is now a permanent legal option. Just drop the ball, let it bounce (as many times as you like), then hit it; none of the three requirements above apply, which makes serving much easier for beginners.`

### G9 指南 `guide.kitchen.p2`：動量犯規

- **現有原文**
  - 中文：「<strong>動量規則（Momentum Rule）</strong>是最容易被忽略的陷阱：如果你在廚房線外截擊，但動量使你向前踏入廚房區域，仍然算犯規。更嚴格的是，動量犯規沒有時間限制——即使對手已經回球、分數已經判定，甚至比賽已結束，只要你因截擊產生的動量而進入廚房，都會被追溯為犯規。」
  - 英文：`The <strong>momentum rule</strong> is the most overlooked trap: if you volley from outside the Kitchen but your momentum carries you into it, it is still a fault. Stricter still, there is no time limit: even if your opponent has already returned the ball, the point has been decided, or the game is over, entering the Kitchen because of the momentum from your volley is still ruled a fault.`
- **錯在哪**：說得太過。11.A.2 確實寫「even after the ball becomes dead」，但第 2 節定義動量在球員恢復平衡與控制、**或**停止往非截擊區移動時就結束，不是無限期；「甚至比賽已結束」「沒有時間限制」應刪除。兩個結束條件是「或」：任一成立動量即結束，所以「動量未結束」要兩者同時不成立——中文括註寫「尚未恢復平衡與控制，且仍朝廚房移動」，英文貼近原文寫 `before you regain your balance and control or stop moving toward the Kitchen`（第 1 輪審查 C2）。
- **條號**
  - 11.A.2：「When a volleying player's momentum causes the player to contact anything (including the player's partner) that is in contact with the non-volley zone, even after the ball becomes dead, it is a fault against the volleying player.」
  - 第 2 節 Momentum：「The act of volleying produces momentum that ends when the player regains balance and control of their motion or stops moving toward the non-volley zone.」
- **定稿**
  - 中文：「<strong>動量規則（Momentum Rule）</strong>是最容易被忽略的陷阱：如果你在廚房線外截擊，但動量使你向前踏入廚房區域，仍然算犯規。更嚴格的是，即使對手已經回球、分數已經判定，只要在截擊產生的動量還沒結束時（尚未恢復平衡與控制，且仍朝廚房移動）進入廚房，都會被追溯為犯規。」
  - 英文：`The <strong>momentum rule</strong> is the most overlooked trap: if you volley from outside the Kitchen but your momentum carries you into it, it is still a fault. Stricter still, even if your opponent has already returned the ball or the point has been decided, entering the Kitchen before the momentum from your volley ends (before you regain your balance and control or stop moving toward the Kitchen) is still ruled a fault.`

### 不在範圍（查無定論，列後續候選）

1. **「未唱報即發球屬犯規」**（`guide.scoring.calloutRule`：「比賽必須在發球前唱報比分，未唱報即發球屬於犯規。」；`guide.fouls.serveFaults` 的「未唱報比分」）：2026 6.C 只要求「The entire score must be called before the server hits the serve.」，6.C.1 的犯規條文是「When the server hits the serve while the score is being called, it is a fault against the server.」（邊報邊發）；「完全沒報分就發球」在 2026 規則書找不到明文犯規條文，附錄 A 的犯規列表也沒有列。查證報告建議保守改寫為「須報完比分才能發球，邊報邊發屬犯規」，但屬有待確認，本 change 不改。
2. **JOOLA「在台灣沒有正式代理」可能過時**（`guide.twMarket.tip`）：momo 上的 JOOLA 匹克球拍標示「全新正品公司貨保證」（例如 https://www.momoshop.com.tw/product/15190370 ），但頁面沒寫代理商，無法證實或否定，本 change 不改。

3. **`guide.serve.title`（「發球必須「由下往上」」／`Serve underhand, …`）與結論卡「下手發球打對角」**（coordinator 2026-12-06 裁決不改）：標題描述的是凌空發球的揮拍弧線，結論卡是打法建議，兩者都不是規則陳述；改了會連動既有 `components/guide/Conclusion.test.tsx` 與 `emoji-free-ui` 主 spec，擴大範圍不划算。規則陳述的修正集中在 `serve.p1`（G5）。

首頁指南 `data/guide/kitchenMyths.ts` 第 20～21 行（`KitchenSection` 渲染的迷思與事實；英文 `kitchenMyths.en.ts` 同位置）判定**與 2026 規則書一致、不必改**（第 1 輪審查 W3）：
- 原文：迷思「截擊後對手已回球，動量就不算」，事實「動量犯規不受後續狀態影響，會被追溯」；英文迷思 `Once your opponent returns your volley, momentum no longer counts`，事實 `A momentum fault isn't erased by what happens next and can still be called`。
- 理由：11.A.2 明定截擊的動量讓球員接觸非截擊區時，「even after the ball becomes dead」仍判截擊方犯規；對手回球（球仍在進行）或球已成死球，都不會抵銷這個犯規，這正是本條迷思要破除的說法。事實句說的是「後續的回合狀態不影響判定」，沒有主張動量無限期延續（不像 G9 舊文的「沒有時間限制」「甚至比賽已結束」）；第 2 節 Momentum 定義的結束條件限制的是「動量何時結束」，與此句不衝突。卡片篇幅短，不另補動量結束條件，該說明由同段的 `guide.kitchen.p2`（G9）負責。

查證報告另列為「與 2026 規則書一致、不必改」：`serve-04`（讓球已廢除）、`foul-01`、`equip-03` 的球拍尺寸（3.D.2：長加寬不超過 24 吋、長度不超過 17 吋）、`equip-02` 的 26～40 孔、兩跳規則三題、`guide.court` 的場地尺寸與網高。

## 修正項目總表

| # | 位置／key | 中文（舊 → 新，摘要） | 英文 | 條號 |
|---|---|---|---|---|
| Q1 | `serve-05` 選項 0、解說 | 換邊發球 → 失去發球權，分單打／雙打 1、2 號 | 選項不變；解說補 singles／server 1／server 2 | 3.A.4.c、7.E.2、8.C、5.A.3、5.B、5.B.5、5.B.6 |
| Q2 | `serve-01` 題目、解說 | 擊球點在腰部（肚臍）以下、下手式 → 凌空發球的球不得高於腰部（三項限制用詞同 G5），落地發球不受限 | 題目與解說同步改寫 | 7.C、7.C.1～3、7.D |
| Q3 | `serve-02` 題目、解說 | 直到擊出、不得踩中線延伸線 → 擊球瞬間、至少一腳著地、延長線上合法 | 題目與解說同步改寫 | 7.A、7.A.1～3、3.A.4.g、第 2 節 Court |
| Q4 | `score-01` 解說 | 只會獲得發球權 → 不得分，分單打／雙打 1、2 號 | 解說改寫 | 4.A、5.A.3、5.B.5、5.B.6 |
| Q5 | `score-03` 解說 | 我方分–對方分 → 發球方分數–接球方分數 | 不變 | 6.B.2 |
| Q6 | `score-04` 解說 | 每隊固定 1、2 號 → 每次換邊後依比分應站右側者為 1 號、開局 0-0-2 | 解說改寫 | 6.B.2、5.B、5.B.2、5.B.5、5.B.6 |
| Q7 | `foul-04` 選項 0、解說 | 場內任何合法位置 → 己方一側場內場外皆可 | 選項與解說改寫 | 5.B.4 |
| Q8 | `two-bounce-03` | 不變（核對） | 不變（核對 L8） | — |
| G1 | `guide.starter.tip` | 室內孔小、室外孔大 → 室內孔大較輕軟、室外孔小較多較硬 | 同步 | Figure 3-2、3.C.1、Equipment Standards Manual、Selkirk |
| G2 | `brands{,.en}.ts` JOOLA `origin` | 🇩🇪 德國（原桌球品牌）→ 🇺🇸 美國（源自德國桌球品牌） | 同步 | JOOLA 官網、WTOP |
| G3 | `guide.scoring.p1` | 只是拿回發球權 → 不得分、發球員失去發球權，分單打／雙打 1、2 號 | 同步 | 4.A、5.A.3、5.B.5、5.B.6、第 2 節 Side Out |
| G4 | `guide.scoring.tip` | 決勝分仍須發球方、僅限部分錦標賽 → 決勝分也不例外、暫行規則，錦標賽由主辦單位決定（部分賽事不得採用，例如雙敗淘汰制的雙打與 USA Pickleball 全國錦標賽） | 同步 | 14.A、14.A.2、15.C.2 |
| G5 | `guide.serve.p1` | 沒有「第二發」→ 不像網球有第二發；所有發球須下手 → 只有凌空發球須下手；手臂弧線、擊球點低於腰、拍頭低於手腕 → 球拍明顯向上弧線、球不高於腰、拍頭最高點不高於手腕關節最高處 | 同步 | 7.C、7.C.1～3、7.D |
| G6 | `guide.serve.p2` 第一句 | 補「擊球瞬間」「著地」「場內」 | 同步 | 7.A、7.A.1～3、3.A.4.g |
| G7 | `guide.serve.p3` | 每場比賽 → 每局；雙方互換 → 發球員與隊友互換；第一位 → 第一發球員 | 不變 | 5.B、5.B.2、5.B.5、6.B.2 |
| G8 | `guide.serve.tip` | 彈跳一次 → 彈跳後（幾次都可以）；三項揮拍限制 → 三項限制 | 同步 | 7.D.3 |
| G9 | `guide.kitchen.p2` | 刪「沒有時間限制」「甚至比賽已結束」，改為動量未結束前（尚未恢復平衡與控制，且仍朝廚房移動） | 同步 | 11.A.2、第 2 節 Momentum |

變動數量：`questions.ts` 7 題、`questions.en.ts` 6 題（`score-03` 不動）；`zh-TW.json` 8 個 key、`en.json` 7 個 key（`serve.p3` 不動）；`brands.ts`、`brands.en.ts` 各 1 個欄位。

## Decisions

### Decision: 授權修改中文、中英同步、正解與結構不變

**Choice**：依使用者 2026-12-06 指示，本 change 不受 i18n 批次「中文逐字不變」約束；每一處勘誤中英同步（英文已正確者例外，見總表）；題目 `id`、題型、選項個數、`correctIndex`、`correct` 一律不變；翻譯檔 key 集合與 rich text 標籤不變（`messages.test.ts`、`rich-tags.test.ts` 既有守門照綠）。定稿以本檔「查證依據」逐字為準。

**Rationale**：正解不變，`questions.en.test.ts` 的結構一致性與 `useQuiz` 的行為都不受影響，風險只剩文字；英文措辭照術語表，避免 L9 開放前又出現譯名漂移。

**Alternatives considered**：
- 只改中文、英文留待 L9 前另修：兩語系會再度不一致，且 L8 改過的英文仍只講一半。
- 改寫題目以換掉有爭議的題（例如 `serve-01` 改問落地發球）：會改變正解與題意，超出勘誤範圍。

### Decision: 測試設計——兩支內容守門測試，正向片段＋舊說法負向斷言

**Choice**：新增兩檔，皆以值匯入既有模組，不需新增任何產品模組：

| 新測試檔（`nextjs-pickball/` 下） | 受檢對象 | it 數 | 紅燈來源 |
|---|---|---|---|
| `data/quiz/questions.rules.test.ts` | `QUESTION_BANK`、`QUESTION_BANK_EN` | 9（7 TDD＋2 regression guard） | 各題正向片段不存在、舊說法仍在 |
| `messages/guide-rules.test.ts` | `messages/zh-TW.json`、`en.json` 的 `guide`，`data/guide/brands`、`brands.en` | 9（全部 TDD） | 同上；JOOLA 以 `toBe` 比對完整值 |

- 每個 it 涵蓋一個題目或一個 key 的**兩個語系**；只要任一語系的斷言在改內容前不成立，即為真紅燈（Q5、G7 只改中文，英文斷言是同一 it 內的守門）。
- 負向片段（不得含）只取 `main` 上實際存在的舊錯誤說法，不為擋草稿措辭而加（第 2 輪審查 S1）；verify 輪補的負向片段則取自該輪處置前分支 HEAD 的舊說法（見「Verify 處置紀錄」）。
- 斷言以「片段包含／不包含」為主，不比對整段全文：定稿的標點微調不必動測試，但舊錯誤說法一旦回來就會轉紅。JOOLA 的 `origin` 是短欄位，直接 `toBe` 完整值。
- 以 id 取題的 helper 在檔內實作（找不到時以 id 命名的訊息失敗），不匯入其他測試檔。
- 兩個 regression guard（誠實標註，不宣稱紅燈）：「勘誤題目的題型、選項數與正解不變」（七題的題型、選項數 4、`correctIndex` 0、`correct` true，兩語系）、「two-bounce-03 兩語系皆說明前兩拍須落地」（核對 L8 已改的英文）。
- RED 沒有匯入不存在的模組，`tsc` 在 RED 時仍為 0；仍依 runbook R10 讓 RED 與 GREEN 在同一個 subagent 任務內連續完成。

**斷言片段**（`includes` 為「須含」，`excludes` 為「不得含」；中文全形標點照錄）：

| it 名稱 | 中文 | 英文 |
|---|---|---|
| serve-05 發球落在 Kitchen 線的結果為失去發球權 | 選項 0 `toBe`「失誤，失去發球權」且 excludes「換邊」；解說 includes「失去發球權」「單打」「第一發球員」「第二發球員」 | 選項 0 `toBe` `Fault, loss of serve`；解說 includes `loses the serve`、`in singles`、`server 1`、`server 2` |
| serve-01 三項揮拍限制只適用凌空發球且不以肚臍定義腰部 | 題目 includes「凌空發球」；解說 includes「落地發球」「不受這三項限制」「拍頭最高點不得高於手腕關節最高處」；題目＋解說 excludes「肚臍」「下手式」「擊球點」 | 題目 includes `volley serve`；解說 includes `drop serve is exempt`、`highest part of the wrist joint`；題目＋解說不符合 `/navel\|underhand/i` |
| serve-02 發球站位只在擊球瞬間判定且延長線本身合法 | 題目 includes「擊球瞬間」；解說 includes「著地」「踩在延長線上不算犯規」；題目＋解說 excludes「直到球被擊出」「延伸線」 | 題目 includes `At the moment the serve is hit`；解說 includes `on the ground`、`imaginary extensions of the sideline and centerline`、`touching an extension itself is legal`、`may touch the ground outside the imaginary extensions`；題目＋解說 excludes `until the ball is struck`、`neither foot may be outside` |
| score-01 接球方贏得 rally 的結果依單打與雙打發球員而定 | 解說 includes「不得分」「單打」「第一發球員」「第二發球員輸球才換邊」；excludes「只會獲得發球權」 | 解說 includes `scores nothing`、`in singles`、`server 1`、`only when server 2 loses a rally`；excludes `at most` |
| score-03 報分以發球方與接球方稱呼 | 解說 includes「發球方分數–接球方分數」；excludes「我方」「對方」 | 解說 includes `serving side score – receiving side score`（守門） |
| score-04 發球員編號於每次換邊後依站位決定且開局報 0-0-2 | 解說 includes「每次換邊後」「依比分應站在右側」「0-0-2」「每局開局時，首發方只有一位發球員」「2 號輸球才換邊」（守門）；excludes「每隊各有 1 號和 2 號發球員」「再失去才換邊」（守門） | 解說 includes `After each side out`、`according to the team's score`、`0-0-2`、`when server 2 loses a rally`（守門）；excludes `Each team has a server 1 and a server 2`、`also loses` |
| foul-04 接球方隊友場內場外皆可站 | 選項 0 includes「場外」；解說 includes「場內場外」；選項 0＋解說 excludes「場內任何合法位置」 | 選項 0 includes `off the court`；解說 includes `off the court`；選項 0＋解說 excludes `Any legal position on the court` |
| 勘誤題目的題型、選項數與正解不變（regression guard） | 七題存在；單選 5 題 4 個選項、`correctIndex` 0；是非 2 題 `correct` true | 同左 |
| two-bounce-03 兩語系皆說明前兩拍須落地（regression guard） | 解說 includes「前兩拍」 | 解說 includes `the first two shots of every rally` |
| starter.tip 室內球孔洞較大、室外球孔洞較小 | includes「室內球孔洞較大」「室外球孔洞較小且較多」；excludes「室內球孔洞較小」「室外球孔洞較大」 | includes `indoor balls have larger holes`、`outdoor balls have smaller, more numerous holes`；excludes `indoor balls have smaller holes`、`outdoor balls have larger holes` |
| JOOLA 產地兩語系皆為美國並註明源自德國桌球品牌 | `brands` 中 `name === "JOOLA"` 的 `origin` `toBe`「🇺🇸 美國（源自德國桌球品牌）」；`guide.twMarket.tip` includes「JOOLA 等美國品牌」 | `brandsEn` 同位置 `origin` `toBe` `🇺🇸 USA (originally a German table tennis brand)`；`guide.twMarket.tip` includes `JOOLA and other American brands` |
| scoring.p1 接球方贏得回合不得分且結果依單打與雙打發球員而定 | includes「也不得分」「發球員失去發球權」「第一發球員」「第二發球員」「單打」（守門）「單打的發球員或雙打的第二發球員輸球時」；excludes「只是拿回發球權」「單打，或雙打的第二發球員」 | includes `scores nothing`、`the server loses the serve`、`side out`、`first server`、`second server`、`in singles`（守門）；excludes `wins back the serve` |
| scoring.tip 拉力計分的決勝分不限發球方且屬暫行規則 | includes「決勝分也不例外」「暫行規則」「主辦單位決定」「USA Pickleball 全國錦標賽」；excludes「決勝分仍須由發球方取得」「僅限部分錦標賽」 | includes `including the game-winning point`、`provisional rule`、`tournament directors decide`、`USA Pickleball National Championships`；excludes `must still be won by the serving side`、`only in some tournaments` |
| serve.p1 下手方式與三項限制只適用凌空發球 | includes「不像網球有第二發」「凌空發球（球未落地就擊球）必須以」「球拍須呈明顯的向上弧線」「球不得高於腰部」「拍頭最高點不得高於手腕關節最高處」；excludes「匹克球的發球必須以」「沒有「第二發」」「手臂揮動」「擊球點必須低於腰部」 | includes `unlike tennis`、`A volley serve (hitting the ball before it bounces) must be hit`、`the paddle must be moving in a clear upward arc`、`the ball must be no higher than the waist`、`highest part of the wrist joint`；excludes `Every pickleball serve must be hit`、`there is no second serve`、`the arm must swing`、`contact must be below the waist` |
| serve.p2 發球站位只在擊球瞬間判定且至少一腳著地 | includes「擊球瞬間」「著地」「不得觸碰底線或場內」；excludes「踏出邊線及中線的延長線外」 | includes `At the moment the serve is hit`、`on the ground behind the baseline`、`may touch the ground outside the imaginary extensions`；excludes `When serving, at least one foot must be behind the baseline`、`neither foot may be outside` |
| serve.p3 每局開始且由發球員與隊友互換位置 | includes「每局開始時」「發球員與隊友互換左右位置」「第一發球員從右側開始」；excludes「每場比賽開始時」「雙方互換」 | includes `At the start of each game`、`partners swap`（守門） |
| serve.tip 落地發球彈跳次數不限 | includes「彈跳幾次都可以」；excludes「彈跳一次」「三項揮拍限制」 | includes `as many times as you like`；excludes `bounce once`、`swing requirements` |
| kitchen.p2 動量犯規以動量結束為限 | includes「動量還沒結束」「尚未恢復平衡與控制，且仍朝廚房移動」「進入廚房，都會被追溯為犯規」；excludes「甚至比賽已結束」「沒有時間限制」「因此進入廚房」 | includes `before the momentum from your volley ends`、`before you regain your balance and control or stop moving toward the Kitchen`；excludes `the game is over`、`there is no time limit` |

**Alternatives considered**：
- 整段全文 `toBe`：會與翻譯檔重複一份文字，日後任何措辭調整都要同步改兩處，且失敗訊息只是一大段字串。
- 只寫中文快照：快照更新本身就是本 change 的動作，無法當紅燈；也守不到英文與題庫。
- 新增 E2E 斷言頁面文字：內容是靜態資料，單元測試已直接讀取來源；E2E 只會延後到 gate 才看到結果。

### Decision: 中文首頁快照只在指南的 GREEN commit 內更新，並以機械比對限縮差異

**Choice**：`app/[locale]/__snapshots__/page.zh-text.test.tsx.snap` 是本 change 唯一修改的既有測試檔。更新步驟固定在 tasks 3.2（指南內容修正的 GREEN）同一個 commit：

1. 改完翻譯檔與 `brands.ts` 後，先單檔跑 `app/[locale]/page.zh-text.test.tsx`，貼出快照不符的失敗輸出（預期中的失敗，不算 TDD 紅燈）。
2. 以 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run "app/[locale]/page.zh-text.test.tsx" -u` 更新快照，再不帶 `-u` 跑一次確認綠燈。
3. 以 python 機械比對：取 `git show HEAD:<快照路徑>`（更新前），把八個中文 key（G1、G3～G9）與 JOOLA `origin` 的**舊值去掉 `<strong>`、`</strong>` 後的字串**逐一替換成新值（同樣去標籤）；每個舊字串在快照中出現**恰好 2 次**（`blocks` 一次、`text` 一次），替換後的結果 MUST 與新快照**完全相同**。輸出記入 task 紀錄。
4. `ariaLabels` 與 `emphasis` 兩段 MUST 無任何差異（勘誤沒有動到任何 `<strong>` 包住的文字與無障礙名稱）。

it 名稱「中文首頁的文字與無障礙名稱與變更前逐字相同」與測試檔本身不改；delta MODIFIED 把「變更前」的例外寫明為本 change 的勘誤內容。

**Rationale**：快照是 L7 為「中文逐字不變」設下的守門，R1 正是被授權打破它的那一次；把更新綁在內容 commit、再用替換比對證明「只有勘誤文字變了」，等於保留快照原本的守門力道。

**Alternatives considered**：
- 另開一個 commit 更新快照：中間會有一個快照紅燈的 HEAD，違反逐 task 全綠。
- 刪除快照改寫斷言：會削弱中文首頁的整頁守門，屬範圍外。

### Decision: delta spec——三條 MODIFIED 只改「內容不變」那一句，兩條 ADDED 分屬兩個 capability

**Choice**：
- 主 spec 沒有 Scenario 引用被勘誤的文字，但有三處寫明中文內容不變，直接與本 change 衝突，以 MODIFIED 處理，**以主 spec 原文為底、只改必要的句子**（propose 時以 python difflib 比對：每條只差一行或兩行，Scenario 數不變）：
  - `quiz`「題庫依語系分為資料模組」：「（內容不變，…）」→「（內容除「測驗題庫的規則敘述與 2026 USA Pickleball 規則書一致」列出的勘誤外不變，…）」
  - `pickleball-guide-page`「首頁的英文語系呈現」：本文「中文首頁 SHALL 與變更前逐字相同（…）。」句尾加上例外；Scenario「中文首頁逐字不變」的 THEN 改為「與快照完全相同；快照只隨…勘誤更新，差異限於勘誤內容的文字，強調片段與無障礙名稱不變」，驗收括註由「（regression guard，快照於任何產品程式碼變動前提交）」改為「（regression guard；快照只隨勘誤在指南內容修正的同一 commit 以 `-u` 更新）」（第 1 輪審查 W2；difflib 因此多一行差異，屬必要修改）
  - `pickleball-guide-page`「指南資料每語系一個模組並以結構一致性綁住」：「原地保留、內容與匯出不變」→「原地保留、匯出不變，內容除…勘誤外不變」
- ADDED 兩條，本文各不超過 500 字。計算方式：python `len()` 量 Requirement 標題下一行起、第一個 `#### Scenario` 前的本文（不含標題，含空白與標點；第 1 輪審查後實測）：`quiz` 489 字、`pickleball-guide-page` 494 字；不含空白分別為 465、469：`quiz`「測驗題庫的規則敘述與 2026 USA Pickleball 規則書一致」、`pickleball-guide-page`「指南的規則敘述與 2026 USA Pickleball 規則書一致」，Scenario 的驗收指向上述兩支新測試的 it 名稱。

**Rationale**：題庫屬 `quiz`、指南屬 `pickleball-guide-page`，各自的主 spec 擁有自己的內容規範；合成一條「指南與測驗…」的 Requirement 會讓其中一個 capability 規範另一個 capability 的檔案。

**Alternatives considered**：
- 單一 Requirement「指南與測驗的規則敘述與 2026 USA Pickleball 規則書一致」放在 `pickleball-guide-page`：跨 capability 規範題庫，`quiz` 主 spec 讀者找不到。coordinator 2026-12-06 已接受拆成兩條。
- 不 MODIFIED、只 ADDED：主 spec 會同時寫「內容不變」與「內容依勘誤修改」，自相矛盾。

### Decision: 不修改 `i18n`「翻譯檔的命名與型別」

**Choice**：該 Requirement 的「中文值 MUST 與搬移前的字面量逐字相同」規範的是**把字面量搬進翻譯檔**這個動作；R1 不是搬移，而是搬移完成後的內容勘誤，不構成衝突，不列入 delta。

coordinator 2026-12-06 接受此解讀，不另開 `i18n` delta。

**Alternatives considered**：MODIFIED 加註「搬移後的勘誤不在此限」——多動一個 capability，且 L9 的 `i18n` delta 已在排隊（雖然不動這條），徒增封存順序的風險。

### Decision: 英文措辭照術語表，新譯名列為建議

**Choice**：serving side／receiving side、the Kitchen (Non-Volley Zone)、loss of serve、side out（句中小寫）、server 1／server 2（測驗）、first server／second server（指南）、rally、volley serve、drop serve 皆照術語表。術語表沒有的譯名不自行擴充 runbook，列於下表交 coordinator 收錄：

| 中文 | 英文 | 備註 |
|---|---|---|
| 延長線（邊線、中線的延長線） | imaginary extension(s) | 規則書 3.A.4.g 原文；L7 `guide.serve.p2` 已在用，本 change 起測驗 `serve-02` 也用 |
| 擊球瞬間 | at the moment the serve is hit／at contact | 7.A、7.C 的判定時點 |
| 著地（至少一腳著地） | on the ground | 7.A.1 Grounded |
| 場內（底線與邊線外緣以內） | the court | 第 2 節 Court 定義；與「場地＝court」同字 |
| 場內場外皆可 | on or off the court | 5.B.4 |
| 手腕關節 | wrist joint | 7.C.2 |
| 失去發球權 | loses the serve | 不等於 side out；術語表既有「換邊發球（失去發球權）＝side out」的括註易誤導，建議補註「失去發球權不一定換邊」 |
| 決勝分 | game-winning point | 拉力計分段落 |
| 暫行規則 | provisional rule | 14.A（Provisional Rule） |
| 動量結束 | the momentum ends | 第 2 節 Momentum 定義 |

發球員編號兩種寫法並存（coordinator 2026-12-06 確認）：測驗沿用 L8 的 server 1／server 2，指南沿用 L7 的 first server／second server，兩者都在術語表內，不統一。

**Alternatives considered**：沿用 L7 寫法 serving area 表示發球站位區——與術語表「發球區＝service court」衝突，故避開。

### Decision: 不新增、不修改 E2E

**Choice**：內容皆為靜態資料，單元測試直接讀取來源；既有 E2E（`tests/e2e/specs/quiz.spec.ts`、`tests/e2e/i18n/{guide,quiz,tour}.spec.ts`）不以任何被勘誤的字面值斷言（propose 時 grep 確認，見下節），照常在合併前 gate 跑一次作為零迴歸守門。實作期間只做 `playwright test --list` 載入檢查（數量應與基線相同）。

## 既有測試檔盤點與變動清單

propose 時以 `git ls-files` 取 `nextjs-pickball/` 下所有 `*.test.ts(x)`、`*.spec.ts`、`*.snap` 與 `tests/**`（共 310 檔），逐一 grep 下列中英字面值：孔洞、室內球、室外球、`indoor ball`、`outdoor ball`、`smaller holes`、`larger holes`、JOOLA、德國、`Germany`、原桌球、`table tennis`、換邊發球、失去發球權、`loss of serve`、`side out`、肚臍、`navel`、`underhand`、下手、腰部、`Waist`、拿回發球權、`wins back`、`earns the serve`、決勝分、`game-winning`、錦標賽、`tournaments`、彈跳一次、`bounce once`、比賽已結束、`game is over`、動量、`momentum`、每場比賽、雙方互換、`partners swap`、延長線、延伸線、`imaginary extension`、我方分、場內任何、`Any legal position`、直到球被擊出、`until the ball is struck`、`server 1`、`0-0-2`、各題 id（`serve-01`、`serve-02`、`serve-05`、`score-01`、`score-03`、`score-04`、`foul-04`、`two-bounce-03`、`equip-04`），以及 `guide.(serve|scoring|kitchen|starter|twMarket)` 的 key 路徑引用。逐檔判定：

| 檔案（`nextjs-pickball/` 下） | 命中原因 | 判定 | 是否改檔 |
|---|---|---|---|
| `app/[locale]/__snapshots__/page.zh-text.test.tsx.snap` | `text` 與 `blocks` 含 G1～G9 的中文舊值（JOOLA 產地、`starter.tip`、`serve.*`、`scoring.*`、`kitchen.p2`） | 內容修正後必然不符 | **改**：見變動清單第 1 項 |
| `app/[locale]/page.zh-text.test.tsx` | 產生上述快照 | it 名稱與程式碼不變 | 不改 |
| `app/[locale]/tour/__snapshots__/page.zh-text.test.tsx.snap` | 互動體驗中文快照 | 不含任何被勘誤的字串（`tour` namespace 不動） | 不改 |
| `app/emojiFree.test.ts` | 「品牌產地以國旗 emoji 加國家或地區名稱開頭」`^國旗 (美國\|德國\|奧地利\|台灣)` | 新值「🇺🇸 美國（源自德國桌球品牌）」仍符合；國旗不算 emoji | 不改（regression guard） |
| `components/guide/sections.en-data.test.tsx` | 品牌卡產地以 `brand.origin` 動態比對；`starter` 段標題 | 讀資料模組本身，自動跟著變 | 不改 |
| `data/guide/bilingual.test.ts` | 匯入 `brands`、`brands.en` | 只比 `priceStars` 與名稱前綴，`origin` 不比 | 不改 |
| `data/guide/guide-data.test.ts`、`i18n/hardcoded-han-guide.test.ts` | 引用 `brands.en` 模組路徑 | 與內容無關 | 不改 |
| `data/guide/priceStars.test.ts` | 掃描 `data/guide` 非測試原始碼的金額字樣 | 定稿不含金額 | 不改 |
| `components/guide/Conclusion.test.tsx` | 「下手」（結論卡「下手發球打對角」） | 結論卡不在範圍 | 不改 |
| `components/guide/TocBar.en.test.tsx`、`data/guide/tocItems.test.ts`、`tests/e2e/specs/guide-skills.spec.ts` | `starter` 錨點 id | id 不變 | 不改 |
| `app/[locale]/page.en.test.tsx` | 讀 `guide.serve.title` 等標題；英文頁不含中日韓 | 標題不變；定稿英文不含中日韓 | 不改 |
| `messages/messages.test.ts` | key 集合、ICU 參數、en 無中日韓、非空 | key 不增減、無 ICU 參數 | 不改（regression guard） |
| `messages/rich-tags.test.ts` | 每個 key 兩語系標籤集合相同 | 定稿標籤與原值相同 | 不改（regression guard） |
| `messages/tw-market-label.test.ts` | `twMarket.title` 含 Taiwan、NT$ | 不動 `twMarket` | 不改 |
| `data/quiz/questions.test.ts` | 題庫不變量、`serve-04` | 結構與 `serve-04` 不變 | 不改 |
| `data/quiz/questions.en.test.ts` | 結構一致、英文無中日韓、`serve-04` | 正解與選項數不變；定稿英文不含中日韓 | 不改（regression guard） |
| `data/quiz/question-bank.test.ts`、`components/quiz/question-bank-imports.test.ts`、`hooks/useQuiz.test.ts`、`hooks/useQuiz.bank.test.ts` | 題庫參照、匯入方式、抽題 | 與文字無關 | 不改 |
| `components/quiz/QuestionCard.locale.test.tsx` | 取兩語系題庫第一個是非題與單選題 | 取到 `court-03`、`court-01`，不在範圍 | 不改 |
| `lib/scoreboard/{reducer,rules}.test.ts` | `0-0-2` | 計分板邏輯，與內容無關 | 不改 |
| `lib/matchmaker/round.test.ts` | 「動量」出現在「變動量」 | 無關 | 不改 |
| `tests/e2e/specs/quiz.spec.ts` | 中文測驗流程 | 只斷言題號、「解說：」、結果頁，不讀題目文字 | 不改（gate 守門） |
| `tests/e2e/i18n/quiz.spec.ts` | 從兩語系題庫挑 HTML 樣本 | 挑到 `court-01`；作答流程只掃中日韓 | 不改（gate 守門） |
| `tests/e2e/i18n/guide.spec.ts`、`tests/e2e/i18n/tour.spec.ts` | 讀 `en.guide` 標題、`en.guide.court.p1` | 不動這些 key | 不改（gate 守門） |
| `tests/zh-text/**` | 中文比對值 helper | 11 個檔皆與指南、測驗無關 | 不改 |

### 既有測試檔變動清單

1. **`nextjs-pickball/app/[locale]/__snapshots__/page.zh-text.test.tsx.snap`**：只准改 `blocks` 的 index 3（Part 01 規則段落：`serve.p1`、`serve.p2`、`serve.tip`、`serve.p3`、`scoring.p1`、`scoring.tip`、`kitchen.p2`）與 index 5（Part 02：JOOLA 產地、`starter.tip`）兩個字串，以及 `text` 字串中相同的片段；`ariaLabels`、`emphasis` 與其他 `blocks` 不得有任何差異。以 Decision「中文首頁快照…」的 python 替換比對證明。**只能在 tasks 3.2 的 GREEN commit 內**以 `vitest -u` 產生，不得手改快照檔。

除此之外，既有測試檔（含 `*.test.ts(x)`、E2E spec、`tests/**`）**零修改**；apply 期若發現需要改動清單外的既有測試才能綠，停下回報 coordinator。

## Risks / Trade-offs

- [Risk] 快照更新夾帶非勘誤的差異（例如誤改其他段落或格式化工具改了 JSON）→ Mitigation：python 替換比對要求「替換後與新快照完全相同」，且 `ariaLabels`、`emphasis` 零差異；`git diff main -- nextjs-pickball/messages` 只能出現 `guide` 八個 key 的值（`zh-TW.json` 8 行、`en.json` 7 行）。
- [Risk] 翻譯檔被格式化工具整檔重排 → Mitigation：只以精準字串替換修改，tasks 4.4 檢查 `git diff --stat` 的行數（`zh-TW.json` 8 行增刪、`en.json` 7 行增刪）。
- [Risk] 英文定稿撇號後接 `{`、`}`、`<` 會被 ICU 當跳脫 → Mitigation：翻譯檔定稿不含撇號；題庫不經 ICU。
- [Risk] 是非題改寫題目後真假意外翻轉 → Mitigation：`serve-02` 新題目「擊球瞬間雙腳都不得踩到底線或場內」仍為真（7.A.2）；regression guard 斷言 `correct` 為 `true`；Stage 1 逐題核對語意。
- [Risk] 標題「發球必須「由下往上」」與結論卡「下手發球打對角」仍未區分凌空與落地發球 → Mitigation：coordinator 裁決不改（標題與結論卡非規則陳述），規則陳述以 `serve.p1` 與 `serve.tip` 為準；見「不在範圍」第 3 點。
- [Risk] 查證報告的次要來源（Equipment Standards Manual 2021 版、零售商孔數、拉力計分 2026 變更的次要來源）日後有新版 → Mitigation：定稿只寫規則書可直接支持的敘述（孔洞「較大／較小」、14.A.2 的得分方式），不寫具體孔數與取消年份。

## Migration Plan

純內容修正，無資料格式、無 migration、不新增路由檔。回滾＝revert 合併 commit。本批不 push（D3）。

## Open Questions

coordinator 2026-12-06 對 propose 時的待裁決事項結論（已併入上文）：

1. ADDED 依 capability 拆成兩條：接受（Decision「delta spec」）。
2. `guide.serve.p1` 第一句納入範圍，限定為凌空發球（G5）；`serve.title` 與結論卡不改，理由記於「不在範圍」第 3 點。
3. `i18n`「翻譯檔的命名與型別」不另開 delta：接受（Decision「不修改 `i18n`…」）。
4. 術語表新增建議由 coordinator 收進 runbook；本檔保留建議表（Decision「英文措辭照術語表」）。server 1／server 2 與 first server／second server 並存：接受。
5. 「不在範圍」第 1、2 點不另開 change，已列在 runbook 後續候選。

待 apply 回填：

1. **（apply §1.2 回填）對齊 main**：分支起點若已有其他 commit 動到本檔列出的檔案或主 spec 的三條 Requirement，以當時原文重做 difflib 比對與「現有原文」核對，不一致時停下回報。
   - **結果（2026-12-06，分支起點 `a9d63c3b`＝`main` HEAD，分支上尚無其他 commit）：全部相符，未停下。**
   - ① 「現有原文」核對：以 python 自本檔 Q1～Q7、G1～G9 的「現有原文」取出 45 個內容片段（「…」處切段），逐一比對 `git show HEAD:` 的 `questions{,.en}.ts`、`messages/{zh-TW,en}.json`（含 JSON 解析後的值）、`brands{,.en}.ts`：45／45 存在（另 3 個命中為檔名與 key 路徑字樣，非內容）。
   - ② difflib：`quiz`「題庫依語系分為資料模組」差 −1／＋1 行、Scenario 4／4；`pickleball-guide-page`「首頁的英文語系呈現」差 −3／＋3 行（本文句尾例外、Scenario「中文首頁逐字不變」的 THEN 與驗收括註）、Scenario 6／6；「指南資料每語系一個模組並以結構一致性綁住」差 −1／＋1 行、Scenario 6／6；差異句皆為 Decision「delta spec」列出者，主 spec Scenario 無遺失。ADDED 本文 `len()`（去頭尾換行）：`quiz` 489、`pickleball-guide-page` 494（不含空白 465、469），皆 ≤ 500。
   - ③ 既有測試檔重新 grep（`git ls-files` 310 檔，關鍵字與 key 路徑同「既有測試檔盤點」）：命中 10 檔——快照、`page.en.test.tsx`、`emojiFree.test.ts`、`Conclusion.test.tsx`、`sections.en-data.test.tsx`、`round.test.ts`、`reducer.test.ts`、`rules.test.ts`、`tw-market-label.test.ts`、`tests/e2e/i18n/guide.spec.ts`，全部在盤點表內，無清單外新命中；互動體驗中文快照無命中。
   - ④ 中文首頁快照：八個中文 key 舊值（去 `<strong>`）與 JOOLA 舊 `origin` 各出現恰好 2 次。
   - 規則依據查證：`/tmp/usap-rules-txt/rules.txt`（2026 USA Pickleball Official Rulebook 文字檔）存在；本檔「查證依據」引用的 34 段英文原文中，32 段逐字（正規化空白與引號後）存在，`5.B.4` 一段因規則書跨頁斷行只能前 60 字比對、內容相符，`Rockville's JOOLA` 為 WTOP 報導標題、非規則書。與 design 假設無不同。本 change 只改內容資料與翻譯檔、測試沿用既有 vitest 寫法，不涉及新的函式庫 API，無需 Context7 查詢。

## Verify 處置紀錄

### 第 1 輪（2026-12-06，CRITICAL 0／WARNING 3／SUGGESTION 6；處置由 coordinator 裁定）

以下定稿已併入上文「查證依據」與「斷言片段」表；delta spec 的 THEN 沒有提到被改動的措辭（延長線、全國錦標賽、揮拍限制、第一位、動量句構、開局句構、單打句構），故不改，`openspec validate --strict` 照常通過。

- **W1（英文延長線限制寫得比規則嚴）**：7.A.3 限制的是「與地面接觸」（「Neither of the server's feet is allowed to be in contact with the playing surface outside the correct serving area」，coordinator 已核對 rules.txt 第 709～710 行）。英文 `guide.serve.p2` 前半句與 `serve-02` 解說由 `neither foot may be outside the imaginary extensions` 改為 `neither foot may touch the ground outside the imaginary extensions`（G6、Q3）；中文不改。
- **W2（「全國錦標賽」易被台灣讀者誤會）**：15.C.2 指 USA Pickleball 的全國錦標賽。`guide.scoring.tip` 中文改「USA Pickleball 全國錦標賽」、英文改 `the USA Pickleball National Championships`（G4）。
- **W3（spec THEN 有兩處沒有斷言）**：補 regression guard，不算紅燈——`score-04` 中文 includes「2 號輸球才換邊」、excludes「再失去才換邊」，英文 includes `when server 2 loses a rally`；`scoring.p1` 中文 includes「單打」、英文 includes `in singles`（新句的單打片段由 S5 的斷言負責）。
- **S1（`serve.tip`）**：「上述三項揮拍限制」改「上述三項限制」、`three swing requirements above` 改 `three requirements above`（三項中的「球不得高於腰部」不屬揮拍動作）（G8）。
- **S2（`serve.p3`）**：中文「第一位從右側開始」改「第一發球員從右側開始」，與 `scoring.p1` 用語一致；英文不改（G7）。
- **S3（`kitchen.p2` 中文句構）**：改為「…只要在截擊產生的動量還沒結束時（尚未恢復平衡與控制，且仍朝廚房移動）進入廚房，都會被追溯為犯規。」；英文不改（G9）。現值已含「都會被追溯為犯規」，斷言改用只在新句出現的「進入廚房，都會被追溯為犯規」並排除舊句構「因此進入廚房」。
- **S4（`score-04` 中文）**：開局句改為「每局開局時，首發方只有一位發球員（報 0-0-2），輸一球即換邊發球。」；英文不改（Q6）。
- **S5（`scoring.p1` 中文）**：改為「單打的發球員或雙打的第二發球員輸球時，即換邊發球；雙打的第一發球員輸球時，則換隊友發球。」（G3）。
- **S6（`scoring.tip` 未提 14.A.3、14.A.5）**：不改；列 runbook 後續候選（由 coordinator 寫入）。
- **Final Code Review 非阻擋建議**：`questions.rules.test.ts` 中 `serve-01` 英文的負向斷言改走 `mustExclude`（以獨立的 `refactor:` commit 處理）。
- 本輪新增的負向片段（`neither foot may be outside`、「單打，或雙打的第二發球員」「因此進入廚房」）在 `main` 上不存在，取自處置前分支 HEAD `18b1b22b` 的舊說法；紅燈真實，用意是防止處置前的措辭回來。
- S1 只改使用者可見的 `serve.tip`；`specs/quiz/spec.md` ADDED 本文、驗收 it 名稱「serve-01 三項揮拍限制只適用凌空發球且不以肚臍定義腰部」與 proposal 的「三項揮拍限制」屬 meta 描述，維持現狀（改 it 名稱會連動測試檔與 spec 驗收行，不划算）。
- 實作結果（commit、RED 證據、測試數、快照比對）記於 tasks 4.8。

### 第 2 輪（2026-12-06，CRITICAL 0／WARNING 0／SUGGESTION 1）

- 第 1 輪 9 項處置與 Final 非阻擋建議逐條確認落地（W1 對照 7.A.3、W2 對照 15.C.2），本輪新句未引入規則錯誤、中英一致。
- **S-R2-1**：tasks 4.8 的新片段條數誤記 15 條，實為 14 條（新增片段共 19 條，扣除 W3 的 5 條 regression guard）→ coordinator 更正 tasks 4.8。
- leader 留下的三項判斷：
  1. spec ADDED 本文、驗收 it 名稱、proposal 的「三項揮拍限制」為描述測試意圖的 meta 文字（7.C 統稱 service motion，「揮拍」為可接受意譯），**維持現狀**；使用者可見的 `serve.tip` 已改並由 excludes 守住。
  2. `guide.fouls.p2` 以「發球方」作主詞說失去發球權：括註已說明結果，**不是規則錯誤**，但與 `scoring.p1` 改以「發球員」作主詞不一致；不在 R1 範圍，**列 runbook 後續候選**（附 verify 建議定稿）。
  3. 中文 `guide.serve.p2`「也不得踩到邊線及中線延長線以外」以觸地為準，符合 7.A.3，**不改**。

### 第 3 輪（2026-12-06，CRITICAL 0／WARNING 0／SUGGESTION 1；收斂）

- `e683011c..6e27fce8` 只有文件修正，紀錄與事實一致；通盤檢查無新問題。
- **S-R3-1**：`overview.md` 的 tasks 數停在 14 項（現為 15 項，含 4.8）；tasks 4.5 的範圍外觀察未註明後續處置 → coordinator 補註兩處。

