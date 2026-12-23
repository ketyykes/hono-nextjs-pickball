import { test } from "@playwright/test";
import en from "@/messages/en.json";
import { expectGuidePrintsWithoutScrolling } from "../helpers/guide-print";

test("不捲動直接列印英文首頁時指南全部可見且不印導覽列", async ({ page }) => {
	await expectGuidePrintsWithoutScrolling(page, "/en", en);
});
