import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // OpenNext build 產物與 wrangler 本地狀態
    ".open-next/**",
    ".wrangler/**",
    "cloudflare-env.d.ts",
    // 專案自訂排除
    "docs/**",
    "playwright-report/**",
    "test-results/**",
    "coverage/**",
  ]),
  // 站內導覽一律經 @/i18n/navigation，才會依目前語系補上網址前綴。
  // 測試檔與 tests/** 需要匯入 Next 原生 API（全域替身要轉接回它們）。
  {
    files: ["**/*.{ts,tsx,js,jsx,mjs}"],
    ignores: ["**/*.test.ts", "**/*.test.tsx", "tests/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "next/link",
              message: "請改用 @/i18n/navigation 的 Link：它會依目前語系補上網址前綴。",
            },
            {
              name: "next/navigation",
              importNames: ["useRouter", "usePathname", "redirect", "permanentRedirect"],
              message: "請改用 @/i18n/navigation 的同名 API：它會依目前語系處理網址前綴。",
            },
          ],
        },
      ],
    },
  },
]);

export default eslintConfig;
