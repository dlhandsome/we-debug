import fs from 'fs';
import path from 'path';
import { FilterOption, WechatMiniprogram } from './types';

/** 获取绝对路径 */
export const getAbsolutePath = (p: string, src?: string): string =>
  path.isAbsolute(p) ? p : path.resolve(src || process.cwd(), p);

export const toPosix = (p: string) => p.split(path.sep).join('/');

export function lookupPages(projectDir: string) {
  const appPath = path.join(projectDir, 'app.json');
  const appJson: WechatMiniprogram.IAppJson = JSON.parse(fs.readFileSync(appPath, 'utf-8'));
  const subpackages = appJson.subpackages || appJson.subPackages || [];
  const pages = (appJson.pages || []).map(p => path.resolve(projectDir, p));

  subpackages.forEach(sub => {
    sub.pages.forEach(p => {
      pages.push(path.resolve(projectDir, sub.root, p));
    });
  });

  return pages;
}

export function belongsPage(fullPath: string, pages: string[] = []) {
  const file = path.parse(fullPath);
  return pages.indexOf(path.join(file.dir, file.name)) > -1;
}

export function belongsApp(fullPath: string, projectDir: string) {
  const file = path.parse(fullPath);
  return path.join(projectDir, 'app') === path.join(file.dir, file.name);
}

/** 与 gulp-tool 的 filter 语义一致：function 返回 false 表示命中 */
export function hitPageFilter(filter: FilterOption | FilterOption[], pathStr: string) {
  const list = Array.isArray(filter) ? filter : [filter];
  return list.some(
    item =>
      (typeof item === 'function' && !item(pathStr)) ||
      (typeof item === 'string' && !!item && pathStr.indexOf(item) >= 0) ||
      (item instanceof RegExp && item.test(pathStr))
  );
}

/** exclude 语义：function 返回 true 表示命中 */
export function hitExclude(exclude: FilterOption[], relativePosix: string) {
  return exclude.some(
    item =>
      (typeof item === 'function' && !!item(relativePosix)) ||
      (typeof item === 'string' && !!item && relativePosix.indexOf(item) >= 0) ||
      (item instanceof RegExp && item.test(relativePosix))
  );
}
