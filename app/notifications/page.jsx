"use client";

import Link from "next/link";
import React from "react";
import { Bell, CheckCheck, ExternalLink, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useNotifications } from "@/components/providers/NotificationProvider";

const TYPE_STYLES = {
  success: "border-emerald-500/30 bg-emerald-500/10 text-emerald-200",
  error: "border-red-500/30 bg-red-500/10 text-red-200",
  warning: "border-amber-500/30 bg-amber-500/10 text-amber-200",
  info: "border-sky-500/30 bg-sky-500/10 text-sky-200",
};

const formatDateTime = (value) =>
  new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));

const NotificationsPage = () => {
  const t = useTranslations("Notifications");
  const {
    notifications,
    unreadCount,
    markAsRead,
    markAllAsRead,
    removeNotification,
    clearNotifications,
  } = useNotifications();

  return (
    <div className="space-y-6 px-2 py-3">
      <section className="rounded-2xl border border-gray-200 dark:border-[#262626] bg-white dark:bg-[#1b1b1b] p-5 shadow-lg">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.2em] text-gray-500">{t("eyebrow")}</p>
            <h1 className="mt-2 text-3xl font-semibold text-gray-900 dark:text-white">{t("title")}</h1>
            <p className="mt-2 max-w-2xl text-sm text-gray-400">
              {t("description")}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={markAllAsRead}
              className="inline-flex items-center gap-2 rounded-xl border border-gray-200 dark:border-[#2b2b2b] px-4 py-3 text-sm text-gray-300 transition hover:bg-[#202020] hover:text-gray-900 dark:text-white"
            >
              <CheckCheck className="h-4 w-4" />
              {t("markAllRead")}
            </button>
            <button
              type="button"
              onClick={clearNotifications}
              className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-semibold text-black transition hover:bg-gray-200"
            >
              <Trash2 className="h-4 w-4" />
              {t("clearAll")}
            </button>
          </div>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-gray-200 dark:border-[#262626] bg-gray-50 dark:bg-[#151515] p-4">
            <p className="text-sm text-gray-400">{t("total")}</p>
            <p className="mt-3 text-3xl font-semibold text-gray-900 dark:text-white">{notifications.length}</p>
          </div>
          <div className="rounded-2xl border border-gray-200 dark:border-[#262626] bg-gray-50 dark:bg-[#151515] p-4">
            <p className="text-sm text-gray-400">{t("unread")}</p>
            <p className="mt-3 text-3xl font-semibold text-gray-900 dark:text-white">{unreadCount}</p>
          </div>
          <div className="rounded-2xl border border-gray-200 dark:border-[#262626] bg-gray-50 dark:bg-[#151515] p-4">
            <p className="text-sm text-gray-400">{t("latestSource")}</p>
            <p className="mt-3 text-lg font-semibold text-gray-900 dark:text-white">
              {notifications[0]?.source || t("noActivity")}
            </p>
          </div>
        </div>
      </section>

      {notifications.length === 0 ? (
        <section className="rounded-2xl border border-gray-200 dark:border-[#262626] bg-white dark:bg-[#1b1b1b] px-4 py-14 text-center shadow-lg">
          <Bell className="mx-auto h-10 w-10 text-gray-500" />
          <h2 className="mt-4 text-xl font-semibold text-gray-900 dark:text-white">{t("emptyTitle")}</h2>
          <p className="mt-2 text-sm text-gray-400">
            {t("emptyDescription")}
          </p>
        </section>
      ) : (
        <section className="space-y-4">
          {notifications.map((notification) => (
            <article
              key={notification.id}
              className={`rounded-2xl border bg-white dark:bg-[#1b1b1b] p-5 shadow-lg transition ${
                notification.read ? "border-gray-200 dark:border-[#262626]" : "border-white/20"
              }`}
            >
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-3">
                    <span
                      className={`rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] ${
                        TYPE_STYLES[notification.type] || TYPE_STYLES.info
                      }`}
                    >
                      {notification.type}
                    </span>
                    <span className="text-xs uppercase tracking-[0.2em] text-gray-500">
                      {notification.source}
                    </span>
                    {!notification.read ? (
                      <span className="rounded-full bg-white px-2 py-1 text-[11px] font-semibold uppercase tracking-[0.15em] text-black">
                        {t("new")}
                      </span>
                    ) : null}
                  </div>
                  <h2 className="mt-4 text-xl font-semibold text-gray-900 dark:text-white">{notification.title}</h2>
                  <p className="mt-2 text-sm text-gray-400">{notification.message}</p>
                  <p className="mt-3 text-xs uppercase tracking-[0.18em] text-gray-500">
                    {formatDateTime(notification.createdAt)}
                  </p>
                </div>

                <div className="flex flex-wrap gap-3">
                  {!notification.read ? (
                    <button
                      type="button"
                      onClick={() => markAsRead(notification.id)}
                      className="rounded-xl border border-gray-200 dark:border-[#2b2b2b] px-4 py-2 text-sm text-gray-300 transition hover:bg-[#202020] hover:text-gray-900 dark:text-white"
                    >
                      {t("markRead")}
                    </button>
                  ) : null}
                  {notification.link ? (
                    <Link
                      href={notification.link}
                      onClick={() => markAsRead(notification.id)}
                      className="inline-flex items-center gap-2 rounded-xl border border-gray-200 dark:border-[#2b2b2b] px-4 py-2 text-sm text-gray-300 transition hover:bg-[#202020] hover:text-gray-900 dark:text-white"
                    >
                      {t("open")}
                      <ExternalLink className="h-4 w-4" />
                    </Link>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => removeNotification(notification.id)}
                    className="rounded-xl bg-white px-4 py-2 text-sm font-semibold text-black transition hover:bg-gray-200"
                  >
                    {t("remove")}
                  </button>
                </div>
              </div>
            </article>
          ))}
        </section>
      )}
    </div>
  );
};

export default NotificationsPage;
