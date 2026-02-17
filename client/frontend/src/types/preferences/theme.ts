export const THEME_MODE_OPTIONS = [
  {
    label: "Light",
    value: "light",
  },
  {
    label: "Dark",
    value: "dark",
  },
] as const;

export const THEME_MODE_VALUES = THEME_MODE_OPTIONS.map((m) => m.value);

export type ThemeMode = (typeof THEME_MODE_VALUES)[number];

// --- generated:themePresets:start ---

export const THEME_PRESET_OPTIONS = [
  {
    label: "Tumtum",
    value: "default",
    primary: {
      light: "oklch(0 0 0)",
      dark: "oklch(1 0 0)"
    },
  },
  {
    label: "Two Ghana Cedis",
    value: "two-ghana-cedis",
    primary: {
      light: "oklch(0.4967 0.1235 54.6866)",
      dark: "oklch(0.7954 0.1244 82.0351)",
    },
  },
  {
    label: "Five Ghana Cedis",
    value: "five-ghana-cedis",
    primary: {
      light: "oklch(0.5581 0.0855 237.6120)",
      dark: "oklch(0.6555 0.0712 221.7490)",
    },
  },
  {
    label: "Ghana Flag",
    value: "ghana-flag",
    primary: {
      light: "oklch(0.5694 0.2336 29.2339)",
      dark: "oklch(0.6489 0.2370 26.9728)",
    },
  },
  {
    label: "Ten Ghana Cedis",
    value: "ten-ghana-cedis",
    primary: {
      light: "oklch(0.6731 0.1624 144.2083)",
      dark: "oklch(0.7185 0.1417 144.8887)",
    },
  },
  {
    label: "Twenty Ghana Cedis",
    value: "twenty-ghana-cedis",
    primary: {
      light: "oklch(0.5483 0.1034 300.4838)",
      dark: "oklch(0.7404 0.0452 306.3652)",
    },
  }
] as const;

export const THEME_PRESET_VALUES = THEME_PRESET_OPTIONS.map((p) => p.value);

export type ThemePreset = (typeof THEME_PRESET_OPTIONS)[number]["value"];

// --- generated:themePresets:end ---
