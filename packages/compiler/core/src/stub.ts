export interface IStubOption {
  /** 入口文件路径，相对 app.js */
  entry: string;
  /** UI 插件清单路径，相对 app.js */
  manifest?: string;
  bufferSize: number;
}

const singleQuoted = (value: string) =>
  `'${value
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/\n/g, '\\n')
    .replace(/\r/g, '\\r')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')}'`;

const load = (option: IStubOption) =>
  option.manifest
    ? `require.async(${singleQuoted(option.manifest)}).then(function () { return require.async(${singleQuoted(
        option.entry
      )}); })`
    : `require.async(${singleQuoted(option.entry)})`;

/**
 * 主包启动桩：分包加载完成前先接管网络请求与错误并缓存，core 加载后通过 takeover 接手。
 * 运行在业务 app.js 之前，只能使用 ES5 语法且不依赖任何 npm 包。
 */
export function generateStub(option: IStubOption) {
  return `(function () {
  if (typeof wx === 'undefined' || wx.__weDebugBoot__) return;
  var limit = ${option.bufferSize};
  var boot = { events: [], dropped: 0, lastId: 0, originals: {}, emit: null, takeover: takeover };
  wx.__weDebugBoot__ = boot;

  function record(type, payload) {
    if (boot.emit) return boot.emit(type, payload);
    if (boot.events.length >= limit) {
      boot.events.shift();
      boot.dropped++;
    }
    boot.events.push({ type: type, payload: payload });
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

  function takeover(emit) {
    var events = boot.events;
    boot.events = [];
    boot.emit = emit;
    if (typeof wx.offError === 'function') wx.offError(onError);
    return events;
  }

  function fail(e) {
    console.error('[we-debug] load subpackage failed', e);
  }
  if (typeof require.async !== 'function') return fail(new Error('require.async is not supported'));
  ${load(option)}.catch(fail);
})();
`;
}
