import { createStore } from "zustand/vanilla";

import type {
  SidebarVariant,
  SidebarCollapsible,
  ContentLayout,
  NavbarStyle,
} from "@/types/preferences/layout";
import type { ThemeMode, ThemePreset } from "@/types/preferences/theme";

export type PreferencesState = {
  themeMode: ThemeMode;
  themePreset: ThemePreset;
  sidebarVariant: SidebarVariant;
  sidebarCollapsible: SidebarCollapsible;
  contentLayout: ContentLayout;
  navbarStyle: NavbarStyle;
  setThemeMode: (mode: ThemeMode) => void;
  setThemePreset: (preset: ThemePreset) => void;
  setSidebarVariant: (variant: SidebarVariant) => void;
  setSidebarCollapsible: (collapsible: SidebarCollapsible) => void;
  setContentLayout: (layout: ContentLayout) => void;
  setNavbarStyle: (style: NavbarStyle) => void;
};

const createThemeState = (init?: Partial<PreferencesState>) => ({
  themeMode: init?.themeMode ?? "light",
  themePreset: init?.themePreset ?? "default",
});

const createLayoutState = (init?: Partial<PreferencesState>) => ({
  sidebarVariant: init?.sidebarVariant ?? "sidebar",
  sidebarCollapsible: init?.sidebarCollapsible ?? "icon",
  contentLayout: init?.contentLayout ?? "full-width",
  navbarStyle: init?.navbarStyle ?? "sticky",
});

const createInitialState = (init?: Partial<PreferencesState>) => ({
  ...createThemeState(init),
  ...createLayoutState(init),
});

const createActions = (set: (partial: Partial<PreferencesState>) => void) => ({
  setThemeMode: (mode: ThemeMode) => set({ themeMode: mode }),
  setThemePreset: (preset: ThemePreset) => set({ themePreset: preset }),
  setSidebarVariant: (variant: SidebarVariant) =>
    set({ sidebarVariant: variant }),
  setSidebarCollapsible: (collapsible: SidebarCollapsible) =>
    set({ sidebarCollapsible: collapsible }),
  setContentLayout: (layout: ContentLayout) => set({ contentLayout: layout }),
  setNavbarStyle: (style: NavbarStyle) => set({ navbarStyle: style }),
});

export const createPreferencesStore = (init?: Partial<PreferencesState>) =>
  createStore<PreferencesState>()((set) => ({
    ...createInitialState(init),
    ...createActions(set),
  }));
