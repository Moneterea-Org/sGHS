export interface ApplicationSettings {
  // Server Configuration
  server: {
    apiPrefix: string; // e.g., "api"
    port: number; // e.g., 40000
    nodeEnv: "development" | "production" | "test";
  };

  // CORS Configuration
  cors: {
    frontendUrl: string; // Primary allowed origin
    credentials: boolean; // Allow credentials
    additionalOrigins: string[]; // Additional allowed origins
  };

  // Validation Pipe Settings
  validation: {
    whitelist: boolean; // Strip non-whitelisted properties
    forbidNonWhitelisted: boolean; // Reject non-whitelisted properties
    transform: boolean; // Auto-transform payloads
  };

  // Cookie Settings
  cookie: {
    secure: boolean; // Secure flag (HTTPS only)
    sameSite: "strict" | "lax" | "none";
    domain: string | null; // Cookie domain (null = current domain)
    maxAge: number; // Cookie expiration in seconds
  };
}

export interface UpdateApplicationSettingsDto {
  server?: Partial<ApplicationSettings["server"]>;
  cors?: Partial<ApplicationSettings["cors"]>;
  validation?: Partial<ApplicationSettings["validation"]>;
  cookie?: Partial<ApplicationSettings["cookie"]>;
}

