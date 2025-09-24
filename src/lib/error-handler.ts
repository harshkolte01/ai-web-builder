import { toast } from "sonner";

export interface ErrorHandlerOptions {
  showToast?: boolean;
  toastMessage?: string;
  logError?: boolean;
  fallbackMessage?: string;
}

export class AppError extends Error {
  public readonly code: string;
  public readonly statusCode: number;
  public readonly isOperational: boolean;

  constructor(
    message: string,
    code: string = "UNKNOWN_ERROR",
    statusCode: number = 500,
    isOperational: boolean = true
  ) {
    super(message);
    this.name = "AppError";
    this.code = code;
    this.statusCode = statusCode;
    this.isOperational = isOperational;

    // Maintains proper stack trace for where our error was thrown (only available on V8)
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, AppError);
    }
  }
}

export function createAppError(
  message: string,
  code?: string,
  statusCode?: number
): AppError {
  return new AppError(message, code, statusCode);
}

export function isAppError(error: unknown): error is AppError {
  return error instanceof AppError;
}

export function handleError(
  error: unknown,
  options: ErrorHandlerOptions = {}
): void {
  const {
    showToast = true,
    toastMessage,
    logError = true,
    fallbackMessage = "An unexpected error occurred"
  } = options;

  let errorMessage = fallbackMessage;
  let errorCode = "UNKNOWN_ERROR";

  if (isAppError(error)) {
    errorMessage = error.message;
    errorCode = error.code;
  } else if (error instanceof Error) {
    errorMessage = error.message;
  } else if (typeof error === "string") {
    errorMessage = error;
  }

  // Log the error
  if (logError) {
    console.error(`[${errorCode}]`, error);
    
    // In production, you might want to send this to an external service
    if (process.env.NODE_ENV === "production") {
      // Example: Sentry.captureException(error);
    }
  }

  // Show toast notification
  if (showToast) {
    const displayMessage = toastMessage || errorMessage;
    toast.error(displayMessage);
  }
}

export function handleAsyncError<T>(
  asyncFn: () => Promise<T>,
  options?: ErrorHandlerOptions
): Promise<T | null> {
  return asyncFn().catch((error) => {
    handleError(error, options);
    return null;
  });
}

export function withErrorHandling<T extends (...args: any[]) => Promise<any>>(
  fn: T,
  options?: ErrorHandlerOptions
): T {
  return (async (...args: Parameters<T>) => {
    try {
      return await fn(...args);
    } catch (error) {
      handleError(error, options);
      throw error; // Re-throw to allow caller to handle if needed
    }
  }) as T;
}

// Common error types
export const ErrorCodes = {
  NETWORK_ERROR: "NETWORK_ERROR",
  VALIDATION_ERROR: "VALIDATION_ERROR",
  AUTHENTICATION_ERROR: "AUTHENTICATION_ERROR",
  AUTHORIZATION_ERROR: "AUTHORIZATION_ERROR",
  NOT_FOUND: "NOT_FOUND",
  SERVER_ERROR: "SERVER_ERROR",
  TIMEOUT_ERROR: "TIMEOUT_ERROR",
  RATE_LIMIT_ERROR: "RATE_LIMIT_ERROR",
} as const;

export type ErrorCode = typeof ErrorCodes[keyof typeof ErrorCodes];

// Helper functions for common error scenarios
export function createNetworkError(message?: string): AppError {
  return new AppError(
    message || "Network connection failed. Please check your internet connection.",
    ErrorCodes.NETWORK_ERROR,
    0
  );
}

export function createValidationError(message: string): AppError {
  return new AppError(message, ErrorCodes.VALIDATION_ERROR, 400);
}

export function createAuthError(message?: string): AppError {
  return new AppError(
    message || "Authentication required. Please log in.",
    ErrorCodes.AUTHENTICATION_ERROR,
    401
  );
}

export function createNotFoundError(resource?: string): AppError {
  return new AppError(
    `${resource || "Resource"} not found.`,
    ErrorCodes.NOT_FOUND,
    404
  );
}

export function createServerError(message?: string): AppError {
  return new AppError(
    message || "Internal server error. Please try again later.",
    ErrorCodes.SERVER_ERROR,
    500
  );
}

// Error boundary helper for React components
export function getErrorMessage(error: unknown): string {
  if (isAppError(error)) {
    return error.message;
  }
  
  if (error instanceof Error) {
    return error.message;
  }
  
  if (typeof error === "string") {
    return error;
  }
  
  return "An unexpected error occurred";
}

export function getErrorCode(error: unknown): string {
  if (isAppError(error)) {
    return error.code;
  }
  
  return ErrorCodes.SERVER_ERROR;
}