import { clsx, type ClassValue } from "clsx";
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
  const {
    currency = "USD",
    locale = "en-US",
    minimumFractionDigits,
    maximumFractionDigits,
    noDecimals,
  } = opts ?? {};

  // Map sGHS (token) to GHS (currency code) for Intl.NumberFormat
  // sGHS is not a valid ISO 4217 currency code
  const normalizedCurrency = currency === "sGHS" ? "GHS" : currency;
  const isSGHS = currency === "sGHS";

  const formatOptions: Intl.NumberFormatOptions = {
    style: "currency",
    currency: normalizedCurrency,
    minimumFractionDigits: noDecimals ? 0 : minimumFractionDigits,
    maximumFractionDigits: noDecimals ? 0 : maximumFractionDigits,
  };

  const formatted = new Intl.NumberFormat(locale, formatOptions).format(amount);
  
  // Replace GHS symbol with sGHS if the original currency was sGHS
  if (isSGHS) {
    // Format GHS first, then replace any GHS currency symbols with sGHS
    // Handle various formats: "GH₵ 1,000", "1,000 GH₵", "₵1,000", "GHS 1,000", etc.
    return formatted
      .replace(/GH₵/g, "sGHS")
      .replace(/GHS/g, "sGHS")
      .replace(/(\d)\s*₵/g, "$1 s₵")
      .replace(/₵(\d)/g, "s₵$1");
  }

  return formatted;
}
