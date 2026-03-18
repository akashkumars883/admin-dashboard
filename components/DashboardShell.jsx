"use client";

import React, { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import Header from "@/components/Header";
import { useNotifications } from "@/components/providers/NotificationProvider";
import Sidebar from "@/components/Sidebar";
import { supabase } from "@/lib/supabase";

const DashboardShell = ({ children }) => {
  const pathname = usePathname();
  const router = useRouter();
  const [isMobile, setIsMobile] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [sessionChecked, setSessionChecked] = useState(false);
  const [userEmail, setUserEmail] = useState("");
  const { addNotification, unreadCount } = useNotifications();
  const t = useTranslations("DashboardShell");

  const isAuthRoute = pathname === "/login" || pathname === "/signup";

  useEffect(() => {
    const mediaQuery = window.matchMedia("(max-width: 767px)");

    const updateLayout = (event) => {
      const mobile = event.matches;
      setIsMobile(mobile);
      setMobileSidebarOpen(false);
    };

    updateLayout(mediaQuery);
    mediaQuery.addEventListener("change", updateLayout);

    return () => mediaQuery.removeEventListener("change", updateLayout);
  }, []);

  useEffect(() => {
    let mounted = true;

    const syncSession = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!mounted) {
        return;
      }

      setUserEmail(session?.user?.email ?? "");
      setSessionChecked(true);

      if (!session && !isAuthRoute) {
        router.replace("/login");
      }

      if (session && isAuthRoute) {
        router.replace("/");
      }
    };

    syncSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserEmail(session?.user?.email ?? "");
      setSessionChecked(true);

      if (!session && !isAuthRoute) {
        router.replace("/login");
      }

      if (session && isAuthRoute) {
        router.replace("/");
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [isAuthRoute, router]);

  const handleToggleSidebar = () => {
    if (isMobile) {
      setMobileSidebarOpen((prev) => !prev);
      return;
    }

    setSidebarCollapsed((prev) => !prev);
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    addNotification({
      title: t("signedOutTitle"),
      message: t("signedOutMessage"),
      type: "info",
      source: "auth",
      link: "/login",
    });
    router.replace("/login");
  };

  if (isAuthRoute) {
    return children;
  }

  if (!sessionChecked) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50 dark:bg-[#101010] px-4 text-sm text-gray-500 dark:text-gray-400">
        {t("checkingSession")}
      </div>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden bg-gray-100 dark:bg-[#161616]">
      <Sidebar
        collapsed={sidebarCollapsed}
        isMobile={isMobile}
        mobileOpen={mobileSidebarOpen}
        onClose={() => setMobileSidebarOpen(false)}
      />
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <Header
          onToggleSidebar={handleToggleSidebar}
          onSignOut={handleSignOut}
          pathname={pathname}
          sidebarCollapsed={sidebarCollapsed}
          isMobile={isMobile}
          mobileSidebarOpen={mobileSidebarOpen}
          userEmail={userEmail}
          unreadCount={unreadCount}
        />
        <main className="flex-1 overflow-y-auto px-3 pb-4 sm:px-4">
          <div className="mx-auto w-full max-w-8xl">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
};

export default DashboardShell;
