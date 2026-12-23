# Design: fix-rotation-footer-link-crash

## Context

- 伺服器端的 next-intl `Link` 取語系時會 suspend，Radix `Slot` 收到的子節點就不一定是可直接合併的單一元素。client 端的 `Link` 以 `useLocale` 同步取語系，沒有這個問題（`components/layout/NotFoundActions.tsx` 的註解有完整說明）。
- 目前 `app/` 與 `components/` 內，伺服器元件使用 `asChild` 的只有輪轉表頁。`HeroTourCta.tsx` 沒有標 `"use client"`，但只由 client 元件 `Hero` 引用，實際在 client 端執行。

## Goals

- 輪轉表頁不會因頁尾按鈕而出錯；同樣的寫法不會再進到頁面檔。

## Non-Goals

- 不改其他頁面的按鈕。

## Decisions

### D1：抽成 `components/layout/NextStepButton.tsx`

```tsx
"use client";

import type { ComponentProps } from "react";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";

interface NextStepButtonProps {
	href: ComponentProps<typeof Link>["href"];
	label: string;
}

/**
 * 頁尾前往下一個頁面的按鈕。文字由 server 元件傳入。
 * 必須是 client 元件：server 端的 Link 被 Button asChild 的 Slot 包住時，頁面偶爾會整頁出錯
 * （原因見 NotFoundActions.tsx）。
 */
export function NextStepButton({ href, label }: NextStepButtonProps) {
	return (
		<Button asChild variant="outline" className="mt-3 h-auto min-h-11 max-w-full whitespace-normal">
			<Link href={href} transitionTypes={["nav-forward"]}>
				{label}
			</Link>
		</Button>
	);
}
```

**Alternatives considered**：
- 直接用 `Link` 加上按鈕樣式（結語的做法）：`Button` 的樣式要複製一份。

### D2：使用 `asChild` 的檔案都要宣告 `"use client"`

`app/server-as-child.test.ts` 讀取 `app/` 與 `components/` 下所有非測試的 `.tsx`，去掉註解後，使用 `asChild` 卻沒有以 `"use client"` 開頭的列為違規。

`HeroTourCta.tsx` 是唯一沒有宣告的既有檔案。它本來就在 client 端執行，補上宣告不改變行為，規則就不需要例外。

**Trade-off**：不連結站內頁面的 `asChild` 也必須宣告。目前沒有這種 server 元件，換來的是規則簡單、不必判斷誰引用它。

## 文案

沒有新增或修改。**新增翻譯用語**：無。

## 既有測試

不修改既有斷言。

## Risks

- [Risk] 錯誤是偶發，E2E 通過不代表已修好 → Mitigation：守門測試直接禁止這種寫法；E2E 只當作回歸檢查。

### 審查處置

獨立審查：0 critical、1 warning、3 suggestion，全部處理。

- E2E 可能在錯誤發生時仍通過：被錯誤頁接住的錯誤不會觸發 `pageerror`，且沒有等 React 接管就點擊。改為先等接管、確認標題，並收集 console 的 `Slot failed`。`waitForHydration` 抽到 `tests/e2e/helpers/hydration.ts`，與 `page-structure.spec.ts` 共用。
- 守門測試會被註解誤報、`components/` 沒有涵蓋：見 D2。
- 全站規則放在 `doubles-rotation`：移到 `dev-workflow`。
