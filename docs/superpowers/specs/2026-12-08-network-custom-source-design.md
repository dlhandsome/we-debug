# Network 面板自定义请求源设计

## 背景

Network 面板目前只记录 `wx.request` / `wx.downloadFile` / `wx.uploadFile`。部分小程序的请求走宿主提供的私有通道（不经过 `wx.request`），这些请求在面板里不可见。

`plugin-network` 只消费 `network:request-start` / `network:request-finished` 两个事件，与请求来源无关。缺的是两件事：

1. 外部代码没有稳定的入口上报这两个事件。分包模式下运行时异步加载，主包代码无法 `import` 运行时；启动桩的缓存函数 `record` 也没有暴露，运行时加载前的请求只能丢弃。
2. 面板的类型筛选写死为 Fetch/XHR / Download / Upload，详情页 General 的 API 一栏固定显示 `wx.{api}`，无法区分自定义来源。

## 目标

- 提供与具体通道无关的上报入口，主包代码在分包模式与非分包模式下用法一致，且分包模式下在缓存容量内保留运行时接管前的上报。
- 面板能按来源筛选、展示自定义请求。
- 不带来源的请求行为与现在完全一致。

## 非目标

- 不内置任何私有通道的拦截逻辑，也不在代码、文档、测试中出现具体私有通道的名称。
- 不提供请求/回包的转换钩子：上报方负责转成标准格式。

## 设计

### 1. 事件契约增加 `source`

`network:request-start` / `network:request-finished` 的 payload 增加可选字段：

```ts
source?: { key: string; label: string };
```

- `key` 用于筛选，`label` 用于展示。
- 自定义请求的 `method` 填 `'request'`，`option` 使用 `wx.request` 的结构（`url`、`method`、`header`、`data`），`response` 使用 `wx.request` success 回调的结构（`statusCode`、`header`、`data`、`errMsg`），失败时填 `error: { errMsg }`。这样复用现有的 Method 展示、Payload/Preview、复制为 cURL。
- `id` 由上报方生成，必须是字符串且带自身前缀（如 `'mychannel-1'`），避免与 core / 启动桩的自增数字 id 冲突。

### 2. 全局上报入口 `wx.__weDebugReportNetwork__(type, payload)`

- `type` 只接受 `network:request-start` 与 `network:request-finished`，其他值直接忽略；`payload` 不是非空对象时同样忽略。
- 该函数以不可枚举属性挂在 `wx` 上，避免被 API 面板当成业务 API 抓取。
- 启动桩回放缓存事件时，单条事件处理失败只打印错误，不影响后续事件。
- **分包模式**：启动桩定义该函数，内部调用 `record`。运行时接管前写入缓存（与启动桩自身的请求事件共用 `bufferSize` 上限和溢出计数），接管后 `record` 已转发到 `boot.emit`，无需额外处理。
- **非分包模式**：core 在初始化时若发现该函数不存在，则定义为直接 `store.event.emit`。
- **新 core + 旧启动桩**：旧启动桩没有该函数，core 按非分包模式补上定义；运行时加载前的自定义请求丢失，属于可接受的降级。
- 上报方在**每次调用时**读取 `wx.__weDebugReportNetwork__`，不存在时跳过，因此调用不会因执行先后报错。送达有边界：非分包模式下 Network 插件安装前的上报不会被记录；分包模式下加载前的缓存受 `bufferSize` 限制；只有收到开始事件的请求才会被记录，来源取自开始事件。

### 3. 请求记录

`createRecord` 只在事件带有 `source` 时把它写入记录；不带 `source` 的记录结构与现状一致，没有 `source` 字段。`finishRecord` 不变。

### 4. 面板

- **类型筛选**：在 All / Fetch/XHR / Download / Upload 之后，按记录里出现过的 `source.key` 动态追加筛选项，文案为 `source.label`，筛选 key 为 `source:{key}`，避免与内置类型冲突。
- 内置类型的筛选只匹配不带 `source` 的记录：例如 Fetch/XHR 不包含自定义来源的请求。
- `source.key` 为空时按不带来源处理。
- **详情页 General**：API 一栏在来源有效（`source.key` 非空）时显示 `source.label`，否则保持 `wx.{api}`。
- 清空记录后，动态筛选项随记录一起消失；当前选中的动态筛选项消失时，回退到 All。

### 5. 文档

`plugin-network/README.md` 增加「上报自定义请求」一节，说明 payload 格式、id 约定、上报入口，示例使用虚构通道名 `myChannel`。

## 测试

- **启动桩**（`compiler/core/test/stub.test.js`）：
  - 接管前调用上报入口会写入缓存，接管后按时间线回放，与 `wx.request` 事件交错时顺序正确。
  - 接管后调用直接转发。
  - 非法 `type` 被忽略。
  - 自定义事件计入 `bufferSize` 与 `dropped`。
- **core**（`runtime/core/test`）：非分包模式下 core 定义上报入口；存在启动桩定义时不覆盖。
- **plugin-network**：带 `source` 的事件生成的记录包含 `source`；不带 `source` 的记录与现状一致。
- **network-view utils**：动态筛选项生成、`source:{key}` 筛选、内置类型排除自定义来源。
