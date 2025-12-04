export interface RateLimitConfig {
  enabled: boolean;
  windowMs: number; // Time window in milliseconds
  maxRequests: number; // Maximum requests per window
  skipSuccessfulRequests: boolean; // Don't count successful requests
  skipFailedRequests: boolean; // Don't count failed requests
  message: string; // Error message when limit is exceeded
}

export interface ThrottleConfig {
  enabled: boolean;
  ttl: number; // Time to live in seconds
  limit: number; // Maximum requests per TTL
  storage: "memory" | "redis"; // Storage backend
}

export interface ValidationRules {
  maxFileSize: number; // Maximum file size in bytes
  allowedFileTypes: string[]; // Allowed MIME types
  maxQueryDepth: number; // Maximum GraphQL query depth
  maxQueryComplexity: number; // Maximum query complexity score
  enableStrictValidation: boolean; // Enable strict validation mode
}

export interface RateLimitingSettings {
  global: RateLimitConfig;
  endpoints: {
    auth: RateLimitConfig;
    api: RateLimitConfig;
    upload: RateLimitConfig;
  };
  throttling: ThrottleConfig;
  validation: ValidationRules;
}

export interface UpdateRateLimitingSettingsDto {
  global?: Partial<RateLimitConfig>;
  endpoints?: {
    auth?: Partial<RateLimitConfig>;
    api?: Partial<RateLimitConfig>;
    upload?: Partial<RateLimitConfig>;
  };
  throttling?: Partial<ThrottleConfig>;
  validation?: Partial<ValidationRules>;
}

