import { patchConsole } from './console-patch';

const globalLog = global.console.log;
patchConsole();

export type LogLevel = 'Error' | 'Warn' | 'Info' | 'Debug';

export interface FunctionReturn {
  type: 'Return';
  payload: any;
}

export interface LogRequest {
  type: 'Log';
  level: LogLevel;
  payload: any;
}

export type IpcResult =
  | {
      success: true;
      result: any;
    }
  | {
      success: false;
      error: string;
    };

export function returnValue(payload: IpcResult) {
  const r: FunctionReturn = { type: 'Return', payload };
  globalLog(JSON.stringify(r));
}

export function log(level: LogLevel, payload: any) {
  const r: LogRequest = { type: 'Log', level, payload };
  globalLog(JSON.stringify(r));
}
