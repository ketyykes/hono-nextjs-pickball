import { createNavigation } from "next-intl/navigation";
import { routing } from "./routing";

// 站內導覽一律從這裡取用，才會自動保留目前語系前綴。
export const { Link, redirect, permanentRedirect, usePathname, useRouter, getPathname } =
	createNavigation(routing);
