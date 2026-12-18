## API

#### weDebug.use(plugin)

- **参数：**
  - `{Object | Function} plugin`

- **返回值：**
  - `{Object} weDebug`

- **用法：**

安装 we-debug 插件。如果插件是一个对象，必须提供 `install` 方法。如果插件是一个函数，它会被作为 install 方法。install 方法调用时，会将 weDebug 作为参数传入。

该方法需要在调用 weDebug.init() 之前被调用。

当 install 方法被同一个插件多次调用，插件将只会被安装一次。

#### weDebug.init(params)

- **参数：**
  - `{Object} params`

- **返回值：**
  - `{Object} weDebug`

- **详细：**

| 参数 | 说明 | 类型 | 默认值 | 说明 |
| -- | -- | -- | -- | -- |
| launcher | 启动器，默认为可吸边的悬浮球 | boolean \| object | true | object 类型参考 [配置](https://github.com/dlhandsome/we-debug/tree/master/packages/plugin-launcher) |
| plugin.error | 是否使用异常调试插件；有悬浮球时以红点提醒新错误，不再展示错误徽章 | boolean \| object | true | object 类型参考 [配置](https://github.com/dlhandsome/we-debug/tree/master/packages/plugin-error) |
| plugin.route | 是否使用路由调试插件 | boolean \| object | true | object 类型参考 [配置](https://github.com/dlhandsome/we-debug/tree/master/packages/plugin-router) |
| plugin.appData | 查看和编辑当前页 `Page.data` | boolean \| object | true | `editable` 默认 `true`；`expandLevel` 默认 `1`；`0.55.2+` 支持 `getLogicData(page)` |

`0.55.2+` 的 AppData 会在面板外壳显示后、对应分组可见时异步读取完整的 `Page.data`。JSON 树首批最多显示 200 个可见行，点击 `show more` 追加下一批。编辑页面字段仍调用页面的 `setData`，不需要调整业务的数据存放方式。

`plugin.appData.getLogicData(page)` 是可选的同步回调，用于查看保存在页面实例上的逻辑层对象，例如 `appData: { getLogicData: page => page._debugData }`。回调返回页面持有的普通可变对象，或在没有数据时返回 `undefined`。同名字段以 `Page.data` 为准，逻辑层独有字段的编辑直接写回该对象。开发者工具对 `Page.data` 的全量同步不受 AppData 异步加载控制。

#### weDebug.createCache(name)

- **参数：**
  - `{String} name`

- **返回值：**
  - `{Object} Cache`

- **用法：**

用于创建缓存数据。

#### weDebug.event

- **类型：**`EventManage`

- **用法：**

事件管理器。调试工具在使用过程中可能会依赖部分事件。通过 `event` 属性，我们可以在插件、业务代码中发布或订阅事件：

```javascript
// 发布事件
Page({
  btnTap () {
    // 点击按钮唤出调试面板
    weDebug.event.emit('debug:mask:show-modal')
  }
})
```

分包模式下，启动桩缓存的网络事件会在 `weDebug.init()` 末尾按顺序补发为 `network:request-start` / `network:request-finished`；启动错误会补发为 `boot:error`，参数是错误字符串，内置 error 插件会订阅该事件。缓存发生丢弃时还会额外补发一条 `boot:error`，说明丢弃数量。

分包模式下，启动桩还会记录 `wx.onAppShow`、`wx.onAppRoute`、`wx.onAfterPageLoad` 事件。插件在 `install` 中同步注册这三个监听时，入口加载前已经发生的事件会在 `init()` 末尾按原始顺序（与网络事件交错）补发给它；之后发生的事件照常由微信触发，同一事件只触发一次，插件无需区分默认模式和分包模式。`init()` 之后、入口加载完成前注册的监听会异步补收历史事件；入口加载完成后注册的监听不补发。业务代码自己注册的监听不受影响。

网络事件与 `boot:error` 只补发给在 `init()` 前通过 `weDebug.use()` 注册的监听；`init()` 返回后再注册的监听不会收到。Network 插件仅在存在启动桩时跨 `appLaunch` 路由保留记录，默认模式行为不变；API 面板不补记启动阶段的调用。

#### weDebug.util

- **类型：**`Object`

- **用法：**

辅助函数，可用于插件开发。

```javascript
// 用于判断变量是否为指定类型
weDebug.util.isStr(v)
weDebug.util.isFunc(v)
weDebug.util.isArr(v)
weDebug.util.isUndefined(v)
weDebug.util.isObject(v)
weDebug.util.isObj(v)
// 空函数
weDebug.util.noop()
```

#### weDebug.createBadge(param)

- **参数：**
  - `{Object} param`

- **返回值：**
  - `{Object} weDebug`

- **用法：**

用于创建徽章实例。

| 参数 | 说明 | 类型 | 默认值 |
| -- | -- | -- | -- |
| position | 页面位置 | object | - |
| draggable | 是否可拖拽 | boolean | `false` |
| key | 名称 | string \| number | - |
| value | 值 | string \| number | - |
| color | 徽章颜色 | string | `brightgreen` |
| show | 是否展示 | boolean | `false` |
| type | 展示形态：`default` 为胶囊；`launcher` 为可吸边的悬浮球，点击触发 `handler.bindTap`，此时 `key` / `value` / `color` 不生效 | string | `default` |

- **示例：**

``` javascript
// 组件创建
const envBadge = weDebug.createBadge({
  position: { top: 0, left: 0 },
  draggable: true // 可拖拽
  key: 'env',
  value: 'idc',
  show: true
})
// 添加到视图
weDebug.addBadge(envBadge)
```

#### weDebug.getBadge(id)

- **参数：**
  - `{number | undefined} id`

- **返回值：**
  - `{Array<Badge> | Badge}`

- **用法：**

用于获取视图中的徽章实例。当参数传入空时，返回所有的徽章实例；当参数传入某个徽章的 id 时，则返回该徽章的实例。


#### weDebug.addBadge(param)

- **参数：**
  - `{Array<Badge> | Badge} param`

- **返回值：**
  - `{weDebug}`

- **用法：**

添加徽章实例至视图。可传入一个或多个徽章实例。

#### weDebug.removeBadge(param)

- **参数：**
  - `{Array<Badge> | Badge} param`

- **返回值：**
  - `{weDebug}`

- **用法：**

将徽章实例从视图中移除。可传入一个或多个徽章实例。

#### weDebug.showLauncherDot(key, option)

- **参数：**
  - `{string} key` 来源标识，建议用插件名
  - `{Object} option`
    - `{string} group` 工具所在分组

- **用法：**

点亮启动器悬浮球上的红点，提醒用户打开调试面板查看。任一来源亮起即展示红点。

- 传了 `group`：对应的分类 tab 上也会出现红点；打开面板时自动切到最近点亮的分组；用户切到该分组后红点熄灭。
- 没传 `group`：用户打开面板即熄灭。

内置 error 插件在出现新错误时以 `'error'` 点亮「系统」分组的红点。

- **示例：**

``` javascript
weDebug.addFormRule(feedbackRule, { group: '反馈' })
// 有新反馈时提醒，打开面板直接定位到「反馈」分组
weDebug.showLauncherDot('my-feedback', { group: '反馈' })
```

#### weDebug.hideLauncherDot(key)

- **用法：**

在用户打开面板前主动熄灭某个来源的红点，例如提醒的内容已失效。

#### weDebug.hasLauncherDot()

- **返回值：**
  - `{boolean}`

- **用法：**

悬浮球当前是否展示红点。红点显隐变化时会触发 `weDebug.LAUNCHER_DOT_UPDATE`（`'launcher:dot:update'`）事件，参数同返回值。

#### weDebug.getLauncherDotGroups()

- **返回值：**
  - `{Array<string>}` 有红点的分组，最近点亮的在前

- **用法：**

调试面板用它决定打开时定位到哪个分组、哪些分类 tab 显示红点。自定义入口需要同样的信息时可调用。

#### weDebug.readLauncherDotGroup(group)

- **参数：**
  - `{string} group`

- **用法：**

将某个分组标记为已查看，熄灭该分组的红点。调试面板在切换分组时自动调用，一般无需手动调用。

#### weDebug.createFormRule(param)

- **参数：**
  - `{Object} param`

- **返回值：**
  - `{Object} weDebug`

- **用法：**

用于创建调试规则表单实例。

| 参数 | 说明 | 类型 | 默认值 |
| -- | -- | -- | -- |
| title | 功能名称 | string | - |
| desc | 功能描述 | string | - |
| meta | 元信息 | string \| number | - |
| type | 表单类型 | string | `switch` |
| state | 表单状态 | object | - |
| handler | 表单事件句柄 | function | - |

- **示例：**

``` javascript
// 创建规则
// 复制当前页面路由到剪贴板
const routeRule = new FormRule({
  title: '页面路由',
    desc: '复制当前页面路由到剪贴板',
    type: 'button',
    handler: {
      bindTap(state) {
        const pages = getCurrentPages(),
          route = pages[pages.length - 1].route

        wx.setClipboardData({
          data: JSON.stringify(route, null, 2),
        })
      }
    }
})
// 添加到视图
weDebug.addFormRule(routeRule)
```

#### weDebug.getFormRule(id)

- **参数：**
  - `{number | undefined} id`

- **返回值：**
  - `{Array<Badge> | Badge}`

- **用法：**

用于获取视图中的调试规则实例。当参数传入空时，返回所有的调试规则实例；当参数传入某个徽章的 id 时，则返回该调试规则的实例。

#### weDebug.addFormRule(param)

- **参数：**
  - `{Array<FormRule> | FormRule} param`

- **返回值：**
  - `{weDebug}`

- **用法：**

添加调试规则实例至视图。可传入一个或多个调试规则实例。

#### weDebug.removeFormRule(param)

- **参数：**
  - `{Array<FormRule> | FormRule} param`

- **返回值：**
  - `{weDebug}`

- **用法：**

将调试规则实例实例从视图中移除。可传入一个或多个调试规则实例实例。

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

插件应声明 `miniprogram` 字段。

使用开发者工具“构建 npm”时，请先执行 `we-debug inject` 再构建 npm（构建 npm 会重建 `miniprogram_npm` 目录）。

#### weDebug.scope(packageName)

- **参数：**
  - `{string} packageName` 插件包名

- **返回值：** 以该包名为命名空间的 UI API

| 方法 | 说明 |
| - | - |
| `createPanel({ component, title, props })` | 创建面板，`component` 为 `package.json` 中声明的组件名 |
| `addPanel(panel, { group: { name } })` | 添加面板，默认分组名等于 `title` |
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

运行示例前，请在示例目录下新建 `project.private.config.json` 并填写自己的 AppID。
