export const LOCALE_COOKIE_NAME = "crm-locale";
export const DEFAULT_LOCALE = "en";
export const SUPPORTED_LOCALES = ["en", "hi"];

export const isSupportedLocale = (value) => SUPPORTED_LOCALES.includes(value);
