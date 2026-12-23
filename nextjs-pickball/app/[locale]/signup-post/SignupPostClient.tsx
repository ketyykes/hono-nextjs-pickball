"use client";

import dynamic from "next/dynamic";

// 表單會讀 localStorage 與今天的日期，以 ssr: false 載入避免 hydration 不一致；
// ssr: false 只允許在 Client Component 中使用，所以另立 wrapper。
const SignupPostForm = dynamic(
	() => import("@/components/signup-post/SignupPostForm").then((m) => m.SignupPostForm),
	{
		ssr: false,
		loading: () => <div className="h-96 animate-pulse rounded-lg bg-muted" />,
	},
);

export function SignupPostClient() {
	return <SignupPostForm />;
}
