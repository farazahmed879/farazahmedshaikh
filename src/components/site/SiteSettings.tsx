"use client";

import { createContext, useContext } from "react";
import { defaultSettings, type SiteSettings } from "@/lib/settings";

const SettingsContext = createContext<SiteSettings>(defaultSettings);

/** Makes the admin's look & motion settings available to the public pages' client components. */
export function SiteSettingsProvider({ settings, children }: { settings: SiteSettings; children: React.ReactNode }) {
  return <SettingsContext.Provider value={settings}>{children}</SettingsContext.Provider>;
}

export const useSiteSettings = () => useContext(SettingsContext);
