"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  BadgeIndianRupee,
  FileSpreadsheet,
  LockKeyhole,
  Percent,
  RefreshCcw,
  Save,
  Settings2,
  ShieldCheck,
  Truck,
  UserRound,
  Mail,
  CheckCircle2,
  AlertCircle
} from "lucide-react";
import { useTranslations } from "next-intl";
import { useNotifications } from "@/components/providers/NotificationProvider";
import { useTheme } from "next-themes";

const STORAGE_KEY = "crm-settings";
const LOCALE_COOKIE_NAME = "crm-locale";

const DEFAULT_SETTINGS = {
  profile: {
    ownerName: "Akash Enterprises",
    email: "owner@akashenterprises.com",
    phone: "+91 98765 43210",
    companyName: "Akash Enterprises",
    timezone: "Asia/Kolkata",
  },
  currency: {
    code: "INR",
    symbol: "Rs",
    taxRate: 18,
    settlementDelayDays: 7,
    roundingRule: "Round to nearest rupee",
  },
  marketplaceFees: {
    amazon: 14,
    flipkart: 16,
    meesho: 12,
    website: 3,
  },
  importSettings: {
    autoSyncOrders: true,
    importInventoryDaily: true,
    duplicateHandling: "Skip duplicates",
    csvDelimiter: "Comma",
    createLowStockAlerts: true,
  },
  security: {
    twoFactorRequired: false,
    loginAlerts: true,
    sessionTimeoutMinutes: 60,
    allowCsvExports: true,
    auditTrailEnabled: true,
  },
  shippingFees: {},
};

const SHIPPING_DEFAULTS = {
  lightweight: 45,
  standard: 75,
  heavy: 120,
};

const CARD_CLASS = "rounded-2xl border border-gray-200 dark:border-[#262626] bg-white dark:bg-[#1b1b1b] p-5 shadow-lg";
const INPUT_CLASS =
  "w-full rounded-xl border border-gray-200 dark:border-[#2b2b2b] bg-gray-50 dark:bg-[#111111] px-4 py-3 text-gray-900 dark:text-white outline-none transition focus:border-white/50";

const getProductShippingFee = (product) => {
  const estimatedValue = Number(product?.sellingPrice || 0);

  if (estimatedValue >= 2500) {
    return SHIPPING_DEFAULTS.heavy;
  }

  if (estimatedValue >= 900) {
    return SHIPPING_DEFAULTS.standard;
  }

  return SHIPPING_DEFAULTS.lightweight;
};

const SettingsSection = ({ icon: Icon, eyebrow, title, description, children }) => (
  <section className={CARD_CLASS}>
    <div className="flex items-start gap-4">
      <div className="rounded-2xl border border-gray-200 dark:border-[#2b2b2b] bg-gray-50 dark:bg-[#151515] p-3">
        <Icon className="h-5 w-5 text-gray-900 dark:text-white" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-xs uppercase tracking-[0.2em] text-gray-500">{eyebrow}</p>
        <h2 className="mt-2 text-2xl font-semibold text-gray-900 dark:text-white">{title}</h2>
        <p className="mt-2 max-w-3xl text-sm text-gray-400">{description}</p>
      </div>
    </div>
    <div className="mt-6">{children}</div>
  </section>
);

const ToggleField = ({ label, description, checked, onChange }) => (
  <label className="flex items-start justify-between gap-4 rounded-2xl border border-gray-200 dark:border-[#2b2b2b] bg-gray-50 dark:bg-[#151515] p-4">
    <div>
      <p className="text-sm font-medium text-gray-900 dark:text-white">{label}</p>
      <p className="mt-1 text-sm text-gray-400">{description}</p>
    </div>
    <span
      className={`relative inline-flex h-7 w-12 shrink-0 rounded-full transition ${
        checked ? "bg-white" : "bg-[#2b2b2b]"
      }`}
    >
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="peer sr-only"
      />
      <span
        className={`absolute top-1 h-5 w-5 rounded-full bg-black transition ${
          checked ? "left-6" : "left-1"
        }`}
      />
    </span>
  </label>
);

const SettingsPage = () => {
  const router = useRouter();
  const t = useTranslations("Settings");
  const { addNotification } = useNotifications();
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [inventoryProducts, setInventoryProducts] = useState([]);
  const [loadingInventory, setLoadingInventory] = useState(true);
  const [error, setError] = useState("");
  const [selectedLocale, setSelectedLocale] = useState("en");
  const [gmailIntegration, setGmailIntegration] = useState(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const { theme, setTheme } = useTheme();

  useEffect(() => {
    const loadGlobalSettings = async () => {
      try {
        const response = await fetch("/api/settings");
        const payload = await response.json();
        if (response.ok && payload.config) {
          setSettings((prev) => ({
            ...prev,
            ...payload.config,
            profile: { ...prev.profile, ...(payload.config.profile ?? {}) },
            currency: { ...prev.currency, ...(payload.config.currency ?? {}) },
            marketplaceFees: { ...prev.marketplaceFees, ...(payload.config.marketplaceFees ?? {}) },
            importSettings: { ...prev.importSettings, ...(payload.config.importSettings ?? {}) },
            security: { ...prev.security, ...(payload.config.security ?? {}) },
            shippingFees: { ...prev.shippingFees, ...(payload.config.shippingFees ?? {}) },
          }));
        } else {
          // Fallback to local storage if API is fresh or fails
          const stored = window.localStorage.getItem(STORAGE_KEY);
          if (stored) {
            const parsed = JSON.parse(stored);
            setSettings((prev) => ({
              ...prev,
              ...parsed,
            }));
          }
        }
      } catch (err) {
        console.error("Failed to sync global settings:", err);
      }
    };

    loadGlobalSettings();
  }, []);

  useEffect(() => {
    const localeMatch = document.cookie
      .split("; ")
      .find((entry) => entry.startsWith(`${LOCALE_COOKIE_NAME}=`));

    if (localeMatch) {
      setSelectedLocale(localeMatch.split("=")[1]);
    }
  }, []);

  useEffect(() => {
    const loadInventory = async () => {
      try {
        setLoadingInventory(true);
        setError("");
        const response = await fetch("/api/inventory", { cache: "no-store" });
        const payload = await response.json();

        if (!response.ok) {
          throw new Error(payload.error || t("inventoryError"));
        }

        const products = payload.inventory ?? [];
        setInventoryProducts(products);
        setSettings((prev) => {
          const nextShippingFees = { ...prev.shippingFees };

          products.forEach((product) => {
            if (nextShippingFees[product.id] == null) {
              nextShippingFees[product.id] = getProductShippingFee(product);
            }
          });

          return {
            ...prev,
            shippingFees: nextShippingFees,
          };
        });
      } catch (fetchError) {
        setError(fetchError.message || t("inventoryError"));
        addNotification({
          title: t("inventorySyncFailedTitle"),
          message: fetchError.message || t("inventorySyncFailedMessage"),
          type: "error",
          source: "settings",
          link: "/settings",
        });
      } finally {
        setLoadingInventory(false);
      }
    };

    loadInventory();
    checkGmailIntegration();
  }, [addNotification, t]);

  useEffect(() => {
    // Check for success/error query params from OAuth redirect
    const params = new URLSearchParams(window.location.search);
    const gmailSuccess = params.get("gmail_success");
    const gmailError = params.get("gmail_error");
    
    if (gmailSuccess) {
      addNotification({
        title: "Gmail Connected",
        message: "Successfully connected to Gmail.",
        type: "success",
        source: "settings",
      });
      // Clean up URL
      window.history.replaceState({}, '', '/settings');
      checkGmailIntegration(); // Refresh status
    } else if (gmailError) {
      addNotification({
        title: "Gmail Connect Failed",
        message: gmailError,
        type: "error",
        source: "settings",
      });
      window.history.replaceState({}, '', '/settings');
    }
  }, [addNotification]);

  const checkGmailIntegration = async () => {
    try {
      const res = await fetch("/api/integrations/gmail/status");
      if (res.ok) {
        const data = await res.json();
        if (data.connected) {
          setGmailIntegration(data);
        } else {
          setGmailIntegration(null);
        }
      }
    } catch (e) {
      console.log("Failed to check integration:", e);
    }
  };

  const handleSyncGmail = async () => {
    try {
      setIsSyncing(true);
      const response = await fetch("/api/integrations/gmail/sync", { method: "POST" });
      const result = await response.json();
      
      if (!response.ok) {
         throw new Error(result.error || "Failed to sync");
      }

      addNotification({
        title: "Sync Complete",
        message: `Processed ${result.processed} new orders. Skipped ${result.skipped} existing.`,
        type: "success",
        source: "settings",
      });
      
      // Mark as connected if sync triggered successfully
      setGmailIntegration({ connected: true });
      
    } catch (err) {
      addNotification({
        title: "Sync Failed",
        message: err.message,
        type: "error",
        source: "settings",
      });
      if (err.message.includes("not connected")) {
         setGmailIntegration(null);
      }
    } finally {
      setIsSyncing(false);
    }
  };

  const shippingSummary = useMemo(() => {
    if (inventoryProducts.length === 0) {
      return {
        totalProducts: 0,
        averageFee: 0,
      };
    }

    const totalFee = inventoryProducts.reduce(
      (sum, product) => sum + Number(settings.shippingFees[product.id] ?? 0),
      0
    );

    return {
      totalProducts: inventoryProducts.length,
      averageFee: Math.round(totalFee / inventoryProducts.length),
    };
  }, [inventoryProducts, settings.shippingFees]);

  const updateSection = (section, field, value) => {
    setSettings((prev) => ({
      ...prev,
      [section]: {
        ...prev[section],
        [field]: value,
      },
    }));
  };

  const handleShippingFeeChange = (productId, value) => {
    setSettings((prev) => ({
      ...prev,
      shippingFees: {
        ...prev.shippingFees,
        [productId]: Number(value) || 0,
      },
    }));
  };

  const handleSave = () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    addNotification({
      title: t("savedTitle"),
      message: t("savedMessage"),
      type: "success",
      source: "settings",
      link: "/settings",
    });
  };

  const handleReset = () => {
    const shippingFees = inventoryProducts.reduce((accumulator, product) => {
      accumulator[product.id] = getProductShippingFee(product);
      return accumulator;
    }, {});

    const nextSettings = {
      ...DEFAULT_SETTINGS,
      shippingFees,
    };

    setSettings(nextSettings);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextSettings));
    
    // Sync reset to DB
    fetch("/api/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(nextSettings),
    }).catch(console.error);

    addNotification({
      title: t("resetTitle"),
      message: t("resetMessage"),
      type: "warning",
      source: "settings",
      link: "/settings",
    });
  };

  const handleLanguageChange = (nextLocale) => {
    setSelectedLocale(nextLocale);
    document.cookie = `${LOCALE_COOKIE_NAME}=${nextLocale}; path=/; max-age=31536000; samesite=lax`;
    router.refresh();
  };

  return (
    <div className="space-y-6 px-2 py-3">
      <section className={CARD_CLASS}>
        <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.2em] text-gray-500">{t("eyebrow")}</p>
            <h1 className="mt-2 text-3xl font-semibold text-gray-900 dark:text-white">{t("title")}</h1>
            <p className="mt-2 max-w-3xl text-sm text-gray-400">
              {t("description")}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-2 rounded-xl border border-gray-200 dark:border-[#2b2b2b] px-4 py-3 text-sm text-gray-300 transition hover:bg-[#202020] hover:text-gray-900 dark:text-white"
            >
              <RefreshCcw className="h-4 w-4" />
              {t("reset")}
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-semibold text-black transition hover:bg-gray-200"
            >
              <Save className="h-4 w-4" />
              {t("save")}
            </button>
          </div>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl border border-gray-200 dark:border-[#2b2b2b] bg-gray-50 dark:bg-[#151515] p-4">
            <p className="text-sm text-gray-400">Marketplace Fee Avg</p>
            <p className="mt-3 text-3xl font-semibold text-gray-900 dark:text-white">
              {Math.round(
                Object.values(settings.marketplaceFees).reduce((sum, value) => sum + Number(value || 0), 0) /
                  Object.values(settings.marketplaceFees).length
              )}
              %
            </p>
          </div>
          <div className="rounded-2xl border border-gray-200 dark:border-[#2b2b2b] bg-gray-50 dark:bg-[#151515] p-4">
            <p className="text-sm text-gray-400">Products with Shipping Rules</p>
            <p className="mt-3 text-3xl font-semibold text-gray-900 dark:text-white">{shippingSummary.totalProducts}</p>
          </div>
          <div className="rounded-2xl border border-gray-200 dark:border-[#2b2b2b] bg-gray-50 dark:bg-[#151515] p-4">
            <p className="text-sm text-gray-400">Average Shipping Fee</p>
            <p className="mt-3 text-3xl font-semibold text-gray-900 dark:text-white">
              {settings.currency.symbol} {shippingSummary.averageFee}
            </p>
          </div>
          <div className="rounded-2xl border border-gray-200 dark:border-[#2b2b2b] bg-gray-50 dark:bg-[#151515] p-4">
            <p className="text-sm text-gray-400">Session Timeout</p>
            <p className="mt-3 text-3xl font-semibold text-gray-900 dark:text-white">
              {settings.security.sessionTimeoutMinutes} min
            </p>
          </div>
        </div>
      </section>

      {error ? (
        <section className="rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
          {error}
        </section>
      ) : null}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <SettingsSection
          icon={Settings2}
          eyebrow={t("language.eyebrow")}
          title={t("language.title")}
          description={t("language.description")}
        >
          <div className="grid gap-4 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
            <label className="block">
              <span className="mb-2 block text-sm text-gray-300">{t("language.label")}</span>
              <select
                value={selectedLocale}
                onChange={(event) => handleLanguageChange(event.target.value)}
                className={INPUT_CLASS}
              >
                <option value="en">{t("language.english")}</option>
                <option value="hi">{t("language.hindi")}</option>
              </select>
            </label>
            <div className="rounded-2xl border border-gray-200 dark:border-[#2b2b2b] bg-gray-50 dark:bg-[#151515] px-4 py-4 text-sm text-gray-400">
              {t("language.helper")}
            </div>
          </div>
        </SettingsSection>

        <SettingsSection
          icon={Mail}
          eyebrow="Integrations"
          title="Gmail Sync"
          description="Connect your Gmail account to automatically pull in Flipkart confirmation emails as orders."
        >
          <div className="rounded-2xl border border-gray-200 dark:border-[#2b2b2b] bg-gray-50 dark:bg-[#151515] p-6 lg:flex lg:items-center lg:justify-between">
            <div className="mb-4 lg:mb-0">
               <h3 className="text-lg font-medium text-gray-900 dark:text-white flex items-center gap-2">
                 Flipkart Orders
                 {gmailIntegration ? (
                    <CheckCircle2 className="h-5 w-5 text-green-500" />
                 ) : (
                    <AlertCircle className="h-5 w-5 text-yellow-500" />
                 )}
               </h3>
               <p className="mt-1 text-sm text-gray-400">
                 {gmailIntegration 
                   ? "Gmail Account is connected. Ready to sync orders."
                   : "Not connected. Click to authenticate with Google."}
               </p>
            </div>
            
            <div className="flex gap-3">
              {gmailIntegration ? (
                 <button
                   onClick={handleSyncGmail}
                   disabled={isSyncing}
                   className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-black transition hover:bg-gray-200 disabled:opacity-50"
                 >
                   {isSyncing ? "Syncing..." : "Sync Now"}
                 </button>
              ) : (
                 <a
                   href="/api/integrations/gmail/auth"
                   className="inline-flex items-center gap-2 rounded-xl bg-[#4285F4] px-4 py-2.5 text-sm font-semibold text-gray-900 dark:text-white transition hover:bg-[#3367D6]"
                 >
                   Connect Gmail
                 </a>
              )}
            </div>
          </div>
        </SettingsSection>

        <SettingsSection
          icon={UserRound}
          eyebrow="Profile"
          title="Profile Settings"
          description="Set the owner identity and company details used across the CRM."
        >
          <div className="grid gap-4 md:grid-cols-2">
            <label className="block">
              <span className="mb-2 block text-sm text-gray-300">Owner Name</span>
              <input
                value={settings.profile.ownerName}
                onChange={(event) => updateSection("profile", "ownerName", event.target.value)}
                className={INPUT_CLASS}
              />
            </label>
            <label className="block">
              <span className="mb-2 block text-sm text-gray-300">Company Name</span>
              <input
                value={settings.profile.companyName}
                onChange={(event) => updateSection("profile", "companyName", event.target.value)}
                className={INPUT_CLASS}
              />
            </label>
            <label className="block">
              <span className="mb-2 block text-sm text-gray-300">Email</span>
              <input
                type="email"
                value={settings.profile.email}
                onChange={(event) => updateSection("profile", "email", event.target.value)}
                className={INPUT_CLASS}
              />
            </label>
            <label className="block">
              <span className="mb-2 block text-sm text-gray-300">Phone</span>
              <input
                value={settings.profile.phone}
                onChange={(event) => updateSection("profile", "phone", event.target.value)}
                className={INPUT_CLASS}
              />
            </label>
            <label className="block md:col-span-2">
              <span className="mb-2 block text-sm text-gray-300">Timezone</span>
              <select
                value={settings.profile.timezone}
                onChange={(event) => updateSection("profile", "timezone", event.target.value)}
                className={INPUT_CLASS}
              >
                <option value="Asia/Kolkata">Asia/Kolkata</option>
                <option value="Asia/Dubai">Asia/Dubai</option>
                <option value="Europe/London">Europe/London</option>
                <option value="America/New_York">America/New_York</option>
              </select>
            </label>
          </div>
        </SettingsSection>

        <SettingsSection
          icon={BadgeIndianRupee}
          eyebrow="Billing"
          title="Currency Settings"
          description="Control how money, tax, and settlement timing are handled across reports."
        >
          <div className="grid gap-4 md:grid-cols-2">
            <label className="block">
              <span className="mb-2 block text-sm text-gray-300">Currency Code</span>
              <select
                value={settings.currency.code}
                onChange={(event) => updateSection("currency", "code", event.target.value)}
                className={INPUT_CLASS}
              >
                <option value="INR">INR</option>
                <option value="AED">AED</option>
                <option value="EUR">EUR</option>
              </select>
            </label>
            <label className="block">
              <span className="mb-2 block text-sm text-gray-300">Currency Symbol</span>
              <input
                value={settings.currency.symbol}
                onChange={(event) => updateSection("currency", "symbol", event.target.value)}
                className={INPUT_CLASS}
              />
            </label>
            <label className="block">
              <span className="mb-2 block text-sm text-gray-300">Tax Rate %</span>
              <input
                type="number"
                min="0"
                value={settings.currency.taxRate}
                onChange={(event) => updateSection("currency", "taxRate", Number(event.target.value))}
                className={INPUT_CLASS}
              />
            </label>
            <label className="block">
              <span className="mb-2 block text-sm text-gray-300">Settlement Delay (days)</span>
              <input
                type="number"
                min="0"
                value={settings.currency.settlementDelayDays}
                onChange={(event) =>
                  updateSection("currency", "settlementDelayDays", Number(event.target.value))
                }
                className={INPUT_CLASS}
              />
            </label>
            <label className="block md:col-span-2">
              <span className="mb-2 block text-sm text-gray-300">Rounding Rule</span>
              <select
                value={settings.currency.roundingRule}
                onChange={(event) => updateSection("currency", "roundingRule", event.target.value)}
                className={INPUT_CLASS}
              >
                <option>Round to nearest rupee</option>
                <option>Round up</option>
                <option>Round down</option>
                <option>Keep decimals</option>
              </select>
            </label>
          </div>
        </SettingsSection>

        <SettingsSection
          icon={Percent}
          eyebrow="Commissions"
          title="Marketplace Fees"
          description="Define the default marketplace fee percentages used for revenue and settlement planning."
        >
          <div className="grid gap-4 md:grid-cols-2">
            {Object.entries(settings.marketplaceFees).map(([marketplace, value]) => (
              <label key={marketplace} className="block">
                <span className="mb-2 block text-sm capitalize text-gray-300">
                  {marketplace} Fee %
                </span>
                <input
                  type="number"
                  min="0"
                  value={value}
                  onChange={(event) =>
                    updateSection("marketplaceFees", marketplace, Number(event.target.value))
                  }
                  className={INPUT_CLASS}
                />
              </label>
            ))}
          </div>
        </SettingsSection>

        <SettingsSection
          icon={Truck}
          eyebrow="Logistics"
          title="Shipping Fees by Product"
          description="Assign shipping fees product by product so future CRM calculations can stay aligned with inventory."
        >
          {loadingInventory ? (
            <div className="rounded-2xl border border-gray-200 dark:border-[#2b2b2b] bg-gray-50 dark:bg-[#151515] px-4 py-10 text-center text-sm text-gray-400">
              Loading inventory products...
            </div>
          ) : inventoryProducts.length === 0 ? (
            <div className="rounded-2xl border border-gray-200 dark:border-[#2b2b2b] bg-gray-50 dark:bg-[#151515] px-4 py-10 text-center text-sm text-gray-400">
              No inventory products found yet.
            </div>
          ) : (
            <div className="space-y-3">
              {inventoryProducts.map((product) => (
                <div
                  key={product.id}
                  className="grid gap-4 rounded-2xl border border-gray-200 dark:border-[#2b2b2b] bg-gray-50 dark:bg-[#151515] p-4 lg:grid-cols-[1.3fr_0.7fr_0.6fr]"
                >
                  <div>
                    <p className="text-sm font-semibold text-gray-900 dark:text-white">{product.name}</p>
                    <p className="mt-1 text-sm text-gray-400">
                      SKU {product.sku} | Selling price {settings.currency.symbol} {product.sellingPrice}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-400">Available stock</p>
                    <p className="mt-1 text-base font-semibold text-gray-900 dark:text-white">{product.availableStock}</p>
                  </div>
                  <label className="block">
                    <span className="mb-2 block text-sm text-gray-300">Shipping Fee</span>
                    <input
                      type="number"
                      min="0"
                      value={settings.shippingFees[product.id] ?? 0}
                      onChange={(event) => handleShippingFeeChange(product.id, event.target.value)}
                      className={INPUT_CLASS}
                    />
                  </label>
                </div>
              ))}
            </div>
          )}
        </SettingsSection>

        <SettingsSection
          icon={FileSpreadsheet}
          eyebrow="Import"
          title="Data Import Settings"
          description="Configure how CSV or external sync flows should behave when you connect more data sources."
        >
          <div className="space-y-4">
            <ToggleField
              label="Auto sync orders"
              description="Allow the CRM to pull incoming order data automatically when integrations are enabled."
              checked={settings.importSettings.autoSyncOrders}
              onChange={(value) => updateSection("importSettings", "autoSyncOrders", value)}
            />
            <ToggleField
              label="Daily inventory import"
              description="Refresh product stock data once per day from your future inventory source."
              checked={settings.importSettings.importInventoryDaily}
              onChange={(value) => updateSection("importSettings", "importInventoryDaily", value)}
            />
            <ToggleField
              label="Create low stock alerts"
              description="Generate alerts automatically whenever stock drops below the configured threshold."
              checked={settings.importSettings.createLowStockAlerts}
              onChange={(value) => updateSection("importSettings", "createLowStockAlerts", value)}
            />
            <div className="grid gap-4 md:grid-cols-2">
              <label className="block">
                <span className="mb-2 block text-sm text-gray-300">Duplicate Handling</span>
                <select
                  value={settings.importSettings.duplicateHandling}
                  onChange={(event) =>
                    updateSection("importSettings", "duplicateHandling", event.target.value)
                  }
                  className={INPUT_CLASS}
                >
                  <option>Skip duplicates</option>
                  <option>Update existing rows</option>
                  <option>Create review queue</option>
                </select>
              </label>
              <label className="block">
                <span className="mb-2 block text-sm text-gray-300">CSV Delimiter</span>
                <select
                  value={settings.importSettings.csvDelimiter}
                  onChange={(event) => updateSection("importSettings", "csvDelimiter", event.target.value)}
                  className={INPUT_CLASS}
                >
                  <option>Comma</option>
                  <option>Semicolon</option>
                  <option>Tab</option>
                  <option>Pipe</option>
                </select>
              </label>
            </div>
          </div>
        </SettingsSection>

        <SettingsSection
          icon={ShieldCheck}
          eyebrow="Security"
          title="Security Settings"
          description="Set guardrails for authentication, session behavior, and export safety across the CRM."
        >
          <div className="space-y-4">
            <ToggleField
              label="Require two-factor authentication"
              description="Keep this ready for when you expand beyond a single admin account."
              checked={settings.security.twoFactorRequired}
              onChange={(value) => updateSection("security", "twoFactorRequired", value)}
            />
            <ToggleField
              label="Login alerts"
              description="Create a notification whenever someone signs in to the CRM."
              checked={settings.security.loginAlerts}
              onChange={(value) => updateSection("security", "loginAlerts", value)}
            />
            <ToggleField
              label="Allow CSV exports"
              description="Disable this if you want to stop operational users from exporting CRM data."
              checked={settings.security.allowCsvExports}
              onChange={(value) => updateSection("security", "allowCsvExports", value)}
            />
            <ToggleField
              label="Audit trail enabled"
              description="Keep a visible record of major CRM actions once you add a persistent audit table."
              checked={settings.security.auditTrailEnabled}
              onChange={(value) => updateSection("security", "auditTrailEnabled", value)}
            />
            <label className="block">
              <span className="mb-2 block text-sm text-gray-300">Session Timeout (minutes)</span>
              <input
                type="number"
                min="5"
                step="5"
                value={settings.security.sessionTimeoutMinutes}
                onChange={(event) =>
                  updateSection("security", "sessionTimeoutMinutes", Number(event.target.value))
                }
                className={INPUT_CLASS}
              />
            </label>
          </div>
        </SettingsSection>
      </div>

      <SettingsSection
        icon={Settings2}
        eyebrow="Display"
        title="Appearance"
        description="Toggle between light mode, dark mode, or follow your computers system preference."
      >
        <div className="grid gap-4 md:grid-cols-3">
          <label className="flex cursor-pointer items-center justify-between rounded-2xl border border-gray-200 bg-white dark:border-gray-200 dark:border-[#2b2b2b] dark:bg-gray-50 dark:bg-[#151515] p-4 transition-colors hover:bg-gray-50 dark:hover:bg-[#202020]">
            <div>
              <p className="text-sm font-medium text-gray-900 dark:text-gray-900 dark:text-white">Light Mode</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">Clean, bright interface</p>
            </div>
            <input
              type="radio"
              name="theme"
              value="light"
              checked={theme === "light"}
              onChange={() => setTheme("light")}
              className="h-4 w-4"
            />
          </label>
          <label className="flex cursor-pointer items-center justify-between rounded-2xl border border-gray-200 bg-white dark:border-gray-200 dark:border-[#2b2b2b] dark:bg-gray-50 dark:bg-[#151515] p-4 transition-colors hover:bg-gray-50 dark:hover:bg-[#202020]">
            <div>
              <p className="text-sm font-medium text-gray-900 dark:text-gray-900 dark:text-white">Dark Mode</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">Easy on the eyes</p>
            </div>
            <input
              type="radio"
              name="theme"
              value="dark"
              checked={theme === "dark"}
              onChange={() => setTheme("dark")}
              className="h-4 w-4"
            />
          </label>
          <label className="flex cursor-pointer items-center justify-between rounded-2xl border border-gray-200 bg-white dark:border-gray-200 dark:border-[#2b2b2b] dark:bg-gray-50 dark:bg-[#151515] p-4 transition-colors hover:bg-gray-50 dark:hover:bg-[#202020]">
            <div>
              <p className="text-sm font-medium text-gray-900 dark:text-gray-900 dark:text-white">System Preference</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">Match your OS</p>
            </div>
            <input
              type="radio"
              name="theme"
              value="system"
              checked={theme === "system"}
              onChange={() => setTheme("system")}
              className="h-4 w-4"
            />
          </label>
        </div>
      </SettingsSection>

      <section className={CARD_CLASS}>
        <div className="flex items-start gap-4">
          <div className="rounded-2xl border border-gray-200 dark:border-[#2b2b2b] bg-gray-50 dark:bg-[#151515] p-3">
            <Settings2 className="h-5 w-5 text-gray-900 dark:text-white" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs uppercase tracking-[0.2em] text-gray-500">CRM Scope</p>
            <h2 className="mt-2 text-2xl font-semibold text-gray-900 dark:text-white">How These Settings Apply</h2>
            <p className="mt-2 text-sm text-gray-400">
              These settings are currently saved in the browser so you can shape the CRM behavior now.
              When you are ready, we can move them into Supabase and use them across dashboard analytics,
              settlements, imports, and user roles.
            </p>
          </div>
          <LockKeyhole className="mt-2 h-5 w-5 text-gray-500" />
        </div>
      </section>
    </div>
  );
};

export default SettingsPage;



