import { log } from './ipc';

type LogLevel = Parameters<typeof log>[0];

export function patchConsole() {
  const make =
    (level: LogLevel) =>
    (...args: unknown[]) => {
      try {
        // Combine multiple arguments into one string safely
        const payload = args
          .map((arg) => {
            try {
              return typeof arg === 'string' ? arg : JSON.stringify(arg);
            } catch {
              return String(arg); // fallback for circular/huge objects
            }
          })
          .join(' ');

        log(level, payload);
      } catch (e) {
        // fallback in case even stringify fails
        log('Error', ['Failed to log', e]);
      }
    };

  global.console = {
    log: make('Info'),
    info: make('Info'),
    warn: make('Warn'),
    error: make('Error'),
    debug: make('Info'),
    trace: make('Info'),
    assert(condition: boolean, ...args: unknown[]) {
      if (!condition) {
        const payload = ['Assertion failed', ...args]
          .map((a) => {
            try {
              return typeof a === 'string' ? a : JSON.stringify(a);
            } catch {
              return String(a);
            }
          })
          .join(' ');

        log('Error', payload);
      }
    },
  } as Console;
}
