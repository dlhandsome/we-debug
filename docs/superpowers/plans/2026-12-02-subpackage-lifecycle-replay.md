# 分包模式补发页面生命周期事件 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 分包模式下，插件在 `install` 中注册的 `onAppShow` / `onAppRoute` / `onAfterPageLoad` 监听能收到入口加载前已发生的事件，插件代码无需修改。

**Architecture:** 主包启动桩从应用启动起记录生命周期事件，并与网络事件共用自增序号 `seq`；core 模块加载时调用 `boot.capture()` 临时包装注册函数、登记监听；`takeoverBoot()` 按 `seq` 顺序补发网络事件并调用 `boot.dispatch()` 补发生命周期事件；入口加载完成后启动桩 `release()` 还原注册函数。

**Tech Stack:** TypeScript（compiler-core 生成 ES5 模板字符串、runtime core），Node `vm` 断言测试（compiler-core），Jest（runtime core），gulp 构建。

**Spec:** `docs/superpowers/specs/2026-12-02-subpackage-lifecycle-replay-design.md`

## Global Constraints

- 启动桩模板只能使用 ES5 语法，不依赖任何 npm 包。
- 生命周期 API 列表固定为 `['onAppShow', 'onAppRoute', 'onAfterPageLoad']`，运行时不存在的跳过。
- 生命周期记录上限 50 条，不受 `bufferSize` 影响。
- 只补发发生在注册之前（事件 `seq` ≤ 监听 `seq`）的事件；同一事件对同一监听只触发一次。
- 默认模式（无 `wx.__weDebugBoot__`）行为不变；新旧版本启动桩与 core 混用不报错。
- 文档、代码、提交信息中不出现任何内网插件名称。

## File Structure

| 文件 | 职责 |
|-|-|
| `packages/compiler/core/src/stub.ts` | 启动桩模板：新增 `seq`、生命周期记录、`capture` / `dispatch` / `release`，`takeover` 合并排序 |
| `packages/compiler/core/test/stub.test.js` | 启动桩行为测试（`vm` 执行模板） |
| `packages/runtime/core/src/api/boot.ts` | core 接管：模块加载时 `capture`，`takeoverBoot` 分发 `lifecycle` 事件 |
| `packages/runtime/core/test/boot.test.ts` | 新启动桩下的 core 接管测试 |
| `packages/runtime/core/test/boot-legacy.test.ts` | 旧启动桩（无 `capture` / `dispatch`）兼容测试 |
| `docs/api.md`、`README.md`、`skills/we-debug-plugin/SKILL.md`、`skills/we-debug-plugin/api-reference.md`、`skills/we-debug-integrate/SKILL.md` | 补充生命周期补发规则 |

---

### Task 1: 启动桩记录并补发生命周期事件

**Files:**
- Modify: `packages/compiler/core/src/stub.ts`（整体替换 `generateStub`）
- Test: `packages/compiler/core/test/stub.test.js`

**Interfaces:**
- Produces（挂在 `wx.__weDebugBoot__` 上，Task 2 使用）：
  - `boot.seq: number`
  - `boot.events: Array<{ seq: number, type: string, payload: any }>`
  - `boot.lifecycle: Array<{ seq: number, name: string, args: any[] }>`
  - `boot.capture(): void` — 幂等；`release` 后调用无效果
  - `boot.takeover(emit): Array<{ seq, type, payload }>` — 网络、错误、生命周期按 `seq` 升序合并；生命周期项为 `{ seq, type: 'lifecycle', payload: { seq, name, args } }`
  - `boot.dispatch(payload: { seq, name, args }): void`
  - `boot.release(): void` — 幂等

- [ ] **Step 1: 测试工具支持生命周期 API、`setTimeout` 与加载失败**

将 `packages/compiler/core/test/stub.test.js` 中 `createWx` 与 `run` 替换为：

```js
function createWx(withLifecycle = false) {
  const errorHandlers = [];
  const wx = {
    errorHandlers,
    request(opt) {
      this.lastRequest = opt;
    },
    onError(fn) {
      errorHandlers.push(fn);
    },
    offError(fn) {
      errorHandlers.splice(errorHandlers.indexOf(fn), 1);
    }
  };
  if (withLifecycle) {
    wx.handlers = { onAppShow: [], onAppRoute: [], onAfterPageLoad: [] };
    Object.keys(wx.handlers).forEach(name => {
      wx[name] = fn => {
        wx.handlers[name].push(fn);
      };
    });
    wx.fire = (name, res) => wx.handlers[name].slice().forEach(fn => fn(res));
  }
  return wx;
}

function run(code, wx, withAsync = true, load = () => Promise.resolve({})) {
  const loaded = [];
  const errors = [];
  const req = () => {
    throw new Error('sync require is not expected');
  };
  if (withAsync) {
    req.async = p => {
      loaded.push(p);
      return load(p);
    };
  }
  vm.runInNewContext(code, { wx, require: req, setTimeout, console: { error: (...args) => errors.push(args) } });
  return { loaded, errors };
}
```

- [ ] **Step 2: 写失败的测试**

在 `tests` 对象末尾（`重复执行不会重复包装` 之后）追加：

```js
  '记录生命周期事件且不受网络缓存上限影响'() {
    const wx = createWx(true);
    run(generateStub({ entry: './e.js', bufferSize: 1 }), wx);
    const boot = wx.__weDebugBoot__;
    wx.fire('onAppRoute', { openType: 'appLaunch' });
    wx.request({ url: 'https://a.com' });
    wx.request({ url: 'https://b.com' });
    wx.fire('onAfterPageLoad', { path: 'pages/index' });
    assert.deepStrictEqual(Array.from(boot.lifecycle, e => e.name), ['onAppRoute', 'onAfterPageLoad']);
    assert.strictEqual(boot.lifecycle[1].args[0].path, 'pages/index');
    assert.strictEqual(boot.events.length, 1);
  },

  'takeover 按 seq 合并网络与生命周期事件'() {
    const wx = createWx(true);
    run(generateStub({ entry: './e.js', bufferSize: 10 }), wx);
    wx.fire('onAppRoute', { openType: 'appLaunch' });
    wx.request({ url: 'https://example.com' });
    wx.fire('onAfterPageLoad', { path: 'pages/index' });
    const events = wx.__weDebugBoot__.takeover(() => {});
    assert.deepStrictEqual(Array.from(events, e => e.type), ['lifecycle', 'network:request-start', 'lifecycle']);
    assert.deepStrictEqual(Array.from(events.filter(e => e.type === 'lifecycle'), e => e.payload.name), [
      'onAppRoute',
      'onAfterPageLoad'
    ]);
  },

  'capture 后注册的监听仍注册到原始 API，dispatch 只补发注册前的同名事件'() {
    const wx = createWx(true);
    run(generateStub({ entry: './e.js', bufferSize: 10 }), wx);
    const boot = wx.__weDebugBoot__;
    wx.fire('onAfterPageLoad', { path: 'a' });
    boot.capture();
    const calls = [];
    wx.onAfterPageLoad(res => calls.push(res.path));
    wx.onAppShow(() => calls.push('show'));
    wx.fire('onAfterPageLoad', { path: 'b' });
    assert.deepStrictEqual(calls, ['b']);
    boot
      .takeover(() => {})
      .filter(e => e.type === 'lifecycle')
      .forEach(e => boot.dispatch(e.payload));
    assert.deepStrictEqual(calls, ['b', 'a']);
  },

  'dispatch 中单个监听抛错不影响其他监听'() {
    const wx = createWx(true);
    const { errors } = run(generateStub({ entry: './e.js', bufferSize: 10 }), wx);
    const boot = wx.__weDebugBoot__;
    wx.fire('onAppRoute', { openType: 'appLaunch' });
    boot.capture();
    const calls = [];
    wx.onAppRoute(() => {
      throw new Error('boom');
    });
    wx.onAppRoute(res => calls.push(res.openType));
    boot
      .takeover(() => {})
      .filter(e => e.type === 'lifecycle')
      .forEach(e => boot.dispatch(e.payload));
    assert.deepStrictEqual(calls, ['appLaunch']);
    assert.strictEqual(errors.length, 1);
  },

  async 'takeover 之后注册的监听异步收到历史事件'() {
    const wx = createWx(true);
    run(generateStub({ entry: './e.js', bufferSize: 10 }), wx);
    const boot = wx.__weDebugBoot__;
    wx.fire('onAppRoute', { openType: 'appLaunch' });
    boot.capture();
    boot.takeover(() => {});
    const calls = [];
    wx.onAppRoute(res => calls.push(res.openType));
    assert.deepStrictEqual(calls, []);
    await flush();
    assert.deepStrictEqual(calls, ['appLaunch']);
  },

  async 入口加载完成后还原注册函数并停止记录() {
    const wx = createWx(true);
    const original = wx.onAppRoute;
    run(generateStub({ entry: './e.js', bufferSize: 10 }), wx);
    const boot = wx.__weDebugBoot__;
    boot.capture();
    assert.notStrictEqual(wx.onAppRoute, original);
    await flush();
    await flush();
    assert.strictEqual(wx.onAppRoute, original);
    wx.fire('onAppRoute', { openType: 'navigateTo' });
    assert.strictEqual(boot.lifecycle.length, 0);
    boot.capture();
    assert.strictEqual(wx.onAppRoute, original);
  },

  async 入口加载失败时立即还原() {
    const wx = createWx(true);
    const original = wx.onAfterPageLoad;
    const { errors } = run(generateStub({ entry: './e.js', bufferSize: 10 }), wx, true, () =>
      Promise.reject(new Error('load failed'))
    );
    wx.__weDebugBoot__.capture();
    await flush();
    assert.strictEqual(wx.onAfterPageLoad, original);
    assert.strictEqual(errors.length, 1);
  },

  运行时没有生命周期API时不报错() {
    const wx = createWx();
    run(generateStub({ entry: './e.js', bufferSize: 10 }), wx);
    const boot = wx.__weDebugBoot__;
    boot.capture();
    assert.deepStrictEqual(Array.from(boot.takeover(() => {})), []);
    boot.release();
    boot.release();
  }
```

- [ ] **Step 3: 构建并运行，确认新测试失败**

Run: `npm run build:compiler-core && node packages/compiler/core/test/stub.test.js`
Expected: 原有 7 条 `✓`；新增 8 条全部 `✗`（如 `boot.capture is not a function`、`boot.lifecycle` 为 `undefined`），进程退出码 1。

- [ ] **Step 4: 实现启动桩**

将 `packages/compiler/core/src/stub.ts` 中的 `generateStub` 整体替换为：

```ts
/**
 * 主包启动桩：分包加载完成前先接管网络请求、错误与页面生命周期并缓存，core 加载后通过 takeover 接手。
 * 运行在业务 app.js 之前，只能使用 ES5 语法且不依赖任何 npm 包。
 */
export function generateStub(option: IStubOption) {
  return `(function () {
  if (typeof wx === 'undefined' || wx.__weDebugBoot__) return;
  var limit = ${option.bufferSize};
  var LIFECYCLES = ['onAppShow', 'onAppRoute', 'onAfterPageLoad'];
  var LIFECYCLE_LIMIT = 50;
  var boot = {
    events: [],
    dropped: 0,
    lastId: 0,
    seq: 0,
    originals: {},
    emit: null,
    lifecycle: [],
    listeners: [],
    tookOver: false,
    released: false,
    takeover: takeover,
    capture: capture,
    dispatch: dispatch,
    release: release
  };
  wx.__weDebugBoot__ = boot;

  function record(type, payload) {
    if (boot.emit) return boot.emit(type, payload);
    if (boot.events.length >= limit) {
      boot.events.shift();
      boot.dropped++;
    }
    boot.events.push({ seq: ++boot.seq, type: type, payload: payload });
  }

  ['request', 'downloadFile', 'uploadFile'].forEach(function (method) {
    var original = wx[method];
    if (typeof original !== 'function') return;
    boot.originals[method] = original;
    var wrapped = function (opt) {
      opt = opt || {};
      var out = Object.assign({}, opt);
      var id = ++boot.lastId;
      var startTime = Date.now();
      out.header = out.header || {};
      out.data = out.data || {};
      record('network:request-start', { id: id, method: method, option: out, startTime: startTime });
      function finish(key, res) {
        var payload = { id: id, method: method, option: out, startTime: startTime, endTime: Date.now() };
        payload[key] = res;
        record('network:request-finished', payload);
      }
      out.success = function (res) {
        finish('response', res);
        if (typeof opt.success === 'function') opt.success.apply(this, arguments);
      };
      out.fail = function (err) {
        finish('error', err);
        if (typeof opt.fail === 'function') opt.fail.apply(this, arguments);
      };
      return original.call(wx, out);
    };
    Object.defineProperty(wx, method, { configurable: true, get: function () { return wrapped; } });
  });

  function onError(err) {
    record('error', err);
  }
  if (typeof wx.onError === 'function') wx.onError(onError);

  var registers = {};
  LIFECYCLES.forEach(function (name) {
    var original = wx[name];
    if (typeof original !== 'function') return;
    registers[name] = original;
    original.call(wx, function () {
      if (boot.released) return;
      if (boot.lifecycle.length >= LIFECYCLE_LIMIT) boot.lifecycle.shift();
      boot.lifecycle.push({ seq: ++boot.seq, name: name, args: Array.prototype.slice.call(arguments) });
    });
  });

  function invoke(fn, event) {
    try {
      fn.apply(null, event.args);
    } catch (e) {
      console.error('[we-debug] replay ' + event.name + ' failed', e);
    }
  }

  var captured = {};
  function capture() {
    if (boot.released) return;
    Object.keys(registers).forEach(function (name) {
      if (captured[name]) return;
      var original = registers[name];
      captured[name] = original;
      var wrapped = function (fn) {
        var result = original.apply(wx, arguments);
        if (typeof fn !== 'function') return result;
        var listener = { name: name, fn: fn, seq: boot.seq };
        boot.listeners.push(listener);
        if (boot.tookOver) {
          var history = boot.lifecycle.filter(function (e) {
            return e.name === name && e.seq <= listener.seq;
          });
          setTimeout(function () {
            history.forEach(function (e) {
              invoke(fn, e);
            });
          }, 0);
        }
        return result;
      };
      Object.defineProperty(wx, name, { configurable: true, get: function () { return wrapped; } });
    });
  }

  function dispatch(event) {
    boot.listeners.forEach(function (listener) {
      if (listener.name === event.name && listener.seq >= event.seq) invoke(listener.fn, event);
    });
  }

  function takeover(emit) {
    var events = boot.events.concat(
      boot.lifecycle.map(function (e) {
        return { seq: e.seq, type: 'lifecycle', payload: e };
      })
    );
    events.sort(function (a, b) {
      return a.seq - b.seq;
    });
    boot.events = [];
    boot.emit = emit;
    boot.tookOver = true;
    if (typeof wx.offError === 'function') wx.offError(onError);
    return events;
  }

  function release() {
    if (boot.released) return;
    boot.released = true;
    Object.keys(captured).forEach(function (name) {
      Object.defineProperty(wx, name, { configurable: true, writable: true, value: captured[name] });
    });
    boot.listeners = [];
    boot.lifecycle = [];
  }

  function fail(e) {
    console.error('[we-debug] load subpackage failed', e);
  }
  if (typeof require.async !== 'function') {
    release();
    return fail(new Error('require.async is not supported'));
  }
  ${load(option)}.then(
    function () {
      setTimeout(release, 0);
    },
    function (e) {
      release();
      fail(e);
    }
  );
})();
`;
}
```

- [ ] **Step 5: 构建并运行，确认全部通过**

Run: `npm run build:compiler-core && npm test --prefix packages/compiler/core`
Expected: `stub.test.js` 15 条全部 `✓`，其余测试文件全部通过，退出码 0。

- [ ] **Step 6: 提交**

```bash
git add packages/compiler/core/src/stub.ts packages/compiler/core/test/stub.test.js
git commit -m "feat(compiler): record and replay page lifecycle events in subpackage stub"
```

---

### Task 2: core 捕获监听并按时间线分发生命周期事件

**Files:**
- Modify: `packages/runtime/core/src/api/boot.ts`
- Modify: `packages/runtime/core/test/boot.test.ts`
- Create: `packages/runtime/core/test/boot-legacy.test.ts`

**Interfaces:**
- Consumes（Task 1）：`boot.capture?()`、`boot.dispatch?(payload)`、`takeover` 返回值中 `{ type: 'lifecycle', payload: { seq, name, args } }`
- Produces：`IBootLifecycle` 类型；`IBoot` 新增可选 `capture` / `dispatch` / `release`；`takeoverBoot()` 签名不变

- [ ] **Step 1: 写失败的测试（新启动桩）**

将 `packages/runtime/core/test/boot.test.ts` 顶部的 `takeover` 与 `wx.__weDebugBoot__` 定义替换为：

```ts
const capture = jest.fn();
const received: any[] = [];
const dispatch = jest.fn((payload: any) => received.push(['lifecycle', payload.name]));
const takeover = jest.fn((_emit: (type: string, payload: any) => void) => [
  { seq: 1, type: 'network:request-start', payload: { id: 1 } },
  { seq: 2, type: 'lifecycle', payload: { seq: 2, name: 'onAfterPageLoad', args: [{ path: 'pages/index' }] } },
  { seq: 3, type: 'error', payload: 'boom' }
]);

(global as any).wx.__weDebugBoot__ = {
  events: [],
  dropped: 2,
  lastId: 5,
  originals: { request: originalRequest },
  emit: null,
  takeover,
  capture,
  dispatch
};
```

在第一个 `test(` 之前插入：

```ts
test('core 加载时调用 capture 捕获插件注册的生命周期监听', () => {
  expect(capture).toHaveBeenCalledTimes(1);
});
```

将 `init 后按顺序补发缓存事件，并提示丢弃条数` 整个测试替换为：

```ts
test('init 后按 seq 顺序补发网络、生命周期与错误事件，并提示丢弃条数', () => {
  Debug.event.on('network:request-start', (p: any) => received.push(['start', p.id]));
  Debug.event.on('network:request-finished', (p: any) => received.push(['finished', p.id]));
  Debug.event.on('boot:error', (p: any) => received.push(['error', p]));
  const lifecycleOnStore = jest.fn();
  Debug.event.on('lifecycle', lifecycleOnStore);

  Debug.init(ALL_OFF);
  expect(takeover).toHaveBeenCalledTimes(1);
  expect(dispatch).toHaveBeenCalledTimes(1);
  expect(dispatch.mock.calls[0][0].args[0].path).toBe('pages/index');
  expect(lifecycleOnStore).not.toHaveBeenCalled();
  expect(received.slice(0, 3)).toEqual([['start', 1], ['lifecycle', 'onAfterPageLoad'], ['error', 'boom']]);
  expect(received[3][0]).toBe('error');
  expect(received[3][1]).toContain('2');

  const emit = takeover.mock.calls[0][0];
  emit('network:request-finished', { id: 3 });
  expect(received[4]).toEqual(['finished', 3]);

  Debug.init(ALL_OFF);
  expect(takeover).toHaveBeenCalledTimes(1);
});
```

- [ ] **Step 2: 写失败的测试（旧启动桩兼容）**

创建 `packages/runtime/core/test/boot-legacy.test.ts`：

```ts
import './wx';

const takeover = jest.fn((_emit: (type: string, payload: any) => void) => [
  { type: 'network:request-start', payload: { id: 1 } },
  { type: 'lifecycle', payload: { seq: 2, name: 'onAppRoute', args: [] } }
]);

(global as any).wx.__weDebugBoot__ = {
  events: [],
  dropped: 0,
  lastId: 1,
  originals: {},
  emit: null,
  takeover
};

// eslint-disable-next-line @typescript-eslint/no-var-requires
const Debug = require('../src/index').default;

const ALL_OFF = {
  launcher: false,
  plugin: { network: false, api: false, error: false, router: false, uiCheck: false, appData: false, storage: false }
};

test('旧启动桩没有 capture / dispatch 时照常补发网络事件，忽略生命周期事件', () => {
  const ids: number[] = [];
  const lifecycleOnStore = jest.fn();
  Debug.event.on('network:request-start', (p: any) => ids.push(p.id));
  Debug.event.on('lifecycle', lifecycleOnStore);

  expect(() => Debug.init(ALL_OFF)).not.toThrow();
  expect(ids).toEqual([1]);
  expect(lifecycleOnStore).not.toHaveBeenCalled();
});
```

- [ ] **Step 3: 运行测试，确认失败**

Run: `cd packages/runtime/core && npx jest test/boot.test.ts test/boot-legacy.test.ts`
Expected: FAIL —— `capture` 调用次数为 0；`dispatch` 未被调用；旧启动桩用例中 `lifecycleOnStore` 被调用一次。

- [ ] **Step 4: 实现 core 接管**

将 `packages/runtime/core/src/api/boot.ts` 整体替换为：

```ts
import store from '../store/index';
import { IAnyObject } from '../types';

export interface IBootEvent {
  type: string;
  payload: any;
}

/** 启动桩记录的页面生命周期事件 */
export interface IBootLifecycle {
  seq: number;
  name: string;
  args: any[];
}

/** 分包模式下主包启动桩挂在 wx 上的对象，结构由 @we-debug/compiler-core 的 generateStub 生成 */
export interface IBoot {
  events: IBootEvent[];
  dropped: number;
  lastId: number;
  originals: IAnyObject;
  takeover(emit: (type: string, payload: any) => void): IBootEvent[];
  /** 旧版启动桩没有以下方法 */
  capture?(): void;
  dispatch?(event: IBootLifecycle): void;
  release?(): void;
}

export const BOOT_ERROR_EVENT = 'boot:error';
const BOOT_LIFECYCLE_EVENT = 'lifecycle';

export function getBoot(): IBoot | undefined {
  return typeof wx === 'undefined' ? undefined : (wx as any).__weDebugBoot__;
}

// 必须在入口内的插件 install 之前执行，插件注册的生命周期监听才能被登记并补发
const bootOnLoad = getBoot();
if (bootOnLoad && typeof bootOnLoad.capture === 'function') bootOnLoad.capture();

let tookOver = false;

/** 接管启动桩：按时间线补发缓存的早期事件，之后启动桩直接转发仍未结束的请求 */
export function takeoverBoot() {
  const boot = getBoot();
  if (!boot || tookOver) return;
  tookOver = true;

  const emit = (type: string, payload: any) => {
    store.event.emit(type === 'error' ? BOOT_ERROR_EVENT : type, payload);
  };
  const dropped = boot.dropped;
  boot.takeover(emit).forEach(e => {
    if (e.type !== BOOT_LIFECYCLE_EVENT) return emit(e.type, e.payload);
    if (typeof boot.dispatch === 'function') boot.dispatch(e.payload);
  });
  if (dropped > 0) emit('error', `[we-debug] 启动阶段缓存已满，丢弃了 ${dropped} 条早期记录`);
}
```

- [ ] **Step 5: 运行 core 全部测试**

Run: `cd packages/runtime/core && npx jest`
Expected: 全部 PASS，覆盖率阈值（80%）通过。

- [ ] **Step 6: 提交**

```bash
git add packages/runtime/core/src/api/boot.ts packages/runtime/core/test/boot.test.ts packages/runtime/core/test/boot-legacy.test.ts
git commit -m "feat(core): capture plugin lifecycle listeners and replay them on boot takeover"
```

---

### Task 3: 文档与 skill

**Files:**
- Modify: `docs/api.md:68`
- Modify: `README.md:148`
- Modify: `skills/we-debug-plugin/SKILL.md:135`
- Modify: `skills/we-debug-plugin/api-reference.md:101`
- Modify: `skills/we-debug-integrate/SKILL.md:165`

- [ ] **Step 1: `docs/api.md`**

在第 68 行段落之后新增一段：

```markdown
分包模式下，启动桩还会记录 `wx.onAppShow`、`wx.onAppRoute`、`wx.onAfterPageLoad` 事件。插件在 `install` 中同步注册这三个监听时，入口加载前已经发生的事件会在 `init()` 末尾按原始顺序（与网络事件交错）补发给它；之后发生的事件照常由微信触发，同一事件只触发一次，插件无需区分默认模式和分包模式。`init()` 之后、入口加载完成前注册的监听会异步补收历史事件；入口加载完成后注册的监听不补发。业务代码自己注册的监听不受影响。
```

- [ ] **Step 2: `README.md`**

在第 148 行（`- 启动桩在异步加载分包前缓存 ...`）之后新增一行：

```markdown
- 启动桩同时记录 `wx.onAppShow`、`wx.onAppRoute`、`wx.onAfterPageLoad` 事件。插件在 `install` 中注册这些监听时，会按原始顺序补收入口加载前已发生的事件，与默认模式表现一致。
```

- [ ] **Step 3: `skills/we-debug-plugin/SKILL.md`**

在第 135 行段落之后新增一段：

```markdown
插件在 `install` 中同步注册的 `wx.onAppShow`、`wx.onAppRoute`、`wx.onAfterPageLoad` 监听，在分包模式下也能收到入口加载前已发生的事件（`init()` 末尾按时间线补发），写法与默认模式相同，不需要自行判断页面是否已加载。在 `await` 之后、入口加载完成后才注册的监听收不到补发。
```

- [ ] **Step 4: `skills/we-debug-plugin/api-reference.md`**

在第 101 行段落之后新增一段：

```markdown
`install` 中同步注册的 `wx.onAppShow`、`wx.onAppRoute`、`wx.onAfterPageLoad` 监听，会在 `init()` 末尾补收入口加载前已发生的同名事件，顺序与网络事件交错，同一事件只触发一次。
```

- [ ] **Step 5: `skills/we-debug-integrate/SKILL.md`**

将第 165 行替换为：

```markdown
5. 用 wechatide 的 `automation_evaluate` 查看 `wx.__weDebugBoot__`：`emit` 为 `true`、`events` 为 0 表示 core 已接管启动桩；`released` 为 `true` 表示生命周期补发窗口已关闭。插件依赖首页生命周期却没有生效时，先确认插件是在 `install` 中同步注册的监听。
```

- [ ] **Step 6: 检查并提交**

Run: `npm run lint`
Expected: 无错误。

```bash
git add docs/api.md README.md skills/we-debug-plugin/SKILL.md skills/we-debug-plugin/api-reference.md skills/we-debug-integrate/SKILL.md
git commit -m "docs: document lifecycle replay in subpackage mode"
```

---

### Task 4: 开发者工具实测（不提交）

**Files（临时修改，验证后 `git checkout` 还原）:**
- `examples/ui-plugin-demo/wedebug.config.js`
- `examples/ui-plugin-demo/src/utils/we-debug/index.js`

- [ ] **Step 1: 构建运行时与编译工具**

Run: `npm run build`
Expected: 构建成功。

- [ ] **Step 2: 临时开启分包模式并加入演示插件**

`examples/ui-plugin-demo/wedebug.config.js` 加入 `subpackage: true`：

```js
module.exports = {
  baseDir: 'src',
  outDir: 'dist',
  entryFile: './utils/we-debug/index',
  subpackage: true
};
```

`examples/ui-plugin-demo/src/utils/we-debug/index.js` 替换为：

```js
const weDebug = require('@we-debug/miniprogram');

const lifecycleBadgePlugin = {
  install(debug) {
    wx.onAfterPageLoad(() => {
      debug.addBadge([debug.createBadge({ key: 'page', value: 'loaded', show: () => true })]);
    });
  }
};

weDebug.use(require('wedebug-plugin-ui-demo'));
weDebug.use(lifecycleBadgePlugin);
weDebug.init();
```

- [ ] **Step 3: 注入并在开发者工具验证**

Run: `cd examples/ui-plugin-demo && npm run build`

在微信开发者工具中打开 `examples/ui-plugin-demo`（编译目录 `dist`），按 wechatide skill 操作，逐项确认：
1. 清除全部缓存后编译：首页左上角出现 `page loaded` 徽章，且只有一个。
2. 执行 `wx.restartMiniProgram({ path: '/pages/index/index' })`：徽章仍只有一个。
3. 跳转到其他页面再返回：徽章每次页面加载都会再添加一个（与默认模式相同，验证真实事件仍正常送达）。
4. `automation_evaluate` 查看 `wx.__weDebugBoot__`：`released === true`，`listeners.length === 0`。
5. Network 面板仍能看到 `app.js` 启动阶段发出的请求。

- [ ] **Step 4: 还原示例**

```bash
git checkout examples/ui-plugin-demo
git status --short
```

Expected: 示例目录无改动（`dist` 已被忽略或同样还原）。
