import path from 'path';
import { isInside, toPosix, toRequirePath } from './utils';

export interface IEntryRelocation {
  baseDir: string;
  entryDir: string;
  targetDir: string;
  mainNpmDir: string;
  subNpmDir: string;
  packageNames?: string[];
}

const SPECIFIER = /(\brequire\s*\(\s*|\bimport\s*\(\s*|\bfrom\s*|\bimport\s+)(['"])([^'"]+)\2/g;

export function relocatePath(r: IEntryRelocation, absPath: string) {
  return isInside(absPath, r.entryDir) ? path.join(r.targetDir, path.relative(r.entryDir, absPath)) : absPath;
}

function toSubNpm(r: IEntryRelocation, target: string) {
  if (!isInside(target, r.mainNpmDir)) return target;
  const relative = path.relative(r.mainNpmDir, target);
  const segments = relative.split(path.sep);
  const packageName = segments[0].charAt(0) === '@' ? segments.slice(0, 2).join('/') : segments[0];
  if (packageName.indexOf('@we-debug/') !== 0 && (r.packageNames || []).indexOf(packageName) === -1) return target;
  return path.join(r.subNpmDir, relative);
}

function rewriteSpecifier(r: IEntryRelocation, fromFile: string, spec: string) {
  if (spec.charAt(0) === '/') {
    return `/${toPosix(path.relative(r.baseDir, toSubNpm(r, path.join(r.baseDir, spec))))}`;
  }
  if (spec.charAt(0) !== '.') return spec;
  const target = path.resolve(path.dirname(fromFile), spec);
  if (isInside(target, r.entryDir)) return spec;
  return toRequirePath(path.dirname(relocatePath(r, fromFile)), toSubNpm(r, target));
}

/** 改写入口目录内文件的模块路径，使其搬到 targetDir 后仍指向原来的目标 */
export function rewriteRequires(r: IEntryRelocation, fromFile: string, code: string) {
  return code.replace(
    SPECIFIER,
    (_match, prefix: string, quote: string, spec: string) =>
      `${prefix}${quote}${rewriteSpecifier(r, fromFile, spec)}${quote}`
  );
}
