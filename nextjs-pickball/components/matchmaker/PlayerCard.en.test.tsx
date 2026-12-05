// components/matchmaker/PlayerCard.en.test.tsx
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { createTranslator } from "next-intl";
import type { Player } from "@pickball/core/matchmaker/types";
import en from "@/messages/en.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { setTestLocale } from "@/tests/i18n-mock";
import { PlayerCard } from "./PlayerCard";

const tLabels = createTranslator({ locale: "en", messages: en, namespace: "matchmakerLabels" });
const card = en.players.card;

function buildPlayer(overrides: Partial<Player> = {}): Player {
	return {
		id: "p1",
		name: "Alex",
		gender: "female",
		colorFrom: "#0E6B63",
		colorTo: "#134E4A",
		rating: 3.25,
		restCount: 0,
		gamesPlayed: 0,
		isActive: false,
		createdAt: "2026-08-23T00:00:00.000Z",
		...overrides,
	};
}

function renderCard(player: Player) {
	return render(
		<PlayerCard
			player={player}
			onEdit={vi.fn()}
			onToggleActive={vi.fn()}
			onDeleteRequest={vi.fn()}
		/>,
	);
}

// 卡片文字移除姓名後再檢查，避免姓名本身干擾中日韓字元判定
function textWithoutName(container: HTMLElement, name: string): string {
	return (container.textContent ?? "").replace(name, "");
}

describe("PlayerCard 英文語系", () => {
	it("英文語系下參賽者卡片的性別、強度與操作按鈕為英文", () => {
		setTestLocale("en");

		// 暫停出場、female、3.25：恢復出場按鈕與暫停出場徽章
		const paused = renderCard(buildPlayer());
		const summary = tLabels("playerSummary", { gender: "female", rating: "3.25" });
		expect(summary.startsWith(en.matchmakerLabels.gender.female)).toBe(true);
		expect(summary).toContain("3.25");
		expect(screen.getByText(summary)).toBeTruthy();
		expect(screen.getByText(card.sittingOut)).toBeTruthy();
		expect(screen.getByRole("button", { name: card.bringBack })).toBeTruthy();
		expect(screen.queryByRole("button", { name: card.sitOut })).toBeNull();
		expect(screen.getByRole("button", { name: card.edit })).toBeTruthy();
		expect(screen.getByRole("button", { name: card.delete })).toBeTruthy();
		expect(textWithoutName(paused.container, "Alex")).not.toMatch(CJK_PATTERN);
		paused.unmount();

		// 出場中：設為暫停按鈕，沒有暫停出場徽章與恢復出場按鈕
		const active = renderCard(buildPlayer({ isActive: true }));
		expect(screen.getByRole("button", { name: card.sitOut })).toBeTruthy();
		expect(screen.queryByRole("button", { name: card.bringBack })).toBeNull();
		expect(screen.queryByText(card.sittingOut)).toBeNull();
		expect(textWithoutName(active.container, "Alex")).not.toMatch(CJK_PATTERN);
	});

	it("英文語系下性別摘要三種性別各自為英文", () => {
		setTestLocale("en");
		const genders = ["male", "female", "other"] as const;

		for (const gender of genders) {
			const { container, unmount } = renderCard(buildPlayer({ gender, rating: 3 }));
			const summary = tLabels("playerSummary", { gender, rating: "3.00" });
			expect(summary.startsWith(en.matchmakerLabels.gender[gender])).toBe(true);
			expect(screen.getByText(summary), `性別 ${gender}`).toBeTruthy();
			expect(textWithoutName(container, "Alex")).not.toMatch(CJK_PATTERN);
			unmount();
		}
	});
});
