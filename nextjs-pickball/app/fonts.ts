import { preload } from "react-dom";
import "@fontsource-variable/noto-sans-tc/wght.css";
import "@fontsource-variable/outfit/wght.css";
import "@fontsource/bebas-neue/400.css";
// 範圍重疊時瀏覽器取後宣告的那一條，所以要排在套件的中文分片之後
import "./site-fonts/site-fonts.css";
import "./fonts.css";

// 字型檔由 npm 套件與 site-fonts/ 提供，建置與開發時不連線到字型服務；
// 一般頁面的文件外殼與 global-not-found 共用這個模組，兩邊的字型才會一致。
// CSS 變數與後備字型寫在 fonts.css。
// 站上用得到的中文字另外做成檔案（site-fonts/），一頁不必再下載十幾個分片；
// 球友名字等清單以外的字，仍由套件的分片補上。

// 首屏一定會用到的拉丁字集檔案。這裡寫的檔案要與套件 CSS 宣告的是同一個，
// 打包後網址才會相同，否則瀏覽器會下載兩次。
// new URL 的參數必須是字面量，打包工具才能換成帶雜湊的網址。
const LATIN_FONT_HREFS = [
  new URL("@fontsource-variable/noto-sans-tc/files/noto-sans-tc-latin-wght-normal.woff2", import.meta.url).href,
  new URL("@fontsource-variable/outfit/files/outfit-latin-wght-normal.woff2", import.meta.url).href,
  new URL("@fontsource/bebas-neue/files/bebas-neue-latin-400-normal.woff2", import.meta.url).href,
];

/** 在 server component 渲染時呼叫，讓瀏覽器不必等 CSS 解析完才開始下載拉丁字集。 */
export function preloadFonts(): void {
  for (const href of LATIN_FONT_HREFS) {
    preload(href, { as: "font", type: "font/woff2", crossOrigin: "anonymous" });
  }
}
