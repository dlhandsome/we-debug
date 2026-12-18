---
name: we-debug-integrate
description: Use when 接入或升级小程序 we-debug（原生、gulp、webpack、Taro、uni-app、CI），配置 wedebug.config.js、we-debug inject、分包模式或 wx.__weDebugReportNetwork__，或排查悬浮球不显示、AppData 大对象开板/切组卡顿、Page.data 与 getLogicData 的接入问题。
---

# 业务项目接入 we-debug

## 组成

| 部分 | 包 / 文件 | 作用 |
| - | - | - |
| 运行时 | `@we-debug/miniprogram` | 全局组件 `index/index` + 全部 JS API，已依赖 `@we-debug/core` 与内置插件（network、api、error、router、launcher、appData、storage、uiCheck） |
| 注入工具 | `@we-debug/cli`（推荐）或 `@we-debug/gulp-tool` | 默认在 `app.json` 注册组件、页面 wxml 追加 `<we-debug />`、`app.js` 引入入口；分包模式改为注册分包组件、注入启动桩并搬迁运行时；自动接入 UI 插件 |
| 入口文件 | 业务自己写，如 `utils/we-debug/index.js` | `weDebug.use(插件)` + `weDebug.init(配置)` |

## 工作流

```
- [ ] 1. 识别项目架构
- [ ] 2. 选定接入方案
- [ ] 3. 安装依赖
- [ ] 4. 编写入口文件
- [ ] 5. 配置注入
- [ ] 6. 隔离正式版
- [ ] 7. 验证
```

### 1. 识别项目架构

依次查看，先收集事实再选方案：

- `project.config.json`：`miniprogramRoot`（小程序根目录是源码还是产物）、`setting.packNpmManually` / `packNpmRelationList`（npm 怎么构建）
- `package.json`：依赖与脚本里是否有 `@tarojs/*`、`@dcloudio/*`、`@mpxjs/*`、`gulp`、`webpack`、`vite`、`miniprogram-ci`
- `app.json` 所在目录、页面数量、是否有分包、页面是否使用 `<page-container>`
- 是否已有 `miniprogram_npm`、由谁生成（开发者工具“构建 npm”、`gulp-mp-npm`、框架自身）
- 是否已有 we-debug（搜索 `@we-debug/`、`<we-debug`），已有则走升级而非重复接入
- 依赖与环境版本：按 [versions.md](versions.md) 检测已安装的 `@we-debug/*`、Node 与基础库版本。低于所需功能的最低版本（如自定义请求上报需 0.54.0、分包模式需 0.52.0、UI 插件与 cli 需 0.51.0）时，先向用户说明原因并建议升级；registry 上还没有所需版本时，告知该功能尚未发布

### 2. 选定接入方案

| 项目形态 | 推荐方案 |
| - | - |
| 原生小程序，无构建 | **CLI 输出模式**：源码 `src` → 产物 `dist`，`miniprogramRoot` 指向 `dist`，开发时 `we-debug inject -w` |
| 原生小程序，不想改目录结构，只在体验版带调试 | **CI 原地注入**：CI 干净检出后 `we-debug inject -b <小程序根目录>`，再构建 npm、`miniprogram-ci` 上传 |
| 已有 gulp 构建 | **gulp-tool**，放在 npm 处理插件之前 |
| webpack / vite / Taro / uni-app / mpx 等框架 | **构建完成后原地注入产物目录**（Node API + `force: true`），详见 [frameworks.md](frameworks.md) |
| 页面很少、不用 UI 插件、不想引入构建工具 | 手动接入（见下文“手动接入”） |

主包接近 2MB 上限时选择**分包模式**：在上述 CLI / gulp-tool 方案中增加 `subpackage: true`（或 CLI `--subpackage`），把 we-debug 运行时移到独立分包。基础库需 ≥ 2.11.2；手动接入不支持分包模式。

拿不准时向用户确认“是否允许调整目录结构 / 构建脚本”和“调试工具出现在哪些环境”，这两点决定方案。

### 3. 安装依赖

```bash
npm i @we-debug/miniprogram -S
npm i @we-debug/cli -D        # gulp 项目改为 @we-debug/gulp-tool gulp-mp-npm
# 可选插件，如：npm i @we-debug/plugin-navigate @we-debug/plugin-vconsole -S
```

运行时包必须进入小程序 `miniprogram_npm`（开发者工具“构建 npm”或框架/gulp 的 npm 处理），否则组件路径 `@we-debug/miniprogram/index/index` 找不到。

分包模式下，把 `@we-debug/*` 和 UI 插件放在 `devDependencies`，由注入工具复制到分包，避免“构建 npm”在主包再生成一份。

### 4. 编写入口文件

放在小程序根目录内（如 `utils/we-debug/index.js`），只用 CommonJS：

```javascript
const weDebug = require('@we-debug/miniprogram');

// 可选插件必须在 init 之前 use；TS/ESM 编译的插件包取 .default
weDebug.use(require('@we-debug/plugin-navigate').default, [
  { title: '订单页', desc: '跳转订单列表', url: '/pages/order/list' }
]);

weDebug.init({
  launcher: { position: { right: 10, bottom: 80 } },
  plugin: {
    network: { maxRecords: 500 },
    api: { exclude: ['getStorageSync', 'setStorageSync'] },
    uiCheck: false // 传 false 关闭某个内置插件
  }
});

module.exports = weDebug;
```

`init` 默认开启全部内置插件，配置项见 [config.md](config.md)。业务代码里可以 `require('@we-debug/miniprogram').event.emit('debug:mask:show-modal')` 主动唤起调试面板。

分包模式下，入口文件不能直接位于小程序根目录，其所在目录会整体搬到分包；主包业务代码不能同步 `require('@we-debug/*')`。需要调用 API 时用 `require.async('<相对路径>/we-debug-pkg/miniprogram_npm/@we-debug/miniprogram/index.js')`。

### 排查 AppData 开板或切组卡顿

- 先确认实际运行的 `@we-debug/miniprogram`（含 `core` 和 `plugin-appdata`）是 **0.55.2 或以上**，并按项目流程重建 `miniprogram_npm`。默认保留完整 `Page.data`，先显示面板外壳，再在 AppData 可见时异步读取和分批展示，无需开启额外选项。
- 分开测「点击到外壳出现」与「AppData 可见到首批字段显示」。开发者工具的 `sendAppData` 可能在界面更新时序列化整页 `Page.data`，即使当前不是 AppData 分组。不能据此承诺模拟器秒开或推断真机耗时；需要真机结论时单独测量。
- 如果数据必须留在 `Page.data`，不改业务数据结构；用 [Demo 的 Page.data 模式](https://github.com/dlhandsome/we-debug/tree/master/examples/ui-plugin-demo) 验证。逻辑层模式只做对照；只有不参与 WXML 渲染且允许放在页面实例上的数据才用可选的 `getLogicData`，见 [AppData 配置](config.md#appdata-配置)。

### 上报自定义请求

Network 面板只抓 `wx.request` / `wx.downloadFile` / `wx.uploadFile`。不经过这些 API 的请求由业务在每次调用时读取 `wx.__weDebugReportNetwork__` 上报，不要 `require` 运行时。`@we-debug/miniprogram` 与 `@we-debug/core` 需 ≥ 0.54.0；分包模式的注入工具也需 ≥ 0.54.0，否则运行时加载前的上报会丢失。

- 每次调用再读该函数，不是函数就跳过，加载顺序不会让调用本身抛错。
- `type` 只接受 `network:request-start` 与 `network:request-finished`。
- `id` 用带自身前缀的字符串；`method` 固定 `'request'`；`option` / `response` 对齐 `wx.request` 的入参和 success 回调；失败填 `error: { errMsg }`。
- `source` 为 `{ key, label }`。`key` 用于筛选，`label` 用于展示；`key` 为空则面板按无来源处理。只有 start 会生成记录，来源取自 start。
- 自定义来源不进 Fetch/XHR，面板会按 `source.key` 另加筛选项。
- 非分包模式：Network 插件安装前的上报不记录。分包模式：加载前写入启动桩缓存，与 `wx.request` 共用 `bufferSize`。

```javascript
const source = { key: 'myChannel', label: 'My Channel' };
const report = (type, payload) => {
  const fn = wx.__weDebugReportNetwork__;
  if (typeof fn === 'function') fn(type, payload);
};

report('network:request-start', {
  id: 'myChannel-1',
  method: 'request',
  option: { url: 'https://example.com/api', method: 'POST', header: {}, data: { a: 1 } },
  startTime: Date.now(),
  source
});
```

结束时用同一个 `id` 再报 `network:request-finished`，成功带 `response` 与 `endTime`，失败带 `error`。

### 5. 配置注入

项目根目录（`package.json` 所在处）新建 `wedebug.config.js`：

```javascript
module.exports = {
  baseDir: 'src',                        // 含 app.json 的目录
  outDir: 'dist',                        // 不写则原地修改 baseDir
  entryFile: './utils/we-debug/index',   // 相对 baseDir，务必以 ./ 开头
  filter: ['pages/webview/']             // 可选：不注入的页面
};
```

```json
{
  "scripts": {
    "dev": "we-debug inject -w",
    "build": "we-debug inject"
  }
}
```

要点：

- `entryFile` 原样写进 `app.js` 的 `require('...')`，不以 `./` 开头时小程序会先按 npm 包解析，可能找不到。
- 输出模式下 `project.config.json` 需把 `miniprogramRoot` 改为产物目录，并让“构建 npm”输出到产物目录：

```json
{
  "miniprogramRoot": "dist/",
  "setting": {
    "packNpmManually": true,
    "packNpmRelationList": [{ "packageJsonPath": "./package.json", "miniprogramNpmDistDir": "./dist/" }]
  }
}
```

- 原地模式检测到 `app.js` 已注入会整体跳过；产物会被增量重写时（框架 watch）必须加 `--force` / `force: true`。注入是幂等的：页面已有 `<we-debug` 标签、`app.js` 已有 `require` 时不会重复插入。
- 有 UI 插件时，先 `we-debug inject` 再“构建 npm”（构建 npm 会重建 `miniprogram_npm`，冲掉插件产物时需重新 inject）。
- 页面含 `<page-container>` 时默认模板会自动传 `useCustomMask="{{true}}"`，无需处理。
- 全部参数见 [config.md](config.md)。

分包模式接入前再检查：

- `@we-debug/*` 与 UI 插件已移到 `devDependencies`。
- 入口文件不在小程序根目录，入口目录只存调试初始化代码。
- 主包代码没有同步 `require('@we-debug/*')`。
- gulp 每条流都把 `weDebug()` 放在 npm 路径改写和 Babel / TypeScript 之后、`gulp.dest` 之前；默认模式仍放在 npm 提取器之前。
- 开发者工具开启“上传时过滤无依赖文件”（`ignoreUploadUnusedFiles`），清理 gulp 提取器可能留下的未引用主包副本。
- 项目里的编译期插件（`plugins` 配置）是否会往入口文件追加 npm 引用、在主包注册依赖 `@we-debug/*` 的组件或页面、或把自身运行时放在主包 / 自己的分包。这类插件不会被自动处理，常导致分包启动失败；先与插件维护方确认是否支持分包模式，必要时在该环境关闭这个插件。

### 6. 隔离正式版

we-debug 不应进入正式版代码包，在构建层面隔离，而不是运行时判断：

- 只在开发/体验构建执行 `we-debug inject`（如 `build:trial` 脚本、`NODE_ENV !== 'production'`、CI 的体验版流水线）。
- 正式版构建不注入、不安装或通过 `packOptions.ignore` 排除 we-debug 相关产物。
- 需要运行时兜底时，入口文件里可按 `wx.getAccountInfoSync().miniProgram.envVersion === 'release'` 跳过 `init`，但代码仍会占包体积。

### 7. 验证

0. 先确认哪条命令真正会执行注入：有的项目只在特定 gulp 任务、构建脚本或环境变量下才注入 we-debug，同名 npm 脚本不一定调用它。验证、截图都要基于这条命令的产物。
1. 执行注入，日志应为 `injected N/M pages, app.json: true, app.js: true, ui plugins: K, ...`；`N < M` 时检查 `filter` 和页面 wxml 是否已有 `<we-debug`。
2. 检查产物：`app.json` 的 `usingComponents` 有 `we-debug`；页面 wxml 末尾有 `<we-debug`；`app.js` 首行附近有入口 `require`。
3. 开发者工具里构建 npm、编译，页面右下角出现 we-debug 悬浮球（闲置 3 秒后会半隐藏到屏幕边缘），点击可打开调试面板，Network / API / Storage 等分组有数据。可配合 wechatide 技能完成编译与截图验证。

分包模式还需确认：

1. 构建日志没有警告。
2. `dist/we-debug-stub.js` 存在且是 `dist/app.js` 第一行的引用；原入口目录已从主包消失，`dist/we-debug-pkg/{entry,miniprogram_npm,we-debug-host,placeholder}` 已生成。
3. 开发者工具控制台没有 `module '...' is not defined` 或 `Component is not found`。
4. 分包下载后悬浮球出现；不打开 Preserve log 时，Network 仍能看到 `appLaunch` 期间发出的请求。
5. 用 wechatide 的 `automation_evaluate` 查看 `wx.__weDebugBoot__`：`emit` 为 `true`、`events` 为 0 表示 core 已接管启动桩；`released` 为 `true` 表示生命周期补发窗口已关闭。插件依赖首页生命周期却没有生效时，先确认插件是在 `install` 中同步注册的监听。

用开发者工具自动化验证时：

- 部分环境不支持坐标点击（如报 `App.CDPEnable unimplemented`），选择器也进不了自定义组件内部，点不到悬浮球。可以在 `automation_evaluate` 中打开面板：默认模式执行 `require('@we-debug/miniprogram').event.emit('debug:mask:show-modal')`；分包模式用 `require.async('we-debug-pkg/miniprogram_npm/@we-debug/miniprogram/index.js')` 拿到模块后再 emit。
- 面板底部的分组标签会随分组数量变化，出现“全部”等标签后位置会移动；切换分组前先截图确认位置，不要写死坐标。
- Network 的 Preserve log 勾选状态会持久保存，清理存储缓存后仍可能保留；验证“不勾选也能看到启动请求”前，先在面板里确认它处于未勾选状态。

常见问题：

| 现象 | 原因 |
| - | - |
| `app.json not found in ...` | `baseDir` 不是含 `app.json` 的目录 |
| 组件找不到 `@we-debug/miniprogram/index/index` | 未构建 npm，或 `miniprogram_npm` 不在小程序根目录 |
| `module 'xxx/we-debug/index' is not defined` | `entryFile` 路径错误或缺少 `./`，或框架产物中没有该文件 |
| 部分页面没有胶囊 | 原地模式被跳过（缺 `force`），或页面命中 `filter` |
| 控制台提示“未检测到 UI 插件清单” | 使用了 UI 插件但未经 cli / gulp-tool 编译，或插件不是项目 `package.json` 的直接依赖 |
| 默认模式下 Network 看不到 `app.js` 启动阶段的请求 | 原有行为：Network 在首次路由时清空记录，勾选 Preserve log 后重新编译即可看到；分包模式下会自动保留启动阶段的记录 |
| Network 看不到不走 `wx.request` 的请求 | 内置抓包不含自定义通道。按上文「上报自定义请求」调用 `wx.__weDebugReportNetwork__`，相关包需 ≥ 0.54.0；这类记录在来源筛选项里，不在 Fetch/XHR |
| 分包模式报 `module 'we-debug-pkg/entry/<入口>.js' is not defined` | 入口目录没有被搬进分包：注入工具版本过低（见 [versions.md](versions.md)），或 gulp 处理入口文件的那条流没有经过 `weDebug()`。检查 `dist/we-debug-pkg/entry/` 是否有入口文件、原入口目录是否仍在主包 |
| 分包模式报 `module '...'` 指向某个第三方包 is not defined | 编译期插件往入口追加了裸 npm 引用，而该包只在自定义主包 npm 目录（如 `npm/`）里，分包里无法解析；见上文编译期插件检查项 |
| 分包模式悬浮球不出现 | 查看 `wx.__weDebugBoot__`：`emit` 为 `false` 且 `events` 持续积压，说明分包入口加载失败、core 没有接管；按控制台里 `[we-debug] load subpackage failed` 后面的报错排查 |
| 分包模式主包体积下降不明显 | 统计主包中残留的 we-debug 相关文件：未被引用的 `@we-debug/*` / UI 插件 npm 副本运行时不会加载，开启“上传时过滤无依赖文件”即可剔除；被主包代码或编译期插件引用的才会真正计入，需要按上文检查项处理 |

## 手动接入

不使用注入工具时（不支持 UI 插件）：

1. `app.json` 加 `"usingComponents": { "we-debug": "@we-debug/miniprogram/index/index" }`
2. 每个需要调试的页面 wxml 末尾加 `<we-debug />`
3. `app.js` 首行 `require('./utils/we-debug/index')`

## 更多

- 依赖版本检测与升级：[versions.md](versions.md)
- 各框架接入细节：[frameworks.md](frameworks.md)
- 注入工具与 `init` 全部配置：[config.md](config.md)
- 自己写插件：`we-debug-plugin`（无 UI）、`we-debug-ui-plugin`（自定义 UI）、`we-debug-compiler-plugin`（编译期）技能
