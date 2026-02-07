/**
 * Утилита для логирования
 * В production все логи отключены, в development - включены
 */
const isDev = import.meta.env.DEV

export const logger = {
  log: (...args: any[]) => {
    if (isDev) {
      console.log(...args)
    }
  },
  error: (...args: unknown[]) => {
    if (import.meta.env.DEV) console.error(...args)
    // TODO: in PROD send to monitoring (e.g. Sentry)
  },
  warn: (...args: unknown[]) => {
    if (import.meta.env.DEV) console.warn(...args)
    // TODO: in PROD send to monitoring if needed
  },
  info: (...args: any[]) => {
    if (isDev) {
      console.info(...args)
    }
  },
  debug: (...args: any[]) => {
    if (isDev) {
      console.debug(...args)
    }
  },
}


