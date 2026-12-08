const vm = require('vm');
const assert = require('assert');
const { generateStub } = require('../dist');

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

const flush = () => new Promise(resolve => setTimeout(resolve));

const tests = {
  '缓存网络请求与错误，超出上限丢弃最早的记录'() {
    const wx = createWx();
    run(generateStub({ entry: './we-debug-pkg/entry/index.js', bufferSize: 2 }), wx);
    const boot = wx.__weDebugBoot__;
    wx.request({ url: 'https://example.com', success() {} });
    wx.lastRequest.success({ statusCode: 200 });
    wx.errorHandlers[0]('boom');
    assert.deepStrictEqual(
      Array.from(boot.events, e => e.type),
      ['network:request-finished', 'error']
    );
    assert.strictEqual(boot.dropped, 1);
    assert.strictEqual(boot.lastId, 1);
    assert.strictEqual(boot.events[0].payload.response.statusCode, 200);
    assert.strictEqual(boot.events[1].payload, 'boom');
    assert.strictEqual(typeof boot.originals.request, 'function');
  },

  'takeover 返回缓存，之后直接转发并移除错误监听'() {
    const wx = createWx();
    run(generateStub({ entry: './e.js', bufferSize: 10 }), wx);
    wx.request({ url: 'https://example.com' });
    const forwarded = [];
    const events = wx.__weDebugBoot__.takeover(type => forwarded.push(type));
    assert.deepStrictEqual(
      Array.from(events, e => e.type),
      ['network:request-start']
    );
    wx.lastRequest.fail({ errMsg: 'fail' });
    assert.deepStrictEqual(forwarded, ['network:request-finished']);
    assert.strictEqual(wx.errorHandlers.length, 0);
    assert.deepStrictEqual(Array.from(wx.__weDebugBoot__.events), []);
  },

  async 先加载清单再加载入口() {
    const wx = createWx();
    const { loaded } = run(
      generateStub({
        entry: './we-debug-pkg/entry/index.js',
        manifest: './we-debug-pkg/we-debug-host/manifest.js',
        bufferSize: 10
      }),
      wx
    );
    await flush();
    assert.deepStrictEqual(loaded, ['./we-debug-pkg/we-debug-host/manifest.js', './we-debug-pkg/entry/index.js']);
  },

  async 路径字符会安全转义() {
    const wx = createWx();
    const entry = `./entry/'quoted'\\index\nnext\rline\u2028separator\u2029end.js`;
    const manifest = `./host/'quoted'\\manifest.js`;
    const { loaded } = run(generateStub({ entry, manifest, bufferSize: 10 }), wx);
    await flush();
    assert.deepStrictEqual(loaded, [manifest, entry]);
  },

  '不支持 require.async 时输出错误且不抛出'() {
    const wx = createWx();
    const { errors } = run(generateStub({ entry: './e.js', bufferSize: 10 }), wx, false);
    assert.strictEqual(errors.length, 1);
  },

  重复执行不会重复包装() {
    const wx = createWx();
    const original = wx.request;
    run(generateStub({ entry: './e.js', bufferSize: 10 }), wx);
    const boot = wx.__weDebugBoot__;
    run(generateStub({ entry: './e.js', bufferSize: 10 }), wx);
    assert.strictEqual(wx.__weDebugBoot__, boot);
    assert.strictEqual(boot.originals.request, original);
  },

  记录生命周期事件且不受网络缓存上限影响() {
    const wx = createWx(true);
    run(generateStub({ entry: './e.js', bufferSize: 1 }), wx);
    const boot = wx.__weDebugBoot__;
    wx.fire('onAppRoute', { openType: 'appLaunch' });
    wx.request({ url: 'https://a.com' });
    wx.request({ url: 'https://b.com' });
    wx.fire('onAfterPageLoad', { path: 'pages/index' });
    assert.deepStrictEqual(
      Array.from(boot.lifecycle, e => e.name),
      ['onAppRoute', 'onAfterPageLoad']
    );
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
    assert.deepStrictEqual(
      Array.from(events, e => e.type),
      ['lifecycle', 'network:request-start', 'lifecycle']
    );
    assert.deepStrictEqual(
      Array.from(
        events.filter(e => e.type === 'lifecycle'),
        e => e.payload.name
      ),
      ['onAppRoute', 'onAfterPageLoad']
    );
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
  },

  'dispatch 重复收到同一事件时只补发一次'() {
    const wx = createWx(true);
    run(generateStub({ entry: './e.js', bufferSize: 10 }), wx);
    const boot = wx.__weDebugBoot__;
    wx.fire('onAppRoute', { index: 1 });
    boot.capture();
    const calls = [];
    wx.onAppRoute(res => calls.push(res.index));
    const event = boot.takeover(() => {}).filter(e => e.type === 'lifecycle')[0].payload;
    boot.dispatch(event);
    boot.dispatch(event);
    assert.deepStrictEqual(calls, [1]);
  },

  async 'dispatch 中注册的监听异步补发且每个历史事件只收到一次'() {
    const wx = createWx(true);
    run(generateStub({ entry: './e.js', bufferSize: 10 }), wx);
    const boot = wx.__weDebugBoot__;
    wx.fire('onAppRoute', { index: 1 });
    wx.fire('onAppRoute', { index: 2 });
    boot.capture();
    const calls = [];
    let registered = false;
    wx.onAppRoute(() => {
      if (registered) return;
      registered = true;
      wx.onAppRoute(res => calls.push(res.index));
    });
    boot
      .takeover(() => {})
      .filter(e => e.type === 'lifecycle')
      .forEach(e => boot.dispatch(e.payload));
    await flush();
    assert.deepStrictEqual(calls, [1, 2]);
  },

  '生命周期历史最多保留 50 条'() {
    const wx = createWx(true);
    run(generateStub({ entry: './e.js', bufferSize: 10 }), wx);
    const boot = wx.__weDebugBoot__;
    for (let index = 1; index <= 51; index++) {
      wx.fire('onAppRoute', { index });
    }
    assert.strictEqual(boot.lifecycle.length, 50);
    assert.strictEqual(boot.lifecycle[0].args[0].index, 2);
  },

  '不可配置的生命周期 API 不阻断其他 API 的捕获、补发和释放'() {
    const wx = createWx(true);
    const onAppShow = wx.onAppShow;
    Object.defineProperty(wx, 'onAppShow', {
      value: onAppShow,
      configurable: false,
      writable: false
    });
    const { errors } = run(generateStub({ entry: './e.js', bufferSize: 10 }), wx);
    const boot = wx.__weDebugBoot__;
    wx.fire('onAppRoute', { openType: 'appLaunch' });
    assert.doesNotThrow(() => boot.capture());
    const calls = [];
    wx.onAppRoute(res => calls.push(res.openType));
    boot
      .takeover(() => {})
      .filter(e => e.type === 'lifecycle')
      .forEach(e => boot.dispatch(e.payload));
    assert.deepStrictEqual(calls, ['appLaunch']);
    assert.doesNotThrow(() => boot.release());
    assert.strictEqual(errors.length, 1);
    assert.deepStrictEqual(Array.from(boot.lifecycle), []);
    assert.deepStrictEqual(Array.from(boot.listeners), []);
  },

  '单个生命周期 API 注册抛错时仍加载入口并记录其他 API'() {
    const wx = createWx(true);
    wx.onAppShow = () => {
      throw new Error('listen failed');
    };
    const { loaded, errors } = run(generateStub({ entry: './e.js', bufferSize: 10 }), wx);
    wx.fire('onAppRoute', { openType: 'appLaunch' });
    assert.deepStrictEqual(loaded, ['./e.js']);
    assert.deepStrictEqual(
      Array.from(wx.__weDebugBoot__.lifecycle, event => event.name),
      ['onAppRoute']
    );
    assert.strictEqual(errors.length, 1);
    assert.strictEqual(errors[0][0], '[we-debug] listen onAppShow failed');
  },

  'capture 后忽略非函数监听且不补发'() {
    const wx = createWx(true);
    run(generateStub({ entry: './e.js', bufferSize: 10 }), wx);
    const boot = wx.__weDebugBoot__;
    wx.fire('onAppRoute', { openType: 'appLaunch' });
    boot.capture();
    assert.doesNotThrow(() => wx.onAppRoute(null));
    assert.doesNotThrow(() => wx.onAppRoute());
    assert.deepStrictEqual(Array.from(boot.listeners), []);
    assert.doesNotThrow(() => {
      boot
        .takeover(() => {})
        .filter(e => e.type === 'lifecycle')
        .forEach(e => boot.dispatch(e.payload));
    });
    assert.deepStrictEqual(Array.from(boot.listeners), []);
  },

  'capture 和 release 保留外部注册包装'() {
    const wx = createWx(true);
    run(generateStub({ entry: './e.js', bufferSize: 10 }), wx);
    const boot = wx.__weDebugBoot__;
    const previous = wx.onAppRoute;
    const hostCalls = [];
    const hostWrapper = function () {
      hostCalls.push(Array.prototype.slice.call(arguments));
      return previous.apply(wx, arguments);
    };
    wx.onAppRoute = hostWrapper;
    boot.capture();
    const listener = () => {};
    wx.onAppRoute(listener);
    assert.strictEqual(hostCalls.length, 1);
    assert.strictEqual(hostCalls[0][0], listener);
    boot.release();
    assert.strictEqual(wx.onAppRoute, hostWrapper);
  },

  'dispatch 补发完整的生命周期多参数'() {
    const wx = createWx(true);
    wx.fire = (name, ...args) => wx.handlers[name].slice().forEach(fn => fn(...args));
    run(generateStub({ entry: './e.js', bufferSize: 10 }), wx);
    const boot = wx.__weDebugBoot__;
    wx.fire('onAppRoute', { openType: 'appLaunch' }, { source: 'coldStart' });
    boot.capture();
    const calls = [];
    wx.onAppRoute((first, second) => calls.push([first, second]));
    boot
      .takeover(() => {})
      .filter(e => e.type === 'lifecycle')
      .forEach(e => boot.dispatch(e.payload));
    assert.deepStrictEqual(calls, [[{ openType: 'appLaunch' }, { source: 'coldStart' }]]);
  },

  '上报入口在接管前写入缓存，接管后直接转发'() {
    const wx = createWx();
    run(generateStub({ entry: './e.js', bufferSize: 10 }), wx);
    const report = wx.__weDebugReportNetwork__;
    assert.strictEqual(typeof report, 'function');
    const source = { key: 'myChannel', label: 'My Channel' };
    wx.request({ url: 'https://example.com' });
    report('network:request-start', { id: 'myChannel-1', source });
    const forwarded = [];
    const events = wx.__weDebugBoot__.takeover((type, payload) => forwarded.push([type, payload.id, payload.source]));
    assert.deepStrictEqual(
      Array.from(events, e => [e.type, e.payload.id, e.payload.source]),
      [
        ['network:request-start', 1, undefined],
        ['network:request-start', 'myChannel-1', source]
      ]
    );
    report('network:request-finished', { id: 'myChannel-1', source });
    assert.deepStrictEqual(forwarded, [['network:request-finished', 'myChannel-1', source]]);
  },

  上报入口不可枚举但仍可调用() {
    const wx = createWx();
    run(generateStub({ entry: './e.js', bufferSize: 10 }), wx);
    assert.strictEqual(Object.keys(wx).indexOf('__weDebugReportNetwork__'), -1);
    assert.strictEqual(typeof wx.__weDebugReportNetwork__, 'function');
    wx.__weDebugReportNetwork__('network:request-start', { id: 'myChannel-1' });
    assert.strictEqual(wx.__weDebugBoot__.events.length, 1);
    assert.strictEqual(wx.__weDebugBoot__.events[0].payload.id, 'myChannel-1');
  },

  '上报入口忽略非对象 payload'() {
    const wx = createWx();
    run(generateStub({ entry: './e.js', bufferSize: 10 }), wx);
    wx.__weDebugReportNetwork__('network:request-start', null);
    wx.__weDebugReportNetwork__('network:request-start', 'text');
    wx.__weDebugReportNetwork__('network:request-finished', undefined);
    assert.deepStrictEqual(Array.from(wx.__weDebugBoot__.events), []);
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
};

(async function main() {
  let failed = 0;
  for (const name of Object.keys(tests)) {
    try {
      await tests[name]();
      console.log(`✓ ${name}`);
    } catch (e) {
      failed++;
      console.error(`✗ ${name}\n`, e);
    }
  }
  process.exitCode = failed ? 1 : 0;
})();
