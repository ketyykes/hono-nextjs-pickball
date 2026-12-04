import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { useLocale, useTranslations } from "next-intl";
import { getPathname } from "@/i18n/navigation";
import enMessages from "@/messages/en.json";
import zhMessages from "@/messages/zh-TW.json";
import { setTestLocale } from "./i18n-mock";

function Probe() {
	const t = useTranslations("notFound");
	const locale = useLocale();
	return (
		<div>
			<p data-testid="title">{t("title")}</p>
			<p data-testid="locale">{locale}</p>
		</div>
	);
}

describe("翻譯替身", () => {
	it("未指定語系時 useTranslations 以 zh-TW 文案渲染", () => {
		render(<Probe />);
		expect(screen.getByTestId("title").textContent).toBe(
			zhMessages.notFound.title,
		);
		expect(screen.getByTestId("locale").textContent).toBe("zh-TW");
	});

	it("setTestLocale 切換為 en 後以英文文案渲染", () => {
		setTestLocale("en");
		render(<Probe />);
		expect(screen.getByTestId("title").textContent).toBe(
			enMessages.notFound.title,
		);
		expect(screen.getByTestId("locale").textContent).toBe("en");
	});

	it("下一個測試自動還原為 zh-TW", () => {
		render(<Probe />);
		expect(screen.getByTestId("title").textContent).toBe(
			zhMessages.notFound.title,
		);
		expect(screen.getByTestId("locale").textContent).toBe("zh-TW");
	});
});

describe("導覽替身", () => {
	it("替身下的 getPathname 依語系計算網址", () => {
		setTestLocale("en");
		expect(getPathname({ href: "/login", locale: "en" })).toBe("/en/login");
		expect(getPathname({ href: "/", locale: "zh-TW" })).toBe("/");
	});
});
