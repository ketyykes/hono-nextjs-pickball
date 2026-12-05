// 前端顯示核心錯誤的單一入口：有錯誤碼且翻譯檔查得到時用當前語系文案，
// 否則退回失敗結果自帶的 message。
// 退回 message 而不是顯示 key：next-intl 缺 key 時預設回傳 `errors.xxx` 路徑字串並報錯，
// 對使用者比中文更糟；這條路徑只服務沒有 errorCode 的其他失敗。
// hooks 自行組成的失敗改帶 `messageKey`（不帶 message），由呼叫端以 `roundStore` 翻譯。

import type { useTranslations } from "next-intl";
import type { CoreErrorCode, CoreErrorParams } from "@pickball/core/api/errors";

/** 核心與 hooks 的失敗結果在結構上都符合此形狀，不必轉換。 */
export interface DescribableError {
	readonly message: string;
	readonly errorCode?: CoreErrorCode;
	readonly errorParams?: CoreErrorParams;
}

/** `errors` namespace 的翻譯函式；元件端的 useTranslations 與 server 端的 getTranslations 皆可指派。 */
export type ErrorsTranslator = ReturnType<typeof useTranslations<"errors">>;

export function describeError(t: ErrorsTranslator, error: DescribableError): string {
	const { errorCode, errorParams, message } = error;
	if (errorCode !== undefined && t.has(errorCode)) {
		return t(errorCode, errorParams);
	}
	return message;
}
