import type { ReactElement } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { preloadFonts } = vi.hoisted(() => ({ preloadFonts: vi.fn() }));
vi.mock("./fonts", () => ({ preloadFonts }));
vi.mock("./globals.css", () => ({}));
vi.mock("@/components/layout/SiteNavbar", () => ({ SiteNavbar: () => null }));
vi.mock("@/components/sync/LocalFallbackBanner", () => ({ LocalFallbackBanner: () => null }));

import { SiteDocument } from "./site-document";

describe("SiteDocument", () => {
	beforeEach(() => {
		preloadFonts.mockClear();
	});

	it("文件外殼預先載入字型且 html 不需要字型 class", async () => {
		const html = (await SiteDocument({ locale: "en", children: null })) as ReactElement<{ className: string }>;
		expect(preloadFonts).toHaveBeenCalledTimes(1);
		expect(html.props.className).toBe("antialiased");
	});
});
