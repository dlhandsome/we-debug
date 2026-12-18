<div align="center">
<br>
<br>
<img src="https://user-images.githubusercontent.com/16918885/77879578-4c0b8500-728d-11ea-934f-b6e55f6dbab0.png" width=64 />
  
<h1>we-debug</h1>

[![Build Status](https://travis-ci.com/dlhandsome/we-debug.svg?token=PfDv3SxcBYsJDq3kuspS&branch=master)](https://travis-ci.com/dlhandsome/we-debug) [![npm-version](https://img.shields.io/npm/v/@we-debug/core.svg)](https://www.npmjs.com/package/@we-debug/core) ![npm](https://img.shields.io/npm/dt/@we-debug/core)

<p>一款灵活、易于拓展的小程序端调试工具</p>
</div>

## 功能

开箱即用的内置能力：

- **Network 面板**：Chrome DevTools 风格，记录 `wx.request` / `downloadFile` / `uploadFile`，支持过滤、详情查看、复制为 cURL
- **API 面板**：记录 wx API 调用（异步 / 同步），查看参数、结果与调用栈
- **错误日志**：收集 `wx.onError`，新错误点亮悬浮球红点，一键复制
- **页面路由**：复制当前页面路径与参数
- **AppData**：按需查看和编辑当前页 `Page.data`；大 JSON 逐批展示，点击 `show more` 追加
- **Storage**：表格查看、刷新、清空本地缓存
- **UI 对比**：视觉稿叠加对比
- **悬浮球入口**：拖动后自动吸边、闲置半隐藏，位置跨页面保持；插件可点亮红点，打开面板直接定位到对应分组
- **适配横屏与大屏**：调试面板随窗口尺寸收缩，宽屏下最宽 669px 居中

易于拓展：

- **插件机制**：通过 `weDebug.use()` 往调试面板添加按钮、开关、徽章、JSON / 表格视图，或点亮悬浮球红点提醒用户
- **自定义 UI 插件**：插件可自带小程序组件与页面，以调试面板分组、页面浮层、独立页面三种形式展示
- **编译注入**：`@we-debug/cli` / `@we-debug/gulp-tool` 自动为所有页面（含分包）注入组件，无需逐页修改
- **分包模式**：将 we-debug 运行时与插件移入独立分包，主包只保留约 6KB 的启动桩

## 效果预览

<table>
  <tr>
    <td align="center"><img src="./docs/images/panel.png" width="240" /></td>
    <td align="center"><img src="./docs/images/network.png" width="240" /></td>
    <td align="center"><img src="./docs/images/api.png" width="240" /></td>
  </tr>
  <tr>
    <td align="center">调试面板</td>
    <td align="center">Network 面板</td>
    <td align="center">API 面板</td>
  </tr>
</table>

## 快速开始

### 1. 安装

```bash
npm install @we-debug/miniprogram --save
npm install @we-debug/cli --save-dev
```

### 2. 编写初始化文件

```javascript
// src/utils/we-debug/index.js
const weDebug = require('@we-debug/miniprogram');

weDebug.init({
  // 可选：内置插件配置，传 false 关闭
  plugin: {
    network: { maxRecords: 500 }
  }
});
```

### 3. 注入并构建

在项目根目录新建 `wedebug.config.js`：

```javascript
module.exports = {
  baseDir: 'src', // 小程序源码目录（含 app.json）
  outDir: 'dist', // 注入后的输出目录，不填则原地修改 baseDir
  entryFile: './utils/we-debug/index'
};
```

```bash
npx we-debug inject        # 单次注入
npx we-debug inject -w     # 注入并持续监听
```

将开发者工具的小程序根目录（`project.config.json` 的 `miniprogramRoot`）指向 `dist`，执行“构建 npm”后编译，页面右下角出现 we-debug 悬浮球即接入成功。

> 已有构建流程（Taro、uni-app、webpack 等）时，可在构建完成后对产物目录原地注入：`npx we-debug inject -b dist --force`。gulp 项目请使用 [`@we-debug/gulp-tool`](./packages/compiler/gulp-tool)。

<details>
<summary>不使用注入工具，手动接入</summary>

1. 在 `app.json` 中声明全局组件

```json
{
  "usingComponents": {
    "we-debug": "@we-debug/miniprogram/index/index"
  }
}
```

2. 在需要调试的页面 wxml 末尾添加组件

```html
<we-debug />
```

3. 在 `app.js` 顶部引入初始化文件

```javascript
require('./utils/we-debug/index');
```

手动接入不支持自定义 UI 插件。

</details>

### 减小主包体积：分包模式

we-debug 默认放在主包，约占 300KB。主包接近 2MB 上限时可开启分包模式，主包只保留约 6KB 的启动桩：

#### 开启方式

```javascript
// wedebug.config.js
module.exports = {
  baseDir: 'src',
  outDir: 'dist',
  entryFile: './utils/we-debug/index',
  subpackage: true // 或 { root: 'we-debug-pkg', bufferSize: 200 }
};
```

- 基础库需 ≥ 2.11.2（分包异步化）。
- `subpackage` 默认关闭；设为 `true` 时 `root` 默认 `we-debug-pkg`、`bufferSize` 默认 `200`，也可使用 CLI 参数 `--subpackage`。
- 自定义 `root` 必须是 `baseDir` 内的相对目录，且不能包含 `.` 或 `..` 路径段；`bufferSize` 必须是正整数。
- 把 `@we-debug/*` 与 UI 插件移到 `devDependencies`，避免开发者工具“构建 npm”再往主包放一份。主包 `<npmDirname>/@we-debug/miniprogram` 仍存在时，注入工具会警告。

#### 工作方式与产物

- `app.js` 第一行改为 `require('./we-debug-stub.js')`；主包中仅保留这个约 6KB 的启动桩。`app.json` 将 `we-debug` 指向 `/we-debug-pkg/miniprogram_npm/@we-debug/miniprogram/index/index`，配置 `componentPlaceholder: { 'we-debug': 'view' }`，并注册 `placeholder/index` 与 `miniprogram_npm/<包名>/<页面>` 形式的 UI 插件页面。
- 分包布局为 `we-debug-pkg/{entry,miniprogram_npm,we-debug-host,placeholder}`。入口文件所在目录整体搬到 `entry/`，入口文件不能直接放在小程序根目录；`@we-debug/miniprogram`、项目直接依赖的其他 `@we-debug/*`（排除 cli、gulp-tool、compiler-core）、其传递依赖和 UI 插件会复制到分包的 `miniprogram_npm/`。
- 分包模式不在页面写 `generic:plugin-host`，也不在 `app.json` 注册 `we-debug-host`；UI 插件宿主由分包内 `@we-debug/miniprogram/index/index.json` 的泛型默认值指向。
- 启动桩在异步加载分包前缓存 `wx.request`、`downloadFile`、`uploadFile` 的开始/结束事件和 `wx.onError` 错误。`weDebug.init()` 末尾按顺序补发网络事件与 `boot:error`；被丢弃的记录会额外产生一条 `boot:error`。在 `init()` 前通过 `use()` 注册的插件可收到补发，`init()` 后注册的监听收不到；Network 仅在存在启动桩时跨 `appLaunch` 路由保留记录，API 面板不补记启动阶段调用。
- 启动桩同时记录 `wx.onAppShow`、`wx.onAppRoute`、`wx.onAfterPageLoad` 事件。插件在 `install` 中注册这些监听时，会按原始顺序补收入口加载前已发生的事件，与默认模式表现一致。
- 悬浮球在分包下载完成后出现。占位页会静态引用入口文件，存在 UI 插件时也会先引用清单，因此开启 `ignoreDevUnusedFiles` 后仍能正常编译。

#### gulp 项目

- 仅在分包模式下，每条流都应把 `weDebug()` 放在 npm 路径改写及 Babel / TypeScript 编译之后，作为 `gulp.dest` 前的最后一个 transform。这样生成文件不会被后续插件改写，已指向主包 npm 的入口引用可重定向到分包副本，启动桩也会保持在 `app.js` 第一行。默认模式仍应把 `weDebug()` 放在 npm 提取步骤之前。
- npm 提取步骤先运行时，主包可能残留未引用的 `@we-debug/*` 和 UI 插件副本；运行时不会加载，开启开发者工具“上传时过滤无依赖文件”（`ignoreUploadUnusedFiles`）即可在上传时剔除。

#### 在主包中调用 we-debug API

主包同步 `require('@we-debug/*')` 会因包不在主包而失败，注入工具也会警告。改用异步加载（相对路径按调用文件位置调整）：

```javascript
require.async('../../we-debug-pkg/miniprogram_npm/@we-debug/miniprogram/index.js')
  .then(weDebug => weDebug.event.emit('debug:mask:show-modal'));
```

当前注入工具也会对这种异步写法误报警告，这是已知误报。

#### 限制与注意

- 入口目录中的相对路径会按搬迁位置重算，目录内路径和裸模块名保持不变；指向已复制包的主包 npm 路径会改指分包副本，其他主包 npm 路径仍指向主包。改写基于文本匹配，因此字符串字面量中的类似文本（如 `"require('../x')"`）也会被改写。
- 原地重复注入时不能直接切换默认/分包模式，否则会在写文件前报 `app.js was injected without subpackage mode` 或 `app.js was injected in subpackage mode`；请从干净构建产物重新注入。已有同名 `root` 且并非 we-debug 创建时也会在写文件前报错。
- 编译期插件若向入口追加裸 npm 引用、在主包注册依赖 `@we-debug/*` 的组件或页面，或跨分包同步引用文件，注入工具不会自动处理。

## 插件

```javascript
const weDebug = require('@we-debug/miniprogram');

weDebug.use(require('@we-debug/plugin-navigate').default, [
  { title: '订单页', desc: '跳转订单列表', url: '/pages/order/list' }
]);
weDebug.init();
```

| 插件 | 说明 |
| - | - |
| [@we-debug/plugin-navigate](./packages/runtime/plugin-navigate) | 自定义快捷页面跳转 |
| [@we-debug/plugin-vconsole](./packages/runtime/plugin-vconsole) | 一键开关 vConsole |

编写插件请参考 [文档 · 如何开发一个定制插件](./docs/learn.md) 与 [文档 · 自定义 UI 插件](./docs/api.md)，完整示例见 [examples/ui-plugin-demo](./examples/ui-plugin-demo)。

自定义 UI 插件示例：在调试面板中新增 Console 日志分组，以及在业务页面上弹出模拟支付确认浮层。

<table>
  <tr>
    <td align="center"><img src="./docs/images/ui-plugin-panel.png" width="240" /></td>
    <td align="center"><img src="./docs/images/ui-plugin-overlay.png" width="240" /></td>
  </tr>
  <tr>
    <td align="center">面板分组（Console 插件）</td>
    <td align="center">页面浮层</td>
  </tr>
</table>

## 包列表

| 包 | 说明 |
| - | - |
| [@we-debug/miniprogram](./packages/runtime/miniprogram) | 小程序组件与运行时 API，业务项目安装这一个即可 |
| [@we-debug/core](./packages/runtime/core) | 核心模块：事件、存储、视图模型与插件机制 |
| [@we-debug/cli](./packages/compiler/cli) | 命令行 / Node API 注入工具 |
| [@we-debug/gulp-tool](./packages/compiler/gulp-tool) | gulp 注入插件 |
| [@we-debug/compiler-core](./packages/compiler/core) | 注入核心逻辑，供 cli 与 gulp-tool 共用 |
| `@we-debug/plugin-*` | 内置与可选插件，见 [packages/runtime](./packages/runtime) |

## AI 辅助开发

[skills](./skills) 目录提供了 Agent Skills，可让 Cursor 等 AI 编程工具辅助完成接入与插件开发：

| Skill | 用途 |
| - | - |
| [we-debug-integrate](./skills/we-debug-integrate/SKILL.md) | 根据业务项目技术架构接入 we-debug |
| [we-debug-plugin](./skills/we-debug-plugin/SKILL.md) | 编写无 UI 插件 |
| [we-debug-ui-plugin](./skills/we-debug-ui-plugin/SKILL.md) | 编写自定义 UI 插件 |
| [we-debug-compiler-plugin](./skills/we-debug-compiler-plugin/SKILL.md) | 编写编译期注入插件 |

将其拷贝或软链到项目的 `.cursor/skills/` 或 `~/.cursor/skills/` 即可使用。

## AppData 大数据调试

从 `0.55.2` 起，面板先展示外壳，再在 AppData 分组可见时异步加载字段。数据可以完整保留在 `Page.data`，无需额外配置；开发者工具自身的全量数据同步仍可能影响开板耗时。

- [AppData 插件配置和 `getLogicData` 用法](./packages/runtime/plugin-appdata/README.md)
- [16 MiB Demo：复现开板、切组和分页](./examples/ui-plugin-demo/README.md)

## 本地开发

```bash
npm install
npm run bootstrap   # 安装各子包依赖
npm run dev         # 监听构建
npm test            # lint + 单元测试
npm run dev:doc     # 本地预览文档
```

## 相关链接

- [文档 · Document](https://dlhandsome.github.io/we-debug/#/)
- [更新日志 · Changelog](./CHANGELOG.md)
- [开源协议 · The MIT License](http://opensource.org/licenses/MIT)
- [代码示例 · Example](https://github.com/dlhandsome/sail-laboratory/tree/master/miniprogram/pages/we-debug)
