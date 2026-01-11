import { ReactNode } from "react";

import type { Metadata } from "next";
import { Inter } from "next/font/google";
import NextTopLoader from "nextjs-toploader";
import { Toaster } from "@/components/ui/sonner";
import { APP_CONFIG } from "@/config/app-config";
import { getPreference } from "@/server/server-actions";
import { PreferencesStoreProvider } from "@/stores/preferences/preferences-provider";
import {
  THEME_MODE_VALUES,
  THEME_PRESET_VALUES,
  type ThemePreset,
  type ThemeMode,
} from "@/types/preferences/theme";

import "./globals.css";
import { Providers } from "./providers";
import { ResourceHints } from "./_components/resource-hints";

const inter = Inter({ 
  subsets: ["latin"],
  display: "swap", // Optimize font loading - show fallback font immediately
  preload: true, // Preload font for faster rendering
});

export const metadata: Metadata = {
  title: APP_CONFIG.meta.title,
  description: APP_CONFIG.meta.description,
};

export default async function RootLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  const themeMode = await getPreference<ThemeMode>(
    "theme_mode",
    THEME_MODE_VALUES,
    "light"
  );
  const themePreset = await getPreference<ThemePreset>(
    "theme_preset",
    THEME_PRESET_VALUES,
    "default"
  );

  return (
    <html
      lang="en"
      className={themeMode === "dark" ? "dark" : ""}
      data-theme-preset={themePreset}
      suppressHydrationWarning
    >
      <body
        className={`${inter.className} min-h-screen antialiased`}
        suppressHydrationWarning
      >
        <ResourceHints />
          <NextTopLoader
            color='var(--primary)'
            initialPosition={0.08}
            crawlSpeed={200}
            height={3}
            crawl={true}
            showSpinner={false}
            easing="ease"
            speed={200}
            shadow="0 0 10px var(--primary),0 0 5px var(--primary)"
            // Optimize for faster navigation
            showAtBottom={false}
            zIndex={1600}
          />
        <Providers>
          <PreferencesStoreProvider
            themeMode={themeMode}
            themePreset={themePreset}
          >
            {children}
            <Toaster />
          </PreferencesStoreProvider>
        </Providers>
      </body>
    </html>
  );
}
