import fs from 'fs';
import path from 'path';
import { PluginHost } from './plugin';
import { VirtualFile } from './file';
import {
  COMPILER_PACKAGES,
  DEFAULT_BOOT_BUFFER_SIZE,
  DEFAULT_NPM_DIRNAME,
  DEFAULT_SUBPACKAGE_ROOT,
  GENERIC_NAME,
  HOST_COMPONENT_NAME,
  HOST_DIR,
  PLACEHOLDER_PAGE,
  PLUGIN_NAME,
  STUB_FILE,
  SUBPACKAGE_ENTRY_DIR,
  SUBPACKAGE_NPM_DIRNAME,
  WE_DEBUG_SCOPE
} from './constants';
import { belongsApp, belongsPage, getAbsolutePath, hitPageFilter, isInside, lookupPages, toPosix } from './utils';
import { IUIFile, IUIPlugin, discoverUIPlugins, generateUIFiles, getPluginPagePaths } from './ui';
import { collectNpmFilesWithNames } from './npm';
import { generateStub } from './stub';
import { IEntryRelocation, relocatePath, rewriteRequires } from './entry';
import { FilterOption, ICompilerOption, ICompilerPluginOption, IFile, ISubpackageOption } from './types';

export interface IResolvedSubpackage {
  root: string;
  bufferSize: number;
}

export interface IResolvedCompilerOption {
  baseDir: string;
  wxml: NonNullable<ICompilerOption['wxml']>;
  filter: FilterOption | FilterOption[];
  compName: string;
  compPath: string;
  entryFile: string;
  plugins: ICompilerPluginOption[];
  uiPlugins?: string[];
  autoDiscoverUIPlugins: boolean;
  npmDirname: string;
  projectDir: string;
  subpackage: IResolvedSubpackage | null;
}

const normalizeEntry = (entryFile: string) => toPosix(entryFile).replace(/^(?:\.\/|\/)+/, '');

export const getEntryDir = (entryFile: string) => path.posix.dirname(normalizeEntry(entryFile));

function resolveSubpackage(value?: boolean | ISubpackageOption): IResolvedSubpackage | null {
  if (!value) return null;
  const option: ISubpackageOption = value === true ? {} : value;
  const originalRoot = Object.prototype.hasOwnProperty.call(option, 'root') ? option.root : DEFAULT_SUBPACKAGE_ROOT;
  const root = toPosix(originalRoot || '').replace(/^(?:\.\/|\/)+/, '').replace(/\/+$/, '');
  const hasBufferSize = Object.prototype.hasOwnProperty.call(option, 'bufferSize');
  const bufferSize = hasBufferSize ? option.bufferSize : DEFAULT_BOOT_BUFFER_SIZE;
  if (!root || root.split('/').some(segment => segment === '.' || segment === '..')) {
    throw new Error(
      `[${PLUGIN_NAME}] subpackage root must be a relative directory inside baseDir, got "${originalRoot}"`
    );
  }
  if (!Number.isFinite(bufferSize) || (bufferSize as number) <= 0 || Math.floor(bufferSize as number) !== bufferSize) {
    throw new Error(`[${PLUGIN_NAME}] subpackage bufferSize must be a positive integer, got "${bufferSize}"`);
  }
  return {
    root,
    bufferSize: bufferSize as number
  };
}

export function resolveCompilerOption(options: ICompilerOption = {}): IResolvedCompilerOption {
  const baseDir = getAbsolutePath(options.baseDir || 'src');
  const rawCompPath = options.compPath || '@we-debug/miniprogram/index/index';
  let compPath = rawCompPath;
  let entryFile = options.entryFile || 'we-debug/index.js';
  const isModule = compPath.indexOf('@we-debug/core') === 0;
  const subpackage = resolveSubpackage(options.subpackage);

  if (!isModule && path.isAbsolute(compPath)) {
    compPath = toPosix(path.relative(baseDir, compPath));
  }
  if (path.isAbsolute(entryFile)) {
    entryFile = toPosix(path.relative(baseDir, entryFile));
  }
  if (subpackage) {
    if (getEntryDir(entryFile) === '.') {
      throw new Error(`[${PLUGIN_NAME}] subpackage mode requires entryFile to live in its own directory, got "${entryFile}"`);
    }
    if (!path.isAbsolute(rawCompPath) && !/^[./]/.test(rawCompPath)) {
      compPath = `/${subpackage.root}/${SUBPACKAGE_NPM_DIRNAME}/${rawCompPath}`;
    }
  }

  return {
    baseDir,
    wxml: options.wxml || (props => `<we-debug useCustomMask="{{${props.useCustomMask}}}" />`),
    filter: options.filter || '',
    compName: options.compName || 'we-debug',
    compPath,
    entryFile,
    plugins: options.plugins || [],
    uiPlugins: options.uiPlugins,
    autoDiscoverUIPlugins: options.autoDiscoverUIPlugins !== false,
    npmDirname: options.npmDirname || DEFAULT_NPM_DIRNAME,
    projectDir: getAbsolutePath(options.projectDir || process.cwd()),
    subpackage
  };
}

export const getEntryRequire = (entryFile: string) => `require('${entryFile}')`;

export const getStubRequire = () => `require('./${STUB_FILE}')`;

const hasComponentTag = (code: string, compName: string) => {
  const name = compName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`<${name}(?=[\\s/>])`).test(code);
};

function createRelocation(o: IResolvedCompilerOption): IEntryRelocation | null {
  if (!o.subpackage) return null;
  const rootDir = path.join(o.baseDir, o.subpackage.root);
  return {
    baseDir: o.baseDir,
    entryDir: path.join(o.baseDir, getEntryDir(o.entryFile)),
    targetDir: path.join(rootDir, SUBPACKAGE_ENTRY_DIR),
    mainNpmDir: path.join(o.baseDir, o.npmDirname),
    subNpmDir: path.join(rootDir, SUBPACKAGE_NPM_DIRNAME),
    packageNames: []
  };
}

/**
 * 单文件注入器，对每个文件执行与 @we-debug/gulp-tool 相同的处理
 */
export class Injector {
  readonly options: IResolvedCompilerOption;
  readonly relocation: IEntryRelocation | null;
  plugin = new PluginHost();
  pages: string[] = [];
  uiPlugins: IUIPlugin[] = [];
  subpackageNpmFiles: IUIFile[] = [];
  warnings: string[] = [];

  injectedPages: string[] = [];
  injectedAppJson = false;
  injectedAppScript = false;

  constructor(private rawOptions: ICompilerOption = {}) {
    this.options = resolveCompilerOption(rawOptions);
    this.relocation = createRelocation(this.options);
  }

  /** UI 插件产物所在的 npm 目录，分包模式下位于分包内 */
  get uiNpmDirname() {
    const { subpackage, npmDirname } = this.options;
    return subpackage ? `${subpackage.root}/${SUBPACKAGE_NPM_DIRNAME}` : npmDirname;
  }

  get hostDir() {
    const { subpackage } = this.options;
    return subpackage ? `${subpackage.root}/${HOST_DIR}` : HOST_DIR;
  }

  init(file?: IFile) {
    const { baseDir, plugins, subpackage } = this.options;
    const appJsonPath = path.join(baseDir, 'app.json');
    if (!fs.existsSync(appJsonPath)) {
      throw new Error(`[${PLUGIN_NAME}] app.json not found in ${baseDir}, please check baseDir`);
    }
    const appScriptPath = path.join(baseDir, 'app.js');
    if (fs.existsSync(appScriptPath)) {
      this.checkInjectionMode(fs.readFileSync(appScriptPath, 'utf-8'));
    }
    const lifecycleFile = file ||
      new VirtualFile({ base: baseDir, path: appJsonPath, contents: fs.readFileSync(appJsonPath) });

    this.plugin.execLifecycle('beforeInit', lifecycleFile);
    try {
      this.pages = lookupPages(baseDir);
    } catch (e) {
      throw new Error(`[${PLUGIN_NAME}] look up pages failed, please check your configure: ${e}`);
    }
    if (subpackage) {
      const appJson = JSON.parse(fs.readFileSync(appJsonPath, 'utf-8'));
      const lists = ([] as { root: string; pages: string[] }[]).concat(
        appJson.subpackages || [],
        appJson.subPackages || []
      );
      const existing = lists.filter(s => s.root.replace(/\/+$/, '') === subpackage.root)[0];
      if (existing && (existing.pages || []).indexOf(PLACEHOLDER_PAGE) === -1) {
        throw new Error(`[${PLUGIN_NAME}] subpackage root "${subpackage.root}" already exists in app.json`);
      }
      const rootDir = path.join(baseDir, subpackage.root);
      this.pages = this.pages.filter(p => !isInside(p, rootDir));
      this.checkMainNpm(baseDir);
    }
    const { projectDir, uiPlugins, autoDiscoverUIPlugins } = this.options;
    this.uiPlugins = discoverUIPlugins({ projectDir, uiPlugins, autoDiscoverUIPlugins });
    if (subpackage) {
      const collected = collectNpmFilesWithNames(this.getSubpackageNpmNames(), projectDir, this.uiNpmDirname);
      this.subpackageNpmFiles = collected.files;
      const packageNames = collected.names.concat(this.uiPlugins.map(plugin => plugin.name));
      (this.relocation as IEntryRelocation).packageNames = packageNames.filter(
        (name, index) => packageNames.indexOf(name) === index
      );
    }
    this.plugin.initPlugin(plugins, { ...this.rawOptions, baseDir, pages: this.pages, projectDir });
    this.plugin.execLifecycle('onInit', lifecycleFile);
  }

  adoptInitState(source: Injector) {
    this.pages = source.pages;
    this.uiPlugins = source.uiPlugins;
    this.subpackageNpmFiles = source.subpackageNpmFiles;
    if (this.relocation && source.relocation) {
      this.relocation.packageNames = source.relocation.packageNames;
    }
    this.plugin = source.plugin;
  }

  getUIFiles(): IUIFile[] {
    return generateUIFiles(this.uiPlugins, this.uiNpmDirname, this.hostDir);
  }

  /** 需要额外写出的全部文件：UI 插件文件，以及分包模式下的 npm 产物、占位页与启动桩 */
  getOutputFiles(): IUIFile[] {
    const files = this.getUIFiles();
    const { subpackage } = this.options;
    if (subpackage) {
      const root = subpackage.root;
      files.push(...this.getSubpackageNpmFiles());
      const placeholderRequires = this.uiPlugins.length
        ? [`require('../${HOST_DIR}/manifest.js');`]
        : [];
      placeholderRequires.push(`require('../${this.getSubpackageEntryPath()}');`, 'Page({});');
      files.push(
        {
          relative: `${root}/${PLACEHOLDER_PAGE}.js`,
          contents: Buffer.from(`${placeholderRequires.join('\n')}\n`)
        },
        { relative: `${root}/${PLACEHOLDER_PAGE}.json`, contents: Buffer.from('{}\n') },
        { relative: `${root}/${PLACEHOLDER_PAGE}.wxml`, contents: Buffer.from('<view></view>\n') },
        {
          relative: STUB_FILE,
          contents: Buffer.from(
            generateStub({
              entry: this.getSubpackageEntry(),
              manifest: this.uiPlugins.length ? `./${this.hostDir}/manifest.js` : undefined,
              bufferSize: subpackage.bufferSize
            })
          )
        }
      );
    }
    const seen: { [relative: string]: boolean } = {};
    return files.filter(f => (seen[f.relative] ? false : (seen[f.relative] = true)));
  }

  private getSubpackageNpmFiles(): IUIFile[] {
    if (!this.options.subpackage || !this.uiPlugins.length) return this.subpackageNpmFiles;
    const relative = `${this.uiNpmDirname}/${WE_DEBUG_SCOPE}miniprogram/index/index.json`;
    const source = this.subpackageNpmFiles.filter(file => file.relative === relative)[0];
    if (!source || !source.sourcePath) {
      throw new Error(
        `[${PLUGIN_NAME}] ${relative} not found; @we-debug/miniprogram must declare componentGenerics.${GENERIC_NAME}`
      );
    }
    return this.subpackageNpmFiles.map(file => {
      if (file.relative !== relative) return file;
      let json: any;
      try {
        json = JSON.parse(fs.readFileSync(source.sourcePath as string, 'utf-8'));
      } catch (e) {
        throw new Error(`[${PLUGIN_NAME}] parse ${source.sourcePath} failed: ${e}`);
      }
      if (!json.componentGenerics || !json.componentGenerics[GENERIC_NAME]) {
        throw new Error(
          `[${PLUGIN_NAME}] ${source.sourcePath} lacks componentGenerics.${GENERIC_NAME}`
        );
      }
      json.componentGenerics[GENERIC_NAME].default = `/${this.hostDir}/index`;
      return {
        relative: file.relative,
        contents: Buffer.from(JSON.stringify(json, null, 2))
      };
    });
  }

  /** 分包模式下入口目录内的文件输出到分包，其余文件位置不变 */
  resolveOutputPath(absPath: string) {
    return this.relocation ? relocatePath(this.relocation, absPath) : absPath;
  }

  checkMainNpm(dir: string) {
    if (!this.options.subpackage) return;
    const pkgDir = path.join(dir, this.options.npmDirname, '@we-debug', 'miniprogram');
    if (fs.existsSync(pkgDir)) {
      this.warn(`${toPosix(pkgDir)} exists in the main package, move @we-debug/* to devDependencies`);
    }
  }

  private warn(message: string) {
    if (this.warnings.indexOf(message) === -1) this.warnings.push(message);
  }

  private getSubpackageEntry() {
    const { subpackage } = this.options;
    return `./${(subpackage as IResolvedSubpackage).root}/${this.getSubpackageEntryPath()}`;
  }

  private getSubpackageEntryPath() {
    const { entryFile } = this.options;
    const withoutExt = normalizeEntry(entryFile).replace(/\.(js|ts)$/, '');
    const relative = path.posix.relative(getEntryDir(entryFile), withoutExt);
    return `${SUBPACKAGE_ENTRY_DIR}/${relative}.js`;
  }

  private getSubpackageNpmNames() {
    const names = [`${WE_DEBUG_SCOPE}miniprogram`];
    const pkgFile = path.join(this.options.projectDir, 'package.json');
    if (fs.existsSync(pkgFile)) {
      const pkg = JSON.parse(fs.readFileSync(pkgFile, 'utf-8'));
      Object.keys({ ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) }).forEach(name => {
        if (name.indexOf(WE_DEBUG_SCOPE) === 0 && COMPILER_PACKAGES.indexOf(name) === -1 && names.indexOf(name) === -1) {
          names.push(name);
        }
      });
    }
    return names;
  }

  private withGenericHost(wxml: string) {
    if (!this.uiPlugins.length || this.options.subpackage) return wxml;
    const name = this.options.compName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return wxml.replace(new RegExp(`<${name}(?=[\\s/>])`), `$& generic:${GENERIC_NAME}="${HOST_COMPONENT_NAME}"`);
  }

  transform(file: IFile) {
    if (file.isNull()) return file;

    switch (file.extname) {
      case '.wxml':
        this.parseWxml(file);
        break;
      case '.json':
        this.parseJson(file);
        break;
      case '.js':
        this.parseScript(file);
        break;
      default:
        break;
    }
    if (this.relocation) this.relocateEntryFile(file);
    return file;
  }

  private relocateEntryFile(file: IFile) {
    const r = this.relocation as IEntryRelocation;
    const isScript = file.extname === '.js' || file.extname === '.ts';
    const logical = path.join(this.options.baseDir, file.relative);
    if (!isInside(logical, r.entryDir)) {
      if (isScript) this.checkMainPackageRequire(file, logical);
      return;
    }
    if (isScript) file.contents = Buffer.from(rewriteRequires(r, logical, String(file.contents)));
    file.path = path.join(file.base, path.relative(this.options.baseDir, relocatePath(r, logical)));
  }

  private checkMainPackageRequire(file: IFile, logical: string) {
    const r = this.relocation as IEntryRelocation;
    if (isInside(logical, r.mainNpmDir) || isInside(logical, path.dirname(r.targetDir))) return;
    if (/['"/]@we-debug\//.test(String(file.contents))) {
      const relative = toPosix(path.relative(this.options.baseDir, logical));
      this.warn(`${relative} requires @we-debug/*, which puts we-debug back into the main package`);
    }
  }

  private parseWxml(file: IFile) {
    const { filter, wxml, compName } = this.options;
    this.plugin.execLifecycle('wxml', file);

    if (filter && hitPageFilter(filter, toPosix(file.path))) return;
    if (!belongsPage(file.path, this.pages)) return;

    this.plugin.execLifecycle('beforeInsertWxml', file);
    let code = String(file.contents);
    if (!hasComponentTag(code, compName)) {
      const injectWxml =
        typeof wxml === 'function' ? wxml({ useCustomMask: code.indexOf('<page-container') > -1 }) : wxml;
      code += this.withGenericHost(injectWxml);
      file.contents = Buffer.from(code);
      this.injectedPages.push(toPosix(path.relative(this.options.baseDir, file.path)).replace(/\.wxml$/, ''));
    } else if (this.uiPlugins.length && code.indexOf(`generic:${GENERIC_NAME}=`) === -1) {
      code = this.withGenericHost(code);
      file.contents = Buffer.from(code);
    }
    this.plugin.execLifecycle('afterInsertWxml', file);
  }

  private parseJson(file: IFile) {
    const { baseDir, compName, compPath, subpackage } = this.options;
    this.plugin.execLifecycle('json', file);

    if (!belongsApp(file.path, baseDir)) return;

    let json: any;
    try {
      json = JSON.parse(String(file.contents));
    } catch (e) {
      throw new Error(`[${PLUGIN_NAME}] parse ${file.path} failed: ${e}`);
    }
    json.usingComponents = json.usingComponents || {};
    json.usingComponents[compName] = compPath;
    if (this.uiPlugins.length && !subpackage) {
      json.usingComponents[HOST_COMPONENT_NAME] = `/${this.hostDir}/index`;
    }
    if (subpackage) {
      json.componentPlaceholder = json.componentPlaceholder || {};
      json.componentPlaceholder[compName] = 'view';
      this.addSubpackage(json, subpackage.root);
    } else if (this.uiPlugins.length) {
      json.pages = json.pages || [];
      getPluginPagePaths(this.uiPlugins, this.uiNpmDirname).forEach(p => {
        if (json.pages.indexOf(p) === -1) json.pages.push(p);
      });
    }
    file.contents = Buffer.from(JSON.stringify(json, null, 2));
    this.injectedAppJson = true;
  }

  private addSubpackage(json: any, root: string) {
    const key = json.subPackages && !json.subpackages ? 'subPackages' : 'subpackages';
    const list: { root: string; pages: string[] }[] = (json[key] = json[key] || []);
    const pages = [PLACEHOLDER_PAGE].concat(getPluginPagePaths(this.uiPlugins, SUBPACKAGE_NPM_DIRNAME));
    const existing = list.filter(s => s.root.replace(/\/+$/, '') === root)[0];
    if (existing && (existing.pages || []).indexOf(PLACEHOLDER_PAGE) === -1) {
      throw new Error(`[${PLUGIN_NAME}] subpackage root "${root}" already exists in app.json`);
    }
    if (existing) existing.pages = pages;
    else list.push({ root, pages });
  }

  private parseScript(file: IFile) {
    const { baseDir, entryFile, subpackage } = this.options;
    this.plugin.execLifecycle('script', file);

    if (!belongsApp(file.path, baseDir) && file.relative !== 'app.js') return;

    this.plugin.execLifecycle('beforeInsertScript', file);
    const code = String(file.contents);
    this.checkInjectionMode(code);
    let injectedCode = code;
    if (subpackage) {
      const stubRequire = getStubRequire();
      if (injectedCode.indexOf(stubRequire) === -1) injectedCode = `${stubRequire}\n${injectedCode}`;
    } else {
      const entryRequire = getEntryRequire(entryFile);
      if (this.uiPlugins.length) {
        const manifestRequire = `require('./${HOST_DIR}/manifest.js')`;
        if (injectedCode.indexOf(manifestRequire) === -1) {
          injectedCode = `${manifestRequire}\n${injectedCode}`;
        }
        if (injectedCode.indexOf(entryRequire) === -1) {
          injectedCode = injectedCode.replace(manifestRequire, `${manifestRequire}\n${entryRequire}`);
        }
      } else if (injectedCode.indexOf(entryRequire) === -1) {
        injectedCode = `${entryRequire}\n${injectedCode}`;
      }
    }
    if (injectedCode !== code) {
      file.contents = Buffer.from(injectedCode);
      this.injectedAppScript = true;
    }
    this.plugin.execLifecycle('afterInsertScript', file);
  }

  private checkInjectionMode(code: string) {
    const { entryFile, subpackage } = this.options;
    if (
      subpackage &&
      (code.indexOf(getEntryRequire(entryFile)) > -1 ||
        code.indexOf(`require('./${HOST_DIR}/manifest.js')`) > -1)
    ) {
      throw new Error(
        `[${PLUGIN_NAME}] app.js was injected without subpackage mode; inject from a clean build output instead`
      );
    }
    if (!subpackage && code.indexOf(getStubRequire()) > -1) {
      throw new Error(
        `[${PLUGIN_NAME}] app.js was injected in subpackage mode; inject from a clean build output instead`
      );
    }
  }
}
