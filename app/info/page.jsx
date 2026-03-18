"use client";

import React from "react";
import { useTranslations } from "next-intl";
import {
  BookOpenText,
  Boxes,
  CircleHelp,
  ClipboardList,
  LifeBuoy,
  PackageSearch,
  Settings2,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

const SECTION_CLASS = "rounded-2xl border border-gray-200 dark:border-[#262626] bg-white dark:bg-[#1b1b1b] p-5 shadow-lg";

const featureGroups = [
  {
    title: "Orders CRM",
    description: "Create, update, filter, export, and review monthly order activity from Supabase.",
    icon: ClipboardList,
  },
  {
    title: "Inventory Control",
    description: "Track available stock, sold stock, low stock alerts, and product-level updates.",
    icon: Boxes,
  },
  {
    title: "Dashboard Analytics",
    description: "Monitor monthly revenue, order volume, settlement summaries, and inventory alerts.",
    icon: Sparkles,
  },
  {
    title: "Settings & Security",
    description: "Manage profile details, fee rules, import defaults, and CRM protection settings.",
    icon: ShieldCheck,
  },
];

const usageSteps = [
  {
    title: "1. Review the dashboard",
    description: "Start on the overview page to see monthly revenue, recent orders, and low stock alerts.",
  },
  {
    title: "2. Manage orders",
    description: "Use the Orders page to add new orders, update statuses, export lists, and inspect details.",
  },
  {
    title: "3. Keep inventory accurate",
    description: "Update product stock from the Inventory page so available stock and alerts stay correct.",
  },
  {
    title: "4. Adjust CRM settings",
    description: "Open Settings to manage currency, marketplace fees, shipping fees, imports, and security rules.",
  },
  {
    title: "5. Watch notifications",
    description: "Use the notification bell in the header to follow CRM activity and low stock warnings.",
  },
];

const versionItems = [
  { label: "App Version", value: "v1.0.0" },
];

const supportItems = [
  { label: "Primary Contact", value: "Geetanjali Softwares" },
  { label: "Support Email", value: "geetanjalisoftwares@gmail.com" },
  { label: "Response Window", value: "Within 24 business hours" },
  { label: "Recommended Help Path", value: "Check Info page, then Settings, then Supabase/API logs" },
];

const InfoPage = () => {
  const t = useTranslations("Info");

  return (
    <div className="space-y-6 px-2 py-3">
      <section className={SECTION_CLASS}>
        <div className="flex items-start gap-4">
          <div className="rounded-2xl border border-gray-200 dark:border-[#2b2b2b] bg-gray-50 dark:bg-[#151515] p-3">
            <CircleHelp className="h-6 w-6 text-gray-900 dark:text-white" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm uppercase tracking-[0.2em] text-gray-500">{t("eyebrow")}</p>
            <h1 className="mt-2 text-3xl font-semibold text-gray-900 dark:text-white">{t("title")}</h1>
            <p className="mt-3 max-w-3xl text-sm text-gray-400">
              {t("description")}
            </p>
          </div>
        </div>
      </section>

      <section className={SECTION_CLASS}>
        <div className="flex items-start gap-4">
          <div className="rounded-2xl border border-gray-200 dark:border-[#2b2b2b] bg-gray-50 dark:bg-[#151515] p-3">
            <BookOpenText className="h-5 w-5 text-gray-900 dark:text-white" />
          </div>
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-gray-500">{t("overviewEyebrow")}</p>
            <h2 className="mt-2 text-2xl font-semibold text-gray-900 dark:text-white">{t("overviewTitle")}</h2>
            <p className="mt-3 max-w-4xl text-sm text-gray-400">
              {t("overviewDescription")}
            </p>
          </div>
        </div>
      </section>

      <section className={SECTION_CLASS}>
        <div className="flex items-start gap-4">
          <div className="rounded-2xl border border-gray-200 dark:border-[#2b2b2b] bg-gray-50 dark:bg-[#151515] p-3">
            <PackageSearch className="h-5 w-5 text-gray-900 dark:text-white" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs uppercase tracking-[0.2em] text-gray-500">{t("featuresEyebrow")}</p>
            <h2 className="mt-2 text-2xl font-semibold text-gray-900 dark:text-white">{t("featuresTitle")}</h2>
          </div>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {featureGroups.map((feature) => {
            const Icon = feature.icon;

            return (
              <article
                key={feature.title}
                className="rounded-2xl border border-gray-200 dark:border-[#2b2b2b] bg-gray-50 dark:bg-[#151515] p-4"
              >
                <div className="flex items-center gap-3">
                  <div className="rounded-xl border border-gray-200 dark:border-[#2b2b2b] bg-gray-50 dark:bg-[#111111] p-2">
                    <Icon className="h-5 w-5 text-gray-900 dark:text-white" />
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white">{feature.title}</h3>
                </div>
                <p className="mt-3 text-sm text-gray-400">{feature.description}</p>
              </article>
            );
          })}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <section className={SECTION_CLASS}>
          <div className="flex items-start gap-4">
            <div className="rounded-2xl border border-gray-200 dark:border-[#2b2b2b] bg-gray-50 dark:bg-[#151515] p-3">
              <Settings2 className="h-5 w-5 text-gray-900 dark:text-white" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs uppercase tracking-[0.2em] text-gray-500">{t("guideEyebrow")}</p>
              <h2 className="mt-2 text-2xl font-semibold text-gray-900 dark:text-white">{t("guideTitle")}</h2>
            </div>
          </div>

          <div className="mt-6 space-y-3">
            {usageSteps.map((step) => (
              <div
                key={step.title}
                className="rounded-2xl border border-gray-200 dark:border-[#2b2b2b] bg-gray-50 dark:bg-[#151515] p-4"
              >
                <h3 className="text-base font-semibold text-gray-900 dark:text-white">{step.title}</h3>
                <p className="mt-2 text-sm text-gray-400">{step.description}</p>
              </div>
            ))}
          </div>
        </section>

        <div className="space-y-6">
          <section className={SECTION_CLASS}>
            <div className="flex items-start gap-4">
              <div className="rounded-2xl border border-gray-200 dark:border-[#2b2b2b] bg-gray-50 dark:bg-[#151515] p-3">
                <Sparkles className="h-5 w-5 text-gray-900 dark:text-white" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs uppercase tracking-[0.2em] text-gray-500">{t("versionEyebrow")}</p>
                <h2 className="mt-2 text-2xl font-semibold text-gray-900 dark:text-white">{t("versionTitle")}</h2>
              </div>
            </div>

            <div className="mt-6 space-y-3">
              {versionItems.map((item) => (
                <div
                  key={item.label}
                  className="flex items-center justify-between gap-4 rounded-2xl border border-gray-200 dark:border-[#2b2b2b] bg-gray-50 dark:bg-[#151515] px-4 py-3"
                >
                  <span className="text-sm text-gray-400">{item.label}</span>
                  <span className="text-sm font-semibold text-gray-900 dark:text-white">{item.value}</span>
                </div>
              ))}
            </div>
          </section>

          <section className={SECTION_CLASS}>
            <div className="flex items-start gap-4">
              <div className="rounded-2xl border border-gray-200 dark:border-[#2b2b2b] bg-gray-50 dark:bg-[#151515] p-3">
                <LifeBuoy className="h-5 w-5 text-gray-900 dark:text-white" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs uppercase tracking-[0.2em] text-gray-500">{t("supportEyebrow")}</p>
                <h2 className="mt-2 text-2xl font-semibold text-gray-900 dark:text-white">{t("supportTitle")}</h2>
              </div>
            </div>

            <div className="mt-6 space-y-3">
              {supportItems.map((item) => (
                <div
                  key={item.label}
                  className="rounded-2xl border border-gray-200 dark:border-[#2b2b2b] bg-gray-50 dark:bg-[#151515] px-4 py-3"
                >
                  <p className="text-sm text-gray-400">{item.label}</p>
                  <p className="mt-1 text-sm font-semibold text-gray-900 dark:text-white">{item.value}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};

export default InfoPage;
