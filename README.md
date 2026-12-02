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
- **AppData**：查看并在线编辑当前页面 data
- **Storage**：表格查看、刷新、清空本地缓存
- **UI 对比**：视觉稿叠加对比
- **悬浮球入口**：拖动后自动吸边、闲置半隐藏，位置跨页面保持；插件可点亮红点，打开面板直接定位到对应分组
- **适配横屏与大屏**：调试面板随窗口尺寸收缩，宽屏下最宽 669px 居中

易于拓展：

- **插件机制**：通过 `weDebug.use()` 往调试面板添加按钮、开关、徽章、JSON / 表格视图，或点亮悬浮球红点提醒用户
- **自定义 UI 插件**：插件可自带小程序组件与页面，以调试面板分组、页面浮层、独立页面三种形式展示
- **编译注入**：`@we-debug/cli` / `@we-debug/gulp-tool` 自动为所有页面（含分包）注入组件，无需逐页修改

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

we-debug 默认放在主包，约占 300KB。主包接近 2MB 上限时可开启分包模式，主包只保留约 2KB 的启动桩：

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
- 把 `@we-debug/*` 依赖改为 `devDependencies`，避免“构建 npm”再往主包放一份；注入工具会自行把它们拷进分包。
- 入口文件所在目录整体搬进分包，入口文件不能直接放在小程序根目录。业务代码不要在主包中 `require('@we-debug/*')`，否则 we-debug 会回到主包，注入时会给出警告。
- 入口目录文件中的相对 `require` / `import` 路径通过文本匹配改写，因此字符串字面量中的类似文本（如 `"require('../x')"`）也会被改写；入口目录只用于存放调试初始化代码。
- 自定义 `root` 必须是 `baseDir` 内的相对目录，且不能包含 `.` 或 `..` 路径段。
- 分包加载完成前发出的网络请求与 `wx.onError` 错误会先缓存，加载后补记到面板；API 面板不补记启动阶段的调用。
- 悬浮球在分包下载完成后出现，首次进入页面时会稍晚一点。
- 生成的占位页会静态引用入口文件（存在 UI 插件时也会先引用清单），因此开启开发者工具的“过滤无依赖文件”设置（`ignoreDevUnusedFiles`）后仍能正常编译。
- 仅在开启分包模式时，gulp 的每条流才需要把 `weDebug()` 放在 npm 路径改写及 Babel / TypeScript 编译步骤之后，作为 `gulp.dest` 前的最后一个 transform。这样生成的分包文件不会被后续插件改写；入口文件中已指向主包 npm 目录的引用（如 `../../npm/@we-debug/...`）会被注入器重定向到分包副本；启动桩也会保持在 `app.js` 第一行。默认模式应保持原有顺序，让 `weDebug()` 位于 npm 提取步骤之前；否则注入的裸组件路径 `@we-debug/miniprogram/index/index` 不会再经过提取器改写。
- gulp 项目的 npm 提取步骤若在 `weDebug()` 之前运行，主包中可能仍保留未被引用的 `@we-debug/*` 和 UI 插件 npm 文件副本；运行时不会加载这些副本，建议开启开发者工具的“上传时过滤无依赖文件”（`ignoreUploadUnusedFiles`），上传时会自动剔除。
- 编译期插件若向入口文件添加 npm 引用，或把自身运行时放在主包或自己的分包中，注入器不会自动处理；插件运行时会保留在插件指定的位置。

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
