# 自定义 UI 插件支持 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 让 we-debug 插件只写普通小程序组件、页面和运行时 API 调用，就能在调试面板、业务页面浮层、独立页面三种位置提供自定义 UI，组件与页面的注册由编译工具自动完成。

**Architecture:** 新建 `@we-debug/compiler-core` 承载注入逻辑（从 `@we-debug/cli` 迁出），在其中实现 UI 插件发现、宿主组件与清单生成；cli 与 gulp-tool 都成为它的薄封装。运行时在 core 中新增 `scope` 及面板、浮层、页面 API，在 miniprogram 主组件中通过抽象节点 `plugin-host` 挂载编译生成的全局宿主组件 `we-debug-host`。

**Tech Stack:** TypeScript 4.9（gulp-typescript 编译，target ES5）、Node 14.14+（cli）、微信小程序自定义组件（`componentGenerics`、Behavior）、jest + ts-jest（core 单测）、纯 node 断言脚本（compiler 包单测）、wechatide（端到端）。

**Spec:** `docs/superpowers/specs/2026-12-01-custom-ui-plugin-design.md`

## Global Constraints

- 变更中不得出现任何内部供应商作用域相关信息（包名、路径、链接、注释）。
- `@we-debug/cli`、`@we-debug/compiler-core` 不引入运行时第三方依赖。
- 版本号与 lerna 固定版本一致：`0.50.0`。
- 宿主组件名与目录：`we-debug-host`；抽象节点名：`plugin-host`；cli 的 npm 目录固定为 `miniprogram_npm`。
- 组件运行时完整 key：`包名/组件名`；宿主内部编号：`c<序号>`；宿主内部标签：`wdp-<序号>-<组件名>`。
- 插件组件关闭事件：`triggerEvent('close', { result })`。
- 没有任何 UI 插件时，编译输出必须与改动前逐字节一致。
- 运行时出错只 `console.warn` / `console.error`，不抛异常、不 reject。
- TS 代码遵守根 `tsconfig.json`：`lib` 只有 `es5`、`es2016`，不使用 `Object.entries`、`Object.values`、`Array.prototype.flat` 等 ES2017+ API。
- 现有 ESLint 只检查 `.js`；新增 `.js` 文件需通过 `npx eslint <path> --ext .js`。

---

## File Structure

```
packages/compiler/core/                 新包 @we-debug/compiler-core
  package.json
  README.md
  src/constants.ts                      公共常量（含宿主相关常量）
  src/types.ts                          编译配置、插件钩子、文件对象类型
  src/file.ts                           VirtualFile（自 cli 迁入）
  src/plugin.ts                         PluginHost（自 cli 迁入）
  src/utils.ts                          路径、页面查找、过滤（自 cli 迁入）
  src/injector.ts                       Injector（自 cli 迁入，后续扩展 UI 插件）
  src/ui.ts                             UI 插件发现与宿主、清单、拷贝文件生成
  src/index.ts                          导出入口
  test/injector.test.js                 Injector 基础行为
  test/ui.test.js                       UI 插件编译行为
packages/compiler/cli/
  src/index.ts                          改为基于 compiler-core；写出 UI 文件
  src/cli.ts                            新增 UI 插件相关参数
  src/types.ts                          只保留 IInjectOption / IInjectResult
  src/constants.ts                      只保留 cli 自身常量
  （删除 src/file.ts src/plugin.ts src/utils.ts src/injector.ts）
  test/index.test.js                    新增 UI 插件用例
packages/compiler/gulp-tool/
  src/index.ts                          改为基于 compiler-core；flush 中按扩展名推送 UI 文件
  src/types.ts                          re-export compiler-core 类型
  （删除 src/plugin.ts src/lookup.ts src/belongs.ts src/path.ts）
  test/index.test.js                    注入行为回归测试
  test/ui.test.js                       UI 文件推送测试
packages/runtime/core/
  src/types.ts                          新增 UI 相关类型
  src/model/panelview.ts                PanelView 模型
  src/model/overlay.ts                  Overlay 模型
  src/model/index.ts                    导出新模型
  src/store/index.ts                    新增 panelviews
  src/api/ui.ts                         清单、scope、面板、浮层、页面 API
  src/index.ts                          导出新 API
  test/ui.test.ts                       UI API 单测
packages/runtime/miniprogram/
  src/host-empty/index.{json,wxml,js}   抽象节点默认空组件
  src/host-behavior.js                  宿主组件 Behavior
  src/ui-behavior.js                    插件组件 Behavior
  src/index.ts                          导出 uiBehavior
  src/index/index.{json,wxml,js}        主组件挂载点
examples/ui-plugin-demo/                端到端示例（不发布）
scripts/link-local.js                   本地包软链
scripts/config.js                       新增 compiler-core 构建项
package.json                            新增 ts-jest、构建与软链脚本
docs/api.md                             新增「自定义 UI 插件」章节
```

---

### Task 0: 开发环境准备

当前 `node_modules/@we-debug/*` 是从 npm 安装的已发布版本，不是仓库源码；core 的 jest 也因缺少 `ts-jest` 无法运行。本任务让后续任务能引用本地包、能跑 core 单测。

**Files:**
- Create: `scripts/link-local.js`
- Modify: `package.json`（`devDependencies`、`scripts`）

**Interfaces:**
- Produces: `npm run link` 把 `@we-debug/core`、`@we-debug/miniprogram`、`@we-debug/compiler-core` 软链到仓库内对应目录（目录存在时才链接）。

- [ ] **Step 1: 安装 ts-jest**

Run（仓库根目录）: `npm install -D ts-jest@29.4.15 --no-package-lock`
Expected: 安装成功，`package.json` 的 `devDependencies` 出现 `"ts-jest": "^29.4.15"`。

- [ ] **Step 2: 验证 core 现有单测可运行**

Run: `cd packages/runtime/core && npx jest`
Expected: 不再出现 `Preset ts-jest not found`，现有用例全部 PASS。若出现与本计划无关的既有失败，记录用例名后继续，不在本计划内修复。

- [ ] **Step 3: 编写软链脚本**

`scripts/link-local.js`：

```js
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const links = {
  '@we-debug/core': 'packages/runtime/core',
  '@we-debug/miniprogram': 'packages/runtime/miniprogram',
  '@we-debug/compiler-core': 'packages/compiler/core'
};

Object.keys(links).forEach(name => {
  const target = path.join(root, links[name]);
  const link = path.join(root, 'node_modules', name);
  if (!fs.existsSync(target)) return;
  fs.rmSync(link, { recursive: true, force: true });
  fs.mkdirSync(path.dirname(link), { recursive: true });
  fs.symlinkSync(path.relative(path.dirname(link), target), link, 'dir');
  console.log(`linked ${name} -> ${links[name]}`);
});
```

`package.json` 的 `scripts` 中，在 `"bootstrap"` 之前新增：

```json
"link": "node scripts/link-local.js",
```

- [ ] **Step 4: 运行软链并验证**

Run: `npm run build:core && npm run link && ls -la node_modules/@we-debug`
Expected: 输出 `linked @we-debug/core -> packages/runtime/core` 与 `linked @we-debug/miniprogram -> packages/runtime/miniprogram`；`ls` 显示 `core`、`miniprogram` 为指向 `../../packages/...` 的软链。

- [ ] **Step 5: Lint 并提交**

Run: `npx eslint scripts/link-local.js --ext .js`
Expected: 无输出。

```bash
git add package.json scripts/link-local.js
git commit -m "chore: 支持本地包软链并补充 ts-jest"
```

---

### Task 1: 抽出 @we-debug/compiler-core

把 cli 中与注入相关、与运行方式无关的模块迁到新包，cli 改为依赖它。行为不变。

**Files:**
- Create: `packages/compiler/core/package.json`、`packages/compiler/core/README.md`、`packages/compiler/core/src/index.ts`、`packages/compiler/core/src/constants.ts`、`packages/compiler/core/test/injector.test.js`
- Move: `packages/compiler/cli/src/{file,plugin,utils,injector}.ts` → `packages/compiler/core/src/`
- Create: `packages/compiler/core/src/types.ts`（由 cli 的 `types.ts` 拆出）
- Modify: `packages/compiler/cli/src/{index,cli,types,constants}.ts`、`packages/compiler/cli/package.json`
- Modify: `scripts/config.js`、`package.json`

**Interfaces:**
- Produces（`@we-debug/compiler-core` 导出）：
  - `class Injector { constructor(options?: ICompilerOption); readonly options: IResolvedCompilerOption; plugin: PluginHost; pages: string[]; injectedPages: string[]; injectedAppJson: boolean; injectedAppScript: boolean; init(): void; transform(file: IFile): IFile }`
  - `resolveCompilerOption(options?: ICompilerOption): IResolvedCompilerOption`
  - `getEntryRequire(entryFile: string): string`
  - `class VirtualFile implements IFile`、`class PluginHost implements IPlugin`
  - `getAbsolutePath`、`toPosix`、`lookupPages`、`belongsPage`、`belongsApp`、`hitPageFilter`、`hitExclude`
  - 常量 `PLUGIN_NAME = '@we-debug/compiler-core'`、`TRANSFORM_EXTNAMES = ['.wxml', '.json', '.js']`
  - 类型 `IAnyObject`、`WechatMiniprogram`、`IFile`、`ProcessDefine`、`IRegistration`、`Lifecycle`、`FilterOption`、`Meta`、`IPlugin`、`ICompilerPluginPackage`、`ICompilerPluginPackageOption`、`ICompilerPluginOption`、`ICompilerOption`、`IResolvedCompilerOption`

- [ ] **Step 1: 创建包描述**

`packages/compiler/core/package.json`：

```json
{
  "name": "@we-debug/compiler-core",
  "version": "0.50.0",
  "description": "we-debug compiler core, shared by @we-debug/cli and @we-debug/gulp-tool",
  "main": "dist/index.js",
  "types": "dist/index.d.ts",
  "files": [
    "dist"
  ],
  "scripts": {
    "test": "node test/injector.test.js"
  },
  "keywords": [
    "we-debug",
    "miniprogram",
    "compiler"
  ],
  "author": {
    "name": "dlhandsome"
  },
  "license": "MIT",
  "engines": {
    "node": ">=14.14.0"
  }
}
```

`packages/compiler/core/README.md`：

```markdown
# @we-debug/compiler-core

we-debug 编译注入核心逻辑，由 [`@we-debug/cli`](../cli) 与 [`@we-debug/gulp-tool`](../gulp-tool) 共用。一般不需要直接依赖本包。

如需在自定义构建流程中逐文件注入，可以直接使用 `Injector`：

```javascript
const { Injector, VirtualFile } = require('@we-debug/compiler-core');

const injector = new Injector({ baseDir: 'src' });
injector.init();

const file = new VirtualFile({ base: injector.options.baseDir, path: absPath, contents: buffer });
injector.transform(file);
```
```

- [ ] **Step 2: 迁移文件**

Run:

```bash
cd "$(git rev-parse --show-toplevel)"
mkdir -p packages/compiler/core/src packages/compiler/core/test
git mv packages/compiler/cli/src/file.ts packages/compiler/core/src/file.ts
git mv packages/compiler/cli/src/plugin.ts packages/compiler/core/src/plugin.ts
git mv packages/compiler/cli/src/utils.ts packages/compiler/core/src/utils.ts
git mv packages/compiler/cli/src/injector.ts packages/compiler/core/src/injector.ts
```

（若 cli 目录尚未被 git 跟踪，`git mv` 会失败，改用 `mv`。）

- [ ] **Step 3: 编写 compiler-core 的 constants 与 types**

`packages/compiler/core/src/constants.ts`：

```ts
export const PLUGIN_NAME = '@we-debug/compiler-core';

/** 需要读入内容并经过注入流程的文件类型 */
export const TRANSFORM_EXTNAMES = ['.wxml', '.json', '.js'];
```

`packages/compiler/core/src/types.ts`：内容为当前 `packages/compiler/cli/src/types.ts` 中从文件开头到 `ICompilerOption` 接口结束的全部代码（`IAnyObject`、`WechatMiniprogram`、`IFile`、`ProcessDefine`、`IRegistration`、`Lifecycle`、`FilterOption`、`Meta`、`IPlugin`、`ICompilerPluginPackage`、`ICompilerPluginPackageOption`、`ICompilerPluginOption`、`ICompilerOption`），原样复制，不包含 `IInjectOption`、`IInjectResult`。

- [ ] **Step 4: 编写 compiler-core 入口**

`packages/compiler/core/src/index.ts`：

```ts
export * from './types';
export { Injector, IResolvedCompilerOption, resolveCompilerOption, getEntryRequire } from './injector';
export { VirtualFile } from './file';
export { PluginHost } from './plugin';
export { getAbsolutePath, toPosix, lookupPages, belongsPage, belongsApp, hitPageFilter, hitExclude } from './utils';
export { PLUGIN_NAME, TRANSFORM_EXTNAMES } from './constants';
```

迁入的 `injector.ts`、`plugin.ts` 仍从 `./constants` 导入 `PLUGIN_NAME`，无需修改。

- [ ] **Step 5: 编写 compiler-core 的 Injector 测试**

`packages/compiler/core/test/injector.test.js`：

```js
const fs = require('fs');
const os = require('os');
const path = require('path');
const assert = require('assert');
const { Injector, VirtualFile } = require('../dist');

function createProject() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'we-debug-core-'));
  const files = {
    'src/app.json': JSON.stringify({ pages: ['pages/index/index'] }),
    'src/app.js': 'App({})',
    'src/pages/index/index.wxml': '<view>index</view>'
  };
  Object.keys(files).forEach(f => {
    const abs = path.join(root, f);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, files[f]);
  });
  return root;
}

function transform(injector, root, relative) {
  const abs = path.join(root, 'src', relative);
  const file = new VirtualFile({ base: path.join(root, 'src'), path: abs, contents: fs.readFileSync(abs) });
  injector.transform(file);
  return String(file.contents);
}

const tests = {
  'Injector 注入页面、app.json 与 app.js'() {
    const root = createProject();
    const injector = new Injector({ baseDir: path.join(root, 'src') });
    injector.init();
    assert.strictEqual(
      transform(injector, root, 'pages/index/index.wxml'),
      '<view>index</view><we-debug useCustomMask="{{false}}" />'
    );
    assert.strictEqual(
      JSON.parse(transform(injector, root, 'app.json')).usingComponents['we-debug'],
      '@we-debug/miniprogram/index/index'
    );
    assert.strictEqual(transform(injector, root, 'app.js'), `require('we-debug/index.js')\nApp({})`);
  }
};

let failed = 0;
Object.keys(tests).forEach(name => {
  try {
    tests[name]();
    console.log(`✓ ${name}`);
  } catch (e) {
    failed++;
    console.error(`✗ ${name}\n`, e);
  }
});
process.exitCode = failed ? 1 : 0;
```

- [ ] **Step 6: 接入构建**

`scripts/config.js` 的 `builds` 对象中，在 `cli` 项之前新增：

```js
  'compiler-core': {
    name: 'compiler-core',
    option: {
      base: 'packages/compiler/core/src',
      allowEmpty: true
    },
    tsSrc: 'packages/compiler/core/src/**/*.ts',
    dest: 'packages/compiler/core/dist/',
    pkg: 'packages/compiler/core/package.json'
  },
```

根 `package.json` 的 `scripts` 中，在 `"build:cli"` 之前新增：

```json
"build:compiler-core": "cross-env TARGET=compiler-core gulp",
```

`scripts/unittest.js` 的 `packages` 数组改为：

```js
const packages = [
  'runtime/core',
  'compiler/core',
  'compiler/cli'
];
```

- [ ] **Step 7: 构建并运行 compiler-core 测试**

Run: `npm run build:compiler-core && npm run link && (cd packages/compiler/core && npm test)`
Expected: 构建无 TS 错误；`linked @we-debug/compiler-core -> packages/compiler/core`；输出 `✓ Injector 注入页面、app.json 与 app.js`。

- [ ] **Step 8: cli 改为依赖 compiler-core**

`packages/compiler/cli/package.json` 新增：

```json
  "dependencies": {
    "@we-debug/compiler-core": "0.50.0"
  },
```

`packages/compiler/cli/src/constants.ts` 替换为：

```ts
export const PLUGIN_NAME = '@we-debug/cli';

export const DEFAULT_CONFIG_FILE = 'wedebug.config.js';

/** 默认不遍历的目录名 */
export const DEFAULT_EXCLUDE_DIRS = ['node_modules', '.git'];
```

`packages/compiler/cli/src/types.ts` 替换为：

```ts
import { FilterOption, IAnyObject, ICompilerOption } from '@we-debug/compiler-core';

export interface IInjectOption<T extends IAnyObject = IAnyObject> extends ICompilerOption<T> {
  /** 输出目录，不传则原地修改 baseDir */
  outDir?: string;
  /** 不处理也不拷贝的文件，string 为路径包含匹配，function 返回 true 表示排除 */
  exclude?: FilterOption | FilterOption[];
  /** 原地模式下，即使检测到已注入也强制再次注入 */
  force?: boolean;
  /** 关闭日志输出 */
  silent?: boolean;
}

export interface IInjectResult {
  /** 原地模式下检测到已注入而跳过 */
  skipped: boolean;
  /** 注入了 wxml 的页面（相对 baseDir） */
  injectedPages: string[];
  /** 是否注册了全局组件 */
  injectedAppJson: boolean;
  /** 是否注入了入口文件 */
  injectedAppScript: boolean;
  /** 写入的文件数 */
  writtenFiles: number;
}
```

`packages/compiler/cli/src/index.ts` 顶部的导入与导出替换为：

```ts
import fs from 'fs';
import path from 'path';
import {
  FilterOption,
  Injector,
  VirtualFile,
  TRANSFORM_EXTNAMES,
  getAbsolutePath,
  getEntryRequire,
  hitExclude,
  resolveCompilerOption,
  toPosix
} from '@we-debug/compiler-core';
import { DEFAULT_EXCLUDE_DIRS, PLUGIN_NAME } from './constants';
import { IInjectOption, IInjectResult } from './types';

export * from '@we-debug/compiler-core';
export * from './types';
```

即删除原来的 `./injector`、`./file`、`./utils`、`./plugin` 导入与 `export { Injector ... }`、`export { VirtualFile }`、`export { PluginHost }` 三行；文件其余代码不变。`src/cli.ts` 无需改动。

- [ ] **Step 9: 构建并运行 cli 测试**

Run: `npm run build:compiler-core && npm run build:cli && (cd packages/compiler/cli && npm test)`
Expected: 构建无 TS 错误；4 个用例全部 `✓`。

- [ ] **Step 10: Lint 并提交**

Run: `npx eslint packages/compiler/core/test scripts --ext .js`
Expected: 无输出。

```bash
git add packages/compiler/core packages/compiler/cli scripts/config.js scripts/unittest.js package.json
git commit -m "refactor: 抽出 @we-debug/compiler-core 供 cli 与 gulp-tool 共用"
```

---

### Task 2: gulp-tool 改为基于 compiler-core

先用当前实现写回归测试并确认通过，再重构，测试保持通过。

**Files:**
- Create: `packages/compiler/gulp-tool/test/index.test.js`
- Modify: `packages/compiler/gulp-tool/src/index.ts`、`packages/compiler/gulp-tool/src/types.ts`、`packages/compiler/gulp-tool/src/constants.ts`、`packages/compiler/gulp-tool/package.json`
- Delete: `packages/compiler/gulp-tool/src/{plugin,lookup,belongs,path}.ts`

**Interfaces:**
- Consumes: Task 1 的 `Injector`、`ICompilerOption`、`IFile`。
- Produces: `module.exports = mpGlobalComp(options?: ICompilerOption): NodeJS.ReadWriteStream`（对外签名不变）；模块级单例 `injector`，Task 7 在 flush 中使用。

- [ ] **Step 1: 编写回归测试**

`packages/compiler/gulp-tool/test/index.test.js`：

```js
const fs = require('fs');
const os = require('os');
const path = require('path');
const assert = require('assert');
const Vinyl = require('vinyl');
const weDebug = require('../dist');

function createProject() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'we-debug-gulp-'));
  const files = {
    'src/app.json': JSON.stringify({
      pages: ['pages/index/index', 'pages/sheet/sheet'],
      subpackages: [{ root: 'sub', pages: ['detail/detail'] }]
    }),
    'src/app.js': 'App({})',
    'src/pages/index/index.wxml': '<view>index</view>',
    'src/pages/sheet/sheet.wxml': '<page-container show />',
    'src/sub/detail/detail.wxml': '<view>detail</view>',
    'src/components/card/card.wxml': '<view>card</view>'
  };
  Object.keys(files).forEach(f => {
    const abs = path.join(root, f);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, files[f]);
  });
  return root;
}

function walk(dir, files = []) {
  fs.readdirSync(dir, { withFileTypes: true }).forEach(entry => {
    const abs = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(abs, files);
    else files.push(abs);
  });
  return files;
}

function run(root, options) {
  const src = path.join(root, 'src');
  return new Promise((resolve, reject) => {
    const out = {};
    const stream = weDebug(options);
    stream.on('data', file => {
      out[file.relative.split(path.sep).join('/')] = String(file.contents);
    });
    stream.on('error', reject);
    stream.on('end', () => resolve(out));
    walk(src).forEach(abs => {
      stream.write(new Vinyl({ cwd: root, base: src, path: abs, contents: fs.readFileSync(abs) }));
    });
    stream.end();
  });
}

(async function main() {
  const root = createProject();
  const out = await run(root, {
    baseDir: path.join(root, 'src'),
    entryFile: './utils/we-debug/index',
    filter: 'sub/'
  });
  assert.strictEqual(out['pages/index/index.wxml'], '<view>index</view><we-debug useCustomMask="{{false}}" />');
  assert.strictEqual(out['pages/sheet/sheet.wxml'], '<page-container show /><we-debug useCustomMask="{{true}}" />');
  assert.strictEqual(out['sub/detail/detail.wxml'], '<view>detail</view>');
  assert.strictEqual(out['components/card/card.wxml'], '<view>card</view>');
  assert.strictEqual(out['app.js'], `require('./utils/we-debug/index')\nApp({})`);
  assert.deepStrictEqual(JSON.parse(out['app.json']).usingComponents, {
    'we-debug': '@we-debug/miniprogram/index/index'
  });
  console.log('✓ gulp-tool 注入行为');
})().catch(e => {
  console.error('✗ gulp-tool 注入行为\n', e);
  process.exitCode = 1;
});
```

`packages/compiler/gulp-tool/package.json` 的 `scripts.test` 改为：

```json
"test": "node test/index.test.js"
```

- [ ] **Step 2: 用当前实现运行测试，确认通过**

Run: `npm run build:gulp-tool && (cd packages/compiler/gulp-tool && npm test)`
Expected: `✓ gulp-tool 注入行为`。（这一步证明测试描述的是现有行为。）

- [ ] **Step 3: 重构 index.ts**

`packages/compiler/gulp-tool/src/index.ts` 替换为：

```ts
import lead from 'lead';
import through from 'through2';
import PluginError from 'plugin-error';
import { Injector, ICompilerOption, IFile } from '@we-debug/compiler-core';
import { PLUGIN_NAME } from './constants';

let injector: Injector | null = null;

function getInjector(options: ICompilerOption) {
  if (!injector) {
    const instance = new Injector(options);
    instance.init();
    injector = instance;
  }
  return injector;
}

function mpGlobalComp(options: ICompilerOption = {}) {
  const stream = through.obj(function (file: any, _encoding: any, callback: any) {
    if (file.isNull() || file.isDirectory()) return callback(null, file);
    try {
      getInjector(options).transform(file as IFile);
    } catch (e) {
      return callback(new PluginError(PLUGIN_NAME, e instanceof Error ? e.message : String(e)));
    }
    callback(null, file);
  });

  return lead(stream);
}

module.exports = mpGlobalComp;
```

`packages/compiler/gulp-tool/src/types.ts` 替换为：

```ts
export * from '@we-debug/compiler-core';
```

`packages/compiler/gulp-tool/src/constants.ts` 保持 `export const PLUGIN_NAME = '@we-debug/gulp-tool';` 不变。

Run: `git rm packages/compiler/gulp-tool/src/plugin.ts packages/compiler/gulp-tool/src/lookup.ts packages/compiler/gulp-tool/src/belongs.ts packages/compiler/gulp-tool/src/path.ts`

`packages/compiler/gulp-tool/package.json` 的 `dependencies` 中删除 `"@types/pumpify"`、`"pumpify"`，新增 `"@we-debug/compiler-core": "0.50.0"`。

- [ ] **Step 4: 构建并运行测试**

Run: `npm run build:gulp-tool && (cd packages/compiler/gulp-tool && npm test)`
Expected: 构建无 TS 错误；`✓ gulp-tool 注入行为`。

- [ ] **Step 5: 在真实项目上做重构前后对比**

在任意已接入 gulp-tool 的真实项目根目录（下称 `PROJECT_DIR`，其 gulp-tool 配置中的 `baseDir` 下称 `BASE_DIR`，本仓库根目录下称 `WE_DEBUG_DIR`）执行。先用重构前发布的 gulp-tool 输出一份，再用本地构建的输出一份：

```bash
cd "$PROJECT_DIR"
cat > .wd-compare.js <<'EOF'
const gulp = require('gulp');
const [toolPath, out, baseDir] = process.argv.slice(2);
const weDebug = require(toolPath);
gulp.src(`${baseDir}/**/*.{wxml,json,js}`, { base: baseDir })
  .pipe(weDebug({ baseDir }))
  .pipe(gulp.dest(out));
EOF
node .wd-compare.js @we-debug/gulp-tool /tmp/wd-compare/before "$BASE_DIR"
node .wd-compare.js "$WE_DEBUG_DIR/packages/compiler/gulp-tool/dist" /tmp/wd-compare/after "$BASE_DIR"
rm .wd-compare.js
diff -r /tmp/wd-compare/before /tmp/wd-compare/after && echo SAME
```

Expected: 输出 `SAME`。若有差异，只允许是「页面原本已包含 `<we-debug` 时不再重复追加」这一处（Injector 的幂等改进），其他差异需修复后重跑。

- [ ] **Step 6: 提交**

```bash
git add packages/compiler/gulp-tool
git commit -m "refactor(gulp-tool): 基于 @we-debug/compiler-core 实现注入"
```

---

### Task 3: core 运行时 UI API

**Files:**
- Modify: `packages/runtime/core/src/types.ts`（文件末尾追加）
- Create: `packages/runtime/core/src/model/panelview.ts`、`packages/runtime/core/src/model/overlay.ts`
- Modify: `packages/runtime/core/src/model/index.ts`、`packages/runtime/core/src/store/index.ts`
- Create: `packages/runtime/core/src/api/ui.ts`
- Modify: `packages/runtime/core/src/index.ts`
- Test: `packages/runtime/core/test/ui.test.ts`

**Interfaces:**
- Produces（core 命名导出与默认导出对象上都提供）：
  - `registerUIManifest(m: IUIManifest): void`、`getUIManifest(): IUIManifest | null`
  - `scope(pkg: string)`，返回 `{ createPanel(opt: IScopePanelOption): PanelView; addPanel(panel: PanelView, options?: IAddPanelViewOption): void; updatePanel(panel: PanelView, patch?: IUpdatePanelViewOption): void; removePanel(panel: PanelView): void; createOverlay(opt: IScopeOverlayOption): Overlay; showOverlay(overlay: Overlay, props?: IAnyObject): Promise<any>; hideOverlay(overlay: Overlay): void; navigateTo(page: string, query?: IAnyObject, options?: IScopeNavigateOption): Promise<any>; createCache(key: string): CacheData }`
  - 宿主使用：`getPageOverlays(pageId: string): IPageOverlay[]`、`closeOverlay(pageId: string, componentId: string, result?: any): void`、`releasePageOverlays(pageId: string): void`
  - `getCurrentPageId(): string`、`addPanelView`、`updatePanelView`、`removePanelView`、`showOverlay`、`hideOverlay`、`createPanelView`、`createOverlay`
  - `store.panelviews: MySet<PanelView>`；事件 `panelview:update`、`overlay:update`
  - `PanelView` 字段：`id`、`isPanelView: true`、`key`、`componentId`、`title`、`props`、`group`

- [ ] **Step 1: 编写失败的测试**

`packages/runtime/core/test/ui.test.ts`：

```ts
import './wx';
import Debug from '../src/index';

const manifest = {
  npmDirname: 'miniprogram_npm',
  packages: {
    'demo-plugin': {
      components: { panel: 'c0', cashier: 'c1' },
      pages: ['pages/feedback/index']
    }
  }
};

let currentPageId = 'pageId:1';
(global as any).getCurrentPages = () => [{ getPageId: () => currentPageId }];

test('warns once when manifest is missing', () => {
  jest.isolateModules(() => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const error = jest.spyOn(console, 'error').mockImplementation(() => {});
    const Isolated = require('../src/index').default;
    const ui = Isolated.scope('demo-plugin');
    ui.createPanel({ component: 'panel', title: 'A' });
    ui.createOverlay({ component: 'cashier' });
    expect(warn).toHaveBeenCalledTimes(1);
    expect(error).not.toHaveBeenCalled();
    warn.mockRestore();
    error.mockRestore();
  });
});

Debug.registerUIManifest(manifest);
const ui = Debug.scope('demo-plugin');

test('unknown component logs declared components and is not added', () => {
  const error = jest.spyOn(console, 'error').mockImplementation(() => {});
  const panel = ui.createPanel({ component: 'missing', title: 'X' });
  expect(panel.componentId).toBe('');
  expect(error.mock.calls[0][0]).toContain('panel, cashier');
  ui.addPanel(panel);
  expect(Debug.store.panelviews.get()).not.toContain(panel);
  error.mockRestore();
});

test('panel add, update and remove within its group', () => {
  const updates = jest.fn();
  Debug.event.on('panelview:update', updates);
  const panel = ui.createPanel({ component: 'panel', title: 'Mock', props: { n: 1 } });
  expect(panel.key).toBe('demo-plugin/panel');
  expect(panel.componentId).toBe('c0');
  ui.addPanel(panel);
  expect(Debug.store.group.get('Mock').get()).toContain(panel);
  ui.updatePanel(panel, { props: { n: 2 } });
  expect(panel.props).toEqual({ n: 2 });
  ui.removePanel(panel);
  expect(Debug.store.group.get('Mock').get()).not.toContain(panel);
  expect(updates).toHaveBeenCalledTimes(3);
  Debug.event.off('panelview:update', updates);
});

test('overlay is scoped to the page and resolves with close result', async () => {
  currentPageId = 'pageId:1';
  const overlay = ui.createOverlay({ component: 'cashier' });
  const promise = ui.showOverlay(overlay, { amount: 1 });
  expect(Debug.getPageOverlays('pageId:1')).toEqual([{ overlayId: overlay.id, componentId: 'c1', props: { amount: 1 } }]);
  expect(Debug.getPageOverlays('pageId:2')).toEqual([]);
  expect(ui.showOverlay(overlay, { amount: 2 })).toBe(promise);
  expect(Debug.getPageOverlays('pageId:1')[0].props).toEqual({ amount: 2 });
  Debug.closeOverlay('pageId:1', 'c1', { paid: true });
  await expect(promise).resolves.toEqual({ paid: true });
  expect(Debug.getPageOverlays('pageId:1')).toEqual([]);
});

test('hide, replace and page release resolve undefined', async () => {
  currentPageId = 'pageId:3';
  const a = ui.createOverlay({ component: 'cashier' });
  const b = ui.createOverlay({ component: 'cashier' });
  const pa = ui.showOverlay(a);
  const pb = ui.showOverlay(b);
  await expect(pa).resolves.toBeUndefined();
  ui.hideOverlay(b);
  await expect(pb).resolves.toBeUndefined();
  const pc = ui.showOverlay(a);
  Debug.releasePageOverlays('pageId:3');
  await expect(pc).resolves.toBeUndefined();
  expect(Debug.getPageOverlays('pageId:3')).toEqual([]);
});

test('navigateTo builds the npm page url and rejects undeclared pages', async () => {
  const navigateTo = jest.fn((opt: any) => opt.success({}));
  (global as any).wx.navigateTo = navigateTo;
  await ui.navigateTo('pages/feedback/index', { from: 'panel', n: 1 });
  expect(navigateTo.mock.calls[0][0].url).toBe('/miniprogram_npm/demo-plugin/pages/feedback/index?from=panel&n=1');
  const error = jest.spyOn(console, 'error').mockImplementation(() => {});
  await expect(ui.navigateTo('pages/none/index')).resolves.toBeUndefined();
  expect(navigateTo).toHaveBeenCalledTimes(1);
  error.mockRestore();
});

test('createCache prefixes the package name', () => {
  const cache: any = ui.createCache('config');
  expect(cache.key).toBe('demo-plugin:config');
});
```

- [ ] **Step 2: 运行测试，确认失败**

Run: `cd packages/runtime/core && npx jest test/ui.test.ts`
Expected: FAIL，报错 `Property 'registerUIManifest' does not exist` 或 `Debug.scope is not a function`。

- [ ] **Step 3: 追加类型**

`packages/runtime/core/src/types.ts` 末尾追加：

```ts
/** 编译工具生成的 UI 插件清单 */
export interface IUIManifest {
  npmDirname: string;
  packages: {
    [pkg: string]: {
      components: { [name: string]: string };
      pages: string[];
    };
  };
}

export interface IPanelViewConstructorOption {
  key: string;
  componentId: string;
  title: string;
  props?: IAnyObject;
}

export interface IAddPanelViewOption {
  group?: IGroupOption;
}

export interface IUpdatePanelViewOption {
  title?: string;
  props?: IAnyObject;
}

export interface IOverlayConstructorOption {
  key: string;
  componentId: string;
  props?: IAnyObject;
}

export interface IScopePanelOption {
  component: string;
  title: string;
  props?: IAnyObject;
}

export interface IScopeOverlayOption {
  component: string;
  props?: IAnyObject;
}

export interface IScopeNavigateOption {
  events?: IAnyObject;
}

export interface IPageOverlay {
  overlayId: number;
  componentId: string;
  props: IAnyObject;
}
```

- [ ] **Step 4: 新增模型**

`packages/runtime/core/src/model/panelview.ts`：

```ts
import BaseManage from './base';
import { IAnyObject, IPanelViewConstructorOption } from '../types';

export class PanelView extends BaseManage {
  readonly isPanelView: boolean = true;
  key: string;
  componentId: string;
  title: string;
  props: IAnyObject;
  group = '';

  constructor(opt: IPanelViewConstructorOption) {
    super();
    this.key = opt.key;
    this.componentId = opt.componentId;
    this.title = opt.title;
    this.props = opt.props || {};
  }

  get prefix() {
    return 'debug:panelview-' + this.id;
  }
}

export function createPanelView(opt: IPanelViewConstructorOption) {
  return new PanelView(opt);
}
```

`packages/runtime/core/src/model/overlay.ts`：

```ts
import BaseManage from './base';
import { IAnyObject, IOverlayConstructorOption } from '../types';

export class Overlay extends BaseManage {
  key: string;
  componentId: string;
  props: IAnyObject;

  constructor(opt: IOverlayConstructorOption) {
    super();
    this.key = opt.key;
    this.componentId = opt.componentId;
    this.props = opt.props || {};
  }

  get prefix() {
    return 'debug:overlay-' + this.id;
  }
}

export function createOverlay(opt: IOverlayConstructorOption) {
  return new Overlay(opt);
}
```

`packages/runtime/core/src/model/index.ts` 末尾追加：

```ts
export * from './panelview';
export * from './overlay';
```

`packages/runtime/core/src/store/index.ts`：导入列表中增加 `PanelView`，默认导出对象中在 `apiviews` 之后增加 `panelviews: new MySet<PanelView>(),`。

- [ ] **Step 5: 实现 api/ui.ts**

`packages/runtime/core/src/api/ui.ts`：

```ts
import store from '../store/index';
import { addViewByGroup, removeGroupView } from './group';
import { createCache } from './cache';
import { PanelView, createPanelView, Overlay, createOverlay } from '../model/index';
import {
  IAnyObject,
  IUIManifest,
  IAddPanelViewOption,
  IUpdatePanelViewOption,
  IPageOverlay,
  IScopePanelOption,
  IScopeOverlayOption,
  IScopeNavigateOption
} from '../types';

const LOG_PREFIX = '[we-debug]';

interface IActiveOverlay {
  overlay: Overlay;
  pageId: string;
  props: IAnyObject;
  resolve: (result: any) => void;
  promise: Promise<any>;
}

let manifest: IUIManifest | null = null;
let manifestWarned = false;
let activeOverlays: IActiveOverlay[] = [];

export function registerUIManifest(m: IUIManifest) {
  manifest = m;
}

export function getUIManifest() {
  return manifest;
}

function ensureManifest(): IUIManifest | null {
  if (!manifest && !manifestWarned) {
    manifestWarned = true;
    console.warn(`${LOG_PREFIX} 未检测到 UI 插件清单，自定义 UI 插件需要通过 @we-debug/cli 或 @we-debug/gulp-tool 编译接入`);
  }
  return manifest;
}

function resolveComponentId(pkg: string, name: string): string {
  const m = ensureManifest();
  if (!m) return '';
  const p = m.packages[pkg];
  const id = p ? p.components[name] : '';
  if (!id) {
    const declared = p ? Object.keys(p.components).join(', ') || '无' : '该包未被编译工具识别';
    console.error(`${LOG_PREFIX} 插件 ${pkg} 未声明组件 ${name}，已声明的组件：${declared}`);
  }
  return id || '';
}

export function getCurrentPageId(): string {
  const pages = typeof getCurrentPages === 'function' ? getCurrentPages() : [];
  const top: any = pages[pages.length - 1];
  return top && typeof top.getPageId === 'function' ? String(top.getPageId()) : '';
}

function emitPanelUpdate() {
  store.event.emit('panelview:update');
  store.event.emit('group:update');
}

export function addPanelView(panel: PanelView, options?: IAddPanelViewOption) {
  if (!panel.componentId) return;
  panel.group = (options && options.group && options.group.name) || panel.title;
  store.panelviews.add(panel);
  addViewByGroup(panel.group, panel);
  emitPanelUpdate();
}

export function updatePanelView(panel: PanelView, patch: IUpdatePanelViewOption = {}) {
  if (patch.title !== undefined) panel.title = patch.title;
  if (patch.props !== undefined) panel.props = patch.props;
  store.panelviews.update(panel);
  emitPanelUpdate();
}

export function removePanelView(panel: PanelView) {
  store.panelviews.remove(panel);
  if (panel.group) removeGroupView(panel.group, panel);
  emitPanelUpdate();
}

function settle(entry: IActiveOverlay, result: any) {
  activeOverlays = activeOverlays.filter(o => o !== entry);
  entry.resolve(result);
}

export function showOverlay(overlay: Overlay, props?: IAnyObject): Promise<any> {
  if (!overlay.componentId) return Promise.resolve(undefined);

  const existing = activeOverlays.filter(o => o.overlay.id === overlay.id)[0];
  if (existing) {
    if (props) existing.props = props;
    store.event.emit('overlay:update');
    return existing.promise;
  }

  const pageId = getCurrentPageId();
  activeOverlays
    .filter(o => o.pageId === pageId && o.overlay.componentId === overlay.componentId)
    .forEach(o => settle(o, undefined));

  let resolve: (result: any) => void = () => {};
  const promise = new Promise<any>(r => {
    resolve = r;
  });
  activeOverlays.push({ overlay, pageId, props: props || overlay.props, resolve, promise });
  store.event.emit('overlay:update');
  return promise;
}

export function hideOverlay(overlay: Overlay) {
  activeOverlays.filter(o => o.overlay.id === overlay.id).forEach(o => settle(o, undefined));
  store.event.emit('overlay:update');
}

export function getPageOverlays(pageId: string): IPageOverlay[] {
  return activeOverlays
    .filter(o => o.pageId === pageId)
    .map(o => ({ overlayId: o.overlay.id, componentId: o.overlay.componentId, props: o.props }));
}

export function closeOverlay(pageId: string, componentId: string, result?: any) {
  activeOverlays
    .filter(o => o.pageId === pageId && o.overlay.componentId === componentId)
    .forEach(o => settle(o, result));
  store.event.emit('overlay:update');
}

export function releasePageOverlays(pageId: string) {
  activeOverlays.filter(o => o.pageId === pageId).forEach(o => settle(o, undefined));
}

function navigateToPluginPage(pkg: string, page: string, query?: IAnyObject, options?: IScopeNavigateOption): Promise<any> {
  const m = ensureManifest();
  if (!m) return Promise.resolve(undefined);
  const p = m.packages[pkg];
  if (!p || p.pages.indexOf(page) === -1) {
    const declared = p ? p.pages.join(', ') || '无' : '该包未被编译工具识别';
    console.error(`${LOG_PREFIX} 插件 ${pkg} 未声明页面 ${page}，已声明的页面：${declared}`);
    return Promise.resolve(undefined);
  }
  const q = query || {};
  const qs = Object.keys(q)
    .map(k => `${encodeURIComponent(k)}=${encodeURIComponent(String(q[k]))}`)
    .join('&');
  const url = `/${m.npmDirname}/${pkg}/${page}${qs ? `?${qs}` : ''}`;
  return new Promise(resolve => {
    wx.navigateTo({
      url,
      events: options && options.events,
      success: resolve,
      fail(err: any) {
        console.error(`${LOG_PREFIX} 跳转插件页面失败：${url}`, err);
        resolve(undefined);
      }
    });
  });
}

export function scope(pkg: string) {
  return {
    createPanel(opt: IScopePanelOption) {
      return createPanelView({
        key: `${pkg}/${opt.component}`,
        componentId: resolveComponentId(pkg, opt.component),
        title: opt.title,
        props: opt.props
      });
    },
    addPanel: addPanelView,
    updatePanel: updatePanelView,
    removePanel: removePanelView,
    createOverlay(opt: IScopeOverlayOption) {
      return createOverlay({
        key: `${pkg}/${opt.component}`,
        componentId: resolveComponentId(pkg, opt.component),
        props: opt.props
      });
    },
    showOverlay,
    hideOverlay,
    navigateTo(page: string, query?: IAnyObject, options?: IScopeNavigateOption) {
      return navigateToPluginPage(pkg, page, query, options);
    },
    createCache(key: string) {
      return createCache(`${pkg}:${key}`);
    }
  };
}
```

如果 `wx.navigateTo` 的类型不接受 `success: resolve`，改为 `success: res => resolve(res)`。

- [ ] **Step 6: 导出新 API**

`packages/runtime/core/src/index.ts`：

在导入区追加：

```ts
import {
  registerUIManifest,
  getUIManifest,
  scope,
  getCurrentPageId,
  addPanelView,
  updatePanelView,
  removePanelView,
  showOverlay,
  hideOverlay,
  closeOverlay,
  getPageOverlays,
  releasePageOverlays
} from './api/ui';
import { createPanelView, createOverlay } from './model/index';
```

在命名导出 `export { ... }` 与默认导出对象中，都在 `version` 之前追加：

```ts
  /** 自定义 UI 插件相关 API */
  registerUIManifest,
  getUIManifest,
  scope,
  getCurrentPageId,
  createPanelView,
  addPanelView,
  updatePanelView,
  removePanelView,
  createOverlay,
  showOverlay,
  hideOverlay,
  closeOverlay,
  getPageOverlays,
  releasePageOverlays,
```

（默认导出对象中不需要那行注释。）

- [ ] **Step 7: 运行测试，确认通过**

Run: `cd packages/runtime/core && npx jest`
Expected: `test/ui.test.ts` 7 个用例与原有用例全部 PASS。

- [ ] **Step 8: 构建并提交**

Run: `npm run build:core`
Expected: 无 TS 错误，`packages/runtime/core/dist/api/ui.js` 存在。

```bash
git add packages/runtime/core/src packages/runtime/core/test/ui.test.ts
git commit -m "feat(core): 新增自定义 UI 插件运行时 API"
```

---

### Task 4: miniprogram 宿主挂载点与 Behavior

**Files:**
- Create: `packages/runtime/miniprogram/src/host-empty/index.json`、`index.wxml`、`index.js`
- Create: `packages/runtime/miniprogram/src/host-behavior.js`、`packages/runtime/miniprogram/src/ui-behavior.js`
- Modify: `packages/runtime/miniprogram/src/index.ts`
- Modify: `packages/runtime/miniprogram/src/index/index.json`、`index.wxml`、`index.js`
- Modify: `scripts/config.js`、`package.json`（新增 miniprogram 构建脚本）

**Interfaces:**
- Consumes: Task 3 的 `getPageOverlays`、`closeOverlay`、`releasePageOverlays`、事件 `overlay:update`、`panelview:update`，`PanelView.isPanelView`、`componentId`、`props`。
- Produces:
  - npm 路径 `@we-debug/miniprogram/host-behavior`：`module.exports = Behavior`，属性 `mode: 'panel' | 'overlay'`、`active: PanelView | null`，数据 `overlays: { [componentId]: { props } }`，方法 `onClose(e)`（读 `e.currentTarget.dataset.id` 与 `e.detail.result`）。Task 5 生成的宿主 js 依赖它。
  - npm 路径 `@we-debug/miniprogram/ui-behavior`，以及 `require('@we-debug/miniprogram').uiBehavior`：属性 `props: Object`，方法 `close(result)`。
  - 主组件抽象节点 `plugin-host`，默认 `../host-empty/index`。

- [ ] **Step 1: 新增默认空宿主**

`packages/runtime/miniprogram/src/host-empty/index.json`：

```json
{
  "component": true
}
```

`packages/runtime/miniprogram/src/host-empty/index.wxml`：空文件。

`packages/runtime/miniprogram/src/host-empty/index.js`：

```js
Component({});
```

- [ ] **Step 2: 新增两个 Behavior**

`packages/runtime/miniprogram/src/ui-behavior.js`：

```js
module.exports = Behavior({
  properties: {
    props: {
      type: Object,
      value: {}
    }
  },
  methods: {
    close(result) {
      this.triggerEvent('close', { result });
    }
  }
});
```

`packages/runtime/miniprogram/src/host-behavior.js`：

```js
const Debug = require('@we-debug/core').default;

module.exports = Behavior({
  properties: {
    mode: {
      type: String,
      value: 'overlay'
    },
    active: {
      type: Object,
      value: null
    }
  },
  data: {
    overlays: {}
  },
  lifetimes: {
    attached() {
      if (this.data.mode !== 'overlay') return;
      this._pageId = String(this.getPageId());
      this._onOverlayUpdate = () => this.refreshOverlays();
      Debug.event.on('overlay:update', this._onOverlayUpdate);
      this.refreshOverlays();
    },
    detached() {
      if (this.data.mode !== 'overlay') return;
      Debug.event.off('overlay:update', this._onOverlayUpdate);
      Debug.releasePageOverlays(this._pageId);
    }
  },
  methods: {
    refreshOverlays() {
      const overlays = {};
      Debug.getPageOverlays(this._pageId).forEach(o => {
        overlays[o.componentId] = { props: o.props };
      });
      this.setData({ overlays });
    },
    onClose(e) {
      if (this.data.mode !== 'overlay') return;
      Debug.closeOverlay(this._pageId, e.currentTarget.dataset.id, e.detail && e.detail.result);
    }
  }
});
```

- [ ] **Step 3: 导出 uiBehavior**

`packages/runtime/miniprogram/src/index.ts` 替换为：

```ts
import Debug from '@we-debug/core';

export * from '@we-debug/core';

export const uiBehavior = require('./ui-behavior');

export default Debug;
```

- [ ] **Step 4: 主组件增加挂载点**

`packages/runtime/miniprogram/src/index/index.json`：在 `"component": true,` 之后新增：

```json
  "componentGenerics": {
    "plugin-host": {
      "default": "../host-empty/index"
    }
  },
```

`packages/runtime/miniprogram/src/index/index.wxml`：

1. 在第 3 行 `<w-ui-check></w-ui-check>` 之后新增一行：

```html
<plugin-host mode="overlay" />
```

2. 在 `<block wx:elif="{{jsonviews.length > 0}}">` 之前新增：

```html
  <block wx:elif="{{panelviews.length > 0}}">
    <view style="height:{{modal.scrollHeight}}rpx; margin-top: 12px;">
      <plugin-host mode="panel" active="{{panelviews[0]}}" />
    </view>
  </block>
```

`packages/runtime/miniprogram/src/index/index.js`：

1. `data` 中 `apiviews: [],` 之后新增 `panelviews: [],`。
2. `setPanelViews` 替换为：

```js
    setPanelViews() {
      const groupStores = this.getGroupStores();
      this.setData({
        rules: groupStores.filter(
          i => !i.isJsonView && !i.isTableView && !i.isNetworkView && !i.isApiView && !i.isPanelView
        ),
        jsonviews: groupStores.filter(i => i.isJsonView),
        tableviews: groupStores.filter(i => i.isTableView),
        networkviews: groupStores.filter(i => i.isNetworkView),
        apiviews: groupStores.filter(i => i.isApiView),
        panelviews: groupStores.filter(i => i.isPanelView)
      });
    },
```

3. `addListeners` 中 `apiview:update` 那行之后新增 `store.event.on('panelview:update', this.setPanelViews.bind(this));`；`removeListeners` 中 `networkview:update` 那行之后新增 `store.event.off('panelview:update', this.setPanelViews.bind(this));`。

- [ ] **Step 5: 接入构建脚本**

根 `package.json` 的 `scripts` 中，在 `"build:gulp-tool"` 之前新增：

```json
"build:miniprogram": "cross-env TARGET=miniprogram gulp",
```

- [ ] **Step 6: 构建并检查产物**

Run: `npm run build:core && npm run build:miniprogram && ls packages/runtime/miniprogram/dist packages/runtime/miniprogram/dist/host-empty && rg -n "componentGenerics" packages/runtime/miniprogram/dist/index/index.json`
Expected: 无 TS 错误；`dist` 下有 `host-behavior.js`、`ui-behavior.js`、`host-empty/index.{js,json,wxml}`；`index.json` 命中 `componentGenerics`。

- [ ] **Step 7: Lint 并提交**

Run: `npx eslint packages/runtime/miniprogram/src --ext .js`
Expected: 无错误（若有 prettier 格式问题，使用 `--fix` 修正）。

```bash
git add packages/runtime/miniprogram/src package.json
git commit -m "feat(miniprogram): 新增插件宿主抽象节点与 UI Behavior"
```

---

### Task 5: compiler-core 支持 UI 插件

**Files:**
- Modify: `packages/compiler/core/src/constants.ts`、`types.ts`、`injector.ts`、`index.ts`
- Create: `packages/compiler/core/src/ui.ts`
- Test: `packages/compiler/core/test/ui.test.js`
- Modify: `packages/compiler/core/package.json`（`scripts.test`）

**Interfaces:**
- Consumes: Task 1 的 `Injector`、`toPosix`、`PLUGIN_NAME`；Task 4 的 npm 路径 `@we-debug/miniprogram/host-behavior`；Task 3 的 `registerUIManifest`（通过 `@we-debug/miniprogram` re-export）。
- Produces:
  - `ICompilerOption` 新增：`uiPlugins?: string[]`、`autoDiscoverUIPlugins?: boolean`、`npmDirname?: string`、`projectDir?: string`
  - `IResolvedCompilerOption` 新增：`uiPlugins?: string[]`、`autoDiscoverUIPlugins: boolean`、`npmDirname: string`、`projectDir: string`
  - `interface IUIFile { relative: string; contents?: Buffer; sourcePath?: string }`（`relative` 为相对输出根目录的 posix 路径，`contents` 与 `sourcePath` 二选一）
  - `interface IUIPlugin { name: string; miniprogramDir: string; components: { name: string; path: string; id: string; tag: string }[]; pages: string[] }`
  - `discoverUIPlugins(option: IUIDiscoverOption): IUIPlugin[]`、`generateUIFiles(plugins: IUIPlugin[], npmDirname: string): IUIFile[]`、`getPluginPagePaths(plugins: IUIPlugin[], npmDirname: string): string[]`
  - `Injector.uiPlugins: IUIPlugin[]`、`Injector.getUIFiles(): IUIFile[]`
  - 常量 `HOST_COMPONENT_NAME = 'we-debug-host'`、`HOST_DIR = 'we-debug-host'`、`GENERIC_NAME = 'plugin-host'`、`DEFAULT_NPM_DIRNAME = 'miniprogram_npm'`

- [ ] **Step 1: 编写失败的测试**

`packages/compiler/core/test/ui.test.js`：

```js
const fs = require('fs');
const os = require('os');
const path = require('path');
const assert = require('assert');
const { Injector, VirtualFile } = require('../dist');

function write(root, files) {
  Object.keys(files).forEach(f => {
    const abs = path.join(root, f);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, files[f]);
  });
}

function createProject(pluginPackage) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'we-debug-ui-'));
  write(root, {
    'package.json': JSON.stringify({ dependencies: { 'demo-plugin': '1.0.0', lodash: '1.0.0' } }),
    'node_modules/lodash/package.json': JSON.stringify({ name: 'lodash' }),
    'node_modules/demo-plugin/package.json': JSON.stringify(
      pluginPackage || {
        name: 'demo-plugin',
        miniprogram: 'dist',
        wedebug: {
          components: { panel: 'components/panel/index', Cashier: 'components/cashier/index' },
          pages: ['pages/feedback/index']
        }
      }
    ),
    'node_modules/demo-plugin/dist/components/panel/index.json': '{"component":true}',
    'node_modules/demo-plugin/dist/components/panel/index.js': 'Component({})',
    'node_modules/demo-plugin/dist/components/panel/index.d.ts': 'export {}',
    'node_modules/demo-plugin/dist/components/cashier/index.json': '{"component":true}',
    'node_modules/demo-plugin/dist/pages/feedback/index.js': 'Page({})',
    'src/app.json': JSON.stringify({ pages: ['pages/index/index'] }),
    'src/app.js': 'App({})',
    'src/pages/index/index.wxml': '<view>index</view>'
  });
  return root;
}

function transform(injector, root, relative) {
  const abs = path.join(root, 'src', relative);
  const file = new VirtualFile({ base: path.join(root, 'src'), path: abs, contents: fs.readFileSync(abs) });
  injector.transform(file);
  return String(file.contents);
}

function createInjector(root, options) {
  const injector = new Injector(Object.assign({ baseDir: path.join(root, 'src'), projectDir: root }, options));
  injector.init();
  return injector;
}

const tests = {
  '自动发现 UI 插件并生成宿主、清单与拷贝文件'() {
    const root = createProject();
    const injector = createInjector(root);
    assert.deepStrictEqual(
      injector.uiPlugins.map(p => p.name),
      ['demo-plugin']
    );

    const files = {};
    injector.getUIFiles().forEach(f => {
      files[f.relative] = f;
    });

    assert.deepStrictEqual(JSON.parse(String(files['we-debug-host/index.json'].contents)), {
      component: true,
      usingComponents: {
        'wdp-0-panel': '/miniprogram_npm/demo-plugin/components/panel/index',
        'wdp-1-cashier': '/miniprogram_npm/demo-plugin/components/cashier/index'
      }
    });
    const wxml = String(files['we-debug-host/index.wxml'].contents);
    assert.ok(wxml.includes(`<wdp-0-panel wx:if="{{active.componentId === 'c0'}}" props="{{active.props}}" data-id="c0" bind:close="onClose" />`));
    assert.ok(wxml.includes(`<wdp-1-cashier wx:if="{{overlays.c1}}" props="{{overlays.c1.props}}" data-id="c1" bind:close="onClose" />`));
    assert.strictEqual(
      String(files['we-debug-host/index.js'].contents),
      `Component({ behaviors: [require('@we-debug/miniprogram/host-behavior')] });\n`
    );
    const manifest = String(files['we-debug-host/manifest.js'].contents);
    assert.ok(manifest.startsWith(`require('@we-debug/miniprogram').registerUIManifest(`));
    assert.ok(manifest.includes('"Cashier": "c1"'));
    assert.ok(manifest.includes('"pages/feedback/index"'));

    assert.strictEqual(
      files['miniprogram_npm/demo-plugin/components/panel/index.js'].sourcePath,
      path.join(root, 'node_modules/demo-plugin/dist/components/panel/index.js')
    );
    assert.ok(!files['miniprogram_npm/demo-plugin/components/panel/index.d.ts']);
  },

  '注入 generic 属性、全局宿主、插件页面与清单 require'() {
    const root = createProject();
    const injector = createInjector(root, { entryFile: './utils/we-debug/index' });
    assert.strictEqual(
      transform(injector, root, 'pages/index/index.wxml'),
      '<view>index</view><we-debug generic:plugin-host="we-debug-host" useCustomMask="{{false}}" />'
    );
    const appJson = JSON.parse(transform(injector, root, 'app.json'));
    assert.strictEqual(appJson.usingComponents['we-debug-host'], '/we-debug-host/index');
    assert.deepStrictEqual(appJson.pages, ['pages/index/index', 'miniprogram_npm/demo-plugin/pages/feedback/index']);
    assert.strictEqual(
      transform(injector, root, 'app.js'),
      `require('./we-debug-host/manifest.js')\nrequire('./utils/we-debug/index')\nApp({})`
    );
  },

  'gulp 场景可配置 npmDirname'() {
    const root = createProject();
    const injector = createInjector(root, { npmDirname: 'npm' });
    const relatives = injector.getUIFiles().map(f => f.relative);
    assert.ok(relatives.includes('npm/demo-plugin/components/panel/index.js'));
    assert.deepStrictEqual(JSON.parse(transform(injector, root, 'app.json')).pages[1], 'npm/demo-plugin/pages/feedback/index');
  },

  '没有 UI 插件时输出与原来一致'() {
    const root = createProject();
    const injector = createInjector(root, { autoDiscoverUIPlugins: false });
    assert.deepStrictEqual(injector.getUIFiles(), []);
    assert.strictEqual(
      transform(injector, root, 'pages/index/index.wxml'),
      '<view>index</view><we-debug useCustomMask="{{false}}" />'
    );
    assert.deepStrictEqual(JSON.parse(transform(injector, root, 'app.json')), {
      pages: ['pages/index/index'],
      usingComponents: { 'we-debug': '@we-debug/miniprogram/index/index' }
    });
    assert.strictEqual(transform(injector, root, 'app.js'), `require('we-debug/index.js')\nApp({})`);
  },

  '声明文件缺失或显式指定的包不存在时报错'() {
    const missing = createProject({
      name: 'demo-plugin',
      miniprogram: 'dist',
      wedebug: { components: { ghost: 'components/ghost/index' } }
    });
    assert.throws(() => createInjector(missing), /demo-plugin: component "ghost" not found/);
    const root = createProject();
    assert.throws(() => createInjector(root, { uiPlugins: ['not-exist'] }), /UI plugin not-exist not found/);
  }
};

let failed = 0;
Object.keys(tests).forEach(name => {
  try {
    tests[name]();
    console.log(`✓ ${name}`);
  } catch (e) {
    failed++;
    console.error(`✗ ${name}\n`, e);
  }
});
process.exitCode = failed ? 1 : 0;
```

`packages/compiler/core/package.json` 的 `scripts.test` 改为：

```json
"test": "node test/injector.test.js && node test/ui.test.js"
```

- [ ] **Step 2: 运行测试，确认失败**

Run: `npm run build:compiler-core && (cd packages/compiler/core && node test/ui.test.js)`
Expected: 5 个用例均 `✗`，第一个报 `injector.uiPlugins` 为 `undefined`。

- [ ] **Step 3: 常量与类型**

`packages/compiler/core/src/constants.ts` 末尾追加：

```ts
export const HOST_COMPONENT_NAME = 'we-debug-host';

export const HOST_DIR = 'we-debug-host';

export const GENERIC_NAME = 'plugin-host';

export const DEFAULT_NPM_DIRNAME = 'miniprogram_npm';
```

`packages/compiler/core/src/types.ts` 中 `ICompilerOption` 接口末尾（`plugins?` 之后）追加：

```ts
  /** 显式指定 UI 插件包名，指定后不再自动发现 */
  uiPlugins?: string[];
  /** 是否从项目 package.json 的依赖中自动发现 UI 插件，默认 true */
  autoDiscoverUIPlugins?: boolean;
  /** UI 插件产物的 npm 输出目录，默认 miniprogram_npm */
  npmDirname?: string;
  /** package.json 与 node_modules 所在目录，默认 process.cwd() */
  projectDir?: string;
```

- [ ] **Step 4: 实现 ui.ts**

`packages/compiler/core/src/ui.ts`：

```ts
import fs from 'fs';
import path from 'path';
import { HOST_DIR, PLUGIN_NAME } from './constants';
import { toPosix } from './utils';

export interface IUIComponent {
  name: string;
  path: string;
  id: string;
  tag: string;
}

export interface IUIPlugin {
  name: string;
  miniprogramDir: string;
  components: IUIComponent[];
  pages: string[];
}

export interface IUIFile {
  /** 相对输出根目录的 posix 路径 */
  relative: string;
  contents?: Buffer;
  sourcePath?: string;
}

export interface IUIDiscoverOption {
  projectDir: string;
  uiPlugins?: string[];
  autoDiscoverUIPlugins: boolean;
}

const readJson = (file: string) => JSON.parse(fs.readFileSync(file, 'utf-8'));

function findPackageDir(name: string, fromDir: string): string {
  let dir = fromDir;
  for (;;) {
    const candidate = path.join(dir, 'node_modules', name);
    if (fs.existsSync(path.join(candidate, 'package.json'))) return candidate;
    const parent = path.dirname(dir);
    if (parent === dir) return '';
    dir = parent;
  }
}

function getCandidateNames(option: IUIDiscoverOption): string[] {
  if (option.uiPlugins) return option.uiPlugins;
  if (!option.autoDiscoverUIPlugins) return [];
  const pkgFile = path.join(option.projectDir, 'package.json');
  if (!fs.existsSync(pkgFile)) return [];
  const pkg = readJson(pkgFile);
  return Object.keys({ ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) });
}

export function discoverUIPlugins(option: IUIDiscoverOption): IUIPlugin[] {
  const explicit = !!option.uiPlugins;
  const plugins: IUIPlugin[] = [];
  let index = 0;

  getCandidateNames(option)
    .slice()
    .sort()
    .forEach(name => {
      const dir = findPackageDir(name, option.projectDir);
      if (!dir) {
        if (explicit) throw new Error(`[${PLUGIN_NAME}] UI plugin ${name} not found in node_modules`);
        return;
      }
      const pkg = readJson(path.join(dir, 'package.json'));
      if (!pkg.wedebug) {
        if (explicit) throw new Error(`[${PLUGIN_NAME}] ${name} has no "wedebug" field in package.json`);
        return;
      }

      const miniprogramDir = path.join(dir, pkg.miniprogram || '');
      const declared: { [name: string]: string } = pkg.wedebug.components || {};
      const components = Object.keys(declared).map(c => {
        const p = declared[c];
        if (!fs.existsSync(path.join(miniprogramDir, `${p}.json`))) {
          throw new Error(`[${PLUGIN_NAME}] ${name}: component "${c}" not found at ${p}.json`);
        }
        const id = `c${index}`;
        const tag = `wdp-${index}-${c.toLowerCase().replace(/[^a-z0-9-]/g, '-')}`;
        index++;
        return { name: c, path: p, id, tag };
      });

      const pages: string[] = pkg.wedebug.pages || [];
      pages.forEach(p => {
        if (!fs.existsSync(path.join(miniprogramDir, `${p}.js`))) {
          throw new Error(`[${PLUGIN_NAME}] ${name}: page "${p}" not found at ${p}.js`);
        }
      });

      plugins.push({ name, miniprogramDir, components, pages });
    });

  return plugins;
}

export function getPluginPagePaths(plugins: IUIPlugin[], npmDirname: string): string[] {
  const pages: string[] = [];
  plugins.forEach(p => p.pages.forEach(page => pages.push(`${npmDirname}/${p.name}/${page}`)));
  return pages;
}

function walkFiles(dir: string, files: string[] = []) {
  fs.readdirSync(dir, { withFileTypes: true }).forEach(entry => {
    const abs = path.join(dir, entry.name);
    if (entry.isDirectory()) walkFiles(abs, files);
    else if (entry.isFile() && !/\.d\.ts$/.test(entry.name)) files.push(abs);
  });
  return files;
}

export function generateUIFiles(plugins: IUIPlugin[], npmDirname: string): IUIFile[] {
  if (!plugins.length) return [];

  const usingComponents: { [tag: string]: string } = {};
  const manifest: { npmDirname: string; packages: { [pkg: string]: { components: { [name: string]: string }; pages: string[] } } } = {
    npmDirname,
    packages: {}
  };
  const all: IUIComponent[] = [];

  plugins.forEach(p => {
    const components: { [name: string]: string } = {};
    p.components.forEach(c => {
      usingComponents[c.tag] = `/${npmDirname}/${p.name}/${c.path}`;
      components[c.name] = c.id;
      all.push(c);
    });
    manifest.packages[p.name] = { components, pages: p.pages };
  });

  const node = (c: IUIComponent, condition: string, props: string) =>
    `  <${c.tag} wx:if="{{${condition}}}" props="{{${props}}}" data-id="${c.id}" bind:close="onClose" />`;
  const wxml = [`<block wx:if="{{mode === 'panel'}}">`]
    .concat(all.map(c => node(c, `active.componentId === '${c.id}'`, 'active.props')))
    .concat(['</block>', '<block wx:else>'])
    .concat(all.map(c => node(c, `overlays.${c.id}`, `overlays.${c.id}.props`)))
    .concat(['</block>', ''])
    .join('\n');

  const files: IUIFile[] = [
    {
      relative: `${HOST_DIR}/index.json`,
      contents: Buffer.from(JSON.stringify({ component: true, usingComponents }, null, 2))
    },
    { relative: `${HOST_DIR}/index.wxml`, contents: Buffer.from(wxml) },
    {
      relative: `${HOST_DIR}/index.js`,
      contents: Buffer.from(`Component({ behaviors: [require('@we-debug/miniprogram/host-behavior')] });\n`)
    },
    {
      relative: `${HOST_DIR}/manifest.js`,
      contents: Buffer.from(
        `require('@we-debug/miniprogram').registerUIManifest(${JSON.stringify(manifest, null, 2)});\n`
      )
    }
  ];

  plugins.forEach(p => {
    walkFiles(p.miniprogramDir).forEach(abs => {
      files.push({
        relative: toPosix(path.join(npmDirname, p.name, path.relative(p.miniprogramDir, abs))),
        sourcePath: abs
      });
    });
  });

  return files;
}
```

- [ ] **Step 5: Injector 接入 UI 插件**

`packages/compiler/core/src/injector.ts`：

1. 导入改为：

```ts
import fs from 'fs';
import path from 'path';
import { PluginHost } from './plugin';
import { VirtualFile } from './file';
import { DEFAULT_NPM_DIRNAME, GENERIC_NAME, HOST_COMPONENT_NAME, HOST_DIR, PLUGIN_NAME } from './constants';
import { belongsApp, belongsPage, getAbsolutePath, hitPageFilter, lookupPages, toPosix } from './utils';
import { IUIFile, IUIPlugin, discoverUIPlugins, generateUIFiles, getPluginPagePaths } from './ui';
import { FilterOption, ICompilerOption, ICompilerPluginOption, IFile } from './types';
```

2. `IResolvedCompilerOption` 末尾追加：

```ts
  uiPlugins?: string[];
  autoDiscoverUIPlugins: boolean;
  npmDirname: string;
  projectDir: string;
```

3. `resolveCompilerOption` 的返回对象末尾（`plugins` 之后）追加：

```ts
    uiPlugins: options.uiPlugins,
    autoDiscoverUIPlugins: options.autoDiscoverUIPlugins !== false,
    npmDirname: options.npmDirname || DEFAULT_NPM_DIRNAME,
    projectDir: getAbsolutePath(options.projectDir || process.cwd())
```

4. `Injector` 类：在 `pages: string[] = [];` 之后新增 `uiPlugins: IUIPlugin[] = [];`；`init()` 中 `this.pages = lookupPages(baseDir)` 所在 try 块之后、`this.plugin.initPlugin(...)` 之前新增：

```ts
    const { projectDir, uiPlugins, autoDiscoverUIPlugins } = this.options;
    this.uiPlugins = discoverUIPlugins({ projectDir, uiPlugins, autoDiscoverUIPlugins });
```

5. 新增两个方法（放在 `transform` 之前）：

```ts
  getUIFiles(): IUIFile[] {
    return generateUIFiles(this.uiPlugins, this.options.npmDirname);
  }

  private withGenericHost(wxml: string) {
    if (!this.uiPlugins.length) return wxml;
    const name = this.options.compName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return wxml.replace(new RegExp(`<${name}(?=[\\s/>])`), `$& generic:${GENERIC_NAME}="${HOST_COMPONENT_NAME}"`);
  }
```

6. `parseWxml` 中追加 wxml 的那一行改为：

```ts
      const injectWxml =
        typeof wxml === 'function' ? wxml({ useCustomMask: code.indexOf('<page-container') > -1 }) : wxml;
      code += this.withGenericHost(injectWxml);
```

7. `parseJson` 中 `json.usingComponents[compName] = compPath;` 之后新增：

```ts
    if (this.uiPlugins.length) {
      json.usingComponents[HOST_COMPONENT_NAME] = `/${HOST_DIR}/index`;
      json.pages = json.pages || [];
      getPluginPagePaths(this.uiPlugins, this.options.npmDirname).forEach(p => {
        if (json.pages.indexOf(p) === -1) json.pages.push(p);
      });
    }
```

8. `parseScript` 中从 `const code = String(file.contents);` 到 `this.injectedAppScript = true; }` 的代码块替换为：

```ts
    const code = String(file.contents);
    const requires = [this.uiPlugins.length ? `require('./${HOST_DIR}/manifest.js')` : '', getEntryRequire(entryFile)];
    const missing = requires.filter(r => r && code.indexOf(r) === -1);
    if (missing.length) {
      file.contents = Buffer.from(`${missing.join('\n')}\n${code}`);
      this.injectedAppScript = true;
    }
```

- [ ] **Step 6: 导出新接口**

`packages/compiler/core/src/index.ts` 末尾追加：

```ts
export { IUIFile, IUIPlugin, IUIComponent, IUIDiscoverOption, discoverUIPlugins, generateUIFiles, getPluginPagePaths } from './ui';
export { HOST_COMPONENT_NAME, HOST_DIR, GENERIC_NAME, DEFAULT_NPM_DIRNAME } from './constants';
```

- [ ] **Step 7: 运行全部测试**

Run: `npm run build:compiler-core && (cd packages/compiler/core && npm test) && npm run build:cli && (cd packages/compiler/cli && npm test)`
Expected: compiler-core 的 1 + 5 个用例、cli 的 4 个用例全部 `✓`。cli 的测试项目没有 `package.json`，因此不会发现 UI 插件，输出不变。

- [ ] **Step 8: Lint 并提交**

Run: `npx eslint packages/compiler/core/test --ext .js`
Expected: 无输出。

```bash
git add packages/compiler/core
git commit -m "feat(compiler-core): 支持 UI 插件发现、宿主与清单生成"
```

---

### Task 6: cli 写出 UI 文件

**Files:**
- Modify: `packages/compiler/cli/src/index.ts`、`packages/compiler/cli/src/types.ts`、`packages/compiler/cli/src/cli.ts`、`packages/compiler/cli/README.md`
- Test: `packages/compiler/cli/test/index.test.js`

**Interfaces:**
- Consumes: Task 5 的 `Injector.getUIFiles()`、`IUIFile`、`DEFAULT_NPM_DIRNAME`。
- Produces: `IInjectOption` 不再包含 `npmDirname`；CLI 新增 `--project-dir <dir>`、`--ui-plugin <name>`（可重复）、`--no-ui-discover`。

- [ ] **Step 1: 编写失败的测试**

`packages/compiler/cli/test/index.test.js` 的 `tests` 对象中，在 `'CLI：读取配置文件并支持参数覆盖'` 之前新增：

```js
  'UI 插件：输出宿主、清单与插件文件'() {
    const root = createProject();
    const plugin = {
      'package.json': JSON.stringify({ dependencies: { 'demo-plugin': '1.0.0' } }),
      'node_modules/demo-plugin/package.json': JSON.stringify({
        name: 'demo-plugin',
        miniprogram: 'dist',
        wedebug: { components: { panel: 'panel/index' } }
      }),
      'node_modules/demo-plugin/dist/panel/index.json': '{"component":true}',
      'node_modules/demo-plugin/dist/panel/index.wxml': '<view>panel</view>'
    };
    Object.keys(plugin).forEach(f => {
      fs.mkdirSync(path.dirname(path.join(root, f)), { recursive: true });
      fs.writeFileSync(path.join(root, f), plugin[f]);
    });
    execFileSync('node', [BIN, '-b', 'src', '-o', 'dist', '-s'], { cwd: root });
    assert.ok(fs.existsSync(path.join(root, 'dist/we-debug-host/index.js')));
    assert.ok(fs.existsSync(path.join(root, 'dist/we-debug-host/manifest.js')));
    assert.strictEqual(read(root, 'dist/miniprogram_npm/demo-plugin/panel/index.wxml'), '<view>panel</view>');
    assert.ok(read(root, 'dist/pages/index/index.wxml').includes('generic:plugin-host="we-debug-host"'));

    execFileSync('node', [BIN, '-b', 'src', '-o', 'plain', '--no-ui-discover', '-s'], { cwd: root });
    assert.ok(!fs.existsSync(path.join(root, 'plain/we-debug-host')));
  },
```

- [ ] **Step 2: 运行测试，确认失败**

Run: `npm run build:cli && (cd packages/compiler/cli && npm test)`
Expected: 新用例 `✗`，报 `dist/we-debug-host/index.js` 不存在（`assert.ok` 失败）。

- [ ] **Step 3: 实现**

`packages/compiler/cli/src/types.ts`：`IInjectOption` 的声明改为：

```ts
export interface IInjectOption<T extends IAnyObject = IAnyObject> extends Omit<ICompilerOption<T>, 'npmDirname'> {
```

`packages/compiler/cli/src/index.ts`：

1. 从 `@we-debug/compiler-core` 的导入中增加 `DEFAULT_NPM_DIRNAME`、`ICompilerOption`。
2. 新增函数（放在 `isAlreadyInjected` 之前）：

```ts
function createInjector(ctx: IContext, options: IInjectOption) {
  const injectorOptions: ICompilerOption = { ...options, baseDir: ctx.baseDir, npmDirname: DEFAULT_NPM_DIRNAME };
  const injector = new Injector(injectorOptions);
  injector.init();
  return injector;
}

function writeUIFiles(ctx: IContext, injector: Injector) {
  const files = injector.getUIFiles();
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
```

3. `build()` 中把

```ts
  const injector = new Injector({ ...options, baseDir: ctx.baseDir });
  injector.init();
```

替换为 `const injector = createInjector(ctx, options);`；在 `files.forEach(...)` 循环之后新增：

```ts
  result.writtenFiles += writeUIFiles(ctx, injector);
```

4. 日志行末尾的 `` `${result.writtenFiles} files written to ${ctx.outDir}` `` 前插入 UI 插件数量，整段改为：

```ts
  ctx.log(
    `injected ${result.injectedPages.length}/${injector.pages.length} pages, ` +
      `app.json: ${result.injectedAppJson}, app.js: ${result.injectedAppScript}, ` +
      `ui plugins: ${injector.uiPlugins.length}, ` +
      `${result.writtenFiles} files written to ${ctx.outDir}`
  );
```

`packages/compiler/cli/src/cli.ts`：

1. `HELP` 中 `--exclude` 那行之后新增：

```
      --project-dir <dir>  package.json 与 node_modules 所在目录，默认当前目录
      --ui-plugin <name>   显式指定 UI 插件包名（指定后不再自动发现），可重复
      --no-ui-discover     不从依赖中自动发现 UI 插件
```

2. `VALUE_FLAGS` 中新增 `'--project-dir': 'projectDir',` 与 `'--ui-plugin': 'uiPlugins',`。
3. `LIST_KEYS` 改为 `['filter', 'exclude', 'uiPlugins']`。
4. `switch (flag)` 中 `case '-s':` 之前新增：

```ts
      case '--no-ui-discover':
        options.autoDiscoverUIPlugins = false;
        break;
```

`packages/compiler/cli/README.md`：在「## 配置项」表格末尾追加三行：

```markdown
uiPlugins | 显式指定 UI 插件包名，指定后不再自动发现 | `string[]` | -
autoDiscoverUIPlugins | 是否从项目 `package.json` 依赖中自动发现 UI 插件 | `boolean` | `true`
projectDir | `package.json` 与 `node_modules` 所在目录 | `string` | 当前工作目录
```

并在「## 插件」章节末尾追加：

```markdown
## 自定义 UI 插件

依赖中声明了 `wedebug` 字段的包会被识别为 UI 插件：其 `miniprogram` 目录会被拷贝到 `miniprogram_npm/<包名>/`，并自动生成全局宿主组件 `we-debug-host`、注册插件页面。插件开发方式见 we-debug 文档「自定义 UI 插件」。
```

- [ ] **Step 4: 运行测试，确认通过**

Run: `npm run build:cli && (cd packages/compiler/cli && npm test)`
Expected: 5 个用例全部 `✓`。

- [ ] **Step 5: Lint 并提交**

Run: `npx eslint packages/compiler/cli/test --ext .js`
Expected: 无输出。

```bash
git add packages/compiler/cli
git commit -m "feat(cli): 输出 UI 插件宿主、清单与插件文件"
```

---

### Task 7: gulp-tool 推送 UI 文件

**Files:**
- Modify: `packages/compiler/gulp-tool/src/index.ts`、`packages/compiler/gulp-tool/README.md`、`packages/compiler/gulp-tool/package.json`
- Test: `packages/compiler/gulp-tool/test/ui.test.js`

**Interfaces:**
- Consumes: Task 2 的模块级 `injector`；Task 5 的 `Injector.getUIFiles()`。
- Produces: 每个 gulp-tool 流结束时，推送扩展名在本流中出现过的 UI 文件（vinyl：`base` 为 `injector.options.baseDir`，`path` 为 `base + relative`）。

- [ ] **Step 1: 编写失败的测试**

`packages/compiler/gulp-tool/test/ui.test.js`：

```js
const fs = require('fs');
const os = require('os');
const path = require('path');
const assert = require('assert');
const Vinyl = require('vinyl');
const weDebug = require('../dist');

function write(root, files) {
  Object.keys(files).forEach(f => {
    const abs = path.join(root, f);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, files[f]);
  });
}

function run(root, relatives) {
  const src = path.join(root, 'src');
  return new Promise((resolve, reject) => {
    const out = [];
    const stream = weDebug({ baseDir: src, projectDir: root, npmDirname: 'npm' });
    stream.on('data', file => out.push(file.relative.split(path.sep).join('/')));
    stream.on('error', reject);
    stream.on('end', () => resolve(out.sort()));
    relatives.forEach(r => {
      const abs = path.join(src, r);
      stream.write(new Vinyl({ cwd: root, base: src, path: abs, contents: fs.readFileSync(abs) }));
    });
    stream.end();
  });
}

(async function main() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'we-debug-gulp-ui-'));
  write(root, {
    'package.json': JSON.stringify({ dependencies: { 'demo-plugin': '1.0.0' } }),
    'node_modules/demo-plugin/package.json': JSON.stringify({
      name: 'demo-plugin',
      miniprogram: 'dist',
      wedebug: { components: { panel: 'panel/index' } }
    }),
    'node_modules/demo-plugin/dist/panel/index.json': '{"component":true}',
    'node_modules/demo-plugin/dist/panel/index.js': 'Component({})',
    'node_modules/demo-plugin/dist/panel/index.wxml': '<view>panel</view>',
    'node_modules/demo-plugin/dist/panel/index.wxss': '.a{}',
    'src/app.json': JSON.stringify({ pages: ['pages/index/index'] }),
    'src/app.js': 'App({})',
    'src/pages/index/index.wxml': '<view>index</view>'
  });

  const wxmlOnly = await run(root, ['pages/index/index.wxml']);
  assert.deepStrictEqual(wxmlOnly, ['npm/demo-plugin/panel/index.wxml', 'pages/index/index.wxml', 'we-debug-host/index.wxml']);

  const scripts = await run(root, ['app.js', 'app.json']);
  assert.deepStrictEqual(scripts, [
    'app.js',
    'app.json',
    'npm/demo-plugin/panel/index.js',
    'npm/demo-plugin/panel/index.json',
    'we-debug-host/index.js',
    'we-debug-host/index.json',
    'we-debug-host/manifest.js'
  ]);
  console.log('✓ gulp-tool 按扩展名推送 UI 文件');
})().catch(e => {
  console.error('✗ gulp-tool 按扩展名推送 UI 文件\n', e);
  process.exitCode = 1;
});
```

`packages/compiler/gulp-tool/package.json` 的 `scripts.test` 改为：

```json
"test": "node test/index.test.js && node test/ui.test.js"
```

（两个测试分进程运行，因为 gulp-tool 的 Injector 是进程级单例。）

- [ ] **Step 2: 运行测试，确认失败**

Run: `npm run build:gulp-tool && (cd packages/compiler/gulp-tool && node test/ui.test.js)`
Expected: `✗`，输出只有业务文件，缺少 `we-debug-host/*` 与 `npm/demo-plugin/*`。

- [ ] **Step 3: 实现 flush**

`packages/compiler/gulp-tool/src/index.ts` 替换为：

```ts
import fs from 'fs';
import path from 'path';
import lead from 'lead';
import through from 'through2';
import Vinyl from 'vinyl';
import PluginError from 'plugin-error';
import { Injector, ICompilerOption, IFile } from '@we-debug/compiler-core';
import { PLUGIN_NAME } from './constants';

let injector: Injector | null = null;

function getInjector(options: ICompilerOption) {
  if (!injector) {
    const instance = new Injector(options);
    instance.init();
    injector = instance;
  }
  return injector;
}

function mpGlobalComp(options: ICompilerOption = {}) {
  // 只推送本流处理过的扩展名，保证 UI 文件经过与业务文件相同的后续处理
  const seenExtnames: { [extname: string]: true } = {};

  const stream = through.obj(
    function (file: any, _encoding: any, callback: any) {
      if (file.isNull() || file.isDirectory()) return callback(null, file);
      seenExtnames[file.extname] = true;
      try {
        getInjector(options).transform(file as IFile);
      } catch (e) {
        return callback(new PluginError(PLUGIN_NAME, e instanceof Error ? e.message : String(e)));
      }
      callback(null, file);
    },
    function (this: any, callback: any) {
      if (!injector) return callback();
      const base = injector.options.baseDir;
      injector.getUIFiles().forEach(f => {
        if (!seenExtnames[path.extname(f.relative)]) return;
        this.push(
          new Vinyl({
            cwd: process.cwd(),
            base,
            path: path.join(base, f.relative),
            contents: f.contents || fs.readFileSync(f.sourcePath as string)
          })
        );
      });
      callback();
    }
  );

  return lead(stream);
}

module.exports = mpGlobalComp;
```

`packages/compiler/gulp-tool/README.md`：配置项表格末尾追加：

```markdown
uiPlugins | 显式指定 UI 插件包名，指定后不再自动发现 | `string[]` | - | -
autoDiscoverUIPlugins | 是否从项目 `package.json` 依赖中自动发现 UI 插件 | `boolean` | `true` | -
npmDirname | UI 插件产物输出的 npm 目录，需与项目使用的 npm 处理插件一致（如 gulp-mp-npm 的 `npmDirname`） | `string` | `miniprogram_npm` | -
projectDir | `package.json` 与 `node_modules` 所在目录 | `string` | 当前工作目录 | -
```

并在文件末尾追加：

```markdown
## 自定义 UI 插件

依赖中声明了 `wedebug` 字段的包会被识别为 UI 插件。gulp-tool 会在每个流结束时，把宿主组件、清单与插件文件推入该流；一个流只推送它处理过的扩展名（例如只处理 `.js` 的流只推送 `.js` 文件），因此这些文件会和业务文件一样经过后续的 npm 处理、babel 等插件。插件开发方式见 we-debug 文档「自定义 UI 插件」。
```

- [ ] **Step 4: 运行测试，确认通过**

Run: `npm run build:gulp-tool && (cd packages/compiler/gulp-tool && npm test)`
Expected: `✓ gulp-tool 注入行为` 与 `✓ gulp-tool 按扩展名推送 UI 文件`。

- [ ] **Step 5: Lint 并提交**

Run: `npx eslint packages/compiler/gulp-tool/test --ext .js`
Expected: 无输出。

```bash
git add packages/compiler/gulp-tool
git commit -m "feat(gulp-tool): 推送 UI 插件宿主、清单与插件文件"
```

---

### Task 8: 示例插件、端到端验证与文档

**Files:**
- Create: `examples/ui-plugin-demo/` 下全部文件（见 Step 1、Step 2）
- Modify: `.gitignore`、`docs/api.md`

**Interfaces:**
- Consumes: Task 3 的 `scope` API；Task 4 的 `uiBehavior`、主组件挂载点；Task 6 的 cli。

- [ ] **Step 1: 编写示例插件**

`examples/ui-plugin-demo/plugin/package.json`：

```json
{
  "name": "wedebug-plugin-ui-demo",
  "version": "0.0.0",
  "private": true,
  "main": "miniprogram/index.js",
  "miniprogram": "miniprogram",
  "wedebug": {
    "components": {
      "panel": "components/panel/index",
      "confirm": "components/confirm/index"
    },
    "pages": ["pages/feedback/index"]
  }
}
```

`examples/ui-plugin-demo/plugin/miniprogram/index.js`：

```js
let ui = null;
let panel = null;

function install(weDebug) {
  ui = weDebug.scope('wedebug-plugin-ui-demo');
  panel = ui.createPanel({ component: 'panel', title: 'UI Demo', props: { result: '' } });
  ui.addPanel(panel);
}

function openConfirm() {
  const overlay = ui.createOverlay({ component: 'confirm' });
  return ui.showOverlay(overlay, { title: '确认支付 ¥88.88？' }).then(result => {
    ui.updatePanel(panel, { props: { result: JSON.stringify(result) } });
    return result;
  });
}

function openFeedback() {
  return ui.navigateTo('pages/feedback/index', { from: 'panel' });
}

module.exports = { install, openConfirm, openFeedback };
```

`examples/ui-plugin-demo/plugin/miniprogram/components/panel/index.json`：

```json
{
  "component": true
}
```

`examples/ui-plugin-demo/plugin/miniprogram/components/panel/index.js`：

```js
const weDebug = require('@we-debug/miniprogram');
const demo = require('../../index');

Component({
  behaviors: [weDebug.uiBehavior],
  methods: {
    onConfirm() {
      weDebug.event.emit('debug:mask:hide-modal');
      demo.openConfirm();
    },
    onFeedback() {
      weDebug.event.emit('debug:mask:hide-modal');
      demo.openFeedback();
    }
  }
});
```

`examples/ui-plugin-demo/plugin/miniprogram/components/panel/index.wxml`：

```html
<view class="demo-panel">
  <view class="demo-panel__result">result: {{props.result || '无'}}</view>
  <button class="demo-open-confirm" bindtap="onConfirm">打开浮层</button>
  <button class="demo-open-feedback" bindtap="onFeedback">打开页面</button>
</view>
```

`examples/ui-plugin-demo/plugin/miniprogram/components/confirm/index.json`：

```json
{
  "component": true
}
```

`examples/ui-plugin-demo/plugin/miniprogram/components/confirm/index.js`：

```js
const { uiBehavior } = require('@we-debug/miniprogram');

Component({
  behaviors: [uiBehavior],
  methods: {
    onOk() {
      this.close({ ok: true });
    },
    onCancel() {
      this.close({ ok: false });
    }
  }
});
```

`examples/ui-plugin-demo/plugin/miniprogram/components/confirm/index.wxml`：

```html
<view class="demo-confirm">
  <view class="demo-confirm__title">{{props.title}}</view>
  <button class="demo-confirm-ok" bindtap="onOk">确认</button>
  <button class="demo-confirm-cancel" bindtap="onCancel">取消</button>
</view>
```

`examples/ui-plugin-demo/plugin/miniprogram/components/confirm/index.wxss`：

```css
.demo-confirm {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 10000;
  padding: 24px;
  background: #fff;
  box-shadow: 0 -4px 16px rgba(0, 0, 0, 0.1);
}

.demo-confirm__title {
  margin-bottom: 16px;
  font-size: 17px;
  text-align: center;
}
```

`examples/ui-plugin-demo/plugin/miniprogram/pages/feedback/index.json`：

```json
{
  "navigationBarTitleText": "Feedback"
}
```

`examples/ui-plugin-demo/plugin/miniprogram/pages/feedback/index.js`：

```js
Page({
  data: {
    from: ''
  },
  onLoad(query) {
    this.setData({ from: query.from || '' });
  }
});
```

`examples/ui-plugin-demo/plugin/miniprogram/pages/feedback/index.wxml`：

```html
<view class="demo-feedback">from: {{from}}</view>
```

- [ ] **Step 2: 编写示例小程序**

`examples/ui-plugin-demo/package.json`：

```json
{
  "name": "we-debug-ui-plugin-demo",
  "private": true,
  "dependencies": {
    "@we-debug/core": "file:../../packages/runtime/core",
    "@we-debug/miniprogram": "file:../../packages/runtime/miniprogram",
    "wedebug-plugin-ui-demo": "file:./plugin"
  }
}
```

`examples/ui-plugin-demo/project.config.json`：

```json
{
  "appid": "touristappid",
  "projectname": "we-debug-ui-plugin-demo",
  "compileType": "miniprogram",
  "miniprogramRoot": "dist/",
  "setting": {
    "urlCheck": false,
    "es6": true,
    "packNpmManually": true,
    "packNpmRelationList": [
      {
        "packageJsonPath": "./package.json",
        "miniprogramNpmDistDir": "./dist/"
      }
    ]
  }
}
```

`examples/ui-plugin-demo/wedebug.config.js`：

```js
module.exports = {
  baseDir: 'src',
  outDir: 'dist',
  entryFile: './utils/we-debug/index'
};
```

`examples/ui-plugin-demo/src/app.json`：

```json
{
  "pages": ["pages/index/index"]
}
```

`examples/ui-plugin-demo/src/app.js`：

```js
App({});
```

`examples/ui-plugin-demo/src/utils/we-debug/index.js`：

```js
const weDebug = require('@we-debug/miniprogram');

weDebug.use(require('wedebug-plugin-ui-demo'));
weDebug.init();
```

`examples/ui-plugin-demo/src/pages/index/index.json`：

```json
{}
```

`examples/ui-plugin-demo/src/pages/index/index.js`：

```js
const weDebug = require('@we-debug/miniprogram');

Page({
  openDebug() {
    weDebug.event.emit('debug:mask:show-modal');
  }
});
```

`examples/ui-plugin-demo/src/pages/index/index.wxml`：

```html
<view class="demo-index">
  <button class="open-debug" bindtap="openDebug">打开调试面板</button>
</view>
```

`.gitignore` 末尾追加：

```
examples/ui-plugin-demo/dist
```

- [ ] **Step 3: 构建并生成示例产物**

Run:

```bash
cd "$(git rev-parse --show-toplevel)"
npm run build:core && npm run build:miniprogram && npm run build:compiler-core && npm run build:cli && npm run link
cd examples/ui-plugin-demo && npm install --no-package-lock
node ../../packages/compiler/cli/bin/we-debug.js inject
ls dist dist/we-debug-host dist/miniprogram_npm/wedebug-plugin-ui-demo
```

Expected: 日志含 `ui plugins: 1`；`dist/we-debug-host` 下有 `index.{js,json,wxml}` 与 `manifest.js`；`dist/miniprogram_npm/wedebug-plugin-ui-demo` 下有 `components`、`pages`、`index.js`；`dist/app.json` 的 `pages` 含 `miniprogram_npm/wedebug-plugin-ui-demo/pages/feedback/index`。

- [ ] **Step 4: 在开发者工具中构建 npm 并打开**

按 wechatide skill 的运行前门禁执行（`check_wechatide_status` 已通过时跳过）。先用 `wechatide build_npm -h` 确认参数，然后：

```bash
P="$(git rev-parse --show-toplevel)/examples/ui-plugin-demo"
wechatide -c Cursor open_project_window --project $P --always-on-top false
wechatide -c Cursor build_npm --project $P
wechatide -c Cursor simulator_refresh --project $P
wechatide -c Cursor get_simulator_console --project $P --command 'grep -n -i -E "error|warn"'
```

Expected: `build_npm` 成功；console 中没有 `we-debug-host`、`plugin-host`、`wdp-` 相关的报错或警告，也没有「未检测到 UI 插件清单」警告。

- [ ] **Step 5: 验证面板**

```bash
wechatide -c Cursor automation_element_action --project $P --action tap --selector .open-debug
wechatide -c Cursor simulator_screenshot --project $P
```

在截图中找到分组栏里的「UI Demo」tab，用其中心坐标点击：

```bash
wechatide -c Cursor automation_element_action --project $P --action tap --x <截图中 UI Demo 的 x> --y <截图中 UI Demo 的 y>
wechatide -c Cursor simulator_screenshot --project $P
```

（坐标需按 `simulator_screenshot` 返回的图片尺寸与视口 CSS 像素换算，换算方式见 automator skill。）

Expected: 面板区域显示 `result: 无`、「打开浮层」「打开页面」两个按钮。

- [ ] **Step 6: 验证浮层**

在面板截图中点击「打开浮层」，截图；再点击浮层上的「确认」；然后重复 Step 5 打开面板并截图。

Expected: 点击「打开浮层」后调试面板关闭，页面底部出现「确认支付 ¥88.88？」浮层；点击「确认」后浮层消失；重新打开面板后显示 `result: {"ok":true}`。

- [ ] **Step 7: 验证页面**

在面板中点击「打开页面」，截图。

Expected: 进入标题为 Feedback 的页面，显示 `from: panel`。

- [ ] **Step 8: 编写文档**

`docs/api.md` 末尾追加：

````markdown
## 自定义 UI 插件

插件可以在三种位置提供自定义 UI：调试面板中的分组视图、业务页面上的浮层、独立页面。使用自定义 UI 插件的项目需要通过 `@we-debug/cli` 或 `@we-debug/gulp-tool` 编译接入。

#### 声明组件与页面

在插件的 `package.json` 中声明，路径相对于 `miniprogram` 字段指定的目录：

```json
{
  "name": "wedebug-plugin-mock",
  "miniprogram": "miniprogram_dist",
  "wedebug": {
    "components": {
      "panel": "components/panel/index",
      "cashier": "components/cashier/index"
    },
    "pages": ["pages/feedback/index"]
  }
}
```

编译工具会自动发现项目依赖中带 `wedebug` 字段的包，完成组件注册、页面注册与产物拷贝，插件不需要编写任何编译配置。

#### weDebug.scope(packageName)

- **参数：**
  - `{string} packageName` 插件包名

- **返回值：** 以该包名为命名空间的 UI API

| 方法 | 说明 |
| - | - |
| `createPanel({ component, title, props })` | 创建面板，`component` 为 `package.json` 中声明的组件名 |
| `addPanel(panel, { group })` | 添加面板，默认分组名等于 `title` |
| `updatePanel(panel, { title, props })` | 更新面板 |
| `removePanel(panel)` | 移除面板 |
| `createOverlay({ component, props })` | 创建浮层 |
| `showOverlay(overlay, props)` | 在当前页面显示浮层，返回 Promise，组件调用 `close(result)` 时 resolve 为 `result`，被隐藏或页面卸载时 resolve 为 `undefined` |
| `hideOverlay(overlay)` | 隐藏浮层 |
| `navigateTo(page, query, { events })` | 跳转到插件页面 |
| `createCache(key)` | 创建自动带包名前缀的缓存 |

```js
export default {
  install(weDebug) {
    const ui = weDebug.scope('wedebug-plugin-mock');
    const panel = ui.createPanel({ component: 'panel', title: 'Mock' });
    ui.addPanel(panel);
  }
};
```

#### uiBehavior

插件组件通过 `uiBehavior` 获得 `props` 属性与 `close(result)` 方法：

```js
const { uiBehavior } = require('@we-debug/miniprogram');

Component({
  behaviors: [uiBehavior],
  methods: {
    onConfirm() {
      this.close({ paid: true });
    }
  }
});
```

不使用 `uiBehavior` 时，组件自行声明 `props: Object` 属性，并通过 `this.triggerEvent('close', { result })` 关闭。

完整示例见仓库 `examples/ui-plugin-demo`。
````

- [ ] **Step 9: 全量回归**

Run:

```bash
cd "$(git rev-parse --show-toplevel)"
(cd packages/runtime/core && npx jest)
(cd packages/compiler/core && npm test)
(cd packages/compiler/cli && npm test)
(cd packages/compiler/gulp-tool && npm test)
npx eslint examples --ext .js
```

Expected: 所有测试通过；ESLint 无输出。

- [ ] **Step 10: 提交**

```bash
git add examples .gitignore docs/api.md
git commit -m "docs: 新增自定义 UI 插件文档与示例"
```
