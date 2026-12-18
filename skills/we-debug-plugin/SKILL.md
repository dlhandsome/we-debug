---
name: we-debug-plugin
description: Use when 编写或修改无自定义 UI 的 we-debug 插件，为调试面板添加 FormRule 按钮/开关/跳转、Badge、JsonView、TableView、缓存或事件，或让插件在分组可见时读取大 JSON。自定义 WXML、浮层或独立页面改用 we-debug-ui-plugin；接入内置 AppData 或上报业务请求改用 we-debug-integrate。
---

# 编写 we-debug 插件（无自定义 UI）

无 UI 插件只调用 JS API，复用 we-debug 内置的表单行、徽章、JSON 树、表格视图，**不需要编译工具**，业务项目手动接入也能用。需要自己写 wxml 时用 `we-debug-ui-plugin`。

## 版本要求

动手前先查业务项目实际安装的 `@we-debug/miniprogram` 版本（以 `node_modules` 中的为准）：

```bash
node -p "require('./node_modules/@we-debug/miniprogram/package.json').version"
npm view @we-debug/miniprogram version   # registry 最新版本
```

| 要用到的 API | 最低版本 |
| - | - |
| `createJsonView` | 0.41.0 |
| `createTableView` | 0.45.0 |
| 悬浮球红点 `showLauncherDot` / `hideLauncherDot` 等 | 0.51.0 |
| 分包模式下的网络请求与 `boot:error` 启动补发 | 0.52.0 |
| 分包模式补发 `wx.onAppShow` / `wx.onAppRoute` / `wx.onAfterPageLoad` | 0.53.0 |
| 网络事件可选 `source`，以及 `wx.__weDebugReportNetwork__` | 0.54.0 |
| JsonView 按可见性读取 `handler.getData`、`show more` 分页追加 | 0.55.2 |

已安装版本低于插件要用的 API 时，先建议用户升级 `@we-debug/miniprogram`（升级后重新构建 npm）；registry 最新版本也不满足时，说明该 API 尚未发布，换用已有能力。发布插件时在 `peerDependencies` 里写明所需的最低版本，如 `"@we-debug/miniprogram": ">=0.51.0"`。

## 插件骨架

```javascript
const MyPlugin = {
  install(weDebug, options = {}) {
    if (MyPlugin.installed) return;
    MyPlugin.installed = true;

    // 在这里创建并添加 rule / badge / jsonview / tableview
  }
};

module.exports = MyPlugin; // ESM/TS 写 export default，使用方 require 时取 .default
```

- 插件可以是带 `install` 的对象，也可以直接是函数 `(weDebug, options) => {}`。
- 使用方：`weDebug.use(MyPlugin, options)`，**必须在 `weDebug.init()` 之前调用**；同一插件对象只安装一次。
- 只通过参数 `weDebug` 调 API，不要在插件里 `require('@we-debug/core')`，避免出现两份 core 实例。
- 选项允许覆盖默认文案：`createFormRule(Object.assign({}, 默认配置, options.xxxRule))`，与内置插件保持一致。

## 选择视图

| 需求 | API | 出现位置 |
| - | - | - |
| 一行功能：按钮、开关、带箭头跳转 | `createFormRule` + `addFormRule` | 调试面板 |
| 页面上常驻的小标签（环境、计数、状态） | `createBadge` + `addBadge` | 业务页面浮动 |
| 提醒用户打开面板查看（新错误、新消息） | `showLauncherDot(插件名, { group: 工具所在分组 })`，打开面板自动定位到该分组 | 悬浮球红点 |
| 展示/编辑一段 JSON | `createJsonView` + `addJsonView` | 调试面板分组 |
| 键值列表（如 Storage） | `createTableView` + `addTableView` | 调试面板分组 |

完整参数见 [api-reference.md](api-reference.md)。

## FormRule

```javascript
const rule = weDebug.createFormRule({
  title: '接口环境',
  desc: () => `当前：${envCache.get() || 'prod'}`, // 字段可写成函数，渲染时求值
  meta: 'beta',                                    // 标题旁的小标签
  type: 'switch',                                  // 'button'（默认）| 'switch' | 'arrow'
  state: {
    name: '复制',                                  // button / arrow 右侧文案
    checked: () => envCache.get() === 'test',      // switch 状态
    disabled: false
  },
  handler: {
    bindChange({ checked }) {},                    // switch 切换
    bindTap({ checked, disabled }) {}              // button 点击；arrow 点击整行
  }
});

weDebug.addFormRule(rule, { group: '环境' });
```

- 分组 `group`：字符串 → 出现在该分组和“全部”；数组 → 多个分组；`{ name, private: true }` → 只出现在该分组；不传 → “全部”+“未分类”。内置分组名在 `weDebug.DEFAULT_GROUP`（`ALL` 全部、`SYSTEM` 系统、`OTHER` 未分类）。
- `addFormRule` / `addBadge` 也接受数组，批量添加。
- **动态更新**：`rule.emit({ desc: '新描述', meta: 3, state: { checked: true, name: 'x', disabled: false } })`，会直接 setData 到对应组件；`emit` 的值必须是最终值，不能是函数。
- 打开面板时刷新：`weDebug.event.on('debug:mask:show-modal', () => rule.emit({ ... }))`。

## Badge

```javascript
const badge = weDebug.createBadge({
  key: 'env',
  value: 'test',
  color: 'orange', // brightgreen | orange | yellow | blueviolet | pink | red | blue | grey | lightgrey
  show: true,
  draggable: true,
  position: { right: 0, top: 120 },
  handler: { bindTap() { weDebug.event.emit('debug:mask:show-modal'); } }
});
weDebug.addBadge(badge);
badge.emit({ value: 'prod', color: 'red' });
```

## JsonView / TableView

```javascript
const view = weDebug.createJsonView({
  data: { user: {} },
  editable: true,
  expandLevel: 1, // 第一层字段可见，嵌套容器折叠；-1 为默认不折叠
  handler: { bindChange({ changes }) { /* changes: [{ field, value }] */ } }
});
weDebug.addJsonView(view, { group: { name: '用户信息' } });

// 更新：用新实例的数据 + 原 id 调 update，分组参数与 add 时相同
const next = weDebug.createJsonView({ data: latest, handler: view.handler });
weDebug.updateJsonView({ ...next, id: view.id }, { group: { name: '用户信息' } });
```

如果数据体积大或需要进入分组时取最新快照，`0.55.2+` 可改为配置同步的 `handler.getData`，不把大对象放进 `config.data`。该回调在面板和对应 JSON 视图可见时异步调度执行，而不是在 `install` 或开板事件中执行。现有 `data` / `updateJsonView` 用法仍适用于已有插件。超过 200 个可见行时，JSON 树用 `show more` 追加下一批，插件不用自行分页。示例见 [JsonView / TableView API](api-reference.md#jsonview--tableview)。

TableView 的 `data` 必须是数组，每项取第一个键值对展示：`[{ token: 'xxx' }, { uid: 1 }]`；`handler` 支持 `bindClear()`、`bindRefresh()`；更新方式同上，用 `updateTableView`。

JsonView / TableView 的分组必须是 `{ name }` 对象，不传则不会出现在面板。

## 缓存、事件与工具

- `weDebug.createCache(key)`：返回 `{ get(), set(value, expired?) }`，基于 `wx.setStorage`，跨启动持久化；key 加插件前缀避免冲突。
- `weDebug.event.on / off / emit`：全局事件中心，常用事件见 [api-reference.md](api-reference.md)。
- `weDebug.silent(() => wx.xxx())`：插件自身调用的 wx API 不被 API 面板记录，**插件里的 wx 调用都应包一层**（如 `setClipboardData`、`showToast`、`getStorageSync`）。
- `weDebug.util`：`isStr`、`isFunc`、`isArr`、`isObj`、`isUndefined`、`noop` 等。
- `weDebug.setBridgeInfo(key, value)` / `weDebug.getBridgeInfo(key, cb)`：跳转其他小程序时通过 `extraData` 透传调试信息。

| 事件 | 时机 / 参数 |
| - | - |
| `boot:error` | 分包启动阶段的错误，参数为错误字符串；启动缓存有记录被丢弃时会额外触发一次并说明数量 |

分包启动桩缓存的 `network:request-start`、`network:request-finished` 与 `boot:error` 会在 `weDebug.init()` 末尾补发。插件必须通过 `use()` 在 `init()` 前注册监听；`init()` 后注册会错过补发事件。

`network:request-start` / `network:request-finished` 的 payload 可带 `source: { key, label }`（0.54.0+）。没有 `source` 或 `key` 为空时，按原有 `wx.request` 记录处理。业务侧上报入口是 `wx.__weDebugReportNetwork__`，字段与调用方式见 [api-reference.md](api-reference.md)；接入场景用 `we-debug-integrate`。

插件在 `install` 中同步注册的 `wx.onAppShow`、`wx.onAppRoute`、`wx.onAfterPageLoad` 监听，在分包模式下也能收到入口加载前已发生的事件（`init()` 末尾按时间线补发），写法与默认模式相同，不需要自行判断页面是否已加载。在 `await` 之后、入口加载完成后才注册的监听收不到补发。

## 示例：接口环境切换

```javascript
const ENVS = ['prod', 'test', 'dev'];

const EnvPlugin = {
  install(weDebug, options = {}) {
    if (EnvPlugin.installed) return;
    EnvPlugin.installed = true;

    const cache = weDebug.createCache('wedebug-plugin-env:current');
    const current = () => cache.get() || options.default || 'prod';

    const badge = weDebug.createBadge({ key: 'env', value: current(), color: 'orange', show: true, position: { left: 0, top: 120 } });

    const rule = weDebug.createFormRule({
      title: '接口环境',
      desc: () => `当前：${current()}，切换后重启生效`,
      type: 'button',
      state: { name: '切换' },
      handler: {
        bindTap() {
          weDebug.silent(() =>
            wx.showActionSheet({
              itemList: ENVS,
              success: ({ tapIndex }) => {
                cache.set(ENVS[tapIndex]);
                badge.emit({ value: ENVS[tapIndex] });
                rule.emit({ desc: `当前：${ENVS[tapIndex]}，切换后重启生效` });
                weDebug.silent(() => wx.restartMiniProgram && wx.restartMiniProgram({ path: '/pages/index/index' }));
              }
            })
          );
        }
      }
    });

    weDebug.addBadge(badge);
    weDebug.addFormRule(rule, { group: '环境' });
  }
};

module.exports = EnvPlugin;
```

业务侧读取同一个缓存 key（`wx.getStorageSync('wedebug-plugin-env:current')`）决定请求域名。

## 放在哪里

- **业务项目内的私有插件**：放在小程序目录内（如 `utils/we-debug/plugins/env.js`），在入口文件 `weDebug.use(require('./plugins/env'))`。
- **独立 npm 包**：
  - `main` 指向可在小程序运行的 CommonJS 产物（ES5 或开启“ES6 转 ES5”）。
  - `@we-debug/core` / `@we-debug/miniprogram` 写在 `peerDependencies`，不要放进 `dependencies`。
  - 命名建议 `wedebug-plugin-xxx` 或 `@scope/wedebug-plugin-xxx`；README 写明 `use` 参数。
  - 在本仓库 monorepo 内新增时参照 `packages/runtime/plugin-navigate`（TS）或 `plugin-vconsole`（JS），在 `scripts/config.js` 增加构建目标（`tsSrc` / `scriptsSrc`、`dest`、`pkg`），并在根 `package.json` 加 `build:plugin-xxx` 脚本；`npm run build` 后产物在包的 `dist/`。

## 自检

- [ ] `install` 有 `installed` 防重入
- [ ] 所有 wx 调用都包在 `weDebug.silent` 里
- [ ] 默认文案可被 options 覆盖
- [ ] 动态内容用 `emit` 或 `debug:mask:show-modal` 刷新，而不是重新 add
- [ ] 不在插件中直接依赖 `@we-debug/core`
- [ ] 在开发者工具中打开调试面板，确认分组、按钮、开关行为正确
