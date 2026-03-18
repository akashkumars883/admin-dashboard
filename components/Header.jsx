"use client";

import Link from "next/link";
import { Bell, LogOut, Menu } from "lucide-react";
import React from "react";
import { useTranslations } from "next-intl";

const Header = ({
  onToggleSidebar,
  onSignOut,
  pathname = "/",
  sidebarCollapsed = false,
  isMobile = false,
  mobileSidebarOpen = false,
  userEmail = "",
  unreadCount = 0,
}) => {
  const t = useTranslations("Header");
  const titleKey = pathname.startsWith("/orders/")
    ? "titles./orders"
    : pathname.startsWith("/inventory/")
      ? "titles./inventory"
      : pathname.startsWith("/notifications/")
        ? "titles./notifications"
        : pathname.startsWith("/settings/")
          ? "titles./settings"
          : pathname.startsWith("/info/")
            ? "titles./info"
            : pathname.startsWith("/reports/")
              ? "titles./reports"
              : pathname.startsWith("/settlements/")
                ? "titles./settlements"
                : "titles./";
  const title = t(titleKey);

  return (
    <header className="mb-2 border-b border-gray-200 dark:border-[#1f1f1f] bg-white dark:bg-[#1e1e1e] shadow-lg">
      <div className="mx-auto flex max-w-8xl items-center justify-between gap-3 px-3 py-3 sm:px-6 sm:py-4">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onToggleSidebar}
            className="rounded-lg border border-gray-300 dark:border-[#2f2f2f] p-2 text-gray-700 dark:text-gray-300 transition-colors hover:bg-gray-100 dark:hover:bg-[#2a2a2a]"
            aria-label={
              isMobile
                ? mobileSidebarOpen
                  ? t("sidebarClose")
                  : t("sidebarOpen")
                : sidebarCollapsed
                  ? t("sidebarExpand")
                  : t("sidebarCollapse")
            }
          >
            <Menu className="h-5 w-5" />
          </button>

          <h1 className="truncate text-base font-semibold text-gray-900 dark:text-gray-100 sm:text-xl lg:text-2xl">
            {title}
          </h1>
        </div>

        <div className="flex items-center gap-3 sm:gap-6">
          <Link
            href="/notifications"
            className="relative shrink-0 rounded-lg border border-gray-300 dark:border-[#2f2f2f] p-2 text-gray-700 dark:text-gray-300 transition-colors hover:bg-gray-100 dark:hover:bg-[#2a2a2a]"
            aria-label={t("notifications")}
          >
            <Bell className="h-5 w-5 sm:h-6 sm:w-6" />
            {unreadCount > 0 ? (
              <span className="absolute -right-1 -top-1 inline-flex min-h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[11px] font-semibold text-white">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            ) : null}
          </Link>

          <span className="hidden text-sm font-medium text-gray-700 dark:text-gray-300 sm:block">
            {userEmail || t("signedIn")}
          </span>

          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-300 dark:border-[#2f2f2f] px-3 py-2 text-sm text-gray-700 dark:text-gray-300 transition-colors hover:bg-gray-100 dark:hover:bg-[#2a2a2a]"
          >
            <LogOut className="h-4 w-4" />
            <span className="hidden sm:inline">{t("logout")}</span>
          </button>
        </div>
      </div>
    </header>
  );
};

export default Header;
