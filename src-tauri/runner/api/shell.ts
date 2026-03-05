import { spawn } from 'child_process';

/**
 * Options for shell commands.
 */
export interface ShellOptions {
  /** Working directory to execute the command in. Default: process.cwd() */
  cwd?: string;

  /** Environment variables for the command. Default: process.env */
  env?: Record<string, string>;

  /** Whether to stream stdout/stderr to the sandbox console. Default: false */
  streamOutput?: boolean;
}

/**
 * Result of a shell command.
 */
export interface ShellResult {
  /** Standard output of the command */
  stdout: string;

  /** Standard error output of the command */
  stderr: string;

  /** Exit code of the process */
  exitCode: number;
}

/**
 * Shell API exposed to sandboxed scripts.
 */
export interface ShellAPI {
  /**
   * Execute a command and capture its output.
   * @param command The command to execute, e.g. "ls"
   * @param args Arguments for the command
   * @param options Execution options
   */
  exec(
    command: string,
    args?: string[],
    options?: ShellOptions
  ): Promise<ShellResult>;

  /**
   * Execute a command and throw if it fails (exit code !== 0)
   */
  execOrThrow(
    command: string,
    args?: string[],
    options?: ShellOptions
  ): Promise<ShellResult>;
}

/**
 * Implementation of the ShellAPI
 */
export const shell: ShellAPI = {
  async exec(command, args = [], options = {}) {
    const {
      cwd = process.cwd(),
      env = process.env,
      streamOutput = false,
    } = options;

    return new Promise<ShellResult>((resolve) => {
      const child = spawn(command, args, { cwd, env, shell: true });

      let stdout = '';
      let stderr = '';

      child.stdout.on('data', (chunk) => {
        const text = chunk.toString();
        stdout += text;
        if (streamOutput) console.log(text);
      });

      child.stderr.on('data', (chunk) => {
        const text = chunk.toString();
        stderr += text;
        if (streamOutput) console.error(text);
      });

      child.on('close', (code) => {
        resolve({ stdout, stderr, exitCode: code ?? 0 });
      });
    });
  },

  async execOrThrow(command, args = [], options = {}) {
    const result = await shell.exec(command, args, options);
    if (result.exitCode !== 0) {
      throw new Error(
        `Command "${command}" failed with exit code ${result.exitCode}\n${result.stderr}`
      );
    }
    return result;
  },
};
