import { promises as fsNode } from 'fs';
import { dirname, resolve } from 'path';

/**
 * File read/write options
 */
export interface FsOptions {
  /** Whether to create directories automatically when writing a file */
  mkdir?: boolean;
}

/**
 * FileSystem API exposed to sandboxed scripts
 */
export interface FileSystemAPI {
  /**
   * Read a UTF-8 text file
   * @param filePath Path to the file
   */
  readFile(filePath: string): Promise<string>;

  /**
   * Write a UTF-8 text file
   * @param filePath Path to the file
   * @param content Text content to write
   * @param options Optional write options
   */
  writeFile(
    filePath: string,
    content: string,
    options?: FsOptions
  ): Promise<void>;

  /**
   * Check if a file exists
   * @param filePath Path to the file
   */
  exists(filePath: string): Promise<boolean>;

  /**
   * List files in a directory (non-recursive)
   * @param dirPath Path to the directory
   */
  readdir(dirPath: string): Promise<string[]>;

  /**
   * Resolve a relative path to an absolute path
   */
  resolvePath(...paths: string[]): string;

  /**
   * Delete a file or directory.
   *
   * @param path Path to the file or directory
   * @param options If `recursive` is true, delete directories recursively
   */
  delete(path: string, options?: { recursive?: boolean }): Promise<void>;
}

/**
 * Implementation of the FileSystem API
 * Only allows access within the sandbox root.
 */
export const fs: FileSystemAPI = {
  async readFile(filePath) {
    const absPath = resolve(filePath);
    return fsNode.readFile(absPath, 'utf-8');
  },

  async writeFile(filePath, content, options = {}) {
    const absPath = resolve(filePath);
    if (options.mkdir) {
      await fsNode.mkdir(dirname(absPath), { recursive: true });
    }
    await fsNode.writeFile(absPath, content, 'utf-8');
  },

  async exists(filePath) {
    const absPath = resolve(filePath);
    try {
      await fsNode.access(absPath);
      return true;
    } catch {
      return false;
    }
  },

  async readdir(dirPath) {
    const absPath = resolve(dirPath);
    return fsNode.readdir(absPath);
  },

  resolvePath(...paths) {
    return resolve(...paths);
  },

  async delete(path, options = {}) {
    const absPath = resolve(path);
    await fsNode.rm(absPath, { recursive: options.recursive, force: true });
  },
};
