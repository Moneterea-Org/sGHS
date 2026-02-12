export const isProduction = process.env.NODE_ENV === 'production';
export const baseUrl =
  isProduction && process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? new URL(`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`)
    : new URL('http://localhost:3000');

/** sGHS / Moneterea social profiles */
export const socialLinks = [
  { label: 'X (Twitter)', href: 'https://x.com/sGHS', icon: 'x' as const },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/company/sghs', icon: 'linkedin' as const },
];
