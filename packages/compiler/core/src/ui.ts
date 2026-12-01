import fs from 'fs';
import path from 'path';
import { HOST_DIR, PLUGIN_NAME } from './constants';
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
  if (option.uiPlugins) return option.uiPlugins;
  if (!option.autoDiscoverUIPlugins) return [];
  const pkgFile = path.join(option.projectDir, 'package.json');
  if (!fs.existsSync(pkgFile)) return [];
  const pkg = readJson(pkgFile);
  return Object.keys({ ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) });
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

      const miniprogramDir = path.join(dir, pkg.miniprogram || '');
      const declared: { [name: string]: string } = pkg.wedebug.components || {};
      const components = Object.keys(declared).map(c => {
        const p = declared[c];
        if (!fs.existsSync(path.join(miniprogramDir, `${p}.json`))) {
          throw new Error(`[${PLUGIN_NAME}] ${name}: component "${c}" not found at ${p}.json`);
        }
        const id = `c${index}`;
        const tag = `wdp-${index}-${c.toLowerCase().replace(/[^a-z0-9-]/g, '-')}`;
        index++;
        return { name: c, path: p, id, tag };
      });

      const pages: string[] = pkg.wedebug.pages || [];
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
  plugins.forEach(p => p.pages.forEach(page => pages.push(`${npmDirname}/${p.name}/${page}`)));
  return pages;
}

function walkFiles(dir: string, files: string[] = []) {
  fs.readdirSync(dir, { withFileTypes: true }).forEach(entry => {
    const abs = path.join(dir, entry.name);
    if (entry.isDirectory()) walkFiles(abs, files);
    else if (entry.isFile() && !/\.d\.ts$/.test(entry.name)) files.push(abs);
  });
  return files;
}

export function generateUIFiles(plugins: IUIPlugin[], npmDirname: string): IUIFile[] {
  if (!plugins.length) return [];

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

  const node = (c: IUIComponent, condition: string, props: string) =>
    `  <${c.tag} wx:if="{{${condition}}}" props="{{${props}}}" data-id="${c.id}" bind:close="onClose" />`;
  const wxml = [`<block wx:if="{{mode === 'panel'}}">`]
    .concat(all.map(c => node(c, `active.componentId === '${c.id}'`, 'active.props')))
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
