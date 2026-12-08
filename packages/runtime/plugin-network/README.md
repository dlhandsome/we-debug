# we-debug network plugin

we-debug 网络抓包插件，在调试面板中提供 Chrome DevTools 风格的 `Network` 面板

## 功能

- 自动记录 `wx.request` / `wx.downloadFile` / `wx.uploadFile` 请求
- 请求列表：Name、Status、Method、Size、Time，失败或 4xx/5xx 请求标红，底部汇总请求数、传输大小与耗时
- 工具栏：开始/暂停录制、清空、URL 关键字过滤、Preserve log（切换页面时保留日志）
- 类型筛选：All / Fetch/XHR / Download / Upload
- 请求详情：Headers、Payload、Preview（JSON 树）、Response、Timing（有 `profile` 时展示各阶段耗时）
- 支持复制 URL、复制为 cURL、复制请求体与响应体
- 「系统」分组下的「调试抓包」按钮可一键复制当前所有请求记录

## 安装

这是一个 we-debug 内置插件，开发者无需额外安装

## 使用

```javascript
import weDebug from '@we-debug/core/libs/index'

weDebug.init({
  plugin: {
    network: {
      // 配置项
    }
  }
})
```

## 配置

参数 | 说明 |  类型 | 默认值 | 版本
-|-|-|-|-|
maxRecords | 最多保留的请求记录条数，超出后丢弃最早的记录 | `Number` | `300` | - |

## 示例

```javascript
weDebug.init({
  plugin: {
    network: {
      maxRecords: 500
    }
  }
})
```

## 上报自定义请求

不经过 `wx.request` 的请求（例如宿主提供的私有通道）可以通过全局函数 `wx.__weDebugReportNetwork__(type, payload)` 上报到 Network 面板：

- 分包模式下由主包启动桩定义：运行时加载前的上报会先写入缓存，加载后按时间线补发。缓存上限为 `bufferSize`，超出后丢弃最早的记录
- 非分包模式下由 `@we-debug/core` 定义并直接转发。Network 插件安装之前的上报不会被记录
- 只接受 `network:request-start` 与 `network:request-finished`，其他类型会被忽略
- `payload` 必须是对象，`null` 或其他非对象会被忽略
- 每次上报时再读取该函数，不存在时跳过。因此无论加载顺序如何，调用本身都不会因为函数尚未挂上而抛错
- 只有收到 `network:request-start` 才会生成记录，仅有 `network:request-finished` 不会创建记录；记录上的 `source` 取自 start 事件

payload 字段：

参数 | 说明 | 类型
-|-|-
id | 请求唯一标识，使用带自身前缀的字符串，避免与内置请求的数字 id 冲突 | `String`
method | 固定为 `'request'` | `String`
option | 与 `wx.request` 入参结构一致：`url`、`method`、`header`、`data` | `Object`
startTime / endTime | 开始、结束时间戳 | `Number`
response | 成功时填写，与 `wx.request` success 回调结构一致：`statusCode`、`header`、`data`、`errMsg` | `Object`
error | 失败时填写：`{ errMsg }` | `Object`
source | 请求来源，面板据此生成类型筛选项并在详情中展示 `label` | `{ key, label }`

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

report('network:request-finished', {
  id: 'myChannel-1',
  method: 'request',
  option: { url: 'https://example.com/api', method: 'POST', header: {}, data: { a: 1 } },
  response: { statusCode: 200, header: {}, data: { ret: 0 }, errMsg: 'ok' },
  endTime: Date.now(),
  source
});
```
