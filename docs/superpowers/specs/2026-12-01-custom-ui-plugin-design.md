# 自定义 UI 插件支持 设计文档

## 背景

we-debug 主组件（`packages/runtime/miniprogram/src/index`）只能渲染内置的视图类型：rule、jsonview、tableview、networkview、apiview、badge。小程序的 `usingComponents` 是编译期静态声明，运行时无法动态注册组件，因此第三方插件没有任何途径把自己的组件挂进 we-debug。仓库内的 `plugin-ui-check` 能显示自定义 UI，是因为 `w-ui-check` 被硬编码进了主组件的 `index.json` 和 `index.wxml`。

现有的自定义 UI 插件实践中，插件开发者为了绕过这个限制需要：

1. 编写编译期插件：把组件注册进 `app.json`、追加到每个页面的 wxml、向 `app.json` 追加页面、手动把运行时代码拷贝到输出目录的 npm 目录。
2. 因为组件挂在每个页面上，需要自建事件总线，并自行判断组件实例是否属于当前页面。
3. 面板入口只能通过 `createFormRule` 放一个按钮，再跳转到插件页面，无法嵌入 we-debug 面板。
4. 一个插件同时维护运行时和编译期两套产物。

## 目标

- 插件可以在三种位置提供自定义 UI：we-debug 弹窗内的面板、业务页面上的浮层、独立页面。
- 插件开发者只写普通的小程序组件、页面和运行时 API 调用，不写任何编译配置或编译期插件。
- 组件与页面的注册、拷贝、挂载由编译工具（`@we-debug/gulp-tool`、`@we-debug/cli`）自动完成。使用自定义 UI 插件的项目必须接入编译工具。

## 非目标

- 不支持不接入编译工具的项目使用自定义 UI 插件（这类项目行为保持不变）。
- 本轮不迁移 `plugin-ui-check`：它目前不依赖编译工具即可使用，迁移会对未接入编译工具的用户造成破坏性变更。
- 不提供声明式 schema 视图、web-view 承载等其他 UI 方案。

## 总体架构

| 层 | 职责 | 位置 |
|-|-|-|
| 插件包 | 编写小程序组件与页面，在 `package.json` 中声明，运行时调用 API | 第三方插件 |
| 编译工具 | 发现插件、拷贝产物、生成宿主组件与清单、注册全局组件与页面、注入 `generic` 属性 | 新建 `packages/compiler/core`（`@we-debug/compiler-core`），gulp-tool 与 cli 共用 |
| 运行时 | core 管理面板、浮层、页面状态；主组件内的抽象节点挂载点负责渲染 | `packages/runtime/core`、`packages/runtime/miniprogram` |

## 插件包约定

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

- 路径相对于 `miniprogram` 字段指定的目录（缺省为包根目录）。
- 组件名只需在本包内唯一；运行时以 `包名/组件名` 作为完整 key。
- 同一组件可同时作为面板或浮层使用，用途由运行时 API 决定。

## 命名空间与冲突处理

- **组件**：运行时完整 key 为 `包名/组件名`。编译工具在宿主组件内部生成不冲突的标签别名（`wdp-<序号>-<组件名>`），同时解决 `@scope/name` 不能作为 wxml 标签名的问题；插件开发者不感知别名。
- **页面**：位于 `<npmDirname>/<包名>/pages/...`，追加到 `app.json` 的 `pages`（主包），路径天然唯一。若 `app.json` 中已存在同名路径则跳过。
  - 不使用独立分包：主包页面无法直接引用分包组件；若仅复制页面到分包，页面与组件会各自加载一份插件模块，导致插件内部状态分裂。
- **事件**：面板、浮层的显示、隐藏、传参均按完整 key 分发，插件无需定义全局字符串事件。
- **缓存**：`ui.createCache(key)` 自动加包名前缀。
- **编译期校验**：声明的组件（`<路径>.json`）或页面（`<路径>.js`）文件不存在时报错，并指出包名。包内组件名由 JSON 对象 key 表达，不会重名。

## 编译工具

在现有注入流程上扩展，逻辑位于 `@we-debug/compiler-core`。

### 处理流程

1. **发现插件**：读取项目 `package.json` 的 `dependencies` 与 `devDependencies`，找出声明了 `wedebug` 字段的包。新增配置：
   - `uiPlugins?: string[]`：显式指定插件包名，指定后不再自动发现。
   - `autoDiscoverUIPlugins?: boolean`：默认 `true`。
   - `npmDirname?: string`：仅 gulp-tool 支持，默认 `miniprogram_npm`；cli 固定为 `miniprogram_npm`。
   - `projectDir?: string`：`package.json` 与 `node_modules` 所在目录，默认 `process.cwd()`。
2. **拷贝产物**：将每个插件的 `miniprogram` 目录拷贝到 `<输出目录>/<npmDirname>/<包名>/`。
3. **生成宿主组件**：`<输出目录>/we-debug-host/index.{js,json,wxml}`。
4. **生成清单**：`<输出目录>/we-debug-host/manifest.js`，调用 core 的 `registerUIManifest(manifest)`。
5. **修改 `app.json`**：在 `usingComponents` 中注册全局组件 `we-debug-host`；将插件页面追加到 `pages`。
6. **修改 `app.js`**：在 we-debug 入口文件的 require 之前注入清单的 require。
7. **修改页面 wxml**：注入的标签增加 `generic:plugin-host="we-debug-host"`。

没有任何 UI 插件时，不执行第 2 至 7 步，编译输出与当前版本逐字节一致。

### 宿主组件

```json
{
  "component": true,
  "usingComponents": {
    "wdp-0-panel": "/miniprogram_npm/wedebug-plugin-mock/components/panel/index",
    "wdp-1-cashier": "/miniprogram_npm/wedebug-plugin-mock/components/cashier/index"
  }
}
```

```html
<block wx:if="{{mode === 'panel'}}">
  <wdp-0-panel wx:if="{{active.componentId === 'c0'}}" props="{{active.props}}" data-id="c0" bind:close="onClose" />
</block>
<block wx:else>
  <wdp-1-cashier wx:if="{{overlays.c1}}" props="{{overlays.c1.props}}" data-id="c1" bind:close="onClose" />
</block>
```

- wxml 中使用编号 id（`c0`、`c1`）代替完整 key，避免表达式中出现 `/`、`@`；编号与完整 key 的映射记录在清单中。
- 宿主逻辑由 `@we-debug/miniprogram` 提供的宿主 Behavior 实现，生成的 js 只包含 `Component({ behaviors: [hostBehavior] })`。

### 清单结构

```js
{
  npmDirname: 'miniprogram_npm',
  packages: {
    'wedebug-plugin-mock': {
      components: { panel: 'c0', cashier: 'c1' },
      pages: ['pages/feedback/index']
    }
  }
}
```

### npm 路径解析

生成的宿主 js 与清单、以及插件自身的文件，一律使用裸模块名 require（如 `require('@we-debug/miniprogram/host-behavior')`）：

- cli 模式：输出到标准 `miniprogram_npm`，由小程序运行时按 npm 规则解析。
- gulp 模式：生成文件与插件文件推入 gulp 流，由项目已有的 npm 处理插件（如 gulp-mp-npm）改写路径。一个流只推送它处理过的扩展名（例如只处理过 `.js` 的流只推送 `.js` 文件），保证文件经过与业务代码相同的后续处理。

### 兼容性

- 现有编译期插件钩子不变，可与 UI 插件机制共存。
- `generic:xxx` 引用 `app.json` 全局组件已在开发者工具（基础库 3.6.0）中验证可行：声明了 `generic` 的页面渲染全局宿主及其内部的 npm 插件组件，未声明的页面回落到默认空组件，无报错与警告。

## 运行时

### 插件侧 API

```js
export default {
  install(weDebug) {
    const ui = weDebug.scope('wedebug-plugin-mock');

    const panel = ui.createPanel({ component: 'panel', title: 'Mock', props: { list: [] } });
    ui.addPanel(panel);                 // 默认分组名等于 title，可传 { group: { name } }
    ui.updatePanel(panel, { props: { list: [] } });
    ui.removePanel(panel);

    const cashier = ui.createOverlay({ component: 'cashier' });
    const result = await ui.showOverlay(cashier, { amount: 88.88 });
    ui.hideOverlay(cashier);

    ui.navigateTo('pages/feedback/index', { from: 'panel' }, { events: {} });

    const cache = ui.createCache('config');
  }
};
```

core 新增导出：`scope`、`registerUIManifest`。

### 组件侧约定

```js
import { uiBehavior } from '@we-debug/miniprogram';

Component({
  behaviors: [uiBehavior], // 注入 props 属性与 this.close(result)
  methods: {
    onConfirm() {
      this.close({ paid: true });
    }
  }
});
```

不使用 Behavior 时，组件自行声明 `props: Object` 属性并通过 `triggerEvent('close', { result })` 关闭，效果等价。结果包在 `{ result }` 里，是因为 `triggerEvent` 的 detail 为 `undefined` 时会变成 `{}`。

### 行为约定

- **面板**：每个面板对应一个分组 tab，与 network、api 面板同级显示。切到该分组时挂载，切走即卸载（弹窗关闭时不卸载，与现有视图一致）。
- **浮层**：`showOverlay` 记录调用时栈顶页面；每个宿主实例通过 `getPageId()` 判断是否属于该页面，只在匹配的页面渲染。跳转后返回，浮层仍在原页面。对同一浮层重复调用 `showOverlay` 只更新 `props` 并返回同一个 Promise。同一页面上同一组件只能有一个浮层：显示另一个使用相同组件的浮层时，旧浮层被替换，其 Promise resolve 为 `undefined`。
- **页面**：`navigateTo` 拼接 `/<npmDirname>/<包名>/<页面路径>?<query>`，返回 `wx.navigateTo` 的 Promise，透传 `events`。

### 错误处理

调试工具不能因插件问题影响业务页面：

- 引用不存在的组件或页面：`console.error` 输出包名及该包实际声明的组件和页面，不抛异常。
- 未注册清单（项目未接入编译工具）：首次调用 UI API 时警告一次，其余功能正常。
- `showOverlay` 的 Promise 在组件 `close(result)` 时 resolve 为 `result`；被 `hideOverlay` 关闭或所在页面卸载时 resolve 为 `undefined`，不 reject。

### 主组件改动

- `index.json` 增加 `componentGenerics: { "plugin-host": { "default": "../host-empty/index" } }`。
- `index.wxml` 在页面层级增加 `<plugin-host mode="overlay" />`；弹窗视图链增加面板分支 `<plugin-host mode="panel" active="{{...}}" />`。
- 新增 `host-empty` 空组件、宿主 Behavior、`uiBehavior`。

### 数据流

```mermaid
flowchart LR
  A[插件 install<br/>ui.addPanel / showOverlay] --> B[core store<br/>panels / overlays]
  B -- panel:update --> C[主组件弹窗<br/>plugin-host mode=panel]
  B -- overlay:update --> D[每个页面的<br/>plugin-host mode=overlay<br/>按 pageId 过滤]
  C --> E[插件组件<br/>props]
  D --> E
  E -- close result --> F[宿主 onClose]
  F --> B
  B -- resolve --> A
```

## 测试

- **编译工具**：使用 `node_modules` 内的假插件包作为测试夹具，覆盖插件发现、产物拷贝、宿主与清单生成、`app.json` 全局组件和页面注册、`app.js` 清单注入顺序、`generic` 属性注入、声明文件缺失报错；以及无 UI 插件时输出与当前版本逐字节一致。
- **gulp-tool 重构**：对真实项目做重构前后的逐文件输出对比。
- **core**：jest 覆盖 `scope` 下面板、浮层、页面的状态变化，按 pageId 过滤，`showOverlay` 各种关闭方式下的 Promise 结果，缺少清单时只警告一次。
- **端到端**：示例插件在微信开发者工具模拟器中验证三种位置的显示与交互。

## 落地顺序

0. 技术验证：`generic:xxx` 引用 `app.json` 全局组件（已完成，可行）。
1. 新建 `@we-debug/compiler-core`，迁入 cli 的 `Injector`；cli 与 gulp-tool 改为基于它的薄封装，并做输出对比验证。
2. 运行时：core 的 `scope`、面板、浮层、页面 API 与 `registerUIManifest`；miniprogram 的宿主 Behavior、`host-empty`、`uiBehavior` 与主组件挂载点。
3. 编译期：compiler-core 中实现 UI 插件支持。
4. 示例插件与「开发自定义 UI 插件」文档。
