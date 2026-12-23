# Specification: site-navbar

## ADDED Requirements

### Requirement: 標誌連結的名稱與點擊範圍

導覽列左上角的標誌連結 SHALL 在所有寬度都以 `navbar.brand` 作為無障礙名稱，包括品牌文字收合、只剩符號的寬度。符號仍為裝飾，SHALL NOT 另有名稱。標誌顯示時，可點範圍 SHALL 至少 36×44px，SHALL NOT 蓋住「首頁」連結，也 SHALL NOT 改變導覽列的排版。寬度小於 375px 時標誌整個隱藏，規則不變（見「窄螢幕導航呈現」）。

#### Scenario: 中文語系的名稱

- **WHEN** 以中文語系渲染導覽列
- **THEN** 以名稱「匹克球指南」找得到恰一個連結，指向 `/`；其中的圖示不在無障礙樹中
- **驗收**：`nextjs-pickball/components/layout/SiteNavbar.test.tsx`，it 名稱「標誌連結以品牌名稱作為無障礙名稱」

#### Scenario: 英文語系的名稱

- **GIVEN** 語系為 `en`
- **WHEN** 渲染導覽列
- **THEN** 標誌連結的 `aria-label` 為「Pickleball Guide」
- **驗收**：`nextjs-pickball/components/layout/SiteNavbar.en.test.tsx`，it 名稱「英文語系的標誌連結以英文品牌名稱作為無障礙名稱」

#### Scenario: 窄螢幕的點擊範圍

- **GIVEN** 視窗寬 375px，標誌只顯示符號
- **WHEN** 以兩個語系開啟首頁，在標誌符號左 14px、右 3px、上下各 13px 的位置取得最上層元素，並取得「首頁」連結左緣內 1px 的元素
- **THEN** 前四處都屬於標誌連結，最後一處屬於「首頁」連結；標誌連結的無障礙名稱為品牌名稱
- **驗收**：`nextjs-pickball/tests/e2e/i18n/page-structure.spec.ts`，test 名稱「窄螢幕的標誌連結有品牌名稱且點擊範圍放大」（E2E 驗收，合併前 gate）
