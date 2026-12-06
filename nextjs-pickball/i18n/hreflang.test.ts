// @vitest-environment node
import { describe, it, expect } from "vitest";
import { NextRequest } from "next/server";

import middleware from "../middleware";

const ORIGIN = "http://localhost:3005";

function linkHeaderFor(path: string): string {
	const response = middleware(new NextRequest(`${ORIGIN}${path}`));
	return (response as Response).headers.get("link") ?? "";
}

describe("hreflang", () => {
	it("中間件回應帶兩個語系與 x-default 的 hreflang Link 標頭", () => {
		for (const path of ["/en/quiz", "/quiz"]) {
			const link = linkHeaderFor(path);
			expect(link, path).toContain(`<${ORIGIN}/quiz>; rel="alternate"; hreflang="zh-TW"`);
			expect(link, path).toContain(`<${ORIGIN}/en/quiz>; rel="alternate"; hreflang="en"`);
			expect(link, path).toContain(`<${ORIGIN}/quiz>; rel="alternate"; hreflang="x-default"`);
		}
	});
});
