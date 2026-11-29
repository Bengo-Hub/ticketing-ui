"use client";

import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import { TenantAppSidebar } from "@bengo-hub/shared-ui-lib/tenant";
import type { AppSidebarGroup, AppSidebarItem } from "@bengo-hub/shared-ui-lib/navigation";
import { orgRoute } from "@/lib/utils";
import { useAuthStore } from "@/store/auth";
import { SERVICE_KEY } from "@/providers/branding-provider";
import { useServicePermissions } from "@/hooks/useServicePermissions";
import { visibleNav, type NavItem } from "@/lib/nav";
import type { MessageKey } from "@/lib/i18n";
import type { ServiceRole } from "@/lib/rbac/permissions";
import { useT } from "@/hooks/useT";

interface SidebarProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

/**
 * The admin section is long, so the sidebar splits it into smaller headed groups. The admin
 * overview page still reads the whole "admin" section from lib/nav.
 */
const ADMIN_GROUPS: { key: string; title: MessageKey; ids: string[] }[] = [
  { key: "admin", title: "nav.sectionAdmin", ids: ["admin", "admin-teams", "admin-agents", "admin-users", "admin-roles"] },
  { key: "knowledge", title: "nav.sectionKnowledge", ids: ["admin-kb", "admin-macros", "admin-categories"] },
  { key: "sla", title: "nav.sectionSla", ids: ["admin-analytics", "admin-sla", "admin-sla-calendars", "admin-sla-report"] },
  { key: "config", title: "nav.sectionConfig", ids: ["admin-routing", "admin-settings"] },
];

export function Sidebar({ open = false, onOpenChange }: SidebarProps) {
  const pathname = usePathname() ?? "";
  const params = useParams();
  const orgSlug = (params.orgSlug as string) || "";
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const { role: serviceRole, can } = useServicePermissions(orgSlug);
  const sections = visibleNav(can);
  const { resolvedTheme, setTheme } = useTheme();
  const { t } = useT();

  const toItem = (item: NavItem): AppSidebarItem => ({
    key: item.id,
    href: orgRoute(orgSlug, item.href),
    label: t(item.label),
    icon: item.icon,
  });

  const groups: AppSidebarGroup[] = [];
  for (const s of sections) {
    if (s.id !== "admin") {
      groups.push({ key: s.id, label: t(s.title), items: s.items.map(toItem) });
      continue;
    }
    const placed = new Set<string>();
    for (const g of ADMIN_GROUPS) {
      const items = s.items.filter((i) => g.ids.includes(i.id));
      items.forEach((i) => placed.add(i.id));
      groups.push({ key: g.key, label: t(g.title), items: items.map(toItem) });
    }
    // Anything added to the admin section later still shows, under Admin.
    const rest = s.items.filter((i) => !placed.has(i.id));
    if (rest.length > 0) groups[groups.findIndex((g) => g.key === "admin")].items.push(...rest.map(toItem));
  }

  // The longest matching href wins, so "/admin" is not also lit on "/admin/teams" and
  // "/tickets" is not lit on "/tickets/new".
  const activeHref = groups
    .flatMap((g) => g.items.map((i) => i.href))
    .filter((href) => pathname === href || pathname.startsWith(`${href}/`))
    .sort((a, b) => b.length - a.length)[0];

  const roleKey: ServiceRole = serviceRole ?? "agent";
  const userName = user?.fullName || user?.firstName || user?.email?.split("@")[0] || null;

  return (
    <TenantAppSidebar
      id="app-sidebar"
      appName={t("common.appName")}
      serviceKey={SERVICE_KEY}
      brand={{ href: `/${orgSlug}`, badge: user ? t(`role.${roleKey}`) : undefined }}
      groups={groups}
      pathname={pathname}
      isActive={(item) => item.href === activeHref}
      LinkComponent={Link}
      user={user ? { name: userName, email: user.email } : null}
      onSignOut={() => void logout()}
      theme={{
        isDark: resolvedTheme === "dark",
        onToggle: () => setTheme(resolvedTheme === "dark" ? "light" : "dark"),
      }}
      mobileOpen={open}
      onMobileOpenChange={onOpenChange}
      labels={{
        navigation: t("shell.mainNavigation"),
        signedInAs: t("shell.signedInAs"),
        signOut: t("common.signOut"),
        soon: t("shell.soon"),
        collapse: t("shell.collapseSidebar"),
        expand: t("shell.expandSidebar"),
        closeMenu: t("shell.closeMenu"),
        darkMode: t("shell.darkMode"),
      }}
    />
  );
}
