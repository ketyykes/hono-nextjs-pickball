## MODIFIED Requirements

### Requirement: 英文版各路由不含中日韓字元

`/en` 下每個路由在初始渲染完成後，`<body>` 的可見文字與可見元素的 `aria-label`、`title`、`placeholder`、`alt` SHALL NOT 含中日韓字元（`tests/cjk.ts` 的 `CJK_PATTERN`），`document.title` 亦同。檢查前只移除 `[data-locale-switcher]`、`script`、`style`、`noscript`，header 與 navbar 仍在檢查範圍內；使用者資料以英文字母種入，因此不需排除。路由清單 MUST 涵蓋首頁、互動體驗、測驗、每日規則挑戰、球友類型測驗與其結果頁（一型）、報分練習、規則速查表、常見爭議頁、規則變更頁、練習菜單頁、暖身頁、賓果頁、暖身頁、賓果頁、新手常見問題頁、第一次去臨打頁、從其他球類轉打匹克球頁、從其他球類轉打匹克球頁、場地貼線教學頁、臨打告示頁、握把與重量換算頁、術語表頁、工具總覽頁、隊伍抽籤頁、隊名靈感頁、獎狀產生器頁、隊名靈感頁、雙打輪轉表、比賽賽程表、開團文產生器、計分板（獨立與綁定場次）、對戰分配五個子頁（帶本機名單、回合與歷史）、登入、健康檢查與 404。

#### Scenario: 英文版每個路由不含中日韓字元

- **GIVEN** 前後端 dev server 皆已啟動；訪客（`/api/session` 回啟用且未登入）；LocalStorage 種入英文名稱的名單、一輪未完成的回合與歷史
- **WHEN** 依序開啟路由清單中的每個 `/en` 網址並等待主要內容出現
- **THEN** 每個路由的可見文字、上述屬性與 `document.title` 皆不含中日韓字元；失敗訊息列出路由與命中的文字片段
- **驗收**：`nextjs-pickball/tests/e2e/i18n/no-cjk.spec.ts`，test 名稱「英文版 <路由> 的可見文字與可及名稱不含中日韓字元」（每個路由一條；E2E 驗收，合併前 gate）
