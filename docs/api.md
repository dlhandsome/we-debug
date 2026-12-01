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
| launcher | 启动器 | boolean \| object | true | object 类型参考 [配置](https://github.com/dlhandsome/we-debug/tree/master/packages/plugin-launcher) |
| plugin.error | 是否使用异常调试插件 | boolean \| object | true | object 类型参考 [配置](https://github.com/dlhandsome/we-debug/tree/master/packages/plugin-error) |
| plugin.route | 是否使用路由调试插件 | boolean \| object | true | object 类型参考 [配置](https://github.com/dlhandsome/we-debug/tree/master/packages/plugin-router) |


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
