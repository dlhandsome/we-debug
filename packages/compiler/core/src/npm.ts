import fs from 'fs';
import path from 'path';
import { PLUGIN_NAME } from './constants';
import { IUIFile } from './ui';
import { findPackageDir, toPosix, walkFiles } from './utils';

const SKIP_FILE = /\.(d\.ts|map|less)$/;

export interface ICollectedNpmFiles {
  files: IUIFile[];
  names: string[];
}

/**
 * 从 node_modules 收集 npm 包及其 dependencies 的小程序产物，输出到 npmDirname/<包名>/
 */
export function collectNpmFilesWithNames(
  names: string[],
  fromDir: string,
  npmDirname: string
): ICollectedNpmFiles {
  const files: IUIFile[] = [];
  const visited: { [name: string]: true } = {};
  const collectedNames: string[] = [];

  const visit = (name: string, from: string) => {
    if (visited[name]) return;
    visited[name] = true;
    collectedNames.push(name);

    const dir = findPackageDir(name, from);
    if (!dir) throw new Error(`[${PLUGIN_NAME}] npm package ${name} not found in node_modules`);
    const pkg = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf-8'));
    const main = pkg.main || 'index.js';
    const srcDir = path.join(dir, pkg.miniprogram || path.dirname(main));
    if (!fs.existsSync(srcDir)) {
      throw new Error(
        `[${PLUGIN_NAME}] ${name}: ${toPosix(path.relative(dir, srcDir))} not found, build the package first`
      );
    }

    const destDir = `${npmDirname}/${name}`;
    const mainRel = pkg.miniprogram
      ? ''
      : toPosix(path.relative(srcDir, path.join(dir, main))).replace(/\.js$/, '');
    const needsMainShim = !pkg.miniprogram && mainRel !== 'index';
    walkFiles(srcDir, SKIP_FILE).forEach(abs => {
      const relative = toPosix(path.relative(srcDir, abs));
      if (needsMainShim && relative === 'index.js') return;
      files.push({ relative: `${destDir}/${relative}`, sourcePath: abs });
    });
    if (needsMainShim) {
      files.push({
        relative: `${destDir}/index.js`,
        contents: Buffer.from(`module.exports = require('./${mainRel}');\n`)
      });
    }

    Object.keys(pkg.dependencies || {}).forEach(dep => visit(dep, dir));
  };

  names.forEach(name => visit(name, fromDir));
  return { files, names: collectedNames };
}

export function collectNpmFiles(names: string[], fromDir: string, npmDirname: string): IUIFile[] {
  return collectNpmFilesWithNames(names, fromDir, npmDirname).files;
}
