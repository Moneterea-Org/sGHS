export interface ApplicationSettings {
  // Cookie Settings (only dynamic settings)
  // Note: Server, CORS, and Validation settings require application restart
  // and are configured in main.ts. Cookie maxAge is managed by Security Settings.
  cookie: {
    secure: boolean; // Secure flag (HTTPS only) - set via COOKIE_SECURE env var
    sameSite: "strict" | "lax" | "none"; // Set via COOKIE_SAME_SITE env var
    domain: string | null; // Cookie domain (null = current domain) - set via COOKIE_DOMAIN env var
  };
}

export interface UpdateApplicationSettingsDto {
  cookie?: Partial<ApplicationSettings["cookie"]>;
}

