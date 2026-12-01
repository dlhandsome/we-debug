import fs from 'fs';
import path from 'path';
import { PluginHost } from './plugin';
import { VirtualFile } from './file';
import { PLUGIN_NAME } from './constants';
import { belongsApp, belongsPage, getAbsolutePath, hitPageFilter, lookupPages, toPosix } from './utils';
import { FilterOption, ICompilerOption, ICompilerPluginOption, IFile } from './types';

export interface IResolvedCompilerOption {
  baseDir: string;
  wxml: NonNullable<ICompilerOption['wxml']>;
  filter: FilterOption | FilterOption[];
  compName: string;
  compPath: string;
  entryFile: string;
  plugins: ICompilerPluginOption[];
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
    plugins: options.plugins || []
  };
}

export const getEntryRequire = (entryFile: string) => `require('${entryFile}')`;

/**
 * 单文件注入器，对每个文件执行与 @we-debug/gulp-tool 相同的处理
 */
export class Injector {
  readonly options: IResolvedCompilerOption;
  readonly plugin = new PluginHost();
  pages: string[] = [];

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

    try {
      this.pages = lookupPages(baseDir);
    } catch (e) {
      throw new Error(`[${PLUGIN_NAME}] look up pages failed, please check your configure: ${e}`);
    }
    this.plugin.initPlugin(plugins, { ...this.rawOptions, baseDir, pages: this.pages });
    this.plugin.execLifecycle('beforeInit', lifecycleFile);
    this.plugin.execLifecycle('onInit', lifecycleFile);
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
    if (code.indexOf(`<${compName}`) === -1) {
      code += typeof wxml === 'function' ? wxml({ useCustomMask: code.indexOf('<page-container') > -1 }) : wxml;
      file.contents = Buffer.from(code);
      this.injectedPages.push(toPosix(path.relative(this.options.baseDir, file.path)).replace(/\.wxml$/, ''));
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
    file.contents = Buffer.from(JSON.stringify(json, null, 2));
    this.injectedAppJson = true;
  }

  private parseScript(file: IFile) {
    const { baseDir, entryFile } = this.options;
    this.plugin.execLifecycle('script', file);

    if (!belongsApp(file.path, baseDir) && file.relative !== 'app.js') return;

    this.plugin.execLifecycle('beforeInsertScript', file);
    const code = String(file.contents);
    const requireCode = getEntryRequire(entryFile);
    if (code.indexOf(requireCode) === -1) {
      file.contents = Buffer.from(`${requireCode}\n${code}`);
      this.injectedAppScript = true;
    }
    this.plugin.execLifecycle('afterInsertScript', file);
  }
}
