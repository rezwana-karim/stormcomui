/**
 * Centralized Logging Utility
 * Provides consistent logging across the application with proper formatting
 * and environment-aware log levels
 */

type LogLevel = 'debug' | 'info' | 'warn' | 'error';

interface LogContext {
  [key: string]: unknown;
}

/**
 * Check if we're in development mode
 */
function isDevelopment(): boolean {
  return process.env.NODE_ENV === 'development';
}

/**
 * Format log message with context
 */
function formatMessage(level: LogLevel, message: string, context?: LogContext): string {
  const timestamp = new Date().toISOString();
  const prefix = `[${timestamp}] [${level.toUpperCase()}]`;
  
  if (context && Object.keys(context).length > 0) {
    return `${prefix} ${message} ${JSON.stringify(context)}`;
  }
  
  return `${prefix} ${message}`;
}

/**
 * Logger class for consistent logging
 */
class Logger {
  private context: string;

  constructor(context: string = 'App') {
    this.context = context;
  }

  /**
   * Debug-level logs (only in development)
   */
  debug(message: string, context?: LogContext): void {
    if (isDevelopment()) {
      console.debug(formatMessage('debug', `[${this.context}] ${message}`, context));
    }
  }

  /**
   * Info-level logs
   */
  info(message: string, context?: LogContext): void {
    console.info(formatMessage('info', `[${this.context}] ${message}`, context));
  }

  /**
   * Warning-level logs
   */
  warn(message: string, context?: LogContext): void {
    console.warn(formatMessage('warn', `[${this.context}] ${message}`, context));
  }

  /**
   * Error-level logs
   */
  error(message: string, error?: Error | unknown, context?: LogContext): void {
    const errorContext: LogContext = {
      ...context,
    };

    if (error instanceof Error) {
      errorContext.error = error.message;
      errorContext.stack = error.stack;
    } else if (error) {
      errorContext.error = String(error);
    }

    console.error(formatMessage('error', `[${this.context}] ${message}`, errorContext));
  }

  /**
   * Create a child logger with additional context
   */
  child(childContext: string): Logger {
    return new Logger(`${this.context}:${childContext}`);
  }
}

/**
 * Create a logger instance with specific context
 * Usage: const logger = createLogger('ProductService');
 */
export function createLogger(context: string): Logger {
  return new Logger(context);
}

/**
 * Default logger instance
 */
export const logger = new Logger('App');

/**
 * API-specific logger
 */
export const apiLogger = new Logger('API');

/**
 * Service-specific logger
 */
export const serviceLogger = new Logger('Service');

/**
 * Database-specific logger
 */
export const dbLogger = new Logger('Database');

export default logger;

