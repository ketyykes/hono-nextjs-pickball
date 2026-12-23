import { describe, it, expect, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";

import zh from "@/messages/zh-TW.json";
import QuizPage from "./page";

// 測驗本體以 dynamic({ ssr: false }) 載入，這裡只驗頁面自己輸出的結構
vi.mock("./QuizClient", () => ({ QuizClient: () => null }));

describe("測驗頁", () => {
	it("測驗頁以 main 包住頁首與測驗內容", async () => {
		render(await QuizPage({ params: Promise.resolve({ locale: "zh-TW" }) }));

		const mains = screen.getAllByRole("main");
		expect(mains).toHaveLength(1);
		expect(within(mains[0]).getByRole("heading", { level: 1 }).textContent).toBe(zh.quiz.heading);
	});
});
