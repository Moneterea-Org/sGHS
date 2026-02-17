import { createEnv } from '@t3-oss/env-nextjs';
import { z } from 'zod';

export const env = createEnv({
  shared: {
    NODE_ENV: z
      .enum(['development', 'production', 'test'])
      .default('development'),
  },

  server: {
    // Database
    DATABASE_URL: z.string().url(),
    // Resend (optional in development so app can start without keys)
    RESEND_API_KEY:
      process.env.NODE_ENV === 'production'
        ? z.string().min(1).startsWith('re_')
        : z.string().optional(),
    RESEND_AUDIENCE_ID:
      process.env.NODE_ENV === 'production'
        ? z.string().min(1)
        : z.string().optional(),
    EMAIL_FROM:
      process.env.NODE_ENV === 'production'
        ? z.string().email()
        : z.string().optional(),
    // Authentication
    BETTER_AUTH_SECRET:
      process.env.NODE_ENV === 'production'
        ? z.string().min(1)
        : z.string().min(1).optional(),
    BETTER_AUTH_URL: z.string().min(1).optional(),
    // Google
    GOOGLE_CLIENT_ID: z.string().min(1),
    GOOGLE_CLIENT_SECRET: z.string().min(1),
    // IP Geolocation (country/currency detection)
    IPGEOLOCATION_API_KEY: z.string().min(1).optional(),
    NODE_ENV: z
      .enum(['development', 'test', 'production'])
      .default('development'),
  },

  client: {
    NEXT_PUBLIC_APP_URL: z.string().url().min(1),
  },

  experimental__runtimeEnv: {
    NODE_ENV: process.env.NODE_ENV,
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
  },
  skipValidation: !!process.env.SKIP_ENV_VALIDATION,
  emptyStringAsUndefined: true,
});
