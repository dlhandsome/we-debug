import fs from 'fs';
import path from 'path';
import { PluginHost } from './plugin';
import { VirtualFile } from './file';
import { DEFAULT_NPM_DIRNAME, GENERIC_NAME, HOST_COMPONENT_NAME, HOST_DIR, PLUGIN_NAME } from './constants';
import { belongsApp, belongsPage, getAbsolutePath, hitPageFilter, lookupPages, toPosix } from './utils';
import { IUIFile, IUIPlugin, discoverUIPlugins, generateUIFiles, getPluginPagePaths } from './ui';
import { FilterOption, ICompilerOption, ICompilerPluginOption, IFile } from './types';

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
}

export function resolveCompilerOption(options: ICompilerOption = {}): IResolvedCompilerOption {
  const baseDir = getAbsolutePath(options.baseDir || 'src');
  let compPath = options.compPath || '@we-debug/miniprogram/index/index';
  let entryFile = options.entryFile || 'we-debug/index.js';
  const isModule = compPath.indexOf('@we-debug/core') === 0;

  if (!isModule && path.isAbsolute(compPath)) {
    compPath = toPosix(path.relative(baseDir, compPath));
  }
  if (path.isAbsolute(entryFile)) {
    entryFile = toPosix(path.relative(baseDir, entryFile));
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
    projectDir: getAbsolutePath(options.projectDir || process.cwd())
  };
}

export const getEntryRequire = (entryFile: string) => `require('${entryFile}')`;

const hasComponentTag = (code: string, compName: string) => {
  const name = compName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`<${name}(?=[\\s/>])`).test(code);
};

/**
 * 单文件注入器，对每个文件执行与 @we-debug/gulp-tool 相同的处理
 */
export class Injector {
  readonly options: IResolvedCompilerOption;
  plugin = new PluginHost();
  pages: string[] = [];
  uiPlugins: IUIPlugin[] = [];

  injectedPages: string[] = [];
  injectedAppJson = false;
  injectedAppScript = false;

  constructor(private rawOptions: ICompilerOption = {}) {
    this.options = resolveCompilerOption(rawOptions);
  }

  init(file?: IFile) {
    const { baseDir, plugins } = this.options;
    const appJsonPath = path.join(baseDir, 'app.json');
    if (!fs.existsSync(appJsonPath)) {
      throw new Error(`[${PLUGIN_NAME}] app.json not found in ${baseDir}, please check baseDir`);
    }
    const lifecycleFile = file ||
      new VirtualFile({ base: baseDir, path: appJsonPath, contents: fs.readFileSync(appJsonPath) });

    this.plugin.execLifecycle('beforeInit', lifecycleFile);
    try {
      this.pages = lookupPages(baseDir);
    } catch (e) {
      throw new Error(`[${PLUGIN_NAME}] look up pages failed, please check your configure: ${e}`);
    }
    const { projectDir, uiPlugins, autoDiscoverUIPlugins } = this.options;
    this.uiPlugins = discoverUIPlugins({ projectDir, uiPlugins, autoDiscoverUIPlugins });
    this.plugin.initPlugin(plugins, { ...this.rawOptions, baseDir, pages: this.pages, projectDir });
    this.plugin.execLifecycle('onInit', lifecycleFile);
  }

  adoptInitState(source: Injector) {
    this.pages = source.pages;
    this.uiPlugins = source.uiPlugins;
    this.plugin = source.plugin;
  }

  getUIFiles(): IUIFile[] {
    return generateUIFiles(this.uiPlugins, this.options.npmDirname);
  }

  private withGenericHost(wxml: string) {
    if (!this.uiPlugins.length) return wxml;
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
    return file;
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
    const { baseDir, compName, compPath } = this.options;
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
    if (this.uiPlugins.length) {
      json.usingComponents[HOST_COMPONENT_NAME] = `/${HOST_DIR}/index`;
      json.pages = json.pages || [];
      getPluginPagePaths(this.uiPlugins, this.options.npmDirname).forEach(p => {
        if (json.pages.indexOf(p) === -1) json.pages.push(p);
      });
    }
    file.contents = Buffer.from(JSON.stringify(json, null, 2));
    this.injectedAppJson = true;
  }

  private parseScript(file: IFile) {
    const { baseDir, entryFile } = this.options;
    this.plugin.execLifecycle('script', file);

    if (!belongsApp(file.path, baseDir) && file.relative !== 'app.js') return;

    this.plugin.execLifecycle('beforeInsertScript', file);
    const code = String(file.contents);
    const entryRequire = getEntryRequire(entryFile);
    let injectedCode = code;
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
    if (injectedCode !== code) {
      file.contents = Buffer.from(injectedCode);
      this.injectedAppScript = true;
    }
    this.plugin.execLifecycle('afterInsertScript', file);
  }
}
