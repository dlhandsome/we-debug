# 分包注入 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 新增 `subpackage` 选项，把 we-debug 的组件、运行时、插件、入口目录全部放进分包 `we-debug-pkg` 并异步加载，主包只保留启动桩；启动桩缓存早期网络请求与错误，core 接管后补记。

**Architecture:** 编译期由 `@we-debug/compiler-core` 完成：解析选项、改写 `app.json` / `app.js`、搬迁入口目录并改写模块路径、从 `node_modules` 收集 npm 产物、生成启动桩与占位页；cli 与 gulp-tool 只负责把这些结果写盘或推入流。运行期由启动桩 `we-debug-stub.js` 先包装 `wx.request` 等方法并缓存事件，`@we-debug/core` 在 `init()` 末尾接管缓存并补发到 `store.event`。

**Tech Stack:** TypeScript（gulp + gulp-typescript 编译到 `dist`）、Node `assert` 脚本式测试（compiler 包）、jest + ts-jest（runtime core）、微信开发者工具实测。

**Spec:** `docs/superpowers/specs/2026-12-02-subpackage-injection-design.md`

## Global Constraints

- 分包默认根目录：`we-debug-pkg`；启动桩文件名：`we-debug-stub.js`；分包内 npm 目录：`miniprogram_npm`；入口搬迁目录：`entry`；占位页：`placeholder/index`。
- 启动桩缓存上限默认 `200`，挂载点 `wx.__weDebugBoot__`。
- 最低基础库 2.11.2（分包异步化）；不兼容更低版本。
- `subpackage` 默认关闭；关闭时所有现有测试的输出必须保持不变。
- 分包的 `pages` 不能为空，必须包含占位页。
- 文档、测试、注释中不得出现真实业务项目信息或公司内网信息。
- 编译包测试读取 `dist`，改完源码后必须先构建：`npm run build:compiler-core`、`npm run build:cli`、`npm run build:gulp-tool`。
- 下文所有 Run 命令都从仓库根目录开始执行。

## File Structure

| 文件 | 职责 |
|-|-|
| `packages/compiler/core/src/constants.ts` | 新增分包相关常量 |
| `packages/compiler/core/src/types.ts` | 新增 `ISubpackageOption`，`ICompilerOption.subpackage` |
| `packages/compiler/core/src/utils.ts` | 新增 `findPackageDir`（从 ui.ts 移入）、`walkFiles`（从 ui.ts 移入，可配置跳过规则）、`isInside`、`toRequirePath` |
| `packages/compiler/core/src/ui.ts` | 改用 utils 中的函数；`generateUIFiles` 新增 `hostDir` 参数 |
| `packages/compiler/core/src/npm.ts`（新建） | `collectNpmFiles`：递归收集 npm 包产物 |
| `packages/compiler/core/src/stub.ts`（新建） | `generateStub`：生成启动桩代码 |
| `packages/compiler/core/src/entry.ts`（新建） | `relocatePath`、`rewriteRequires`：入口目录搬迁与模块路径改写 |
| `packages/compiler/core/src/injector.ts` | 选项解析、`app.json` / `app.js` 分包注入、入口搬迁、输出文件、警告 |
| `packages/compiler/core/src/index.ts` | 导出新增 API |
| `packages/compiler/core/test/{npm,stub,entry,subpackage}.test.js`（新建） | 对应模块测试 |
| `packages/compiler/cli/src/{index,cli,types}.ts` | 写出搬迁后的文件、原地模式删除原文件、跳过判断、`--subpackage`、`warnings` |
| `packages/compiler/gulp-tool/src/index.ts` | flush 推送 `getOutputFiles()`，输出警告 |
| `packages/compiler/gulp-tool/test/subpackage.test.js`（新建） | gulp 分包模式测试 |
| `packages/runtime/core/src/api/boot.ts`（新建） | `getBoot`、`takeoverBoot` |
| `packages/runtime/core/src/api/network.ts` | 复用启动桩保存的原始方法，请求 id 接续 |
| `packages/runtime/core/src/api/init.ts` | 末尾调用 `takeoverBoot()` |
| `packages/runtime/core/test/boot.test.ts`（新建） | 接管与补发测试 |
| `packages/runtime/plugin-error/src/index.ts` | 订阅 `boot:error` |
| `README.md`、`docs/README.md`、`skills/we-debug-integrate/config.md`、spec | 文档 |

---

### Task 1: compiler-core 基础：常量、类型、工具函数

**Files:**
- Modify: `packages/compiler/core/src/constants.ts`
- Modify: `packages/compiler/core/src/types.ts:88-105`
- Modify: `packages/compiler/core/src/utils.ts`
- Modify: `packages/compiler/core/src/ui.ts:51-60,131-139,141`
- Test: `packages/compiler/core/test/ui.test.js`（现有，回归）

**Interfaces:**
- Produces:
  - 常量 `DEFAULT_SUBPACKAGE_ROOT = 'we-debug-pkg'`、`DEFAULT_BOOT_BUFFER_SIZE = 200`、`STUB_FILE = 'we-debug-stub.js'`、`SUBPACKAGE_NPM_DIRNAME = 'miniprogram_npm'`、`SUBPACKAGE_ENTRY_DIR = 'entry'`、`PLACEHOLDER_PAGE = 'placeholder/index'`、`WE_DEBUG_SCOPE = '@we-debug/'`、`COMPILER_PACKAGES: string[]`
  - `interface ISubpackageOption { root?: string; bufferSize?: number }`；`ICompilerOption.subpackage?: boolean | ISubpackageOption`
  - `findPackageDir(name: string, fromDir: string): string`（找不到返回 `''`）
  - `walkFiles(dir: string, skip?: RegExp, files?: string[]): string[]`（跳过 `node_modules`、`.git` 目录与匹配 `skip` 的文件，默认 `/\.d\.ts$/`）
  - `isInside(target: string, dir: string): boolean`
  - `toRequirePath(fromDir: string, target: string): string`（posix，保证以 `./` 或 `../` 开头）
  - `generateUIFiles(plugins, npmDirname, hostDir = HOST_DIR)`

- [ ] **Step 1: 新增常量**

在 `packages/compiler/core/src/constants.ts` 末尾追加：

```ts
export const DEFAULT_SUBPACKAGE_ROOT = 'we-debug-pkg';

export const DEFAULT_BOOT_BUFFER_SIZE = 200;

export const STUB_FILE = 'we-debug-stub.js';

export const SUBPACKAGE_NPM_DIRNAME = 'miniprogram_npm';

export const SUBPACKAGE_ENTRY_DIR = 'entry';

export const PLACEHOLDER_PAGE = 'placeholder/index';

export const WE_DEBUG_SCOPE = '@we-debug/';

/** 只在 node 端使用、不需要拷进分包的包 */
export const COMPILER_PACKAGES = ['@we-debug/cli', '@we-debug/gulp-tool', '@we-debug/compiler-core'];
```

- [ ] **Step 2: 新增类型**

在 `packages/compiler/core/src/types.ts` 的 `ICompilerOption` 之前加入：

```ts
export interface ISubpackageOption {
  /** 分包根目录，默认 we-debug-pkg */
  root?: string;
  /** 启动桩缓存的早期事件条数上限，默认 200 */
  bufferSize?: number;
}
```

并在 `ICompilerOption` 的 `projectDir?: string;` 之后加入：

```ts
  /** 把 we-debug 放进分包并异步加载，主包只保留启动桩 */
  subpackage?: boolean | ISubpackageOption;
```

- [ ] **Step 3: 把 `findPackageDir`、`walkFiles` 移入 utils，并新增 `isInside`、`toRequirePath`**

在 `packages/compiler/core/src/utils.ts` 末尾追加：

```ts
/** 按 node 解析规则从 fromDir 逐级向上查找包目录，找不到返回空字符串 */
export function findPackageDir(name: string, fromDir: string): string {
  let dir = fromDir;
  for (;;) {
    const candidate = path.join(dir, 'node_modules', name);
    if (fs.existsSync(path.join(candidate, 'package.json'))) return candidate;
    const parent = path.dirname(dir);
    if (parent === dir) return '';
    dir = parent;
  }
}

export function walkFiles(dir: string, skip: RegExp = /\.d\.ts$/, files: string[] = []) {
  fs.readdirSync(dir, { withFileTypes: true }).forEach(entry => {
    const abs = path.join(dir, entry.name);
    if (entry.isDirectory() && entry.name !== 'node_modules' && entry.name !== '.git') walkFiles(abs, skip, files);
    else if (entry.isFile() && !skip.test(entry.name)) files.push(abs);
  });
  return files;
}

export const isInside = (target: string, dir: string) => target === dir || target.indexOf(dir + path.sep) === 0;

export function toRequirePath(fromDir: string, target: string) {
  const rel = toPosix(path.relative(fromDir, target));
  return /^\.\.?\//.test(rel) ? rel : `./${rel}`;
}
```

- [ ] **Step 4: ui.ts 改用 utils，`generateUIFiles` 支持 `hostDir`**

在 `packages/compiler/core/src/ui.ts` 中：

1. 删除本文件内的 `findPackageDir`（51-60 行）与 `walkFiles`（131-139 行）两个函数。
2. 把 `import { toPosix } from './utils';` 改为 `import { findPackageDir, toPosix, walkFiles } from './utils';`。
3. 把 `generateUIFiles` 签名改为：

```ts
export function generateUIFiles(plugins: IUIPlugin[], npmDirname: string, hostDir: string = HOST_DIR): IUIFile[] {
```

4. 把函数体内 5 处 `` `${HOST_DIR}/ `` 全部替换为 `` `${hostDir}/ ``（`index.json`、`index.wxml`、`index.wxss`、`index.js`、`manifest.js`）。

- [ ] **Step 5: 构建并跑现有测试，确认无回归**

Run: `npm run build:compiler-core && cd packages/compiler/core && npm test`
Expected: 全部 `✓`，退出码 0。

- [ ] **Step 6: Commit**

```bash
git add packages/compiler/core/src
git commit -m "refactor(compiler-core): add subpackage constants and shared fs utils"
```

---

### Task 2: npm 产物收集 `collectNpmFiles`

**Files:**
- Create: `packages/compiler/core/src/npm.ts`
- Modify: `packages/compiler/core/src/index.ts`
- Modify: `packages/compiler/core/package.json`（test 脚本）
- Test: `packages/compiler/core/test/npm.test.js`

**Interfaces:**
- Consumes: `findPackageDir`、`walkFiles`、`toPosix`（Task 1），`IUIFile`（ui.ts）
- Produces: `collectNpmFiles(names: string[], fromDir: string, npmDirname: string): IUIFile[]`
  - 有 `miniprogram` 字段的包拷贝该目录；没有的拷贝 `main` 所在目录，`main` 不是该目录下的 `index.js` 时额外生成 `index.js`：`module.exports = require('./<main 去掉 .js>');\n`
  - 递归 `dependencies`，按包名去重；跳过 `.d.ts`、`.map`、`.less`
  - 包找不到时抛错 `[@we-debug/compiler-core] npm package <name> not found in node_modules`；产物目录不存在时抛错 `... <name>: <dir> not found, build the package first`

- [ ] **Step 1: 写失败测试**

创建 `packages/compiler/core/test/npm.test.js`：

```js
const fs = require('fs');
const os = require('os');
const path = require('path');
const assert = require('assert');
const { collectNpmFiles } = require('../dist');

function write(root, files) {
  Object.keys(files).forEach(f => {
    const abs = path.join(root, f);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, files[f]);
  });
}

function createProject() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'we-debug-npm-'));
  write(root, {
    'node_modules/@we-debug/miniprogram/package.json': JSON.stringify({
      name: '@we-debug/miniprogram',
      miniprogram: 'dist',
      main: 'dist/index.js',
      dependencies: { '@we-debug/core': '1.0.0' }
    }),
    'node_modules/@we-debug/miniprogram/dist/index.js': 'module.exports = require("@we-debug/core")',
    'node_modules/@we-debug/miniprogram/dist/index/index.wxml': '<view />',
    'node_modules/@we-debug/miniprogram/dist/index/index.less': '.a{}',
    'node_modules/@we-debug/miniprogram/dist/index.d.ts': 'export {}',
    'node_modules/@we-debug/core/package.json': JSON.stringify({
      name: '@we-debug/core',
      main: 'dist/index.js',
      dependencies: { deepmerge: '4.0.0', '@we-debug/miniprogram': '1.0.0' }
    }),
    'node_modules/@we-debug/core/dist/index.js': 'require("deepmerge")',
    'node_modules/@we-debug/core/dist/index.js.map': '{}',
    'node_modules/@we-debug/core/src/index.ts': 'ignored',
    'node_modules/@we-debug/core/node_modules/deepmerge/package.json': JSON.stringify({
      name: 'deepmerge',
      main: 'dist/cjs.js'
    }),
    'node_modules/@we-debug/core/node_modules/deepmerge/dist/cjs.js': 'module.exports = {}'
  });
  return root;
}

const tests = {
  '递归拷贝依赖，跳过类型声明、sourcemap 与 less'() {
    const root = createProject();
    const files = {};
    collectNpmFiles(['@we-debug/miniprogram'], root, 'we-debug-pkg/miniprogram_npm').forEach(f => {
      files[f.relative] = f;
    });
    assert.deepStrictEqual(Object.keys(files).sort(), [
      'we-debug-pkg/miniprogram_npm/@we-debug/core/index.js',
      'we-debug-pkg/miniprogram_npm/@we-debug/miniprogram/index.js',
      'we-debug-pkg/miniprogram_npm/@we-debug/miniprogram/index/index.wxml',
      'we-debug-pkg/miniprogram_npm/deepmerge/cjs.js',
      'we-debug-pkg/miniprogram_npm/deepmerge/index.js'
    ]);
    assert.strictEqual(
      files['we-debug-pkg/miniprogram_npm/@we-debug/core/index.js'].sourcePath,
      path.join(root, 'node_modules/@we-debug/core/dist/index.js')
    );
    assert.strictEqual(
      String(files['we-debug-pkg/miniprogram_npm/deepmerge/index.js'].contents),
      `module.exports = require('./cjs');\n`
    );
  },

  依赖缺失时报错() {
    const root = createProject();
    fs.rmSync(path.join(root, 'node_modules/@we-debug/core'), { recursive: true });
    assert.throws(
      () => collectNpmFiles(['@we-debug/miniprogram'], root, 'npm'),
      /npm package @we-debug\/core not found/
    );
  },

  产物目录不存在时报错() {
    const root = createProject();
    fs.rmSync(path.join(root, 'node_modules/@we-debug/miniprogram/dist'), { recursive: true });
    assert.throws(
      () => collectNpmFiles(['@we-debug/miniprogram'], root, 'npm'),
      /@we-debug\/miniprogram: dist not found, build the package first/
    );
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

把 `packages/compiler/core/package.json` 的 test 脚本改为：

```json
"test": "node test/injector.test.js && node test/ui.test.js && node test/npm.test.js"
```

- [ ] **Step 2: 跑测试确认失败**

Run: `cd packages/compiler/core && node test/npm.test.js`
Expected: FAIL，`collectNpmFiles is not a function`。

- [ ] **Step 3: 实现**

创建 `packages/compiler/core/src/npm.ts`：

```ts
import fs from 'fs';
import path from 'path';
import { PLUGIN_NAME } from './constants';
import { IUIFile } from './ui';
import { findPackageDir, toPosix, walkFiles } from './utils';

const SKIP_FILE = /\.(d\.ts|map|less)$/;

/**
 * 从 node_modules 收集 npm 包及其 dependencies 的小程序产物，输出到 npmDirname/<包名>/
 */
export function collectNpmFiles(names: string[], fromDir: string, npmDirname: string): IUIFile[] {
  const files: IUIFile[] = [];
  const visited: { [name: string]: true } = {};

  const visit = (name: string, from: string) => {
    if (visited[name]) return;
    visited[name] = true;

    const dir = findPackageDir(name, from);
    if (!dir) throw new Error(`[${PLUGIN_NAME}] npm package ${name} not found in node_modules`);
    const pkg = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf-8'));
    const main = pkg.main || 'index.js';
    const srcDir = path.join(dir, pkg.miniprogram || path.dirname(main));
    if (!fs.existsSync(srcDir)) {
      throw new Error(`[${PLUGIN_NAME}] ${name}: ${toPosix(path.relative(dir, srcDir))} not found, build the package first`);
    }

    const destDir = `${npmDirname}/${name}`;
    walkFiles(srcDir, SKIP_FILE).forEach(abs => {
      files.push({ relative: `${destDir}/${toPosix(path.relative(srcDir, abs))}`, sourcePath: abs });
    });
    if (!pkg.miniprogram) {
      const mainRel = toPosix(path.relative(srcDir, path.join(dir, main))).replace(/\.js$/, '');
      if (mainRel !== 'index') {
        files.push({ relative: `${destDir}/index.js`, contents: Buffer.from(`module.exports = require('./${mainRel}');\n`) });
      }
    }

    Object.keys(pkg.dependencies || {}).forEach(dep => visit(dep, dir));
  };

  names.forEach(name => visit(name, fromDir));
  return files;
}
```

在 `packages/compiler/core/src/index.ts` 末尾追加：

```ts
export { collectNpmFiles } from './npm';
```

- [ ] **Step 4: 构建并跑测试**

Run: `npm run build:compiler-core && cd packages/compiler/core && npm test`
Expected: 全部 `✓`。

- [ ] **Step 5: Commit**

```bash
git add packages/compiler/core
git commit -m "feat(compiler-core): collect npm package outputs for subpackage"
```

---

### Task 3: 启动桩 `generateStub`

**Files:**
- Create: `packages/compiler/core/src/stub.ts`
- Modify: `packages/compiler/core/src/index.ts`
- Modify: `packages/compiler/core/package.json`
- Test: `packages/compiler/core/test/stub.test.js`

**Interfaces:**
- Produces: `generateStub(option: { entry: string; manifest?: string; bufferSize: number }): string`
- 运行期产物 `wx.__weDebugBoot__`：

```ts
{
  events: { type: 'network:request-start' | 'network:request-finished' | 'error'; payload: any }[];
  dropped: number;     // 超出上限被丢弃的条数
  lastId: number;      // 已分配的最大请求 id
  originals: { [method: string]: Function };  // 被包装前的 wx.request / downloadFile / uploadFile
  emit: ((type: string, payload: any) => void) | null;
  takeover(emit: (type: string, payload: any) => void): IBootEvent[];  // 返回并清空缓存、之后直接转发、移除 onError 监听
}
```

- 网络事件 payload 与 core `network.ts` 一致：start `{ id, method, option, startTime }`；finished `{ id, method, option, startTime, endTime, response | error }`。

- [ ] **Step 1: 写失败测试**

创建 `packages/compiler/core/test/stub.test.js`：

```js
const vm = require('vm');
const assert = require('assert');
const { generateStub } = require('../dist');

function createWx() {
  const errorHandlers = [];
  return {
    errorHandlers,
    request(opt) {
      this.lastRequest = opt;
    },
    onError(fn) {
      errorHandlers.push(fn);
    },
    offError(fn) {
      errorHandlers.splice(errorHandlers.indexOf(fn), 1);
    }
  };
}

function run(code, wx, withAsync = true) {
  const loaded = [];
  const errors = [];
  const req = () => {
    throw new Error('sync require is not expected');
  };
  if (withAsync) {
    req.async = p => {
      loaded.push(p);
      return Promise.resolve({});
    };
  }
  vm.runInNewContext(code, { wx, require: req, console: { error: (...args) => errors.push(args) } });
  return { loaded, errors };
}

const flush = () => new Promise(resolve => setTimeout(resolve));

const tests = {
  '缓存网络请求与错误，超出上限丢弃最早的记录'() {
    const wx = createWx();
    run(generateStub({ entry: './we-debug-pkg/entry/index.js', bufferSize: 2 }), wx);
    const boot = wx.__weDebugBoot__;
    wx.request({ url: 'https://example.com', success() {} });
    wx.lastRequest.success({ statusCode: 200 });
    wx.errorHandlers[0]('boom');
    assert.deepStrictEqual(
      boot.events.map(e => e.type),
      ['network:request-finished', 'error']
    );
    assert.strictEqual(boot.dropped, 1);
    assert.strictEqual(boot.lastId, 1);
    assert.strictEqual(boot.events[0].payload.response.statusCode, 200);
    assert.strictEqual(boot.events[1].payload, 'boom');
    assert.strictEqual(typeof boot.originals.request, 'function');
  },

  'takeover 返回缓存，之后直接转发并移除错误监听'() {
    const wx = createWx();
    run(generateStub({ entry: './e.js', bufferSize: 10 }), wx);
    wx.request({ url: 'https://example.com' });
    const forwarded = [];
    const events = wx.__weDebugBoot__.takeover(type => forwarded.push(type));
    assert.deepStrictEqual(
      events.map(e => e.type),
      ['network:request-start']
    );
    wx.lastRequest.fail({ errMsg: 'fail' });
    assert.deepStrictEqual(forwarded, ['network:request-finished']);
    assert.strictEqual(wx.errorHandlers.length, 0);
    assert.deepStrictEqual(wx.__weDebugBoot__.events, []);
  },

  async 先加载清单再加载入口() {
    const wx = createWx();
    const { loaded } = run(
      generateStub({ entry: './we-debug-pkg/entry/index.js', manifest: './we-debug-pkg/we-debug-host/manifest.js', bufferSize: 10 }),
      wx
    );
    await flush();
    assert.deepStrictEqual(loaded, ['./we-debug-pkg/we-debug-host/manifest.js', './we-debug-pkg/entry/index.js']);
  },

  '不支持 require.async 时输出错误且不抛出'() {
    const wx = createWx();
    const { errors } = run(generateStub({ entry: './e.js', bufferSize: 10 }), wx, false);
    assert.strictEqual(errors.length, 1);
  },

  重复执行不会重复包装() {
    const wx = createWx();
    const original = wx.request;
    run(generateStub({ entry: './e.js', bufferSize: 10 }), wx);
    const boot = wx.__weDebugBoot__;
    run(generateStub({ entry: './e.js', bufferSize: 10 }), wx);
    assert.strictEqual(wx.__weDebugBoot__, boot);
    assert.strictEqual(boot.originals.request, original);
  }
};

(async function main() {
  let failed = 0;
  for (const name of Object.keys(tests)) {
    try {
      await tests[name]();
      console.log(`✓ ${name}`);
    } catch (e) {
      failed++;
      console.error(`✗ ${name}\n`, e);
    }
  }
  process.exitCode = failed ? 1 : 0;
})();
```

test 脚本追加 `&& node test/stub.test.js`。

- [ ] **Step 2: 跑测试确认失败**

Run: `cd packages/compiler/core && node test/stub.test.js`
Expected: FAIL，`generateStub is not a function`。

- [ ] **Step 3: 实现**

创建 `packages/compiler/core/src/stub.ts`：

```ts
export interface IStubOption {
  /** 入口文件路径，相对 app.js */
  entry: string;
  /** UI 插件清单路径，相对 app.js */
  manifest?: string;
  bufferSize: number;
}

const load = (option: IStubOption) =>
  option.manifest
    ? `require.async('${option.manifest}').then(function () { return require.async('${option.entry}'); })`
    : `require.async('${option.entry}')`;

/**
 * 主包启动桩：分包加载完成前先接管网络请求与错误并缓存，core 加载后通过 takeover 接手。
 * 运行在业务 app.js 之前，只能使用 ES5 语法且不依赖任何 npm 包。
 */
export function generateStub(option: IStubOption) {
  return `(function () {
  if (typeof wx === 'undefined' || wx.__weDebugBoot__) return;
  var limit = ${option.bufferSize};
  var boot = { events: [], dropped: 0, lastId: 0, originals: {}, emit: null, takeover: takeover };
  wx.__weDebugBoot__ = boot;

  function record(type, payload) {
    if (boot.emit) return boot.emit(type, payload);
    if (boot.events.length >= limit) {
      boot.events.shift();
      boot.dropped++;
    }
    boot.events.push({ type: type, payload: payload });
  }

  ['request', 'downloadFile', 'uploadFile'].forEach(function (method) {
    var original = wx[method];
    if (typeof original !== 'function') return;
    boot.originals[method] = original;
    var wrapped = function (opt) {
      opt = opt || {};
      var out = Object.assign({}, opt);
      var id = ++boot.lastId;
      var startTime = Date.now();
      out.header = out.header || {};
      out.data = out.data || {};
      record('network:request-start', { id: id, method: method, option: out, startTime: startTime });
      function finish(key, res) {
        var payload = { id: id, method: method, option: out, startTime: startTime, endTime: Date.now() };
        payload[key] = res;
        record('network:request-finished', payload);
      }
      out.success = function (res) {
        finish('response', res);
        if (typeof opt.success === 'function') opt.success.apply(this, arguments);
      };
      out.fail = function (err) {
        finish('error', err);
        if (typeof opt.fail === 'function') opt.fail.apply(this, arguments);
      };
      return original.call(wx, out);
    };
    Object.defineProperty(wx, method, { configurable: true, get: function () { return wrapped; } });
  });

  function onError(err) {
    record('error', err);
  }
  if (typeof wx.onError === 'function') wx.onError(onError);

  function takeover(emit) {
    var events = boot.events;
    boot.events = [];
    boot.emit = emit;
    if (typeof wx.offError === 'function') wx.offError(onError);
    return events;
  }

  function fail(e) {
    console.error('[we-debug] load subpackage failed', e);
  }
  if (typeof require.async !== 'function') return fail(new Error('require.async is not supported'));
  ${load(option)}.catch(fail);
})();
`;
}
```

在 `packages/compiler/core/src/index.ts` 末尾追加：

```ts
export { generateStub, IStubOption } from './stub';
```

- [ ] **Step 4: 构建并跑测试**

Run: `npm run build:compiler-core && cd packages/compiler/core && npm test`
Expected: 全部 `✓`。

- [ ] **Step 5: Commit**

```bash
git add packages/compiler/core
git commit -m "feat(compiler-core): generate boot stub that buffers early network and error events"
```

---

### Task 4: 入口目录搬迁与模块路径改写

**Files:**
- Create: `packages/compiler/core/src/entry.ts`
- Modify: `packages/compiler/core/src/index.ts`
- Modify: `packages/compiler/core/package.json`
- Test: `packages/compiler/core/test/entry.test.js`

**Interfaces:**
- Consumes: `isInside`、`toPosix`、`toRequirePath`（Task 1）
- Produces:

```ts
export interface IEntryRelocation {
  baseDir: string;     // 小程序根目录（绝对路径）
  entryDir: string;    // 入口文件所在目录（绝对路径）
  targetDir: string;   // <baseDir>/<root>/entry
  mainNpmDir: string;  // <baseDir>/<npmDirname>
  subNpmDir: string;   // <baseDir>/<root>/miniprogram_npm
}
export function relocatePath(r: IEntryRelocation, absPath: string): string;
export function rewriteRequires(r: IEntryRelocation, fromFile: string, code: string): string;
```

改写规则：入口目录内部的相对路径不变；指向外部的相对路径按新位置重算；裸模块名不变（小程序会先查分包的 `miniprogram_npm`，找不到再向上查主包）；指向 `<mainNpmDir>/@we-debug/` 的相对路径或 `/` 开头的绝对路径改到 `subNpmDir`。识别 `require('x')`、`import('x')`、`import ... from 'x'`、`import 'x'`。

- [ ] **Step 1: 写失败测试**

创建 `packages/compiler/core/test/entry.test.js`：

```js
const path = require('path');
const assert = require('assert');
const { rewriteRequires, relocatePath } = require('../dist');

const base = path.resolve('/project/src');
const r = {
  baseDir: base,
  entryDir: path.join(base, 'we-debug'),
  targetDir: path.join(base, 'we-debug-pkg/entry'),
  mainNpmDir: path.join(base, 'npm'),
  subNpmDir: path.join(base, 'we-debug-pkg/miniprogram_npm')
};
const entry = path.join(base, 'we-debug/index.js');

const tests = {
  入口目录内的文件搬到分包() {
    assert.strictEqual(relocatePath(r, entry), path.join(base, 'we-debug-pkg/entry/index.js'));
    assert.strictEqual(
      relocatePath(r, path.join(base, 'we-debug/groups/a.js')),
      path.join(base, 'we-debug-pkg/entry/groups/a.js')
    );
    assert.strictEqual(relocatePath(r, path.join(base, 'pages/a.js')), path.join(base, 'pages/a.js'));
  },

  入口目录内部的相对路径保持不变() {
    const code = `require('./groups/common')`;
    assert.strictEqual(rewriteRequires(r, entry, code), code);
  },

  指向入口目录外部的相对路径指回主包() {
    assert.strictEqual(rewriteRequires(r, entry, `require('../utils/format')`), `require('../../utils/format')`);
  },

  裸模块名保持不变() {
    const code = `const w = require('@we-debug/miniprogram');\nimport x from 'some-pkg';`;
    assert.strictEqual(rewriteRequires(r, entry, code), code);
  },

  '指向主包 npm 目录中 @we-debug 的路径改到分包'() {
    assert.strictEqual(
      rewriteRequires(r, entry, `require("../npm/@we-debug/miniprogram/index.js")`),
      `require("../miniprogram_npm/@we-debug/miniprogram/index.js")`
    );
  },

  '指向主包 npm 目录中其他包的路径指回主包'() {
    assert.strictEqual(
      rewriteRequires(r, entry, `require("../npm/some-pkg/index.js")`),
      `require("../../npm/some-pkg/index.js")`
    );
  },

  'import 语法与绝对路径'() {
    const code = [
      `import a from '../utils/a';`,
      `import '../utils/b';`,
      `const c = require('/npm/@we-debug/core/index.js');`,
      `const d = import('../utils/d');`
    ].join('\n');
    assert.strictEqual(
      rewriteRequires(r, entry, code),
      [
        `import a from '../../utils/a';`,
        `import '../../utils/b';`,
        `const c = require('/we-debug-pkg/miniprogram_npm/@we-debug/core/index.js');`,
        `const d = import('../../utils/d');`
      ].join('\n')
    );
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

test 脚本追加 `&& node test/entry.test.js`。

- [ ] **Step 2: 跑测试确认失败**

Run: `cd packages/compiler/core && node test/entry.test.js`
Expected: FAIL，`relocatePath is not a function`。

- [ ] **Step 3: 实现**

创建 `packages/compiler/core/src/entry.ts`：

```ts
import path from 'path';
import { isInside, toPosix, toRequirePath } from './utils';

export interface IEntryRelocation {
  baseDir: string;
  entryDir: string;
  targetDir: string;
  mainNpmDir: string;
  subNpmDir: string;
}

const SPECIFIER = /(\brequire\s*\(\s*|\bimport\s*\(\s*|\bfrom\s*|\bimport\s+)(['"])([^'"]+)\2/g;

export function relocatePath(r: IEntryRelocation, absPath: string) {
  return isInside(absPath, r.entryDir) ? path.join(r.targetDir, path.relative(r.entryDir, absPath)) : absPath;
}

function toSubNpm(r: IEntryRelocation, target: string) {
  return isInside(target, path.join(r.mainNpmDir, '@we-debug'))
    ? path.join(r.subNpmDir, path.relative(r.mainNpmDir, target))
    : target;
}

function rewriteSpecifier(r: IEntryRelocation, fromFile: string, spec: string) {
  if (spec.charAt(0) === '/') {
    return `/${toPosix(path.relative(r.baseDir, toSubNpm(r, path.join(r.baseDir, spec))))}`;
  }
  if (spec.charAt(0) !== '.') return spec;
  const target = path.resolve(path.dirname(fromFile), spec);
  if (isInside(target, r.entryDir)) return spec;
  return toRequirePath(path.dirname(relocatePath(r, fromFile)), toSubNpm(r, target));
}

/** 改写入口目录内文件的模块路径，使其搬到 targetDir 后仍指向原来的目标 */
export function rewriteRequires(r: IEntryRelocation, fromFile: string, code: string) {
  return code.replace(
    SPECIFIER,
    (_match, prefix: string, quote: string, spec: string) => `${prefix}${quote}${rewriteSpecifier(r, fromFile, spec)}${quote}`
  );
}
```

在 `packages/compiler/core/src/index.ts` 末尾追加：

```ts
export { IEntryRelocation, relocatePath, rewriteRequires } from './entry';
```

- [ ] **Step 4: 构建并跑测试**

Run: `npm run build:compiler-core && cd packages/compiler/core && npm test`
Expected: 全部 `✓`。

- [ ] **Step 5: Commit**

```bash
git add packages/compiler/core
git commit -m "feat(compiler-core): relocate entry directory and rewrite module paths"
```

---

### Task 5: Injector 分包模式

**Files:**
- Modify: `packages/compiler/core/src/injector.ts`（整体替换为下方内容）
- Modify: `packages/compiler/core/src/index.ts`
- Modify: `packages/compiler/core/package.json`
- Test: `packages/compiler/core/test/subpackage.test.js`

**Interfaces:**
- Consumes: Task 1~4 的全部导出
- Produces（cli 与 gulp-tool 使用）：
  - `IResolvedCompilerOption.subpackage: IResolvedSubpackage | null`，`interface IResolvedSubpackage { root: string; bufferSize: number }`
  - `getStubRequire(): string` → `` `require('./we-debug-stub.js')` ``
  - `getEntryDir(entryFile: string): string`
  - `Injector#warnings: string[]`
  - `Injector#relocation: IEntryRelocation | null`
  - `Injector#getOutputFiles(): IUIFile[]`（UI 文件 + 分包模式下的 npm 产物、占位页、启动桩；按 `relative` 去重）
  - `Injector#resolveOutputPath(absPath: string): string`
  - `Injector#checkMainNpm(dir: string): void`

- [ ] **Step 1: 写失败测试**

创建 `packages/compiler/core/test/subpackage.test.js`：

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

function createProject(extra) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'we-debug-sub-'));
  write(
    root,
    Object.assign(
      {
        'package.json': JSON.stringify({
          devDependencies: {
            '@we-debug/miniprogram': '1.0.0',
            '@we-debug/plugin-navigate': '1.0.0',
            '@we-debug/cli': '1.0.0'
          }
        }),
        'node_modules/@we-debug/miniprogram/package.json': JSON.stringify({
          name: '@we-debug/miniprogram',
          miniprogram: 'dist',
          dependencies: { '@we-debug/core': '1.0.0' }
        }),
        'node_modules/@we-debug/miniprogram/dist/index/index.js': 'Component({})',
        'node_modules/@we-debug/core/package.json': JSON.stringify({ name: '@we-debug/core', main: 'dist/index.js' }),
        'node_modules/@we-debug/core/dist/index.js': 'module.exports = {}',
        'node_modules/@we-debug/plugin-navigate/package.json': JSON.stringify({
          name: '@we-debug/plugin-navigate',
          main: 'dist/index.js'
        }),
        'node_modules/@we-debug/plugin-navigate/dist/index.js': 'module.exports = {}',
        'src/app.json': JSON.stringify({
          pages: ['pages/index/index'],
          subPackages: [{ root: 'sub', pages: ['a/a'] }],
          componentPlaceholder: { foo: 'view' }
        }),
        'src/app.js': 'App({})',
        'src/pages/index/index.wxml': '<view>index</view>',
        'src/pages/index/index.js': `const w = require('@we-debug/miniprogram')`,
        'src/utils/we-debug/index.js': `require('../format')\nrequire('@we-debug/miniprogram')`,
        'src/utils/format.js': 'module.exports = {}'
      },
      extra || {}
    )
  );
  return root;
}

function createInjector(root, options) {
  const injector = new Injector(
    Object.assign(
      {
        baseDir: path.join(root, 'src'),
        projectDir: root,
        entryFile: './utils/we-debug/index',
        subpackage: true,
        autoDiscoverUIPlugins: false
      },
      options
    )
  );
  injector.init();
  return injector;
}

function createFile(root, relative) {
  const abs = path.join(root, 'src', relative);
  return new VirtualFile({ base: path.join(root, 'src'), path: abs, contents: fs.readFileSync(abs) });
}

function transform(injector, root, relative) {
  const file = createFile(root, relative);
  injector.transform(file);
  return String(file.contents);
}

function outputMap(injector) {
  const files = {};
  injector.getOutputFiles().forEach(f => {
    files[f.relative] = f;
  });
  return files;
}

const UI_PLUGIN = {
  'package.json': JSON.stringify({ devDependencies: { '@we-debug/miniprogram': '1.0.0', 'demo-plugin': '1.0.0' } }),
  'node_modules/demo-plugin/package.json': JSON.stringify({
    name: 'demo-plugin',
    miniprogram: 'dist',
    wedebug: { components: { panel: 'panel/index' }, pages: ['pages/feedback/index'] }
  }),
  'node_modules/demo-plugin/dist/panel/index.json': '{"component":true}',
  'node_modules/demo-plugin/dist/pages/feedback/index.js': 'Page({})'
};

const tests = {
  'app.json 写入分包、占位组件与全局组件'() {
    const root = createProject();
    const json = JSON.parse(transform(createInjector(root), root, 'app.json'));
    assert.strictEqual(
      json.usingComponents['we-debug'],
      '/we-debug-pkg/miniprogram_npm/@we-debug/miniprogram/index/index'
    );
    assert.deepStrictEqual(json.componentPlaceholder, { foo: 'view', 'we-debug': 'view' });
    assert.deepStrictEqual(json.subPackages, [
      { root: 'sub', pages: ['a/a'] },
      { root: 'we-debug-pkg', pages: ['placeholder/index'] }
    ]);
    assert.strictEqual(json.subpackages, undefined);
    assert.deepStrictEqual(json.pages, ['pages/index/index']);
  },

  'app.js 只注入启动桩且重复转换不变'() {
    const root = createProject();
    const injector = createInjector(root);
    const first = transform(injector, root, 'app.js');
    assert.strictEqual(first, `require('./we-debug-stub.js')\nApp({})`);
    write(root, { 'src/app.js': first });
    assert.strictEqual(transform(injector, root, 'app.js'), first);
  },

  入口目录文件搬入分包并改写引用() {
    const root = createProject();
    const file = createFile(root, 'utils/we-debug/index.js');
    createInjector(root).transform(file);
    assert.strictEqual(file.path, path.join(root, 'src/we-debug-pkg/entry/index.js'));
    assert.strictEqual(String(file.contents), `require('../../utils/format')\nrequire('@we-debug/miniprogram')`);
  },

  输出启动桩占位页与分包npm产物() {
    const root = createProject();
    const injector = createInjector(root);
    const files = outputMap(injector);
    [
      'we-debug-stub.js',
      'we-debug-pkg/placeholder/index.js',
      'we-debug-pkg/placeholder/index.json',
      'we-debug-pkg/placeholder/index.wxml',
      'we-debug-pkg/miniprogram_npm/@we-debug/miniprogram/index/index.js',
      'we-debug-pkg/miniprogram_npm/@we-debug/core/index.js',
      'we-debug-pkg/miniprogram_npm/@we-debug/plugin-navigate/index.js'
    ].forEach(f => assert.ok(files[f], `missing ${f}`));
    assert.ok(!Object.keys(files).some(f => f.includes('@we-debug/cli')));
    assert.strictEqual(injector.resolveOutputPath(path.join(root, 'src/utils/we-debug/a.png')), path.join(root, 'src/we-debug-pkg/entry/a.png'));
    const stub = String(files['we-debug-stub.js'].contents);
    assert.ok(stub.includes(`require.async('./we-debug-pkg/entry/index.js')`));
    assert.ok(stub.includes('var limit = 200;'));
  },

  'UI 插件进入分包'() {
    const root = createProject(UI_PLUGIN);
    const injector = createInjector(root, { autoDiscoverUIPlugins: true });
    const json = JSON.parse(transform(injector, root, 'app.json'));
    assert.strictEqual(json.usingComponents['we-debug-host'], '/we-debug-pkg/we-debug-host/index');
    assert.strictEqual(json.componentPlaceholder['we-debug-host'], 'view');
    assert.deepStrictEqual(json.pages, ['pages/index/index']);
    assert.deepStrictEqual(json.subPackages[1], {
      root: 'we-debug-pkg',
      pages: ['placeholder/index', 'miniprogram_npm/demo-plugin/pages/feedback/index']
    });

    const files = outputMap(injector);
    assert.ok(files['we-debug-pkg/we-debug-host/manifest.js']);
    assert.ok(files['we-debug-pkg/miniprogram_npm/demo-plugin/panel/index.json']);
    assert.deepStrictEqual(
      JSON.parse(String(files['we-debug-pkg/we-debug-host/index.json'].contents)).usingComponents,
      { 'wdp-0-panel': '/we-debug-pkg/miniprogram_npm/demo-plugin/panel/index' }
    );
    assert.ok(
      String(files['we-debug-pkg/we-debug-host/manifest.js'].contents).includes(
        '"npmDirname": "we-debug-pkg/miniprogram_npm"'
      )
    );
    assert.ok(
      String(files['we-debug-stub.js'].contents).includes(`require.async('./we-debug-pkg/we-debug-host/manifest.js')`)
    );
    assert.strictEqual(
      transform(injector, root, 'pages/index/index.wxml'),
      '<view>index</view><we-debug generic:plugin-host="we-debug-host" useCustomMask="{{false}}" />'
    );
  },

  '分包 root 已被业务占用时报错'() {
    const root = createProject({
      'src/app.json': JSON.stringify({ pages: ['pages/index/index'], subpackages: [{ root: 'we-debug-pkg', pages: ['x/x'] }] })
    });
    assert.throws(() => transform(createInjector(root), root, 'app.json'), /subpackage root "we-debug-pkg" already exists/);
  },

  '再次注入时复用已有的 we-debug 分包'() {
    const root = createProject({
      'src/app.json': JSON.stringify({
        pages: ['pages/index/index'],
        subpackages: [{ root: 'we-debug-pkg', pages: ['placeholder/index'] }]
      })
    });
    const injector = createInjector(root);
    assert.deepStrictEqual(injector.pages, [path.join(root, 'src/pages/index/index')]);
    const json = JSON.parse(transform(injector, root, 'app.json'));
    assert.deepStrictEqual(json.subpackages, [{ root: 'we-debug-pkg', pages: ['placeholder/index'] }]);
  },

  入口文件不在独立目录时报错() {
    const root = createProject();
    assert.throws(() => createInjector(root, { entryFile: 'wedebug.js' }), /entryFile to live in its own directory/);
  },

  主包引用we_debug与主包npm目录残留时给出警告() {
    const root = createProject({ 'src/miniprogram_npm/@we-debug/miniprogram/index.js': '' });
    const injector = createInjector(root);
    transform(injector, root, 'pages/index/index.js');
    transform(injector, root, 'utils/format.js');
    assert.strictEqual(injector.warnings.length, 2);
    assert.ok(injector.warnings.some(w => /move @we-debug\/\* to devDependencies/.test(w)));
    assert.ok(injector.warnings.some(w => /pages\/index\/index\.js requires @we-debug\/\*/.test(w)));
  },

  '自定义 root 与 bufferSize'() {
    const root = createProject();
    const injector = createInjector(root, { subpackage: { root: 'debug-pkg', bufferSize: 50 } });
    const files = outputMap(injector);
    assert.ok(String(files['we-debug-stub.js'].contents).includes(`require.async('./debug-pkg/entry/index.js')`));
    assert.ok(String(files['we-debug-stub.js'].contents).includes('var limit = 50;'));
    assert.strictEqual(
      JSON.parse(transform(injector, root, 'app.json')).usingComponents['we-debug'],
      '/debug-pkg/miniprogram_npm/@we-debug/miniprogram/index/index'
    );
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

test 脚本追加 `&& node test/subpackage.test.js`。

- [ ] **Step 2: 跑测试确认失败**

Run: `cd packages/compiler/core && node test/subpackage.test.js`
Expected: FAIL（`getOutputFiles is not a function` 等）。

- [ ] **Step 3: 实现，把 `packages/compiler/core/src/injector.ts` 整体替换为：**

```ts
import fs from 'fs';
import path from 'path';
import { PluginHost } from './plugin';
import { VirtualFile } from './file';
import {
  COMPILER_PACKAGES,
  DEFAULT_BOOT_BUFFER_SIZE,
  DEFAULT_NPM_DIRNAME,
  DEFAULT_SUBPACKAGE_ROOT,
  GENERIC_NAME,
  HOST_COMPONENT_NAME,
  HOST_DIR,
  PLACEHOLDER_PAGE,
  PLUGIN_NAME,
  STUB_FILE,
  SUBPACKAGE_ENTRY_DIR,
  SUBPACKAGE_NPM_DIRNAME,
  WE_DEBUG_SCOPE
} from './constants';
import { belongsApp, belongsPage, getAbsolutePath, hitPageFilter, isInside, lookupPages, toPosix } from './utils';
import { IUIFile, IUIPlugin, discoverUIPlugins, generateUIFiles, getPluginPagePaths } from './ui';
import { collectNpmFiles } from './npm';
import { generateStub } from './stub';
import { IEntryRelocation, relocatePath, rewriteRequires } from './entry';
import { FilterOption, ICompilerOption, ICompilerPluginOption, IFile, ISubpackageOption } from './types';

export interface IResolvedSubpackage {
  root: string;
  bufferSize: number;
}

export interface IResolvedCompilerOption {
  baseDir: string;
  wxml: NonNullable<ICompilerOption['wxml']>;
  filter: FilterOption | FilterOption[];
  compName: string;
  compPath: string;
  entryFile: string;
  plugins: ICompilerPluginOption[];
  uiPlugins?: string[];
  autoDiscoverUIPlugins: boolean;
  npmDirname: string;
  projectDir: string;
  subpackage: IResolvedSubpackage | null;
}

const normalizeEntry = (entryFile: string) => toPosix(entryFile).replace(/^(?:\.\/|\/)+/, '');

export const getEntryDir = (entryFile: string) => path.posix.dirname(normalizeEntry(entryFile));

function resolveSubpackage(value?: boolean | ISubpackageOption): IResolvedSubpackage | null {
  if (!value) return null;
  const option: ISubpackageOption = value === true ? {} : value;
  return {
    root: (option.root || DEFAULT_SUBPACKAGE_ROOT).replace(/^(?:\.\/|\/)+/, '').replace(/\/+$/, ''),
    bufferSize: option.bufferSize || DEFAULT_BOOT_BUFFER_SIZE
  };
}

export function resolveCompilerOption(options: ICompilerOption = {}): IResolvedCompilerOption {
  const baseDir = getAbsolutePath(options.baseDir || 'src');
  const rawCompPath = options.compPath || '@we-debug/miniprogram/index/index';
  let compPath = rawCompPath;
  let entryFile = options.entryFile || 'we-debug/index.js';
  const isModule = compPath.indexOf('@we-debug/core') === 0;
  const subpackage = resolveSubpackage(options.subpackage);

  if (!isModule && path.isAbsolute(compPath)) {
    compPath = toPosix(path.relative(baseDir, compPath));
  }
  if (path.isAbsolute(entryFile)) {
    entryFile = toPosix(path.relative(baseDir, entryFile));
  }
  if (subpackage) {
    if (getEntryDir(entryFile) === '.') {
      throw new Error(`[${PLUGIN_NAME}] subpackage mode requires entryFile to live in its own directory, got "${entryFile}"`);
    }
    if (!path.isAbsolute(rawCompPath) && !/^[./]/.test(rawCompPath)) {
      compPath = `/${subpackage.root}/${SUBPACKAGE_NPM_DIRNAME}/${rawCompPath}`;
    }
  }

  return {
    baseDir,
    wxml: options.wxml || (props => `<we-debug useCustomMask="{{${props.useCustomMask}}}" />`),
    filter: options.filter || '',
    compName: options.compName || 'we-debug',
    compPath,
    entryFile,
    plugins: options.plugins || [],
    uiPlugins: options.uiPlugins,
    autoDiscoverUIPlugins: options.autoDiscoverUIPlugins !== false,
    npmDirname: options.npmDirname || DEFAULT_NPM_DIRNAME,
    projectDir: getAbsolutePath(options.projectDir || process.cwd()),
    subpackage
  };
}

export const getEntryRequire = (entryFile: string) => `require('${entryFile}')`;

export const getStubRequire = () => `require('./${STUB_FILE}')`;

const hasComponentTag = (code: string, compName: string) => {
  const name = compName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`<${name}(?=[\\s/>])`).test(code);
};

function createRelocation(o: IResolvedCompilerOption): IEntryRelocation | null {
  if (!o.subpackage) return null;
  const rootDir = path.join(o.baseDir, o.subpackage.root);
  return {
    baseDir: o.baseDir,
    entryDir: path.join(o.baseDir, getEntryDir(o.entryFile)),
    targetDir: path.join(rootDir, SUBPACKAGE_ENTRY_DIR),
    mainNpmDir: path.join(o.baseDir, o.npmDirname),
    subNpmDir: path.join(rootDir, SUBPACKAGE_NPM_DIRNAME)
  };
}

/**
 * 单文件注入器，对每个文件执行与 @we-debug/gulp-tool 相同的处理
 */
export class Injector {
  readonly options: IResolvedCompilerOption;
  readonly relocation: IEntryRelocation | null;
  plugin = new PluginHost();
  pages: string[] = [];
  uiPlugins: IUIPlugin[] = [];
  warnings: string[] = [];

  injectedPages: string[] = [];
  injectedAppJson = false;
  injectedAppScript = false;

  constructor(private rawOptions: ICompilerOption = {}) {
    this.options = resolveCompilerOption(rawOptions);
    this.relocation = createRelocation(this.options);
  }

  /** UI 插件产物所在的 npm 目录，分包模式下位于分包内 */
  get uiNpmDirname() {
    const { subpackage, npmDirname } = this.options;
    return subpackage ? `${subpackage.root}/${SUBPACKAGE_NPM_DIRNAME}` : npmDirname;
  }

  get hostDir() {
    const { subpackage } = this.options;
    return subpackage ? `${subpackage.root}/${HOST_DIR}` : HOST_DIR;
  }

  init(file?: IFile) {
    const { baseDir, plugins, subpackage } = this.options;
    const appJsonPath = path.join(baseDir, 'app.json');
    if (!fs.existsSync(appJsonPath)) {
      throw new Error(`[${PLUGIN_NAME}] app.json not found in ${baseDir}, please check baseDir`);
    }
    const lifecycleFile = file ||
      new VirtualFile({ base: baseDir, path: appJsonPath, contents: fs.readFileSync(appJsonPath) });

    this.plugin.execLifecycle('beforeInit', lifecycleFile);
    try {
      this.pages = lookupPages(baseDir);
    } catch (e) {
      throw new Error(`[${PLUGIN_NAME}] look up pages failed, please check your configure: ${e}`);
    }
    if (subpackage) {
      const rootDir = path.join(baseDir, subpackage.root);
      this.pages = this.pages.filter(p => !isInside(p, rootDir));
      this.checkMainNpm(baseDir);
    }
    const { projectDir, uiPlugins, autoDiscoverUIPlugins } = this.options;
    this.uiPlugins = discoverUIPlugins({ projectDir, uiPlugins, autoDiscoverUIPlugins });
    this.plugin.initPlugin(plugins, { ...this.rawOptions, baseDir, pages: this.pages, projectDir });
    this.plugin.execLifecycle('onInit', lifecycleFile);
  }

  adoptInitState(source: Injector) {
    this.pages = source.pages;
    this.uiPlugins = source.uiPlugins;
    this.plugin = source.plugin;
  }

  getUIFiles(): IUIFile[] {
    return generateUIFiles(this.uiPlugins, this.uiNpmDirname, this.hostDir);
  }

  /** 需要额外写出的全部文件：UI 插件文件，以及分包模式下的 npm 产物、占位页与启动桩 */
  getOutputFiles(): IUIFile[] {
    const files = this.getUIFiles();
    const { subpackage, projectDir } = this.options;
    if (subpackage) {
      const root = subpackage.root;
      files.push(...collectNpmFiles(this.getSubpackageNpmNames(), projectDir, this.uiNpmDirname));
      files.push(
        { relative: `${root}/${PLACEHOLDER_PAGE}.js`, contents: Buffer.from('Page({});\n') },
        { relative: `${root}/${PLACEHOLDER_PAGE}.json`, contents: Buffer.from('{}\n') },
        { relative: `${root}/${PLACEHOLDER_PAGE}.wxml`, contents: Buffer.from('<view></view>\n') },
        {
          relative: STUB_FILE,
          contents: Buffer.from(
            generateStub({
              entry: this.getSubpackageEntry(),
              manifest: this.uiPlugins.length ? `./${this.hostDir}/manifest.js` : undefined,
              bufferSize: subpackage.bufferSize
            })
          )
        }
      );
    }
    const seen: { [relative: string]: boolean } = {};
    return files.filter(f => (seen[f.relative] ? false : (seen[f.relative] = true)));
  }

  /** 分包模式下入口目录内的文件输出到分包，其余文件位置不变 */
  resolveOutputPath(absPath: string) {
    return this.relocation ? relocatePath(this.relocation, absPath) : absPath;
  }

  checkMainNpm(dir: string) {
    if (!this.options.subpackage) return;
    const pkgDir = path.join(dir, this.options.npmDirname, '@we-debug', 'miniprogram');
    if (fs.existsSync(pkgDir)) {
      this.warn(`${toPosix(pkgDir)} exists in the main package, move @we-debug/* to devDependencies`);
    }
  }

  private warn(message: string) {
    if (this.warnings.indexOf(message) === -1) this.warnings.push(message);
  }

  private getSubpackageEntry() {
    const { entryFile, subpackage } = this.options;
    const withoutExt = normalizeEntry(entryFile).replace(/\.(js|ts)$/, '');
    const relative = path.posix.relative(getEntryDir(entryFile), withoutExt);
    return `./${(subpackage as IResolvedSubpackage).root}/${SUBPACKAGE_ENTRY_DIR}/${relative}.js`;
  }

  private getSubpackageNpmNames() {
    const names = [`${WE_DEBUG_SCOPE}miniprogram`];
    const pkgFile = path.join(this.options.projectDir, 'package.json');
    if (fs.existsSync(pkgFile)) {
      const pkg = JSON.parse(fs.readFileSync(pkgFile, 'utf-8'));
      Object.keys({ ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) }).forEach(name => {
        if (name.indexOf(WE_DEBUG_SCOPE) === 0 && COMPILER_PACKAGES.indexOf(name) === -1 && names.indexOf(name) === -1) {
          names.push(name);
        }
      });
    }
    return names;
  }

  private withGenericHost(wxml: string) {
    if (!this.uiPlugins.length) return wxml;
    const name = this.options.compName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return wxml.replace(new RegExp(`<${name}(?=[\\s/>])`), `$& generic:${GENERIC_NAME}="${HOST_COMPONENT_NAME}"`);
  }

  transform(file: IFile) {
    if (file.isNull()) return file;

    switch (file.extname) {
      case '.wxml':
        this.parseWxml(file);
        break;
      case '.json':
        this.parseJson(file);
        break;
      case '.js':
        this.parseScript(file);
        break;
      default:
        break;
    }
    if (this.relocation) this.relocateEntryFile(file);
    return file;
  }

  private relocateEntryFile(file: IFile) {
    const r = this.relocation as IEntryRelocation;
    const isScript = file.extname === '.js' || file.extname === '.ts';
    if (!isInside(file.path, r.entryDir)) {
      if (isScript) this.checkMainPackageRequire(file);
      return;
    }
    if (isScript) file.contents = Buffer.from(rewriteRequires(r, file.path, String(file.contents)));
    file.path = relocatePath(r, file.path);
  }

  private checkMainPackageRequire(file: IFile) {
    const r = this.relocation as IEntryRelocation;
    if (isInside(file.path, r.mainNpmDir) || isInside(file.path, path.dirname(r.targetDir))) return;
    if (/['"/]@we-debug\//.test(String(file.contents))) {
      const relative = toPosix(path.relative(this.options.baseDir, file.path));
      this.warn(`${relative} requires @we-debug/*, which puts we-debug back into the main package`);
    }
  }

  private parseWxml(file: IFile) {
    const { filter, wxml, compName } = this.options;
    this.plugin.execLifecycle('wxml', file);

    if (filter && hitPageFilter(filter, toPosix(file.path))) return;
    if (!belongsPage(file.path, this.pages)) return;

    this.plugin.execLifecycle('beforeInsertWxml', file);
    let code = String(file.contents);
    if (!hasComponentTag(code, compName)) {
      const injectWxml =
        typeof wxml === 'function' ? wxml({ useCustomMask: code.indexOf('<page-container') > -1 }) : wxml;
      code += this.withGenericHost(injectWxml);
      file.contents = Buffer.from(code);
      this.injectedPages.push(toPosix(path.relative(this.options.baseDir, file.path)).replace(/\.wxml$/, ''));
    } else if (this.uiPlugins.length && code.indexOf(`generic:${GENERIC_NAME}=`) === -1) {
      code = this.withGenericHost(code);
      file.contents = Buffer.from(code);
    }
    this.plugin.execLifecycle('afterInsertWxml', file);
  }

  private parseJson(file: IFile) {
    const { baseDir, compName, compPath, subpackage } = this.options;
    this.plugin.execLifecycle('json', file);

    if (!belongsApp(file.path, baseDir)) return;

    let json: any;
    try {
      json = JSON.parse(String(file.contents));
    } catch (e) {
      throw new Error(`[${PLUGIN_NAME}] parse ${file.path} failed: ${e}`);
    }
    json.usingComponents = json.usingComponents || {};
    json.usingComponents[compName] = compPath;
    if (this.uiPlugins.length) {
      json.usingComponents[HOST_COMPONENT_NAME] = `/${this.hostDir}/index`;
    }
    if (subpackage) {
      json.componentPlaceholder = json.componentPlaceholder || {};
      json.componentPlaceholder[compName] = 'view';
      if (this.uiPlugins.length) json.componentPlaceholder[HOST_COMPONENT_NAME] = 'view';
      this.addSubpackage(json, subpackage.root);
    } else if (this.uiPlugins.length) {
      json.pages = json.pages || [];
      getPluginPagePaths(this.uiPlugins, this.uiNpmDirname).forEach(p => {
        if (json.pages.indexOf(p) === -1) json.pages.push(p);
      });
    }
    file.contents = Buffer.from(JSON.stringify(json, null, 2));
    this.injectedAppJson = true;
  }

  private addSubpackage(json: any, root: string) {
    const key = json.subPackages && !json.subpackages ? 'subPackages' : 'subpackages';
    const list: { root: string; pages: string[] }[] = (json[key] = json[key] || []);
    const pages = [PLACEHOLDER_PAGE].concat(getPluginPagePaths(this.uiPlugins, SUBPACKAGE_NPM_DIRNAME));
    const existing = list.filter(s => s.root.replace(/\/+$/, '') === root)[0];
    if (existing && (existing.pages || []).indexOf(PLACEHOLDER_PAGE) === -1) {
      throw new Error(`[${PLUGIN_NAME}] subpackage root "${root}" already exists in app.json`);
    }
    if (existing) existing.pages = pages;
    else list.push({ root, pages });
  }

  private parseScript(file: IFile) {
    const { baseDir, entryFile, subpackage } = this.options;
    this.plugin.execLifecycle('script', file);

    if (!belongsApp(file.path, baseDir) && file.relative !== 'app.js') return;

    this.plugin.execLifecycle('beforeInsertScript', file);
    const code = String(file.contents);
    let injectedCode = code;
    if (subpackage) {
      const stubRequire = getStubRequire();
      if (injectedCode.indexOf(stubRequire) === -1) injectedCode = `${stubRequire}\n${injectedCode}`;
    } else {
      const entryRequire = getEntryRequire(entryFile);
      if (this.uiPlugins.length) {
        const manifestRequire = `require('./${HOST_DIR}/manifest.js')`;
        if (injectedCode.indexOf(manifestRequire) === -1) {
          injectedCode = `${manifestRequire}\n${injectedCode}`;
        }
        if (injectedCode.indexOf(entryRequire) === -1) {
          injectedCode = injectedCode.replace(manifestRequire, `${manifestRequire}\n${entryRequire}`);
        }
      } else if (injectedCode.indexOf(entryRequire) === -1) {
        injectedCode = `${entryRequire}\n${injectedCode}`;
      }
    }
    if (injectedCode !== code) {
      file.contents = Buffer.from(injectedCode);
      this.injectedAppScript = true;
    }
    this.plugin.execLifecycle('afterInsertScript', file);
  }
}
```

把 `packages/compiler/core/src/index.ts` 第 2 行改为：

```ts
export {
  Injector,
  IResolvedCompilerOption,
  IResolvedSubpackage,
  resolveCompilerOption,
  getEntryRequire,
  getStubRequire,
  getEntryDir
} from './injector';
```

并把最后一行常量导出改为：

```ts
export {
  HOST_COMPONENT_NAME,
  HOST_DIR,
  GENERIC_NAME,
  DEFAULT_NPM_DIRNAME,
  DEFAULT_SUBPACKAGE_ROOT,
  STUB_FILE,
  SUBPACKAGE_NPM_DIRNAME
} from './constants';
```

同时把 `utils` 导出行补上 `isInside, toRequirePath, findPackageDir, walkFiles`。

- [ ] **Step 4: 构建并跑全部 compiler-core 测试**

Run: `npm run build:compiler-core && cd packages/compiler/core && npm test`
Expected: 全部 `✓`（含原有 injector / ui 测试，验证非分包模式不变）。

- [ ] **Step 5: Commit**

```bash
git add packages/compiler/core
git commit -m "feat(compiler-core): support subpackage injection mode"
```

---

### Task 6: cli 支持分包模式

**Files:**
- Modify: `packages/compiler/cli/src/index.ts:65-115,140-160,233-236`
- Modify: `packages/compiler/cli/src/cli.ts`（帮助文本与 `--subpackage`）
- Modify: `packages/compiler/cli/src/types.ts`（`IInjectResult.warnings`）
- Test: `packages/compiler/cli/test/index.test.js`

**Interfaces:**
- Consumes: `Injector#getOutputFiles`、`#resolveOutputPath`、`#checkMainNpm`、`#warnings`、`getStubRequire`、`IResolvedCompilerOption`（Task 5）
- Produces: `IInjectResult.warnings: string[]`；CLI 参数 `--subpackage`（等价于 `subpackage: true`）

- [ ] **Step 1: 写失败测试**

在 `packages/compiler/cli/test/index.test.js` 中，`const read = ...` 之后加入：

```js
function createSubpackageProject() {
  const root = createProject();
  const files = {
    'package.json': JSON.stringify({ devDependencies: { '@we-debug/miniprogram': '1.0.0' } }),
    'node_modules/@we-debug/miniprogram/package.json': JSON.stringify({ name: '@we-debug/miniprogram', miniprogram: 'dist' }),
    'node_modules/@we-debug/miniprogram/dist/index/index.js': 'Component({})',
    'src/utils/we-debug/index.js': `require('../format')`,
    'src/utils/we-debug/logo.png': 'png',
    'src/utils/format.js': 'module.exports = {}'
  };
  Object.keys(files).forEach(f => {
    const abs = path.join(root, f);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, files[f]);
  });
  return root;
}
```

在 `tests` 对象中追加：

```js
  'outDir 分包模式：入口目录搬进分包，主包只留启动桩'() {
    const root = createSubpackageProject();
    const result = injectSync({
      baseDir: path.join(root, 'src'),
      outDir: path.join(root, 'dist'),
      projectDir: root,
      entryFile: './utils/we-debug/index',
      subpackage: true,
      silent: true
    });
    assert.strictEqual(read(root, 'dist/app.js'), `require('./we-debug-stub.js')\nApp({})`);
    assert.ok(read(root, 'dist/we-debug-stub.js').includes(`require.async('./we-debug-pkg/entry/index.js')`));
    assert.strictEqual(read(root, 'dist/we-debug-pkg/entry/index.js'), `require('../../utils/format')`);
    assert.strictEqual(read(root, 'dist/we-debug-pkg/entry/logo.png'), 'png');
    assert.ok(!fs.existsSync(path.join(root, 'dist/utils/we-debug')));
    assert.ok(fs.existsSync(path.join(root, 'dist/we-debug-pkg/miniprogram_npm/@we-debug/miniprogram/index/index.js')));
    assert.ok(fs.existsSync(path.join(root, 'dist/we-debug-pkg/placeholder/index.wxml')));
    assert.deepStrictEqual(
      JSON.parse(read(root, 'dist/app.json')).subpackages.map(s => s.root),
      ['sub', 'we-debug-pkg']
    );
    assert.deepStrictEqual(result.warnings, []);
  },

  '原地分包模式：搬走入口目录，重复执行会跳过'() {
    const root = createSubpackageProject();
    const options = {
      baseDir: path.join(root, 'src'),
      projectDir: root,
      entryFile: './utils/we-debug/index',
      subpackage: true,
      silent: true
    };
    injectSync(options);
    assert.ok(!fs.existsSync(path.join(root, 'src/utils/we-debug/index.js')));
    assert.ok(!fs.existsSync(path.join(root, 'src/utils/we-debug/logo.png')));
    assert.strictEqual(read(root, 'src/we-debug-pkg/entry/index.js'), `require('../../utils/format')`);

    assert.strictEqual(injectSync(options).skipped, true);

    injectSync(Object.assign({}, options, { force: true }));
    assert.strictEqual(read(root, 'src/app.js').match(/we-debug-stub/g).length, 1);
    assert.strictEqual(
      JSON.parse(read(root, 'src/app.json')).subpackages.filter(s => s.root === 'we-debug-pkg').length,
      1
    );
  },

  '--subpackage 参数'() {
    const { parseArgs } = require('../dist/cli');
    assert.strictEqual(parseArgs(['inject', '--subpackage']).options.subpackage, true);
  },
```

- [ ] **Step 2: 跑测试确认失败**

Run: `npm run build:cli && cd packages/compiler/cli && npm test`
Expected: 新增 3 个用例 FAIL。

- [ ] **Step 3: 实现 index.ts**

1. import 列表中加入 `IResolvedCompilerOption`、`getStubRequire`。
2. `processFile` 替换为：

```ts
/** 处理单个源文件，返回是否写入了目标文件 */
function processFile(ctx: IContext, injector: Injector, absPath: string) {
  if (TRANSFORM_EXTNAMES.indexOf(path.extname(absPath)) === -1) {
    const target = injector.resolveOutputPath(absPath);
    if (ctx.inPlace && target === absPath) return false;
    const dest = path.join(ctx.outDir, path.relative(ctx.baseDir, target));
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(absPath, dest);
    if (ctx.inPlace) fs.rmSync(absPath);
    return true;
  }

  const raw = fs.readFileSync(absPath);
  const file = new VirtualFile({ base: ctx.baseDir, path: absPath, contents: raw });
  injector.transform(file);

  const contents = file.contents || raw;
  const moved = file.path !== absPath;
  if (ctx.inPlace && !moved && contents.equals(raw)) return false;
  const dest = path.join(ctx.outDir, path.relative(ctx.baseDir, file.path));
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, contents);
  if (ctx.inPlace && moved) fs.rmSync(absPath);
  return true;
}
```

3. `writeUIFiles` 改名为 `writeOutputFiles`，内部 `injector.getUIFiles()` 改为 `injector.getOutputFiles()`；`build` 中的调用同步改名。
4. `isAlreadyInjected` 替换为：

```ts
function isAlreadyInjected(baseDir: string, resolved: IResolvedCompilerOption, needsManifest: boolean) {
  const appJs = path.join(baseDir, 'app.js');
  if (!fs.existsSync(appJs)) return false;
  const code = fs.readFileSync(appJs, 'utf-8');
  if (resolved.subpackage) return code.indexOf(getStubRequire()) > -1;
  if (code.indexOf(getEntryRequire(resolved.entryFile)) === -1) return false;
  return !needsManifest || code.indexOf(`require('./${HOST_DIR}/manifest.js')`) > -1;
}
```

`build` 中调用改为 `isAlreadyInjected(ctx.baseDir, resolved, uiPlugins.length > 0)`。

5. `build` 的 `result` 初始值加入 `warnings: []`；在 `result.injectedPages = ...` 之前加入：

```ts
  if (!ctx.inPlace) injector.checkMainNpm(ctx.outDir);
  result.warnings = injector.warnings;
  injector.warnings.forEach(w => ctx.log(`warning: ${w}`));
```

6. `watch` 的 `flush` 中，删除事件的目标路径改为：

```ts
        const dest = path.join(ctx.outDir, path.relative(ctx.baseDir, injector.resolveOutputPath(abs)));
```

- [ ] **Step 4: 实现 types.ts 与 cli.ts**

`packages/compiler/cli/src/types.ts` 的 `IInjectResult` 末尾加入：

```ts
  /** 分包模式下的提示，例如主包仍引用了 @we-debug/* */
  warnings: string[];
```

`packages/compiler/cli/src/cli.ts`：

1. HELP 中 `--no-ui-discover` 一行之后加入：

```
      --subpackage         把 we-debug 放进分包 we-debug-pkg 并异步加载，主包只保留启动桩
```

2. `switch (flag)` 中 `case '--no-ui-discover':` 之前加入：

```ts
      case '--subpackage':
        options.subpackage = true;
        break;
```

- [ ] **Step 5: 构建并跑测试**

Run: `npm run build:compiler-core && npm run build:cli && cd packages/compiler/cli && npm test`
Expected: 全部 `✓`。

- [ ] **Step 6: Commit**

```bash
git add packages/compiler/cli
git commit -m "feat(cli): support subpackage injection mode"
```

---

### Task 7: gulp-tool 支持分包模式

**Files:**
- Modify: `packages/compiler/gulp-tool/src/index.ts:41-60`
- Modify: `packages/compiler/gulp-tool/package.json`
- Test: `packages/compiler/gulp-tool/test/subpackage.test.js`

**Interfaces:**
- Consumes: `Injector#getOutputFiles`、`#warnings`（Task 5）。入口目录文件的 `file.path` 由 `Injector#transform` 直接改写，gulp-tool 无需额外处理。

- [ ] **Step 1: 写失败测试**

创建 `packages/compiler/gulp-tool/test/subpackage.test.js`：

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
    const stream = weDebug({
      baseDir: src,
      projectDir: root,
      npmDirname: 'npm',
      entryFile: './utils/we-debug/index',
      subpackage: true
    });
    stream.on('data', file => out.push(file));
    stream.on('error', reject);
    stream.on('end', () => resolve(out));
    relatives.forEach(r => {
      const abs = path.join(src, r);
      stream.write(new Vinyl({ cwd: root, base: src, path: abs, contents: fs.readFileSync(abs) }));
    });
    stream.end();
  });
}

(async function main() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'we-debug-gulp-sub-'));
  write(root, {
    'package.json': JSON.stringify({ devDependencies: { '@we-debug/miniprogram': '1.0.0' } }),
    'node_modules/@we-debug/miniprogram/package.json': JSON.stringify({ name: '@we-debug/miniprogram', miniprogram: 'dist' }),
    'node_modules/@we-debug/miniprogram/dist/index/index.js': 'Component({})',
    'node_modules/@we-debug/miniprogram/dist/index/index.wxml': '<view />',
    'src/app.json': JSON.stringify({ pages: ['pages/index/index'] }),
    'src/app.js': 'App({})',
    'src/pages/index/index.wxml': '<view>index</view>',
    'src/utils/we-debug/index.js': `require("../../npm/@we-debug/miniprogram/index.js")`
  });

  const scripts = await run(root, ['app.js', 'utils/we-debug/index.js']);
  const byPath = {};
  scripts.forEach(file => {
    byPath[file.relative.split(path.sep).join('/')] = file;
  });
  assert.deepStrictEqual(Object.keys(byPath).sort(), [
    'app.js',
    'we-debug-pkg/entry/index.js',
    'we-debug-pkg/miniprogram_npm/@we-debug/miniprogram/index/index.js',
    'we-debug-pkg/placeholder/index.js',
    'we-debug-stub.js'
  ]);
  assert.strictEqual(byPath['app.js'].contents.toString(), `require('./we-debug-stub.js')\nApp({})`);
  assert.strictEqual(
    byPath['we-debug-pkg/entry/index.js'].contents.toString(),
    `require("../miniprogram_npm/@we-debug/miniprogram/index.js")`
  );
  assert.strictEqual(byPath['we-debug-stub.js'].base, path.join(root, 'src'));
  console.log('✓ gulp-tool 分包模式搬迁入口并推送分包文件');
})().catch(e => {
  console.error('✗ gulp-tool 分包模式搬迁入口并推送分包文件\n', e);
  process.exitCode = 1;
});
```

test 脚本追加 `&& node test/subpackage.test.js`。

- [ ] **Step 2: 跑测试确认失败**

Run: `npm run build:gulp-tool && cd packages/compiler/gulp-tool && node test/subpackage.test.js`
Expected: FAIL（输出中缺少 `we-debug-stub.js` 等）。

- [ ] **Step 3: 实现**

`packages/compiler/gulp-tool/src/index.ts` 的 flush 函数中：

1. `streamInjector.getUIFiles().forEach(` 改为 `streamInjector.getOutputFiles().forEach(`。
2. 在 `try {` 内第一行加入：

```ts
        streamInjector.warnings.forEach(w => console.warn(`[${PLUGIN_NAME}] ${w}`));
```

- [ ] **Step 4: 构建并跑测试**

Run: `npm run build:compiler-core && npm run build:gulp-tool && cd packages/compiler/gulp-tool && npm test`
Expected: 全部 `✓`。

- [ ] **Step 5: Commit**

```bash
git add packages/compiler/gulp-tool
git commit -m "feat(gulp-tool): support subpackage injection mode"
```

---

### Task 8: core 接管启动桩，plugin-error 补记早期错误

**Files:**
- Create: `packages/runtime/core/src/api/boot.ts`
- Modify: `packages/runtime/core/src/api/network.ts:1-15`
- Modify: `packages/runtime/core/src/api/init.ts`
- Modify: `packages/runtime/plugin-error/src/index.ts:138-145`
- Test: `packages/runtime/core/test/boot.test.ts`

**Interfaces:**
- Consumes: 启动桩 `wx.__weDebugBoot__` 结构（Task 3）
- Produces:
  - `getBoot(): IBoot | undefined`
  - `takeoverBoot(): void`（幂等；把缓存事件按顺序 `emit` 到 `store.event`，`error` 类型改为 `boot:error`；`dropped > 0` 时额外 emit 一条 `boot:error`）
  - 事件名 `boot:error`，payload 为启动桩收到的错误（字符串）

- [ ] **Step 1: 写失败测试**

创建 `packages/runtime/core/test/boot.test.ts`：

```ts
import './wx';

const originalRequest = jest.fn((opt: any) => opt.success && opt.success({ statusCode: 200 }));
const takeover = jest.fn((_emit: (type: string, payload: any) => void) => [
  { type: 'network:request-start', payload: { id: 1 } },
  { type: 'error', payload: 'boom' }
]);

(global as any).wx.__weDebugBoot__ = {
  events: [],
  dropped: 2,
  lastId: 5,
  originals: { request: originalRequest },
  emit: null,
  takeover
};

// eslint-disable-next-line @typescript-eslint/no-var-requires
const Debug = require('../src/index').default;

const ALL_OFF = {
  launcher: false,
  plugin: { network: false, api: false, error: false, router: false, uiCheck: false, appData: false, storage: false }
};

test('网络劫持复用启动桩保存的原始方法，请求 id 接着启动桩继续', () => {
  const ids: number[] = [];
  Debug.event.on('network:request-start', (p: any) => ids.push(p.id));
  (global as any).wx.request({ url: 'https://example.com' });
  expect(originalRequest).toHaveBeenCalledTimes(1);
  expect(ids).toEqual([6]);
  Debug.event.off('network:request-start');
});

test('init 后按顺序补发缓存事件，并提示丢弃条数', () => {
  const received: any[] = [];
  Debug.event.on('network:request-start', (p: any) => received.push(['start', p.id]));
  Debug.event.on('network:request-finished', (p: any) => received.push(['finished', p.id]));
  Debug.event.on('boot:error', (p: any) => received.push(['error', p]));

  Debug.init(ALL_OFF);
  expect(takeover).toHaveBeenCalledTimes(1);
  expect(received.slice(0, 2)).toEqual([['start', 1], ['error', 'boom']]);
  expect(received[2][0]).toBe('error');
  expect(received[2][1]).toContain('2');

  const emit = takeover.mock.calls[0][0];
  emit('network:request-finished', { id: 3 });
  expect(received[3]).toEqual(['finished', 3]);

  Debug.init(ALL_OFF);
  expect(takeover).toHaveBeenCalledTimes(1);
});
```

- [ ] **Step 2: 跑测试确认失败**

Run: `cd packages/runtime/core && npx jest test/boot.test.ts`
Expected: FAIL（`originalRequest` 未被调用、`takeover` 未被调用）。

- [ ] **Step 3: 实现 boot.ts**

创建 `packages/runtime/core/src/api/boot.ts`：

```ts
import store from '../store/index';
import { IAnyObject } from '../types';

export interface IBootEvent {
  type: string;
  payload: any;
}

/** 分包模式下主包启动桩挂在 wx 上的对象，结构由 @we-debug/compiler-core 的 generateStub 生成 */
export interface IBoot {
  events: IBootEvent[];
  dropped: number;
  lastId: number;
  originals: IAnyObject;
  takeover(emit: (type: string, payload: any) => void): IBootEvent[];
}

export const BOOT_ERROR_EVENT = 'boot:error';

export function getBoot(): IBoot | undefined {
  return typeof wx === 'undefined' ? undefined : (wx as any).__weDebugBoot__;
}

let tookOver = false;

/** 接管启动桩：补发缓存的早期事件，之后启动桩直接转发仍未结束的请求 */
export function takeoverBoot() {
  const boot = getBoot();
  if (!boot || tookOver) return;
  tookOver = true;

  const emit = (type: string, payload: any) => {
    store.event.emit(type === 'error' ? BOOT_ERROR_EVENT : type, payload);
  };
  const dropped = boot.dropped;
  boot.takeover(emit).forEach(e => emit(e.type, e.payload));
  if (dropped > 0) emit('error', `[we-debug] 启动阶段缓存已满，丢弃了 ${dropped} 条早期记录`);
}
```

- [ ] **Step 4: network.ts 复用原始方法、id 接续**

把 `packages/runtime/core/src/api/network.ts` 开头到 `const requestFunc: any = wx[method];` 替换为：

```ts
import {
  WxKey,
  IAnyObject,
} from '../types';
import store from '../store/index';
import { isFunc } from '../utils/simple-type-function';
import { getBoot } from './boot';

const requestApi: WxKey[] = ['request', 'downloadFile', 'uploadFile'];

const boot = getBoot();

let requestId = boot ? boot.lastId : 0;

requestApi.forEach(method => {
  const requestFunc: any = (boot && boot.originals[method]) || wx[method];
```

- [ ] **Step 5: init.ts 末尾接管**

`packages/runtime/core/src/api/init.ts`：

1. import 区加入 `import { takeoverBoot } from './boot';`
2. `return this;` 之前加入 `takeoverBoot();`

- [ ] **Step 6: plugin-error 订阅 `boot:error`**

把 `packages/runtime/plugin-error/src/index.ts` 中：

```ts
  // 小程序插件不支持
  wx.onError &&
    wx.onError(err => {
      errManage.add(err);
      updateState();
      weDebug.showLauncherDot('error', { group: weDebug.DEFAULT_GROUP.SYSTEM });
    });
```

替换为：

```ts
  function onAppError(err: WechatMiniprogram.Error) {
    errManage.add(err);
    updateState();
    weDebug.showLauncherDot('error', { group: weDebug.DEFAULT_GROUP.SYSTEM });
  }
  // 小程序插件不支持
  wx.onError && wx.onError(onAppError);
  // 分包模式下，启动桩在 we-debug 加载前收到的错误
  weDebug.event.on('boot:error', onAppError);
```

- [ ] **Step 7: 跑 core 全部测试并构建**

Run: `cd packages/runtime/core && npx jest && cd ../../.. && npm run build:core && npm run build:plugin-error`
Expected: jest 全部通过（含覆盖率阈值），构建无 TypeScript 报错。

- [ ] **Step 8: Commit**

```bash
git add packages/runtime/core packages/runtime/plugin-error
git commit -m "feat(core): take over boot stub and replay early network and error events"
```

---

### Task 9: 文档与开发者工具实测

**Files:**
- Modify: `README.md`（「快速开始」之后新增「减小主包体积：分包模式」小节）
- Modify: `docs/README.md`（同样的小节）
- Modify: `skills/we-debug-integrate/config.md`（配置表新增 `subpackage`、CLI 用法补 `--subpackage`、Node API 返回值补 `warnings`）
- Modify: `docs/superpowers/specs/2026-12-02-subpackage-injection-design.md`（入口改写表第五行）

- [ ] **Step 1: README 与 docs/README 新增小节**

在两个文件的「快速开始」章节末尾追加：

````markdown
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
- 分包加载完成前发出的网络请求与 `wx.onError` 错误会先缓存，加载后补记到面板；API 面板不补记启动阶段的调用。
- 悬浮球在分包下载完成后出现，首次进入页面时会稍晚一点。
- gulp 项目中，注入后的流若还会改写 npm 路径（例如把 `require('@we-debug/core')` 改成相对路径），需要跳过 `we-debug-pkg/` 下的文件。
````

- [ ] **Step 2: config.md 更新**

在 `skills/we-debug-integrate/config.md` 配置表 `projectDir` 一行之后加入：

```markdown
| subpackage | 分包模式：we-debug 放进分包并异步加载，主包只保留启动桩；`root` 为分包目录，`bufferSize` 为启动阶段缓存条数 | `boolean \| { root?, bufferSize? }` | `false`（开启时 `root` 默认 `we-debug-pkg`，`bufferSize` 默认 `200`） |
```

CLI 用法中 `[--no-ui-discover]` 之后加入 `[--subpackage]`；Node API 注释改为 `// => { skipped, injectedPages, injectedAppJson, injectedAppScript, writtenFiles, warnings }`。

- [ ] **Step 3: 修正 spec**

把 spec「入口文件」改写表最后一行改为：

```markdown
| 其他 npm 包的裸模块名 | 保持不变：小程序先查分包的 `miniprogram_npm`，找不到再向上查主包 |
| 指向主包 npm 目录中其他包的相对路径 | 按“指向外部的相对路径”处理，继续使用主包的那份 |
```

- [ ] **Step 4: 全量测试**

Run: `npm run build && npm test`
Expected: lint 与全部单元测试通过。

- [ ] **Step 5: 开发者工具实测（`examples/ui-plugin-demo`，改动只用于本地验证，不提交）**

1. `examples/ui-plugin-demo/package.json` 中把全部 `@we-debug/*`、`deepmerge`、`wedebug-plugin-ui-demo` 从 `dependencies` 移到 `devDependencies`；`wedebug.config.js` 加 `subpackage: true`。
2. 在 `examples/ui-plugin-demo/src/app.js` 顶部加一个启动阶段请求与错误，用于验证补记：

```javascript
wx.request({ url: 'https://example.com/boot-check' });
setTimeout(() => { throw new Error('boot-check-error'); });
```

3. Run: `cd examples/ui-plugin-demo && rm -rf dist && npm run build`
   Expected: 日志无 warning；`dist/we-debug-stub.js`、`dist/we-debug-pkg/` 存在，`dist/utils/we-debug` 不存在。
4. 按 wechatide skill：`check_wechatide_status` → `open_project_window --project <ui-plugin-demo 绝对路径>` → `build_npm` → `simulator_open_page --page pages/index/index`。
5. `get_simulator_console --command "grep -i -E 'error|we-debug'"`：除 `boot-check-error` 外无报错。
6. `simulator_screenshot`：悬浮球出现。用 automator 点开面板，Network 分组含 `boot-check` 请求，错误日志含 `boot-check-error`，UI 插件面板分组与插件页面可打开。
7. 在开发者工具「详情 → 基本信息」或上传前的包体积提示中确认：主包内 we-debug 相关文件只有 `we-debug-stub.js`，主包体积相比关闭分包模式时减少约 300KB。
8. 验证完成后还原：`git checkout examples/ui-plugin-demo`。

- [ ] **Step 6: Commit**

```bash
git add README.md docs/README.md skills/we-debug-integrate/config.md docs/superpowers/specs/2026-12-02-subpackage-injection-design.md
git commit -m "docs: document subpackage injection mode"
```
