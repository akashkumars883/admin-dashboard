"use client";

import React from "react";
import { NotificationProvider } from "@/components/providers/NotificationProvider";

const AppProviders = ({ children }) => {
  return <NotificationProvider>{children}</NotificationProvider>;
};

export default AppProviders;
