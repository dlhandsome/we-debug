# 配置参考

## 注入工具配置（`@we-debug/cli` / `@we-debug/gulp-tool` 通用）

| 参数 | 说明 | 类型 | 默认值 |
| - | - | - | - |
| baseDir | 小程序目录（含 `app.json`） | `string` | `src` |
| outDir | 输出目录，不传则原地修改（仅 cli） | `string` | - |
| entryFile | 入口文件，相对 `baseDir` 或绝对路径；默认模式写入 `app.js` 的 `require`，分包模式将其所在目录搬入分包 | `string` | `we-debug/index.js` |
| compName | 全局组件名 | `string` | `we-debug` |
| compPath | 全局组件路径 | `string` | `@we-debug/miniprogram/index/index` |
| wxml | 追加到页面的片段 | `string \| ({ useCustomMask }) => string` | `<we-debug useCustomMask="{{页面含 page-container}}" />` |
| filter | 跳过的页面：字符串（路径包含）、正则、函数（返回 `false` 跳过）或数组 | - | - |
| exclude | 不处理也不拷贝的文件（仅 cli），函数返回 `true` 排除 | - | - |
| plugins | 编译期插件 `[{ package, options }]`，`package` 可为函数或包名 | `array` | - |
| uiPlugins | 显式指定 UI 插件包名，指定后不再自动发现 | `string[]` | - |
| autoDiscoverUIPlugins | 从项目 `package.json` 的 dependencies/devDependencies 自动发现 UI 插件 | `boolean` | `true` |
| npmDirname | UI 插件产物的 npm 目录（cli 固定 `miniprogram_npm`） | `string` | `miniprogram_npm` |
| projectDir | `package.json` 与 `node_modules` 所在目录 | `string` | `process.cwd()` |
| subpackage | 分包模式：we-debug 放进分包并异步加载，主包只保留启动桩；`root` 为分包目录，`bufferSize` 为启动阶段缓存条数 | `boolean \| { root?, bufferSize? }` | `false`（开启时 `root` 默认 `we-debug-pkg`，`bufferSize` 默认 `200`） |
| force | 原地模式已注入仍强制执行（仅 cli） | `boolean` | `false` |
| silent | 关闭日志（仅 cli） | `boolean` | `false` |

`wedebug.config.js` 可导出对象或返回对象的函数；命令行参数覆盖配置文件。

CLI：

```
we-debug inject [-b dir] [-o dir] [-c file] [--entry-file p] [--comp-name n] [--comp-path p]
                [--wxml code] [--filter s]... [--exclude s]... [--project-dir d]
                [--ui-plugin name]... [--no-ui-discover] [--subpackage] [-w] [-f] [-s]
```

Node API：

```javascript
const { inject, injectSync, watch } = require('@we-debug/cli');
const result = injectSync({ baseDir: 'dist', force: true });
// => { skipped, injectedPages, injectedAppJson, injectedAppScript, writtenFiles, warnings: string[] }
const watcher = watch({ baseDir: 'src', outDir: 'dist' }); // watch 必须有 outDir
```

分包配置校验：

- `root` 必须是 `baseDir` 内的相对目录，且不能包含 `.` 或 `..` 路径段；`bufferSize` 必须是正整数。
- 原地重注入不能在默认模式与分包模式之间直接切换，否则会在写入前报错；请从干净构建产物重新注入。
- 已有同名 `root` 且不是 we-debug 生成的分包时，会在写入前报错，避免覆盖业务分包。

## `weDebug.init(options)`

不传或传 `true` 表示启用并使用默认配置，传 `false` 关闭。

| 配置 | 说明 | 常用子项 |
| - | - | - |
| launcher | 启动入口，默认为可吸边的悬浮球 | `show`、`draggable`、`position`（初始位置，默认 `{ right: 10, bottom: 20 }`，有 `left` 时贴左边）；`type: 'default'` 退回旧版胶囊，此时 `key`、`value`、`color` 才生效 |
| plugin.network | `wx.request/downloadFile/uploadFile` 抓包。不经过这些 API 的请求不是配置项，由业务调用 `wx.__weDebugReportNetwork__`（≥ 0.54.0，见 we-debug-integrate 的「上报自定义请求」） | `maxRecords`（默认 300） |
| plugin.api | wx API 调用记录 | `maxRecords`（默认 500）、`include`、`exclude` |
| plugin.error | `wx.onError` 收集；有悬浮球时以红点提醒新错误，否则展示错误徽章 | `badge`、`copyRule`、`clearRule` |
| plugin.router | 复制页面路径/参数 | `pathRule`、`queryRule` |
| plugin.storage | Storage 表格查看/清空 | - |
| plugin.appData | 查看与编辑当前页 `Page.data` | 默认开启；设 `false` 关闭。`editable` 默认 `true`、`expandLevel` 默认 `1`、可选 `getLogicData(page)`（0.55.2+） |
| plugin.uiCheck | 视觉稿对比 | - |

`badge` / `*Rule` 子项与 `createBadge` / `createFormRule` 参数相同，会覆盖默认值。

### AppData 配置

`0.55.2+` 默认异步读取完整的 `Page.data`，无需为延迟加载改业务数据。默认展开层级 `1` 会显示第一层字段并折叠嵌套容器；编辑页面字段仍调用页面的 `setData`。

`getLogicData(page)` 是可选的同步回调，用于同时查看保存在页面实例上的逻辑层对象，例如 `appData: { getLogicData: page => page._debugData }`。回调返回页面持有的普通可变对象，无数据时可以返回 `undefined`。同名字段以 `Page.data` 为准；只有逻辑层独有字段的编辑才直接写回该对象。不要在回调内深拷贝整页数据，也不需要为此把 WXML 依赖的数据搬出 `Page.data`。

## 官方可选插件

| 包 | 用法 |
| - | - |
| `@we-debug/plugin-navigate` | `weDebug.use(require('@we-debug/plugin-navigate').default, [{ title, desc, name, url }])`，加入“快捷入口”分组 |
| `@we-debug/plugin-vconsole` | `weDebug.use(require('@we-debug/plugin-vconsole').default, { rule })`，提供 vConsole 开关 |
