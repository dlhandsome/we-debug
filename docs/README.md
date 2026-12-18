<div align="center">
<h1>we-debug</h1>

[![Build Status](https://travis-ci.com/dlhandsome/we-debug.svg?token=PfDv3SxcBYsJDq3kuspS&branch=master)](https://travis-ci.com/dlhandsome/we-debug) [![npm-version](https://img.shields.io/npm/v/@we-debug/core.svg)](https://www.npmjs.com/package/@we-debug/core)
</div>

## 简介

`we-debug` 是一款灵活、易于拓展的小程序端调试工具。

## 功能 

- 网络请求抓包

- 错误日志抓取

- 路由信息获取

- AppData：查看并编辑当前页 `Page.data`；从 0.55.2 起在面板打开后异步加载，`show more` 追加下一批字段。见 [API 配置](api.md) 和 [大数据压测 Demo](https://github.com/dlhandsome/we-debug/tree/master/examples/ui-plugin-demo)。

- UI对比

- ...

## 安装

```bash
npm install @we-debug/miniprogram --save
```

## 快速开始

以下是手动接入方式；如果需要自动注入或 UI 插件，见 [项目接入指南](https://github.com/dlhandsome/we-debug/tree/master/skills/we-debug-integrate)。在微信开发者工具中先执行“构建 npm”。

1. 在 `app.json` 的 `usingComponents` 中添加 we-debug 组件声明

```json
{
  "usingComponents": {
    "we-debug": "@we-debug/miniprogram/index/index"
  }
}
```

2. 在页面 wxml 中创建 we-debug 组件

```html
<we-debug></we-debug>
```

3. 在 app.js 中初始化 we-debug 相关配置

```javascript
const weDebug = require('@we-debug/miniprogram')

weDebug.init()
```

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

