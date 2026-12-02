import fs from 'fs';
import path from 'path';
import {
  DEFAULT_NPM_DIRNAME,
  FilterOption,
  HOST_DIR,
  ICompilerOption,
  IResolvedCompilerOption,
  Injector,
  STUB_FILE,
  VirtualFile,
  TRANSFORM_EXTNAMES,
  discoverUIPlugins,
  getAbsolutePath,
  getEntryRequire,
  getStubRequire,
  hitExclude,
  resolveCompilerOption,
  toPosix
} from '@we-debug/compiler-core';
import { DEFAULT_EXCLUDE_DIRS, PLUGIN_NAME } from './constants';
import { IInjectOption, IInjectResult } from './types';

export * from '@we-debug/compiler-core';
export * from './types';

interface IContext {
  baseDir: string;
  outDir: string;
  inPlace: boolean;
  exclude: FilterOption[];
  log: (msg: string) => void;
}

function createContext(options: IInjectOption): IContext {
  const baseDir = getAbsolutePath(options.baseDir || 'src');
  const outDir = options.outDir ? getAbsolutePath(options.outDir) : baseDir;
  const exclude = options.exclude ? ([] as FilterOption[]).concat(options.exclude) : [];
  return {
    baseDir,
    outDir,
    inPlace: outDir === baseDir,
    exclude,
    log: options.silent ? () => {} : (msg: string) => console.log(`[${PLUGIN_NAME}] ${msg}`)
  };
}

function isExcluded(ctx: IContext, absPath: string) {
  if (!ctx.inPlace && (absPath === ctx.outDir || absPath.indexOf(ctx.outDir + path.sep) === 0)) return true;
  const relative = toPosix(path.relative(ctx.baseDir, absPath));
  if (relative.split('/').some(seg => DEFAULT_EXCLUDE_DIRS.indexOf(seg) > -1)) return true;
  return hitExclude(ctx.exclude, relative);
}

function walk(ctx: IContext, dir: string, files: string[] = []) {
  fs.readdirSync(dir, { withFileTypes: true }).forEach(entry => {
    const abs = path.join(dir, entry.name);
    if (isExcluded(ctx, abs)) return;
    if (entry.isDirectory()) {
      walk(ctx, abs, files);
    } else if (entry.isFile()) {
      files.push(abs);
    }
  });
  return files;
}

/** 处理单个源文件，返回是否写入了目标文件 */
function processFile(ctx: IContext, injector: Injector, absPath: string) {
  if (TRANSFORM_EXTNAMES.indexOf(path.extname(absPath)) === -1) {
    const target = injector.resolveOutputPath(absPath);
    if (ctx.inPlace && target === absPath) return false;
    const dest = path.join(ctx.outDir, path.relative(ctx.baseDir, target));
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(absPath, dest);
    if (ctx.inPlace) fs.rmSync(absPath);
    return true;
  }

  const raw = fs.readFileSync(absPath);
  const file = new VirtualFile({ base: ctx.baseDir, path: absPath, contents: raw });
  injector.transform(file);

  const contents = file.contents || raw;
  const moved = file.path !== absPath;
  if (ctx.inPlace && !moved && contents.equals(raw)) return false;
  const dest = path.join(ctx.outDir, path.relative(ctx.baseDir, file.path));
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, contents);
  if (ctx.inPlace && moved) fs.rmSync(absPath);
  return true;
}

function createInjector(ctx: IContext, options: IInjectOption) {
  const injectorOptions: ICompilerOption = { ...options, baseDir: ctx.baseDir, npmDirname: DEFAULT_NPM_DIRNAME };
  const injector = new Injector(injectorOptions);
  injector.init();
  return injector;
}

function writeOutputFiles(ctx: IContext, injector: Injector) {
  const files = injector.getOutputFiles();
  files.forEach(f => {
    const dest = path.join(ctx.outDir, f.relative);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    if (f.sourcePath) {
      fs.copyFileSync(f.sourcePath, dest);
    } else {
      fs.writeFileSync(dest, f.contents as Buffer);
    }
  });
  return files.length;
}

function isAlreadyInjected(baseDir: string, resolved: IResolvedCompilerOption, needsManifest: boolean) {
  const appJs = path.join(baseDir, 'app.js');
  if (!fs.existsSync(appJs)) return false;
  const code = fs.readFileSync(appJs, 'utf-8');
  if (resolved.subpackage) {
    if (code.indexOf(getStubRequire()) === -1) return false;
    if (!needsManifest) return true;
    const stub = path.join(baseDir, STUB_FILE);
    return fs.existsSync(stub) && fs.readFileSync(stub, 'utf-8').indexOf(`/${HOST_DIR}/manifest.js`) > -1;
  }
  if (code.indexOf(getEntryRequire(resolved.entryFile)) === -1) return false;
  return !needsManifest || code.indexOf(`require('./${HOST_DIR}/manifest.js')`) > -1;
}

function build(ctx: IContext, options: IInjectOption): { result: IInjectResult; injector?: Injector } {
  const result: IInjectResult = {
    skipped: false,
    injectedPages: [],
    injectedAppJson: false,
    injectedAppScript: false,
    writtenFiles: 0,
    warnings: []
  };

  if (!fs.existsSync(ctx.baseDir)) {
    throw new Error(`[${PLUGIN_NAME}] baseDir not found: ${ctx.baseDir}`);
  }

  const resolved = resolveCompilerOption(options);
  const uiPlugins = discoverUIPlugins({
    projectDir: resolved.projectDir,
    uiPlugins: resolved.uiPlugins,
    autoDiscoverUIPlugins: resolved.autoDiscoverUIPlugins
  });
  if (ctx.inPlace && !options.force && isAlreadyInjected(ctx.baseDir, resolved, uiPlugins.length > 0)) {
    ctx.log(`${ctx.baseDir} has already been injected, skip. use --force to inject again`);
    return { result: { ...result, skipped: true } };
  }

  const injector = createInjector(ctx, options);

  // app.json 最后处理：与 gulp 中读取未注入的 app.json 行为保持一致（插件可能在处理 wxml 时读取它）
  const appJson = path.join(ctx.baseDir, 'app.json');
  const files = walk(ctx, ctx.baseDir).sort((a, b) => Number(a === appJson) - Number(b === appJson));
  files.forEach(f => {
    if (processFile(ctx, injector, f)) result.writtenFiles++;
  });
  result.writtenFiles += writeOutputFiles(ctx, injector);

  if (!ctx.inPlace) injector.checkMainNpm(ctx.outDir);
  result.warnings = injector.warnings;
  injector.warnings.forEach(w => ctx.log(`warning: ${w}`));
  result.injectedPages = injector.injectedPages;
  result.injectedAppJson = injector.injectedAppJson;
  result.injectedAppScript = injector.injectedAppScript;

  ctx.log(
    `injected ${result.injectedPages.length}/${injector.pages.length} pages, ` +
      `app.json: ${result.injectedAppJson}, app.js: ${result.injectedAppScript}, ` +
      `ui plugins: ${injector.uiPlugins.length}, ` +
      `${result.writtenFiles} files written to ${ctx.outDir}`
  );
  return { result, injector };
}

/**
 * 将 we-debug 注入小程序项目
 * - 传入 outDir：把 baseDir 整体输出到 outDir 并注入，源码不变
 * - 不传 outDir：原地修改 baseDir（通常用于构建产物目录）
 */
export function injectSync(options: IInjectOption = {}): IInjectResult {
  return build(createContext(options), options).result;
}

export function inject(options: IInjectOption = {}): Promise<IInjectResult> {
  return new Promise(resolve => resolve(injectSync(options)));
}

export interface IWatcher {
  close(): void;
}

function watchTree(dir: string, onChange: (absPath: string) => void): IWatcher {
  try {
    const watcher = fs.watch(dir, { recursive: true }, (_event, filename) => {
      if (filename) onChange(path.join(dir, filename.toString()));
    });
    return { close: () => watcher.close() };
  } catch (e) {
    // 部分平台（如低版本 Node 的 Linux）不支持 recursive，退化为逐目录监听
    const watchers: { [dir: string]: fs.FSWatcher } = {};
    const add = (d: string) => {
      if (watchers[d] || path.basename(d) === 'node_modules') return;
      watchers[d] = fs.watch(d, (_event, filename) => {
        if (!filename) return;
        const abs = path.join(d, filename.toString());
        if (fs.existsSync(abs) && fs.statSync(abs).isDirectory()) add(abs);
        onChange(abs);
      });
      fs.readdirSync(d, { withFileTypes: true }).forEach(entry => {
        if (entry.isDirectory()) add(path.join(d, entry.name));
      });
    };
    add(dir);
    return { close: () => Object.keys(watchers).forEach(k => watchers[k].close()) };
  }
}

/**
 * 先完整注入一次，然后监听 baseDir 的变化增量输出到 outDir
 */
export function watch(options: IInjectOption = {}): IWatcher {
  const ctx = createContext(options);
  if (ctx.inPlace) {
    throw new Error(`[${PLUGIN_NAME}] watch mode requires an outDir different from baseDir`);
  }

  let injector = build(ctx, options).injector as Injector;

  const appJson = path.join(ctx.baseDir, 'app.json');
  const pending: { [file: string]: true } = {};
  let timer: NodeJS.Timeout | null = null;

  const flush = () => {
    timer = null;
    const changed = Object.keys(pending);
    changed.forEach(f => delete pending[f]);

    try {
      // app.json 变化可能影响页面列表，直接全量重建
      if (changed.indexOf(appJson) > -1) {
        injector = build(ctx, options).injector as Injector;
        return;
      }

      changed.forEach(abs => {
        const dest = path.join(ctx.outDir, path.relative(ctx.baseDir, injector.resolveOutputPath(abs)));
        if (!fs.existsSync(abs)) {
          fs.rmSync(dest, { recursive: true, force: true });
          ctx.log(`removed ${toPosix(path.relative(ctx.baseDir, abs))}`);
        } else if (fs.statSync(abs).isFile()) {
          processFile(ctx, injector, abs);
          ctx.log(`updated ${toPosix(path.relative(ctx.baseDir, abs))}`);
        }
      });
    } catch (e) {
      console.error(`[${PLUGIN_NAME}]`, e);
    }
  };

  const watcher = watchTree(ctx.baseDir, abs => {
    if (isExcluded(ctx, abs)) return;
    pending[abs] = true;
    if (!timer) timer = setTimeout(flush, 100);
  });

  ctx.log(`watching ${ctx.baseDir}`);
  return {
    close() {
      if (timer) clearTimeout(timer);
      watcher.close();
    }
  };
}
