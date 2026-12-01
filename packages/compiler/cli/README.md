# @we-debug/cli

不依赖 gulp 的 we-debug 全局组件注入工具，支持 Node API 和命令行两种用法。

注入内容与 [`@we-debug/gulp-tool`](../gulp-tool) 完全一致：

- `app.json` 中声明全局组件
- 解析所有小程序页面（含分包），在页面 wxml 末尾追加组件 wxml 代码
- `app.js` 头部注入 `we-debug` 初始化文件的 `require`

配置项和插件机制也与 gulp-tool 相同，gulp-tool 的插件可以直接复用。

## 安装

```
npm install @we-debug/cli -D
```

## 两种工作模式

- **输出模式**（传 `outDir`）：把 `baseDir` 整体输出到 `outDir` 并注入，源码不变。支持 `--watch` 增量更新。
- **原地模式**（不传 `outDir`）：直接修改 `baseDir` 中需要注入的文件，适合在构建完成后处理产物目录。如果检测到 `app.js` 已经注入过会自动跳过，可用 `--force` 强制执行。

## 命令行

```bash
# 构建完成后，原地注入 dist
npx we-debug inject --base-dir dist --entry-file ./utils/we-debug/index

# 从 src 输出注入后的项目到 dist，并持续监听
npx we-debug inject -b src -o dist -w

# 使用配置文件（默认读取当前目录下的 wedebug.config.js）
npx we-debug inject -c wedebug.config.js
```

命令行参数会覆盖配置文件中的同名配置，完整参数见 `npx we-debug --help`。

**wedebug.config.js**

```javascript
module.exports = {
  baseDir: 'dist',
  entryFile: './utils/we-debug/index',
  compPath: '@we-debug/miniprogram/index/index',
  wxml: '<we-debug useCustomMask="{{true}}" />',
  plugins: [
    {
      package: require('wedebug-gulp-xxx'),
      options: {
        // 插件配置项，由插件自行定义
      }
    }
  ]
};
```

配置文件也可以导出一个返回配置对象的函数。

## Node API

```javascript
const { inject, injectSync, watch } = require('@we-debug/cli');

// 返回 Promise<IInjectResult>
await inject({ baseDir: 'dist' });

// 同步版本
const result = injectSync({ baseDir: 'src', outDir: 'dist' });
// => { skipped, injectedPages, injectedAppJson, injectedAppScript, writtenFiles }

// 先全量注入，再监听 src 增量输出到 dist
const watcher = watch({ baseDir: 'src', outDir: 'dist' });
watcher.close();
```

如果你已有自己的构建流程，只想处理单个文件，可以直接使用 `Injector`：

```javascript
const { Injector, VirtualFile } = require('@we-debug/cli');

const injector = new Injector({ baseDir: 'src' });
injector.init();

const file = new VirtualFile({ base: injector.options.baseDir, path: absPath, contents: buffer });
injector.transform(file);
// file.contents 即为注入后的内容
```

## 配置项

参数 | 说明 | 类型 | 默认值
-|-|-|-
baseDir | 小程序项目目录（含 `app.json`） | `string` | `src`
outDir | 输出目录，不传则原地修改 `baseDir` | `string` | -
wxml | 追加到页面的 wxml 片段 | `string` `(props: { useCustomMask }) => string` | `<we-debug useCustomMask="{{页面是否含 page-container}}" />`
filter | 跳过的页面，可以是正则、字符串、函数（返回 `false` 表示跳过）或它们组成的数组 | `reg` `string` `func` `array` | -
exclude | 不处理也不拷贝的文件（相对 `baseDir` 的路径），可以是正则、字符串、函数（返回 `true` 表示排除）或数组；`node_modules`、`.git` 始终排除 | `reg` `string` `func` `array` | -
compName | 全局组件名 | `string` | `we-debug`
compPath | 全局组件路径，可填绝对路径或相对 `baseDir` 的路径 | `string` | `@we-debug/miniprogram/index/index`
entryFile | we-debug 初始化文件，可填绝对路径或相对 `baseDir` 的路径 | `string` | `we-debug/index.js`
plugins | 插件配置，`package` 可以是函数或包名（从当前工作目录解析） | `array<{ package, options }>` | -
force | 原地模式下即使已注入也强制执行 | `boolean` | `false`
silent | 关闭日志 | `boolean` | `false`
uiPlugins | 显式指定 UI 插件包名，指定后不再自动发现 | `string[]` | -
autoDiscoverUIPlugins | 是否从项目 `package.json` 依赖中自动发现 UI 插件 | `boolean` | `true`
projectDir | `package.json` 与 `node_modules` 所在目录 | `string` | 当前工作目录

## 插件

插件接口与 gulp-tool 一致，钩子收到的 `file` 是与 vinyl 兼容的对象（`path`、`base`、`relative`、`extname`、`contents` 等）。所有 `.wxml`、`.json`、`.js` 文件都会经过对应的 `wxml`、`json`、`script` 钩子；非这三类文件在输出模式下原样拷贝。

和 gulp-tool 的区别：每次调用 `inject` 都会创建独立的插件实例，不会在多次调用之间共享已注册的钩子。

## 自定义 UI 插件

依赖中声明了 `wedebug` 字段的包会被识别为 UI 插件：其 `miniprogram` 目录会被拷贝到 `miniprogram_npm/<包名>/`，并自动生成全局宿主组件 `we-debug-host`、注册插件页面。插件开发方式见 we-debug 文档「自定义 UI 插件」。
