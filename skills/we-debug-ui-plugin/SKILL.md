---
name: we-debug-ui-plugin
description: 编写带自定义 UI 的 we-debug 插件：在 package.json 用 wedebug 字段声明组件与页面，通过 weDebug.scope(包名) 创建调试面板分组视图（panel）、业务页面浮层（overlay）和独立插件页面，组件使用 uiBehavior 接收 props 并 close(result) 回传结果。Use when the user wants a we-debug 插件带自定义 wxml/组件/面板/弹窗/浮层/页面，如日志面板、mock 面板、收银台模拟、问题反馈页，或提到 wedebug 字段、scope、createPanel、showOverlay、uiBehavior、we-debug-host。
---

# 编写 we-debug UI 插件

UI 插件 = 普通 we-debug 插件（`install`）+ 一组小程序组件/页面。组件和页面由 `@we-debug/cli` 或 `@we-debug/gulp-tool` 在编译期注册，**业务项目必须用注入工具接入**（见 `we-debug-integrate`）。只需要按钮、开关、JSON、表格时用 `we-debug-plugin`，不必写 UI 插件。

完整可运行示例：仓库 `examples/ui-plugin-demo`（插件在 `plugin/`）。

## 版本要求

UI 插件依赖业务项目的注入工具和运行时都支持 UI 插件。先查实际安装的版本：

```bash
node -e "['miniprogram','cli','gulp-tool'].forEach(n=>{try{console.log('@we-debug/'+n, require('./node_modules/@we-debug/'+n+'/package.json').version)}catch(e){}})"
npm view @we-debug/miniprogram version   # registry 最新版本
```

| 场景 | 最低版本 |
| - | - |
| UI 插件（`wedebug` 字段、`weDebug.scope`、`uiBehavior`）：`@we-debug/miniprogram` 与 `@we-debug/cli` / `@we-debug/gulp-tool` | 0.51.0 |
| gulp 等 npm 提取器项目：`@we-debug/miniprogram` | 0.51.1 |
| 业务项目开启分包模式 | 0.52.0 |

任一包低于要求时，先建议用户把运行时和注入工具一起升级到同一 minor，再重新构建 npm、重新注入；registry 最新版本也不满足时，说明该能力尚未发布。插件的 `package.json` 用 `peerDependencies` 声明 `"@we-debug/miniprogram": ">=0.51.0"`。

## 三种 UI 形态

| 形态 | 出现位置 | API | 适用 |
| - | - | - | - |
| panel | 调试面板中的一个分组 | `createPanel` / `addPanel` / `updatePanel` / `removePanel` | 常驻工具：日志、mock 配置、状态面板 |
| overlay | 当前业务页面之上 | `createOverlay` / `showOverlay` / `hideOverlay` | 需要等用户操作并拿结果：确认框、模拟收银台、取色/测量 |
| page | 独立页面 | `navigateTo` | 内容多、需要完整页面：反馈表单、详情页 |

## 目录结构

```
wedebug-plugin-xxx/
├── package.json
└── miniprogram/                  # 由 package.json 的 "miniprogram" 字段指定
    ├── index.js                  # install 入口，也是共享状态的单例模块
    ├── components/
    │   ├── panel/index.{js,json,wxml,wxss}
    │   └── confirm/index.{js,json,wxml,wxss}
    └── pages/
        └── feedback/index.{js,json,wxml}
```

## 1. 声明 package.json

```json
{
  "name": "wedebug-plugin-xxx",
  "version": "0.1.0",
  "main": "miniprogram/index.js",
  "miniprogram": "miniprogram",
  "wedebug": {
    "components": {
      "panel": "components/panel/index",
      "confirm": "components/confirm/index"
    },
    "pages": ["pages/feedback/index"]
  },
  "peerDependencies": {
    "@we-debug/miniprogram": "*"
  }
}
```

规则（编译工具会校验，不满足直接报错）：

- 路径相对 `miniprogram` 目录，不带扩展名，不能含 `..`。
- 每个组件必须存在 `<path>.json`；每个页面必须存在 `<path>.js`。
- `components` 的键名就是 `createPanel` / `createOverlay` 里的 `component`。
- `install` 入口放在 `miniprogram/index.js`，业务入口文件用 `require('wedebug-plugin-xxx')` 引用。
- 编译时只把 `miniprogram` 目录整体拷贝到 `miniprogram_npm/<包名>/`（跳过 `node_modules`、`.d.ts`）。**插件自己的 npm 依赖不会被带上**：要么打包进 `miniprogram` 目录，要么只依赖业务项目已经有的包（如 `@we-debug/miniprogram`）。
- 默认模式下，插件页面会被追加到业务 `app.json` 的主包 `pages`，计入主包体积。

## 2. install：用 scope 注册 UI

```javascript
// miniprogram/index.js
const PKG = 'wedebug-plugin-xxx'; // 必须等于 package.json 的 name

let ui = null;
let panel = null;

function install(weDebug, options = {}) {
  ui = weDebug.scope(PKG);
  panel = ui.createPanel({ component: 'panel', title: 'Mock', props: { enabled: false } });
  ui.addPanel(panel); // 分组名默认等于 title，可传 { group: { name: '其他名' } }
}

function setEnabled(enabled) {
  ui.updatePanel(panel, { props: { enabled } }); // props 整体替换
}

function openConfirm(title) {
  const overlay = ui.createOverlay({ component: 'confirm' });
  return ui.showOverlay(overlay, { title }); // Promise<close 传回的 result | undefined>
}

function openFeedback() {
  return ui.navigateTo('pages/feedback/index', { from: 'panel' });
}

module.exports = { install, setEnabled, openConfirm, openFeedback };
```

`scope(pkg)` 返回的 API：

| 方法 | 说明 |
| - | - |
| `createPanel({ component, title, props })` | 创建面板 |
| `addPanel(panel, { group: { name } })` | 加入调试面板分组；同一个 panel 换分组会自动从旧分组移除 |
| `updatePanel(panel, { title, props })` | 更新标题或 props |
| `removePanel(panel)` | 移除 |
| `createOverlay({ component, props })` | 创建浮层（默认 props） |
| `showOverlay(overlay, props?)` | 在**当前页面**显示，返回 Promise；组件 `close(result)` 时 resolve 为 `result`，被 `hideOverlay` 或页面卸载时 resolve 为 `undefined` |
| `hideOverlay(overlay)` | 隐藏（所有页面） |
| `navigateTo(page, query?, { events }?)` | 跳转插件页面，`page` 必须与 `wedebug.pages` 中的写法完全一致 |
| `createCache(key)` | 自动加 `包名:` 前缀的缓存 |

浮层行为细节：

- 同一 overlay 在同一页面重复 `showOverlay`：只更新 props，返回同一个 Promise。
- 同一组件的另一个 overlay 实例在同一页面显示：之前那个以 `undefined` resolve。
- 依赖基础库 `getPageId`，不支持时控制台警告且浮层不可用。

## 3. 组件：uiBehavior

```javascript
// miniprogram/components/confirm/index.js
const { uiBehavior } = require('@we-debug/miniprogram');

Component({
  behaviors: [uiBehavior], // 提供 properties.props 和 close(result)
  methods: {
    onOk() { this.close({ ok: true }); },
    onCancel() { this.close({ ok: false }); }
  }
});
```

```html
<!-- miniprogram/components/confirm/index.wxml -->
<view class="xxx-confirm">
  <view>{{props.title}}</view>
  <button bindtap="onOk">确认</button>
  <button bindtap="onCancel">取消</button>
</view>
```

- 不用 `uiBehavior` 时：自己声明 `properties: { props: Object }`，关闭时 `this.triggerEvent('close', { result })`。
- 需要根据 props 派生数据时用 `observers: { props() { ... } }`。
- **浮层组件自己负责定位**：`position: fixed; z-index: 10000;` 等，宿主不提供遮罩和动画。
- 面板组件在调试面板内渲染，根节点用 `height: 100%` 撑满内容区，内部用 `scroll-view` 滚动；不要写死 `60vh` 等固定高度，内容区会随横屏、小窗收缩，固定高度会溢出。
- 面板有新内容需要提醒时，用 `weDebug.showLauncherDot(插件名, { group: 面板分组名 })` 点亮悬浮球红点，用户打开面板会直接定位到该面板。
- 样式类名加插件前缀，避免与业务和其他插件冲突。
- 组件与 `install` 共享状态：组件里 `require('../../index')` 拿到同一个模块实例调用其方法（见示例 `components/panel/index.js`）。
- 从面板里打开浮层或页面前，先关闭调试面板：`weDebug.event.emit('debug:mask:hide-modal')`。

## 4. 插件页面

普通 `Page`，通过 `onLoad(query)` 接收 `navigateTo` 的参数；需要回传数据时用 `navigateTo` 第三个参数的 `events` 配合页面里的 `this.getOpenerEventChannel()`。

## 5. 与无 UI 能力组合

UI 插件里同样可以用 `weDebug.createFormRule`、`createBadge` 等。常见组合：在“快捷入口”加一个 `arrow` 类型的 FormRule，`bindTap` 里关闭面板并 `openFeedback()`。

## 分包模式

- panel、overlay 和 page 都会由注入工具自动接入，面板无需额外适配；插件文件与页面复制到 `we-debug-pkg/miniprogram_npm/<包名>/`，页面登记为分包页面。
- 页面 URL 会根据运行时清单中的 `npmDirname` 生成。始终通过 `scope(...).navigateTo()` 打开插件页面，不要硬编码 `/miniprogram_npm/...` 路径。
- 仍然只复制插件的 `miniprogram` 目录，不会递归复制插件自己的 npm 依赖。运行时代码应避免额外 npm 依赖，或确保依赖能从分包/主包 npm 目录解析；`require('@we-debug/miniprogram')` 可以正常解析。
- 建议把 UI 插件放在业务项目的 `devDependencies`，避免开发者工具“构建 npm”在主包再生成一份。

## 开发调试流程

```
- [ ] 业务项目（或 examples/ui-plugin-demo）用 file: 依赖插件：  "wedebug-plugin-xxx": "file:../wedebug-plugin-xxx"
- [ ] npm i
- [ ] 入口文件 weDebug.use(require('wedebug-plugin-xxx')) 后再 init
- [ ] we-debug inject（日志里 ui plugins 数量应 ≥ 1）
- [ ] 开发者工具构建 npm → 编译
- [ ] 打开调试面板看到插件分组；触发浮层、页面跳转，确认 Promise 结果
```

注意：

- 自动发现只看业务 `package.json` 的 `dependencies` / `devDependencies` 直接依赖；间接依赖需在注入配置 `uiPlugins` 中显式列出。
- `we-debug inject -w` 只监听业务 `baseDir`，**修改插件文件后需要重新执行 inject**；原地模式还要加 `--force`。
- 先 inject 再构建 npm；若构建 npm 冲掉了 `miniprogram_npm/<插件>`，重新 inject。
- 产物检查：`we-debug-host/manifest.js` 中有插件的 components 与 pages。默认模式下页面 wxml 的 `<we-debug` 带 `generic:plugin-host="we-debug-host"`；分包模式不写该属性，由分包组件 json 的泛型默认值指向宿主。

## 排错

| 现象 | 原因 |
| - | - |
| `未检测到 UI 插件清单` | 没经过注入工具，或 `app.js` 没有 `require('./we-debug-host/manifest.js')` |
| `插件 xxx 未声明组件 yyy` | `component` 名与 `wedebug.components` 键名不一致，或 `scope` 包名写错 |
| `插件 xxx 未声明页面 yyy` | `navigateTo` 路径与 `wedebug.pages` 不一致 |
| `component "x" not found at ...json` | 声明路径错误或组件缺少 json |
| 浮层不显示 | 当前页面未注入 `<we-debug>`（被 `filter` 跳过）、基础库不支持 `getPageId`、或浮层组件没有 fixed 定位被挡住 |
| 插件里 `require` 第三方包报错 | 插件依赖没进 `miniprogram` 目录，见上文“插件自己的 npm 依赖不会被带上” |
| 面板分组能选中，但内容区完全空白（连组件里无条件渲染的部分都没有） | 插件组件本身没有渲染出来，不是数据为空。先看控制台有没有 generic 未定义一类的报错，再用 wechatide 的 `automation_page_action` / `automation_evaluate` 查看 `we-debug` 组件内实际渲染的是 `host-empty` 还是 `we-debug-host`。是 `host-empty` 时：默认模式检查页面 wxml 的 `<we-debug>` 是否带 `generic:plugin-host="we-debug-host"`；分包模式（尤其是 `lazyCodeLoading: "requiredComponents"` 的项目）把注入工具升级到包含分包模式的版本（见 `we-debug-integrate` 的 versions.md），由分包组件 json 的泛型默认值指向宿主 |
| 面板空白且宿主正常 | 检查 gulp 等多流构建中，处理 `.wxml` / `.wxss` / `.json` 的流是否都经过了 `weDebug()`；未经过的流不会输出插件对应扩展名的文件 |
