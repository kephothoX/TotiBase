/**
 * Structured logging utility for CRE workflows
 */

import type { Runtime, NodeRuntime } from '@chainlink/cre-sdk';
import type { LogEntry } from './types';

/**
 * Logger interface
 */
export interface Logger {
  info(message: string, context?: Record<string, any>): void;
  warn(message: string, context?: Record<string, any>): void;
  error(message: string, context?: Record<string, any>): void;
  debug(message: string, context?: Record<string, any>): void;
}

/**
 * Create a structured logger for a workflow
 *
 * @param workflowName - Name of the workflow
 * @param runtime - CRE runtime instance (Runtime or NodeRuntime)
 * @returns Logger instance
 *
 * @example
 * ```typescript
 * const logger = createLogger('agent-executor', runtime);
 * logger.info('Task started', { agentId: '123', taskId: '456' });
 * ```
 */
export function createLogger<C>(
  workflowName: string,
  runtime: Runtime<C> | NodeRuntime<C>,
): Logger {
  const log = (
    level: LogEntry['level'],
    message: string,
    context?: Record<string, any>,
  ) => {
    const entry: LogEntry = {
      level,
      message,
      timestamp: Date.now(),
      workflowName,
      ...(context && { context }),
    };

    // Format log entry for CRE runtime
    const formattedMessage = formatLogEntry(entry);
    runtime.log(formattedMessage);
  };

  return {
    info: (message, context) => log('info', message, context),
    warn: (message, context) => log('warn', message, context),
    error: (message, context) => log('error', message, context),
    debug: (message, context) => log('debug', message, context),
  };
}

/**
 * Format a log entry for output
 */
function formatLogEntry(entry: LogEntry): string {
  const { level, message, workflowName, context } = entry;

  const parts = [`[${level.toUpperCase()}]`, `[${workflowName}]`, message];

  if (context && Object.keys(context).length > 0) {
    parts.push(JSON.stringify(context));
  }

  return parts.join(' ');
}

/**
 * Create a logger with additional context
 *
 * @param logger - Base logger instance
 * @param additionalContext - Context to add to all log entries
 * @returns Logger with additional context
 *
 * @example
 * ```typescript
 * const baseLogger = createLogger('agent-executor', runtime);
 * const taskLogger = withContext(baseLogger, { taskId: '123' });
 * taskLogger.info('Processing task'); // Includes taskId in context
 * ```
 */
export function withContext(
  logger: Logger,
  additionalContext: Record<string, any>,
): Logger {
  return {
    info: (message, context) =>
      logger.info(message, { ...additionalContext, ...context }),
    warn: (message, context) =>
      logger.warn(message, { ...additionalContext, ...context }),
    error: (message, context) =>
      logger.error(message, { ...additionalContext, ...context }),
    debug: (message, context) =>
      logger.debug(message, { ...additionalContext, ...context }),
  };
}

/**
 * Log execution time of a function
 *
 * @param logger - Logger instance
 * @param operationName - Name of the operation
 * @param fn - Function to execute
 * @returns Result of the function
 *
 * @example
 * ```typescript
 * const result = logExecutionTime(logger, 'API call', () => {
 *   return apiCall();
 * });
 * ```
 */
export function logExecutionTime<T>(
  logger: Logger,
  operationName: string,
  fn: () => T,
): T {
  const startTime = Date.now();
  logger.debug(`${operationName} started`);

  try {
    const result = fn();
    const executionTime = Date.now() - startTime;
    logger.info(`${operationName} completed`, { executionTime });
    return result;
  } catch (error) {
    const executionTime = Date.now() - startTime;
    logger.error(`${operationName} failed`, {
      executionTime,
      error: error instanceof Error ? error.message : String(error),
    });
    throw error;
  }
}

/**
 * Create a simple logger that doesn't require runtime (for testing)
 *
 * @param workflowName - Name of the workflow
 * @returns Logger instance that logs to console
 */
export function createConsoleLogger(workflowName: string): Logger {
  const log = (
    level: LogEntry['level'],
    message: string,
    context?: Record<string, any>,
  ) => {
    const entry: LogEntry = {
      level,
      message,
      timestamp: Date.now(),
      workflowName,
      ...(context && { context }),
    };

    const formattedMessage = formatLogEntry(entry);
    console.log(formattedMessage);
  };

  return {
    info: (message, context) => log('info', message, context),
    warn: (message, context) => log('warn', message, context),
    error: (message, context) => log('error', message, context),
    debug: (message, context) => log('debug', message, context),
  };
}
