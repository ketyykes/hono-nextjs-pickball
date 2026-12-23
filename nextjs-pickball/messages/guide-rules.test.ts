import { describe, it, expect } from "vitest";

import zhMessages from "@/messages/zh-TW.json";
import enMessages from "@/messages/en.json";
import { brands, type BrandCardData } from "@/data/guide/brands";
import { brandsEn } from "@/data/guide/brands.en";
import { kitchenMyths } from "@/data/guide/kitchenMyths";
import { kitchenMythsEn } from "@/data/guide/kitchenMyths.en";

type Lang = "zh-TW" | "en";

const MESSAGES: Record<Lang, unknown> = {
	"zh-TW": zhMessages,
	en: enMessages,
};

// 路徑不存在或不是字串時直接失敗並帶出 key 與語系，避免斷言對 undefined 靜默通過。
function getGuide(lang: Lang, key: string): string {
	let node: unknown = MESSAGES[lang];
	for (const part of `guide.${key}`.split(".")) {
		if (node === null || typeof node !== "object" || !Object.hasOwn(node, part)) {
			throw new Error(`找不到 guide.${key}（${lang}）`);
		}
		node = (node as Record<string, unknown>)[part];
	}
	if (typeof node !== "string") {
		throw new Error(`guide.${key}（${lang}）不是字串`);
	}
	return node;
}

function mustInclude(lang: Lang, key: string, parts: string[]) {
	const value = getGuide(lang, key);
	parts.forEach((part) => {
		expect(value.includes(part), `guide.${key} ${lang} 應含「${part}」：${value}`).toBe(true);
	});
}

function mustExclude(lang: Lang, key: string, parts: string[]) {
	const value = getGuide(lang, key);
	parts.forEach((part) => {
		expect(value.includes(part), `guide.${key} ${lang} 不應含「${part}」：${value}`).toBe(false);
	});
}

function getJoolaOrigin(list: readonly BrandCardData[], label: string): string {
	const found = list.find((brand) => brand.name === "JOOLA");
	if (!found) {
		throw new Error(`${label} 找不到 JOOLA`);
	}
	return found.origin;
}

// 指南依 USA Pickleball 規則書勘誤（版次見規格）：正向片段須存在、舊的錯誤說法不得回來。
describe("指南規則勘誤", () => {
	it("starter.tip 室內球孔洞較大、室外球孔洞較小", () => {
		mustInclude("zh-TW", "starter.tip", ["室內球孔洞較大", "室外球孔洞較小且較多"]);
		mustExclude("zh-TW", "starter.tip", ["室內球孔洞較小", "室外球孔洞較大"]);
		mustInclude("en", "starter.tip", [
			"indoor balls have larger holes",
			"outdoor balls have smaller, more numerous holes",
		]);
		mustExclude("en", "starter.tip", ["indoor balls have smaller holes", "outdoor balls have larger holes"]);
	});

	it("JOOLA 產地兩語系皆為美國並註明源自德國桌球品牌", () => {
		expect(getJoolaOrigin(brands, "brands"), "brands JOOLA origin").toBe("🇺🇸 美國（源自德國桌球品牌）");
		expect(getJoolaOrigin(brandsEn, "brandsEn"), "brandsEn JOOLA origin").toBe(
			"🇺🇸 USA (originally a German table tennis brand)",
		);
		mustInclude("zh-TW", "twMarket.tip", ["JOOLA 等美國品牌"]);
		mustInclude("en", "twMarket.tip", ["JOOLA and other American brands"]);
	});

	it("scoring.p1 接球方贏得回合不得分且結果依單打與雙打發球員而定", () => {
		mustInclude("zh-TW", "scoring.p1", [
			"也不得分",
			"發球員失去發球權",
			"第一發球員",
			"第二發球員",
			"單打的發球員或雙打的第二發球員輸球時",
		]);
		mustExclude("zh-TW", "scoring.p1", ["只是拿回發球權", "單打，或雙打的第二發球員"]);
		// 改前即成立的守門，守住單打的換邊條件
		mustInclude("zh-TW", "scoring.p1", ["單打"]);
		mustInclude("en", "scoring.p1", [
			"scores nothing",
			"the server loses the serve",
			"side out",
			"first server",
			"second server",
		]);
		// 改前即成立的守門，英文同樣守住單打的換邊條件
		mustInclude("en", "scoring.p1", ["in singles"]);
		mustExclude("en", "scoring.p1", ["wins back the serve"]);
	});

	it("scoring.tip 拉力計分的決勝分不限發球方且屬選擇性規則", () => {
		mustInclude("zh-TW", "scoring.tip", ["選擇性規則", "決勝分也不例外", "主辦單位決定", "USA Pickleball 全國錦標賽"]);
		mustExclude("zh-TW", "scoring.tip", ["暫行規則", "決勝分仍須由發球方取得", "僅限部分錦標賽"]);
		mustInclude("en", "scoring.tip", [
			"including the game-winning point",
			"optional rule",
			"tournament directors decide",
			"USA Pickleball National Championships",
		]);
		mustExclude("en", "scoring.tip", ["provisional", "must still be won by the serving side", "only in some tournaments"]);
	});

	it("scoring.tip 拉力計分只報兩個數字且雙打換邊前只有一位發球員", () => {
		mustInclude("zh-TW", "scoring.tip", [
			"此制度下報分只報兩個數字（發球方分數—接球方分數）",
			"雙打每次換邊前只有一位發球員",
			"發球方輸掉回合即換邊發球",
		]);
		mustInclude("en", "scoring.tip", [
			"Under rally scoring, the score is called as two numbers (the serving side's score, then the receiving side's score)",
			"in doubles only one player serves before each side out",
			"side out; once the serving side loses a rally, it is a side out",
		]);
	});

	it("serve.p1 下手方式與三項限制只適用凌空發球", () => {
		mustInclude("zh-TW", "serve.p1", [
			"不像網球有第二發",
			"凌空發球（球未落地就擊球）必須以",
			"球拍須呈明顯的向上弧線",
			"球不得高於腰部",
			"拍頭最高點不得高於手腕關節最高處",
		]);
		mustExclude("zh-TW", "serve.p1", ["匹克球的發球必須以", "沒有「第二發」", "手臂揮動", "擊球點必須低於腰部"]);
		mustInclude("en", "serve.p1", [
			"unlike tennis",
			"A volley serve (hitting the ball before it bounces) must be hit",
			"the paddle must be moving in a clear upward arc",
			"the ball must be no higher than the waist",
			"highest part of the wrist joint",
		]);
		mustExclude("en", "serve.p1", [
			"Every pickleball serve must be hit",
			"there is no second serve",
			"the arm must swing",
			"contact must be below the waist",
		]);
	});

	it("serve.p2 發球站位只在擊球瞬間判定且至少一腳著地", () => {
		mustInclude("zh-TW", "serve.p2", ["擊球瞬間", "著地", "不得觸碰底線或場內"]);
		mustExclude("zh-TW", "serve.p2", ["踏出邊線及中線的延長線外"]);
		mustInclude("en", "serve.p2", [
			"At the moment the serve is hit",
			"on the ground behind the baseline",
			"may touch the ground outside the imaginary extensions",
		]);
		mustExclude("en", "serve.p2", [
			"When serving, at least one foot must be behind the baseline",
			"neither foot may be outside",
		]);
	});

	it("serve.p3 每局開始且由發球員與隊友互換位置", () => {
		mustInclude("zh-TW", "serve.p3", ["每局開始時", "發球員與隊友互換左右位置", "第一發球員從右側開始"]);
		mustExclude("zh-TW", "serve.p3", ["每場比賽開始時", "雙方互換"]);
		// 英文本來就正確，這裡只守門不讓它被改壞
		mustInclude("en", "serve.p3", ["At the start of each game", "partners swap"]);
	});

	it("serve.tip 落地發球彈跳次數不限", () => {
		mustInclude("zh-TW", "serve.tip", ["彈跳幾次都可以"]);
		mustExclude("zh-TW", "serve.tip", ["彈跳一次", "三項揮拍限制"]);
		mustInclude("en", "serve.tip", ["as many times as you like"]);
		mustExclude("en", "serve.tip", ["bounce once", "swing requirements"]);
	});

	it("fouls.p1 發球與回發球落地後，從第四拍起才可以截擊", () => {
		mustInclude("zh-TW", "fouls.p1", [
			"接球方回發球、發球方打第三拍",
			"從第四拍開始才可以選擇截擊",
		]);
		mustExclude("zh-TW", "fouls.p1", ["從第三拍開始"]);
		// 英文本來就正確，這裡只守門不讓它被改壞
		mustInclude("en", "fouls.p1", [
			"the first two shots of every rally (the serve and the return) must bounce before they are hit",
		]);
	});

	it("fouls.p2 發球方犯規時由發球員失去發球權", () => {
		mustInclude("zh-TW", "fouls.p2", [
			"發球方犯規時，發球員失去發球權",
			"單打的發球員或雙打的第二發球員即換邊發球",
			"雙打的第一發球員則換隊友發球",
			// 改前即成立的守門，守住接球方犯規的後果
			"接球方犯規則發球方得一分",
		]);
		mustExclude("zh-TW", "fouls.p2", ["發球方犯規則失去發球權", "換下一位發球員"]);
		mustInclude("en", "fouls.p2", [
			"if the serving side faults, the server loses the serve",
			"when the second server is serving in doubles, it is a side out",
			"the serve passes to their partner",
			// 改前即成立的守門，守住接球方犯規的後果
			"if the receiving side faults, the serving side scores a point",
		]);
		mustExclude("en", "fouls.p2", ["it loses the serve", "the serve passes to the next server"]);
	});

	it("kitchen.p2 動量犯規以動量結束為限", () => {
		mustInclude("zh-TW", "kitchen.p2", [
			"動量還沒結束",
			"尚未恢復平衡與控制，且仍朝廚房移動",
			"進入廚房，都會被追溯為犯規",
		]);
		mustExclude("zh-TW", "kitchen.p2", ["甚至比賽已結束", "沒有時間限制", "因此進入廚房"]);
		mustInclude("en", "kitchen.p2", [
			"before the momentum from your volley ends",
			"before you regain your balance and control or stop moving toward the Kitchen",
		]);
		mustExclude("en", "kitchen.p2", ["the game is over", "there is no time limit"]);
	});

	// 2027 年版 6.C.1 與 6.G：兩種情況的結果不同，不可混為一談
	it("沒有報分就發球不算犯規，邊報分邊發球才是", () => {
		mustInclude("zh-TW", "scoring.calloutRule", [
			"邊報分邊發球是犯規",
			"完全沒有報分就發球不算犯規",
			"對方回發球前，任何球員都可以喊停",
			"報分後重打",
			"沒有人喊停，或這一球已經結束，結果照算",
		]);
		mustExclude("zh-TW", "scoring.calloutRule", ["未唱報"]);
		mustInclude("en", "scoring.calloutRule", [
			"serving while the score is still being called is a fault",
			"Serving without calling it at all is not a fault",
			"any player can stop play before the return is hit",
			"replayed after the score is called",
			"If no one stops play, or the rally is already over, the result stands",
		]);
		mustExclude("en", "scoring.calloutRule", ["without calling it is a fault"]);
		mustInclude("zh-TW", "fouls.serveFaults", ["邊報分邊發球"]);
		mustExclude("zh-TW", "fouls.serveFaults", ["未唱報"]);
		mustInclude("en", "fouls.serveFaults", ["serving while the score is still being called"]);
		mustExclude("en", "fouls.serveFaults", ["failing to call"]);
	});

	it("爭議頁的沒有報分條目與指南一致", () => {
		const zh = zhMessages.rulings.noScoreCall;
		const en = enMessages.rulings.noScoreCall;
		expect(zh.answer).toBe("不算。對方回發球前，任何球員都可以喊停，報分後重打。");
		expect(en.answer).toBe("No. Any player can stop play before the return is hit; then call the score and replay the rally.");
		for (const part of [
			"沒有人喊停，或發球已經出界、沒過網，結果都照算",
			"對方回發球之後才為了沒報分喊停，是喊停的人犯規",
			"報分報到一半就發球，則是發球方犯規",
		]) {
			expect(zh.reason).toContain(part);
		}
		for (const part of [
			"The result stands if no one stops play, or if the serve is already out or did not clear the net",
			"after the return is a fault on the player who stopped",
			"while the score is still being called is a fault on the server",
		]) {
			expect(en.reason).toContain(part);
		}
	});

	it("廚房上空可以截擊的條件包含身上與手上的東西，英文以 distracting 稱呼干擾對手", () => {
		expect(kitchenMyths[2].fact).toBe("球拍可以伸入上空截擊，只要你和身上、手上的東西都沒碰到廚房");
		expect(kitchenMythsEn[2].fact).toBe(
			"Your paddle can reach over it to volley, as long as neither you nor anything you wear or carry touches it",
		);
		// 規則書的 hinder 指場外的干擾（重打），球員干擾對手是 distraction（犯規）
		mustInclude("en", "fouls.otherFaults", ["distracting an opponent"]);
		mustExclude("en", "fouls.otherFaults", ["hinder"]);
	});
});
