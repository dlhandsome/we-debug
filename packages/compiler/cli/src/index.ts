import fs from 'fs';
import path from 'path';
import { Injector, getEntryRequire, resolveCompilerOption } from './injector';
import { VirtualFile } from './file';
import { DEFAULT_EXCLUDE_DIRS, PLUGIN_NAME, TRANSFORM_EXTNAMES } from './constants';
import { getAbsolutePath, hitExclude, toPosix } from './utils';
import { FilterOption, IInjectOption, IInjectResult } from './types';

export * from './types';
export { Injector, resolveCompilerOption } from './injector';
export { VirtualFile } from './file';
export { PluginHost } from './plugin';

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
  const dest = path.join(ctx.outDir, path.relative(ctx.baseDir, absPath));

  if (TRANSFORM_EXTNAMES.indexOf(path.extname(absPath)) === -1) {
    if (ctx.inPlace) return false;
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(absPath, dest);
    return true;
  }

  const raw = fs.readFileSync(absPath);
  const file = new VirtualFile({ base: ctx.baseDir, path: absPath, contents: raw });
  injector.transform(file);

  const contents = file.contents || raw;
  if (ctx.inPlace && contents.equals(raw)) return false;
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, contents);
  return true;
}

function isAlreadyInjected(baseDir: string, entryFile: string) {
  const appJs = path.join(baseDir, 'app.js');
  return fs.existsSync(appJs) && fs.readFileSync(appJs, 'utf-8').indexOf(getEntryRequire(entryFile)) > -1;
}

function build(ctx: IContext, options: IInjectOption): { result: IInjectResult; injector?: Injector } {
  const result: IInjectResult = {
    skipped: false,
    injectedPages: [],
    injectedAppJson: false,
    injectedAppScript: false,
    writtenFiles: 0
  };

  if (!fs.existsSync(ctx.baseDir)) {
    throw new Error(`[${PLUGIN_NAME}] baseDir not found: ${ctx.baseDir}`);
  }

  if (ctx.inPlace && !options.force && isAlreadyInjected(ctx.baseDir, resolveCompilerOption(options).entryFile)) {
    ctx.log(`${ctx.baseDir} has already been injected, skip. use --force to inject again`);
    return { result: { ...result, skipped: true } };
  }

  const injector = new Injector({ ...options, baseDir: ctx.baseDir });
  injector.init();

  // app.json 最后处理：与 gulp 中读取未注入的 app.json 行为保持一致（插件可能在处理 wxml 时读取它）
  const appJson = path.join(ctx.baseDir, 'app.json');
  const files = walk(ctx, ctx.baseDir).sort((a, b) => Number(a === appJson) - Number(b === appJson));
  files.forEach(f => {
    if (processFile(ctx, injector, f)) result.writtenFiles++;
  });

  result.injectedPages = injector.injectedPages;
  result.injectedAppJson = injector.injectedAppJson;
  result.injectedAppScript = injector.injectedAppScript;

  ctx.log(
    `injected ${result.injectedPages.length}/${injector.pages.length} pages, ` +
      `app.json: ${result.injectedAppJson}, app.js: ${result.injectedAppScript}, ` +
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
        const dest = path.join(ctx.outDir, path.relative(ctx.baseDir, abs));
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
