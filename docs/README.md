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

- UI对比

- ...

## 安装

```bash
npm install @we-debug/core --save
```

## 快速开始

1. 在 json 配置中添加 we-debug 组件声明

```json
{
  "usingComponents": {
    "we-debug": "@we-debug/core/component/index/index"
  }
}
```

2. 在页面 wxml 中创建 we-debug 组件

```html
<we-debug></we-debug>
```

3. 在 app.js 中初始化 we-debug 相关配置

```javascript
const weDebug = require('@we-debug/core/libs/index')

weDebug.init()
```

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

