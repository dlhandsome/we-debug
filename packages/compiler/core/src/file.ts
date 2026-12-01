import path from 'path';
import { IFile } from './types';

export class VirtualFile implements IFile {
  cwd: string;
  base: string;
  path: string;
  contents: Buffer | null;

  constructor(options: { cwd?: string; base: string; path: string; contents: Buffer | null }) {
    this.cwd = options.cwd || process.cwd();
    this.base = options.base;
    this.path = options.path;
    this.contents = options.contents;
  }

  get relative() {
    return path.relative(this.base, this.path);
  }

  get dirname() {
    return path.dirname(this.path);
  }

  get basename() {
    return path.basename(this.path);
  }

  get stem() {
    return path.basename(this.path, this.extname);
  }

  get extname() {
    return path.extname(this.path);
  }

  isNull() {
    return this.contents === null;
  }

  isBuffer() {
    return Buffer.isBuffer(this.contents);
  }

  isDirectory() {
    return false;
  }
}
