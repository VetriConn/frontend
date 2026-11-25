import { createNavigation } from "next-intl/navigation";
import { routing } from "./routing";

/**
 * Locale-aware replacements for next/link and next/navigation.
 *
 * Use these anywhere inside app/[locale]. `<Link href="/jobs">` then resolves
 * to "/en/jobs" or "/fr/jobs" according to the active locale, so no component
 * has to know which language it is rendering in.
 *
 * Routes outside the locale segment (the dashboard, the admin console) keep
 * using next/link directly: they have no locale prefix to add, and routing
 * them through here would prepend one that does not exist.
 */
export const { Link, redirect, usePathname, useRouter, getPathname } =
  createNavigation(routing);
