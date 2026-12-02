# 分包注入（we-debug 移出主包）设计文档

## 背景

接入 we-debug 后，主包额外增加约 300KB（仅统计会上传的 js、wxml、wxss、json，产物未压缩）：

| 部分 | 体积 |
|-|-|
| `@we-debug/miniprogram` | 约 179KB |
| `@we-debug/core` | 约 79KB |
| 内置插件合计 | 约 41KB |

全部落在主包的原因：

1. 编译工具把 `we-debug` 组件写入 `app.json` 的全局 `usingComponents`，路径指向主包的 npm 目录。
2. `app.js` 顶部同步 `require` 入口文件，入口再同步 `require('@we-debug/miniprogram')` 及插件。
3. UI 插件的宿主组件 `we-debug-host/`、`manifest.js` 和插件产物也生成在主包。

非 prod 阶段主包本就接近 2MB 上限的项目，会因此无法上传。

## 目标

- 开启分包模式后，we-debug 的组件、运行时、内置插件、UI 插件、入口文件全部进入一个普通分包 `we-debug-pkg`，主包只保留约 2KB 的启动桩与配置。
- 分包异步加载完成前发生的网络请求与 `wx.onError` 错误不丢失，加载完成后补记到面板。
- cli 与 gulp-tool 都支持，行为一致。
- 默认关闭，不影响现有用户。

## 非目标

- 不做产物压缩、logo 精简、ui-check 按需引入等瘦身工作（可另起一轮）。
- 不兼容基础库 2.11.2 以下版本（分包异步化的最低版本）。
- 业务代码在主包中直接 `require('@we-debug/miniprogram')` 的情况不处理，只给出警告。
- 手动接入（不使用编译工具）不支持分包模式。

## 已验证的前提

在一个使用 gulp 构建、已接入 we-debug 的业务项目（开发者工具 Stable，基础库 2.13.2 以上，`lazyCodeLoading: requiredComponents`）中手动构造用例验证：

- `app.json` 全局 `usingComponents` 引用分包组件，并在 `app.json` 顶层配置 `componentPlaceholder: { "<name>": "view" }`：组件在主包页面正常渲染，`attached` 正常触发。
- 对照：删除 `app.json` 的 `componentPlaceholder` 后，每个组件都报错 `Component is not found in path "test-pkg/comp/index" ... may be missing corresponding "componentPlaceholder" option?`。说明分包组件没有被打入主包，上一条成立。
- 分包的 `pages` 不能为空，需要生成一个占位页。
- 开启 `lazyCodeLoading: requiredComponents` 时，主组件同时使用 app 级 `componentPlaceholder` 和页面级 `generic:plugin-host` 映射，运行时会忽略页面级映射，抽象节点回退到泛型默认组件。UI 插件宿主因此不能通过 app.json 注册，必须由分包内主组件的泛型默认值直接引用。

因此 `we-debug` 的全局组件注册方式保持不变，只需在 `app.json` 补 `componentPlaceholder`，不必逐页改写 json；`we-debug-host` 只在分包内部引用。

## 配置

```js
// wedebug.config.js 或 gulp-tool 选项
{
  subpackage: true,
  // 或
  subpackage: {
    root: 'we-debug-pkg',   // 分包根目录，默认 we-debug-pkg
    bufferSize: 200         // 启动桩缓存的早期事件条数上限，默认 200
  }
}
```

业务方需要把 `@we-debug/*` 依赖改为 `devDependencies`，避免开发者工具“构建 npm”再往主包放一份。编译工具检测到主包 npm 目录里仍有 `@we-debug/miniprogram` 时给出警告。

## 产物结构

```
<outDir>/
├── app.js                        # 顶部注入 require('./we-debug-stub.js')
├── app.json                      # 见下文
├── we-debug-stub.js              # 启动桩，约 1~2KB，主包内唯一的 we-debug 代码
└── we-debug-pkg/
    ├── placeholder/index.*       # 占位页，满足 pages 不能为空
    ├── entry/                    # 入口文件所在目录整体搬入
    ├── we-debug-host/            # UI 插件宿主组件与 manifest.js
    └── miniprogram_npm/
        ├── @we-debug/miniprogram/
        ├── @we-debug/core/
        ├── @we-debug/plugin-*/
        └── <UI 插件包>/
```

### app.json

```json
{
  "usingComponents": {
    "we-debug": "/we-debug-pkg/miniprogram_npm/@we-debug/miniprogram/index/index"
  },
  "componentPlaceholder": {
    "we-debug": "view"
  },
  "subpackages": [
    { "root": "we-debug-pkg", "pages": ["placeholder/index", "<UI 插件页面>"] }
  ]
}
```

- `subpackages` 与 `subPackages` 两种写法都要识别，追加到已存在的那个数组。
- 已存在同名 root 时报错，避免与业务分包冲突。
- `componentPlaceholder` 与业务已有配置合并，不覆盖。
- 分包模式不在 app.json 注册 `we-debug-host`，也不向页面 wxml 注入 `generic:plugin-host`。

### npm 产物拷贝

编译工具从 `projectDir` 的 `node_modules` 中解析 `@we-debug/miniprogram`，按 `package.json` 的 `miniprogram` 字段拷贝产物到 `we-debug-pkg/miniprogram_npm/<包名>/`；同时复制项目 `dependencies` / `devDependencies` 中其他 `@we-debug/*` 包（排除 cli、gulp-tool、compiler-core），并递归处理传递依赖。

小程序 `require` 与 `usingComponents` 的 npm 解析从当前文件所在目录逐级向上查找 `miniprogram_npm`，分包内的文件会先找到分包自己的那份，因此 core 内部的 `require('@we-debug/plugin-xxx')` 无需改写。

UI 插件的 `npmDirname` 在分包模式下改为 `we-debug-pkg/miniprogram_npm`，复用现有 `generateUIFiles` 逻辑，只调整输出前缀。

存在 UI 插件时，编译工具在输出阶段读取分包副本
`we-debug-pkg/miniprogram_npm/@we-debug/miniprogram/index/index.json`，保留其余字段，只把
`componentGenerics["plugin-host"].default` 改为 `/we-debug-pkg/we-debug-host/index`（自定义 root 时同步替换前缀）。源 `node_modules` 不修改；缺少该泛型声明时明确报错。这样 `requiredComponents` 加载策略无需依赖会被忽略的页面级泛型映射，抽象节点即可直接加载同一分包内的宿主组件。

拷贝时过滤 `.d.ts`、`.map`、`.less`。

### 入口文件

入口文件所在目录（`path.dirname(entryFile)`）整体搬入 `we-debug-pkg/entry/`，该目录的文件不再输出到原位置。

搬迁时改写 `require` / `import` 的模块路径：

| 原路径 | 改写为 |
|-|-|
| 指向入口目录内部的相对路径 | 保持不变 |
| 指向入口目录外部的相对路径 | 按原位置重新计算相对路径，指回主包文件（分包可以引用主包） |
| `@we-debug/*` | 保持不变，由分包 `miniprogram_npm` 解析 |
| 已被构建改写为指向主包 npm 目录中 `@we-debug/*` 的相对路径（如 `../../npm/@we-debug/miniprogram/index.js`） | 改写为指向 `we-debug-pkg/miniprogram_npm/@we-debug/*` |
| 其他 npm 包的裸模块名 | 保持不变：小程序先查分包的 `miniprogram_npm`，找不到再向上查主包 |
| 指向主包 npm 目录中其他包的相对路径 | 按“指向外部的相对路径”处理，继续使用主包的那份 |

第四行是为 gulp 等会在注入前改写 npm 路径的构建流程准备的，这类流程的产物中，入口文件里的 npm 依赖已是 `require("../../npm/some-pkg/index.js")` 的形式。主包 npm 目录名取 `npmDirname` 选项。

### 启动桩 `we-debug-stub.js`

注入到 `app.js` 顶部，替代原来的同步 `require(entryFile)`。职责：

1. 立即包装 `wx.request`、`wx.downloadFile`、`wx.uploadFile`：记录请求开始与结束事件（数据结构与 core 的 `network:request-start` / `network:request-finished` 一致），写入有上限的环形缓存。
2. 立即调用 `wx.onError`，把错误写入缓存。
3. 存在 UI 插件时，先 `require.async` manifest，再加载入口；否则直接 `require.async('./we-debug-pkg/entry/<入口文件名>.js')`。
4. 加载失败时 `console.error` 输出原因，不抛出异常，不影响业务启动。

启动桩不依赖任何 we-debug 包，代码由编译工具生成（模板字符串），挂载点为 `wx.__weDebugBoot__`：

```js
wx.__weDebugBoot__ = {
  events: [],        // { type: 'network:request-start' | 'network:request-finished' | 'error', payload }
  dropped: 0,        // 超出上限被丢弃的条数
  originals: {},     // 被包装前的 wx 方法，供 core 复用
  takeover() {}      // core 接管时调用：停止记录、清空缓存、移除 onError 监听
};
```

### core 接管

core 加载时检测 `wx.__weDebugBoot__`：

1. 存在启动桩时 core 不再劫持 `wx.request` / `downloadFile` / `uploadFile`，网络记录完全由启动桩产生并在接管后直接 `emit` 到 store（接管后启动桩持有 store.event 引用）。原因：app.js 里提前缓存了 `wx.request` 引用的三方库（如监控 SDK、weapp-cookie）在 core 加载后仍会调用启动桩，若 core 再包一层就会出现两套各自自增的请求 id，同 id 的完成事件会覆盖到别的请求记录上；同时 core 直接调用原始方法也会绕过这些三方库的包装。
2. 在 `weDebug.init()` 末尾，按顺序把网络事件重新 `emit` 为 `network:request-start` / `network:request-finished`，把错误重新 `emit` 为 `boot:error`；plugin-error 订阅 `boot:error`。
3. 调用 `boot.takeover()`。
4. `dropped > 0` 时额外发出一条 `boot:error`，提示丢弃条数。

接管发生在 `weDebug.init()` 内部，保证业务插件 `use()` 注册的监听也能收到补记事件。

### API 面板

API 面板记录的是任意 wx API 调用，范围太广，启动桩不包装，启动阶段的 API 调用记录不补。文档中说明。

## 兼容与限制

- `isAlreadyInjected` 的判断改为同时识别启动桩 require。
- watch 模式下入口目录内文件变化时，输出到 `we-debug-pkg/entry/` 对应位置。
- 编译工具在扫描业务文件时，若发现入口目录之外的文件 `require` 了 `@we-debug/*`，输出警告：该依赖会让 we-debug 重新进入主包。
- 首次进入页面时 `we-debug` 先渲染为 `view` 占位，分包下载完成后替换为真实组件，悬浮球会稍晚出现。

## 改动范围

| 包 | 改动 |
|-|-|
| `@we-debug/compiler-core` | 新增 `subpackage` 选项解析；`parseJson` 写入分包与 placeholder；`parseScript` 注入启动桩；新增启动桩模板、npm 产物收集、入口路径改写；`getUIFiles` 支持分包前缀，并返回 npm 产物与占位页 |
| `@we-debug/cli` | 入口目录文件改写输出位置；写出新增文件；watch 适配 |
| `@we-debug/gulp-tool` | 入口检测使用 `baseDir + file.relative`；入口目录文件改写 `file.path`；flush 阶段推送新增文件 |
| `@we-debug/core` | 接管启动桩：复用原始方法、补发事件、takeover |
| 文档 | README、`docs/api.md`、`we-debug-integrate` skill 增加分包模式说明 |

分包模式下，每条 gulp 流都需在 npm 路径改写及 Babel / TypeScript 之后、`gulp.dest` 之前调用 `weDebug()`，避免新增文件被后续步骤改写；默认模式仍应在 npm 提取器之前调用。gulp-tool 只推送“本流处理过的扩展名”的 UI 文件，新增文件沿用该规则。

## 测试

- compiler-core 单元测试：分包模式下 `app.json`（两种 subpackages 写法、root 冲突、placeholder 合并）、`app.js`、入口路径改写（表中五种情况）、npm 产物收集、占位页生成。
- core 单元测试：存在 `wx.__weDebugBoot__` 时网络事件补发、错误补发、不重复记录、`dropped` 提示。
- cli 集成测试：对 fixture 项目执行分包注入，校验产物结构。
- 开发者工具实测（`examples/ui-plugin-demo`，以及一个使用 gulp-tool 接入的项目）：
  - 主包体积相比接入前增加不超过 5KB；
  - 悬浮球正常出现，面板、Network、错误日志、UI 插件面板与页面功能正常；
  - `app.js` 启动阶段发出的请求与抛出的错误能在面板中看到。
