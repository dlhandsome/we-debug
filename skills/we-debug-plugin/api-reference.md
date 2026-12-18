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
| type | `default` 胶囊；`launcher` 悬浮球（`key` / `value` / `color` 不生效），内置 launcher 插件已占用，一般不需要再建 | `default` |
| handler.bindTap | 点击 | - |

`addBadge(badge | badge[])`、`removeBadge(...)`、`getBadge(id?)`、`badge.emit(patch)`

## 悬浮球红点

| API | 说明 |
| - | - |
| `showLauncherDot(key, { group })` | 点亮红点，`key` 用插件名；传 `group` 时分类 tab 同步亮红点、打开面板自动切到最近点亮的分组、切到该分组后熄灭；不传 `group` 则打开面板即熄灭 |
| `hideLauncherDot(key)` | 打开面板前主动熄灭该来源 |
| `hasLauncherDot()` | 当前是否展示红点；变化时触发 `LAUNCHER_DOT_UPDATE` 事件 |
| `getLauncherDotGroups()` | 有红点的分组，最近点亮的在前；面板内部使用 |
| `readLauncherDotGroup(group)` | 标记分组已查看并熄灭红点；面板切换分组时自动调用 |

`group` 必须与 `addFormRule` / `addPanelView` 使用的分组名一致，否则打开面板不会跳转，红点也只能靠 `hideLauncherDot` 熄灭。

## JsonView / TableView

| API | 说明 |
| - | - |
| `createJsonView({ data, editable, expandLevel, handler: { bindChange({ changes }) } })` | `expandLevel`：`-1` 默认不折叠；`1` 显示第一层字段并折叠嵌套容器 |
| `createJsonView({ expandLevel, handler: { getData() } })`（0.55.2+） | 对应 JSON 视图可见时异步调度读取；`getData` 本身同步返回对象或数组（无数据可返回 `{}`），取代 `data` |
| `addJsonView(view, { group: { name } })` / `updateJsonView` / `removeJsonView` / `getJsonView` | 分组必须是对象 |
| `createTableView({ data: [{ k: v }], handler: { bindClear, bindRefresh } })` | data 为数组，每项取第一个键值对 |
| `addTableView(view, { group: { name } })` / `updateTableView` / `removeTableView` / `getTableView` | 同上 |

更新惯用法：`weDebug.updateXxxView({ ...weDebug.createXxxView(newOpt), id: old.id }, sameGroupOption)`。

只在分组实际展示时读取大对象。在 `install` 中注册视图，例如：

```javascript
const view = weDebug.createJsonView({
  expandLevel: 1,
  handler: {
    getData() {
      return state.latestResponse || {};
    }
  }
});
weDebug.addJsonView(view, { group: { name: '接口快照' } });
```

`state.latestResponse` 是插件已有的最新快照。回调不要返回 Promise，也无需深复制；重新打开视图会重新取数，不会持续轮询。`0.55.2` 的公开 TypeScript 类型尚未声明 `handler.getData`，上面展示的是 JavaScript 用法。若使用 `0.55.2` 之前的版本，继续用 `data` 与 `updateJsonView`。

JSON 树首批最多渲染 200 个可见行；超出时，末行下的 `show more` 每次追加最多 200 行，不会替换前面的内容。折叠节点的子项不会参与当前遍历，数组项显示数字下标。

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
| `network:request-start` / `network:request-finished` | 网络请求开始 / 结束。0.54.0 起 payload 可带 `source: { key, label }`；无 `source` 或 `key` 为空时记录结构与原来一致 |
| `boot:error` | 分包启动阶段的错误，参数为错误字符串；缓存有记录被丢弃时会额外触发一次并说明数量 |
| `wxapi:call-start` / `wxapi:call-finished` | wx API 调用开始 / 结束（api 插件开启时） |
| `rule:update`、`badge:update`、`group:update`、`jsonview:update`、`tableview:update` | 视图集合变化（内部使用，一般无需监听） |

分包启动桩缓存的网络事件与 `boot:error` 在 `weDebug.init()` 末尾按顺序补发。插件应通过 `use()` 在 `init()` 前注册监听；`init()` 后注册会错过这些事件。API 面板不补记启动阶段调用。

### 上报自定义请求（0.54.0+）

不经过 `wx.request` 的请求调用全局函数 `wx.__weDebugReportNetwork__(type, payload)`，不要 `require` core。每次调用时再读取该函数，不是函数就跳过。

| 项 | 说明 |
| - | - |
| type | 只接受 `network:request-start`、`network:request-finished`，其他值忽略 |
| payload | 必须是对象，否则忽略 |
| id | 带自身前缀的字符串，避免和内置数字 id 冲突 |
| method | 固定 `'request'` |
| option | 对齐 `wx.request` 入参：`url`、`method`、`header`、`data` |
| response / error | 成功填 `wx.request` success 结构；失败填 `{ errMsg }` |
| source | `{ key, label }`。面板用 `key` 筛选、用 `label` 展示；只有 start 会生成记录，来源取自 start |
| 送达 | 非分包：Network 插件安装前不记录。分包：加载前进入启动桩缓存，与 `wx.request` 共用 `bufferSize`；注入工具也需 ≥ 0.54.0 |

示例与接入步骤见 `we-debug-integrate` 的「上报自定义请求」。`source.key` 为空的记录不进入来源筛选项。

`install` 中同步注册的 `wx.onAppShow`、`wx.onAppRoute`、`wx.onAfterPageLoad` 监听，会在 `init()` 末尾补收入口加载前已发生的同名事件，顺序与网络事件交错，同一事件只触发一次。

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
