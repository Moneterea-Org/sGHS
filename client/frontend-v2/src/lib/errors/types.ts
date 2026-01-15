// ============================================
// 1. Error Types & Interfaces
// ============================================

// lib/errors/types.ts
export interface ApiErrorResponse {
    message: string;
    error?: string;
    statusCode?: number;
    errors?: Array<{
      field: string;
      message: string;
    }>;
  }
  
  export class ApiError extends Error {
    statusCode: number;
    error?: string;
    errors?: Array<{ field: string; message: string }>;
  
    constructor(response: ApiErrorResponse) {
      super(response.message);
      this.name = "ApiError";
      this.statusCode = response.statusCode || 500;
      this.error = response.error;
      this.errors = response.errors;
    }
  }