// components/sync/LocalFallbackBanner.tsx
"use client";

import { useTranslations } from "next-intl";
import { NOTICE_CLASS } from "@/components/sync/SyncStatusNotice";
import { useSession } from "@/hooks/useSession";

// 本機備援（使用者在 session 無法確認時選擇先用這台裝置的資料）期間常駐的提示。
// 掛在 root layout，跨頁都看得到；固定定位不佔版面（計分板鎖高版面不受影響），
// pointer-events-none 讓下方操作照常可按，列印時隱藏。
// 層級刻意用 z-30：計分板專注模式的浮動操作列是 z-40、對話框是 z-[130]，提示不可蓋在它們之上。
// 專注模式的浮動操作列固定在 bottom-2，提示改用 bottom-16 讓到其上方，避免被遮住。
// 提示同時提醒重新整理前先匯出 JSON：連上雲端後本機資料沒有匯出入口。
// 本機備援只能由使用者點擊進入，伺服器輸出與 hydration 那次 render 一律為 null。
export function LocalFallbackBanner() {
	const session = useSession();
	const t = useTranslations("localFallback");
	if (session.status !== "loading" || session.localFallback !== true) return null;

	return (
		<div className="pointer-events-none fixed inset-x-0 bottom-4 z-30 flex justify-center px-4 print:hidden [.sb-focus_&]:bottom-16">
			<div role="status" className={NOTICE_CLASS}>
				{t("notice")}
			</div>
		</div>
	);
}
