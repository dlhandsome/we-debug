import fs from 'fs';
import path from 'path';
import { HOST_DIR, PLUGIN_NAME } from './constants';

const PANEL_CLASS = 'wedebug-panel';
import { toPosix } from './utils';

export interface IUIComponent {
  name: string;
  path: string;
  id: string;
  tag: string;
}

export interface IUIPlugin {
  name: string;
  miniprogramDir: string;
  components: IUIComponent[];
  pages: string[];
}

export interface IUIFile {
  /** 相对输出根目录的 posix 路径 */
  relative: string;
  contents?: Buffer;
  sourcePath?: string;
}

export interface IUIDiscoverOption {
  projectDir: string;
  uiPlugins?: string[];
  autoDiscoverUIPlugins: boolean;
}

const readJson = (file: string) => JSON.parse(fs.readFileSync(file, 'utf-8'));

function normalizeRelative(value: string): string {
  return toPosix(value)
    .replace(/^(?:\.\/|\/)+/, '')
    .replace(/\/+$/, '');
}

function normalizeDeclared(value: string, packageName: string): string {
  const normalized = normalizeRelative(value);
  if (normalized.split('/').indexOf('..') > -1) {
    throw new Error(`[${PLUGIN_NAME}] ${packageName}: declared path "${value}" contains ..`);
  }
  return normalized;
}

function findPackageDir(name: string, fromDir: string): string {
  let dir = fromDir;
  for (;;) {
    const candidate = path.join(dir, 'node_modules', name);
    if (fs.existsSync(path.join(candidate, 'package.json'))) return candidate;
    const parent = path.dirname(dir);
    if (parent === dir) return '';
    dir = parent;
  }
}

function getCandidateNames(option: IUIDiscoverOption): string[] {
  let names: string[] = [];
  if (option.uiPlugins) {
    names = option.uiPlugins;
  } else if (option.autoDiscoverUIPlugins) {
    const pkgFile = path.join(option.projectDir, 'package.json');
    if (fs.existsSync(pkgFile)) {
      const pkg = readJson(pkgFile);
      names = Object.keys({ ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) });
    }
  }
  return names.filter((name, index) => names.indexOf(name) === index);
}

export function discoverUIPlugins(option: IUIDiscoverOption): IUIPlugin[] {
  const explicit = !!option.uiPlugins;
  const plugins: IUIPlugin[] = [];
  let index = 0;

  getCandidateNames(option)
    .slice()
    .sort()
    .forEach(name => {
      const dir = findPackageDir(name, option.projectDir);
      if (!dir) {
        if (explicit) throw new Error(`[${PLUGIN_NAME}] UI plugin ${name} not found in node_modules`);
        return;
      }
      const pkg = readJson(path.join(dir, 'package.json'));
      if (!pkg.wedebug) {
        if (explicit) throw new Error(`[${PLUGIN_NAME}] ${name} has no "wedebug" field in package.json`);
        return;
      }
      const hasComponents = Object.keys(pkg.wedebug.components || {}).length > 0;
      const hasPages = (pkg.wedebug.pages || []).length > 0;
      if (!explicit && !hasComponents && !hasPages) return;

      const miniprogramDir = path.join(dir, pkg.miniprogram || '');
      const declared: { [name: string]: string } = pkg.wedebug.components || {};
      const components = Object.keys(declared).map(c => {
        const p = normalizeDeclared(declared[c], name);
        if (!fs.existsSync(path.join(miniprogramDir, `${p}.json`))) {
          throw new Error(`[${PLUGIN_NAME}] ${name}: component "${c}" not found at ${p}.json`);
        }
        const id = `c${index}`;
        const tag = `wdp-${index}-${c.toLowerCase().replace(/[^a-z0-9-]/g, '-')}`;
        index++;
        return { name: c, path: p, id, tag };
      });

      const pages: string[] = (pkg.wedebug.pages || []).map((p: string) => normalizeDeclared(p, name));
      pages.forEach(p => {
        if (!fs.existsSync(path.join(miniprogramDir, `${p}.js`))) {
          throw new Error(`[${PLUGIN_NAME}] ${name}: page "${p}" not found at ${p}.js`);
        }
      });

      plugins.push({ name, miniprogramDir, components, pages });
    });

  return plugins;
}

export function getPluginPagePaths(plugins: IUIPlugin[], npmDirname: string): string[] {
  const pages: string[] = [];
  const npmDir = normalizeRelative(npmDirname);
  plugins.forEach(p => p.pages.forEach(page => pages.push(`${npmDir}/${p.name}/${page}`)));
  return pages;
}

function walkFiles(dir: string, files: string[] = []) {
  fs.readdirSync(dir, { withFileTypes: true }).forEach(entry => {
    const abs = path.join(dir, entry.name);
    if (entry.isDirectory() && entry.name !== 'node_modules' && entry.name !== '.git') walkFiles(abs, files);
    else if (entry.isFile() && !/\.d\.ts$/.test(entry.name)) files.push(abs);
  });
  return files;
}

export function generateUIFiles(plugins: IUIPlugin[], npmDirname: string): IUIFile[] {
  if (!plugins.length) return [];
  npmDirname = normalizeRelative(npmDirname);

  const usingComponents: { [tag: string]: string } = {};
  const manifest: {
    npmDirname: string;
    packages: { [pkg: string]: { components: { [name: string]: string }; pages: string[] } };
  } = {
    npmDirname,
    packages: {}
  };
  const all: IUIComponent[] = [];

  plugins.forEach(p => {
    const components: { [name: string]: string } = {};
    p.components.forEach(c => {
      usingComponents[c.tag] = `/${npmDirname}/${p.name}/${c.path}`;
      components[c.name] = c.id;
      all.push(c);
    });
    manifest.packages[p.name] = { components, pages: p.pages };
  });

  const node = (c: IUIComponent, condition: string, props: string, className = '') =>
    `  <${c.tag}${className ? ` class="${className}"` : ''} wx:if="{{${condition}}}" props="{{${props}}}" data-id="${c.id}" bind:close="onClose" />`;
  const wxml = [`<block wx:if="{{mode === 'panel'}}">`]
    .concat(all.map(c => node(c, `active.componentId === '${c.id}'`, 'active.props', PANEL_CLASS)))
    .concat(['</block>', '<block wx:else>'])
    .concat(all.map(c => node(c, `overlays.${c.id}`, `overlays.${c.id}.props`)))
    .concat(['</block>', ''])
    .join('\n');

  const files: IUIFile[] = [
    {
      relative: `${HOST_DIR}/index.json`,
      contents: Buffer.from(JSON.stringify({ component: true, usingComponents }, null, 2))
    },
    { relative: `${HOST_DIR}/index.wxml`, contents: Buffer.from(wxml) },
    {
      relative: `${HOST_DIR}/index.wxss`,
      // 让面板组件的 height: 100% 能撑满调试面板内容区
      contents: Buffer.from(`.${PANEL_CLASS} { display: block; height: 100%; }\n`)
    },
    {
      relative: `${HOST_DIR}/index.js`,
      contents: Buffer.from(`Component({ behaviors: [require('@we-debug/miniprogram/host-behavior')] });\n`)
    },
    {
      relative: `${HOST_DIR}/manifest.js`,
      contents: Buffer.from(
        `require('@we-debug/miniprogram').registerUIManifest(${JSON.stringify(manifest, null, 2)});\n`
      )
    }
  ];

  plugins.forEach(p => {
    walkFiles(p.miniprogramDir).forEach(abs => {
      files.push({
        relative: toPosix(path.join(npmDirname, p.name, path.relative(p.miniprogramDir, abs))),
        sourcePath: abs
      });
    });
  });

  return files;
}
