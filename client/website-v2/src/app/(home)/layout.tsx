import { HomeLayout } from 'fumadocs-ui/layouts/home';
import type { ReactNode } from 'react';
import { Footer } from '@/components/sections/footer';
import { Header } from '@/components/sections/header';
import { CurrencyProvider } from '@/lib/currency-context';
import { getInitialCurrencyAndRates } from '@/lib/get-initial-currency';
import { baseOptions, linkItems } from '../layout.shared';
import VerticalBrand from './_components/vertical-brand';

const Layout = async ({ children }: { children: ReactNode }) => {
  const { currency: initialCurrency, rates: initialRates } =
    await getInitialCurrencyAndRates();

  return (
    <>
      <script
        dangerouslySetInnerHTML={{
          __html: `window.__CURRENCY_INITIAL__=${JSON.stringify({
            currency: initialCurrency,
            rates: initialRates,
          })}`,
        }}
      />
      <CurrencyProvider
        initialCurrency={initialCurrency}
        initialRates={initialRates}
      >
        <HomeLayout
          {...baseOptions}
          className='pt-0'
          links={linkItems}
          nav={{
            component: (
              <Header
                links={linkItems}
                {...baseOptions}
                searchToggle={{ enabled: false }}
                themeSwitch={{ enabled: false }}
              />
            ),
          }}
        >
          <VerticalBrand />
          <main className='flex flex-1 flex-col divide-y divide-dashed divide-border border-border border-dashed sm:border-b'>
            {children}
            <Footer />
          </main>
        </HomeLayout>
      </CurrencyProvider>
    </>
  );
};

export default Layout;
