type LogLevel = 'debug' | 'info' | 'warn' | 'error';

interface LogContext {
  [key: string]: unknown;
}

const isDev = typeof import.meta !== 'undefined' && Boolean(import.meta.env?.DEV);

function emit(level: LogLevel, message: string, context?: LogContext): void {
  if (level === 'debug' && !isDev) return;

  const entry = {
    level,
    message,
    timestamp: new Date().toISOString(),
    ...(context ? { context } : {}),
  };

  if (level === 'error') {
    console.error('[babel]', entry);
  } else if (level === 'warn') {
    console.warn('[babel]', entry);
  } else if (isDev) {
    console.info('[babel]', entry);
  }
}

export const logger = {
  debug: (message: string, context?: LogContext) => emit('debug', message, context),
  info: (message: string, context?: LogContext) => emit('info', message, context),
  warn: (message: string, context?: LogContext) => emit('warn', message, context),
  error: (message: string, context?: LogContext) => emit('error', message, context),
};
