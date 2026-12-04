import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";

export default createMiddleware(routing);

export const config = {
  // 排除 API（OAuth callback 需原樣轉發給後端）、Next 內部路徑與靜態檔
  matcher: "/((?!api|_next|_vercel|.*\\..*).*)",
};
