# we-debug 运行时 API 参考（插件开发）

以下均为 `install(weDebug)` 中 `weDebug` 上的方法。

## 安装与初始化

| API | 说明 |
| - | - |
| `use(plugin, ...args)` | 安装插件；对象需有 `install`，函数直接作为 install；同一插件只装一次；须在 `init` 前 |
| `init(options)` | 安装内置插件，见 we-debug-integrate 技能的 config.md |
| `version` | 当前版本 |

## FormRule

`createFormRule(opt)` → `FormRule`

| 参数 | 说明 | 类型 | 默认值 |
| - | - | - | - |
| title | 标题 | `string \| () => string` | `''` |
| desc | 描述 | `string \| () => string` | `''` |
| meta | 标题旁小标签 | `string \| number \| () => any` | `''` |
| type | 控件类型 | `'button' \| 'switch' \| 'arrow'` | `'button'` |
| state.name | button / arrow 文案 | `string \| () => string` | button 显示“获取” |
| state.checked | switch 状态 | `boolean \| () => boolean` | `false` |
| state.disabled | 禁用（handler 不再触发） | `boolean \| () => boolean` | `false` |
| handler.bindTap | button 点击 / arrow 整行点击，参数 `{ checked, disabled }` | `function` | - |
| handler.bindChange | switch 切换，参数 `{ checked, disabled }` | `function` | - |

`addFormRule(rule | rule[], { group })`、`removeFormRule(rule)`、`getFormRule()`

`rule.emit(patch)`：直接 setData 到组件，可更新 `title`、`desc`、`meta`、`type`、`state`（整体替换）。

## Badge

`createBadge(opt)` → `Badge`

| 参数 | 说明 | 默认值 |
| - | - | - |
| key / value | 左右两段文字 | `''` |
| color | `brightgreen`、`orange`、`yellow`、`blueviolet`、`pink`、`red`、`blue`、`grey`、`lightgrey` | `brightgreen` |
| show | 是否显示，可为函数 | `false` |
| draggable | 可拖拽 | `true` |
| position | `{ left, top, right, bottom }` | `{}` |
| styles | 额外内联样式 | `''` |
| textOnly | 只显示文字 | `false` |
| handler.bindTap | 点击 | - |

`addBadge(badge | badge[])`、`removeBadge(...)`、`getBadge(id?)`、`badge.emit(patch)`

## JsonView / TableView

| API | 说明 |
| - | - |
| `createJsonView({ data, editable, expandLevel, handler: { bindChange({ changes }) } })` | `expandLevel`：-1 全展开（默认），0 全折叠，n 展开 n 层 |
| `addJsonView(view, { group: { name } })` / `updateJsonView` / `removeJsonView` / `getJsonView` | 分组必须是对象 |
| `createTableView({ data: [{ k: v }], handler: { bindClear, bindRefresh } })` | data 为数组，每项取第一个键值对 |
| `addTableView(view, { group: { name } })` / `updateTableView` / `removeTableView` / `getTableView` | 同上 |

更新惯用法：`weDebug.updateXxxView({ ...weDebug.createXxxView(newOpt), id: old.id }, sameGroupOption)`。

## 分组

| API | 说明 |
| - | - |
| `DEFAULT_GROUP` | `{ ALL: '全部', SYSTEM: '系统', OTHER: '未分类' }` |
| `getGroupsAllKeys(sortFn?)` | 所有分组名 |
| `addRuleByGroup(name, rule)` / `getRuleByGroup(name)` / `removeGroupRule(name, rule)` | 直接操作分组 |

FormRule 的 `group` 取值：`'名称'` → [全部, 名称]；`['a', 'b']` → [a, b, 全部]（含“未分类”时同时进入“全部”）；`{ name, private: true }` → 仅 [name]；不传 → [全部, 未分类]。

## 缓存

`createCache(key)` → `{ get(), set(value, expiredTimestamp?) }`，读写 `wx` Storage（自动 silent）。

## 事件

`event.on(name, fn)`、`event.off(name, fn)`、`event.emit(name, ...args)`

| 事件 | 时机 / 用途 |
| - | - |
| `debug:mask:show-modal` | 打开调试面板（可 emit 主动打开，可 on 在打开时刷新数据） |
| `debug:mask:hide-modal` | 关闭调试面板 |
| `network:request-start` / `network:request-finished` | 网络请求开始 / 结束 |
| `wxapi:call-start` / `wxapi:call-finished` | wx API 调用开始 / 结束（api 插件开启时） |
| `rule:update`、`badge:update`、`group:update`、`jsonview:update`、`tableview:update` | 视图集合变化（内部使用，一般无需监听） |

## 其他

| API | 说明 |
| - | - |
| `silent(fn)` | 同步执行 fn，期间的 wx 调用不进 API 面板 |
| `isSilent()` | 当前是否处于 silent |
| `util` | `isStr`、`isFunc`、`isArr`、`isObj`、`isObject`、`isUndefined`、`isNull`、`isEmptyArr`、`noop` |
| `getEnv()` / `ENV_TYPE` | 运行环境：`WEAPP`、`QQ`、`WEB` |
| `setBridgeInfo(key, value)` | 之后的 `wx.navigateToMiniProgram` 会在 `extraData.__WEDEBUG_BRIDGE__` 中携带 |
| `getBridgeInfo(key, cb)` | 在 `onAppShow` 中读取来源小程序带来的同名信息 |
| `store` | 内部存储（rules、badges、group 等），尽量不要直接改 |
