# Specification: scoreboard

## MODIFIED Requirements

### Requirement: 視覺回饋 Toast

系統 SHALL 僅在「分數未變但發球狀態改變」時顯示 toast，SHALL NOT 在得分時顯示 —— 分數大字本身已是足夠的視覺回饋，額外 toast 會造成資訊重複。

啟用 `prefers-reduced-motion: reduce` 時，toast SHALL 只淡入淡出、SHALL NOT 位移，顯示時長不變，並 SHALL 維持水平置中。

#### Scenario: Side-out toast

- **WHEN** RALLY_WON 後 servingTeam 換邊（分數不變）
- **THEN** 頂部顯示「Side Out · 換 X 發球」toast，1.6s 滑入停留滑出後消失
- **驗收**：`nextjs-pickball/components/scoreboard/Scoreboard.en.test.tsx`，it 名稱「中文語系的 Side Out 與換發球員提示與變更前逐字相同」

#### Scenario: 換發球員 toast

- **WHEN** RALLY_WON 後 serverNumber 1→2（同隊換人，分數不變）
- **THEN** 頂部顯示「換發球員 #2」toast，1.6s 後消失
- **驗收**：`nextjs-pickball/components/scoreboard/Scoreboard.en.test.tsx`，it 名稱「中文語系的 Side Out 與換發球員提示與變更前逐字相同」

#### Scenario: 得分不顯示 toast

- **WHEN** RALLY_WON 後分數有變動
- **THEN** 不顯示 toast
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard.spec.ts`，test 名稱「落地得分制下接發方贏球直接得分並取得發球權」（E2E 驗收，合併前 gate）

#### Scenario: 減少動態時 toast 改用只改透明度的動畫

- **GIVEN** 使用者啟用 `prefers-reduced-motion: reduce`
- **WHEN** 檢查 `nextjs-pickball/app/globals.css` 的減少動態區塊與所用的 keyframes
- **THEN** `.animate-rally-feedback` 改用 `rallyFeedbackFade`，該 keyframes 只含 `opacity`、不含 `transform`；水平置中的位移改由該 class 自身提供
- **驗收**：`nextjs-pickball/app/globals.reduced-motion.test.ts`，it 名稱「減少動態時計分板提示只淡入淡出並保留置中」

#### Scenario: 減少動態時 toast 在瀏覽器中不位移且置中

- **GIVEN** 瀏覽器啟用 `prefers-reduced-motion: reduce`，位於 `/scoreboard`
- **WHEN** 接發方贏球而出現 toast，取動畫的起點、停留與終點
- **THEN** 各時間點 toast 的上緣位置相同、水平中心等於視窗中心（誤差 1px 內）；停留時不透明度為 1，起點與終點為 0
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard.spec.ts`，test 名稱「減少動態時換發提示只淡入淡出且維持置中」（E2E 驗收，合併前 gate）

---
