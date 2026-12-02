import fs from 'fs';
import path from 'path';
import { injectSync, watch } from './index';
import { DEFAULT_CONFIG_FILE, PLUGIN_NAME } from './constants';
import { IInjectOption } from './types';

const HELP = `
Usage: we-debug [inject] [options]

将 we-debug 注入小程序项目：app.json 注册全局组件、页面 wxml 追加组件、app.js 引入入口文件

Options:
  -b, --base-dir <dir>     小程序项目目录（含 app.json），默认 src
  -o, --out-dir <dir>      输出目录；不传则原地修改 base-dir
  -c, --config <file>      配置文件，默认读取当前目录下的 ${DEFAULT_CONFIG_FILE}（如存在）
      --entry-file <path>  we-debug 初始化文件，默认 we-debug/index.js
      --comp-name <name>   全局组件名，默认 we-debug
      --comp-path <path>   全局组件路径，默认 @we-debug/miniprogram/index/index
      --wxml <code>        追加到页面的 wxml 片段
      --filter <str>       跳过路径包含该字符串的页面，可重复
      --exclude <str>      跳过路径包含该字符串的文件（不处理也不拷贝），可重复
      --project-dir <dir>  package.json 与 node_modules 所在目录，默认当前目录
      --ui-plugin <name>   显式指定 UI 插件包名（指定后不再自动发现），可重复
      --no-ui-discover     不从依赖中自动发现 UI 插件
      --subpackage         把 we-debug 放进分包 we-debug-pkg 并异步加载，主包只保留启动桩
  -w, --watch              注入后持续监听 base-dir 变化（需要 --out-dir）
  -f, --force              原地模式下即使已注入也再次注入
  -s, --silent             不输出日志
  -v, --version            显示版本
  -h, --help               显示帮助
`;

interface IParsedArgs {
  options: IInjectOption;
  config?: string;
  watch: boolean;
  help: boolean;
  version: boolean;
}

const VALUE_FLAGS: { [flag: string]: keyof IInjectOption | 'config' } = {
  '-b': 'baseDir',
  '--base-dir': 'baseDir',
  '-o': 'outDir',
  '--out-dir': 'outDir',
  '-c': 'config',
  '--config': 'config',
  '--entry-file': 'entryFile',
  '--comp-name': 'compName',
  '--comp-path': 'compPath',
  '--wxml': 'wxml',
  '--filter': 'filter',
  '--exclude': 'exclude',
  '--project-dir': 'projectDir',
  '--ui-plugin': 'uiPlugins'
};

const LIST_KEYS = ['filter', 'exclude', 'uiPlugins'];

export function parseArgs(argv: string[]): IParsedArgs {
  const parsed: IParsedArgs = { options: {}, watch: false, help: false, version: false };
  const options: { [key: string]: any } = parsed.options;
  const args = argv.slice();

  if (args[0] === 'inject') args.shift();

  while (args.length) {
    const arg = args.shift() as string;
    const eq = arg.indexOf('=');
    const flag = arg.indexOf('--') === 0 && eq > -1 ? arg.slice(0, eq) : arg;
    const inlineValue = flag !== arg ? arg.slice(eq + 1) : undefined;

    if (VALUE_FLAGS[flag]) {
      const value = inlineValue !== undefined ? inlineValue : args.shift();
      if (value === undefined) throw new Error(`missing value for ${flag}`);
      const key = VALUE_FLAGS[flag];
      if (key === 'config') {
        parsed.config = value;
      } else if (LIST_KEYS.indexOf(key) > -1) {
        options[key] = (options[key] || []).concat(value);
      } else {
        options[key] = value;
      }
      continue;
    }

    switch (flag) {
      case '-w':
      case '--watch':
        parsed.watch = true;
        break;
      case '-f':
      case '--force':
        options.force = true;
        break;
      case '--subpackage':
        options.subpackage = true;
        break;
      case '--no-ui-discover':
        options.autoDiscoverUIPlugins = false;
        break;
      case '-s':
      case '--silent':
        options.silent = true;
        break;
      case '-h':
      case '--help':
        parsed.help = true;
        break;
      case '-v':
      case '--version':
        parsed.version = true;
        break;
      default:
        throw new Error(`unknown option: ${arg}`);
    }
  }
  return parsed;
}

export function loadConfig(configFile?: string): IInjectOption {
  const file = path.resolve(configFile || DEFAULT_CONFIG_FILE);
  if (!fs.existsSync(file)) {
    if (configFile) throw new Error(`config file not found: ${file}`);
    return {};
  }
  const mod = require(file);
  const config = mod && mod.__esModule ? mod.default : mod;
  return typeof config === 'function' ? config() : config || {};
}

export function run(argv: string[]) {
  try {
    const parsed = parseArgs(argv);

    if (parsed.help) {
      console.log(HELP);
      return;
    }
    if (parsed.version) {
      console.log(require('../package.json').version);
      return;
    }

    const options: IInjectOption = { ...loadConfig(parsed.config), ...parsed.options };
    if (parsed.watch) {
      watch(options);
    } else {
      injectSync(options);
    }
  } catch (e) {
    console.error(`[${PLUGIN_NAME}] ${e instanceof Error ? e.message : e}`);
    process.exitCode = 1;
  }
}
