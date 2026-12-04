import { describe, it, expect } from "vitest";
import { pickMessages } from "@/i18n/pick-messages";

const messages = {
	site: { metaTitle: "site" },
	notFound: { title: "notFound" },
	health: { title: "health" },
};

describe("pickMessages", () => {
	it("只保留指定的 namespace，未列出的不會出現在結果", () => {
		const picked = pickMessages(messages, ["notFound"]);
		expect(Object.keys(picked)).toEqual(["notFound"]);
		expect(picked.notFound).toBe(messages.notFound);
	});

	it("未指定任何 namespace 時回傳空物件", () => {
		expect(pickMessages(messages, [])).toEqual({});
	});
});
