---
name: we-debug-compiler-plugin
description: 编写 we-debug 编译期插件（@we-debug/cli 与 @we-debug/gulp-tool 通用）：通过 tool.register 注册 onInit、wxml、beforeInsertWxml、afterInsertWxml、json、script、beforeInsertScript、afterInsertScript 钩子，在注入时改写小程序的 wxml / json / js 文件。Use when the user wants to 在 we-debug 注入阶段做定制，如给 we-debug 组件加属性、按页面注入不同片段、修改 app.json/页面 json、往 app.js 注入额外代码，或提到 wedebug-gulp 插件、wedebug.config.js 的 plugins、Injector。
---

# 编写 we-debug 编译期插件

编译期插件运行在 Node 中，在 `we-debug inject` / gulp-tool 处理每个文件时被调用，用来改写**业务小程序**的源码产物。它与运行时插件（`weDebug.use`）无关；要给调试面板加功能请用 `we-debug-plugin` / `we-debug-ui-plugin`。

## 版本要求

先查业务项目实际安装的注入工具版本和 Node 版本：

```bash
node -e "['cli','gulp-tool','compiler-core'].forEach(n=>{try{console.log('@we-debug/'+n, require('./node_modules/@we-debug/'+n+'/package.json').version)}catch(e){}})"
node -v
```

| 场景 | 要求 |
| - | - |
| 本文的钩子与 `tool.meta`（cli 与 gulp-tool 共用 `@we-debug/compiler-core`，含 `projectDir`） | `@we-debug/cli` / `@we-debug/gulp-tool` ≥ 0.51.0 |
| `tool.meta.subpackage` 与分包模式下的钩子行为 | ≥ 0.52.0 |
| 运行注入工具 | Node.js ≥ 14.14.0 |

低于 0.51.0 的 gulp-tool 不共用 compiler-core，钩子的执行顺序和参数可能不同；遇到这种情况先建议升级注入工具，不要按旧行为写兼容代码。registry 最新版本（`npm view @we-debug/cli version`）也不满足时，说明该能力尚未发布。

## 骨架

```javascript
// wedebug-gulp-xxx/index.js
module.exports = function (tool, options = {}) {
  const { baseDir, entryFile, pages, projectDir } = tool.meta;

  tool.register({
    pluginName: 'wedebug-gulp-xxx',
    wxml(file) {},
    beforeInsertWxml(file) {},
    afterInsertWxml(file) {},
    json(file) {},
    script(file) {},
    beforeInsertScript(file) {},
    afterInsertScript(file) {}
  });
};
```

使用：

```javascript
// wedebug.config.js（cli）或 weDebug({...})（gulp-tool）
module.exports = {
  baseDir: 'src',
  outDir: 'dist',
  plugins: [
    { package: require('./scripts/wedebug-gulp-xxx'), options: { foo: 1 } },
    { package: 'wedebug-gulp-yyy' } // 包名会从 projectDir 解析
  ]
};
```

- 导出函数，或 ESM 的 `default` 导出函数。
- 一个插件可多次 `register`。
- cli 每次 `inject` 都会新建插件实例，不要依赖跨次调用的模块级状态；gulp-tool 在同一进程内只初始化一次，多条流共享同一批插件实例。

## tool.meta

| 字段 | 说明 |
| - | - |
| `baseDir` | 小程序目录绝对路径 |
| `pages` | 所有页面（含分包）的绝对路径，不带扩展名 |
| `projectDir` | `package.json` 所在目录 |
| 其他 | 用户传给注入工具的原始配置（`entryFile`、`compName`、`filter` 等） |

## 钩子与执行时机

| 钩子 | 调用范围 | 时机 |
| - | - | - |
| `onInit` | 一次 | 页面解析、插件加载完成后，`file` 为 `app.json` |
| `beforeInit` | - | 当前实现在插件加载**之前**触发，注册的插件收不到；初始化逻辑写在插件函数体或 `onInit` 里 |
| `wxml` | 所有 `.wxml` | 判断是否页面之前（含组件 wxml） |
| `beforeInsertWxml` | 命中页面且未被 `filter` 跳过 | 追加 `<we-debug>` 之前 |
| `afterInsertWxml` | 同上 | 追加之后（页面已有 `<we-debug` 标签时也会调用） |
| `json` | 所有 `.json` | 之后只有 `app.json` 会被改写 `usingComponents` / `pages` |
| `script` | 所有 `.js` | 之后只有 `app.js` 会插入入口 `require` |
| `beforeInsertScript` / `afterInsertScript` | 仅 `app.js` | 插入 `require` 前 / 后 |

非 `.wxml/.json/.js` 文件不经过钩子。cli 中 `app.json` 最后处理，因此处理 wxml 时读到的是未注入的 `app.json`。

## 分包模式

- 所有钩子都在入口目录搬迁前运行，因此 `file.path` 与 `tool.meta.pages` 仍是原始路径；`tool.meta.subpackage` 是用户传入的原始值（`true` 或配置对象）。
- `beforeInsertScript` / `afterInsertScript` 看到的是 `app.js` 注入启动桩 `require('./we-debug-stub.js')`，不是入口文件的同步 `require`。
- 注入工具不会自动处理插件向入口追加的裸 npm 引用、在主包注册且运行时代码依赖 `@we-debug/*` 的全局组件或页面，以及跨分包同步引用。尤其是只存在于自定义主包 npm 目录（如 `npm/`）的包，入口搬入分包后无法通过裸模块名解析。
- 插件作者应检查 `tool.meta.subpackage`，在分包模式下避免主包注册；需要 UI 或运行时代码时，优先把它做成带 `wedebug` 字段的 UI 插件，由注入工具复制到分包。

## file 对象

与 vinyl 兼容：`path`（绝对路径）、`base`、`relative`、`dirname`、`basename`、`stem`、`extname`、`contents`（Buffer）。

**直接修改 `file.contents`**，返回值会被忽略：

```javascript
file.contents = Buffer.from(String(file.contents).replace(a, b));
```

## 示例

给每个页面的 we-debug 组件传当前页面路径：

```javascript
const path = require('path');

module.exports = function (tool) {
  tool.register({
    pluginName: 'wedebug-gulp-page-attr',
    afterInsertWxml(file) {
      const route = path.relative(tool.meta.baseDir, file.path).replace(/\\/g, '/').replace(/\.wxml$/, '');
      const code = String(file.contents).replace(/<we-debug(?=[\s/>])/, `$& data-route="${route}"`);
      file.contents = Buffer.from(code);
    }
  });
};
```

在 `app.js` 的入口 `require` 之后再注入一段代码：

```javascript
module.exports = function (tool, options) {
  tool.register({
    pluginName: 'wedebug-gulp-extra-script',
    afterInsertScript(file) {
      file.contents = Buffer.from(`${String(file.contents)}\nrequire('${options.file}');\n`);
    }
  });
};
```

给所有页面 json 打开某个配置：

```javascript
const path = require('path');

module.exports = function (tool) {
  const pageSet = new Set(tool.meta.pages);
  tool.register({
    pluginName: 'wedebug-gulp-page-json',
    json(file) {
      const p = file.path.replace(/\.json$/, '');
      if (!pageSet.has(p)) return;
      const json = JSON.parse(String(file.contents));
      json.enablePullDownRefresh = json.enablePullDownRefresh ?? false;
      file.contents = Buffer.from(JSON.stringify(json, null, 2));
    }
  });
};
```

## 验证

1. 在 `examples/ui-plugin-demo` 或业务项目的 `wedebug.config.js` 中加入插件，执行 `we-debug inject`。
2. 对比产物文件，确认只改动了预期内容，且重复执行不会重复插入（钩子要写成幂等：插入前先检查是否已存在）。
3. 本仓库内可参照 `packages/compiler/cli/test`、`packages/compiler/gulp-tool/test` 补充单测。

## 只想逐文件处理

自己已有构建流程时，可绕过 cli 直接用 `Injector`：

```javascript
const { Injector, VirtualFile } = require('@we-debug/cli'); // 或 @we-debug/compiler-core

const injector = new Injector({ baseDir: 'dist', plugins: [{ package: myPlugin }] });
injector.init();
const file = new VirtualFile({ base: injector.options.baseDir, path: absPath, contents: buffer });
injector.transform(file); // file.contents 即注入结果
// UI 插件产物：injector.getUIFiles() => [{ relative, contents? , sourcePath? }]，需自行写入
```
