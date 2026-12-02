# 各技术架构接入细节

所有方案的共同原则：**对“最终交给开发者工具的小程序目录”做注入**，并保证该目录里同时存在入口文件和 `miniprogram_npm/@we-debug/*`。

## 原生小程序 + CLI 输出模式

适用：源码直接就是小程序，无其他构建。

1. 把小程序源码移到 `src/`（或保持现有目录作为 `baseDir`），产物写到 `dist/`。
2. `wedebug.config.js` 写 `baseDir`、`outDir`、`entryFile`。
3. `project.config.json` 改 `miniprogramRoot: "dist/"` 和 `packNpmRelationList`（见 SKILL.md）。
4. `npm run dev`（`we-debug inject -w`）后在开发者工具“构建 npm”。

注意：

- 输出模式会把 `baseDir` 下所有文件拷贝到 `outDir`，`node_modules`、`.git` 自动排除；其他不想拷贝的用 `exclude`。
- watch 只监听 `baseDir`；`app.json` 变化会全量重建。
- 仓库示例：`examples/ui-plugin-demo`。

## 原生小程序 + CI 原地注入

适用：不愿改目录结构，只需体验版带调试。

```bash
# CI 流水线，干净检出后
npm ci
npx we-debug inject -b miniprogram --entry-file ./utils/we-debug/index
# 构建 npm 并上传体验版
node scripts/upload-trial.js   # 内部用 miniprogram-ci 的 packNpmManually + upload
```

原地模式会直接改写源码目录，**不要在开发者本地工作区执行**，否则会把注入代码提交进仓库。如果本地也要用，改用输出模式。

## gulp 项目

```javascript
const gulp = require('gulp');
const weDebug = require('@we-debug/gulp-tool');
const mpNpm = require('gulp-mp-npm');

const weDebugOption = { baseDir: 'src', entryFile: './utils/we-debug/index' };

function build() {
  return gulp
    .src('src/**/*.*')
    .pipe(weDebug(weDebugOption))
    .pipe(mpNpm())
    .pipe(gulp.dest('dist'));
}
```

注意：

- gulp-tool 与 cli 共用 `@we-debug/compiler-core`，配置项和默认值一致（默认 `compPath` 为 `@we-debug/miniprogram/index/index`，gulp-tool README 中的 `@we-debug/core/...` 是旧值）。
- 默认模式保持 `weDebug()` 位于 npm 提取步骤之前，让注入的裸组件路径 `@we-debug/miniprogram/index/index` 继续经过提取器改写。
- 仅在开启分包模式时，每条流才把 `weDebug()` 放在 npm 路径改写及 Babel / TypeScript 等编译步骤之后，作为 `gulp.dest` 前的最后一个 transform，避免生成的分包文件被改写，并保证启动桩位于 `app.js` 第一行。
- 多条流（如 js、less、静态资源分开处理）时，UI 插件的文件只会由“处理对应扩展名且经过 `weDebug()`”的流输出；处理 `.wxss` 和静态资源的流也要经过 `weDebug()`，且放在 less → wxss 编译之后。
- `npmDirname` 要和 npm 处理插件一致（`gulp-mp-npm` 默认 `miniprogram_npm`）。

## 分包模式

- CLI 输出模式在 `wedebug.config.js` 配置 `outDir` 与 `subpackage: true`，源码保持不变，开发者工具指向产物目录。
- 对 Taro、uni-app、webpack 等构建产物原地注入：`npx we-debug inject -b dist --force --subpackage`（按实际产物目录调整 `dist`）。必须从干净产物开始；已用另一种模式注入的目录不能直接切换。
- 注入工具会生成静态引用入口与 UI 插件清单的占位页，并设置分包组件 placeholder；项目使用 `lazyCodeLoading: "requiredComponents"` 或开发者工具 `ignoreDevUnusedFiles` 时无需额外适配。
- gulp 仍遵循上一节的顺序：分包模式下 `weDebug()` 是各流写盘前最后一个 transform；默认模式保持在 npm 提取器之前。

## webpack / vite / 自研构建

在“产物全部写入磁盘之后”调用 Node API 原地注入：

```javascript
// webpack 插件
const { injectSync } = require('@we-debug/cli');

class WeDebugInjectPlugin {
  constructor(options) { this.options = options; }
  apply(compiler) {
    compiler.hooks.afterEmit.tap('WeDebugInjectPlugin', () => {
      injectSync({ force: true, silent: true, ...this.options });
    });
  }
}
// new WeDebugInjectPlugin({ baseDir: 'dist', entryFile: './we-debug/index' })
```

```javascript
// vite 插件
const { injectSync } = require('@we-debug/cli');

module.exports = function weDebugInject(options) {
  return {
    name: 'we-debug-inject',
    apply: () => process.env.NODE_ENV !== 'production',
    writeBundle() {
      injectSync({ force: true, silent: true, ...options });
    }
  };
};
```

同时要保证：

- **入口文件进入产物且不被打包改写**：用拷贝插件（`copy-webpack-plugin`、`vite-plugin-static-copy` 等）把 `we-debug/index.js` 原样拷到产物目录，内部用 `require('@we-debug/miniprogram')`。
- **`@we-debug/*` 进入产物的 `miniprogram_npm`**：构建工具只会打包被 import 的 JS，组件不会被处理。通常让开发者工具“构建 npm”输出到产物目录（`packNpmRelationList.miniprogramNpmDistDir` 指向产物目录），或在构建脚本里调用 `miniprogram-ci` 的 `packNpmManually`。
- `projectDir` 指向含 `package.json` / `node_modules` 的目录（默认是 `process.cwd()`，一般无需设置）。

## Taro

产物目录通常是 `dist/`（`config/index` 的 `outputRoot`）。用 Taro 插件在每次构建完成后注入：

```javascript
// config/we-debug-plugin.js
const path = require('path');
const { injectSync } = require('@we-debug/cli');

module.exports = ctx => {
  ctx.onBuildFinish(() => {
    if (process.env.NODE_ENV === 'production' && !process.env.WEDEBUG) return;
    injectSync({
      baseDir: ctx.paths.outputPath,
      projectDir: ctx.paths.appPath,
      entryFile: './we-debug/index',
      force: true,
      silent: true
    });
  });
};
// config/index: plugins: [path.resolve(__dirname, 'we-debug-plugin.js')]
```

再配置 `copy.patterns` 把 `src/we-debug/index.js` 拷到 `dist/we-debug/index.js`，并让开发者工具把 npm 构建到 `dist/`。

需在项目里实际验证：Taro 页面 wxml 是模板引用，追加 `<we-debug />` 后组件能正常渲染；`dist/app.js` 是 webpack 产物，头部注入的 `require` 能正常执行。

## uni-app（Vue3 / Vite）

产物目录：开发 `dist/dev/mp-weixin`，发行 `dist/build/mp-weixin`，构建时可读 `process.env.UNI_OUTPUT_DIR`。

```javascript
// vite.config.js
import { defineConfig } from 'vite';
import uni from '@dcloudio/vite-plugin-uni';
import { injectSync } from '@we-debug/cli';

export default defineConfig({
  plugins: [
    uni(),
    {
      name: 'we-debug-inject',
      writeBundle() {
        if (process.env.UNI_PLATFORM !== 'mp-weixin') return;
        injectSync({ baseDir: process.env.UNI_OUTPUT_DIR, entryFile: './we-debug/index', force: true, silent: true });
      }
    }
  ]
});
```

入口文件可以放到 `static/we-debug/index.js`（会原样拷贝），此时 `entryFile` 写 `./static/we-debug/index`；npm 同样交给开发者工具构建到产物目录。

需在项目里实际验证 `writeBundle` 在 watch 模式下每次重建都会触发，且触发时 `app.json` 和页面 wxml 已写入。

## mpx 等其他框架

套用“webpack / vite / 自研构建”的做法：找到构建完成钩子 → 原地 `force` 注入产物目录 → 确保入口文件与 `miniprogram_npm/@we-debug/*` 在产物里。
