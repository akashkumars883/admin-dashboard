import { getRequestConfig } from "next-intl/server";
import { getLocaleFromCookieStore, getMessagesForLocale } from "@/lib/i18n";

export default getRequestConfig(async () => {
  const locale = await getLocaleFromCookieStore();

  return {
    locale,
    messages: await getMessagesForLocale(locale),
  };
});
