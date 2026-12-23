import type { MythFactPair } from "./kitchenMyths";

// 只以型別匯入中文模組，避免把中文資料打進英文 bundle。
export const kitchenMythsEn: readonly MythFactPair[] = [
	{
		myth: "You can never step into the Kitchen",
		fact: "You can enter it any time; you just can't volley while in it",
	},
	{
		myth: "The ball must bounce in the Kitchen before you can go in",
		fact: "You can go in any time, whether or not the ball has bounced",
	},
	{
		myth: "Your paddle can't reach over the Kitchen",
		fact: "Your paddle can reach over it to volley, as long as neither you nor anything you wear or carry touches it",
	},
	{
		myth: "Once your opponent returns your volley, momentum no longer counts",
		fact: "A momentum fault isn't erased by what happens next and can still be called",
	},
] as const;
