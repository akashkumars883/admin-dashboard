"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { Toaster, toast } from "react-hot-toast";

const STORAGE_KEY = "crm-notifications";
const MAX_NOTIFICATIONS = 40;

const NotificationContext = createContext(null);

const buildNotification = ({
  title,
  message,
  type = "info",
  source = "crm",
  link = "",
  dedupeKey = "",
}) => ({
  id:
    typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
  title,
  message,
  type,
  source,
  link,
  dedupeKey,
  read: false,
  createdAt: new Date().toISOString(),
});

export const NotificationProvider = ({ children }) => {
  const [notifications, setNotifications] = useState([]);
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);

      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          setNotifications(parsed);
        }
      }
    } catch (_error) {
      window.localStorage.removeItem(STORAGE_KEY);
    } finally {
      setIsHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!isHydrated) {
      return;
    }

    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(notifications));
  }, [isHydrated, notifications]);

  const addNotification = useCallback(({
    title,
    message,
    type = "info",
    source = "crm",
    link = "",
    dedupeKey = "",
    showToast = true,
  }) => {
    const nextNotification = buildNotification({
      title,
      message,
      type,
      source,
      link,
      dedupeKey,
    });

    setNotifications((prev) => {
      const withoutDuplicate = dedupeKey
        ? prev.filter((item) => item.dedupeKey !== dedupeKey)
        : prev;

      return [nextNotification, ...withoutDuplicate].slice(0, MAX_NOTIFICATIONS);
    });

    if (showToast) {
      const toastText = message ? `${title}: ${message}` : title;

      if (type === "success") {
        toast.success(toastText);
      } else if (type === "error") {
        toast.error(toastText);
      } else {
        toast(toastText, {
          icon: type === "warning" ? "!" : "i",
        });
      }
    }

    return nextNotification;
  }, []);

  const markAsRead = useCallback((notificationId) => {
    setNotifications((prev) =>
      prev.map((item) =>
        item.id === notificationId
          ? {
              ...item,
              read: true,
            }
          : item
      )
    );
  }, []);

  const markAllAsRead = useCallback(() => {
    setNotifications((prev) => prev.map((item) => ({ ...item, read: true })));
  }, []);

  const removeNotification = useCallback((notificationId) => {
    setNotifications((prev) => prev.filter((item) => item.id !== notificationId));
  }, []);

  const clearNotifications = useCallback(() => {
    setNotifications([]);
  }, []);

  const value = useMemo(
    () => ({
      notifications,
      unreadCount: notifications.filter((item) => !item.read).length,
      addNotification,
      markAsRead,
      markAllAsRead,
      removeNotification,
      clearNotifications,
    }),
    [
      addNotification,
      clearNotifications,
      markAllAsRead,
      markAsRead,
      notifications,
      removeNotification,
    ]
  );

  return (
    <NotificationContext.Provider value={value}>
      {children}
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3500,
          style: {
            background: "#171717",
            color: "#f5f5f5",
            border: "1px solid #2b2b2b",
          },
        }}
      />
    </NotificationContext.Provider>
  );
};

export const useNotifications = () => {
  const context = useContext(NotificationContext);

  if (!context) {
    throw new Error("useNotifications must be used within NotificationProvider");
  }

  return context;
};
