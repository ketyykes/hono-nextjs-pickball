import { describe, it, expect } from "vitest";
import { useTranslations } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import enMessages from "@/messages/en.json";
import zhMessages from "@/messages/zh-TW.json";
import { setTestLocale } from "./i18n-mock";

/** 測試用：以寬鬆型別呼叫不存在的 key 或漏傳的參數 */
type LooseTranslator = {
	(key: string, values?: Record<string, unknown>): string;
	has: (key: string) => boolean;
};

describe("server 端翻譯替身", () => {
	it("server 替身的 getTranslations 依指定語系回傳翻譯", async () => {
		const tEn = await getTranslations({ locale: "en", namespace: "notFound" });
		expect(tEn("title")).toBe(enMessages.notFound.title);

		const tDefault = await getTranslations("notFound");
		expect(tDefault("title")).toBe(zhMessages.notFound.title);
	});

	it("server 替身的 getLocale 回傳目前的測試語系", async () => {
		setTestLocale("en");
		expect(await getLocale()).toBe("en");
	});

	it("替身的翻譯函式在缺少 key 或 ICU 參數時丟出錯誤", async () => {
		const clientT = useTranslations("notFound") as unknown as LooseTranslator;
		expect(() => clientT("noSuchKey")).toThrow();
		expect(clientT.has("title")).toBe(true);
		expect(clientT.has("noSuchKey")).toBe(false);

		const serverT = (await getTranslations("health")) as unknown as LooseTranslator;
		expect(() => serverT("service")).toThrow();
	});
});
