/**
 * Retry logic with exponential backoff
 */

import { isRetryableError, formatError } from './errors';

/**
 * Default retry delays (exponential backoff): 1s, 2s, 4s
 */
export const DEFAULT_RETRY_DELAYS = [1000, 2000, 4000];

/**
 * Retry configuration options
 */
export interface RetryOptions {
  maxRetries?: number;
  delays?: number[];
  shouldRetry?: (error: Error) => boolean;
  onRetry?: (error: Error, attempt: number) => void;
}

/**
 * Sleep for a specified duration
 * Note: In CRE workflows, this is a synchronous blocking operation
 */
function sleep(ms: number): void {
  const start = Date.now();
  while (Date.now() - start < ms) {
    // Busy wait - in WASM environment, this is the only way to delay
  }
}

/**
 * Retry a function with exponential backoff
 *
 * @param fn - The function to retry
 * @param options - Retry configuration options
 * @returns The result of the function
 * @throws The last error if all retries are exhausted
 *
 * @example
 * ```typescript
 * const result = retryWithBackoff(
 *   () => apiCall(),
 *   { maxRetries: 3, delays: [1000, 2000, 4000] }
 * );
 * ```
 */
export function retryWithBackoff<T>(
  fn: () => T,
  options: RetryOptions = {},
): T {
  const {
    maxRetries = 3,
    delays = DEFAULT_RETRY_DELAYS,
    shouldRetry = isRetryableError,
    onRetry,
  } = options;

  let lastError: Error;
  let attempt = 0;

  while (attempt <= maxRetries) {
    try {
      return fn();
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));

      // If this is the last attempt, throw the error
      if (attempt === maxRetries) {
        throw lastError;
      }

      // Check if error is retryable
      if (!shouldRetry(lastError)) {
        throw lastError;
      }

      // Call onRetry callback if provided
      if (onRetry) {
        onRetry(lastError, attempt + 1);
      }

      // Wait before retrying
      const delay = delays[attempt] || delays[delays.length - 1];
      sleep(delay);

      attempt++;
    }
  }

  // This should never be reached, but TypeScript needs it
  throw lastError!;
}

/**
 * Retry an async-style operation (using .result() pattern)
 *
 * @param fn - Function that returns an object with .result() method
 * @param options - Retry configuration options
 * @returns The result of calling .result()
 *
 * @example
 * ```typescript
 * const response = retryWithBackoffResult(
 *   () => httpClient.sendRequest(runtime, { url: 'https://api.example.com' }),
 *   { maxRetries: 3 }
 * );
 * ```
 */
export function retryWithBackoffResult<T>(
  fn: () => { result: () => T },
  options: RetryOptions = {},
): T {
  return retryWithBackoff(() => fn().result(), options);
}

/**
 * Create a retry wrapper with pre-configured options
 *
 * @param defaultOptions - Default retry options
 * @returns A retry function with the specified defaults
 *
 * @example
 * ```typescript
 * const retryApi = createRetryWrapper({ maxRetries: 5, delays: [500, 1000, 2000, 4000, 8000] });
 * const result = retryApi(() => apiCall());
 * ```
 */
export function createRetryWrapper(defaultOptions: RetryOptions) {
  return <T>(fn: () => T, overrideOptions?: RetryOptions): T => {
    return retryWithBackoff(fn, { ...defaultOptions, ...overrideOptions });
  };
}

/**
 * Retry with custom error handling and logging
 *
 * @param fn - The function to retry
 * @param logger - Logger function for retry attempts
 * @param options - Retry configuration options
 * @returns The result of the function
 */
export function retryWithLogging<T>(
  fn: () => T,
  logger: (message: string, context?: Record<string, any>) => void,
  options: RetryOptions = {},
): T {
  return retryWithBackoff(fn, {
    ...options,
    onRetry: (error, attempt) => {
      logger(`Retry attempt ${attempt}/${options.maxRetries || 3}`, {
        error: formatError(error),
        attempt,
      });

      if (options.onRetry) {
        options.onRetry(error, attempt);
      }
    },
  });
}
