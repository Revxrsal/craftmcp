import { create } from 'zustand';
import { events, type LogLevel } from '@/gen/bindings.ts';

export interface LogEntry {
  id: string;
  type: LogLevel;
  message: string;
  timestamp: Date;
}

export interface OutputPanelState {
  logs: LogEntry[];
  push: (entry: LogEntry) => void;
  log: (type: LogLevel, message: string) => void;
  info: (message: string) => void;
  error: (message: string) => void;
  success: (message: string) => void;
  warn: (message: string) => void;
  clear: () => void;
}

export const useOutputPanel = create<OutputPanelState>((set, get) => {
  events.userModuleLogEvent.listen(({ payload: event }) => {
    let logged: string | undefined = undefined;
    if (typeof event.payload === 'string') {
      logged = event.payload;
    } else {
      logged = JSON.stringify(event.payload);
    }
    useOutputPanel.getState().log(event.level, logged);
  });
  return {
    logs: [],
    push: (entry) => set((state) => ({ logs: [...state.logs, entry] })),
    log: (type, message) => {
      const { push } = get();
      push({
        id: crypto.randomUUID(),
        type,
        message,
        timestamp: new Date(),
      });
    },
    info: (message) => {
      const { log } = get();
      log('Info', message);
    },
    error: (message) => {
      const { log } = get();
      log('Error', message);
    },
    success: (message) => {
      const { log } = get();
      log('Success', message);
    },
    warn: (message) => {
      const { log } = get();
      log('Warn', message);
    },
    clear: () => set({ logs: [] }),
  };
});
