import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const getInitials = (str: string): string => {
  if (typeof str !== "string" || !str.trim()) return "?";

  return (
    str
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .map((word) => word[0])
      .join("")
      .toUpperCase() || "?"
  );
};

export function formatCurrency(
  amount: number,
  opts?: {
    currency?: string;
    locale?: string;
    minimumFractionDigits?: number;
    maximumFractionDigits?: number;
    noDecimals?: boolean;
  },
) {
  const { currency = "USD", locale = "en-US", minimumFractionDigits, maximumFractionDigits, noDecimals } = opts ?? {};

  // Handle sGHS (not a valid ISO 4217 code) by using GHS and replacing the symbol
  const isCustomCurrency = currency === "sGHS";
  const actualCurrency = isCustomCurrency ? "GHS" : currency;

  const formatOptions: Intl.NumberFormatOptions = {
    style: "currency",
    currency: actualCurrency,
    minimumFractionDigits: noDecimals ? 0 : minimumFractionDigits,
    maximumFractionDigits: noDecimals ? 0 : maximumFractionDigits,
  };

  const formatted = new Intl.NumberFormat(locale, formatOptions).format(amount);

  // Replace GHS symbol with sGHS if needed
  if (isCustomCurrency) {
    return formatted.replace(/GHS/g, "sGHS");
  }

  return formatted;
}
