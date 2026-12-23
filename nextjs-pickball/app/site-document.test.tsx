import { Children, isValidElement, ViewTransition, type ReactElement, type ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { preloadFonts } = vi.hoisted(() => ({ preloadFonts: vi.fn() }));
vi.mock("./fonts", () => ({ preloadFonts }));
vi.mock("./globals.css", () => ({}));
vi.mock("@/components/layout/SiteNavbar", () => ({ SiteNavbar: () => null }));
vi.mock("@/components/sync/LocalFallbackBanner", () => ({ LocalFallbackBanner: () => null }));

import { SiteNavbar } from "@/components/layout/SiteNavbar";
import { SkipToContentLink } from "@/components/layout/SkipToContentLink";
import { CONTENT_ANCHOR_ID } from "@/components/layout/content-anchor";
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

	it("文件外殼把跳到主要內容放在導覽列之前，並提供錨點", async () => {
		type WithChildren = ReactElement<{ children: ReactNode }>;
		const html = (await SiteDocument({ locale: "zh-TW", children: null })) as WithChildren;
		const provider = (html.props.children as WithChildren).props.children as WithChildren;
		const children = Children.toArray(provider.props.children).filter((child) =>
			isValidElement<{ id?: string }>(child),
		);
		const types = children.map((child) => child.type);

		expect(types.slice(0, 2)).toEqual([SkipToContentLink, SiteNavbar]);
		const anchorIndex = children.findIndex((child) => child.props.id === CONTENT_ANCHOR_ID);
		expect(CONTENT_ANCHOR_ID).toBe("main-content");
		expect(anchorIndex).toBeGreaterThan(-1);
		expect(types.indexOf(ViewTransition)).toBeGreaterThan(anchorIndex);
	});
});
