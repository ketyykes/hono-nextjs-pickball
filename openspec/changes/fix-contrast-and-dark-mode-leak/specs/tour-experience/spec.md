# Specification: tour-experience

## MODIFIED Requirements

### Requirement: 首屏裝飾不攔截點擊

首屏底部的向下箭頭為純裝飾，SHALL NOT 攔截點擊。它平時不與 CTA 重疊（見 `pickleball-guide-page`「首屏向下箭頭置中且不與按鈕重疊」）；即使字級放大等情況造成重疊，CTA 仍 SHALL 可點擊。

#### Scenario: 向下箭頭與 CTA 重疊時 CTA 仍可點擊

- **GIVEN** 視窗較矮（1280×720 的英文首頁）且啟用減少動態；字級放大等情況使箭頭與 CTA 重疊時亦同
- **WHEN** 使用者點擊 CTA
- **THEN** 進入互動體驗；箭頭帶有 `pointer-events-none`
- **驗收**：`nextjs-pickball/components/guide/Hero.test.tsx`，it 名稱「裝飾用的向下箭頭不攔截點擊」；`nextjs-pickball/tests/e2e/i18n/tour.spec.ts`，test 名稱「英文首頁 CTA 進入 /en/tour，跳過與返回按鈕回到英文首頁」（既有 E2E，合併前 gate）
