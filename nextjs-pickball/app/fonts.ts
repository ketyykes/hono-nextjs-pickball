import { Noto_Sans_TC, Bebas_Neue, Outfit } from "next/font/google";

// next/font 必須在模組頂層呼叫，因此獨立成檔，
// 讓一般頁面的文件外殼與 global-not-found 共用同一組字型。

// 主文本字型：繁體中文（需啟用 latin subset 作為 fallback）
export const notoSansTc = Noto_Sans_TC({
  subsets: ["latin"],
  weight: ["300", "400", "500", "700", "900"],
  variable: "--font-noto-sans-tc",
  display: "swap",
});

// 標題用展示字型
export const bebasNeue = Bebas_Neue({
  subsets: ["latin"],
  weight: ["400"],
  variable: "--font-bebas-neue",
  display: "swap",
});

// UI 標籤字型
export const outfit = Outfit({
  subsets: ["latin"],
  weight: ["300", "400", "600", "700", "800", "900"],
  variable: "--font-outfit",
  display: "swap",
});
