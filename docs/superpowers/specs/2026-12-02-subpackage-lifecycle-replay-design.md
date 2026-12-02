# 分包模式补发页面生命周期事件设计文档

## 背景

分包模式下，启动桩通过 `require.async` 加载入口，插件 `install` 的执行时机晚于首页加载，且早晚取决于分包是否已缓存：

- 首次启动需要下载分包，插件执行时首页通常已经加载完毕；
- `restartMiniProgram` 等场景分包已缓存，入口可能先于首页加载完成。

插件如果在 `install` 中注册 `wx.onAfterPageLoad`、`wx.onAppRoute`、`wx.onAppShow` 并等待首次回调，在前一种情况下会错过首页这一次，之后只能等下一次页面跳转。

典型场景：某个展示环境徽章的插件在 `install` 中注册 `wx.onAfterPageLoad`，等回调触发后才根据当前页面计算徽章位置并调用 `addBadge`。分包模式首次启动时徽章不出现，执行 `restartMiniProgram`（分包已缓存）后才出现。

默认模式下入口在 `app.js` 顶部同步执行，插件总能收到首页事件，因此问题只存在于分包模式。

## 目标

- 插件代码不做任何修改，也不需要感知分包异步加载：在 `install` 中注册的上述生命周期监听，收到的事件与默认模式一致。
- 补发事件与启动桩缓存的网络事件保持原始先后顺序。
- 同一事件对同一监听只触发一次，不论入口早于还是晚于首页加载。
- 默认模式行为不变；不影响业务代码自己注册的监听。

## 非目标

- 不补发 `init()` 返回、入口加载完成之后才注册的监听（与网络事件补发规则一致）。
- 不覆盖上述三个 API 以外的生命周期（`onAppHide`、`onPageNotFound` 等），需要时再加入列表。
- 不处理插件在异步回调里（`await` 之后、入口加载完成之后）注册的监听。

## 方案

沿用网络事件补发的思路：启动桩从应用启动起记录生命周期事件；core 加载后，在入口执行期间临时包装注册函数，登记插件注册的监听；`takeoverBoot()` 按时间线把错过的事件补发给这些监听。

### 涉及的 API

启动桩模板中维护一个常量列表，只处理运行时存在的函数：

```js
var LIFECYCLES = ['onAppShow', 'onAppRoute', 'onAfterPageLoad'];
```

`onAppRoute`、`onAfterPageLoad` 是未公开的私有 API，`typeof wx[name] !== 'function'` 时跳过。

### 启动桩（`@we-debug/compiler-core` 的 `generateStub`）

1. **统一序号**：`boot` 新增自增计数器 `seq`，网络事件、错误、生命周期事件记录时各取一个递增的 `seq`。
2. **记录生命周期**：启动桩执行时，对列表中的每个 API 注册监听，事件写入独立数组 `boot.lifecycle`，元素为 `{ seq, name, args }`（`args` 为回调参数数组）。生命周期事件不进入 `boot.events`，不受 `bufferSize` 环形缓存丢弃影响；`boot.lifecycle` 单独设上限 50 条，超出丢弃最早的。
3. **`boot.capture()`**：由 core 调用，开始包装列表中的注册函数。包装后的函数：
   - 先调用原始函数完成注册，保证之后真实发生的事件照常送达；
   - 记录 `{ name, fn, seq: 当前 boot.seq }` 到 `boot.listeners`，`seq` 用于判断哪些历史事件发生在注册之前；
   - 若已 `takeover`，则同步截取 `boot.lifecycle` 中 `seq` 不大于注册时 `seq` 的同名事件，在 `setTimeout(0)` 后按顺序补发。
   包装方式与网络方法一致，使用 `Object.defineProperty(wx, name, { configurable: true, get })`。
4. **`takeover(emit)`**：返回值改为网络事件、错误与生命周期事件按 `seq` 合并排序后的数组，生命周期事件形如 `{ type: 'lifecycle', payload: { seq, name, args } }`。签名不变。
5. **`boot.dispatch(payload)`**：把一条生命周期事件同步调用给 `boot.listeners` 中同名、且注册时 `seq` 不小于事件 `seq` 的监听（即事件发生在注册之前）；单个监听抛错时 `console.error` 并继续。
6. **`boot.release()`**：还原注册函数为原始函数，停止记录生命周期，清空 `boot.listeners` 与 `boot.lifecycle`。入口加载成功后在 `then` 中 `setTimeout(boot.release, 0)`，失败时在 `catch` 中立即调用。重复调用无副作用。

### core（`@we-debug/core`）

1. `api/boot.ts` 模块顶层：存在启动桩且有 `capture` 方法时调用 `boot.capture()`。core 在入口中最先被加载，此时入口内的插件尚未 `install`，业务代码不会在入口同步执行期间插入运行，包装窗口只覆盖 we-debug 入口的执行过程。
2. `takeoverBoot()`：遍历 `takeover` 返回的事件，`type === 'lifecycle'` 时调用 `boot.dispatch(payload)`，其余事件照旧 `emit` 到 store。
3. `IBoot` 类型补充 `capture`、`dispatch`、`release`，均为可选。

### 时序

以上述徽章插件、首次启动、首页加载早于入口为例：

1. 启动桩执行，记录 `onAppRoute(appLaunch)`、`onAfterPageLoad`（以及期间的网络请求）。
2. 入口开始执行，加载 core，core 调用 `boot.capture()`。
3. `weDebug.use(plugin)`，插件在 `install` 同步阶段调用 `wx.onAfterPageLoad(cb)`，被登记，`seq` 大于第 1 步的事件。
4. `weDebug.init()` 末尾 `takeoverBoot()`，按 `seq` 依次补发网络事件，并把 `onAfterPageLoad` 调用给 `cb`。插件计算徽章位置并 `addBadge`。
5. 入口加载完成，下一个 tick `boot.release()` 还原注册函数。

入口早于首页加载时，第 1 步没有生命周期记录，第 4 步不补发，`cb` 由原始 API 在首页加载时正常触发。

### 与 Network 插件的关系

Network 插件在 `install` 中注册 `onAppRoute`，同样会收到补发。补发与网络事件按 `seq` 交错，效果与默认模式一致：跳转前的请求被清空、跳转后的保留。已有的特判（存在启动桩时忽略 `appLaunch`，保留启动阶段请求）不变，补发的 `appLaunch` 同样被忽略。

## 版本兼容

| 启动桩 | core | 行为 |
|-|-|-|
| 新 | 新 | 完整补发 |
| 旧 | 新 | 没有 `capture`，core 跳过，返回的事件中没有 `lifecycle`，与现状一致 |
| 新 | 旧 | 不调用 `capture`，不包装；旧 core 把 `lifecycle` 事件 `emit` 到 store，无订阅者，无影响；`release` 照常执行 |

## 错误处理

- 生命周期 API 不存在时跳过，不报错。
- 包装、补发过程中的异常 `console.error` 输出，不抛出，不影响业务启动与其他监听。
- 入口加载失败时立即 `release`，不残留包装。

## 测试

compiler-core `test/stub.test.js`：

- 生命周期事件被记录，且不受 `bufferSize` 丢弃影响；
- `takeover` 返回的事件按 `seq` 与网络事件交错排序；
- `capture` 后注册的监听仍注册到原始 API；`dispatch` 只调用注册晚于事件的同名监听；
- `takeover` 之后、`release` 之前注册的监听，异步收到更早的历史事件；
- 入口加载成功后与加载失败时都执行 `release`，注册函数被还原；
- 运行时不存在私有 API 时不报错。

core `test/boot.test.ts`：

- 存在 `capture` 时模块加载即调用；
- `takeoverBoot` 遇到 `lifecycle` 事件调用 `boot.dispatch`，其他事件照旧 `emit`，整体顺序保持；
- 旧启动桩（无 `capture` / `dispatch`）下行为与现状一致。

开发者工具实测（临时修改 `examples/ui-plugin-demo`，不提交）：开启 `subpackage`，在入口中 `use` 一个在 `install` 里通过 `wx.onAfterPageLoad` 添加徽章的插件，清除缓存后首次启动徽章正常出现；`restartMiniProgram` 后徽章仍只出现一个、位置正确；Network 面板启动阶段请求仍保留。

## 改动范围

| 包 | 改动 |
|-|-|
| `@we-debug/compiler-core` | `stub.ts` 增加 `seq`、生命周期记录、`capture` / `dispatch` / `release`，`takeover` 合并排序 |
| `@we-debug/core` | `api/boot.ts` 模块加载时 `capture`，`takeoverBoot` 分发 `lifecycle` 事件，补充类型 |
| 文档 | `docs/api.md`、README 分包模式说明、`we-debug-integrate` 与 `we-debug-plugin` skill 补充生命周期补发规则 |
