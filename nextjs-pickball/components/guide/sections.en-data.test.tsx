import { afterEach, describe, it, expect } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { brands } from "@/data/guide/brands";
import { brandsEn } from "@/data/guide/brands.en";
import { courtComparisonHeaders } from "@/data/guide/courtComparison";
import { courtComparisonHeadersEn, courtComparisonRowsEn } from "@/data/guide/courtComparison.en";
import { kitchenMythsEn } from "@/data/guide/kitchenMyths.en";
import { paddleMaterialsEn, paddleMaterialsHeadersEn } from "@/data/guide/paddleMaterials.en";
import { paddleWeightsEn, paddleWeightsHeadersEn } from "@/data/guide/paddleWeights.en";
import { playHabitsEn } from "@/data/guide/playHabits.en";
import { shotTerms } from "@/data/guide/shotTerms";
import { shotTermsEn } from "@/data/guide/shotTerms.en";
import { skillLevelsEn } from "@/data/guide/skillLevels.en";
import { twMarketHeadersEn, twMarketPricesEn } from "@/data/guide/twMarketPrices.en";
import enMessages from "@/messages/en.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { resetTestLocale, setTestLocale } from "@/tests/i18n-mock";
import { BrandsSection } from "./BrandsSection";
import { CourtSection } from "./CourtSection";
import { KitchenSection } from "./KitchenSection";
import { MaterialsSection } from "./MaterialsSection";
import { PlayHabitsSection } from "./PlayHabitsSection";
import { ShotTermsSection } from "./ShotTermsSection";
import { SkillLevelsSection } from "./SkillLevelsSection";
import { SpecsSection } from "./SpecsSection";
import { StarterSection } from "./StarterSection";
import { TwMarketSection } from "./TwMarketSection";

const guide = enMessages.guide;

// 每個術語說明各取一個特徵片段，以英文名稱為 key：它守的是英文模組內兩則說明互換
const EXPECTED_SHOT_DESCRIPTION_HINTS: Record<string, string> = {
	Volley: "before it bounces",
	Dink: "arcs into",
	"Drop Shot": "from deep in the court",
	Lob: "high shot",
	Smash: "overhead",
	Drive: "fast, flat",
	"Third Shot Drop": "third shot",
	Groundstroke: "after it bounces",
	Topspin: "forward",
	Backspin: "backward",
};

/** 段落外框：以 id 錨點定位，不用可翻譯文字當 selector */
function sectionOf(container: HTMLElement, id: string): HTMLElement {
	const section = container.querySelector<HTMLElement>(`section#${id}`);
	if (section === null) {
		throw new Error(`找不到 section#${id}`);
	}
	return section;
}

/** 段落的 tag（標題上方的小標）與 h3 標題 */
function headingOf(section: HTMLElement): { tag: string | null; title: string | null } {
	const heading = section.querySelector("h3");
	return {
		tag: heading?.previousElementSibling?.textContent ?? null,
		title: heading?.textContent ?? null,
	};
}

/** 表格內容：表頭文字與每列每格的文字 */
function readTable(section: HTMLElement): { headers: string[]; rows: HTMLElement[][] } {
	const headers = Array.from(section.querySelectorAll("th")).map((cell) => cell.textContent ?? "");
	const rows = Array.from(section.querySelectorAll("tbody tr")).map((row) =>
		Array.from(row.querySelectorAll<HTMLElement>("td")),
	);
	return { headers, rows };
}

/** 價位星級格的無障礙名稱 */
function starsLabelOf(cell: HTMLElement): string | null {
	return cell.querySelector('[role="img"]')?.getAttribute("aria-label") ?? null;
}

function priceStarsLabel(stars: number): string {
	return `Taiwan price level: ${stars}/10 stars`;
}

describe("指南段落（英文語系）", () => {
	afterEach(() => {
		resetTestLocale();
	});

	it("英文語系的擊球術語卡片不顯示中文名稱列", () => {
		setTestLocale("en");
		const { container } = render(<ShotTermsSection />);
		const section = sectionOf(container, "shots");

		const cards = Array.from(section.querySelectorAll("ul > li"));
		expect(cards).toHaveLength(10);
		expect(shotTermsEn).toHaveLength(10);

		// 依索引比對：標題與說明各自對得上同一筆，兩筆對調或錯位都會抓到
		cards.forEach((card, index) => {
			const term = shotTermsEn[index];
			// 中文模組的 english 是兩語系共用的識別欄位，標題以它為準
			expect(card.children[0].textContent, `第 ${index} 張卡片標題`).toBe(shotTerms[index].english);
			expect(card.children[0].textContent, `第 ${index} 張卡片標題`).toBe(term.english);
			expect(card.querySelector("p")?.textContent, `第 ${index} 張卡片說明`).toBe(term.description);
			expect(card.querySelector("p")?.textContent, `第 ${index} 張卡片說明的特徵片段`).toContain(
				EXPECTED_SHOT_DESCRIPTION_HINTS[shotTerms[index].english],
			);
			// 標題與說明之外沒有第三列（中文名稱列）
			expect(card.children, `第 ${index} 張卡片的子元素數`).toHaveLength(2);
		});

		// 中文模組的每個中文名稱都不得出現在畫面上
		for (const term of shotTerms) {
			expect(screen.queryByText(term.chinese), `中文名稱 ${term.chinese}`).toBeNull();
		}
		expect(section.textContent).not.toMatch(CJK_PATTERN);

		expect(headingOf(section)).toEqual({ tag: guide.shots.tag, title: guide.shots.title });
	});

	it("英文語系的資料驅動段落顯示英文資料", () => {
		setTestLocale("en");

		// 品牌：逐張卡片逐欄比對
		const brandsView = render(<BrandsSection />);
		const brandsSection = sectionOf(brandsView.container, "brands");
		const brandCards = Array.from(brandsSection.querySelectorAll<HTMLElement>("[data-slot='card']"));
		expect(brandCards).toHaveLength(brandsEn.length);
		brandCards.forEach((card, index) => {
			const brand = brandsEn[index];
			expect(card.children[0].textContent, `品牌 ${index} 名稱`).toBe(brand.name);
			expect(card.children[1].textContent, `品牌 ${index} 產地`).toBe(brand.origin);
			expect(card.querySelector("p")?.textContent, `品牌 ${index} 說明`).toBe(brand.description);
			expect(starsLabelOf(card), `品牌 ${index} 星級`).toBe(priceStarsLabel(brand.priceStars));
		});
		expect(brandCards[4].children[0].textContent).toBe("JNICE");
		// 品牌名在兩語系有些相同（Selkirk 等），只檢查中文版多了中文名稱的品牌
		brands.forEach((brand, index) => {
			if (brand.name !== brandsEn[index].name) {
				expect(screen.queryByText(brand.name), `中文品牌名 ${brand.name}`).toBeNull();
			}
		});
		expect(headingOf(brandsSection)).toEqual({ tag: guide.brands.tag, title: guide.brands.title });
		// 品牌卡的星級同樣是台灣行情，英文讀者在段落標題就要看得到 Taiwan
		expect(headingOf(brandsSection).title, "品牌段標題標示台灣價位").toContain("Taiwan");
		brandsView.unmount();

		// 台灣市場：表頭與逐列逐格
		const twView = render(<TwMarketSection />);
		const twSection = sectionOf(twView.container, "tw-market");
		const twTable = readTable(twSection);
		expect(twTable.headers).toEqual([...twMarketHeadersEn]);
		expect(twTable.rows).toHaveLength(twMarketPricesEn.length);
		twTable.rows.forEach((cells, index) => {
			const row = twMarketPricesEn[index];
			const badge = row.recommended === true ? guide.common.recommended : "";
			expect(cells[0].textContent, `台灣市場 ${index} 等級`).toBe(`${row.tier}${badge}`);
			expect(starsLabelOf(cells[1]), `台灣市場 ${index} 星級`).toBe(priceStarsLabel(row.priceStars));
			expect(cells[2].textContent, `台灣市場 ${index} 代表產品`).toBe(row.example);
		});
		expect(headingOf(twSection)).toEqual({ tag: guide.twMarket.tag, title: guide.twMarket.title });
		twView.unmount();

		// 材質表
		const materialsView = render(<MaterialsSection />);
		const materialsSection = sectionOf(materialsView.container, "materials");
		const materialsTable = readTable(materialsSection);
		expect(materialsTable.headers).toEqual([...paddleMaterialsHeadersEn]);
		expect(materialsTable.rows).toHaveLength(paddleMaterialsEn.length);
		materialsTable.rows.forEach((cells, index) => {
			const row = paddleMaterialsEn[index];
			const badge = row.recommended === true ? guide.common.recommended : "";
			expect(cells[0].textContent, `材質 ${index} 名稱`).toBe(row.material);
			expect(cells[1].textContent, `材質 ${index} 重量`).toBe(row.weight);
			expect(cells[2].textContent, `材質 ${index} 手感`).toBe(row.feel);
			expect(starsLabelOf(cells[3]), `材質 ${index} 星級`).toBe(priceStarsLabel(row.priceStars));
			expect(cells[4].textContent, `材質 ${index} 適合對象`).toBe(`${row.suitable}${badge}`);
		});
		expect(headingOf(materialsSection)).toEqual({ tag: guide.materials.tag, title: guide.materials.title });
		materialsView.unmount();

		// 重量表
		const specsView = render(<SpecsSection />);
		const specsSection = sectionOf(specsView.container, "specs");
		const specsTable = readTable(specsSection);
		expect(specsTable.headers).toEqual([...paddleWeightsHeadersEn]);
		expect(specsTable.rows).toHaveLength(paddleWeightsEn.length);
		specsTable.rows.forEach((cells, index) => {
			const row = paddleWeightsEn[index];
			const badge = row.recommended === true ? guide.common.recommended : "";
			expect(cells[0].textContent, `重量 ${index} 級距`).toBe(`${row.tier}${badge}`);
			expect(cells[1].textContent, `重量 ${index} 範圍`).toBe(row.range);
			expect(cells[2].textContent, `重量 ${index} 特性`).toBe(row.feature);
			expect(cells[3].textContent, `重量 ${index} 適合對象`).toBe(row.target);
		});
		expect(headingOf(specsSection)).toEqual({ tag: guide.specs.tag, title: guide.specs.title });
		specsView.unmount();

		// 場地比較表：表頭依序等於英文模組，中文表頭不得出現
		const courtView = render(<CourtSection />);
		const courtSection = sectionOf(courtView.container, "court");
		const courtTable = readTable(courtSection);
		expect(courtTable.headers).toEqual([...courtComparisonHeadersEn]);
		expect(courtTable.rows).toHaveLength(courtComparisonRowsEn.length);
		courtTable.rows.forEach((cells, index) => {
			const row = courtComparisonRowsEn[index];
			expect(
				cells.map((cell) => cell.textContent),
				`場地比較第 ${index} 列`,
			).toEqual([row.label, ...row.values]);
		});
		for (const header of courtComparisonHeaders) {
			expect(within(courtSection).queryByText(header), `中文表頭 ${header}`).toBeNull();
		}
		expect(headingOf(courtSection)).toEqual({ tag: guide.court.tag, title: guide.court.title });
		courtView.unmount();

		// 廚房迷思：四筆依序，標籤數量等於筆數
		const kitchenView = render(<KitchenSection />);
		const kitchenSection = sectionOf(kitchenView.container, "kitchen");
		const mythCards = Array.from(kitchenSection.querySelectorAll<HTMLElement>("[data-slot='card']"));
		expect(mythCards).toHaveLength(kitchenMythsEn.length);
		mythCards.forEach((card, index) => {
			const pair = kitchenMythsEn[index];
			expect(card.children[0].textContent, `迷思 ${index}`).toBe(`${guide.common.mythLabel}${pair.myth}`);
			expect(card.children[1].textContent, `正確規則 ${index}`).toBe(`${guide.common.factLabel}${pair.fact}`);
		});
		expect(within(kitchenSection).getAllByText(guide.common.mythLabel)).toHaveLength(kitchenMythsEn.length);
		expect(within(kitchenSection).getAllByText(guide.common.factLabel)).toHaveLength(kitchenMythsEn.length);
		expect(headingOf(kitchenSection)).toEqual({ tag: guide.kitchen.tag, title: guide.kitchen.title });
		kitchenView.unmount();

		// 好習慣：該做與不該做各 10 條，且各在自己的區塊
		const habitsView = render(<PlayHabitsSection />);
		const habitsSection = sectionOf(habitsView.container, "habits");
		const doItems = Array.from(habitsSection.querySelectorAll('[data-habit-list="do"] li')).map(
			(item) => item.textContent,
		);
		const dontItems = Array.from(habitsSection.querySelectorAll('[data-habit-list="dont"] li')).map(
			(item) => item.textContent,
		);
		expect(playHabitsEn.dos).toHaveLength(10);
		expect(playHabitsEn.donts).toHaveLength(10);
		expect(doItems).toEqual([...playHabitsEn.dos]);
		expect(dontItems).toEqual([...playHabitsEn.donts]);
		// 兩個清單各自的標題（提示框的標題也是 h4，所以從清單往前找）
		const listHeadings = Array.from(habitsSection.querySelectorAll("[data-habit-list]")).map(
			(list) => list.previousElementSibling?.textContent,
		);
		expect(listHeadings).toEqual([guide.habits.dosHeading, guide.habits.dontsHeading]);
		expect(habitsSection.textContent).toContain(guide.habits.calloutTitle);
		expect(habitsSection.textContent).toContain(guide.habits.calloutText);
		expect(headingOf(habitsSection)).toEqual({ tag: guide.habits.tag, title: guide.habits.title });
		habitsView.unmount();

		// 實力分級：十級依序等於英文模組
		const levelsView = render(<SkillLevelsSection />);
		const levelsSection = sectionOf(levelsView.container, "levels");
		const levelItems = Array.from(levelsSection.querySelectorAll("ol > li"));
		expect(levelItems).toHaveLength(skillLevelsEn.length);
		levelItems.forEach((item, index) => {
			const level = skillLevelsEn[index];
			expect(item.children[0].textContent, `分級 ${index} 數字`).toBe(level.level);
			expect(item.children[1].textContent, `分級 ${index} 名稱`).toBe(level.name);
			expect(item.children[2].textContent, `分級 ${index} 說明`).toBe(level.description);
		});
		expect(levelsSection.textContent).toContain(guide.levels.intro);
		expect(headingOf(levelsSection)).toEqual({ tag: guide.levels.tag, title: guide.levels.title });
		levelsView.unmount();

		// 入門套組：沒有資料模組，只確認標題與標籤取自英文翻譯
		const starterView = render(<StarterSection />);
		const starterSection = sectionOf(starterView.container, "starter");
		expect(headingOf(starterSection)).toEqual({ tag: guide.starter.tag, title: guide.starter.title });
		expect(starterSection.textContent).not.toMatch(CJK_PATTERN);
		starterView.unmount();
	});
});
