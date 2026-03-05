import Module from 'module';
import path from 'path';
import { Capability, CAPABILITY_MODULES } from './capabilities';
import { shell } from './api/shell';
import { http } from './api/http';
import { os } from './api/os';
import { fs } from './api/fs';
import { disallowed } from './disallowed-module';

export function patchModule(capabilities: Capability[]) {
  const allowedBuiltins = new Set<string>(['path', 'url', 'util']);

  for (const cap of capabilities) {
    for (const mod of CAPABILITY_MODULES[cap] ?? []) {
      allowedBuiltins.add(mod);
    }
  }

  const craftApis: Record<string, any> = {
    '@craftmcp/shell': capabilities.includes('Shell')
      ? { shell }
      : disallowed('shell'),
    '@craftmcp/fs': capabilities.includes('FileSystem')
      ? { fs }
      : disallowed('fs'),
    '@craftmcp/http': capabilities.includes('Internet')
      ? { http }
      : disallowed('http'),
    '@craftmcp/os': capabilities.includes('Os') ? { os } : disallowed('os'),
  };

  const originalRequire = Module.prototype.require;

  Module.prototype.require = function (request: string) {
    // Craft APIs
    if (craftApis[request]) return craftApis[request];

    // Node built-ins
    if (allowedBuiltins.has(request)) {
      return originalRequire.call(this, request);
    }

    // Relative user imports only
    if (request.startsWith('./') || request.startsWith('../')) {
      const resolved = path.resolve(path.dirname(this.filename), request);
      return originalRequire.call(this, resolved);
    }

    throw new Error(`Module "${request}" is missing or not allowed`);
  };
  return originalRequire;
}
