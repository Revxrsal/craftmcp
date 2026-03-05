export type Capability = 'Internet' | 'FileSystem' | 'Os' | 'Shell';

export const CAPABILITY_MODULES: Record<Capability, string[]> = {
  Internet: ['http', 'https', 'dns', 'net'],
  FileSystem: ['fs', 'path'],
  Os: ['os'],
  Shell: ['child_process'],
};

export const ALL_CAPABILITIES = Object.keys(CAPABILITY_MODULES) as Capability[];
