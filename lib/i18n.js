import { cookies } from "next/headers";
import { DEFAULT_LOCALE, isSupportedLocale, LOCALE_COOKIE_NAME } from "@/lib/i18n-config";

export const getLocaleFromCookieStore = async () => {
  const cookieStore = await cookies();
  const locale = cookieStore.get(LOCALE_COOKIE_NAME)?.value;

  return isSupportedLocale(locale) ? locale : DEFAULT_LOCALE;
};

export const getMessagesForLocale = async (locale) => {
  switch (locale) {
    case "hi":
      return (await import("@/messages/hi.json")).default;
    case "en":
    default:
      return (await import("@/messages/en.json")).default;
  }
};
