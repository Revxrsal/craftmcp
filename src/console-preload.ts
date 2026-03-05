import { commands } from '@/gen/bindings.ts';

if (import.meta.env.DEV) {
  function makeLogger(level: string) {
    return (...args: any[]) => commands.logIo(level, args).catch(() => {});
  }

  setTimeout(() => {
    console.trace = makeLogger('trace');
    console.debug = makeLogger('debug');
    console.info = makeLogger('info');
    console.log = makeLogger('info');
    console.warn = makeLogger('warn');
    console.error = makeLogger('error');
  }, 5000);
}
