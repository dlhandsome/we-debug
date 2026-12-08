# Network 面板自定义请求源 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 让不经过 `wx.request` 的请求可以通过通用入口上报到 Network 面板，并按来源筛选展示。

**Architecture:** 启动桩与 core 各定义一次全局上报函数 `wx.__weDebugReportNetwork__`（启动桩优先，接管前缓存、接管后转发；core 只在函数不存在时补上直接转发版本）。网络事件与请求记录增加可选的 `source` 字段，面板按 `source` 动态生成类型筛选项。

**Tech Stack:** TypeScript（compiler-core、runtime/core）、ES5 启动桩模板、原生小程序组件（runtime/miniprogram）、jest（runtime 包）、node + assert（compiler-core）。

**Spec:** `docs/superpowers/specs/2026-12-08-network-custom-source-design.md`

## Global Constraints

- 代码、注释、文档、测试中不得出现任何具体私有通道的名称；示例统一使用虚构通道 `myChannel`。
- 上报函数名固定为 `wx.__weDebugReportNetwork__(type, payload)`，`type` 只接受 `'network:request-start'` 与 `'network:request-finished'`。
- `source` 结构固定为 `{ key: string; label: string }`；面板筛选 key 为 `'source:' + key`。
- 不带 `source` 的请求行为必须与现状完全一致。
- 启动桩模板只能使用 ES5 语法，不依赖任何 npm 包。
- commit message 遵循仓库的 `validate-commit-msg`（`type(scope): subject`）。

---

### Task 1: 启动桩定义全局上报入口

**Files:**
- Modify: `packages/compiler/core/src/stub.ts`（在 `function record(type, payload) { ... }` 之后）
- Test: `packages/compiler/core/test/stub.test.js`

**Interfaces:**
- Produces: 分包模式下 `wx.__weDebugReportNetwork__(type: string, payload: object): void`。接管前写入 `boot.events`（计入 `bufferSize` 与 `boot.dropped`），接管后经 `boot.emit` 转发。

- [ ] **Step 1: 写失败的测试**

在 `stub.test.js` 的 `tests` 对象末尾（`'dispatch 补发完整的生命周期多参数'` 之后）追加：

```js
  '上报入口在接管前写入缓存，接管后直接转发'() {
    const wx = createWx();
    run(generateStub({ entry: './e.js', bufferSize: 10 }), wx);
    const report = wx.__weDebugReportNetwork__;
    assert.strictEqual(typeof report, 'function');
    wx.request({ url: 'https://example.com' });
    report('network:request-start', { id: 'myChannel-1', source: { key: 'myChannel', label: 'My Channel' } });
    const forwarded = [];
    const events = wx.__weDebugBoot__.takeover((type, payload) => forwarded.push([type, payload.id]));
    assert.deepStrictEqual(
      Array.from(events, e => [e.type, e.payload.id]),
      [
        ['network:request-start', 1],
        ['network:request-start', 'myChannel-1']
      ]
    );
    report('network:request-finished', { id: 'myChannel-1' });
    assert.deepStrictEqual(forwarded, [['network:request-finished', 'myChannel-1']]);
  },

  上报入口忽略非网络事件() {
    const wx = createWx();
    run(generateStub({ entry: './e.js', bufferSize: 10 }), wx);
    wx.__weDebugReportNetwork__('error', 'boom');
    wx.__weDebugReportNetwork__('lifecycle', {});
    assert.deepStrictEqual(Array.from(wx.__weDebugBoot__.events), []);
  },

  上报事件计入缓存上限() {
    const wx = createWx();
    run(generateStub({ entry: './e.js', bufferSize: 1 }), wx);
    const boot = wx.__weDebugBoot__;
    wx.request({ url: 'https://example.com' });
    wx.__weDebugReportNetwork__('network:request-start', { id: 'myChannel-1' });
    assert.strictEqual(boot.events.length, 1);
    assert.strictEqual(boot.events[0].payload.id, 'myChannel-1');
    assert.strictEqual(boot.dropped, 1);
  }
```

- [ ] **Step 2: 构建并运行测试，确认失败**

Run: `npm run build:compiler-core && cd packages/compiler/core && node test/stub.test.js`
Expected: 三个新用例输出 `✗`，第一个报 `typeof report` 为 `'undefined'`，进程退出码为 1。

- [ ] **Step 3: 实现**

在 `stub.ts` 模板中 `function record(type, payload) { ... }` 结束的下一行插入：

```js
  wx.__weDebugReportNetwork__ = function (type, payload) {
    if (type !== 'network:request-start' && type !== 'network:request-finished') return;
    record(type, payload);
  };
```

- [ ] **Step 4: 构建并运行测试，确认通过**

Run: `npm run build:compiler-core && cd packages/compiler/core && npm test`
Expected: 所有用例输出 `✓`，退出码为 0。

- [ ] **Step 5: 提交**

```bash
git add packages/compiler/core/src/stub.ts packages/compiler/core/test/stub.test.js
git commit -m "feat(compiler-core): 启动桩提供自定义网络请求上报入口"
```

---

### Task 2: core 兜底上报入口，请求记录保留 source

**Files:**
- Modify: `packages/runtime/core/src/api/network.ts`（文件末尾追加）
- Modify: `packages/runtime/plugin-network/src/record.js:90-109`（`createRecord`）
- Modify: `packages/runtime/plugin-network/README.md`（「示例」之后追加一节）
- Test: `packages/runtime/core/test/network-plugin.test.ts`（追加用例）
- Test: `packages/runtime/core/test/network-report.test.ts`（新建）

**Interfaces:**
- Consumes: Task 1 定义的启动桩上报入口（分包模式下已存在时不覆盖）。
- Produces:
  - 非分包模式下 `wx.__weDebugReportNetwork__(type: string, payload: object): void`，直接 `store.event.emit`。
  - 请求记录新增字段 `source?: { key: string; label: string }`，Task 3 的面板读取它。

- [ ] **Step 1: 写失败的测试**

在 `network-plugin.test.ts` 末尾追加：

```ts
test('core 定义上报入口，自定义来源的请求生成带 source 的记录并忽略非网络事件', () => {
  const report = (global as any).wx.__weDebugReportNetwork__;
  expect(typeof report).toBe('function');
  const view = Debug.getNetworkView()[0];
  view.handler.bindClear();
  const onError = jest.fn();
  Debug.event.on('error', onError);

  const source = { key: 'myChannel', label: 'My Channel' };
  report('network:request-start', {
    id: 'myChannel-1',
    method: 'request',
    option: { url: 'https://example.com/a', method: 'POST', header: {}, data: { a: 1 } },
    startTime: 1,
    source
  });
  report('error', 'ignored');
  report('network:request-finished', {
    id: 'myChannel-1',
    method: 'request',
    response: { statusCode: 200, header: {}, data: { ret: 0 } },
    endTime: 3,
    source
  });

  const records = view.handler.getRecords();
  expect(records).toHaveLength(1);
  expect(records[0]).toMatchObject({ id: 'myChannel-1', status: 'success', statusCode: 200, source });
  expect(onError).not.toHaveBeenCalled();
});

test('不带 source 的请求记录 source 为 undefined', () => {
  const view = Debug.getNetworkView()[0];
  view.handler.bindClear();
  emitRequest(3);
  expect(view.handler.getRecords()[0].source).toBeUndefined();
});
```

新建 `network-report.test.ts`：

```ts
const stubReport = jest.fn();

(global as any).wx = {
  __weDebugReportNetwork__: stubReport
};

// eslint-disable-next-line @typescript-eslint/no-var-requires
require('../src/api/network');

test('启动桩已定义上报入口时 core 不覆盖', () => {
  expect((global as any).wx.__weDebugReportNetwork__).toBe(stubReport);
});
```

- [ ] **Step 2: 运行测试，确认失败**

Run: `cd packages/runtime/core && npx jest test/network-plugin.test.ts test/network-report.test.ts`
Expected: `network-plugin.test.ts` 的新用例失败，报 `typeof report` 为 `"undefined"`；`network-report.test.ts` 通过（此时 core 还不会定义该函数）。

- [ ] **Step 3: 实现 core 兜底入口**

在 `network.ts` 末尾追加：

```ts
const NETWORK_EVENTS = ['network:request-start', 'network:request-finished'];

if (typeof wx !== 'undefined' && !isFunc((wx as any).__weDebugReportNetwork__)) {
  (wx as any).__weDebugReportNetwork__ = (type: string, payload: IAnyObject) => {
    if (NETWORK_EVENTS.indexOf(type) === -1) return;
    store.event.emit(type, payload);
  };
}
```

- [ ] **Step 4: 记录保留 source**

把 `record.js` 的 `createRecord` 改为：

```js
export function createRecord({ id, method: api, option = {}, startTime, source }) {
  return {
    id,
    api,
    source,
    url: resolveUrl(api, option),
    method: api === 'request' ? (option.method || 'GET').toUpperCase() : api === 'uploadFile' ? 'POST' : 'GET',
    status: 'pending',
    statusCode: 0,
    errMsg: '',
    requestHeaders: Object.assign({}, option.header),
    requestData: getRequestData(api, option),
    responseHeaders: {},
    responseData: undefined,
    size: 0,
    profile: null,
    startTime: startTime || Date.now(),
    endTime: 0,
    duration: 0
  };
}
```

- [ ] **Step 5: 构建 plugin-network 并运行测试，确认通过**

core 的测试通过 `@we-debug/plugin-network` 的 `dist` 引用插件，必须先构建。

Run: `TARGET=plugin-network npx gulp && cd packages/runtime/core && npx jest`
Expected: 全部通过，覆盖率阈值不报错。

- [ ] **Step 6: 补充 README**

在 `packages/runtime/plugin-network/README.md` 末尾追加：

````markdown
## 上报自定义请求

不经过 `wx.request` 的请求（例如宿主提供的私有通道）可以通过全局函数 `wx.__weDebugReportNetwork__(type, payload)` 上报到 Network 面板：

- 分包模式下由主包启动桩定义：运行时加载前上报的请求会先缓存，加载后按时间线补发
- 非分包模式下由 `@we-debug/core` 定义，直接转发
- 只接受 `network:request-start` 与 `network:request-finished`，其他类型会被忽略
- 每次上报时再读取该函数，不存在时跳过，上报代码因此不依赖 we-debug 的加载顺序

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
````

- [ ] **Step 7: 提交**

```bash
git add packages/runtime/core/src/api/network.ts packages/runtime/core/test/network-plugin.test.ts packages/runtime/core/test/network-report.test.ts packages/runtime/plugin-network/src/record.js packages/runtime/plugin-network/README.md
git commit -m "feat(network): 支持上报自定义来源的网络请求"
```

---

### Task 3: 面板按来源筛选与展示

**Files:**
- Modify: `packages/runtime/miniprogram/src/network-view/utils.js`（`TYPE_FILTERS` 之后新增常量与函数，替换 `matchFilter`）
- Modify: `packages/runtime/miniprogram/src/network-view/index.js`（import、`render`、`toDetail`）
- Test: `packages/runtime/miniprogram/test/network-view-utils.test.js`（新建）

**Interfaces:**
- Consumes: Task 2 的记录字段 `source?: { key, label }`。
- Produces（`utils.js` 导出）：
  - `getTypeFilters(records: object[]): { key: string; label: string }[]`
  - `matchFilter(record: object, type: string, keyword: string): boolean`
  - `getApiLabel(record: object): string`

- [ ] **Step 1: 写失败的测试**

新建 `network-view-utils.test.js`：

```js
/* eslint-env jest */
const { TYPE_FILTERS, getTypeFilters, matchFilter, getApiLabel } = require('../src/network-view/utils');

const myChannel = { key: 'myChannel', label: 'My Channel' };
const record = (extra = {}) => ({ api: 'request', url: 'https://example.com/a', ...extra });

test('没有自定义来源时只有内置筛选项', () => {
  expect(getTypeFilters([record(), record({ api: 'downloadFile' })])).toEqual(TYPE_FILTERS);
});

test('按出现顺序追加自定义来源筛选项并去重，缺少 label 时使用 key', () => {
  const records = [record({ source: myChannel }), record(), record({ source: { key: 'other' } }), record({ source: myChannel })];
  expect(getTypeFilters(records).slice(TYPE_FILTERS.length)).toEqual([
    { key: 'source:myChannel', label: 'My Channel' },
    { key: 'source:other', label: 'other' }
  ]);
});

test('自定义来源筛选只匹配对应来源，内置类型排除自定义来源', () => {
  const custom = record({ source: myChannel });
  expect(matchFilter(custom, 'all', '')).toBe(true);
  expect(matchFilter(custom, 'source:myChannel', '')).toBe(true);
  expect(matchFilter(custom, 'request', '')).toBe(false);
  expect(matchFilter(record(), 'request', '')).toBe(true);
  expect(matchFilter(record(), 'source:myChannel', '')).toBe(false);
});

test('关键字过滤对自定义来源同样生效', () => {
  const custom = record({ source: myChannel, url: 'https://example.com/order/query' });
  expect(matchFilter(custom, 'source:myChannel', 'ORDER')).toBe(true);
  expect(matchFilter(custom, 'source:myChannel', 'user')).toBe(false);
});

test('API 一栏优先展示来源名称', () => {
  expect(getApiLabel(record({ source: myChannel }))).toBe('My Channel');
  expect(getApiLabel(record({ api: 'downloadFile' }))).toBe('wx.downloadFile');
});
```

- [ ] **Step 2: 运行测试，确认失败**

Run: `cd packages/runtime/miniprogram && npx jest test/network-view-utils.test.js`
Expected: FAIL，`getTypeFilters is not a function`。

- [ ] **Step 3: 实现 utils**

在 `utils.js` 的 `TYPE_FILTERS` 之后新增：

```js
const SOURCE_PREFIX = 'source:';

const getRecordType = record => (record.source && record.source.key ? SOURCE_PREFIX + record.source.key : record.api);

export function getTypeFilters(records) {
  const seen = {};
  const custom = [];
  records.forEach(record => {
    const source = record.source;
    if (!source || !source.key || seen[source.key]) return;
    seen[source.key] = true;
    custom.push({ key: SOURCE_PREFIX + source.key, label: source.label || source.key });
  });
  return TYPE_FILTERS.concat(custom);
}

export function getApiLabel(record) {
  return record.source && record.source.label ? record.source.label : 'wx.' + record.api;
}
```

把原 `matchFilter` 替换为：

```js
export function matchFilter(record, type, keyword) {
  if (type !== 'all' && getRecordType(record) !== type) return false;
  if (!keyword) return true;
  return record.url.toLowerCase().indexOf(keyword.toLowerCase()) > -1;
}
```

- [ ] **Step 4: 运行测试，确认通过**

Run: `cd packages/runtime/miniprogram && npx jest`
Expected: 全部通过（含原有 `index.test.js`、`host-behavior.test.js`）。

- [ ] **Step 5: 组件接入**

`index.js` 的 import 列表在 `TYPE_FILTERS,` 之后加入 `getTypeFilters,`，在 `matchFilter,` 之后加入 `getApiLabel,`。

`render()` 中把：

```js
      const { activeType, keyword, selectedId } = this.data;
      const filtered = records.filter(r => matchFilter(r, activeType, keyword));
```

替换为：

```js
      const { keyword, selectedId } = this.data;
      const typeFilters = getTypeFilters(records);
      // 清空记录后动态筛选项会消失，选中项不存在时回退到 All
      const activeType = typeFilters.some(f => f.key === this.data.activeType) ? this.data.activeType : 'all';
      const filtered = records.filter(r => matchFilter(r, activeType, keyword));
```

并在 `nextData` 对象里 `recording` 之前加入两项：

```js
        typeFilters,
        activeType,
```

`toDetail()` 中把 `{ key: 'API', value: 'wx.' + record.api }` 替换为 `{ key: 'API', value: getApiLabel(record) }`。

- [ ] **Step 6: 构建并全量测试**

Run: `npm run build && npm run test`
Expected: lint 与单测全部通过。

- [ ] **Step 7: 在开发者工具中手动验证**

在 `examples/` 下任一示例的 `app.js` 末尾临时加入：

```js
setTimeout(() => {
  const source = { key: 'myChannel', label: 'My Channel' };
  const option = { url: 'https://example.com/api', method: 'POST', header: {}, data: { a: 1 } };
  wx.__weDebugReportNetwork__('network:request-start', { id: 'myChannel-1', method: 'request', option, startTime: Date.now(), source });
  wx.__weDebugReportNetwork__('network:request-finished', { id: 'myChannel-1', method: 'request', option, response: { statusCode: 200, header: {}, data: { ret: 0 } }, endTime: Date.now(), source });
}, 3000);
```

Expected: Network 面板出现「My Channel」筛选项，选中后只显示该请求，详情 General 的 API 显示「My Channel」；点击清空后筛选项消失并回到 All。验证后删除这段临时代码，不提交。

- [ ] **Step 8: 提交**

```bash
git add packages/runtime/miniprogram/src/network-view/utils.js packages/runtime/miniprogram/src/network-view/index.js packages/runtime/miniprogram/test/network-view-utils.test.js
git commit -m "feat(miniprogram): Network 面板按请求来源筛选与展示"
```
