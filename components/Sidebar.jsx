"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  Bell,
  Clipboard,
  Cuboid,
  House,
  Info,
  Mail,
  Settings,
  ShoppingBag,
  ShoppingBasket,
  Store,
  Users,
  Wallet,
  X,
} from "lucide-react";

const ICONS = {
  Bell,
  House,
  Settings,
  ShoppingBag,
  ShoppingBasket,
  Mail,
  Users,
  Info,
  Cuboid,
  Store,
  Wallet,
  Clipboard,
};

const sidebarItems = [
  { id: 1, key: "dashboard", href: "/", icon: "House" },
  { id: 2, key: "orders", href: "/orders", icon: "ShoppingBag" },
  { id: 3, key: "inventory", href: "/inventory", icon: "Store" },
  { id: 4, key: "settlements", href: "/settlements", icon: "Wallet" },
  { id: 5, key: "reports", href: "/reports", icon: "Clipboard" },
  { id: 6, key: "settings", href: "/settings", icon: "Settings" },
];

const bottomItem = { id: 7, key: "info", href: "/info", icon: "Info" };

const Sidebar = ({
  collapsed = false,
  isMobile = false,
  mobileOpen = false,
  onClose,
}) => {
  const pathname = usePathname();
  const t = useTranslations("Sidebar");
  const showLabels = !collapsed || isMobile;
  const bottomLabel = t(`items.${bottomItem.key}`);

  return (
    <>
      {isMobile && mobileOpen ? (
        <button
          type="button"
          aria-label={t("closeOverlay")}
          className="fixed inset-0 z-30 bg-black/50 md:hidden"
          onClick={onClose}
        />
      ) : null}

      <aside
        className={`fixed inset-y-0 left-0 z-40 shrink-0 transform transition-all duration-300 ease-in-out md:sticky md:top-0 md:h-screen md:translate-x-0 ${
          isMobile
            ? `w-64 ${mobileOpen ? "translate-x-0" : "-translate-x-full"}`
            : collapsed
              ? "w-20"
              : "w-64"
        }`}
      >
        <div className="flex h-full flex-col border-r border-gray-200 dark:border-[#2f2f2f] bg-white dark:bg-[#1e1e1e] p-4 backdrop-blur-md">
          <div className="flex items-center justify-between md:hidden">
            <span className="text-base font-semibold text-gray-900 dark:text-white">{t("menu")}</span>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-gray-300 dark:border-[#2f2f2f] p-2 text-gray-700 dark:text-gray-300 transition-colors hover:bg-gray-100 dark:hover:bg-[#2a2a2a]"
              aria-label={t("closeSidebar")}
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <nav className="mt-6 flex-grow space-y-2 md:mt-8">
            {sidebarItems.map((item) => {
              const Icon = ICONS[item.icon];
              const label = t(`items.${item.key}`);
              const isActive =
                item.href === "/"
                  ? pathname === item.href
                  : pathname === item.href || pathname.startsWith(`${item.href}/`);

              return (
                <Link
                  key={item.id}
                  href={item.href}
                  onClick={isMobile ? onClose : undefined}
                  className={`flex items-center rounded-lg px-3 py-2 text-sm transition-colors ${
                    isActive
                      ? "bg-gray-900 dark:bg-white text-white dark:text-black"
                      : "text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-[#2a2a2a]"
                  } ${showLabels ? "" : "justify-center"}`}
                  title={!showLabels ? label : undefined}
                  aria-label={label}
                >
                  <Icon className="h-5 w-5 shrink-0" />
                  <span
                    className={`overflow-hidden whitespace-nowrap transition-all duration-300 ${
                      showLabels
                        ? "ml-3 w-auto opacity-100"
                        : "ml-0 w-0 opacity-0"
                    }`}
                  >
                    {label}
                  </span>
                </Link>
              );
            })}
          </nav>

          <div className="border-t border-gray-200 dark:border-[#2f2f2f] pt-4">
            <Link
              href={bottomItem.href}
              onClick={isMobile ? onClose : undefined}
              className={`flex items-center rounded-lg px-3 py-2 text-sm transition-colors ${
                pathname === bottomItem.href
                  ? "bg-gray-900 dark:bg-white text-white dark:text-black"
                  : "text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-[#2a2a2a]"
              } ${showLabels ? "" : "justify-center"}`}
              title={!showLabels ? bottomLabel : undefined}
              aria-label={bottomLabel}
            >
              <Info className="h-5 w-5 shrink-0" />
              <span
                className={`overflow-hidden whitespace-nowrap transition-all duration-300 ${
                  showLabels
                    ? "ml-3 w-auto opacity-100"
                    : "ml-0 w-0 opacity-0"
                }`}
              >
                {bottomLabel}
              </span>
            </Link>
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
