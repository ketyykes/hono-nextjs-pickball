import { describe, it, expect } from "vitest";
import { icuArgumentNames } from "@/i18n/icu-arguments";

describe("icuArgumentNames", () => {
	it("取出簡單參數名稱", () => {
		expect(icuArgumentNames("service：{service}")).toEqual(new Set(["service"]));
		expect(icuArgumentNames("沒有參數的字串")).toEqual(new Set());
		expect(icuArgumentNames("{price, number, ::currency/TWD}")).toEqual(new Set(["price"]));
	});

	it("plural 子訊息內的參數也會取出且 # 不視為參數", () => {
		const message = "{count, plural, one {# player} other {# players on {court}}}";
		expect(icuArgumentNames(message)).toEqual(new Set(["count", "court"]));
		expect(icuArgumentNames("{gender, select, male {{n} m} other {{m}}}")).toEqual(new Set(["gender", "n", "m"]));
		expect(icuArgumentNames("{rank, selectordinal, one {#st {who}} other {#th}}")).toEqual(new Set(["rank", "who"]));
		expect(icuArgumentNames("{count, plural, offset:1 one {# {who}} other {#}}")).toEqual(new Set(["count", "who"]));
	});

	it("單引號跳脫的大括號不視為參數", () => {
		expect(icuArgumentNames("'{literal}' {name}")).toEqual(new Set(["name"]));
		expect(icuArgumentNames("''{name}")).toEqual(new Set(["name"]));
	});
});
