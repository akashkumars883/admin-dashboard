import { Outfit, Geist_Mono } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import "./globals.css";
import DashboardShell from "@/components/DashboardShell";
import AppProviders from "@/components/providers/AppProviders";
import { ThemeProvider } from "@/app/providers";
import { getLocaleFromCookieStore, getMessagesForLocale } from "@/lib/i18n";

const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata = {
  title: "Akash Enterprises CRM Dashboard",
  description: "A CRM build for manages sales.",
};

export default async function RootLayout({ children }) {
  const locale = await getLocaleFromCookieStore();
  const messages = await getMessagesForLocale(locale);

  return (
    <html lang={locale} suppressHydrationWarning>
      <body
        className={`${outfit.className} ${outfit.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        <ThemeProvider>
          <NextIntlClientProvider locale={locale} messages={messages}>
            <AppProviders>
              <DashboardShell>{children}</DashboardShell>
            </AppProviders>
          </NextIntlClientProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
