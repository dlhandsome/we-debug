const vm = require('vm');
const assert = require('assert');
const { generateStub } = require('../dist');

function createWx() {
  const errorHandlers = [];
  return {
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
}

function run(code, wx, withAsync = true) {
  const loaded = [];
  const errors = [];
  const req = () => {
    throw new Error('sync require is not expected');
  };
  if (withAsync) {
    req.async = p => {
      loaded.push(p);
      return Promise.resolve({});
    };
  }
  vm.runInNewContext(code, { wx, require: req, console: { error: (...args) => errors.push(args) } });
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
