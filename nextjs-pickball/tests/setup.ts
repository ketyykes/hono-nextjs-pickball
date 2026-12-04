import { afterEach, vi } from "vitest";
import { cleanup } from "@testing-library/react";
import {
	type ActualNextIntl,
	createNavigationMock,
	createNextIntlMock,
	resetTestLocale,
} from "./i18n-mock";

// 以真實 messages 檔提供翻譯，預設語系為 zh-TW，讓既有元件測試不必修改
vi.mock("next-intl", async (importOriginal) =>
	createNextIntlMock(await importOriginal<ActualNextIntl>()),
);

// 導覽 API 轉接回 next/link、next/navigation，沿用各測試檔既有的 mock
vi.mock("@/i18n/navigation", async () =>
	createNavigationMock({
		NextLink: (await import("next/link")).default as never,
		nextNavigation: (await import("next/navigation")) as never,
	}),
);

// 每個測試後自動清理 DOM 並還原測試語系
afterEach(() => {
	cleanup();
	resetTestLocale();
});
