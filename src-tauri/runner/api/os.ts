import { arch, cpus, freemem, hostname, platform, release, totalmem } from 'os';

/**
 * OS information returned by `os.info()`.
 */
export interface OsInfo {
  /** Platform, e.g., "win32", "darwin", "linux" */
  platform: string;

  /** OS release, e.g., "10.0.19044" */
  release: string;

  /** CPU architecture, e.g., "x64", "arm64" */
  arch: string;

  /** Number of CPU cores */
  cpuCount: number;

  /** Total system memory in bytes */
  totalMemory: number;

  /** Free system memory in bytes */
  freeMemory: number;

  /** Hostname */
  hostname: string;
}

/**
 * OS API exposed to sandboxed scripts.
 */
export interface OsAPI {
  /**
   * Get general OS information.
   */
  info(): OsInfo;

  /**
   * Get the number of CPU cores.
   */
  cpuCount(): number;

  /**
   * Get total system memory in bytes.
   */
  totalMemory(): number;

  /**
   * Get free system memory in bytes.
   */
  freeMemory(): number;

  /**
   * Get the hostname of the machine.
   */
  hostname(): string;

  /**
   * Get the platform string.
   */
  platform(): string;

  /**
   * Get the OS release string.
   */
  release(): string;

  /**
   * Get the CPU architecture string.
   */
  arch(): string;
}

/**
 * Implementation of the OS API
 */
export const os: OsAPI = {
  info() {
    return {
      platform: platform(),
      release: release(),
      arch: arch(),
      cpuCount: cpus().length,
      totalMemory: totalmem(),
      freeMemory: freemem(),
      hostname: hostname(),
    };
  },

  cpuCount() {
    return cpus().length;
  },

  totalMemory() {
    return totalmem();
  },

  freeMemory() {
    return freemem();
  },

  hostname() {
    return hostname();
  },

  platform() {
    return platform();
  },

  release() {
    return release();
  },

  arch() {
    return arch();
  },
};
