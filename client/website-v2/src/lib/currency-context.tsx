'use client';

import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import type { Currency, ExchangeRates } from './currency';

const COOKIE_NAME = 'td_currency';
const COOKIE_MAX_AGE = 365 * 24 * 60 * 60;

function setCookie(name: string, value: string) {
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=${COOKIE_MAX_AGE}; SameSite=Lax`;
}

type CurrencyContextValue = {
  currency: Currency;
  setCurrency: (c: Currency) => void;
  rates: ExchangeRates | null;
  isLoading: boolean;
};

const CurrencyContext = createContext<CurrencyContextValue | null>(null);

declare global {
  interface Window {
    __CURRENCY_INITIAL__?: { currency: Currency; rates: ExchangeRates };
  }
}

function getClientFallback(): {
  currency: Currency;
  rates: ExchangeRates | null;
} {
  if (typeof window === 'undefined') return { currency: 'USD', rates: null };
  const init = window.__CURRENCY_INITIAL__;
  if (init) return { currency: init.currency, rates: init.rates };
  return { currency: 'USD', rates: null };
}

type CurrencyProviderProps = {
  children: ReactNode;
  /** Server-computed initial currency so SSR and first client render match (avoids hydration mismatch). */
  initialCurrency?: Currency;
  /** Server-computed initial rates. */
  initialRates?: ExchangeRates | null;
};

export function CurrencyProvider({
  children,
  initialCurrency,
  initialRates,
}: CurrencyProviderProps) {
  const [currency, setCurrencyState] = useState<Currency>(
    () => initialCurrency ?? getClientFallback().currency
  );
  const [rates, setRates] = useState<ExchangeRates | null>(
    () => initialRates ?? getClientFallback().rates
  );

  const setCurrency = useCallback((c: Currency) => {
    setCurrencyState(c);
    setCookie(COOKIE_NAME, c);
  }, []);

  useEffect(() => {
    const init = window.__CURRENCY_INITIAL__;
    if (init?.currency !== 'USD') return;
    fetch('https://api.ipify.org?format=json')
      .then((r) => r.json() as Promise<{ ip?: string }>)
      .then(({ ip }) =>
        ip
          ? fetch(`/api/geo?ip=${encodeURIComponent(ip)}`).then(
              (res) => res.json() as Promise<{ currency?: string }>
            )
          : null
      )
      .then((geo) => {
        if (geo?.currency && geo.currency !== 'USD') {
          setCurrencyState(geo.currency as Currency);
          setCookie(COOKIE_NAME, geo.currency);
        }
      })
      .catch(() => {});
  }, []);

  const value = useMemo(
    () => ({ currency, setCurrency, rates, isLoading: false }),
    [currency, setCurrency, rates]
  );

  return (
    <CurrencyContext.Provider value={value}>
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency(): CurrencyContextValue {
  const ctx = useContext(CurrencyContext);
  if (!ctx) {
    return {
      currency: 'USD',
      setCurrency: () => {},
      rates: null,
      isLoading: false,
    };
  }
  return ctx;
}
