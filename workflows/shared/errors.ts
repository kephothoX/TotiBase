/**
 * Error handling and classification utilities
 */

/**
 * Error types for classification
 */
export enum ErrorType {
  // Retryable errors
  NETWORK_ERROR = 'NETWORK_ERROR',
  TIMEOUT_ERROR = 'TIMEOUT_ERROR',
  RATE_LIMIT_ERROR = 'RATE_LIMIT_ERROR',
  SERVICE_UNAVAILABLE = 'SERVICE_UNAVAILABLE',

  // Permanent errors
  VALIDATION_ERROR = 'VALIDATION_ERROR',
  AUTHENTICATION_ERROR = 'AUTHENTICATION_ERROR',
  AUTHORIZATION_ERROR = 'AUTHORIZATION_ERROR',
  NOT_FOUND_ERROR = 'NOT_FOUND_ERROR',
  INVALID_INPUT_ERROR = 'INVALID_INPUT_ERROR',

  // System errors
  UNKNOWN_ERROR = 'UNKNOWN_ERROR',
  CONFIGURATION_ERROR = 'CONFIGURATION_ERROR',
}

/**
 * Custom workflow error class
 */
export class WorkflowError extends Error {
  public readonly type: ErrorType;
  public readonly retryable: boolean;
  public readonly context?: Record<string, any>;

  constructor(
    message: string,
    type: ErrorType,
    retryable: boolean = false,
    context?: Record<string, any>,
  ) {
    super(message);
    this.name = 'WorkflowError';
    this.type = type;
    this.retryable = retryable;
    this.context = context;

    // Maintains proper stack trace for where our error was thrown
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, WorkflowError);
    }
  }
}

/**
 * Classify an error to determine if it's retryable
 */
export function classifyError(error: Error): {
  type: ErrorType;
  retryable: boolean;
} {
  // If it's already a WorkflowError, use its classification
  if (error instanceof WorkflowError) {
    return { type: error.type, retryable: error.retryable };
  }

  const message = error.message.toLowerCase();

  // Network errors (retryable)
  if (
    message.includes('network') ||
    message.includes('econnrefused') ||
    message.includes('enotfound') ||
    message.includes('etimedout')
  ) {
    return { type: ErrorType.NETWORK_ERROR, retryable: true };
  }

  // Timeout errors (retryable)
  if (message.includes('timeout') || message.includes('timed out')) {
    return { type: ErrorType.TIMEOUT_ERROR, retryable: true };
  }

  // Rate limit errors (retryable)
  if (
    message.includes('rate limit') ||
    message.includes('too many requests') ||
    message.includes('429')
  ) {
    return { type: ErrorType.RATE_LIMIT_ERROR, retryable: true };
  }

  // Service unavailable (retryable)
  if (
    message.includes('service unavailable') ||
    message.includes('503') ||
    message.includes('502') ||
    message.includes('504')
  ) {
    return { type: ErrorType.SERVICE_UNAVAILABLE, retryable: true };
  }

  // Authentication errors (not retryable)
  if (
    message.includes('unauthorized') ||
    message.includes('401') ||
    message.includes('authentication')
  ) {
    return { type: ErrorType.AUTHENTICATION_ERROR, retryable: false };
  }

  // Authorization errors (not retryable)
  if (message.includes('forbidden') || message.includes('403')) {
    return { type: ErrorType.AUTHORIZATION_ERROR, retryable: false };
  }

  // Not found errors (not retryable)
  if (message.includes('not found') || message.includes('404')) {
    return { type: ErrorType.NOT_FOUND_ERROR, retryable: false };
  }

  // Validation errors (not retryable)
  if (
    message.includes('invalid') ||
    message.includes('validation') ||
    message.includes('400')
  ) {
    return { type: ErrorType.VALIDATION_ERROR, retryable: false };
  }

  // Default to unknown error (not retryable by default)
  return { type: ErrorType.UNKNOWN_ERROR, retryable: false };
}

/**
 * Check if an error is retryable
 */
export function isRetryableError(error: Error): boolean {
  return classifyError(error).retryable;
}

/**
 * Create a retryable error
 */
export function createRetryableError(
  message: string,
  type: ErrorType,
  context?: Record<string, any>,
): WorkflowError {
  return new WorkflowError(message, type, true, context);
}

/**
 * Create a permanent error
 */
export function createPermanentError(
  message: string,
  type: ErrorType,
  context?: Record<string, any>,
): WorkflowError {
  return new WorkflowError(message, type, false, context);
}

/**
 * Format error for logging
 */
export function formatError(error: Error): Record<string, any> {
  const classified = classifyError(error);

  return {
    message: error.message,
    type: classified.type,
    retryable: classified.retryable,
    stack: error.stack,
    ...(error instanceof WorkflowError && error.context
      ? { context: error.context }
      : {}),
  };
}
