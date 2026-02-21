
  // ============================================
  // 2. Error Messages Map
  // ============================================
  
  // lib/errors/messages.ts
  export const ERROR_MESSAGES = {
    // Authentication errors
    INVALID_CREDENTIALS: "Invalid email or password. Please try again.",
    UNAUTHORIZED: "You are not authorized to access this resource.",
    SESSION_EXPIRED: "Your session has expired. Please log in again.",
    ACCOUNT_LOCKED: "Your account has been locked. Please contact support.",
    EMAIL_NOT_VERIFIED: "Please verify your email address to continue.",
    
    // Validation errors
    VALIDATION_ERROR: "Please check your input and try again.",
    REQUIRED_FIELD: "This field is required.",
    INVALID_EMAIL: "Please enter a valid email address.",
    WEAK_PASSWORD: "Password must be at least 8 characters with uppercase, lowercase, and numbers.",
    
    // KYC errors
    KYC_NOT_SUBMITTED: "Please complete KYC verification to continue.",
    KYC_PENDING: "Your KYC verification is pending review.",
    KYC_REJECTED: "Your KYC verification was rejected. Please resubmit.",
    KYC_REQUIRED: "KYC verification is required for this action.",
    
    // Transaction errors
    INSUFFICIENT_BALANCE: "Insufficient balance to complete this transaction.",
    LIMIT_EXCEEDED: "Transaction limit exceeded. Please try a smaller amount.",
    INVALID_AMOUNT: "Please enter a valid amount.",
    TRANSACTION_FAILED: "Transaction failed. Please try again.",
    
    // Network errors
    NETWORK_ERROR: "Network error. Please check your connection and try again.",
    TIMEOUT_ERROR: "Request timed out. Please try again.",
    SERVER_ERROR: "Something went wrong on our end. Please try again later.",
    
    // Generic
    UNKNOWN_ERROR: "An unexpected error occurred. Please try again.",
  } as const;