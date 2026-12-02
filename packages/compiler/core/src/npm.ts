import fs from 'fs';
import path from 'path';
import { PLUGIN_NAME } from './constants';
import { IUIFile } from './ui';
import { findPackageDir, toPosix, walkFiles } from './utils';

const SKIP_FILE = /\.(d\.ts|map|less)$/;

/**
 * 从 node_modules 收集 npm 包及其 dependencies 的小程序产物，输出到 npmDirname/<包名>/
 */
export function collectNpmFiles(names: string[], fromDir: string, npmDirname: string): IUIFile[] {
  const files: IUIFile[] = [];
  const visited: { [name: string]: true } = {};

  const visit = (name: string, from: string) => {
    if (visited[name]) return;
    visited[name] = true;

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
    walkFiles(srcDir, SKIP_FILE).forEach(abs => {
      files.push({ relative: `${destDir}/${toPosix(path.relative(srcDir, abs))}`, sourcePath: abs });
    });
    if (!pkg.miniprogram) {
      const mainRel = toPosix(path.relative(srcDir, path.join(dir, main))).replace(/\.js$/, '');
      if (mainRel !== 'index') {
        files.push({
          relative: `${destDir}/index.js`,
          contents: Buffer.from(`module.exports = require('./${mainRel}');\n`)
        });
      }
    }

    Object.keys(pkg.dependencies || {}).forEach(dep => visit(dep, dir));
  };

  names.forEach(name => visit(name, fromDir));
  return files;
}
